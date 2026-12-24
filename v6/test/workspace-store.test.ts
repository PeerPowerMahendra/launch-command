/* lib/workspace-store.ts — the pure helpers (assetCount, selectedAdCount,
   EMPTY_CAMPAIGN) plus the SSR guards of loadCampaign/saveCampaign.

   The real localStorage round-trip needs a DOM environment; jsdom is not
   installed and this suite may not add dependencies, so those tests are
   skipped with a note instead of being faked. */

import { describe, it, expect } from "vitest";
import {
  EMPTY_CAMPAIGN,
  assetCount,
  selectedAdCount,
  loadCampaign,
  saveCampaign,
  type CampaignState,
} from "@/lib/workspace-store";
import { campaignWorkspaceSchema, landingPageSchema, emailSequenceSchema } from "@/lib/generators/schemas";
import { buildDemoOutput } from "@/lib/demo";
import type { CampaignInput } from "@/lib/generators/types";

const briefInput: CampaignInput = {
  product_name: "GlowBrew",
  category: "Cold brew coffee maker",
  price: "₹2,499",
  core_problem: "Bitter, inconsistent cold brew made at home",
  usp: "Steel mesh double filter brews smooth in four hours",
  brand_tone: "Warm and reassuring",
};

describe("EMPTY_CAMPAIGN shape", () => {
  it("starts with nothing generated and nothing selected", () => {
    expect(EMPTY_CAMPAIGN.brief).toEqual({});
    expect(EMPTY_CAMPAIGN.workspace).toBeNull();
    expect(EMPTY_CAMPAIGN.landing).toBeNull();
    expect(EMPTY_CAMPAIGN.emails).toBeNull();
    expect(EMPTY_CAMPAIGN.selected).toEqual({});
    expect(EMPTY_CAMPAIGN.demo).toEqual({ workspace: false, landing: false, emails: false });
    expect(EMPTY_CAMPAIGN.styles).toEqual({ landing: {}, emails: {} });
    expect(EMPTY_CAMPAIGN.chosen).toEqual({});
    expect(EMPTY_CAMPAIGN.issues).toEqual({});
    expect(EMPTY_CAMPAIGN.board).toEqual({});
    expect(EMPTY_CAMPAIGN.updatedAt).toBe(0);
  });

  it("counts zero assets and zero selected ads", () => {
    expect(assetCount(EMPTY_CAMPAIGN)).toBe(0);
    expect(selectedAdCount(EMPTY_CAMPAIGN)).toBe(0);
  });
});

describe("assetCount", () => {
  it("2 sets × 3 ads + landing + 4 emails = 11 (bare workspace)", () => {
    const s: CampaignState = {
      ...EMPTY_CAMPAIGN,
      // Only ads in the workspace — no summary/persona/google/email_overview.
      workspace: campaignWorkspaceSchema.parse({
        meta_ad_sets: [{ ads: [{}, {}, {}] }, { ads: [{}, {}, {}] }],
      }),
      landing: landingPageSchema.parse({}),
      emails: emailSequenceSchema.parse({ emails: [{}, {}, {}, {}] }),
    };
    // 6 ads + 1 landing + 4 emails
    expect(assetCount(s)).toBe(11);
  });

  it("a full demo workspace counts summary, persona, ads, google block and send plan", () => {
    const s: CampaignState = {
      ...EMPTY_CAMPAIGN,
      workspace: campaignWorkspaceSchema.parse(buildDemoOutput("campaign_workspace", briefInput)),
    };
    // 1 summary + 1 persona + 6 ads (2 sets × 3) + 1 google block + 3 send-plan rows
    expect(assetCount(s)).toBe(12);
  });

  it("an all-defaults workspace adds nothing", () => {
    const s: CampaignState = { ...EMPTY_CAMPAIGN, workspace: campaignWorkspaceSchema.parse({}) };
    expect(assetCount(s)).toBe(0);
  });
});

describe("selectedAdCount", () => {
  it("counts only the ticked ads", () => {
    const s: CampaignState = {
      ...EMPTY_CAMPAIGN,
      selected: { "0:0": true, "0:1": false, "1:2": true, "1:0": false },
    };
    expect(selectedAdCount(s)).toBe(2);
  });
});

describe("storage SSR guards (node environment has no window)", () => {
  it("loadCampaign returns null instead of touching localStorage", () => {
    expect(loadCampaign()).toBeNull();
  });

  it("saveCampaign reports false so the UI never shows a fake 'Saved ✓'", () => {
    expect(saveCampaign(EMPTY_CAMPAIGN)).toBe(false);
  });
});

describe("storage round-trip", () => {
  // Needs a DOM (window + localStorage). jsdom is NOT in devDependencies and
  // this test suite may not add packages — skipped rather than stubbed, so the
  // skip shows up in every run as a reminder.
  it.skip("load(save(state)) repairs and returns the campaign — requires jsdom", () => {});
});
