// Blind test: the prompt from the product guide against the app's current one, on the same brief.
//   npm run compare            3 rounds, 6 paid requests
//   npm run compare -- 1       1 round, 2 paid requests
// Uses the saved brief, or the sunscreen example if nothing is saved.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createBriefStore } from '../src/brief.js';
import { exampleCampaign } from '../src/campaign.js';
import { checkCampaign, checkClaims } from '../src/checks.js';
import { createClaude } from '../src/claude.js';
import { config } from '../src/config.js';
import { briefFacts } from '../src/prompt.js';
import { prepare } from '../src/generate.js';
import { originalPrompt, originalSchema } from './original-prompt.js';

const rounds = Number(process.argv[2] ?? 3);
if (!Number.isInteger(rounds) || rounds < 1 || rounds > 10) {
  console.error('Give a number of rounds from 1 to 10.');
  process.exit(1);
}

const claude = createClaude({ model: config.model });
const brief =
  (await createBriefStore(config.briefFile).read()) ??
  exampleCampaign(JSON.parse(await fs.readFile(config.exampleFile, 'utf8'))).brief;

// Same model, same effort and same brief, and no automatic repairs, so only the prompt differs.
const { template, system, prompt } = prepare({ templateId: 'campaign-workspace', brief });
const contestants = {
  guide: { ...originalPrompt(brief), schema: originalSchema, effort: template.effort },
  app: { system, prompt, schema: template.schema, effort: template.effort },
};

const count = (issues, level) => issues.filter((issue) => issue.level === level).length;
const pages = [];
const key = [];

try {
  for (let round = 1; round <= rounds; round++) {
    console.log(`Round ${round} of ${rounds}...`);
    const names = Math.random() < 0.5 ? ['guide', 'app'] : ['app', 'guide'];
    const outputs = await Promise.all(names.map((name) => claude.generate(contestants[name])));
    pages.push(`# Round ${round}`);
    outputs.forEach(({ output }, i) => {
      const letter = 'AB'[i];
      const issues = [...checkCampaign(output), ...checkClaims(output, briefFacts(brief))];
      pages.push(`## Version ${letter}\n\n${toMarkdown(output)}`);
      key.push(
        `Round ${round}, version ${letter}: ${names[i]} prompt. Must fix: ${count(issues, 'error')}. Claims or lengths to check: ${count(issues, 'warning')}.`,
      );
    });
    pages.push('**Which would you publish with fewer edits, A or B? Why?**\n\n');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

if (pages.length && key.length) {
  const folder = path.join(path.dirname(config.briefFile), 'compare', new Date().toISOString().replace(/[:.]/g, '-'));
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, '1-read-this-first.md'), pages.join('\n\n'));
  await fs.writeFile(path.join(folder, '2-answers.txt'), `${key.join('\n')}\n`);
  console.log(`Saved in ${folder}\nPick a winner in each round before you open 2-answers.txt.`);
}

// Shows only the parts both prompts write, so the layout doesn't give the answer away.
function toMarkdown({ strategy, metaAds, googleAds, emailOverview, distributionLog }) {
  const ads = Object.entries(metaAds).map(
    ([angle, ad]) => `**Meta, ${angle}**\n\n${ad.primaryText}\n\nHeadline: ${ad.headline}\n\nButton: ${ad.cta}`,
  );
  return [
    `**Core message:** ${strategy.coreMessage}`,
    ...ads,
    `**Google headlines**\n\n${googleAds.headlines.map((line) => `- ${line}`).join('\n')}`,
    `**Google descriptions**\n\n${googleAds.descriptions.map((line) => `- ${line}`).join('\n')}`,
    `**Emails**\n\n${emailOverview.map((e) => `- ${e.subjectIdea}: ${e.summary}`).join('\n')}`,
    `**Social ideas**\n\n${distributionLog.map((p) => `- ${p.channel}, ${p.format}: ${p.idea}`).join('\n')}`,
  ].join('\n\n');
}
