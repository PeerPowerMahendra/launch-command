/* lib/generators/schemas.ts — lenient "enforce shape, tolerate everything else"
   validation. A slightly-incomplete model response must still parse, with every
   missing field defaulted, so the UI always has something to render. */

import { describe, it, expect } from "vitest";
import { campaignWorkspaceSchema, landingPageSchema, emailSequenceSchema } from "@/lib/generators/schemas";

describe("campaignWorkspaceSchema", () => {
  it("parse({}) fills every default: empty strings/arrays, persona object present", () => {
    const w = campaignWorkspaceSchema.parse({});
    expect(w.executive_summary).toBe("");
    expect(w.persona).toEqual({
      name: "",
      age_range: "",
      location: "",
      current_alternatives: "",
      desires: "",
      pain_points: "",
    });
    expect(w.meta_ad_sets).toEqual([]);
    expect(w.google_ads).toEqual({ headlines: [], descriptions: [] });
    expect(w.email_overview).toEqual([]);
    expect(w.weak_spots).toEqual([]);
  });

  it("a partial meta_ad_sets entry gets a defaulted ads array and fields", () => {
    const w = campaignWorkspaceSchema.parse({ meta_ad_sets: [{ name: "Busy parents" }] });
    expect(w.meta_ad_sets).toHaveLength(1);
    expect(w.meta_ad_sets[0].name).toBe("Busy parents");
    expect(w.meta_ad_sets[0].audience).toBe("");
    expect(w.meta_ad_sets[0].targeting).toBe("");
    expect(w.meta_ad_sets[0].ads).toEqual([]);
  });

  it("a partial ad inside an ad set gets every missing field defaulted", () => {
    const w = campaignWorkspaceSchema.parse({ meta_ad_sets: [{ ads: [{ headline: "Smooth cold brew" }] }] });
    expect(w.meta_ad_sets[0].ads[0]).toEqual({
      angle: "",
      primary_text: "",
      headline: "Smooth cold brew",
      description: "",
      cta: "",
      visual_idea: "",
    });
  });

  it("keeps provided values untouched", () => {
    const w = campaignWorkspaceSchema.parse({
      executive_summary: "Summary",
      weak_spots: ["No proof for the taste claim"],
      google_ads: { headlines: ["One"], descriptions: [] },
    });
    expect(w.executive_summary).toBe("Summary");
    expect(w.weak_spots).toEqual(["No proof for the taste claim"]);
    expect(w.google_ads.headlines).toEqual(["One"]);
  });
});

describe("landingPageSchema", () => {
  it("parse({}) fills hero and the other sections with defaults", () => {
    const l = landingPageSchema.parse({});
    expect(l.hero).toEqual({ h1: "", subheadline: "", cta_text: "", microcopy: "" });
    expect(l.problem).toBe("");
    expect(l.solution).toEqual({ intro: "", bullet_benefits: [] });
    expect(l.social_proof_placeholder).toBe("");
    expect(l.offer).toBe("");
    expect(l.faq).toEqual([]);
    expect(l.final_cta).toEqual({ headline: "", cta_text: "" });
  });

  it("a partial hero gets its missing fields defaulted", () => {
    const l = landingPageSchema.parse({ hero: { h1: "Smooth cold brew at home" } });
    expect(l.hero).toEqual({ h1: "Smooth cold brew at home", subheadline: "", cta_text: "", microcopy: "" });
  });

  it("partial faq entries get defaulted answers", () => {
    const l = landingPageSchema.parse({ faq: [{ q: "Is it hard to clean?" }] });
    expect(l.faq[0]).toEqual({ q: "Is it hard to clean?", a: "" });
  });
});

describe("emailSequenceSchema", () => {
  it("parse({}) defaults to an empty emails array", () => {
    expect(emailSequenceSchema.parse({})).toEqual({ emails: [] });
  });

  it("a partial email gets every missing field defaulted", () => {
    const e = emailSequenceSchema.parse({ emails: [{ subject_line: "Hello" }] });
    expect(e.emails[0]).toEqual({
      send_timing: "",
      subject_line: "Hello",
      subject_line_variant_b: "",
      preview_text: "",
      body: "",
      cta: "",
    });
  });
});
