/* Code-owned email scheduling (ported pattern from the handover app's
   src/schedule.js): the DATES are computed here, deterministically, in UTC —
   the AI only writes words. Rules: the sequence runs from Promotion Start to
   Launch; a teaser only exists if there is a gap, a preview only if the gap
   is 6+ days, and urgency may only name the launch date (a real deadline). */

export type ScheduleSlot = {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  purpose: string;
};

function parseDay(s?: string): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s.trim())) return null;
  const d = new Date(s.trim() + "T00:00:00Z");
  return isNaN(d.getTime()) ? null : d;
}

function fmt(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d.getTime());
  x.setUTCDate(x.getUTCDate() + n);
  return x;
}

export function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

/** Build the launch email schedule from the two brief dates. Returns [] when
 *  dates are absent/invalid — generation then falls back to relative timing. */
export function buildSchedule(promotionStart?: string, launchDate?: string): { slots: ScheduleSlot[]; warning?: string } {
  const promo = parseDay(promotionStart);
  const launch = parseDay(launchDate);
  if (!promo || !launch) return { slots: [] };
  const gap = daysBetween(promo, launch);
  if (gap < 0) {
    return { slots: [], warning: "Promotion starts after the launch date — check the two dates in the brief." };
  }

  const slots: ScheduleSlot[] = [];
  if (gap > 0) {
    slots.push({ id: "teaser", name: "Teaser", date: fmt(promo), purpose: "Build interest. The product is not on sale yet — do not sell, do not name a price." });
  }
  if (gap >= 6) {
    slots.push({ id: "preview", name: "Preview", date: fmt(addDays(launch, -3)), purpose: "Show what is coming and for whom. Still not on sale — no buy links." });
  }
  slots.push({ id: "announcement", name: "Announcement", date: fmt(launch), purpose: "It is live. Lead with the offer and a single clear call to action." });
  slots.push({ id: "deep_dive", name: "Benefit deep-dive", date: fmt(addDays(launch, 2)), purpose: "Explain the mechanism and handle the top objection." });
  slots.push({ id: "urgency", name: "Last reminder", date: fmt(addDays(launch, 5)), purpose: "Close the launch offer. Mention a deadline only if the brief states a real one." });
  return { slots };
}

/** Prompt block for the schedule — dates are fixed, AI writes words only. */
export function scheduleBlock(slots: ScheduleSlot[]): string {
  if (!slots.length) return "";
  const rows = slots.map((s) => `- id: ${s.id} · ${s.name} · send on ${s.date} · ${s.purpose}`).join("\n");
  return `<email_schedule>\nThese dates are fixed and computed by the app. Return each id once and do not change the dates.\n${rows}\n</email_schedule>`;
}
