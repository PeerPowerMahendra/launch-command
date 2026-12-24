// Reusable templates made from the sample prompts in the product guide.
// Product details always come from the saved brief. `inputs` are the extra
// answers one template needs. Nothing here names a sample product.
import * as schemas from './schemas.js';
import { checkCampaign, checkEmails, checkLandingPage } from '../checks.js';
import { repairGoogleLines } from '../repair.js';
import { CAMPAIGN_ROLE, CAMPAIGN_TASK, GOOGLE_AGAIN_TASK, META_AGAIN_TASK } from './campaign-prompt.js';
import { emailKinds } from './email-prompts.js';
import { DESIGN_STYLES } from './design-prompt.js';
import { landingStyles } from './landing-prompt.js';

const input = (key, label, options = {}) => ({ key, label, required: false, maxLength: 2000, ...options });

// Names and send times come from our own list, never from the AI's answer.
function joinEmails({ emails, weakSpots }, slots) {
  return {
    emails: slots.map(({ id, name, timing }) => {
      const { subjects = [], previewText = '', body = '', cta = '' } = emails.find((email) => email.id === id) ?? {};
      return { id, name, timing, subjects: subjects.slice(0, 3), previewText, body, cta };
    }),
    weakSpots,
  };
}

// The AI may only say which quote is needed. If it writes a quote anyway, it is thrown away.
function keepQuotesReal(output) {
  const testimonials = output.socialProof.testimonials
    .slice(0, 3)
    .map((text) => (/^\s*\[ADD:[^\]]*\]\s*$/i.test(text) ? text.trim() : '[ADD: a real customer quote, used with permission]'));
  return { ...output, socialProof: { ...output.socialProof, testimonials } };
}

// What the user has already seen, so that "generate new" can steer away from it.
const seenPage = ({ hero, problem, solution, offer, finalCta }) => [hero.headline, ...[problem, solution, offer, finalCta].map(({ heading }) => heading)];
const seenEmails = ({ emails }) => emails.flatMap(({ subjects }) => subjects);
const seenMeta = ({ metaAds }) => Object.values(metaAds).flatMap(({ primaryText, headline }) => [primaryText.trim().split('\n')[0], headline]);
const seenGoogle = ({ googleAds }) => [...googleAds.headlines, ...googleAds.descriptions];

export const templates = [
  {
    id: 'campaign-workspace',
    page: 'campaign',
    name: 'Full campaign workspace',
    role: CAMPAIGN_ROLE,
    inputs: [],
    usesSchedule: true,
    effort: 'high',
    schema: schemas.campaign,
    task: CAMPAIGN_TASK,
    check: checkCampaign,
    repair: repairGoogleLines,
  },
  // Parts of the campaign that can be written again on their own. `part` is their place in it.
  {
    id: 'meta-ads',
    page: 'campaign',
    part: 'metaAds',
    name: 'New Meta ads',
    role: CAMPAIGN_ROLE,
    inputs: [],
    effort: 'high',
    schema: schemas.campaign.pick({ metaAds: true }),
    task: META_AGAIN_TASK,
    seen: seenMeta,
  },
  {
    id: 'google-ads',
    page: 'campaign',
    part: 'googleAds',
    name: 'New Google ads',
    role: CAMPAIGN_ROLE,
    inputs: [],
    effort: 'high',
    schema: schemas.campaign.pick({ googleAds: true }),
    task: GOOGLE_AGAIN_TASK,
    repair: repairGoogleLines,
    seen: seenGoogle,
  },
  {
    id: 'landing-page',
    page: 'landing',
    name: 'Landing page',
    styles: landingStyles,
    inputs: [
      input('goal', 'Goal of the page', { required: true, maxLength: 300 }),
      input('keywords', 'Target keywords for Google'),
      input('benefits', 'Three benefits to focus on'),
      input('faqFacts', 'Facts for the FAQ, such as delivery, returns and support'),
    ],
    effort: 'high',
    hasExample: true,
    schema: schemas.landingPage,
    savedSchema: schemas.landingPage,
    finish: keepQuotesReal,
    check: checkLandingPage,
    seen: seenPage,
  },
  ...emailKinds.map((kind) => ({
    ...kind,
    page: 'email',
    effort: 'high',
    schema: schemas.emails,
    savedSchema: schemas.savedEmails,
    finish: joinEmails,
    check: ({ emails }) => checkEmails(emails, kind.tags),
    seen: seenEmails,
  })),
  {
    id: 'social-pillars',
    page: 'social',
    name: 'Social: 3 content pillars',
    role: 'a social media strategist',
    inputs: [input('avoid', 'Style or messages to avoid')],
    schema: schemas.socialPillars,
    task: `Define 3 content pillars for organic social media.
Together they should balance education, community and product. Give each a one-sentence definition.`,
  },
  {
    id: 'social-calendar',
    page: 'social',
    name: 'Social: 30-day calendar',
    role: 'a social media strategist',
    inputs: [
      input('pillars', 'Your 3 content pillars', { required: true }),
      input('channels', 'Channels you post on'),
    ],
    schema: schemas.socialCalendar,
    task: `Plan 30 days of organic posts, one a day, spread evenly across the content pillars.
Day 1 is the Promotion Starting Date. Do not say the product is on sale before the Product Launch Date.
Keep each concept and visual to one sentence.`,
  },
  {
    id: 'social-post',
    page: 'social',
    name: 'Social: caption and visual for one post',
    role: 'a social media copywriter',
    inputs: [
      input('concept', 'Post idea from the calendar', { required: true }),
      input('format', 'Format, such as Instagram Reel'),
    ],
    schema: schemas.socialPost,
    task: `Write everything needed to produce this one post.
- On-screen text for the first 3 seconds.
- A caption that is easy to scan, with a clear call to action.
- A detailed prompt for an image or video tool.`,
  },
];

export const findTemplate = (id) => templates.find((template) => template.id === id);

// A template with styles is written as one of them. Without a style, the first is used.
export const inStyle = (template, styleId) => ({
  ...template,
  ...(({ role, task }) => ({ role, task }))(template.styles?.find(({ id }) => id === styleId) ?? template.styles?.[0] ?? template),
});

const named = ({ id, name, about }) => ({ id, name, about });

// What the browser may see: enough to draw a form, without the prompt or schema.
// Launch email dates depend on the brief, so that list is empty until a brief is saved.
export const listTemplates = (brief) =>
  templates.map(({ id, page, name, about, inputs, emails, hasExample = false, styles = [] }) => ({
    id,
    page,
    name,
    about,
    inputs,
    hasExample,
    styles: styles.map(named),
    looks: page === 'landing' ? DESIGN_STYLES.map(named) : [],
    emails: emails && (brief || id !== 'email-launch') ? emails(brief?.dates).map(({ name, timing }) => ({ name, timing })) : [],
  }));
