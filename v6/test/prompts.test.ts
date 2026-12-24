/* Prompt assembly — pure functions, NO network. Imports the three generator
   configs and asserts on the exact text buildPrompt produces. */

import { describe, it, expect } from "vitest";
import { GENERATORS } from "@/lib/generators";
import type { CampaignInput, GeneratorConfig } from "@/lib/generators/types";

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

const campaign = GENERATORS.campaign_workspace as GeneratorConfig;
const landing = GENERATORS.landing_page as GeneratorConfig;
const email = GENERATORS.email_sequence as GeneratorConfig;

const HONESTY_SENTINEL = "Never invent testimonials";

describe("honesty rules", () => {
  it("every generator's buildPrompt output contains the honesty sentinel", () => {
    // Campaign embeds the rules via its system prompt AND relies on the brief;
    // landing + email repeat them in the user prompt. Assert the full packet
    // (system + prompt) for each generator carries the sentinel.
    for (const g of [campaign, landing, email]) {
      const packet = `${g.system}\n${g.buildPrompt(brief, {})}`;
      expect(packet).toContain(HONESTY_SENTINEL);
    }
  });

  it("landing and email repeat the rules inside the user prompt itself", () => {
    expect(landing.buildPrompt(brief, {})).toContain(HONESTY_SENTINEL);
    expect(email.buildPrompt(brief, {})).toContain(HONESTY_SENTINEL);
  });
});

describe("campaign workspace prompt", () => {
  it("contains the requested ad-set count from extra", () => {
    expect(campaign.buildPrompt(brief, { ad_set_count: "3" })).toContain("exactly 3 ad set(s)");
    expect(campaign.buildPrompt(brief, { ad_set_count: "1" })).toContain("exactly 1 ad set(s)");
    // default is 2, and out-of-range values clamp to 1..3
    expect(campaign.buildPrompt(brief, {})).toContain("exactly 2 ad set(s)");
    expect(campaign.buildPrompt(brief, { ad_set_count: "9" })).toContain("exactly 3 ad set(s)");
  });

  it("instructs visual_idea and weak_spots", () => {
    const p = campaign.buildPrompt(brief, {});
    expect(p).toContain("visual_idea");
    expect(p).toContain("weak_spots");
  });

  it("embeds the brief fields", () => {
    const p = campaign.buildPrompt(brief, {});
    expect(p).toContain("<brief>");
    expect(p).toContain("GlowBrew");
    expect(p).toContain("Warm and reassuring");
  });
});

describe("copy styles switch the prompt text", () => {
  const styles = ["doubts", "edited", "classic"] as const;

  it("landing: doubts/edited/classic produce three different prompts with their signature lines", () => {
    const prompts = styles.map((style) => landing.buildPrompt(brief, { style }));
    expect(new Set(prompts).size).toBe(3);
    expect(prompts[0]).toContain("three doubts most likely"); // doubts
    expect(prompts[1]).toContain("three passes"); // edited
    expect(prompts[2]).toContain("proven direct-response structure"); // classic
  });

  it("email: doubts/edited/classic produce three different prompts with their signature lines", () => {
    const base = { sequence_type: "Welcome", email_count: "3" };
    const prompts = styles.map((style) => email.buildPrompt(brief, { ...base, style }));
    expect(new Set(prompts).size).toBe(3);
    expect(prompts[0]).toContain("decide privately first"); // doubts
    expect(prompts[1]).toContain("three passes"); // edited
    expect(prompts[2]).toContain("classic sequence"); // classic
  });

  it("an unknown style falls back to classic", () => {
    expect(landing.buildPrompt(brief, { style: "weird" })).toBe(landing.buildPrompt(brief, { style: "classic" }));
  });
});

describe("email launch sequence with fixed dates", () => {
  const extra = {
    sequence_type: "Product launch",
    email_count: "3",
    promotion_start: "2027-01-06",
    launch_date: "2027-01-20",
  };

  it("embeds the code-owned schedule block with all five fixed dates", () => {
    const p = email.buildPrompt(brief, extra);
    expect(p).toContain("<email_schedule>");
    expect(p).toContain("do not change the dates");
    expect(p).toContain("send on 2027-01-06"); // teaser = promo start
    expect(p).toContain("send on 2027-01-17"); // preview = launch - 3
    expect(p).toContain("send on 2027-01-20"); // announcement = launch
    expect(p).toContain("send on 2027-01-22"); // deep dive = launch + 2
    expect(p).toContain("send on 2027-01-25"); // urgency = launch + 5
    // schedule overrides email_count: 5 slots → exactly 5 emails
    expect(p).toContain("exactly 5 email(s)");
  });

  it("includes the no-selling-before-launch rule", () => {
    expect(email.buildPrompt(brief, extra)).toContain("Emails dated before the launch date must not sell or name a buy link");
  });

  it("non-launch sequences get neither the schedule block nor the rule", () => {
    const p = email.buildPrompt(brief, { ...extra, sequence_type: "Welcome" });
    expect(p).not.toContain("<email_schedule>");
    expect(p).not.toContain("must not sell or name a buy link");
    expect(p).toContain("exactly 3 email(s)");
  });
});

describe("no sample-product leakage", () => {
  const FORBIDDEN = ["Driftwell", "TaskFlow", "Solvéra"];
  const extras = [
    {},
    { style: "doubts" },
    { style: "edited" },
    { style: "classic" },
    { ad_set_count: "3" },
    { sequence_type: "Product launch", promotion_start: "2027-01-06", launch_date: "2027-01-20" },
  ];

  it("prompts never contain demo product names unless they are in the brief", () => {
    for (const g of [campaign, landing, email]) {
      for (const extra of extras) {
        const packet = `${g.system}\n${g.buildPrompt(brief, extra as Record<string, string>)}`;
        for (const name of FORBIDDEN) {
          expect(packet).not.toContain(name);
        }
      }
    }
  });

  it("a demo name passed IN the brief does appear (control)", () => {
    const demoBrief = { ...brief, product_name: "Driftwell" };
    expect(campaign.buildPrompt(demoBrief, {})).toContain("Driftwell");
  });
});
