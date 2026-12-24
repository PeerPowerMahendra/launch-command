"use client";

import type { CampaignWorkspaceOutput } from "@/lib/generators/schemas";
import { Editable, EditableCounted, CopyButton } from "./editable";

/* Meta ads rendered as in-feed previews (ported from V4): an ad you can see
   and judge, not JSON. Every text field is editable in place with live
   counters against Meta's real limits. The checkbox selects the ad for launch. */

export const META_LIMITS = { primary_text: 125, headline: 40, description: 30 } as const;

type AdSet = CampaignWorkspaceOutput["meta_ad_sets"][number];
type Ad = AdSet["ads"][number];

function adToText(set: AdSet, ad: Ad): string {
  return [
    `Ad (${ad.angle || "variant"}) — ${set.name}`,
    `Primary text: ${ad.primary_text}`,
    `Headline: ${ad.headline}`,
    `Description: ${ad.description}`,
    `CTA: ${ad.cta}`,
    `Visual idea: ${ad.visual_idea}`,
  ].join("\n");
}

function setToText(set: AdSet): string {
  return [
    `Ad Set — ${set.name}`,
    `Audience: ${set.audience}`,
    `Targeting: ${set.targeting}`,
    "",
    ...(set.ads || []).map((ad) => adToText(set, ad)),
  ].join("\n");
}

export function MetaAdSets({
  sets,
  brand,
  selected,
  onToggle,
  onEditSet,
  onEditAd,
}: {
  sets: AdSet[];
  brand: string;
  selected: Record<string, boolean>;
  onToggle: (key: string) => void;
  onEditSet: (setIdx: number, field: "name" | "audience" | "targeting", text: string) => void;
  onEditAd: (setIdx: number, adIdx: number, field: "primary_text" | "headline" | "description" | "cta" | "visual_idea", text: string) => void;
}) {
  const initial = (brand || "B").trim().charAt(0).toUpperCase() || "B";
  return (
    <div className="space-y-5">
      {sets.map((set, si) => (
        <div key={si} className="glass rounded-2xl p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">Ad Set {si + 1}</span>
            <Editable value={set.name} onCommit={(t) => onEditSet(si, "name", t)} className="text-sm font-semibold" label="Ad set name" placeholder="Audience name" />
            <span className="ml-auto"><CopyButton text={() => setToText(set)} label="Copy set" /></span>
            <div className="w-full text-xs text-ink-muted">
              <Editable value={set.audience} onCommit={(t) => onEditSet(si, "audience", t)} className="inline" label="Audience description" placeholder="Who this audience is" />
            </div>
            <div className="w-full font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              targeting · <Editable value={set.targeting} onCommit={(t) => onEditSet(si, "targeting", t)} className="inline normal-case tracking-normal" label="Targeting" placeholder="geo · interests · placements" />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {(set.ads || []).map((ad, ai) => {
              const key = `${si}:${ai}`;
              const checked = !!selected[key];
              return (
                <div key={ai} className={`relative rounded-xl border bg-bg-soft transition-colors ${checked ? "border-accent" : "border-line"}`}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={`Select ad ${ai + 1} of ad set ${si + 1} for launch`}
                    onClick={() => onToggle(key)}
                    className={`absolute right-2.5 top-2.5 z-10 flex h-6 w-6 items-center justify-center rounded-md border text-[12px] font-bold transition-colors after:absolute after:-inset-2 after:content-[''] focus-visible:ring-2 focus-visible:ring-accent ${
                      checked ? "border-accent bg-accent text-white" : "border-ink/25 bg-white text-transparent hover:border-ink/50"
                    }`}
                  >
                    ✓
                  </button>

                  <div className="flex items-center gap-2 p-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-gradient text-xs font-bold text-white">{initial}</span>
                    <span>
                      <span className="block text-xs font-semibold leading-tight">{brand || "Your brand"}</span>
                      <span className="block text-[10px] text-ink-faint">Sponsored</span>
                    </span>
                    {ad.angle && <span className="ml-auto mr-7 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent-cyan">{ad.angle}</span>}
                  </div>

                  <div className="px-3 pb-2 text-xs text-ink-muted">
                    <EditableCounted value={ad.primary_text} max={META_LIMITS.primary_text} label="Primary text" measure={(t) => t.split("\n")[0].length} counterLabel="first line" overMessage="Meta hides text past ~125 — put the hook in the first line" onCommit={(t) => onEditAd(si, ai, "primary_text", t)} />
                  </div>

                  <div className="flex h-14 items-center justify-center border-t border-line bg-gradient-to-br from-accent/5 to-accent-cyan/10 font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                    creative · added at launch
                  </div>
                  <div className="border-b border-line px-3 py-1.5 text-[11px] text-ink-muted">
                    <span className="font-mono text-[9px] uppercase tracking-wider text-ink-faint">visual idea · </span>
                    <Editable value={ad.visual_idea || ""} onCommit={(t) => onEditAd(si, ai, "visual_idea", t)} className="inline" label="Visual idea" placeholder="What image or video stops the scroll?" />
                  </div>

                  <div className="space-y-1 p-3">
                    <div className="text-[13px] font-bold leading-snug">
                      <EditableCounted value={ad.headline} max={META_LIMITS.headline} label="Headline" onCommit={(t) => onEditAd(si, ai, "headline", t)} />
                    </div>
                    <div className="text-[11px] text-ink-faint">
                      <EditableCounted value={ad.description} max={META_LIMITS.description} label="Description" onCommit={(t) => onEditAd(si, ai, "description", t)} />
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="rounded-md border border-ink/20 px-2.5 py-1 text-[11px] font-bold">
                        <Editable value={ad.cta} onCommit={(t) => onEditAd(si, ai, "cta", t)} className="inline" label="Call to action" placeholder="CTA" />
                      </span>
                      <CopyButton text={() => adToText(set, ad)} label="Copy ad" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
