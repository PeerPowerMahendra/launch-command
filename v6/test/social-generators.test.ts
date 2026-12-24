/* Organic Social module — the three gated generators (pillars → calendar →
   captions) from lib/generators/social.ts. The calendar SLOTS are code-owned
   and deterministic; the prompts carry the honesty rules and the pre/post
   launch selling rules; the schemas follow the lenient philosophy. */

import { describe, it, expect } from "vitest";
import { GENERATORS } from "@/lib/generators";
import type { CampaignInput, GeneratorConfig, PageType } from "@/lib/generators/types";
import {
  buildSlots,
  launchDayFromDates,
  dayFromLabel,
  ASSUMED_LAUNCH_DAY,
  socialPillarsSchema,
  socialCalendarSchema,
  socialPostSchema,
} from "@/lib/generators/social";

const brief: CampaignInput = {
  product_name: "GlowBrew",
  category: "Cold brew coffee maker",
  price: "₹2,499",
  offer: "Launch week: free travel lid",
  core_problem: "Bitter, inconsistent cold brew made at home",
  usp: "Steel mesh double filter brews smooth in four hours",
  target_audience: "Urban coffee lovers",
  brand_tone: "Warm and reassuring",
};

const SOCIAL_TYPES: PageType[] = ["social_pillars", "social_calendar", "social_post"];
const HONESTY_SENTINEL = "Never invent testimonials";

const pillars = GENERATORS.social_pillars as GeneratorConfig;
const calendar = GENERATORS.social_calendar as GeneratorConfig;
const post = GENERATORS.social_post as GeneratorConfig;

describe("registration", () => {
  it("all three social generators are registered under their PageType", () => {
    for (const pt of SOCIAL_TYPES) {
      const g = GENERATORS[pt];
      expect(g, pt).toBeDefined();
      expect(g!.id).toBe(pt);
      expect(typeof g!.buildPrompt).toBe("function");
      expect(g!.schema).toBeDefined();
      expect(g!.system.length).toBeGreaterThan(0);
    }
  });
});

describe("honesty rules + channel/cadence in the prompts", () => {
  it("every social generator's packet (system + prompt) carries the honesty sentinel", () => {
    for (const g of [pillars, calendar, post]) {
      const packet = `${g.system}\n${g.buildPrompt(brief, {})}`;
      expect(packet).toContain(HONESTY_SENTINEL);
    }
  });

  it("pillars prompt embeds the chosen channels and cadence", () => {
    const p = pillars.buildPrompt(brief, { channels: "LinkedIn", cadence: "Daily" });
    expect(p).toContain("Channels: LinkedIn");
    expect(p).toContain("Posting cadence: Daily");
  });

  it("calendar and post prompts embed the channels", () => {
    expect(calendar.buildPrompt(brief, { channels: "Instagram + LinkedIn", cadence: "3 posts a week" })).toContain("Channels: Instagram + LinkedIn");
    expect(post.buildPrompt(brief, { channels: "Instagram" })).toContain("Channels: Instagram");
  });
});

describe("buildSlots — code-owned calendar slots", () => {
  it('"3 posts a week" yields 12 slots (Mon/Wed/Fri × 4 weeks)', () => {
    const slots = buildSlots("3 posts a week", null);
    expect(slots).toHaveLength(12);
    expect(slots[0].day).toBe("Week 1 · Mon");
    expect(slots[1].day).toBe("Week 1 · Wed");
    expect(slots[2].day).toBe("Week 1 · Fri");
    expect(slots[11].day).toBe("Week 4 · Fri");
  });

  it('"Daily" yields 30 slots across Weeks 1–5', () => {
    const slots = buildSlots("Daily", null);
    expect(slots).toHaveLength(30);
    expect(slots[0].day).toBe("Week 1 · Mon");
    expect(slots[29].day).toBe("Week 5 · Tue");
  });

  it("without dates the assumed launch (day 15) splits 3-a-week slots 6/6", () => {
    expect(ASSUMED_LAUNCH_DAY).toBe(15);
    const slots = buildSlots("3 posts a week", null);
    expect(slots.filter((s) => s.prelaunch)).toHaveLength(6); // weeks 1–2
    expect(slots.filter((s) => !s.prelaunch)).toHaveLength(6); // weeks 3–4
  });

  it("daily slots split 14 pre-launch / 16 launch-window at the assumed day", () => {
    const slots = buildSlots("Daily", null);
    expect(slots.filter((s) => s.prelaunch)).toHaveLength(14);
    expect(slots.filter((s) => !s.prelaunch)).toHaveLength(16);
  });

  it("an explicit launch day moves the boundary", () => {
    const launchDay = launchDayFromDates("2027-01-06", "2027-01-20");
    expect(launchDay).toBe(15);
    const early = buildSlots("Daily", 2);
    expect(early.filter((s) => s.prelaunch)).toHaveLength(1); // only day 1
  });

  it("launchDayFromDates returns null for missing or malformed dates", () => {
    expect(launchDayFromDates(undefined, "2027-01-20")).toBeNull();
    expect(launchDayFromDates("2027-01-06", undefined)).toBeNull();
    expect(launchDayFromDates("soon", "2027-01-20")).toBeNull();
  });

  it("dayFromLabel recovers the campaign day from a slot label", () => {
    expect(dayFromLabel("Week 1 · Mon")).toBe(1);
    expect(dayFromLabel("Week 2 · Wed")).toBe(10);
    expect(dayFromLabel("not a label")).toBeNull();
  });
});

describe("calendar prompt — selling rules", () => {
  it("full-calendar prompt carries the slot list and both selling rules", () => {
    const p = calendar.buildPrompt(brief, { cadence: "3 posts a week" });
    expect(p).toContain("<post_slots>");
    expect(p).toContain("Plan 12 organic social posts");
    expect(p).toContain("exactly 12 objects");
    expect(p).toContain("never sell — no price"); // pre-launch rule
    expect(p).toContain("may name the price"); // launch-window rule
    expect(p).toContain("Assumption: the brief gives no usable promotion/launch dates");
  });

  it("Daily cadence asks for exactly 30 posts", () => {
    const p = calendar.buildPrompt(brief, { cadence: "Daily" });
    expect(p).toContain("Plan 30 organic social posts");
    expect(p).toContain("exactly 30 objects");
  });

  it("with real dates the assumption line disappears", () => {
    const p = calendar.buildPrompt(brief, { cadence: "Daily", promotion_start: "2027-01-06", launch_date: "2027-01-20" });
    expect(p).not.toContain("Assumption: the brief gives no usable promotion/launch dates");
  });
});

describe("calendar prompt — regenerate_row path", () => {
  const row = (day: string) => JSON.stringify({ day, pillar: "Education", hook: "x", format: "Post", visual_direction: "y" });

  it("asks for exactly ONE replacement post for the same slot", () => {
    const p = calendar.buildPrompt(brief, { regenerate_row: row("Week 1 · Mon") });
    expect(p).toContain("exactly ONE replacement post");
    expect(p).toContain("The post to replace:");
    expect(p).toContain("Keep the exact same day label");
    expect(p).not.toContain("<post_slots>"); // not the full-calendar mode
  });

  it("a pre-launch slot gets the no-selling rule", () => {
    const p = calendar.buildPrompt(brief, { regenerate_row: row("Week 1 · Mon") });
    expect(p).toContain("This slot falls BEFORE the launch");
  });

  it("a launch-window slot may use the offer", () => {
    const p = calendar.buildPrompt(brief, { regenerate_row: row("Week 3 · Mon") }); // day 15 = assumed launch
    expect(p).toContain("in the launch window");
  });

  it("unparseable row JSON falls back to the conditional rule instead of throwing", () => {
    const p = calendar.buildPrompt(brief, { regenerate_row: "not json" });
    expect(p).toContain("exactly ONE replacement post");
    expect(p).toContain("If this slot falls before the launch date");
  });
});

describe("lenient schemas", () => {
  it("socialPillarsSchema.parse({}) fills defaults", () => {
    expect(socialPillarsSchema.parse({})).toEqual({ pillars: [] });
    const one = socialPillarsSchema.parse({ pillars: [{}] });
    expect(one.pillars[0]).toEqual({ name: "", promise: "", example_topics: [] });
  });

  it("socialCalendarSchema.parse({}) fills defaults", () => {
    expect(socialCalendarSchema.parse({})).toEqual({ posts: [] });
    const one = socialCalendarSchema.parse({ posts: [{ day: "Week 1 · Mon" }] });
    expect(one.posts[0]).toEqual({ day: "Week 1 · Mon", pillar: "", hook: "", format: "", visual_direction: "" });
  });

  it("socialPostSchema.parse({}) fills defaults", () => {
    expect(socialPostSchema.parse({})).toEqual({ on_screen_text: "", caption: "", image_prompt: "" });
  });
});
