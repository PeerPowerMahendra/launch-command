// The shared campaign brief: the one record every page reads and writes.
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { AppError, fieldErrors } from './errors.js';

const MAX_TEXT = 3000;

const required = (label) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(MAX_TEXT, `${label} is too long`);

const optional = () => z.string().trim().max(MAX_TEXT, 'This text is too long').default('');

const requiredDate = (label) =>
  z
    .string({ error: `${label} is required` })
    .min(1, `${label} is required`)
    .pipe(z.iso.date(`${label} must be a real date, written as YYYY-MM-DD`));

export const personaSchema = z.strictObject({
  summary: optional(),
  ageRange: optional(),
  location: optional(),
  currentAlternative: optional(),
  wants: optional(),
  objections: optional(),
  customerWords: optional(),
});

export const briefSchema = z.strictObject({
  product: z.strictObject(
    {
      name: required('Product name'),
      category: required('Category'),
      price: optional(),
      offer: optional(),
      problem: required('Core problem'),
      mechanism: required('What makes it different'),
      proof: optional(),
    },
    { error: 'Product details are required' },
  ),
  persona: personaSchema.prefault({}),
  positioning: optional(),
  keywords: optional(),
  tone: required('Brand tone'),
  dates: z.strictObject(
    {
      launch: requiredDate('Product Launch Date'),
      promotionStart: requiredDate('Promotion Starting Date'),
    },
    { error: 'Product Launch Date and Promotion Starting Date are required' },
  ),
});

export function parseBrief(input) {
  const result = briefSchema.safeParse(input);
  if (!result.success) {
    throw new AppError(400, 'Some fields need attention.', fieldErrors(result.error));
  }
  return result.data;
}

export function createBriefStore(file) {
  let queue = Promise.resolve();

  async function read() {
    let text;
    try {
      text = await fs.readFile(file, 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }
    return JSON.parse(text);
  }

  // Sections that are sent replace the saved ones; sections left out are kept.
  // So one page can save the persona without knowing about the dates.
  async function mergeAndWrite(sections) {
    const { updatedAt, ...saved } = (await read()) ?? {};
    const brief = parseBrief({ ...saved, ...sections });
    const record = { ...brief, updatedAt: new Date().toISOString() };
    await fs.mkdir(path.dirname(file), { recursive: true });
    // Write to a second file, then swap, so a crash can't leave half a brief.
    const temporary = `${file}.${randomUUID()}.tmp`;
    await fs.writeFile(temporary, JSON.stringify(record, null, 2));
    await fs.rename(temporary, file);
    return record;
  }

  function save(sections) {
    if (!sections || typeof sections !== 'object' || Array.isArray(sections)) {
      return Promise.reject(new AppError(400, 'Send the brief as JSON.'));
    }
    // One save at a time, so two pages saving together don't lose a change.
    const result = queue.then(() => mergeAndWrite(sections));
    queue = result.catch(() => {});
    return result;
  }

  return { read, save };
}
