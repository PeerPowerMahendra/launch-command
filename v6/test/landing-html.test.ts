/* lib/landing-html.ts — renderLandingHTML turns a landing_page generation
   into the standalone page a user downloads. It must produce a complete
   document, keep the honest placeholders visible ([ADD:] gaps highlighted,
   labeled photo slots), inject the chosen palette, and escape EVERYTHING —
   the model output and the brief are untrusted text. */

import { describe, it, expect } from "vitest";
import { renderLandingHTML } from "@/lib/landing-html";
import { buildDemoOutput } from "@/lib/demo";
import { PALETTES, DEFAULT_PALETTE } from "@/lib/palettes";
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

const demo = buildDemoOutput("landing_page", brief);

describe("renderLandingHTML with the demo landing output", () => {
  const html = renderLandingHTML(demo, "GlowBrew");

  it("returns a complete standalone document", () => {
    expect(html.startsWith("<!doctype html>")).toBe(true);
    expect(html).toContain("</html>");
    expect(html).toContain('<meta charset="utf-8">');
  });

  it("carries the brand name in the nav, title and footer", () => {
    expect(html).toContain('<span class="brand">GlowBrew</span>');
    expect(html).toMatch(/<title>GlowBrew/);
  });

  it("renders [ADD:] gaps as the yellow highlight mark", () => {
    // The demo's social proof is an honest [ADD:] placeholder — it must render
    // highlighted, never faked as a real quote.
    expect(html).toContain('<mark class="gap">[ADD:');
  });

  it("renders labeled photo placeholders instead of fake images", () => {
    expect(html).toContain("Add your product photo here — the hero shot");
    expect(html).toContain("Add a photo of the product in use");
    expect(html).not.toContain("<img");
  });

  it("injects the default palette when none is passed", () => {
    expect(html).toContain(`--action:${DEFAULT_PALETTE.action}`);
    expect(html).toContain(`--paper:${DEFAULT_PALETTE.paper}`);
  });
});

describe("palette injection", () => {
  it("injects the passed palette's colors into the CSS variables", () => {
    const trust = PALETTES[1]; // "trust" — action #1d4ed8
    const html = renderLandingHTML(demo, "GlowBrew", trust);
    expect(html).toContain(trust.action);
    expect(html).toContain(`--action:${trust.action}`);
    expect(html).toContain(`--band:${trust.band}`);
    expect(html).toContain(`--footer:${trust.footer}`);
  });
});

describe("XSS hardening — model output and brief are untrusted", () => {
  it("escapes a hostile brand name (brief field)", () => {
    const html = renderLandingHTML({}, "<script>alert(1)</script>");
    expect(html).not.toContain("<script");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  it("escapes <img onerror> payloads in output fields", () => {
    const hostile = {
      hero: { h1: '<img src=x onerror=alert(1)>', subheadline: "sub" },
      problem: '<img src=x onerror=alert(2)>',
      faq: [{ q: '<img src=q onerror=alert(3)>', a: '<img src=a onerror=alert(4)>' }],
    };
    const html = renderLandingHTML(hostile, "Safe Brand");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(html).toContain("&lt;img src=q onerror=alert(3)&gt;");
  });

  it("a hostile [ADD: <b>x</b>] stays escaped INSIDE the highlight mark", () => {
    const html = renderLandingHTML({ hero: { h1: "Hello [ADD: <b>x</b>] world" } }, "Safe Brand");
    expect(html).toContain('<mark class="gap">[ADD: &lt;b&gt;x&lt;/b&gt;]</mark>');
    expect(html).not.toContain("<b>x</b>");
  });
});

describe("degenerate input", () => {
  it("renders a valid page from a null generation and no brand", () => {
    const html = renderLandingHTML(null);
    expect(html.startsWith("<!doctype html>")).toBe(true);
    expect(html).toContain("Your Brand");
    expect(html).toContain("Get started"); // CTA fallback
  });
});
