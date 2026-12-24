// The finished work of the Email Generator and Landing Page Generator, with the marketer's edits.
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { AppError } from './errors.js';
import { checkClaims } from './checks.js';
import { LAYOUTS, checkDesign, savedDesigns } from './design.js';
import { briefSnapshot, sourceFacts } from './prompt.js';
import { DESIGN_STYLES } from './templates/design-prompt.js';
import { findTemplate } from './templates/index.js';
import { createVersionStore } from './versions.js';
import { addDesigns } from '../public/versions.js';

// Only templates marked as saved can be opened here, so an address can't name any other file.
export function findSaved(id) {
  const template = findTemplate(id);
  if (!template?.savedSchema) throw new AppError(404, 'That page does not exist.');
  return template;
}

export function createDocumentStores(folder) {
  const stores = new Map();
  return (id) => {
    if (!stores.has(id)) stores.set(id, createVersionStore(path.join(folder, `${id}.json`)));
    return stores.get(id);
  };
}

// `versions` holds one finished answer for each style. Until the user picks one, `style` is empty
// and the first stands in.
export const startDocument = (versions, brief) => {
  const { templateId, inputs, output, model } = versions[0].value;
  // Each version of a landing page is first shown in a look of its own, and one stays plain.
  const layoutFor = (id) => (templateId === 'landing-page' && DESIGN_STYLES.find(({ copy }) => copy === id)?.id) || 'simple';
  return {
    id: randomUUID(),
    templateId,
    productName: brief.product.name,
    model,
    generatedAt: new Date().toISOString(),
    basedOn: briefSnapshot(brief),
    inputs,
    link: '',
    style: '',
    options: versions.map(({ id, value }) => ({ style: id, output: value.output, layout: layoutFor(id) })),
    output,
    layout: layoutFor(versions[0].id),
    designs: null,
    previousDesigns: null,
  };
};

// Work saved by versions before 0.5.0 had one style and one design, and 0.5.0 kept designs with
// each version of the copy.
function upgrade({ design, previousDesign, ...document }) {
  if (document.designs) return document;
  const { designs, previousDesigns } = document.options?.find?.((option) => option?.designs) ?? {};
  if (designs) return { ...document, designs, previousDesigns };
  if (!design) return document;
  return {
    ...document,
    designs: { sell: design },
    previousDesigns: previousDesign ? { sell: previousDesign } : null,
    layout: document.layout === 'designed' ? 'sell' : 'simple',
  };
}

export function parseDocument(template, input) {
  const work = {
    output: template.savedSchema,
    layout: z.enum(LAYOUTS).default('simple'),
  };
  const style = z.enum(template.styles.map(({ id }) => id));
  const schema = z.object({
    id: z.string(),
    templateId: z.literal(template.id),
    productName: z.string(),
    model: z.string(),
    generatedAt: z.string(),
    basedOn: z.string(),
    inputs: z.record(z.string(), z.string()),
    link: z.string().max(2000),
    style: style.or(z.literal('')).default(''),
    options: z.array(z.object({ style, ...work })).max(template.styles.length).default([]),
    ...work,
    designs: savedDesigns,
    previousDesigns: savedDesigns,
  });
  const result = schema.safeParse(upgrade(input ?? {}));
  if (!result.success) throw new AppError(400, 'Your changes could not be saved. Reload the page and try again.');
  return result.data;
}

function checkWork(document, { output, layout }, brief) {
  const template = findTemplate(document.templateId);
  const source = sourceFacts(template, brief, document.inputs);
  const design = document.designs?.[layout];
  return [
    ...template.check(output),
    ...(design ? checkDesign(design, { productName: document.productName, output }, source) : []),
    ...checkClaims(output, source),
  ];
}

// The checks for the version in use, and for each one the user can switch to.
export const checkDocument = (document, brief) => ({
  issues: checkWork(document, document, brief),
  optionIssues: Object.fromEntries(document.options.map((option) => [option.style, checkWork(document, option, brief)])),
});

export const readDocument = async (versions, template) => {
  const record = await versions.read();
  return record?.current ? { document: parseDocument(template, record.current), hasPrevious: Boolean(record.previous) } : null;
};

export const isStale = (document, brief) => Boolean(brief) && document.basedOn !== briefSnapshot(brief);

export function exampleDocument(template, { inputs, versions, designs }, brief) {
  const slots = template.emails?.(brief.dates) ?? [];
  const document = startDocument(
    template.styles
      .filter(({ id }) => versions[id])
      .map(({ id }) => ({ id, value: { templateId: template.id, inputs, output: template.finish(versions[id].output, slots), model: 'example' } })),
    brief,
  );
  if (designs) addDesigns(document, designs);
  return { document, ...checkDocument(document, brief), hasPrevious: false, stale: false };
}
