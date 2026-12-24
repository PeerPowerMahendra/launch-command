// The shape Claude must answer in, one per template.
import { z } from 'zod';

const text = (description) => z.string().describe(description);

const metaAd = z.object({
  primaryText: z.string(),
  headline: text('Up to 40 characters'),
  description: text('Up to 30 characters'),
  cta: text('A standard Meta button label, such as Shop Now or Learn More'),
  visual: text('One sentence describing the image or video'),
});

// Claude fills this in from top to bottom. The ads come first, in the same order as in the
// blind test, and the parts that were added later come last.
export const campaign = z.object({
  strategy: z.object({
    targetAudience: z.string(),
    coreMessage: text('The core positioning statement'),
    kpis: z.array(z.string()).describe('What to measure. No invented targets'),
  }),
  metaAds: z.object({ hook: metaAd, story: metaAd, offer: metaAd }),
  googleAds: z.object({
    headlines: z.array(z.string()).describe('15 headlines, each 30 characters or fewer'),
    descriptions: z.array(z.string()).describe('4 descriptions, each 90 characters or fewer'),
  }),
  emailOverview: z
    .array(
      z.object({
        id: text('The id of the scheduled email'),
        subjectIdea: z.string(),
        summary: z.string(),
      }),
    )
    .describe('One entry for each email in the schedule'),
  distributionLog: z.array(z.object({ channel: z.string(), format: z.string(), idea: z.string() })),
  persona: z.object({
    summary: text('Who the main buyer is'),
    ageRange: z.string(),
    location: z.string(),
    currentAlternative: text('What they use today instead'),
    wants: text('What they actually want'),
    objections: text('What stops them buying'),
  }),
  weakSpots: z.array(z.string()).describe('Up to 5 notes'),
});

// The campaign after our code has added the email dates. This is what gets saved and edited.
export const savedCampaign = campaign.extend({
  emailOverview: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      date: z.string(),
      purpose: z.string(),
      subjectIdea: z.string(),
      summary: z.string(),
    }),
  ),
});

const section = z.object({ heading: z.string(), body: text('Short paragraphs, separated by a blank line') });

export const landingPage = z.object({
  hero: z.object({
    headline: z.string(),
    subheadline: z.string(),
    ctaButton: z.string(),
    microcopy: text('A short reassuring sentence below the button'),
  }),
  problem: section,
  solution: section.extend({ bullets: z.array(z.string()).describe('3 to 6 short bullets') }),
  benefits: z.array(section).describe('Exactly 3'),
  socialProof: z.object({
    heading: z.string(),
    testimonials: z.array(z.string()).describe('3 placeholders, each starting with [ADD:'),
  }),
  offer: section.extend({ terms: text('The exact terms in small print. Empty if there is no offer') }),
  faq: z.array(z.object({ question: z.string(), answer: z.string() })).describe('5 to 7 questions'),
  finalCta: section.extend({ ctaButton: z.string() }),
  seo: z.object({
    title: text('Under 60 characters'),
    description: text('Under 160 characters'),
  }),
  weakSpots: z.array(z.string()).describe('Up to 5 notes'),
});

const emailCopy = {
  id: text('The id of the email in the list'),
  subjects: z.array(z.string()).describe('Exactly 3: a helpful question, the main benefit, something curious'),
  previewText: text('The line shown after the subject in the inbox'),
  body: text('The complete email in plain text, from greeting to sign-off, without the button'),
  cta: text('Button text'),
};

export const emails = z.object({
  emails: z.array(z.object(emailCopy)).describe('One entry for each email in the list'),
  weakSpots: z.array(z.string()).describe('Up to 5 notes'),
});

// The same emails after our code has added the names and send times.
export const savedEmails = emails.extend({
  emails: z.array(z.object({ ...emailCopy, name: z.string(), timing: z.string() })),
});

export const socialPillars = z.object({
  pillars: z.array(z.object({ name: z.string(), definition: text('One sentence') })).describe('Exactly 3'),
});

export const socialCalendar = z.object({
  days: z
    .array(
      z.object({
        day: z.number().int(),
        pillar: z.string(),
        concept: text('The main idea or hook'),
        format: text('Such as Instagram Reel, TikTok, LinkedIn post or carousel'),
        visual: text('What the image or video shows'),
      }),
    )
    .describe('One entry for each day from 1 to 30'),
});

export const socialPost = z.object({
  onScreenText: text('Text overlay for the first 3 seconds'),
  caption: text('Caption with a clear call to action'),
  imagePrompt: text('A prompt for an image or video tool'),
});
