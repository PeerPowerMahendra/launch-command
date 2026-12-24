// The campaign prompt from the product guide (the AeroGrip example), with the sample
// product swapped for the saved brief. Kept only so the new prompt can be tested against it.
// Google Ads is added because the guide asks for it but its prompt leaves it out.
import { z } from 'zod';
import { briefFacts } from '../src/prompt.js';
import { buildEmailSchedule } from '../src/schedule.js';

const ad = z.object({
  primaryText: z.string(),
  headline: z.string(),
  description: z.string(),
  cta: z.string(),
});

export const originalSchema = z.object({
  strategy: z.object({ targetAudience: z.string(), coreMessage: z.string(), kpis: z.array(z.string()) }),
  metaAds: z.object({ hook: ad, story: ad, offer: ad }),
  googleAds: z.object({ headlines: z.array(z.string()), descriptions: z.array(z.string()) }),
  emailOverview: z.array(z.object({ id: z.string(), subjectIdea: z.string(), summary: z.string() })),
  distributionLog: z.array(z.object({ channel: z.string(), format: z.string(), idea: z.string() })),
});

export const originalPrompt = (brief) => ({
  system: 'Act as a Principal Marketing Operations Director and Systems Architect.',
  prompt: `I want you to build a comprehensive, standalone, and visually organized "Omnichannel Campaign Workspace". The core framework must be structured for a brand launch. It contains the following marketing modules:

Executive Campaign Summary (Target audience, core positioning statement, and primary KPIs).
Direct-Response Ad Matrix (3 Meta ad variants balancing Hook, Story, and Offer angles).
Google Ads (short headlines and descriptions).
Lifecycle Email Blueprint (Announcement, Benefit Deep-Dive, and Urgency/Scarcity). Use these ids: ${buildEmailSchedule(brief.dates)
    .map(({ id, name }) => `${id} (${name})`)
    .join(', ')}.
Content Distribution Log (how to repurpose this launch asset for social media).

Now, populate this campaign workspace for the following product launch:

${briefFacts(brief)}`,
});
