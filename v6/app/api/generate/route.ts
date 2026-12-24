import { NextResponse } from "next/server";
import { z } from "zod";
import { getGenerator } from "@/lib/generators";
import { BRAND_TONES } from "@/lib/generators/types";
import { runGenerator, mapAnthropicError, generationMode, repairLines } from "@/lib/anthropic";
import { checkCampaign, checkLanding, checkEmails, adLength, LIMITS, type Issue } from "@/lib/checks";
import { buildSchedule } from "@/lib/schedule";
import type { CampaignWorkspaceOutput, LandingPageOutput, EmailSequenceOutput } from "@/lib/generators/schemas";
import { buildDemoOutput } from "@/lib/demo";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getUsage, incrementUsage } from "@/lib/usage";
import { capture } from "@/lib/analytics";
import type { PageType } from "@/lib/generators/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// A full campaign generation can exceed 60s; 300s needs Fluid compute
// (default on current Vercel projects) and fits the Hobby-plan ceiling.
export const maxDuration = 300;

const campaignSchema = z.object({
  product_name: z.string().min(1).max(200),
  category: z.string().min(1).max(300),
  price: z.string().min(1).max(200),
  offer: z.string().max(600).nullish().transform((v) => v ?? ""),
  core_problem: z.string().min(1).max(2000),
  usp: z.string().min(1).max(2000),
  target_audience: z.string().max(1000).nullish().transform((v) => v ?? ""),
  // Accept any tone string (it's prompt guidance, not a gate); default to the
  // first preset if empty so a blank never rejects the whole request.
  brand_tone: z.string().optional().default(BRAND_TONES[0]),
});

const bodySchema = z.object({
  pageType: z.string(),
  pilot_code: z.string().max(100).optional(),
  campaign: campaignSchema,
  extra: z.record(z.string(), z.string().max(20000)).optional().default({}),
});

const FIELD_LABELS: Record<string, string> = {
  product_name: "Product / brand name",
  category: "Category",
  price: "Price",
  core_problem: "Core problem",
  usp: "Unique selling point",
};

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    // Name the empty/missing required fields instead of a blank "invalid".
    const fields = new Set<string>();
    for (const issue of parsed.error.issues) {
      const key = issue.path[issue.path.length - 1];
      if (typeof key === "string") fields.add(FIELD_LABELS[key] || key);
    }
    const msg = fields.size ? `Please fill in: ${Array.from(fields).join(", ")}.` : "Invalid request body.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
  const body = parsed.data;

  const generator = getGenerator(body.pageType);
  if (!generator) return NextResponse.json({ error: `Unknown generator: ${body.pageType}` }, { status: 400 });

  // Pilot gate: with PILOT_CODE set in the environment, real generation is
  // invite-only. Demo mode stays open (it costs nothing).
  const pilotCode = process.env.PILOT_CODE;
  if (pilotCode && generationMode() !== "demo" && body.pilot_code !== pilotCode) {
    return NextResponse.json({ error: "pilot_code_required" }, { status: 401 });
  }

  // Demo mode: no AI connected → return static sample data instantly.
  if (generationMode() === "demo") {
    return NextResponse.json({
      pageType: body.pageType,
      output: buildDemoOutput(body.pageType as PageType, body.campaign),
      demo: true,
    });
  }

  // Auth + identity (graceful when Supabase not wired)
  const supabase = createClient();
  const userId = supabase ? (await supabase.auth.getUser()).data.user?.id ?? null : null;
  const identity = userId ?? req.headers.get("x-forwarded-for") ?? "anon";

  // Rate limit: 5/min/identity (no-op when Upstash not wired)
  if (!(await checkRateLimit(identity))) {
    return NextResponse.json({ error: "Too many requests. Please wait a minute and try again." }, { status: 429 });
  }

  // Usage metering: enforce plan limit BEFORE calling Claude
  const usage = await getUsage(supabase, userId);
  if (!usage.allowed) {
    return NextResponse.json(
      { error: "limit_reached", plan: usage.plan, used: usage.used, limit: usage.limit },
      { status: 402 }
    );
  }

  try {
    const { output, tokensUsed, tokens } = await runGenerator(generator, body.campaign, body.extra);
    void tokensUsed;
    const used = { ...tokens };
    const final: unknown = output;
    let issues: Issue[] = [];

    try {
    if (body.pageType === "campaign_workspace") {
      const w = final as CampaignWorkspaceOutput;
      // One-shot repair: shorten over-limit Google lines before the user sees them.
      const over: Array<{ text: string; limit: number; kind: "h" | "d"; idx: number }> = [];
      (w.google_ads?.headlines || []).forEach((h, i) => { if (adLength(h) > LIMITS.google_headline) over.push({ text: h, limit: LIMITS.google_headline, kind: "h", idx: i }); });
      (w.google_ads?.descriptions || []).forEach((d, i) => { if (adLength(d) > LIMITS.google_description) over.push({ text: d, limit: LIMITS.google_description, kind: "d", idx: i }); });
      if (over.length) {
        const fixed = await repairLines(over.map(({ text, limit }) => ({ text, limit })));
        used.input += fixed.tokens.input;
        used.output += fixed.tokens.output;
        over.forEach((o, k) => {
          if (o.kind === "h") w.google_ads.headlines[o.idx] = fixed.lines[k];
          else w.google_ads.descriptions[o.idx] = fixed.lines[k];
        });
      }
      issues = checkCampaign(w, body.campaign, body.extra);
    } else if (body.pageType === "landing_page") {
      const l = final as LandingPageOutput;
      // Hard guard: a testimonial that isn't an [ADD:] placeholder was invented.
      if (typeof l.social_proof_placeholder === "string" && l.social_proof_placeholder && !l.social_proof_placeholder.includes("[ADD:")) {
        l.social_proof_placeholder = "[ADD: a real customer quote — the generated one was removed because it was not from the brief]";
      }
      issues = checkLanding(l, body.campaign, body.extra);
    } else if (body.pageType === "email_sequence") {
      issues = checkEmails(final as EmailSequenceOutput, body.campaign, body.extra);
    }
    } catch (checkErr) {
      // Advisory layer only — log and ship the generation without issues.
      console.error(`[generate] checks failed for ${body.pageType}:`, checkErr);
      issues = [];
    }
    if (body.extra.promotion_start && body.extra.launch_date) {
      const sched = buildSchedule(body.extra.promotion_start, body.extra.launch_date);
      if (sched.warning) issues.unshift({ level: "warn", field: "dates", message: sched.warning });
    }

    await incrementUsage(supabase, userId);
    await capture(identity, "generation_completed", { pageType: body.pageType, tokensUsed: used.input + used.output });
    return NextResponse.json({ pageType: body.pageType, output: final, issues, tokens: used });
  } catch (err) {
    console.error(`[generate] ${body.pageType} failed:`, err);
    const mapped = mapAnthropicError(err);
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }
}
