// The finished campaign: the copy, the marketer's edits and the task board.
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { AppError } from './errors.js';
import { checkCampaign, checkClaims } from './checks.js';
import { joinSchedule } from './generate.js';
import { briefFacts } from './prompt.js';
import { buildEmailSchedule } from './schedule.js';
import { findTemplate } from './templates/index.js';
import { savedCampaign } from './templates/schemas.js';

const campaignSchema = z.object({
  id: z.string(),
  productName: z.string(),
  model: z.string(),
  generatedAt: z.string(),
  output: savedCampaign,
  // The ads before the last "generate new", so they can be swapped back.
  previousAds: savedCampaign.pick({ metaAds: true, googleAds: true }).partial().default({}),
  tasks: z.array(
    z.object({
      id: z.string(),
      title: z.string().trim().min(1).max(300),
      due: z.string(),
      status: z.enum(['todo', 'doing', 'done']),
    }),
  ),
});

export function parseCampaign(input) {
  const result = campaignSchema.safeParse(input);
  if (!result.success) throw new AppError(400, 'The campaign could not be saved. Reload the page and try again.');
  return result.data;
}

export const startCampaign = ({ output, model }, brief) => ({
  id: randomUUID(),
  productName: brief.product.name,
  model,
  generatedAt: new Date().toISOString(),
  output,
  previousAds: {},
  tasks: launchTasks(output, brief.dates),
});

export const checkSavedCampaign = (output, brief) => [
  ...checkCampaign(output),
  ...checkClaims(output, brief ? briefFacts(brief) : ''),
];

// The parts of a campaign that can be written again on their own.
export function findPart(id) {
  const template = findTemplate(id);
  if (!template?.part) throw new AppError(404, 'That part of the campaign does not exist.');
  return template;
}

// Plain code makes the board from the dates, so a task can't be invented or misdated.
function launchTasks(output, { launch, promotionStart }) {
  const firstDay = launch < promotionStart ? launch : promotionStart;
  const task = (title, due) => ({ id: randomUUID(), title, due, status: 'todo' });
  return [
    task('Check every claim and fill in the placeholders', firstDay),
    task('Make the visuals for the 3 Meta ads', promotionStart),
    task('Set up the Google search ad', promotionStart),
    ...output.emailOverview.map(({ name, date }) => task(`Write and schedule email: ${name}`, date)),
  ];
}

export function exampleCampaign({ brief, output: written }) {
  const issues = [];
  const output = { ...written, emailOverview: joinSchedule(buildEmailSchedule(brief.dates), written.emailOverview, issues) };
  const campaign = startCampaign({ output, model: 'example' }, brief);
  return { brief, campaign, issues: [...issues, ...checkSavedCampaign(output, brief)] };
}
