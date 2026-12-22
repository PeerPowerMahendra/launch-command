"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GENERATOR_LIST, type PageType } from "@/lib/generators";
import { BRAND_TONES, type CampaignInput } from "@/lib/generators/types";
import { buildDemoOutput } from "@/lib/demo";
import { renderLandingHTML } from "@/lib/landing-html";

const SHARED = [
  { name: "product_name", label: "Product / brand name", placeholder: "e.g. Driftwell", required: true },
  { name: "category", label: "Category", placeholder: "e.g. Weighted sleep mask", required: true },
  { name: "price", label: "Price", placeholder: "e.g. $79 one-time", required: true },
  { name: "offer", label: "Launch offer", placeholder: "e.g. 25% off launch week" },
  { name: "core_problem", label: "Core problem it solves", placeholder: "The painful problem your customer has now", required: true, textarea: true },
  { name: "usp", label: "Unique selling point / mechanism", placeholder: "What makes it actually work", required: true, textarea: true },
  { name: "target_audience", label: "Target audience (optional)", placeholder: "Leave blank and the AI infers it", textarea: true },
] as const;

/**
 * Sample briefs for the "Try an example" picker. Each fills the whole form
 * (shared + every generator's fields) so switching generators still works,
 * and renders a tailored static preview via buildDemoOutput.
 */
const EXAMPLES: Array<Record<string, string> & { _label: string }> = [
  {
    _label: "Driftwell · cooling sleep mask",
    product_name: "Driftwell",
    category: "Weighted sleep mask with a cooling gel core",
    price: "$79 one-time",
    offer: "25% off the first 500 units, ends Sunday",
    core_problem: "You lie awake at 2am with a racing mind; every mask leaks light, heats up, or slides off",
    usp: "A 340g micro-bead weave applies gentle even pressure over a gel core that stays cool for 8 hours",
    target_audience: "",
    brand_tone: "Warm and reassuring",
    seo_keywords: "weighted sleep mask, cooling eye mask",
    page_goal: "Purchase",
    sequence_type: "Welcome",
    email_count: "3",
    tone: "warm, reassuring",
  },
  {
    _label: "Kettle & Coal · coffee subscription",
    product_name: "Kettle & Coal",
    category: "Small-batch coffee subscription",
    price: "$22 / month",
    offer: "First bag free, cancel anytime",
    core_problem: "Supermarket beans are stale by the time you brew them, and good local roasters are hard to find",
    usp: "Beans roasted to order and shipped within 24 hours, matched to your taste with a 30-second quiz",
    target_audience: "Home coffee enthusiasts, 25–45, who own a grinder",
    brand_tone: "Premium and minimal",
    seo_keywords: "fresh coffee subscription, single origin beans",
    page_goal: "Start subscription",
    sequence_type: "Welcome",
    email_count: "3",
    tone: "warm, characterful",
  },
  {
    _label: "Northray · smart resistance band",
    product_name: "Northray",
    category: "Smart resistance band with a coaching app",
    price: "$129 + $9/mo app",
    offer: "Free 30-day coaching trial",
    core_problem: "You don't have time for the gym and home workouts feel aimless, so you quit after two weeks",
    usp: "Force sensors in the band track every rep and the app adapts your program in real time",
    target_audience: "Busy professionals, 30–50, training at home",
    brand_tone: "Playful and bold",
    seo_keywords: "smart resistance band, home strength training app",
    page_goal: "Buy the band",
    sequence_type: "Onboarding",
    email_count: "4",
    tone: "bold, motivating",
  },
  {
    _label: "Plotline · 5-minute journal",
    product_name: "Plotline",
    category: "Five-minute guided journal",
    price: "$29 one-time",
    offer: "Buy one, gift one free",
    core_problem: "You've bought journals before and abandoned them by week two because a blank page is intimidating",
    usp: "Three science-backed prompts a day that take five minutes and build a visible streak",
    target_audience: "First-time journalers who want a calmer mind",
    brand_tone: "Warm and reassuring",
    seo_keywords: "guided journal, 5 minute journal",
    page_goal: "Purchase",
    sequence_type: "Welcome",
    email_count: "3",
    tone: "calm, thoughtful",
  },
  {
    _label: "Rootbound · self-watering planter",
    product_name: "Rootbound",
    category: "Self-watering indoor planter",
    price: "$49 each",
    offer: "Free shipping on two or more",
    core_problem: "You love plants but forget to water them, and they die on your windowsill within a month",
    usp: "A wicking reservoir waters the roots for up to three weeks and a dial shows exactly when to refill",
    target_audience: "Apartment dwellers who keep killing their plants",
    brand_tone: "Confident and direct",
    seo_keywords: "self watering planter, indoor plant pot",
    page_goal: "Purchase",
    sequence_type: "Welcome",
    email_count: "3",
    tone: "friendly, down-to-earth",
  },
];

export default function AppPage() {
  const [active, setActive] = useState<PageType>("campaign_workspace");
  const [form, setForm] = useState<Record<string, string>>({ brand_tone: BRAND_TONES[0] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<unknown>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [engine, setEngine] = useState<string>("");
  const [exampleOpen, setExampleOpen] = useState(false);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => setEngine(d.mode))
      .catch(() => setEngine("none"));
  }, []);

  const engineLabel =
    engine === "api"
      ? "Engine · Anthropic API"
      : engine === "claude-code"
        ? "Engine · Local Claude Code"
        : engine === "demo"
          ? "Engine · Demo (no AI)"
          : "";

  const generator = GENERATOR_LIST.find((g) => g.id === active)!;
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function generate() {
    setLoading(true);
    setError(null);
    setOutput(null);
    const campaign = {
      product_name: form.product_name || "",
      category: form.category || "",
      price: form.price || "",
      offer: form.offer || "",
      core_problem: form.core_problem || "",
      usp: form.usp || "",
      target_audience: form.target_audience || "",
      brand_tone: form.brand_tone || BRAND_TONES[0],
    };
    const extra: Record<string, string> = {};
    generator.formFields.forEach((f) => (extra[f.name] = form[f.name] || ""));
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageType: active, campaign, extra }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error === "limit_reached" ? "You've hit your free plan limit — upgrade to keep generating." : data.error || "Generation failed.");
      setOutput(data.output);
      setIsDemo(!!data.demo);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed.");
    } finally {
      setLoading(false);
    }
  }

  function loadExample(ex: Record<string, string> & { _label: string }) {
    const { _label, ...fields } = ex;
    setForm(fields);
    setError(null);
    // Show the tailored static preview immediately — no generation call.
    setOutput(buildDemoOutput(active, fields as unknown as CampaignInput));
    setIsDemo(true);
    setExampleOpen(false);
  }

  return (
    <div className="aurora relative min-h-screen">
      <header className="border-b border-line">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm text-ink-muted hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Launch Command
          </Link>
          <div className="flex items-center gap-4">
            {engineLabel && (
              <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-ink-faint">
                <span className={`h-1.5 w-1.5 rounded-full ${engine === "api" ? "bg-emerald-400" : engine === "claude-code" ? "bg-amber-400" : "bg-rose-400"}`} />
                {engineLabel}
              </span>
            )}
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink-faint">Free · 3 / month</span>
          </div>
        </div>
      </header>

      <div className="container grid gap-8 py-10 lg:grid-cols-[380px_1fr]">
        {/* LEFT: brief + generator */}
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {GENERATOR_LIST.map((g) => (
              <button
                key={g.id}
                onClick={() => setActive(g.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${active === g.id ? "bg-accent-gradient text-white shadow-glow" : "glass text-ink-muted hover:text-ink"}`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="glass rounded-2xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold">{generator.label}</h2>
              <div className="relative">
                <button onClick={() => setExampleOpen((o) => !o)} className="text-xs text-accent-cyan hover:underline">
                  Try an example ▾
                </button>
                {exampleOpen && (
                  <>
                    <button aria-label="Close examples" onClick={() => setExampleOpen(false)} className="fixed inset-0 z-10 cursor-default" />
                    <div className="absolute right-0 z-20 mt-2 w-64 overflow-hidden rounded-xl border border-line bg-bg-soft shadow-xl">
                      <p className="border-b border-line px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-ink-faint">Sample briefs</p>
                      {EXAMPLES.map((ex) => (
                        <button
                          key={ex._label}
                          onClick={() => loadExample(ex)}
                          className="block w-full px-3 py-2 text-left text-xs text-ink transition-colors hover:bg-white/5"
                        >
                          {ex._label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
            <p className="mb-5 text-xs text-ink-faint">{generator.description}</p>

            <div className="space-y-4">
              {SHARED.map((f) => (
                <Field key={f.name} label={f.label} required={"required" in f && f.required}>
                  {"textarea" in f && f.textarea ? (
                    <textarea rows={2} value={form[f.name] || ""} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} className={inputCls} />
                  ) : (
                    <input value={form[f.name] || ""} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} className={inputCls} />
                  )}
                </Field>
              ))}
              <Field label="Brand tone" required>
                <select value={form.brand_tone} onChange={(e) => set("brand_tone", e.target.value)} className={inputCls}>
                  {BRAND_TONES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>

              {generator.formFields.map((f) => (
                <Field key={f.name} label={f.label} required={f.required}>
                  {f.type === "select" ? (
                    <select value={form[f.name] || f.options?.[0] || ""} onChange={(e) => set(f.name, e.target.value)} className={inputCls}>
                      {f.options?.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input value={form[f.name] || ""} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} className={inputCls} />
                  )}
                </Field>
              ))}
            </div>

            <Button onClick={generate} disabled={loading} className="mt-6 w-full">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating…</> : <><Sparkles className="h-4 w-4" /> Generate</>}
            </Button>
          </div>
        </div>

        {/* RIGHT: output */}
        <div className="min-h-[60vh]">
          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div>
          )}
          {!output && !loading && !error && (
            <div className="glass flex h-full min-h-[50vh] flex-col items-center justify-center rounded-2xl text-center text-ink-faint">
              <Sparkles className="mb-3 h-6 w-6 text-accent-cyan" />
              <p className="text-sm">Fill the brief and hit Generate.</p>
              <p className="mt-1 text-xs">Your persona carries across every generator.</p>
            </div>
          )}
          {loading && (
            <div className="glass flex h-full min-h-[50vh] items-center justify-center rounded-2xl">
              <Loader2 className="h-6 w-6 animate-spin text-accent" />
            </div>
          )}
          {output != null && (
            <div className="space-y-4">
              {isDemo && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                  <strong className="font-semibold">Demo data.</strong> This is a static sample — it was not written for your brief. Connect an AI engine (add <code className="rounded bg-black/30 px-1">ANTHROPIC_API_KEY</code> or the Claude Code CLI) to generate real copy.
                </div>
              )}
              {active === "landing_page" ? (
                <LandingPreview html={renderLandingHTML(output, form.product_name)} brandName={form.product_name || "landing-page"} />
              ) : (
                <OutputView data={output} />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-line bg-bg-soft px-3 py-2 text-sm text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent focus:ring-2 focus:ring-accent/30";

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-widest text-ink-faint">
        {label} {required && <span className="text-accent-cyan">*</span>}
      </span>
      {children}
    </label>
  );
}

/** Renders a landing_page generation as an actual webpage: live iframe preview
 *  plus the complete, downloadable HTML file. */
function LandingPreview({ html, brandName }: { html: string; brandName: string }) {
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [copied, setCopied] = useState(false);

  const fileName =
    (brandName || "landing-page")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") + ".html";

  function download() {
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function openTab() {
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(html);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked — ignore */
    }
  }

  const tabCls = (t: string) =>
    `rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
      tab === t ? "bg-accent-gradient text-white" : "glass text-ink-muted hover:text-ink"
    }`;
  const actionCls =
    "rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink hover:border-accent";

  return (
    <div className="glass overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex gap-1.5">
          <button onClick={() => setTab("preview")} className={tabCls("preview")}>Preview</button>
          <button onClick={() => setTab("code")} className={tabCls("code")}>HTML</button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={openTab} className={actionCls}>Open in new tab</button>
          <button onClick={download} className={actionCls}>Download .html</button>
          <button onClick={copy} className={actionCls}>{copied ? "Copied ✓" : "Copy HTML"}</button>
        </div>
      </div>
      {tab === "preview" ? (
        <iframe
          title="Landing page preview"
          srcDoc={html}
          className="h-[72vh] w-full bg-white"
        />
      ) : (
        <pre className="max-h-[72vh] overflow-auto bg-bg-soft p-4 text-xs leading-relaxed text-ink">
          <code>{html}</code>
        </pre>
      )}
    </div>
  );
}

/** Generic, readable renderer for the returned JSON (every field visible + editable-friendly). */
function OutputView({ data }: { data: unknown }) {
  return (
    <div className="space-y-4">
      {Object.entries(data as Record<string, unknown>).map(([key, value]) => (
        <div key={key} className="glass rounded-2xl p-6">
          <h3 className="mb-3 font-mono text-[10px] uppercase tracking-widest text-accent-cyan">{key.replace(/_/g, " ")}</h3>
          <Value value={value} />
        </div>
      ))}
    </div>
  );
}

function Value({ value }: { value: unknown }) {
  if (value == null) return null;
  if (typeof value === "string" || typeof value === "number")
    return <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{String(value)}</p>;
  if (Array.isArray(value))
    return (
      <div className="space-y-3">
        {value.map((v, i) => (
          <div key={i} className="rounded-lg border border-line bg-bg-soft/60 p-3">
            <Value value={v} />
          </div>
        ))}
      </div>
    );
  return (
    <dl className="space-y-2">
      {Object.entries(value as Record<string, unknown>).map(([k, v]) => (
        <div key={k}>
          <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-faint">{k.replace(/_/g, " ")}</dt>
          <dd className="mt-0.5"><Value value={v} /></dd>
        </div>
      ))}
    </dl>
  );
}
