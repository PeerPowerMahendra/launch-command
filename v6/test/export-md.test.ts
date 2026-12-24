/* lib/export-md.ts — campaignToMarkdown exports the whole campaign to one
   Markdown file. Section coverage, Markdown-table escaping of user text, the
   SAMPLE COPY footer tied to the per-asset demo flags, and the empty state. */

import { describe, it, expect } from "vitest";
import { campaignToMarkdown } from "@/lib/export-md";
import { EMPTY_CAMPAIGN, type CampaignState } from "@/lib/workspace-store";
import { campaignWorkspaceSchema, landingPageSchema, emailSequenceSchema } from "@/lib/generators/schemas";
import { buildDemoOutput } from "@/lib/demo";
import type { CampaignInput } from "@/lib/generators/types";

const briefInput: CampaignInput = {
  product_name: "GlowBrew",
  category: "Cold brew coffee maker",
  price: "₹2,499",
  offer: "Launch week: free travel lid",
  core_problem: "Bitter, inconsistent cold brew made at home",
  usp: "Steel mesh double filter brews smooth in four hours",
  target_audience: "Urban coffee lovers",
  brand_tone: "Warm and reassuring",
};

/** A fully populated campaign built from the demo generator (schema-parsed so
    it is exactly the shape a live generation stores). */
function fullState(): CampaignState {
  return {
    ...EMPTY_CAMPAIGN,
    brief: { ...briefInput } as Record<string, string>,
    workspace: campaignWorkspaceSchema.parse(buildDemoOutput("campaign_workspace", briefInput)),
    landing: landingPageSchema.parse(buildDemoOutput("landing_page", briefInput)),
    emails: emailSequenceSchema.parse(buildDemoOutput("email_sequence", briefInput)),
    demo: { workspace: false, landing: false, emails: false },
  };
}

describe("full campaign export", () => {
  const md = campaignToMarkdown(fullState());

  it("opens with the product title", () => {
    expect(md.startsWith("# GlowBrew — Launch Command campaign")).toBe(true);
  });

  it("renders the brief as a table with every provided field", () => {
    expect(md).toContain("| Field | Value |");
    expect(md).toContain("| Product | GlowBrew |");
    expect(md).toContain("| Price | ₹2,499 |");
    expect(md).toContain("| Tone | Warm and reassuring |");
  });

  it("renders every asset section", () => {
    for (const section of [
      "## Executive summary",
      "## Persona",
      "## Meta ads",
      "### Ad Set 1",
      "## Google search ad",
      "## Email send plan",
      "## Email copy",
      "### Email 1",
      "## Landing page (copy)",
    ]) {
      expect(md).toContain(section);
    }
  });

  it("lists the meta ads with their copy lines", () => {
    expect(md).toContain("**Ad 1 (Hook)**");
    expect(md).toContain("- Primary text: ");
    expect(md).toContain("- Headline: ");
  });
});

describe("table escaping", () => {
  it("escapes pipes in brief values so the table doesn't break", () => {
    const s = fullState();
    s.brief = { ...s.brief, price: "₹2,499 | or 3 × ₹899" };
    const md = campaignToMarkdown(s);
    expect(md).toContain("| Price | ₹2,499 \\| or 3 × ₹899 |");
    expect(md).not.toContain("| Price | ₹2,499 | or");
  });

  it("flattens newlines in brief values to spaces", () => {
    const s = fullState();
    s.brief = { ...s.brief, offer: "Line one\nLine two" };
    const md = campaignToMarkdown(s);
    expect(md).toContain("| Offer | Line one Line two |");
  });
});

describe("SAMPLE COPY footer", () => {
  it("appears when ANY demo flag is set", () => {
    const s = fullState();
    s.demo = { workspace: false, landing: true, emails: false };
    expect(campaignToMarkdown(s)).toContain("CONTAINS SAMPLE COPY — regenerate before using");
  });

  it("is absent when no demo flag is set", () => {
    expect(campaignToMarkdown(fullState())).not.toContain("CONTAINS SAMPLE COPY");
  });
});

describe("empty state", () => {
  it("does not throw and produces a minimal document", () => {
    let md = "";
    expect(() => {
      md = campaignToMarkdown(EMPTY_CAMPAIGN);
    }).not.toThrow();
    expect(md.startsWith("# Campaign — Launch Command campaign")).toBe(true);
    expect(md).toContain("Exported from Launch Command.");
    // No asset sections without assets.
    expect(md).not.toContain("## Meta ads");
    expect(md).not.toContain("## Email copy");
  });
});
