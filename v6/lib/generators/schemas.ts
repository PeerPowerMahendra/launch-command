import { z } from "zod";

/* Validation philosophy: enforce SHAPE, tolerate everything else.
   The prompts request exact fields, counts, and character limits; hard-failing
   a whole (slow, local-CLI) generation because one field is missing or an array
   came back empty is bad UX. So every field is optional with a sensible default —
   a slightly-incomplete generation still renders instead of erroring out. */

const str = z.string().default("");
const strArr = z.array(z.string()).default([]);

/* ---------------- Campaign Workspace ---------------- */

export const campaignWorkspaceSchema = z.object({
  executive_summary: str,
  persona: z
    .object({
      name: str,
      age_range: str,
      location: str,
      current_alternatives: str,
      desires: str,
      pain_points: str,
    })
    .prefault({}),
  // V6: Meta ads are grouped into audience-targeted ad sets (ported from V4).
  // Each set carries its own audience + targeting line; each ad is one angle.
  meta_ad_sets: z
    .array(
      z.object({
        name: str, // short audience label, e.g. "Stressed professionals 28–45"
        audience: str, // who precisely, one sentence
        targeting: str, // human-readable line: geo · interests · placements
        ads: z
          .array(
            z.object({
              angle: str, // Hook / Story / Offer
              primary_text: str,
              headline: str,
              description: str,
              cta: str,
              visual_idea: str, // one sentence: the image/video that stops the scroll
            })
          )
          .default([]),
      })
    )
    .default([]),
  google_ads: z
    .object({
      headlines: strArr, // prompt: 10 headlines, <=30 chars each
      descriptions: strArr, // prompt: 4 descriptions, <=90 chars each
    })
    .prefault({}),
  email_overview: z.array(z.object({ send_timing: str, goal: str })).default([]),
  // Said directly to the marketer: claims needing proof, missing brief details.
  weak_spots: strArr,
});
export type CampaignWorkspaceOutput = z.infer<typeof campaignWorkspaceSchema>;

/* ---------------- Landing Page ---------------- */

export const landingPageSchema = z.object({
  hero: z
    .object({
      h1: str,
      subheadline: str,
      cta_text: str,
      microcopy: str,
    })
    .prefault({}),
  problem: str,
  solution: z
    .object({
      intro: str,
      bullet_benefits: strArr,
    })
    .prefault({}),
  social_proof_placeholder: str,
  offer: str,
  faq: z.array(z.object({ q: str, a: str })).default([]),
  final_cta: z.object({ headline: str, cta_text: str }).prefault({}),
});
export type LandingPageOutput = z.infer<typeof landingPageSchema>;

/* ---------------- Email Sequence ---------------- */

export const emailSequenceSchema = z.object({
  emails: z
    .array(
      z.object({
        send_timing: str,
        subject_line: str,
        subject_line_variant_b: str,
        preview_text: str,
        body: str,
        cta: str,
      })
    )
    .default([]),
});
export type EmailSequenceOutput = z.infer<typeof emailSequenceSchema>;
