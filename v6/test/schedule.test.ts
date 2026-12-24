/* Ported from the handover app's test/schedule.test.js (node:test) to vitest,
   against the real v6 module lib/schedule.ts. Note the v6 API differs from the
   reference: buildSchedule(promotionStart, launchDate) returns {slots, warning?},
   and a promo date after launch yields EMPTY slots plus a warning (the reference
   app instead rebased the schedule on the promo date). */

import { describe, it, expect } from "vitest";
import { buildSchedule, scheduleBlock } from "@/lib/schedule";

const dates = (promo?: string, launch?: string) =>
  buildSchedule(promo, launch).slots.map((s) => `${s.id} ${s.date}`);

describe("buildSchedule", () => {
  it("returns empty slots when dates are missing", () => {
    expect(buildSchedule(undefined, undefined).slots).toEqual([]);
    expect(buildSchedule("2027-03-01", undefined).slots).toEqual([]);
    expect(buildSchedule(undefined, "2027-03-15").slots).toEqual([]);
  });

  it("warns and returns empty slots when promotion starts after launch", () => {
    const res = buildSchedule("2027-03-10", "2027-03-01");
    expect(res.slots).toEqual([]);
    expect(res.warning).toMatch(/Promotion starts after the launch date/);
  });

  it("gap 0 (same-day): no teaser — announcement, deep_dive (+2), urgency (+5)", () => {
    expect(dates("2027-03-01", "2027-03-01")).toEqual([
      "announcement 2027-03-01",
      "deep_dive 2027-03-03",
      "urgency 2027-03-06",
    ]);
  });

  it("gap 3: teaser on the promo date, but no preview", () => {
    expect(dates("2027-03-01", "2027-03-04")).toEqual([
      "teaser 2027-03-01",
      "announcement 2027-03-04",
      "deep_dive 2027-03-06",
      "urgency 2027-03-09",
    ]);
  });

  it("gap 5 still has no preview; gap 6 is the preview threshold", () => {
    expect(dates("2027-03-01", "2027-03-06").map((d) => d.split(" ")[0])).toEqual([
      "teaser",
      "announcement",
      "deep_dive",
      "urgency",
    ]);
    expect(dates("2027-03-01", "2027-03-07")[1]).toBe("preview 2027-03-04");
  });

  it("gap 7: teaser + preview, preview is launch minus 3", () => {
    expect(dates("2027-03-01", "2027-03-08")).toEqual([
      "teaser 2027-03-01",
      "preview 2027-03-05",
      "announcement 2027-03-08",
      "deep_dive 2027-03-10",
      "urgency 2027-03-13",
    ]);
  });

  it("announcement = launch date, deep_dive = launch+2, urgency = launch+5", () => {
    const { slots } = buildSchedule("2027-03-01", "2027-03-15");
    const byId = Object.fromEntries(slots.map((s) => [s.id, s.date]));
    expect(byId.announcement).toBe("2027-03-15");
    expect(byId.deep_dive).toBe("2027-03-17");
    expect(byId.urgency).toBe("2027-03-20");
    expect(byId.teaser).toBe("2027-03-01");
    expect(byId.preview).toBe("2027-03-12");
  });

  it("dates cross month and year boundaries (2026-12-30 launch)", () => {
    expect(dates("2026-12-30", "2026-12-30")).toEqual([
      "announcement 2026-12-30",
      "deep_dive 2027-01-01",
      "urgency 2027-01-04",
    ]);
  });

  it("handles a leap day (2028-02-27 promo, 2028-02-29 launch)", () => {
    expect(dates("2028-02-27", "2028-02-29")).toEqual([
      "teaser 2028-02-27",
      "announcement 2028-02-29",
      "deep_dive 2028-03-02",
      "urgency 2028-03-05",
    ]);
  });

  it("invalid date strings give empty slots", () => {
    expect(buildSchedule("2026-13-40", "2027-01-01").slots).toEqual([]);
    expect(buildSchedule("2027-01-01", "2026-13-40").slots).toEqual([]);
    expect(buildSchedule("hello", "2027-01-01").slots).toEqual([]);
    expect(buildSchedule("2027-01-01", "hello").slots).toEqual([]);
  });

  it("every slot date stays in YYYY-MM-DD form", () => {
    for (const [promo, launch] of [
      ["2027-03-01", "2027-03-15"],
      ["2026-12-30", "2026-12-30"],
      ["2028-02-27", "2028-02-29"],
    ] as const) {
      for (const slot of buildSchedule(promo, launch).slots) {
        expect(slot.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });
});

describe("scheduleBlock", () => {
  it("is empty for no slots and embeds fixed dates otherwise", () => {
    expect(scheduleBlock([])).toBe("");
    const block = scheduleBlock(buildSchedule("2027-03-01", "2027-03-15").slots);
    expect(block).toContain("<email_schedule>");
    expect(block).toContain("do not change the dates");
    expect(block).toContain("send on 2027-03-15");
  });
});
