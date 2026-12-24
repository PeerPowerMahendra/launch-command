import { campaignWorkspaceSchema, landingPageSchema, emailSequenceSchema } from "./generators/schemas";
import type { CampaignWorkspaceOutput, LandingPageOutput, EmailSequenceOutput } from "./generators/schemas";
import type { Issue } from "./checks";

export type StyleKey = "doubts" | "edited" | "classic";

/**
 * Phase A persistence: the whole campaign lives in localStorage so a refresh
 * never loses a generation or an edit. When Supabase keys are added (Phase B),
 * this becomes the offline cache in front of the campaigns/generations tables.
 */

export type CampaignState = {
  brief: Record<string, string>;
  workspace: CampaignWorkspaceOutput | null;
  landing: LandingPageOutput | null;
  emails: EmailSequenceOutput | null;
  /** Ads selected for launch, keyed `${setIndex}:${adIndex}`. */
  selected: Record<string, boolean>;
  /** Per-asset demo flags — one global flag would unlabel template copy as real. */
  demo: { workspace: boolean; landing: boolean; emails: boolean };
  /** The three blind-tested copy styles, generated side by side. */
  styles: {
    landing: Partial<Record<StyleKey, LandingPageOutput>>;
    emails: Partial<Record<StyleKey, EmailSequenceOutput>>;
  };
  chosen: { landing?: StyleKey; emails?: StyleKey };
  /** Deterministic check results from the last generation, per asset. */
  issues: { workspace?: Issue[]; landing?: Issue[]; emails?: Issue[] };
  /** Launch-board ticks (code-generated checklist). */
  board: Record<string, boolean>;
  /** Organic social module state (owned by SocialView). */
  social?: unknown;
  updatedAt: number;
};

export const EMPTY_CAMPAIGN: CampaignState = {
  brief: {},
  workspace: null,
  landing: null,
  emails: null,
  selected: {},
  demo: { workspace: false, landing: false, emails: false },
  styles: { landing: {}, emails: {} },
  chosen: {},
  issues: {},
  board: {},
  social: undefined,
  updatedAt: 0,
};

const KEY = "lc:v6:campaign";

export function loadCampaign(): CampaignState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    // Never trust a stored shape: a blob from an older build would crash the
    // workspace on every load. The lenient schemas repair what they can.
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const ws = parsed.workspace ? campaignWorkspaceSchema.safeParse(parsed.workspace) : null;
    const ld = parsed.landing ? landingPageSchema.safeParse(parsed.landing) : null;
    const em = parsed.emails ? emailSequenceSchema.safeParse(parsed.emails) : null;
    const demo = (parsed.demo || {}) as Partial<CampaignState["demo"]>;
    const legacyDemo = !!(parsed as { isDemo?: boolean }).isDemo;
    return {
      ...EMPTY_CAMPAIGN,
      brief: parsed.brief && typeof parsed.brief === "object" ? (parsed.brief as Record<string, string>) : {},
      workspace: ws?.success ? ws.data : null,
      landing: ld?.success ? ld.data : null,
      emails: em?.success ? em.data : null,
      selected: parsed.selected && typeof parsed.selected === "object" ? (parsed.selected as Record<string, boolean>) : {},
      demo: {
        workspace: demo.workspace ?? legacyDemo,
        landing: demo.landing ?? legacyDemo,
        emails: demo.emails ?? legacyDemo,
      },
      styles: (() => {
        const raw = (parsed.styles as CampaignState["styles"] | undefined) || { landing: {}, emails: {} };
        const landing: CampaignState["styles"]["landing"] = {};
        const emails: CampaignState["styles"]["emails"] = {};
        for (const k of ["doubts", "edited", "classic"] as const) {
          const l = raw.landing?.[k] ? landingPageSchema.safeParse(raw.landing[k]) : null;
          if (l?.success) landing[k] = l.data;
          const e = raw.emails?.[k] ? emailSequenceSchema.safeParse(raw.emails[k]) : null;
          if (e?.success) emails[k] = e.data;
        }
        return { landing, emails };
      })(),
      chosen: parsed.chosen && typeof parsed.chosen === "object" ? (parsed.chosen as CampaignState["chosen"]) : {},
      issues: parsed.issues && typeof parsed.issues === "object" ? (parsed.issues as CampaignState["issues"]) : {},
      board: parsed.board && typeof parsed.board === "object" ? (parsed.board as Record<string, boolean>) : {},
      social: parsed.social,
      updatedAt: Number(parsed.updatedAt) || 0,
    };
  } catch {
    return null;
  }
}

/** Returns false when the write failed (quota, private mode) so the UI never shows "Saved ✓" over a lost write. */
export function saveCampaign(state: CampaignState): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...state, updatedAt: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

export function clearCampaign(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Count of generated assets, shown in the action bar. */
export function assetCount(s: CampaignState): number {
  let n = 0;
  if (s.workspace) {
    n += s.workspace.executive_summary ? 1 : 0;
    n += s.workspace.persona?.name ? 1 : 0;
    n += (s.workspace.meta_ad_sets || []).reduce((a, set) => a + (set.ads?.length || 0), 0);
    n += s.workspace.google_ads?.headlines?.length ? 1 : 0;
    n += s.workspace.email_overview?.length || 0;
  }
  if (s.landing) n += 1;
  n += s.emails?.emails?.length || 0;
  return n;
}

/** Number of ads currently ticked for launch. */
export function selectedAdCount(s: CampaignState): number {
  return Object.values(s.selected).filter(Boolean).length;
}
