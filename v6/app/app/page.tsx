"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BRAND_TONES } from "@/lib/generators/types";
import type { CampaignInput } from "@/lib/generators/types";
import type { CampaignWorkspaceOutput, LandingPageOutput, EmailSequenceOutput } from "@/lib/generators/schemas";
import { buildDemoOutput } from "@/lib/demo";
import { renderLandingHTML } from "@/lib/landing-html";
import { CampaignState, EMPTY_CAMPAIGN, loadCampaign, saveCampaign, assetCount, selectedAdCount } from "@/lib/workspace-store";
import { campaignToMarkdown } from "@/lib/export-md";
import { CopyButton } from "@/components/workspace/editable";
import { GenerationProgress } from "@/components/workspace/progress";
import { MetaAdSets } from "@/components/workspace/meta-ads";
import { GoogleAd } from "@/components/workspace/google-ads";
import { StrategyView } from "@/components/workspace/strategy";
import { EmailPlan, EmailSequence } from "@/components/workspace/emails";
import { LaunchView } from "@/components/workspace/launch";
import { LandingPreview } from "@/components/workspace/landing-preview";

/* V6 workspace: one campaign, one brief, six modules (the V4 rail pattern on
   the V5 engine). The rail is navigation, not a wizard — jump anywhere. */

const MODULES = [
  { id: "brief", n: "00", label: "Brief" },
  { id: "strategy", n: "01", label: "Strategy" },
  { id: "ads", n: "02", label: "Ads" },
  { id: "landing", n: "03", label: "Landing page" },
  { id: "emails", n: "04", label: "Emails" },
  { id: "launch", n: "05", label: "Launch" },
] as const;
type ModuleId = (typeof MODULES)[number]["id"];

const SHARED = [
  { name: "product_name", label: "Product / brand name", placeholder: "e.g. Driftwell", required: true },
  { name: "category", label: "Category", placeholder: "e.g. Weighted sleep mask", required: true },
  { name: "price", label: "Price", placeholder: "e.g. $79 one-time", required: true },
  { name: "offer", label: "Launch offer", placeholder: "e.g. 25% off launch week" },
  { name: "core_problem", label: "Core problem it solves", placeholder: "The painful problem your customer has now", required: true, textarea: true },
  { name: "usp", label: "What makes it actually work", placeholder: "Your unique mechanism / selling point", required: true, textarea: true },
  { name: "target_audience", label: "Target audience (optional)", placeholder: "Leave blank and the AI infers it", textarea: true },
] as const;

const PAGE_GOALS = ["Purchase", "Sign up", "Book a demo", "Download", "Join waitlist"];
const SEQUENCE_TYPES = ["Welcome", "Abandoned cart", "Promotional", "Re-engagement", "Newsletter", "Educational"];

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
    page_goal: "Sign up",
    sequence_type: "Welcome",
    email_count: "3",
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
    page_goal: "Purchase",
    sequence_type: "Welcome",
    email_count: "4",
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
  },
];

export default function AppPage() {
  const [c, setC] = useState<CampaignState>(EMPTY_CAMPAIGN);
  const [moduleId, setModuleId] = useState<ModuleId>("brief");
  const [adsTab, setAdsTab] = useState<"meta" | "google">("meta");
  const [busy, setBusy] = useState<null | "workspace" | "landing" | "emails">(null);
  const [error, setError] = useState<string | null>(null);
  const [engine, setEngine] = useState("");
  const [exampleOpen, setExampleOpen] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const hydrated = useRef(false);
  const latest = useRef<CampaignState>(c);
  const dirty = useRef(false);
  latest.current = c;

  useEffect(() => {
    const loaded = loadCampaign();
    if (loaded) {
      setC(loaded);
      if (loaded.workspace) setModuleId("strategy");
    }
    hydrated.current = true;
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => setEngine(d.mode))
      .catch(() => setEngine("none"));
  }, []);

  // Autosave: every change debounces into localStorage (Supabase in Phase B).
  useEffect(() => {
    if (!hydrated.current || c === EMPTY_CAMPAIGN) return;
    dirty.current = true;
    setSaveState("saving");
    const t = setTimeout(() => {
      dirty.current = false;
      setSaveState(saveCampaign(c) ? "saved" : "failed");
    }, 600);
    return () => clearTimeout(t);
  }, [c]);

  // The debounce dies with the component — flush a pending save on unmount
  // and on tab close, or the last edit before leaving is silently lost.
  useEffect(() => {
    const flush = () => {
      if (dirty.current && latest.current !== EMPTY_CAMPAIGN) {
        dirty.current = false;
        saveCampaign(latest.current);
      }
    };
    window.addEventListener("pagehide", flush);
    return () => {
      flush();
      window.removeEventListener("pagehide", flush);
    };
  }, []);

  const brief = c.brief;
  const setBrief = (k: string, v: string) => setC((s) => ({ ...s, brief: { ...s.brief, [k]: v } }));
  const patchWorkspace = (fn: (w: CampaignWorkspaceOutput) => CampaignWorkspaceOutput) =>
    setC((s) => (s.workspace ? { ...s, workspace: fn(s.workspace) } : s));

  const requiredOk = ["product_name", "category", "price", "core_problem", "usp"].every((k) => (brief[k] || "").trim());

  function campaignInput(): CampaignInput {
    return {
      product_name: brief.product_name || "",
      category: brief.category || "",
      price: brief.price || "",
      offer: brief.offer || "",
      core_problem: brief.core_problem || "",
      usp: brief.usp || "",
      target_audience: brief.target_audience || "",
      brand_tone: brief.brand_tone || BRAND_TONES[0],
    };
  }

  async function callGenerate(pageType: string, extra: Record<string, string>): Promise<{ output: unknown; demo: boolean }> {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pageType, campaign: campaignInput(), extra }),
    });
    let data: { output?: unknown; demo?: boolean; error?: string } | null = null;
    try {
      data = await res.json();
    } catch {
      /* non-JSON error page (proxy/timeout) */
    }
    if (!res.ok || !data) {
      throw new Error(
        data?.error === "limit_reached"
          ? "You've hit your free plan limit — upgrade to keep generating."
          : data?.error || `Generation failed (HTTP ${res.status}). Your previous work is untouched — try again.`
      );
    }
    return { output: data.output, demo: !!data.demo };
  }

  async function generateCampaign() {
    setBusy("workspace");
    setError(null);
    setModuleId("strategy");
    try {
      const { output, demo } = await callGenerate("campaign_workspace", { ad_set_count: brief.ad_set_count || "2" });
      const w = output as CampaignWorkspaceOutput;
      const selected: Record<string, boolean> = {};
      (w.meta_ad_sets || []).forEach((set, i) => (set.ads || []).forEach((_, j) => (selected[`${i}:${j}`] = true)));
      setC((s) => ({ ...s, workspace: w, selected, demo: { ...s.demo, workspace: demo } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed.");
      // Old content stays — never blank a workspace over a failed regeneration.
    } finally {
      setBusy(null);
    }
  }

  async function generateLanding() {
    setBusy("landing");
    setError(null);
    try {
      const { output, demo } = await callGenerate("landing_page", {
        seo_keywords: brief.seo_keywords || "",
        page_goal: brief.page_goal || PAGE_GOALS[0],
      });
      setC((s) => ({ ...s, landing: output as LandingPageOutput, demo: { ...s.demo, landing: demo } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed.");
    } finally {
      setBusy(null);
    }
  }

  async function generateEmails() {
    setBusy("emails");
    setError(null);
    try {
      const { output, demo } = await callGenerate("email_sequence", {
        sequence_type: brief.sequence_type || SEQUENCE_TYPES[0],
        email_count: brief.email_count || "3",
        tone: brief.tone || "",
      });
      setC((s) => ({ ...s, emails: output as EmailSequenceOutput, demo: { ...s.demo, emails: demo } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed.");
    } finally {
      setBusy(null);
    }
  }

  function loadExample(ex: Record<string, string> & { _label: string }) {
    // Never silently overwrite real work with a sample.
    const hasRealWork =
      (c.workspace && !c.demo.workspace) || (c.landing && !c.demo.landing) || (c.emails && !c.demo.emails);
    if (hasRealWork && !window.confirm("Load the example over your current campaign? Your generated copy and edits will be replaced.")) {
      setExampleOpen(false);
      return;
    }
    const { _label, ...fields } = ex;
    const input = fields as unknown as CampaignInput;
    const w = buildDemoOutput("campaign_workspace", input) as CampaignWorkspaceOutput;
    const selected: Record<string, boolean> = {};
    (w.meta_ad_sets || []).forEach((set, i) => (set.ads || []).forEach((_, j) => (selected[`${i}:${j}`] = true)));
    setC({
      brief: fields,
      workspace: w,
      landing: buildDemoOutput("landing_page", input) as LandingPageOutput,
      emails: buildDemoOutput("email_sequence", input) as EmailSequenceOutput,
      selected,
      demo: { workspace: true, landing: true, emails: true },
      updatedAt: Date.now(),
    });
    setError(null);
    setExampleOpen(false);
    setModuleId("strategy");
  }

  const hasContent: Record<ModuleId, boolean> = {
    brief: requiredOk,
    strategy: !!c.workspace,
    ads: !!c.workspace?.meta_ad_sets?.length,
    landing: !!c.landing,
    emails: !!(c.workspace?.email_overview?.length || c.emails),
    launch: selectedAdCount(c) > 0,
  };

  const demoHere =
    moduleId === "strategy" || moduleId === "ads" || moduleId === "launch"
      ? !!c.workspace && c.demo.workspace
      : moduleId === "landing"
        ? !!c.landing && c.demo.landing
        : moduleId === "emails"
          ? (!!c.emails && c.demo.emails) || (!c.emails && !!c.workspace?.email_overview?.length && c.demo.workspace)
          : false;

  const engineLabel =
    engine === "api" ? "AI · connected" : engine === "claude-code" ? "AI · local engine" : engine === "demo" ? "AI · sample mode" : "";

  return (
    <div className="aurora relative min-h-screen pb-24">
      <header className="border-b border-line">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm text-ink-muted hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Launch Command
          </Link>
          <div className="flex items-center gap-4">
            {engineLabel && (
              <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-ink-faint">
                <span className={`h-1.5 w-1.5 rounded-full ${engine === "api" ? "bg-emerald-600" : "bg-amber-400"}`} />
                {engineLabel}
              </span>
            )}
            {brief.product_name && (
              <span className="hidden font-mono text-[10px] uppercase tracking-widest text-ink-faint sm:inline">
                Campaign · <span className="text-ink-muted">{brief.product_name}</span>
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="container grid gap-6 py-8 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
        {/* Module rail — navigation, not a wizard */}
        <nav aria-label="Campaign modules" className="flex gap-1 overflow-x-auto pb-1 lg:sticky lg:top-6 lg:flex-col lg:self-start lg:pb-0">
          {MODULES.map((m) => (
            <button
              key={m.id}
              onClick={() => setModuleId(m.id)}
              aria-current={moduleId === m.id ? "page" : undefined}
              className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                moduleId === m.id ? "bg-accent/15 font-semibold text-ink" : "text-ink-muted hover:text-ink"
              }`}
            >
              <span className={`font-mono text-[10px] ${moduleId === m.id ? "text-accent-cyan" : "text-ink-faint"}`}>{m.n}</span>
              {m.label}
              {hasContent[m.id] && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-600" aria-label="has content" />}
            </button>
          ))}
        </nav>

        {/* Active module */}
        <main className="min-w-0">
          {error && <div className="mb-4 rounded-xl border border-rose-500/50 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}
          {demoHere && (
            <div className="mb-4 rounded-xl border border-amber-600/50 bg-amber-100/70 px-4 py-3 text-sm text-amber-800">
              <strong className="font-semibold">Sample copy</strong> — not written by AI for your brief yet. Go to{" "}
              <button onClick={() => setModuleId("brief")} className="font-semibold underline">00 Brief</button> and hit Generate campaign for real copy.
            </div>
          )}

          {/* 00 BRIEF */}
          {moduleId === "brief" && (
            <div className="max-w-2xl">
              <div className="glass rounded-2xl p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-semibold">Tell it once</h2>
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
                            <button key={ex._label} onClick={() => loadExample(ex)} className="block w-full px-3 py-2 text-left text-xs text-ink transition-colors hover:bg-black/5">
                              {ex._label}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  {SHARED.map((f) => (
                    <Field key={f.name} label={f.label} required={"required" in f && f.required}>
                      {"textarea" in f && f.textarea ? (
                        <textarea rows={2} value={brief[f.name] || ""} placeholder={f.placeholder} onChange={(e) => setBrief(f.name, e.target.value)} className={inputCls} />
                      ) : (
                        <input value={brief[f.name] || ""} placeholder={f.placeholder} onChange={(e) => setBrief(f.name, e.target.value)} className={inputCls} />
                      )}
                    </Field>
                  ))}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Brand tone" required>
                      <select value={brief.brand_tone || BRAND_TONES[0]} onChange={(e) => setBrief("brand_tone", e.target.value)} className={inputCls}>
                        {BRAND_TONES.map((t) => <option key={t}>{t}</option>)}
                      </select>
                    </Field>
                    <Field label="Meta audiences (ad sets)">
                      <select value={brief.ad_set_count || "2"} onChange={(e) => setBrief("ad_set_count", e.target.value)} className={inputCls}>
                        <option value="1">1 audience</option>
                        <option value="2">2 audiences</option>
                        <option value="3">3 audiences</option>
                      </select>
                    </Field>
                  </div>
                </div>

                <Button onClick={generateCampaign} disabled={busy !== null || !requiredOk} className="mt-6 w-full">
                  {busy === "workspace" ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating…</> : <><Sparkles className="h-4 w-4" /> Generate campaign</>}
                </Button>
                {!requiredOk ? (
                  <p className="mt-2 text-center text-xs text-amber-700">Fill the 5 required fields (*) to generate.</p>
                ) : (
                  <p className="mt-2 text-center text-xs text-ink-faint">
                    Writes strategy, Meta ad sets, the Google ad and the email plan — usually 1–2 minutes. Landing page &amp; full emails generate in their own modules.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 01 STRATEGY */}
          {moduleId === "strategy" &&
            (busy === "workspace" ? (
              <GenerationProgress engine={engine} />
            ) : c.workspace ? (
              <>
                <EditHint />
                <StrategyView
                  workspace={c.workspace}
                  onEditSummary={(t) => patchWorkspace((w) => ({ ...w, executive_summary: t }))}
                  onEditPersona={(field, t) => patchWorkspace((w) => ({ ...w, persona: { ...w.persona, [field]: t } }))}
                />
              </>
            ) : (
              <EmptyModule onBrief={() => setModuleId("brief")} />
            ))}

          {/* 02 ADS */}
          {moduleId === "ads" &&
            (busy === "workspace" ? (
              <GenerationProgress engine={engine} />
            ) : c.workspace ? (
              <div>
                <div className="mb-4 flex gap-2">
                  <button
                    onClick={() => setAdsTab("meta")}
                    aria-pressed={adsTab === "meta"}
                    className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${adsTab === "meta" ? "border-sky-600 bg-sky-100 text-sky-800" : "border-line text-ink-muted hover:text-ink"}`}
                  >
                    Meta · {c.workspace.meta_ad_sets?.length || 0} set{(c.workspace.meta_ad_sets?.length || 0) === 1 ? "" : "s"}
                  </button>
                  <button
                    onClick={() => setAdsTab("google")}
                    aria-pressed={adsTab === "google"}
                    className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${adsTab === "google" ? "border-ink/40 bg-ink/10 text-ink" : "border-line text-ink-muted hover:text-ink"}`}
                  >
                    Google · search ad
                  </button>
                </div>
                {adsTab === "meta" ? (
                  <>
                    <p className="mb-3 text-xs text-ink-faint">Click any text to edit it in place · counters track Meta&apos;s real limits · ✓ selects an ad for launch.</p>
                    <MetaAdSets
                      sets={c.workspace.meta_ad_sets || []}
                      brand={brief.product_name || ""}
                      selected={c.selected}
                      onToggle={(key) => setC((s) => ({ ...s, selected: { ...s.selected, [key]: !s.selected[key] } }))}
                      onEditSet={(si, field, t) =>
                        patchWorkspace((w) => ({
                          ...w,
                          meta_ad_sets: w.meta_ad_sets.map((set, i) => (i === si ? { ...set, [field]: t } : set)),
                        }))
                      }
                      onEditAd={(si, ai, field, t) =>
                        patchWorkspace((w) => ({
                          ...w,
                          meta_ad_sets: w.meta_ad_sets.map((set, i) =>
                            i === si ? { ...set, ads: set.ads.map((ad, j) => (j === ai ? { ...ad, [field]: t } : ad)) } : set
                          ),
                        }))
                      }
                    />
                  </>
                ) : (
                  <GoogleAd
                    google={c.workspace.google_ads}
                    brand={brief.product_name || ""}
                    onEdit={(kind, idx, t) =>
                      patchWorkspace((w) => ({
                        ...w,
                        google_ads: { ...w.google_ads, [kind]: w.google_ads[kind].map((v, i) => (i === idx ? t : v)) },
                      }))
                    }
                  />
                )}
              </div>
            ) : (
              <EmptyModule onBrief={() => setModuleId("brief")} />
            ))}

          {/* 03 LANDING PAGE */}
          {moduleId === "landing" && (
            <div className="space-y-4">
              <div className="glass flex flex-wrap items-end gap-3 rounded-2xl p-4">
                <div className="min-w-44 flex-1">
                  <Field label="SEO keywords (optional)">
                    <input value={brief.seo_keywords || ""} placeholder="e.g. weighted sleep mask" onChange={(e) => setBrief("seo_keywords", e.target.value)} className={inputCls} />
                  </Field>
                </div>
                <div className="w-44">
                  <Field label="Page goal">
                    <select value={brief.page_goal || PAGE_GOALS[0]} onChange={(e) => setBrief("page_goal", e.target.value)} className={inputCls}>
                      {PAGE_GOALS.map((g) => <option key={g}>{g}</option>)}
                    </select>
                  </Field>
                </div>
                <Button onClick={generateLanding} disabled={busy !== null || !requiredOk}>
                  {busy === "landing" ? <><Loader2 className="h-4 w-4 animate-spin" /> Writing…</> : c.landing ? "Regenerate page" : "Generate page"}
                </Button>
              </div>
              {busy === "landing" ? (
                <GenerationProgress engine={engine} />
              ) : c.landing ? (
                <LandingPreview html={renderLandingHTML(c.landing, brief.product_name)} brandName={brief.product_name || "landing-page"} />
              ) : (
                <p className="px-1 text-sm text-ink-faint">Generates a complete, downloadable landing page from the same brief{requiredOk ? "" : " — fill the brief first"}.</p>
              )}
            </div>
          )}

          {/* 04 EMAILS */}
          {moduleId === "emails" && (
            <div className="space-y-4">
              {c.workspace?.email_overview?.length ? (
                <>
                  <EditHint />
                  <EmailPlan
                  overview={c.workspace.email_overview}
                  onEdit={(i, field, t) =>
                    patchWorkspace((w) => ({
                      ...w,
                      email_overview: w.email_overview.map((e, j) => (j === i ? { ...e, [field]: t } : e)),
                    }))
                  }
                  />
                </>
              ) : null}
              <div className="glass flex flex-wrap items-end gap-3 rounded-2xl p-4">
                <div className="w-48">
                  <Field label="Sequence type">
                    <select value={brief.sequence_type || SEQUENCE_TYPES[0]} onChange={(e) => setBrief("sequence_type", e.target.value)} className={inputCls}>
                      {SEQUENCE_TYPES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </Field>
                </div>
                <div className="w-28">
                  <Field label="Emails (1–7)">
                    <input
                      value={brief.email_count || "3"}
                      inputMode="numeric"
                      onChange={(e) => setBrief("email_count", e.target.value.replace(/[^0-9]/g, "").slice(0, 1))}
                      onBlur={() => setBrief("email_count", String(Math.min(7, Math.max(1, parseInt(brief.email_count || "3", 10) || 3))))}
                      className={inputCls}
                    />
                  </Field>
                </div>
                <Button onClick={generateEmails} disabled={busy !== null || !requiredOk}>
                  {busy === "emails" ? <><Loader2 className="h-4 w-4 animate-spin" /> Writing…</> : c.emails ? "Regenerate copy" : "Write full email copy"}
                </Button>
              </div>
              {busy === "emails" ? (
                <GenerationProgress engine={engine} />
              ) : c.emails?.emails?.length ? (
                <EmailSequence
                  emails={c.emails.emails}
                  onEdit={(i, field, t) =>
                    setC((s) =>
                      s.emails ? { ...s, emails: { emails: s.emails.emails.map((e, j) => (j === i ? { ...e, [field]: t } : e)) } } : s
                    )
                  }
                />
              ) : (
                <p className="px-1 text-sm text-ink-faint">The send plan above is the strategy; this writes the actual email copy with A/B subject lines and merge tags.</p>
              )}
            </div>
          )}

          {/* 05 LAUNCH */}
          {moduleId === "launch" && (
            <LaunchView
              selectedCount={selectedAdCount(c)}
              setCount={c.workspace?.meta_ad_sets?.length || 0}
              budget={brief.daily_budget || "50"}
              onBudget={(v) => setBrief("daily_budget", v)}
            />
          )}
        </main>
      </div>

      {/* Persistent action bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg-raised/90 backdrop-blur">
        <div className="container flex h-14 items-center justify-between gap-3">
          <span className="text-xs text-ink-muted">
            <b className="text-ink">{assetCount(c)}</b>
            <span className="hidden sm:inline"> assets</span>
            <span className={`ml-3 font-mono text-[10px] uppercase tracking-widest ${saveState === "failed" ? "text-amber-700" : "text-emerald-700"}`}>
              {saveState === "saving" ? "Saving…" : saveState === "failed" ? "Couldn't save — copy your work out" : saveState === "saved" || c.updatedAt ? "Saved ✓" : ""}
            </span>
          </span>
          <span className="flex items-center gap-2">
            {assetCount(c) > 0 && (
              <span className="hidden sm:block">
                <CopyButton text={() => campaignToMarkdown(c)} label="Copy all as text" />
              </span>
            )}
            <Button size="sm" onClick={() => setModuleId("launch")}>
              <span className="hidden sm:inline">Review &amp; launch →</span>
              <span className="sm:hidden">Launch →</span>
            </Button>
          </span>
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

function EditHint() {
  return <p className="mb-3 text-xs text-ink-faint">Click any text to edit it in place — changes save automatically.</p>;
}

function EmptyModule({ onBrief }: { onBrief: () => void }) {
  return (
    <div className="glass flex min-h-[40vh] flex-col items-center justify-center rounded-2xl text-center">
      <Sparkles className="mb-3 h-6 w-6 text-accent-cyan" />
      <p className="text-sm text-ink-muted">Nothing here yet.</p>
      <button onClick={onBrief} className="mt-1 text-sm text-accent-cyan hover:underline">
        Fill the brief and generate the campaign →
      </button>
    </div>
  );
}
