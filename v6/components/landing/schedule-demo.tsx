"use client";

import { useEffect, useState } from "react";
import { buildSchedule } from "@/lib/schedule";

/* Email plan demo. This calls the app's real schedule code (lib/schedule.ts),
   so the rules shown here are the rules the app follows: a teaser only exists
   if there is a gap before launch, a preview only if the gap is six days or
   more, and the last reminder may only mention a deadline that is real. */

function plusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function pretty(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function ScheduleDemo() {
  // Defaults are set after mount so the server-rendered page never bakes in a
  // build-time date (today + 14 and + 21 days, as in the template).
  const [promo, setPromo] = useState("");
  const [launch, setLaunch] = useState("");
  useEffect(() => {
    setPromo(plusDays(14));
    setLaunch(plusDays(21));
  }, []);

  const { slots, warning } = buildSchedule(promo, launch);

  return (
    <div className="rounded-2xl bg-bg-raised p-[clamp(20px,2.6vw,34px)] shadow-[0_1px_3px_#2a1c0a1f,0_24px_50px_-18px_#4a250f66]">
      <div className="mb-5 grid grid-cols-2 gap-3 max-[420px]:grid-cols-1">
        <label className="block text-[15px] font-semibold">
          Promotion start
          <input
            type="date"
            value={promo}
            onChange={(e) => setPromo(e.target.value)}
            className="mt-1.5 block min-h-[50px] w-full rounded-[10px] bg-bg-raised px-[13px] py-[11px] text-base font-normal shadow-[inset_0_0_0_1px_#b9b5ab] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent"
          />
        </label>
        <label className="block text-[15px] font-semibold">
          Launch
          <input
            type="date"
            value={launch}
            onChange={(e) => setLaunch(e.target.value)}
            className="mt-1.5 block min-h-[50px] w-full rounded-[10px] bg-bg-raised px-[13px] py-[11px] text-base font-normal shadow-[inset_0_0_0_1px_#b9b5ab] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent"
          />
        </label>
      </div>

      <ol aria-live="polite">
        {warning ? (
          <li className="border-t border-line py-[13px] font-medium text-[#b3261e]">{warning}</li>
        ) : slots.length === 0 ? (
          <li className="border-t border-line py-[13px] text-ink-muted">Choose both dates.</li>
        ) : (
          slots.map((s) => (
            <li key={s.id} className="grid grid-cols-[7.2em_1fr] gap-3.5 border-t border-line py-[13px] max-[420px]:grid-cols-[5.4em_1fr]">
              <time dateTime={s.date} className="font-semibold">
                {pretty(s.date)}
              </time>
              <div>
                <b className="font-semibold">{s.name}</b>
                <span className="block text-[15px] text-ink-muted">{s.purpose}</span>
              </div>
            </li>
          ))
        )}
      </ol>
    </div>
  );
}
