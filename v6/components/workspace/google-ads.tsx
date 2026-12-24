"use client";

import { useState } from "react";
import type { CampaignWorkspaceOutput } from "@/lib/generators/schemas";
import { EditableCounted, CopyButton } from "./editable";

/* Google search ad with a live SERP preview + Shuffle (ported from V4):
   Google assembles headline/description combinations automatically — the
   shuffle teaches that by previewing real rotations. */

export const GOOGLE_LIMITS = { headline: 30, description: 90 } as const;

type GoogleAds = CampaignWorkspaceOutput["google_ads"];

function pick(n: number, count: number, exclude: number[] = []): number[] {
  const pool = Array.from({ length: n }, (_, i) => i).filter((i) => !exclude.includes(i));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function GoogleAd({
  google,
  brand,
  onEdit,
}: {
  google: GoogleAds;
  brand: string;
  onEdit: (kind: "headlines" | "descriptions", idx: number, text: string) => void;
}) {
  const headlines = google.headlines || [];
  const descriptions = google.descriptions || [];
  const [hPick, setHPick] = useState<number[]>([0, 1, 2]);
  const [dPick, setDPick] = useState(0);

  const shownH = hPick.map((i) => headlines[i]).filter(Boolean);
  const shownD = descriptions[dPick] || descriptions[0] || "";
  const domain = (brand || "yourbrand").toLowerCase().replace(/[^a-z0-9]+/g, "") || "yourbrand";

  const allText = () =>
    [`Google search ad — ${brand}`, "", "Headlines (≤30):", ...headlines.map((h) => `- ${h}`), "", "Descriptions (≤90):", ...descriptions.map((d) => `- ${d}`)].join("\n");

  return (
    <div className="space-y-5">
      <div className="glass rounded-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-widest text-ink-faint">Search preview</span>
          <button
            type="button"
            disabled={headlines.length < 4 && descriptions.length < 2}
            onClick={() => {
              if (headlines.length >= 3) setHPick(pick(headlines.length, 3));
              if (descriptions.length >= 2) setDPick((d) => (d + 1) % descriptions.length);
            }}
            className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-accent hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            ⟳ Shuffle combination
          </button>
        </div>
        <div className="rounded-xl bg-white p-4 text-[#202124]">
          <div className="text-xs"><b className="mr-2">Ad</b><span className="text-[#006621]">{domain}.com</span></div>
          <div className="mt-0.5 text-lg font-medium leading-snug text-[#1a0dab]">{shownH.join(" | ")}</div>
          <div className="mt-0.5 text-sm text-[#4d5156]">{shownD}</div>
        </div>
        <p className="mt-2 text-xs text-ink-faint">Google rotates your headlines and descriptions automatically — shuffle to preview combinations.</p>
      </div>

      <div className="glass rounded-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-widest text-ink-faint">Headlines · max 30 characters</span>
          <CopyButton text={allText} label="Copy all" />
        </div>
        <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {headlines.map((h, i) => (
            <div key={i} className="text-sm">
              <EditableCounted value={h} max={GOOGLE_LIMITS.headline} label={`Headline ${i + 1}`} onCommit={(t) => onEdit("headlines", i, t)} />
            </div>
          ))}
        </div>
        <div className="mb-3 mt-6 font-mono text-[10px] uppercase tracking-widest text-ink-faint">Descriptions · max 90 characters</div>
        <div className="space-y-2.5">
          {descriptions.map((d, i) => (
            <div key={i} className="text-sm">
              <EditableCounted value={d} max={GOOGLE_LIMITS.description} label={`Description ${i + 1}`} onCommit={(t) => onEdit("descriptions", i, t)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
