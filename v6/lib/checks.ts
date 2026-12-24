/* Deterministic checks engine — ported pattern from the handover app's
   src/checks.js. Runs on every generation (server) and re-runs on edits
   (client). Catches what the model can't be trusted to count: character
   limits (CJK counts double), duplicates, figures not present in the brief,
   risky legal claims, and [ADD:] placeholders left to fill. */

import type { CampaignWorkspaceOutput, LandingPageOutput, EmailSequenceOutput } from "./generators/schemas";
import type { CampaignInput } from "./generators/types";

export type Issue = {
  level: "error" | "warn" | "todo";
  field: string;
  message: string;
};

/** Length where CJK characters count double (Google's rule). */
export function adLength(s: string): number {
  let n = 0;
  for (const ch of s) n += /[ᄀ-ᇿ⺀-꓏가-힣豈-﫿︰-﹏＀-￯]/.test(ch) ? 2 : 1;
  return n;
}

export const LIMITS = {
  google_headline: 30,
  google_description: 90,
  meta_primary_first_line: 125,
  meta_headline: 40,
  meta_description: 30,
  email_subject: 50,
  email_preview: 90,
} as const;

const RISKY_CLAIMS = [
  "best-selling", "best seller", "#1", "no. 1", "number one", "dermatologist-tested",
  "clinically proven", "guaranteed results", "selling fast", "almost sold out",
  "award-winning", "doctor recommended", "fda approved", "patented",
];

/** Figures (percentages, money, counts ≥ 100) that don't appear in the brief → warning. */
function unsupportedFigures(text: string, briefText: string): string[] {
  const out: string[] = [];
  const figures = text.match(/\d+(?:[.,]\d+)?\s*%|[$₹€£]\s?\d[\d,]*|\b\d{3,}\b/g) || [];
  for (const f of figures) {
    const norm = f.replace(/[\s,]/g, "");
    if (!briefText.replace(/[\s,]/g, "").includes(norm)) out.push(f.trim());
  }
  return Array.from(new Set(out));
}

function addTodos(text: string, field: string, issues: Issue[]) {
  const adds = text.match(/\[ADD:[^\]]*\]/g) || [];
  for (const a of adds) issues.push({ level: "todo", field, message: `To fill in: ${a}` });
}

function checkText(text: unknown, field: string, briefText: string, issues: Issue[]) {
  // Best-effort outputs can carry non-string fields — checks are advisory and
  // must never throw on them.
  if (typeof text !== "string" || !text) return;
  for (const claim of RISKY_CLAIMS) {
    if (text.toLowerCase().includes(claim) && !briefText.toLowerCase().includes(claim)) {
      issues.push({ level: "warn", field, message: `Risky claim "${claim}" — not supported by the brief. Remove it or add proof to the brief.` });
    }
  }
  for (const f of unsupportedFigures(text, briefText)) {
    issues.push({ level: "warn", field, message: `The figure "${f}" is not in the brief — verify it or remove it.` });
  }
  addTodos(text, field, issues);
}

function briefToText(c: CampaignInput, extra: Record<string, string> = {}): string {
  return [c.product_name, c.category, c.price, c.offer, c.core_problem, c.usp, c.target_audience, c.brand_tone, ...Object.values(extra)]
    .filter(Boolean)
    .join(" \n ");
}

export function checkCampaign(w: CampaignWorkspaceOutput, brief: CampaignInput, extra: Record<string, string> = {}): Issue[] {
  const issues: Issue[] = [];
  const bt = briefToText(brief, extra);

  const hs = (Array.isArray(w.google_ads?.headlines) ? w.google_ads.headlines : []).filter((x): x is string => typeof x === "string");
  const ds = (Array.isArray(w.google_ads?.descriptions) ? w.google_ads.descriptions : []).filter((x): x is string => typeof x === "string");
  hs.forEach((h, i) => {
    if (adLength(h) > LIMITS.google_headline)
      issues.push({ level: "error", field: `google_ads.headlines.${i}`, message: `Google headline ${i + 1} is ${adLength(h)} chars — Google rejects over ${LIMITS.google_headline}.` });
  });
  ds.forEach((d, i) => {
    if (adLength(d) > LIMITS.google_description)
      issues.push({ level: "error", field: `google_ads.descriptions.${i}`, message: `Google description ${i + 1} is ${adLength(d)} chars — Google rejects over ${LIMITS.google_description}.` });
  });
  if (hs.length < 3) issues.push({ level: "warn", field: "google_ads.headlines", message: `Only ${hs.length} Google headlines — Google wants at least 3 (15 is ideal).` });
  const dupes = hs.filter((h, i) => hs.findIndex((x) => x.trim().toLowerCase() === h.trim().toLowerCase()) !== i);
  if (dupes.length) issues.push({ level: "warn", field: "google_ads.headlines", message: `Duplicate Google headline${dupes.length > 1 ? "s" : ""}: "${dupes[0]}".` });

  (Array.isArray(w.meta_ad_sets) ? w.meta_ad_sets : []).forEach((set, si) => {
    (Array.isArray(set?.ads) ? set.ads : []).forEach((ad, ai) => {
      const firstLine = String(ad?.primary_text ?? "").split("\n")[0];
      if (firstLine.length > LIMITS.meta_primary_first_line)
        issues.push({ level: "warn", field: `meta.${si}.${ai}.primary_text`, message: `Ad set ${si + 1}, ad ${ai + 1}: opening line is ${firstLine.length} chars — Meta hides text after ~${LIMITS.meta_primary_first_line}.` });
      if (String(ad?.headline ?? "").length > LIMITS.meta_headline)
        issues.push({ level: "warn", field: `meta.${si}.${ai}.headline`, message: `Ad set ${si + 1}, ad ${ai + 1}: headline over ${LIMITS.meta_headline} chars — Meta will cut it off.` });
      if (String(ad?.description ?? "").length > LIMITS.meta_description)
        issues.push({ level: "warn", field: `meta.${si}.${ai}.description`, message: `Ad set ${si + 1}, ad ${ai + 1}: description over ${LIMITS.meta_description} chars — Meta will cut it off.` });
      checkText(`${ad?.primary_text ?? ""} ${ad?.headline ?? ""} ${ad?.description ?? ""}`, `meta.${si}.${ai}`, bt, issues);
    });
  });

  checkText(w.executive_summary || "", "executive_summary", bt, issues);
  hs.concat(ds).forEach((t, i) => checkText(t, `google_ads.${i}`, bt, issues));
  return issues;
}

function safeArr<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

export function checkLanding(l: LandingPageOutput, brief: CampaignInput, extra: Record<string, string> = {}): Issue[] {
  const issues: Issue[] = [];
  const bt = briefToText(brief, extra);
  checkText(l.hero?.h1 || "", "hero.h1", bt, issues);
  checkText(l.hero?.subheadline || "", "hero.subheadline", bt, issues);
  checkText(l.problem || "", "problem", bt, issues);
  checkText(l.solution?.intro || "", "solution.intro", bt, issues);
  safeArr<string>(l.solution?.bullet_benefits).forEach((b, i) => checkText(b, `benefits.${i}`, bt, issues));
  checkText(l.offer || "", "offer", bt, issues);
  safeArr<{ q?: unknown; a?: unknown }>(l.faq).forEach((f, i) => checkText(`${f?.q ?? ""} ${f?.a ?? ""}`, `faq.${i}`, bt, issues));
  checkText(l.social_proof_placeholder || "", "social_proof", bt, issues);
  return issues;
}

export function checkEmails(e: EmailSequenceOutput, brief: CampaignInput, extra: Record<string, string> = {}): Issue[] {
  const issues: Issue[] = [];
  const bt = briefToText(brief, extra);
  (Array.isArray(e.emails) ? e.emails : []).forEach((em, i) => {
    if (!em || typeof em !== "object") return;
    for (const [field, subj] of [["subject_line", em.subject_line], ["subject_line_variant_b", em.subject_line_variant_b]] as const) {
      if (String(subj ?? "").length > LIMITS.email_subject)
        issues.push({ level: "warn", field: `emails.${i}.${field}`, message: `Email ${i + 1} subject is ${String(subj ?? "").length} chars — keep under ${LIMITS.email_subject} so phones don't cut it.` });
    }
    if (String(em?.preview_text ?? "").length > LIMITS.email_preview)
      issues.push({ level: "warn", field: `emails.${i}.preview_text`, message: `Email ${i + 1} preview is over ${LIMITS.email_preview} chars.` });
    checkText(`${em.subject_line ?? ""} ${em.body ?? ""} ${em.cta ?? ""}`, `emails.${i}`, bt, issues);
  });
  return issues;
}
