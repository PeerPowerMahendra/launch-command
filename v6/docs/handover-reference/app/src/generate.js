// One path for every page: brief + template -> Claude -> checked answer.
import { AppError } from './errors.js';
import { checkClaims } from './checks.js';
import { buildPrompt, parseInputs } from './prompt.js';
import { findTemplate, inStyle } from './templates/index.js';

export function prepare({ templateId, style, inputs, brief, plan, again }) {
  const found = findTemplate(templateId);
  if (!found) throw new AppError(404, 'That template does not exist.');
  if (!brief) throw new AppError(409, 'Save a campaign brief first.');
  const template = inStyle(found, style);
  const answers = parseInputs(template, inputs);
  return { template, inputs: answers, ...buildPrompt(template, brief, answers, plan, again) };
}

export async function generate({ claude, ...request }) {
  const { template, inputs, system, prompt, sourceText, schedule, slots } = prepare(request);
  const { output: written, model } = await claude.generate({
    system,
    prompt,
    schema: template.schema,
    effort: template.effort,
  });
  await template.repair?.(claude, written);
  const output = template.finish?.(written, slots) ?? written;

  const issues = [...(template.check?.(output) ?? []), ...checkClaims(output, sourceText)];
  if (template.usesSchedule) {
    output.emailOverview = joinSchedule(schedule, output.emailOverview, issues);
  }
  return { templateId: template.id, inputs, model, output, issues };
}

// Runs several paid requests side by side. One failure must not throw away the others, so it is
// reported next to them. Only when nothing worked is it an error.
export async function runAll(jobs) {
  const results = await Promise.allSettled(jobs.map(({ run }) => run()));
  const failed = [];
  const done = [];
  results.forEach((result, i) => {
    const { id, name } = jobs[i];
    if (result.status === 'fulfilled') done.push({ id, value: result.value });
    else {
      if (!(result.reason instanceof AppError)) console.error(result.reason);
      failed.push({ id, name, message: result.reason instanceof AppError ? result.reason.message : 'Something went wrong on the server.' });
    }
  });
  if (!done.length) throw results[0].reason;
  return { done, failed };
}

// The dates come from our own schedule, never from the AI's answer.
export function joinSchedule(schedule, written, issues) {
  return schedule.map((slot) => {
    const copy = written.find((email) => email.id === slot.id);
    if (!copy) {
      issues.push({
        level: 'error',
        field: `emailOverview.${slot.id}`,
        message: `The plan for "${slot.name}" is missing. Generate again.`,
      });
    }
    return { ...slot, subjectIdea: copy?.subjectIdea ?? '', summary: copy?.summary ?? '' };
  });
}
