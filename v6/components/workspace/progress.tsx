"use client";

import { useEffect, useState } from "react";

/* The loading narrative (ported from V4): rotating phase labels, a live
   elapsed timer, an engine-calibrated expectation, and skeletons laid out in
   the final shape — so a 60–300s generation reads as "working", never "hung". */

const PHASES = [
  "Reading your brief…",
  "Building the persona…",
  "Writing Meta ad sets…",
  "Writing the Google ad…",
  "Planning the email sequence…",
  "Validating character limits…",
];

export function GenerationProgress({ engine }: { engine: string }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const phase = PHASES[Math.min(Math.floor(seconds / 15), PHASES.length - 1)];
  const mm = Math.floor(seconds / 60);
  const ss = String(seconds % 60).padStart(2, "0");
  const expectation =
    engine === "claude-code"
      ? "local engine — usually 1–5 minutes"
      : "usually 1–2 minutes";

  return (
    <div className="glass rounded-2xl p-6">
      <p className="text-sm font-semibold text-accent-cyan" role="status" aria-live="polite">{phase}</p>
      <p aria-hidden="true" className="mt-1 font-mono text-[11px] tracking-wider text-ink-faint">
        {mm}:{ss} elapsed · {expectation} · safe to keep this tab open — don&apos;t refresh
      </p>
      {seconds > 90 && (
        <p className="mt-1 text-xs text-ink-muted">Still writing — long generations are normal for a full campaign.</p>
      )}
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        {[0, 1].map((col) => (
          <div key={col} className="space-y-2.5">
            {["w-4/5", "w-3/5", "w-4/5", "w-2/5"].map((w, i) => (
              <div key={i} className={`h-2.5 animate-pulse rounded-full bg-ink/10 ${w}`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
