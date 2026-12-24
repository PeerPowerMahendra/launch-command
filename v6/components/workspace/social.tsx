"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CampaignInput } from "@/lib/generators/types";
import {
  CHANNEL_OPTIONS,
  CADENCE_OPTIONS,
  buildSlots,
  launchDayFromDates,
  type SocialPillarsOutput,
  type SocialCalendarOutput,
  type SocialCalendarPost,
  type SocialPostOutput,
} from "@/lib/generators/social";
import { Editable, CopyButton } from "./editable";
import { GenerationProgress } from "./progress";

/* Organic Social — three GATED steps (UPGRADES.md Tier 4). The gates exist
   because a weak pillar would spread to all 30 posts: the user approves the
   pillars before the calendar is built, and the calendar before captions.
   Self-contained: owns its fetches and hands every state change to the
   orchestrator via onState, so it persists inside the campaign object. */

/* ── state the orchestrator stores ───────────────────────────────── */

export type SocialState = {
  channels: string; // one of CHANNEL_OPTIONS
  cadence: string; // one of CADENCE_OPTIONS
  launch_date: string; // YYYY-MM-DD or ""
  promotion_start: string; // YYYY-MM-DD or ""
  pillars: SocialPillarsOutput | null;
  pillarsApproved: boolean;
  calendar: SocialCalendarOutput | null;
  calendarApproved: boolean;
  /** Captions keyed by calendar row index (string keys so JSON round-trips). */
  captions: Record<string, SocialPostOutput>;
  /** Per-asset demo flags, same reasoning as CampaignState.demo. */
  demo: { pillars: boolean; calendar: boolean; captions: boolean };
};

export const EMPTY_SOCIAL: SocialState = {
  channels: CHANNEL_OPTIONS[0], // "Instagram"
  cadence: CADENCE_OPTIONS[0], // "3 posts a week"
  launch_date: "",
  promotion_start: "",
  pillars: null,
  pillarsApproved: false,
  calendar: null,
  calendarApproved: false,
  captions: {},
  demo: { pillars: false, calendar: false, captions: false },
};

export type SocialViewProps = {
  /** The shared brief fields — read once on mount for launch/promotion dates. */
  brief: Record<string, string>;
  /** The validated shared brief, the same object the other generators get. */
  campaignInput: CampaignInput;
  /** Engine mode from /api/status ("api" | "claude-code" | "demo" | "none"). */
  engine: string;
  /** Stored social state from the campaign object. Read once on mount. */
  initialState?: SocialState | null;
  /** Called with the complete new state after every change — persist it as-is. */
  onState: (state: SocialState) => void;
};

export function SocialView({ brief, campaignInput, engine, initialState, onState }: SocialViewProps) {
  const [s, setS] = useState<SocialState>(() => ({
    ...EMPTY_SOCIAL,
    ...(initialState || {}),
    launch_date: initialState?.launch_date || brief.launch_date || "",
    promotion_start: initialState?.promotion_start || brief.promotion_start || "",
    demo: { ...EMPTY_SOCIAL.demo, ...(initialState?.demo || {}) },
  }));
  const [busy, setBusy] = useState<null | "pillars" | "calendar" | "caption">(null);
  const [rowBusy, setRowBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickedRow, setPickedRow] = useState(0);

  // Report every state change upward (skip the mount echo).
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    onState(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s]);

  const patch = (fn: (prev: SocialState) => SocialState) => setS(fn);

  const posts = s.calendar?.posts ?? [];
  const picked = Math.min(pickedRow, Math.max(0, posts.length - 1));
  const postCount = /daily/i.test(s.cadence) ? 30 : 12;
  const step2Unlocked = s.pillarsApproved && !!s.pillars?.pillars?.length;
  const step3Unlocked = step2Unlocked && s.calendarApproved && posts.length > 0;
  const anyBusy = busy !== null || rowBusy !== null;

  /* ── API (same contract as the orchestrator's callGenerate) ────── */

  async function callGenerate(pageType: string, extra: Record<string, string>): Promise<{ output: unknown; demo: boolean }> {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pageType, campaign: campaignInput, extra }),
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

  const sharedExtra = () => ({
    channels: s.channels,
    cadence: s.cadence,
    launch_date: s.launch_date,
    promotion_start: s.promotion_start,
  });

  async function generatePillars() {
    setBusy("pillars");
    setError(null);
    try {
      const { output, demo } = await callGenerate("social_pillars", sharedExtra());
      // Demo mode has no social sample on the server — build one here so the
      // whole flow stays walkable, clearly flagged as sample copy.
      const pillars = demo ? samplePillars(campaignInput) : (output as SocialPillarsOutput);
      // New pillars re-lock the later steps (content is kept, approval isn't).
      patch((p) => ({ ...p, pillars, pillarsApproved: false, demo: { ...p.demo, pillars: demo } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed.");
      // Old pillars stay — never blank approved work over a failed regeneration.
    } finally {
      setBusy(null);
    }
  }

  async function generateCalendar() {
    if (
      Object.keys(s.captions).length &&
      !window.confirm("Build a new calendar? The captions you wrote belong to the old posts and will be removed.")
    )
      return;
    setBusy("calendar");
    setError(null);
    try {
      const { output, demo } = await callGenerate("social_calendar", {
        ...sharedExtra(),
        approved_pillars: JSON.stringify(s.pillars?.pillars ?? []),
      });
      const calendar = demo ? sampleCalendar(campaignInput, s) : (output as SocialCalendarOutput);
      patch((p) => ({ ...p, calendar, calendarApproved: false, captions: {}, demo: { ...p.demo, calendar: demo } }));
      setPickedRow(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed.");
    } finally {
      setBusy(null);
    }
  }

  async function regenerateRow(i: number) {
    const row = posts[i];
    if (!row) return;
    setRowBusy(i);
    setError(null);
    try {
      const { output, demo } = await callGenerate("social_calendar", {
        ...sharedExtra(),
        approved_pillars: JSON.stringify(s.pillars?.pillars ?? []),
        regenerate_row: JSON.stringify(row),
      });
      const fresh = demo ? sampleRow(campaignInput, row) : (output as SocialCalendarOutput).posts?.[0];
      if (!fresh) throw new Error("The engine returned no replacement post — the old row is untouched.");
      patch((p) => {
        if (!p.calendar) return p;
        const nextPosts = p.calendar.posts.map((r, j) => (j === i ? { ...fresh, day: fresh.day || r.day } : r));
        // A caption written for the old row no longer matches — drop just that one.
        const captions = { ...p.captions };
        delete captions[String(i)];
        return { ...p, calendar: { posts: nextPosts }, captions, demo: { ...p.demo, calendar: p.demo.calendar || demo } };
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed.");
    } finally {
      setRowBusy(null);
    }
  }

  async function generateCaption() {
    const row = posts[picked];
    if (!row) return;
    setBusy("caption");
    setError(null);
    try {
      const { output, demo } = await callGenerate("social_post", {
        channels: s.channels,
        launch_date: s.launch_date,
        promotion_start: s.promotion_start,
        post: JSON.stringify(row),
      });
      const cap = demo ? samplePost(campaignInput, row) : (output as SocialPostOutput);
      patch((p) => ({ ...p, captions: { ...p.captions, [String(picked)]: cap }, demo: { ...p.demo, captions: demo } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed.");
    } finally {
      setBusy(null);
    }
  }

  /* ── edits ──────────────────────────────────────────────────────── */

  const editPillar = (i: number, field: "name" | "promise", t: string) =>
    patch((p) =>
      p.pillars
        ? { ...p, pillars: { pillars: p.pillars.pillars.map((pl, j) => (j === i ? { ...pl, [field]: t } : pl)) } }
        : p
    );

  const editTopic = (i: number, j: number, t: string) =>
    patch((p) =>
      p.pillars
        ? {
            ...p,
            pillars: {
              pillars: p.pillars.pillars.map((pl, k) =>
                k === i ? { ...pl, example_topics: pl.example_topics.map((x, l) => (l === j ? t : x)) } : pl
              ),
            },
          }
        : p
    );

  const editCell = (i: number, field: keyof SocialCalendarPost, t: string) =>
    patch((p) =>
      p.calendar ? { ...p, calendar: { posts: p.calendar.posts.map((r, j) => (j === i ? { ...r, [field]: t } : r)) } } : p
    );

  const editCaption = (field: keyof SocialPostOutput, t: string) =>
    patch((p) => {
      const cur = p.captions[String(picked)];
      return cur ? { ...p, captions: { ...p.captions, [String(picked)]: { ...cur, [field]: t } } } : p;
    });

  /* ── export ─────────────────────────────────────────────────────── */

  const tsv = () => {
    const clean = (x: string) => (x || "").replace(/[\t\r\n]+/g, " ").trim();
    const rows = posts.map((r) => [r.day, r.pillar, r.hook, r.format, r.visual_direction].map(clean).join("\t"));
    return ["Day\tPillar\tHook\tFormat\tVisual direction", ...rows].join("\n");
  };

  const caption = s.captions[String(picked)];
  const captionMax = s.channels.includes("LinkedIn") ? 1300 : 2200;
  const datesMissing = !launchDayFromDates(s.promotion_start, s.launch_date);

  /* ── render ─────────────────────────────────────────────────────── */

  return (
    <div className="space-y-6">
      {error && <div className="rounded-xl border border-rose-500/50 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}

      {/* STEP 1 · PILLARS */}
      <section className="glass rounded-2xl p-6">
        <StepHeader n="Step 1" title="Content pillars" done={s.pillarsApproved} />
        <p className="mb-4 text-xs text-ink-faint">
          The 3 themes every post belongs to. Get these right first — a weak pillar spreads into every one of the {postCount} posts.
        </p>

        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div className="w-52">
            <Field label="Channels">
              <select value={s.channels} onChange={(e) => patch((p) => ({ ...p, channels: e.target.value }))} className={inputCls}>
                {CHANNEL_OPTIONS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="w-44">
            <Field label="Posting cadence">
              <select value={s.cadence} onChange={(e) => patch((p) => ({ ...p, cadence: e.target.value }))} className={inputCls}>
                {CADENCE_OPTIONS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          </div>
          <Button onClick={generatePillars} disabled={anyBusy}>
            {busy === "pillars" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Generating…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> {s.pillars ? "Regenerate pillars" : "Generate pillars"} · 1 paid request
              </>
            )}
          </Button>
        </div>

        {busy === "pillars" ? (
          <GenerationProgress engine={engine} />
        ) : s.pillars?.pillars?.length ? (
          <>
            {s.demo.pillars && <DemoBanner />}
            <p className="mb-3 text-xs text-ink-faint">Click any text to edit it in place — fix anything weak before you approve.</p>
            <div className="grid gap-4 sm:grid-cols-3">
              {s.pillars.pillars.map((pl, i) => (
                <div key={i} className="rounded-xl border border-line bg-bg-soft p-4">
                  <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-accent-cyan">Pillar {i + 1}</p>
                  <div className="text-[15px] font-semibold">
                    <Editable value={pl.name} onCommit={(t) => editPillar(i, "name", t)} label={`Pillar ${i + 1} name`} />
                  </div>
                  <div className="mt-1.5 text-sm text-ink-muted">
                    <Editable value={pl.promise} onCommit={(t) => editPillar(i, "promise", t)} label={`Pillar ${i + 1} promise`} multiline />
                  </div>
                  <p className="mb-1 mt-3 font-mono text-[10px] uppercase tracking-widest text-ink-faint">Example topics</p>
                  <ul className="space-y-1.5">
                    {pl.example_topics.map((t, j) => (
                      <li key={j} className="flex gap-2 text-xs text-ink-muted">
                        <span aria-hidden="true" className="text-accent-cyan">·</span>
                        <Editable value={t} onCommit={(x) => editTopic(i, j, x)} className="flex-1" label={`Pillar ${i + 1} topic ${j + 1}`} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {s.pillarsApproved ? (
                <>
                  <ApprovedBadge label="Pillars approved" />
                  <button
                    onClick={() => patch((p) => ({ ...p, pillarsApproved: false }))}
                    className="text-xs text-ink-muted underline-offset-2 hover:underline"
                  >
                    Un-approve to rework them
                  </button>
                </>
              ) : (
                <>
                  <Button onClick={() => patch((p) => ({ ...p, pillarsApproved: true }))} disabled={anyBusy}>
                    Approve pillars →
                  </Button>
                  <span className="text-xs text-ink-faint">Approving unlocks the calendar. You can still edit the text later.</span>
                </>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm text-ink-faint">
            Pick your channels and cadence, then generate. You review and approve each step before the next one builds on it.
          </p>
        )}
      </section>

      {/* STEP 2 · CALENDAR */}
      <section className="glass rounded-2xl p-6">
        <StepHeader n="Step 2" title={/daily/i.test(s.cadence) ? "30-day posting calendar" : "4-week posting calendar"} done={s.calendarApproved && step2Unlocked} />
        {!step2Unlocked ? (
          <LockedNote text={`Locked — approve your pillars in step 1 first. A weak pillar would spread into all ${postCount} posts.`} />
        ) : (
          <>
            <p className="mb-4 text-xs text-ink-faint">
              Posts before the launch date build interest and never sell. From the launch date they may link to the product.
              {datesMissing ? " No dates yet — the plan assumes launch at the start of week 3." : ""}
            </p>
            <div className="mb-4 flex flex-wrap items-end gap-3">
              <div className="w-44">
                <Field label="Promotion start (day 1)">
                  <input
                    type="date"
                    value={s.promotion_start}
                    onChange={(e) => patch((p) => ({ ...p, promotion_start: e.target.value }))}
                    className={inputCls}
                  />
                </Field>
              </div>
              <div className="w-44">
                <Field label="Launch date">
                  <input
                    type="date"
                    value={s.launch_date}
                    onChange={(e) => patch((p) => ({ ...p, launch_date: e.target.value }))}
                    className={inputCls}
                  />
                </Field>
              </div>
              <Button onClick={generateCalendar} disabled={anyBusy}>
                {busy === "calendar" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Planning…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" /> {posts.length ? "Regenerate calendar" : `Generate calendar · ${postCount} posts`} · 1 paid request
                  </>
                )}
              </Button>
            </div>

            {busy === "calendar" ? (
              <GenerationProgress engine={engine} />
            ) : posts.length ? (
              <>
                {s.demo.calendar && <DemoBanner />}
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-ink-faint">Click any cell to edit it · ↻ rewrites one row with a different angle (1 paid request).</p>
                  <span className="flex items-center gap-2">
                    <CopyButton text={tsv} label="Copy as spreadsheet" />
                    <span className="hidden text-[11px] text-ink-faint sm:inline">paste into Google Sheets or Excel</span>
                  </span>
                </div>
                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full min-w-[760px] text-sm">
                    <thead>
                      <tr className="border-b border-line bg-bg-soft text-left font-mono text-[10px] uppercase tracking-widest text-ink-faint">
                        <th scope="col" className="px-3 py-2 font-medium">Day</th>
                        <th scope="col" className="px-3 py-2 font-medium">Pillar</th>
                        <th scope="col" className="px-3 py-2 font-medium">Hook</th>
                        <th scope="col" className="px-3 py-2 font-medium">Format</th>
                        <th scope="col" className="px-3 py-2 font-medium">Visual direction</th>
                        <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {posts.map((r, i) => (
                        <tr key={i} className="border-b border-line align-top last:border-0">
                          <td className="w-28 whitespace-nowrap px-3 py-2 font-mono text-[11px] font-semibold tracking-wider text-accent-cyan">
                            <Editable value={r.day} onCommit={(t) => editCell(i, "day", t)} label={`Row ${i + 1} day`} />
                          </td>
                          <td className="w-36 px-3 py-2 text-xs text-ink-muted">
                            <Editable value={r.pillar} onCommit={(t) => editCell(i, "pillar", t)} label={`Row ${i + 1} pillar`} />
                          </td>
                          <td className="min-w-[16rem] px-3 py-2 text-ink">
                            <Editable value={r.hook} onCommit={(t) => editCell(i, "hook", t)} label={`Row ${i + 1} hook`} />
                          </td>
                          <td className="w-24 px-3 py-2 text-xs text-ink-muted">
                            <Editable value={r.format} onCommit={(t) => editCell(i, "format", t)} label={`Row ${i + 1} format`} />
                          </td>
                          <td className="min-w-[16rem] px-3 py-2 text-xs text-ink-muted">
                            <Editable value={r.visual_direction} onCommit={(t) => editCell(i, "visual_direction", t)} label={`Row ${i + 1} visual direction`} />
                          </td>
                          <td className="w-10 px-2 py-2 text-right">
                            <button
                              onClick={() => regenerateRow(i)}
                              disabled={anyBusy}
                              aria-label={`Regenerate row ${i + 1} (${r.day})`}
                              title="Rewrite this row with a different angle · 1 paid request"
                              className="rounded-md px-1.5 py-0.5 text-sm text-ink-muted transition-colors hover:bg-accent/15 hover:text-accent-cyan disabled:opacity-40"
                            >
                              {rowBusy === i ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "↻"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {s.calendarApproved ? (
                    <>
                      <ApprovedBadge label="Calendar approved" />
                      <button
                        onClick={() => patch((p) => ({ ...p, calendarApproved: false }))}
                        className="text-xs text-ink-muted underline-offset-2 hover:underline"
                      >
                        Un-approve to rework it
                      </button>
                    </>
                  ) : (
                    <>
                      <Button onClick={() => patch((p) => ({ ...p, calendarApproved: true }))} disabled={anyBusy}>
                        Approve calendar →
                      </Button>
                      <span className="text-xs text-ink-faint">Approving unlocks captions — write them only for a plan you trust.</span>
                    </>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-ink-faint">
                Builds {postCount} posts on your approved pillars, with every day slot fixed by the app — the AI only writes the words.
              </p>
            )}
          </>
        )}
      </section>

      {/* STEP 3 · CAPTIONS */}
      <section className="glass rounded-2xl p-6">
        <StepHeader n="Step 3" title="Captions, one post at a time" done={false} />
        {!step3Unlocked ? (
          <LockedNote text="Locked — approve your calendar in step 2 first. Captions are written from the approved plan." />
        ) : (
          <>
            <p className="mb-4 text-xs text-ink-faint">
              Pick a post from the calendar and write everything needed to produce it: on-screen text, the caption, and a prompt for an image tool.
            </p>
            <div className="mb-4 flex flex-wrap items-end gap-3">
              <div className="min-w-64 flex-1">
                <Field label="Post to write">
                  <select value={String(picked)} onChange={(e) => setPickedRow(parseInt(e.target.value, 10) || 0)} className={inputCls}>
                    {posts.map((r, i) => (
                      <option key={i} value={i}>
                        {r.day} — {(r.hook || r.pillar || "post").slice(0, 60)}
                        {s.captions[String(i)] ? " ✓" : ""}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <Button onClick={generateCaption} disabled={anyBusy}>
                {busy === "caption" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Writing…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" /> {caption ? "Rewrite this post" : "Write this post"} · 1 paid request
                  </>
                )}
              </Button>
            </div>

            {busy === "caption" ? (
              <GenerationProgress engine={engine} />
            ) : caption ? (
              <>
                {s.demo.captions && <DemoBanner />}
                <div className="space-y-4">
                  <div className="rounded-xl border border-line bg-bg-soft p-4">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <h4 className="font-mono text-[10px] uppercase tracking-widest text-accent-cyan">On-screen text · first 3 seconds</h4>
                      <CopyButton text={() => caption.on_screen_text} label="Copy" />
                    </div>
                    <div className="text-[15px] font-semibold">
                      <Editable value={caption.on_screen_text} onCommit={(t) => editCaption("on_screen_text", t)} label="On-screen text" />
                    </div>
                  </div>

                  <div className="rounded-xl border border-line bg-bg-soft p-4">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <h4 className="font-mono text-[10px] uppercase tracking-widest text-accent-cyan">Caption · {s.channels}</h4>
                      <CopyButton text={() => caption.caption} label="Copy caption" />
                    </div>
                    <CountedCaption value={caption.caption} max={captionMax} onCommit={(t) => editCaption("caption", t)} />
                  </div>

                  <div className="rounded-xl border border-line bg-bg-soft p-4">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <h4 className="font-mono text-[10px] uppercase tracking-widest text-accent-cyan">Prompt for an image or video tool</h4>
                      <CopyButton text={() => caption.image_prompt} label="Copy prompt" />
                    </div>
                    <div className="whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">
                      <Editable value={caption.image_prompt} onCommit={(t) => editCaption("image_prompt", t)} label="Image tool prompt" multiline />
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-ink-faint">Nothing written for this post yet — pick a row above and generate its caption.</p>
            )}
          </>
        )}
      </section>
    </div>
  );
}

/* ── small UI pieces ─────────────────────────────────────────────── */

const inputCls =
  "w-full rounded-lg border border-line bg-bg-soft px-3 py-2 text-sm text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent focus:ring-2 focus:ring-accent/30";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-widest text-ink-faint">{label}</span>
      {children}
    </label>
  );
}

function StepHeader({ n, title, done }: { n: string; title: string; done: boolean }) {
  return (
    <div className="mb-1 flex items-center gap-3">
      <span className="font-mono text-[10px] uppercase tracking-widest text-accent-cyan">{n}</span>
      <h3 className="font-semibold">{title}</h3>
      {done && <span className="ml-auto rounded-full bg-emerald-600/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">Approved ✓</span>}
    </div>
  );
}

function ApprovedBadge({ label }: { label: string }) {
  return <span className="rounded-full bg-emerald-600/15 px-3 py-1 text-xs font-semibold text-emerald-700">{label} ✓</span>;
}

function LockedNote({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed border-line bg-bg-soft px-4 py-6 text-center text-sm text-ink-faint">{text}</p>;
}

/** The inline sample-copy banner (same amber pattern as the orchestrator's). */
function DemoBanner() {
  return (
    <div className="mb-3 rounded-xl border border-amber-600/50 bg-amber-100/70 px-3 py-2 text-xs text-amber-800">
      <strong className="font-semibold">Sample copy</strong> — not written by AI for your brief yet. Connect the AI engine and generate again for real copy.
    </div>
  );
}

/** Caption editor with a live counter against the channel's advisory limit. */
function CountedCaption({ value, max, onCommit }: { value: string; max: number; onCommit: (t: string) => void }) {
  const [len, setLen] = useState(value.length);
  useEffect(() => setLen(value.length), [value]);
  const over = len > max;
  return (
    <div>
      <Editable
        value={value}
        onCommit={(t) => {
          setLen(t.length);
          onCommit(t);
        }}
        onLive={(t) => setLen(t.length)}
        multiline
        label="Caption"
        className="whitespace-pre-wrap text-sm leading-relaxed text-ink-muted"
      />
      <div className={`mt-1 text-right font-mono text-[11px] tracking-wider ${over ? "text-amber-700" : "text-ink-faint"}`}>
        <b className={over ? "text-amber-700" : "text-emerald-700"}>{len}</b>/{max}
        {over ? " — longer than this channel likes, the end may be hidden" : ""}
      </div>
    </div>
  );
}

/* ── sample (demo-mode) content ──────────────────────────────────────
   The server's demo builder doesn't cover the social generators, so demo
   mode gets honest sample content built here from the brief — always shown
   under the amber "Sample copy" banner, never mistaken for real copy. */

function lc(s: string): string {
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}
function clause(s: string | undefined, fallback: string): string {
  const t = (s || "").trim().replace(/\s+/g, " ").replace(/[.。]+$/, "");
  return t || fallback;
}

function samplePillars(c: CampaignInput): SocialPillarsOutput {
  const name = clause(c.product_name, "Your product");
  const problem = clause(c.core_problem, "the problem your customer lives with");
  const mech = clause(c.usp, "the way it actually works");
  const who = clause(c.target_audience, "your audience");
  return {
    pillars: [
      {
        name: "Understand the problem",
        promise: `Teach ${lc(who)} why ${lc(problem)} keeps happening — and what actually helps.`,
        example_topics: [
          `The 3 most common mistakes people make with ${lc(problem)}`,
          "A 30-second explainer: what causes it in the first place",
          "Myth vs fact: the popular fixes that don't work, and why",
        ],
      },
      {
        name: "Real people, real words",
        promise: "Put customers and followers at the centre — their questions, stories and results.",
        example_topics: [
          "[ADD: customer photo or story] — repost it with a thank-you",
          `Ask followers: what have you already tried for ${lc(problem)}?`,
          "[ADD: a real question from your DMs] — answer it in public",
        ],
      },
      {
        name: `How ${name} works`,
        promise: `Show the mechanism — ${lc(mech)} — without turning every post into an ad.`,
        example_topics: [
          "Behind the scenes: why it's built this way",
          "One feature, one post: show it doing its job",
          "Founder note: the moment we knew we had to build this",
        ],
      },
    ],
  };
}

function sampleCalendar(c: CampaignInput, st: SocialState): SocialCalendarOutput {
  const name = clause(c.product_name, "the product");
  const problem = clause(c.core_problem, "the problem");
  const pillarNames = st.pillars?.pillars?.map((p) => p.name || "Pillar") ?? ["Education", "Community", "Product"];
  const slots = buildSlots(st.cadence, launchDayFromDates(st.promotion_start, st.launch_date));
  const preHooks = [
    `One reason ${lc(problem)} keeps coming back`,
    `[ADD: a real follower question about ${lc(problem)}] — answered`,
    `We're building something for ${lc(problem)}. Here's the first clue.`,
  ];
  const postHooks = [
    `It's live: ${name} is here`,
    `How ${name} handles ${lc(problem)} — shown, not claimed`,
    `[ADD: first customer reaction] — what week one looked like`,
  ];
  return {
    posts: slots.map((slot, i) => ({
      day: slot.day,
      pillar: pillarNames[i % pillarNames.length] || "Pillar",
      hook: slot.prelaunch ? preHooks[i % preHooks.length] : postHooks[i % postHooks.length],
      format: ["Reel", "Carousel", "Post"][i % 3],
      visual_direction: slot.prelaunch
        ? "Close-up of the everyday moment the problem strikes — natural light, no product in frame."
        : `${name} in use, one clear benefit as on-screen text, clean background.`,
    })),
  };
}

function sampleRow(c: CampaignInput, row: SocialCalendarPost): SocialCalendarPost {
  const problem = clause(c.core_problem, "the problem");
  return {
    ...row,
    hook: `A different angle: the day ${lc(problem)} stopped being normal for you`,
    format: row.format === "Reel" ? "Carousel" : "Reel",
    visual_direction: "Split frame: the old workaround on the left, the calmer after-state on the right.",
  };
}

function samplePost(c: CampaignInput, row: SocialCalendarPost): SocialPostOutput {
  const name = clause(c.product_name, "the product");
  const mech = clause(c.usp, "how it works");
  const tag = (x: string) => (x || "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20) || "launch";
  return {
    on_screen_text: (row.hook || `The honest fix for ${lc(clause(c.core_problem, "the problem"))}`).slice(0, 80),
    caption: [
      row.hook || "Here's the short version.",
      "",
      `The short version: ${lc(mech)}.`,
      "",
      "[ADD: one concrete detail or a real customer line]",
      "",
      "Follow along — more soon.",
      "",
      `#${tag(name)} #${tag(clause(c.category, "launch"))}`,
    ].join("\n"),
    image_prompt: `${row.visual_direction || "Product close-up on a clean surface"} — shot as a ${row.format || "Post"}, natural window light, uncluttered background, no text in the image except the on-screen line, vertical 4:5.`,
  };
}
