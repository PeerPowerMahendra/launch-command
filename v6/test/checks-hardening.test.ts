/* REGRESSION — the checks crash fixed 2026-12-22. Best-effort generations
   (and stale localStorage blobs re-checked on the client) can carry fields of
   the wrong TYPE: objects where strings were asked for, strings where arrays
   were, numbers in string slots. The checks engine is advisory — it must
   never throw on them. It skips what it can't read and still returns an
   Issue[] for everything it can.

   These tests bypass the lenient schemas ON PURPOSE: the schemas would repair
   these shapes, but checkCampaign/checkLanding/checkEmails also run against
   raw edited state, so they must survive the unrepaired shapes themselves. */

import { describe, it, expect } from "vitest";
import { checkCampaign, checkLanding, checkEmails } from "@/lib/checks";
import type { CampaignWorkspaceOutput, LandingPageOutput, EmailSequenceOutput } from "@/lib/generators/schemas";
import type { CampaignInput } from "@/lib/generators/types";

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

const landing = (raw: object) => checkLanding(raw as unknown as LandingPageOutput, brief);
const campaign = (raw: object) => checkCampaign(raw as unknown as CampaignWorkspaceOutput, brief);
const emails = (raw: object) => checkEmails(raw as unknown as EmailSequenceOutput, brief);

describe("checkLanding survives malformed shapes", () => {
  it("problem as an object {a:1} does not throw and returns an array", () => {
    expect(() => landing({ problem: { a: 1 } })).not.toThrow();
    expect(Array.isArray(landing({ problem: { a: 1 } }))).toBe(true);
  });

  it("hero as a string does not throw", () => {
    expect(() => landing({ hero: "just a string, not an object" })).not.toThrow();
    expect(Array.isArray(landing({ hero: "just a string" }))).toBe(true);
  });

  it("solution.bullet_benefits as an object does not throw", () => {
    expect(() => landing({ solution: { intro: "ok", bullet_benefits: { 0: "a", 1: "b" } } })).not.toThrow();
  });

  it("faq as an object (not an array) does not throw", () => {
    expect(() => landing({ faq: { q: "Is it good?", a: "Yes" } })).not.toThrow();
  });

  it("faq ITEMS as plain strings do not throw", () => {
    expect(() => landing({ faq: ["Is it good?", "What about shipping?"] })).not.toThrow();
    expect(Array.isArray(landing({ faq: ["just a string item"] }))).toBe(true);
  });

  it("the whole kitchen sink at once still returns an array", () => {
    const issues = landing({
      hero: "string hero",
      problem: { a: 1 },
      solution: { bullet_benefits: { not: "an array" } },
      faq: ["string item", 42, { q: 7, a: null }],
      offer: ["array", "offer"],
      social_proof_placeholder: 123,
    });
    expect(Array.isArray(issues)).toBe(true);
  });
});

describe("checkCampaign survives malformed shapes", () => {
  it("meta_ad_sets as a string does not throw and skips the meta checks", () => {
    const issues = campaign({ meta_ad_sets: "not an array" });
    expect(Array.isArray(issues)).toBe(true);
    expect(issues.filter((i) => i.field.startsWith("meta."))).toEqual([]);
  });

  it("an ad with primary_text/headline/description as numbers does not throw", () => {
    const issues = campaign({ meta_ad_sets: [{ ads: [{ primary_text: 12345, headline: 999, description: 42, cta: null }] }] });
    expect(Array.isArray(issues)).toBe(true);
    // checkText still ran on the stringified ad copy: the bare number "12345"
    // is flagged as a figure not present in the brief.
    expect(issues.some((i) => i.field === "meta.0.0" && i.message.includes('"12345"'))).toBe(true);
  });

  it("google headlines containing non-strings count only the real strings", () => {
    const issues = campaign({ google_ads: { headlines: ["A real headline", 42, null, { x: 1 }], descriptions: [7, false] } });
    expect(Array.isArray(issues)).toBe(true);
    const warn = issues.find((i) => /Only 1 Google headlines/.test(i.message));
    expect(warn).toBeDefined();
    expect(warn!.level).toBe("warn");
  });

  it("google_ads as a string does not throw", () => {
    expect(() => campaign({ google_ads: "not an object" })).not.toThrow();
  });
});

describe("checkEmails survives malformed shapes", () => {
  it("emails as an object (not an array) returns no issues instead of throwing", () => {
    expect(emails({ emails: { 0: { subject_line: "s".repeat(99) } } })).toEqual([]);
  });

  it("subject_line as a number does not throw", () => {
    const issues = emails({ emails: [{ subject_line: 42, preview_text: 7, body: null }] });
    expect(Array.isArray(issues)).toBe(true);
  });
});

describe("checkText still works on the valid strings alongside junk fields", () => {
  it("campaign: [ADD:] todo detection survives junk siblings", () => {
    const issues = campaign({
      executive_summary: "See [ADD: test report] before launch",
      google_ads: "junk",
      meta_ad_sets: { bad: true },
    });
    const todo = issues.find((i) => i.level === "todo");
    expect(todo).toBeDefined();
    expect(todo!.field).toBe("executive_summary");
    expect(todo!.message).toBe("To fill in: [ADD: test report]");
  });

  it("landing: [ADD:] todo detection survives junk siblings", () => {
    const issues = landing({
      hero: "string hero",
      faq: { not: "an array" },
      social_proof_placeholder: "[ADD: a quote settling the taste doubt]",
    });
    const todo = issues.find((i) => i.level === "todo");
    expect(todo).toBeDefined();
    expect(todo!.field).toBe("social_proof");
  });
});

/* ── REAL BUGS found while hardening — documented, not fixed (tests own only
      test/**). Both crash on a `null` item inside an array, a shape JSON
      can genuinely deliver. ─────────────────────────────────────────────── */

describe("known gaps: null array items still crash (documented bugs)", () => {
  // BUG lib/checks.ts:103 — `checkText(`${ad.primary_text} …`)` reads
  // `ad.primary_text` WITHOUT optional chaining (lines 96–101 use `ad?.`).
  // checkCampaign({ meta_ad_sets: [{ ads: [null] }] }, brief) throws
  // "TypeError: Cannot read properties of null (reading 'primary_text')".
  it("a null item inside meta_ad_sets[].ads must not throw", () => {
    expect(() => campaign({ meta_ad_sets: [{ ads: [null] }] })).not.toThrow();
  });

  // BUG lib/checks.ts:134 (and :140) — `em.subject_line` is read without a
  // null guard. checkEmails({ emails: [null] }, brief) throws
  // "TypeError: Cannot read properties of null (reading 'subject_line')".
  it("a null item inside emails must not throw", () => {
    expect(() => emails({ emails: [null] })).not.toThrow();
  });
});
