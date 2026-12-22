import { NextResponse } from "next/server";
import { z } from "zod";
import { getGenerator } from "@/lib/generators";
import { BRAND_TONES } from "@/lib/generators/types";
import { runGenerator, mapAnthropicError, generationMode } from "@/lib/anthropic";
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
  product_name: z.string().min(1),
  category: z.string().min(1),
  price: z.string().min(1),
  offer: z.string().optional().default(""),
  core_problem: z.string().min(1),
  usp: z.string().min(1),
  target_audience: z.string().optional().default(""),
  // Accept any tone string (it's prompt guidance, not a gate); default to the
  // first preset if empty so a blank never rejects the whole request.
  brand_tone: z.string().optional().default(BRAND_TONES[0]),
});

const bodySchema = z.object({
  pageType: z.string(),
  campaign: campaignSchema,
  extra: z.record(z.string(), z.string()).optional().default({}),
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
    const { output, tokensUsed } = await runGenerator(generator, body.campaign, body.extra);
    await incrementUsage(supabase, userId);
    await capture(identity, "generation_completed", { pageType: body.pageType, tokensUsed });
    return NextResponse.json({ pageType: body.pageType, output });
  } catch (err) {
    const mapped = mapAnthropicError(err);
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }
}
