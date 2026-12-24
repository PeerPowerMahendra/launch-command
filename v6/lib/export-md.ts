import type { CampaignState } from "./workspace-store";

/** Full-campaign Markdown export (ported from V4's export, trimmed to V6 scope). */
export function campaignToMarkdown(s: CampaignState): string {
  const b = s.brief;
  const w = s.workspace;
  const lines: string[] = [];
  const push = (l = "") => lines.push(l);

  push(`# ${b.product_name || "Campaign"} — Launch Command campaign`);
  push();
  push(`| Field | Value |`);
  push(`| --- | --- |`);
  for (const [k, label] of [
    ["product_name", "Product"],
    ["category", "Category"],
    ["price", "Price"],
    ["offer", "Offer"],
    ["core_problem", "Core problem"],
    ["usp", "USP / mechanism"],
    ["target_audience", "Audience"],
    ["brand_tone", "Tone"],
  ] as const) {
    if (b[k]) push(`| ${label} | ${String(b[k]).replace(/\n/g, " ").replace(/\|/g, "\\|")} |`);
  }
  push();

  if (w?.executive_summary) {
    push(`## Executive summary`);
    push(w.executive_summary);
    push();
  }
  if (w?.persona?.name) {
    push(`## Persona`);
    const p = w.persona;
    push(`- **Name:** ${p.name}`);
    if (p.age_range) push(`- **Age:** ${p.age_range}`);
    if (p.location) push(`- **Location:** ${p.location}`);
    if (p.current_alternatives) push(`- **Current alternatives:** ${p.current_alternatives}`);
    if (p.desires) push(`- **Desires:** ${p.desires}`);
    if (p.pain_points) push(`- **Pain points:** ${p.pain_points}`);
    push();
  }
  if (w?.meta_ad_sets?.length) {
    push(`## Meta ads`);
    w.meta_ad_sets.forEach((set, i) => {
      push(`### Ad Set ${i + 1} — ${set.name || "Audience"}`);
      if (set.audience) push(`*Audience:* ${set.audience}`);
      if (set.targeting) push(`*Targeting:* ${set.targeting}`);
      push();
      (set.ads || []).forEach((ad, j) => {
        push(`**Ad ${j + 1} (${ad.angle || "variant"})**`);
        push(`- Primary text: ${ad.primary_text}`);
        push(`- Headline: ${ad.headline}`);
        push(`- Description: ${ad.description}`);
        push(`- CTA: ${ad.cta}`);
        push();
      });
    });
  }
  if (w?.google_ads?.headlines?.length) {
    push(`## Google search ad`);
    push(`**Headlines (max 30 chars):**`);
    w.google_ads.headlines.forEach((h) => push(`- ${h}`));
    push();
    push(`**Descriptions (max 90 chars):**`);
    (w.google_ads.descriptions || []).forEach((d) => push(`- ${d}`));
    push();
  }
  if (w?.email_overview?.length) {
    push(`## Email send plan`);
    w.email_overview.forEach((e) => push(`- **${e.send_timing}** — ${e.goal}`));
    push();
  }
  if (s.emails?.emails?.length) {
    push(`## Email copy`);
    s.emails.emails.forEach((e, i) => {
      push(`### Email ${i + 1} — ${e.send_timing}`);
      push(`- Subject: ${e.subject_line}`);
      if (e.subject_line_variant_b) push(`- Subject B: ${e.subject_line_variant_b}`);
      if (e.preview_text) push(`- Preview: ${e.preview_text}`);
      push();
      if (e.body) push(e.body);
      if (e.cta) push(`\n**CTA:** ${e.cta}`);
      push();
    });
  }
  if (s.landing?.hero?.h1) {
    push(`## Landing page (copy)`);
    push(`- H1: ${s.landing.hero.h1}`);
    if (s.landing.hero.subheadline) push(`- Subheadline: ${s.landing.hero.subheadline}`);
    if (s.landing.hero.cta_text) push(`- CTA: ${s.landing.hero.cta_text}`);
    push(`- (Full HTML available via Download in the Landing page module.)`);
    push();
  }
  push(`---`);
  push(`Exported from Launch Command${Object.values(s.demo).some(Boolean) ? " · CONTAINS SAMPLE COPY — regenerate before using" : ""}.`);
  return lines.join("\n");
}
