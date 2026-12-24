/* Color palettes for GENERATED landing pages. Applied at render time (the
   design/copy separation rule): switching palettes re-renders instantly and
   costs zero tokens. Each palette names the feeling it sells — first-time
   website builders pick by emotion, not by hex code. */

export type Palette = {
  id: string;
  name: string;
  /** The feeling, in plain words — what a first-timer picks by. */
  feel: string;
  /** Page background. */
  paper: string;
  /** Soft section band background. */
  soft: string;
  /** Body text. */
  ink: string;
  /** Secondary text. */
  muted: string;
  /** Hairlines/borders. */
  line: string;
  /** Buttons + links. */
  action: string;
  /** Text on action buttons. */
  actionInk: string;
  /** The offer band background. */
  band: string;
  /** Text on the offer band. */
  bandInk: string;
  /** Footer + final CTA background. */
  footer: string;
  /** Text on the footer. */
  footerInk: string;
  /** Photo-placeholder tint (two stops). */
  photoA: string;
  photoB: string;
};

export const PALETTES: Palette[] = [
  { id: "warm", name: "Warm & welcoming", feel: "Friendly and homely — food, family, comfort products", paper: "#fbfaf7", soft: "#f3f1ec", ink: "#1f1e1c", muted: "#625f59", line: "#e8e6e1", action: "#1f1e1c", actionInk: "#ffffff", band: "#f0a24e", bandInk: "#3b2115", footer: "#3b2115", footerInk: "#fdf8f0", photoA: "#f3c6a3", photoB: "#f3f1ec" },
  { id: "trust", name: "Calm & trustworthy", feel: "Steady and safe — finance, health, services", paper: "#f7f9fc", soft: "#eaf0f7", ink: "#13202e", muted: "#54667a", line: "#dbe4ee", action: "#1d4ed8", actionInk: "#ffffff", band: "#1d4ed8", bandInk: "#eef4ff", footer: "#13202e", footerInk: "#dce6f2", photoA: "#c9dcf2", photoB: "#eaf0f7" },
  { id: "nature", name: "Fresh & natural", feel: "Clean and organic — wellness, food, outdoors", paper: "#f8faf6", soft: "#edf3e8", ink: "#1c2a1c", muted: "#55694f", line: "#dde7d5", action: "#2f6b3a", actionInk: "#ffffff", band: "#8fbf6f", bandInk: "#1c2a1c", footer: "#223722", footerInk: "#e7f0dd", photoA: "#cde3b8", photoB: "#edf3e8" },
  { id: "bold", name: "Bold & energetic", feel: "Loud and confident — fitness, sport, launches", paper: "#ffffff", soft: "#fff1ee", ink: "#191414", muted: "#5c5252", line: "#f0dcd6", action: "#e03e1f", actionInk: "#ffffff", band: "#191414", bandInk: "#ffe9e2", footer: "#191414", footerInk: "#f4ded6", photoA: "#ffc4ae", photoB: "#fff1ee" },
  { id: "premium", name: "Premium & minimal", feel: "Quiet luxury — design, jewellery, high-end goods", paper: "#fafafa", soft: "#f1f1f0", ink: "#161616", muted: "#5f5f5c", line: "#e6e6e3", action: "#161616", actionInk: "#f5efe2", band: "#e9dec4", bandInk: "#2e2919", footer: "#161616", footerInk: "#dcd6c8", photoA: "#e9dec4", photoB: "#f1f1f0" },
  { id: "playful", name: "Playful & friendly", feel: "Fun and light — kids, apps, creative tools", paper: "#fefbff", soft: "#f6eefb", ink: "#271a2e", muted: "#6b5a76", line: "#ecdff4", action: "#8b2fc9", actionInk: "#ffffff", band: "#ffd166", bandInk: "#4a3209", footer: "#3c2250", footerInk: "#f0e3fa", photoA: "#e8c7f7", photoB: "#f6eefb" },
  { id: "night", name: "Deep & focused", feel: "Dark and modern — tech, gaming, night products", paper: "#101216", soft: "#191d24", ink: "#eef1f6", muted: "#a7afbd", line: "#2a303a", action: "#5b8cff", actionInk: "#ffffff", band: "#5b8cff", bandInk: "#0c1430", footer: "#0a0c10", footerInk: "#9aa5b5", photoA: "#26303f", photoB: "#191d24" },
  { id: "earth", name: "Earthy & handmade", feel: "Honest and crafted — pottery, textiles, small batch", paper: "#faf6f0", soft: "#f1e8dc", ink: "#2e2317", muted: "#6f5f4c", line: "#e5d9c8", action: "#9a4a1f", actionInk: "#ffffff", band: "#c96f35", bandInk: "#fdf3e7", footer: "#2e2317", footerInk: "#eadfce", photoA: "#e3c9a8", photoB: "#f1e8dc" },
  { id: "clinic", name: "Clean & precise", feel: "Crisp and expert — skincare, dental, labs", paper: "#ffffff", soft: "#eef7f7", ink: "#102a2c", muted: "#4e6b6d", line: "#d9eaea", action: "#0e7c86", actionInk: "#ffffff", band: "#0e7c86", bandInk: "#e7fbfd", footer: "#102a2c", footerInk: "#cfe6e8", photoA: "#bfe3e6", photoB: "#eef7f7" },
  { id: "royal", name: "Luxurious & rich", feel: "Dramatic and exclusive — fashion, events, gifts", paper: "#faf8fb", soft: "#f0ebf4", ink: "#231631", muted: "#5f5370", line: "#e3dbea", action: "#4a2a6a", actionInk: "#f3e7c8", band: "#c9a84c", bandInk: "#2b1f08", footer: "#231631", footerInk: "#d9cfe6", photoA: "#d9c7e8", photoB: "#f0ebf4" },
  { id: "sunny", name: "Sunny & optimistic", feel: "Bright and hopeful — travel, education, nonprofits", paper: "#fffdf5", soft: "#fff5d6", ink: "#23201a", muted: "#6b5f3f", line: "#f1e6c2", action: "#1769c7", actionInk: "#ffffff", band: "#ffd84d", bandInk: "#3a2f05", footer: "#23201a", footerInk: "#efe4bd", photoA: "#ffe9a3", photoB: "#fff5d6" },
  { id: "slate", name: "Quiet & serious", feel: "Understated and professional — B2B, consulting, legal", paper: "#f8f9fa", soft: "#eef0f3", ink: "#1b1f24", muted: "#596270", line: "#dfe3e8", action: "#334155", actionInk: "#ffffff", band: "#334155", bandInk: "#e8edf5", footer: "#1b1f24", footerInk: "#c9d1dc", photoA: "#cdd6e0", photoB: "#eef0f3" },
];

export const DEFAULT_PALETTE = PALETTES[0];

/** Resolve the brief's palette choice: a preset id, or "custom" + JSON colors. */
export function resolvePalette(paletteId?: string, customJson?: string): Palette {
  if (paletteId === "custom" && customJson) {
    try {
      const c = JSON.parse(customJson) as Partial<Palette>;
      // A custom palette only needs 4 choices; the rest derive from the default.
      const base = DEFAULT_PALETTE;
      const paper = c.paper || base.paper;
      const ink = c.ink || base.ink;
      const action = c.action || base.action;
      const band = c.band || base.band;
      return {
        ...base,
        id: "custom",
        name: "Your colors",
        feel: "Custom palette",
        paper,
        ink,
        action,
        band,
        soft: c.soft || mix(paper, ink, 0.06),
        muted: c.muted || mix(ink, paper, 0.35),
        line: c.line || mix(paper, ink, 0.12),
        actionInk: c.actionInk || readableOn(action),
        bandInk: c.bandInk || readableOn(band),
        footer: c.footer || ink,
        footerInk: c.footerInk || mix(paper, ink, 0.15),
        photoA: c.photoA || mix(band, paper, 0.5),
        photoB: c.photoB || mix(paper, ink, 0.06),
      };
    } catch {
      return DEFAULT_PALETTE;
    }
  }
  return PALETTES.find((p) => p.id === paletteId) || DEFAULT_PALETTE;
}

function hexToRgb(h: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(h.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Blend b into a by t (0..1). Falls back to a on bad input. */
function mix(a: string, b: string, t: number): string {
  const ra = hexToRgb(a), rb = hexToRgb(b);
  if (!ra || !rb) return a;
  const v = ra.map((x, i) => Math.round(x + (rb[i] - x) * t));
  return "#" + v.map((x) => x.toString(16).padStart(2, "0")).join("");
}

/** White or near-black, whichever reads on the given background. */
function readableOn(bg: string): string {
  const rgb = hexToRgb(bg);
  if (!rgb) return "#ffffff";
  const [r, g, b] = rgb.map((v) => v / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.55 ? "#1b1b1b" : "#ffffff";
}
