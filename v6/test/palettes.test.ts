/* lib/palettes.ts — the render-time palettes for generated landing pages.
   Every color must be a 6-digit hex (the landing HTML injects them raw into
   CSS custom properties), ids must be unique (the picker keys on them), and
   resolvePalette must never return a broken palette whatever the brief says. */

import { describe, it, expect } from "vitest";
import { PALETTES, DEFAULT_PALETTE, resolvePalette, type Palette } from "@/lib/palettes";

const HEX = /^#[0-9a-f]{6}$/i;

const COLOR_FIELDS: (keyof Palette)[] = [
  "paper", "soft", "ink", "muted", "line",
  "action", "actionInk", "band", "bandInk",
  "footer", "footerInk", "photoA", "photoB",
];

function expectAllColorsHex(p: Palette) {
  for (const f of COLOR_FIELDS) {
    expect(p[f], `${p.id}.${String(f)}`).toMatch(HEX);
  }
}

describe("PALETTES catalog", () => {
  it("has exactly 12 palettes", () => {
    expect(PALETTES).toHaveLength(12);
  });

  it("every palette id is unique", () => {
    const ids = PALETTES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every color field of every palette is a 6-digit hex", () => {
    for (const p of PALETTES) expectAllColorsHex(p);
  });

  it("DEFAULT_PALETTE is the first palette (warm)", () => {
    expect(DEFAULT_PALETTE).toBe(PALETTES[0]);
    expect(DEFAULT_PALETTE.id).toBe("warm");
  });
});

describe("resolvePalette — preset ids", () => {
  it('returns the matching preset for "warm"', () => {
    expect(resolvePalette("warm")).toBe(PALETTES[0]);
  });

  it("falls back to DEFAULT_PALETTE for an unknown id", () => {
    expect(resolvePalette("does-not-exist")).toBe(DEFAULT_PALETTE);
  });

  it("falls back to DEFAULT_PALETTE when no id is given", () => {
    expect(resolvePalette()).toBe(DEFAULT_PALETTE);
  });
});

describe("resolvePalette — custom palettes", () => {
  const FOUR = { paper: "#ffffff", ink: "#111111", action: "#1d4ed8", band: "#123456" };

  it("derives a complete palette from the 4 custom choices", () => {
    const p = resolvePalette("custom", JSON.stringify(FOUR));
    expect(p.id).toBe("custom");
    expect(p.paper).toBe(FOUR.paper);
    expect(p.ink).toBe(FOUR.ink);
    expect(p.action).toBe(FOUR.action);
    expect(p.band).toBe(FOUR.band);
    // Every derived field (soft, muted, line, actionInk, bandInk, footer,
    // footerInk, photoA, photoB) must still be a valid hex color.
    expectAllColorsHex(p);
  });

  it('("custom", "not json") falls back to DEFAULT_PALETTE', () => {
    expect(resolvePalette("custom", "not json")).toBe(DEFAULT_PALETTE);
  });

  it('("custom", "{}") derives everything from the default palette', () => {
    const p = resolvePalette("custom", "{}");
    expect(p.id).toBe("custom");
    expect(p.paper).toBe(DEFAULT_PALETTE.paper);
    expect(p.ink).toBe(DEFAULT_PALETTE.ink);
    expect(p.action).toBe(DEFAULT_PALETTE.action);
    expect(p.band).toBe(DEFAULT_PALETTE.band);
    expectAllColorsHex(p);
  });

  it("a LIGHT action color gets near-black button text (readableOn)", () => {
    const p = resolvePalette("custom", JSON.stringify({ ...FOUR, action: "#ffd84d" }));
    expect(p.actionInk).toBe("#1b1b1b");
  });

  it("a DARK action color gets white button text (readableOn)", () => {
    const p = resolvePalette("custom", JSON.stringify({ ...FOUR, action: "#1d4ed8" }));
    expect(p.actionInk).toBe("#ffffff");
  });
});
