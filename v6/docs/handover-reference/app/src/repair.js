// Google rejects lines over its limits, and AI often miscounts characters.
// Our code finds the long lines and asks Claude once to shorten only those.
import { z } from 'zod';
import { AppError } from './errors.js';
import { GOOGLE, googleLength } from './checks.js';

const schema = z.object({ lines: z.array(z.string()).describe('The shortened lines, in the same order') });

export async function repairGoogleLines(claude, output) {
  const { headlines, descriptions } = output.googleAds;
  const long = [
    ...findLong(headlines, GOOGLE.headline.max),
    ...findLong(descriptions, GOOGLE.description.max),
  ];
  if (!long.length) return;

  let lines;
  try {
    const answer = await claude.generate({
      system: 'You shorten Google search ad lines without changing what they promise.',
      prompt: `Rewrite each line to fit its limit, counting spaces. Aim for a few characters under. Keep the meaning, add no new claims, and use whole words.\n\n${long
        .map(({ list, index, max }, i) => `${i + 1}. (limit ${max}) ${list[index]}`)
        .join('\n')}`,
      schema,
      effort: 'low',
    });
    lines = answer.output.lines;
  } catch (error) {
    // The campaign itself is fine, so keep it. The checks will mark the long lines.
    if (error instanceof AppError) return;
    throw error;
  }
  if (lines.length !== long.length) return;
  long.forEach(({ list, index, max }, i) => {
    const line = lines[i].trim();
    if (line && googleLength(line) <= max) list[index] = line;
  });
}

const findLong = (list, max) =>
  list.flatMap((text, index) => (googleLength(text) > max ? [{ list, index, max }] : []));
