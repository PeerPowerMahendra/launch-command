// The prompt behind GENERATE on the Campaign Workspace.
// It keeps the wording of the product guide's prompt, because that prompt won 11 of 12 parts
// of a blind test against a longer rewrite. Change as little as possible, and test again with
// `npm run compare` when you do. See "The prompt" in README.md.
export const CAMPAIGN_ROLE = 'a Principal Marketing Operations Director and Systems Architect';

const META_TASK = `Direct-Response Ad Matrix (3 Meta ad variants balancing Hook, Story, and Offer angles). Open each with a short line that works alone, because Meta hides text after about 125 characters. Then give the ad room, in short paragraphs. If the brief has no offer, lead that ad with the product and its price. Add a visual idea for each.`;
const GOOGLE_TASK = `Google Ads (15 short headlines and 4 descriptions). Google rejects headlines over 30 characters and descriptions over 90, counting spaces.`;

export const CAMPAIGN_TASK = `I want you to build a comprehensive, standalone, and visually organized "Omnichannel Campaign Workspace". The core framework must be structured for a brand launch. It contains the following marketing modules:

Executive Campaign Summary (Target audience, core positioning statement, and primary KPIs).
${META_TASK}
${GOOGLE_TASK}
Lifecycle Email Blueprint (Announcement, Benefit Deep-Dive, and Urgency/Scarcity, using only a real deadline from the brief). Follow the email schedule below. This is a plan, not full email copy.
Content Distribution Log (how to repurpose this launch asset for social media).
Buyer Persona (the main buyer from the summary, in more detail). If the brief describes the audience, keep it. Start anything you infer with "Assumption:".
Weak Spots (what will hold this campaign back, said directly to the marketer: claims that need proof, parts that sound like competitors, and details missing from the brief).

Now, populate this campaign workspace for the product launch in the brief.`;

// One part of the campaign, written again. The rest of the campaign stays as it is.
const again = (part) => `The campaign for the product launch in the brief is already planned. Write only this part of it again, to fit the same strategy:

${part}`;
export const META_AGAIN_TASK = again(META_TASK);
export const GOOGLE_AGAIN_TASK = again(GOOGLE_TASK);
