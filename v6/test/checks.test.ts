/* Ported from the handover app's test/checks.test.js (node:test) to vitest,
   against the real v6 modules: lib/checks.ts + lib/generators/schemas.ts. */

import { describe, it, expect } from "vitest";
import { adLength, checkCampaign, checkLanding, checkEmails, type Issue } from "@/lib/checks";
import { campaignWorkspaceSchema, landingPageSchema, emailSequenceSchema } from "@/lib/generators/schemas";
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

/** Schema.parse fills every missing field with its default — lets tests pass partial shapes. */
const ws = (over: object = {}) => checkCampaign(campaignWorkspaceSchema.parse(over), brief);
const errorsOf = (issues: Issue[]) => issues.filter((i) => i.level === "error");

describe("adLength — CJK counts double (Google's rule)", () => {
  it("counts plain ASCII as 1 per character", () => {
    expect(adLength("abc def")).toBe(7);
    expect(adLength("")).toBe(0);
  });

  it("counts Chinese, Japanese and Korean characters as 2", () => {
    expect(adLength("日本語")).toBe(6);
    expect(adLength("한국 é£")).toBe(7); // 2+2 CJK, then space/é/£ at 1 each
  });

  it("counts fullwidth forms as 2", () => {
    expect(adLength("ＡＢ")).toBe(4);
  });
});

describe("Google ads limits", () => {
  it("headline passes at 30 characters and errors at 31", () => {
    expect(errorsOf(ws({ google_ads: { headlines: ["a".repeat(30), "b", "c"], descriptions: [] } }))).toEqual([]);

    const errs = errorsOf(ws({ google_ads: { headlines: ["a".repeat(31), "b", "c"], descriptions: [] } }));
    expect(errs).toHaveLength(1);
    expect(errs[0].field).toBe("google_ads.headlines.0");
    expect(errs[0].message).toMatch(/31 chars/);
    expect(errs[0].message).toMatch(/over 30/);
  });

  it("CJK headline: 15 ideographs pass (width 30), 16 error (width 32)", () => {
    expect(errorsOf(ws({ google_ads: { headlines: ["日".repeat(15), "b", "c"], descriptions: [] } }))).toEqual([]);
    const errs = errorsOf(ws({ google_ads: { headlines: ["日".repeat(16), "b", "c"], descriptions: [] } }));
    expect(errs).toHaveLength(1);
    expect(errs[0].message).toMatch(/32 chars/);
  });

  it("description passes at 90 characters and errors at 91", () => {
    expect(errorsOf(ws({ google_ads: { headlines: ["a", "b", "c"], descriptions: ["d".repeat(90)] } }))).toEqual([]);

    const errs = errorsOf(ws({ google_ads: { headlines: ["a", "b", "c"], descriptions: ["d".repeat(91)] } }));
    expect(errs).toHaveLength(1);
    expect(errs[0].field).toBe("google_ads.descriptions.0");
    expect(errs[0].message).toMatch(/91 chars/);
  });

  it("fewer than 3 headlines is a warning", () => {
    const issues = ws({ google_ads: { headlines: ["a", "b"], descriptions: [] } });
    const warn = issues.find((i) => /Only 2 Google headlines/.test(i.message));
    expect(warn).toBeDefined();
    expect(warn!.level).toBe("warn");

    expect(ws({ google_ads: { headlines: ["a", "b", "c"], descriptions: [] } }).some((i) => /Only \d+ Google headlines/.test(i.message))).toBe(false);
  });

  it("duplicate headlines are detected case-insensitively, ignoring whitespace", () => {
    const issues = ws({ google_ads: { headlines: ["Same", "same ", "Third"], descriptions: [] } });
    const dup = issues.find((i) => /Duplicate Google headline/.test(i.message));
    expect(dup).toBeDefined();
    expect(dup!.level).toBe("warn");
    expect(dup!.message).toContain("same");

    const clean = ws({ google_ads: { headlines: ["One", "Two", "Three"], descriptions: [] } });
    expect(clean.some((i) => /Duplicate/.test(i.message))).toBe(false);
  });
});

describe("Meta ad limits", () => {
  const metaIssues = (ad: object) =>
    ws({
      google_ads: { headlines: ["One", "Two", "Three"], descriptions: [] },
      meta_ad_sets: [{ ads: [ad] }],
    });

  it("counts only the FIRST line of a multiline primary_text against the 125 limit", () => {
    const long = `${"a".repeat(125)}\n${"c".repeat(300)}`;
    expect(metaIssues({ primary_text: long }).filter((i) => i.field === "meta.0.0.primary_text")).toEqual([]);
  });

  it("primary_text first line passes at 125 and warns at 126", () => {
    expect(metaIssues({ primary_text: "a".repeat(125) }).filter((i) => i.field === "meta.0.0.primary_text")).toEqual([]);

    const warns = metaIssues({ primary_text: "a".repeat(126) }).filter((i) => i.field === "meta.0.0.primary_text");
    expect(warns).toHaveLength(1);
    expect(warns[0].level).toBe("warn");
    expect(warns[0].message).toMatch(/126 chars/);
  });

  it("meta headline passes at 40 and warns at 41", () => {
    expect(metaIssues({ headline: "h".repeat(40) }).filter((i) => i.field === "meta.0.0.headline")).toEqual([]);
    const warns = metaIssues({ headline: "h".repeat(41) }).filter((i) => i.field === "meta.0.0.headline");
    expect(warns).toHaveLength(1);
    expect(warns[0].level).toBe("warn");
  });

  it("meta description passes at 30 and warns at 31", () => {
    expect(metaIssues({ description: "d".repeat(30) }).filter((i) => i.field === "meta.0.0.description")).toEqual([]);
    const warns = metaIssues({ description: "d".repeat(31) }).filter((i) => i.field === "meta.0.0.description");
    expect(warns).toHaveLength(1);
    expect(warns[0].level).toBe("warn");
  });
});

describe("email limits", () => {
  const mail = (over: object) => checkEmails(emailSequenceSchema.parse({ emails: [over] }), brief);

  it("subject passes at 50 and warns at 51 (both A and B variants checked)", () => {
    expect(mail({ subject_line: "s".repeat(50) })).toEqual([]);

    const a = mail({ subject_line: "s".repeat(51) });
    expect(a).toHaveLength(1);
    expect(a[0].field).toBe("emails.0.subject_line");
    expect(a[0].level).toBe("warn");

    const b = mail({ subject_line_variant_b: "s".repeat(51) });
    expect(b).toHaveLength(1);
    expect(b[0].field).toBe("emails.0.subject_line_variant_b");
  });

  it("preview text passes at 90 and warns at 91", () => {
    expect(mail({ preview_text: "p".repeat(90) })).toEqual([]);
    const warns = mail({ preview_text: "p".repeat(91) });
    expect(warns).toHaveLength(1);
    expect(warns[0].field).toBe("emails.0.preview_text");
    expect(warns[0].level).toBe("warn");
  });
});

describe("unsupported figures", () => {
  it('flags "93%" when the brief does not contain it', () => {
    const issues = ws({ executive_summary: "Loved by 93% of testers" });
    const warn = issues.find((i) => i.message.includes('"93%"'));
    expect(warn).toBeDefined();
    expect(warn!.level).toBe("warn");
  });

  it('does not flag "93%" when the brief contains it', () => {
    const briefWith = { ...brief, usp: `${brief.usp}. In a survey, 93% of testers preferred it.` };
    const issues = checkCampaign(campaignWorkspaceSchema.parse({ executive_summary: "Loved by 93% of testers" }), briefWith);
    expect(issues.filter((i) => i.message.includes("93%"))).toEqual([]);
  });

  it('flags money figures like "₹599"', () => {
    const issues = ws({ executive_summary: "Yours for ₹599 today" });
    expect(issues.some((i) => i.level === "warn" && i.message.includes("₹599"))).toBe(true);
  });

  it('flags big counts like "12000"', () => {
    const issues = ws({ executive_summary: "Join 12000 happy brewers" });
    expect(issues.some((i) => i.level === "warn" && i.message.includes('"12000"'))).toBe(true);
  });
});

describe("risky claims", () => {
  it('flags "dermatologist-tested" when the brief has no proof', () => {
    const issues = ws({ executive_summary: "A Dermatologist-tested formula" });
    const warn = issues.find((i) => i.message.includes("dermatologist-tested"));
    expect(warn).toBeDefined();
    expect(warn!.level).toBe("warn");
  });

  it("is exempt when the brief itself states the claim", () => {
    const briefWith = { ...brief, usp: `${brief.usp}. Proof on file: dermatologist-tested in 2026.` };
    const issues = checkCampaign(campaignWorkspaceSchema.parse({ executive_summary: "A dermatologist-tested formula" }), briefWith);
    expect(issues.filter((i) => i.message.includes("dermatologist-tested"))).toEqual([]);
  });
});

describe("[ADD: …] placeholders", () => {
  it("produce todo-level issues in campaign copy", () => {
    const issues = ws({ executive_summary: "See [ADD: test report]" });
    const todo = issues.find((i) => i.level === "todo");
    expect(todo).toBeDefined();
    expect(todo!.message).toBe("To fill in: [ADD: test report]");
  });

  it("produce todo-level issues in landing copy (social proof placeholder)", () => {
    const landing = landingPageSchema.parse({ social_proof_placeholder: "[ADD: a quote settling the taste doubt]" });
    const issues = checkLanding(landing, brief);
    const todo = issues.find((i) => i.level === "todo");
    expect(todo).toBeDefined();
    expect(todo!.field).toBe("social_proof");
  });
});

describe("clean output", () => {
  it("a clean campaign produces zero issues", () => {
    const issues = ws({
      executive_summary: "Smooth cold brew for urban coffee lovers.",
      google_ads: {
        headlines: ["Smooth cold brew at home", "No more bitter brew", "Steel mesh double filter"],
        descriptions: ["Brews smooth in four hours with a steel mesh double filter."],
      },
      meta_ad_sets: [
        {
          name: "Coffee lovers",
          audience: "Urban coffee lovers tired of bitter home brew",
          targeting: "IN · cold brew, coffee gear · feed",
          ads: [
            {
              angle: "Hook",
              primary_text: "Bitter cold brew again?",
              headline: "Smooth cold brew",
              description: "Free travel lid",
              cta: "Shop now",
              visual_idea: "Slow pour over ice in morning light",
            },
          ],
        },
      ],
    });
    expect(issues).toEqual([]);
  });

  it("a clean landing page and email sequence produce zero issues", () => {
    const landing = landingPageSchema.parse({
      hero: { h1: "Smooth cold brew at home", subheadline: "A steel mesh double filter", cta_text: "Shop now", microcopy: "Free travel lid" },
      problem: "Bitter, inconsistent cold brew.",
      solution: { intro: "The double filter fixes it.", bullet_benefits: ["Smooth taste", "No grit", "Easy to clean"] },
      offer: "Launch week: free travel lid",
      faq: [{ q: "Is it hard to clean?", a: "No — the mesh rinses clean." }],
    });
    expect(checkLanding(landing, brief)).toEqual([]);

    const emails = emailSequenceSchema.parse({
      emails: [{ send_timing: "Day 0", subject_line: "Your smooth cold brew", subject_line_variant_b: "No more bitter brew", preview_text: "The travel lid is free this week", body: "Hi {{First_Name}}, the wait is over.", cta: "Shop now" }],
    });
    expect(checkEmails(emails, brief)).toEqual([]);
  });
});
