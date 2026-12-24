// The Landing Page Generator page: a short form, a live preview, and every section as editable text.
import { SEARCH } from '/checks.js';
import { PHOTO_SPOTS, buildLandingHtml, countGaps, safeLink } from '/landing-html.js';
import { SAMPLE_PICTURES, photoInput, shrink } from '/photos.js';
import { addDesigns } from '/versions.js';
import {
  $, NO_KEY, STALE, block, card, createEditor, drawBrief, el, failures, grid, markMade, readable, setNotice, setStatus, showFieldErrors, switcher, tryAgain, weakSpots, whileBusy, withTimer,
} from '/ui.js';

const PAGE = 'landing-page';
const form = $('landing-form');
const area = $('page');
const api = window.LaunchCommand;
let apiKeySet = false;
let previewTimer;
let styles = []; // How the copy can be written.
let looks = []; // How the page can look.
let savedPhotos = {}; // The user's own photos, by spot.
let photos = {}; // The ones on the page now. An example starts with pictures of its sample product.
let designing = false;

const asWork = ({ document: work, ...rest }) => ({ work, ...rest });
const editor = createEditor({
  area,
  save: (work) => api.saveDocument(PAGE, work),
  restore: async () => {
    const restored = asWork(await api.restoreDocument(PAGE));
    fillInputs(restored.work.inputs);
    return restored;
  },
  draw,
  styles: () => styles,
  intro: () => [
    el('p', {}, 'Three finished pages: two with pictures and one plain. Click a page to see it large. Use the one you like best, then edit it. You can mix any words with any look afterwards.'),
    el('p', { class: 'status', id: 'design-status', role: 'status' }),
  ],
  again: () => ({
    title: 'Don’t like any of the three?',
    button: 'Generate 3 new pages · 5 paid requests',
    hint: 'New words and new designs, from the form on this page. The set you have now is kept as the previous one, so Bring back previous returns it. For new designs only, use the box under Preview.',
    run: (note, statusId) => write({ again: true, note }, statusId),
  }),
  sample,
  onChange: () => {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(drawPreview, 400);
  },
});
const { field } = editor;

// ---------- The form ----------

const inputFields = () => [...form.querySelectorAll('[name]')];
const fillInputs = (values) => inputFields().forEach((input) => (input.value = values[input.name] ?? ''));

function showNotice(stale) {
  setNotice([apiKeySet ? '' : NO_KEY, stale ? STALE : ''].filter(Boolean).join(' '));
}

// Writes three versions of the words, shows them, then has two of them designed. `again` asks for
// something different from the ones on screen.
const write = (again, statusId) =>
  whileBusy(form, async () => {
    showFieldErrors(form);
    await editor.flush();
    const inputs = Object.fromEntries(inputFields().map(({ name, value }) => [name, value]));
    let response;
    try {
      response = asWork(await withTimer('Step 1 of 2: Claude is writing three versions of your page. This can take a few minutes.', () => api.generateDocument(PAGE, inputs, again), statusId));
    } catch (error) {
      showFieldErrors(form, error.fields);
      throw error;
    }
    photos = savedPhotos;
    designing = true;
    editor.show(response);
    showNotice(false);
    setStatus(`The words are ready. Claude is now designing the pages.${failures(response.failed)}`);
    $('stage').scrollIntoView({ behavior: 'smooth' });
    $('stage').scrollTop = 0;
    await design(again?.note, 'Step 2 of 2: Claude is drawing two of the pages. This can take a few minutes. You can already read the words.');
    setStatus(`Done. Compare the pages and use the one you like.${failures(response.failed)}`);
  }, statusId);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  write();
});

// As data, like the user's own photos, so a downloaded example carries them too.
const samplePhoto = async (name) => shrink(await (await fetch(SAMPLE_PICTURES[name])).blob());

$('example').addEventListener('click', () =>
  whileBusy(form, async () => {
    await editor.flush();
    const example = asWork(await api.getDocumentExample(PAGE));
    showFieldErrors(form);
    fillInputs(example.work.inputs);
    photos = { product: await samplePhoto('offer'), detail: await samplePhoto('hook') };
    editor.show(example, true);
    setNotice(
      'This is an example for a sample sunscreen, not for your brief. Claude wrote and designed it ahead of time while testing this page’s prompts, so it costs nothing. Nothing here is saved. Reload the page to go back to your own work.',
    );
    setStatus('Example loaded.');
  }),
);

// ---------- The preview and download ----------

function drawPreview() {
  const frame = $('preview');
  if (!frame) return;
  frame.srcdoc = buildLandingHtml(editor.work, photos);
  document.querySelectorAll('.look iframe').forEach((small) => {
    small.srcdoc = buildLandingHtml({ ...editor.work, layout: small.dataset.look }, photos);
  });
}

function download() {
  const url = URL.createObjectURL(new Blob([buildLandingHtml(editor.work, photos)], { type: 'text/html' }));
  el('a', { href: url, download: 'landing-page.html' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  const gaps = countGaps(editor.work);
  const missing = [
    gaps ? `${gaps} ${gaps === 1 ? 'gap is' : 'gaps are'} still highlighted on the page` : '',
    safeLink(editor.work.link) ? '' : 'the buttons have no link yet',
  ].filter(Boolean);
  $('download-status').textContent = `Downloaded. ${missing.length ? `Before you publish: ${missing.join(', and ')}.` : 'Read it once more before you publish.'}`;
}

function linkField() {
  const input = el('input', { id: 'link', type: 'url', value: editor.work.link, maxLength: 2000, placeholder: 'e.g. https://yourshop.com/checkout' });
  const hint = el('span', { class: 'hint', role: 'status' });
  const check = () => {
    const bad = input.value.trim() && !safeLink(input.value);
    hint.textContent = bad ? 'This does not look like a web address, so the buttons will not use it.' : 'Used in the preview and the download.';
    hint.classList.toggle('error', Boolean(bad));
  };
  input.addEventListener('input', () => {
    editor.work.link = input.value;
    check();
    editor.changed();
  });
  check();
  return el('label', { class: 'blk' }, el('span', {}, 'Where the buttons go'), input, hint);
}

// Has two looks drawn. The user can keep editing, or pick a version, while it runs.
async function design(note, message = 'Claude is drawing two new looks. This can take a few minutes. You can keep editing.') {
  const { id } = editor.work;
  designing = true;
  try {
    const { document: saved, failed } = await withTimer(message, () => api.designLandingPage(note), 'design-status');
    if (editor.work.id !== id) return;
    addDesigns(editor.work, saved.designs);
    editor.changed();
    designing = false;
    showDesigns();
    setStatus(`Done. The designs are ready.${failures(failed)}`, false, 'design-status');
  } finally {
    if (designing) {
      designing = false;
      if (editor.work.id === id) showDesigns();
    }
  }
}

function showDesigns() {
  if (editor.comparing) {
    editor.redraw();
    return;
  }
  drawDesignTools();
  drawPreview();
}

const PLAIN = { id: 'simple', name: 'Plain', about: 'Just the words, clean and simple. Always free.' };
const DRAWN_AT = 1280; // The small pictures show the page as it looks on a computer this wide.

const fit = new ResizeObserver((entries) => {
  for (const { target, contentRect } of entries) target.firstChild.style.transform = `scale(${contentRect.width / DRAWN_AT})`;
});

function pageWindow(name, className = '') {
  const frame = el('iframe', { sandbox: '', tabIndex: -1, title: `${name}, small preview` });
  const holder = el('span', { class: `look-window ${className}` }, frame);
  fit.observe(holder);
  return { frame, holder };
}

function lookButton({ id, name, about }) {
  const { frame, holder } = pageWindow(name);
  frame.dataset.look = id;
  return el('button', {
    type: 'button',
    class: 'look',
    'aria-label': name,
    'aria-pressed': String(editor.work.layout === id),
    onclick: ({ currentTarget }) => {
      editor.work.layout = id;
      document.querySelectorAll('.look').forEach((look) => look.setAttribute('aria-pressed', String(look === currentTarget)));
      editor.changed();
    },
  }, holder, el('b', {}, name), el('span', {}, about));
}

function drawDesignTools() {
  const { work } = editor;
  const swap = () => {
    [work.designs, work.previousDesigns] = [work.previousDesigns, work.designs];
    editor.changed();
    drawDesignTools();
    drawPreview();
  };
  fit.disconnect();
  $('looks').replaceChildren(...[...looks.filter(({ id }) => work.designs?.[id]), PLAIN].map(lookButton));
  $('design-tools').replaceChildren(
    tryAgain({
      id: 'design',
      title: work.designs ? 'Want other designs?' : 'No designs yet',
      button: designing ? 'Drawing…' : work.designs ? 'Generate 2 new designs · 2 paid requests' : 'Design this page · 2 paid requests',
      suggestion: 'e.g. softer colours, more people, show it outdoors',
      hint: 'Your words stay the same, and later edits show up in every look by themselves. The designs you have now are kept.',
      isExample: editor.isExample,
      extra: work.previousDesigns ? [el('button', { type: 'button', onclick: swap }, 'Swap with previous designs')] : [],
      run: async (note) => {
        if (designing) return;
        await editor.flush();
        await design(note);
      },
    }),
  );
}

// ---------- The user's own photos ----------

function drawPhotos() {
  const change = async (spot, getImage) => {
    try {
      const image = await getImage();
      if (editor.isExample) photos = { ...photos, [spot]: image };
      else photos = savedPhotos = await api.savePhoto(spot, image);
      drawPhotos();
      drawPreview();
      setStatus(editor.isExample ? 'Shown in this example only, not saved.' : 'Saved.', false, 'photo-status');
    } catch (error) {
      setStatus(error.message, true, 'photo-status');
    }
  };
  $('photos').replaceChildren(
    ...PHOTO_SPOTS.map(({ id, name, about }) => {
      const input = photoInput(`${name} photo`, (file) => change(id, () => shrink(file)));
      return el('div', { class: 'photo' },
        el('label', {},
          ...(photos[id] ? [el('img', { src: photos[id], alt: '' })] : [el('span', { class: 'photo-empty', 'aria-hidden': 'true' }, '+')]),
          el('span', {}, el('b', {}, name), about, el('u', {}, photos[id] ? 'Change photo' : 'Add photo')),
          input),
        ...(photos[id] ? [el('button', { type: 'button', class: 'quiet', 'aria-label': `Remove ${name} photo`, onclick: () => change(id, async () => '') }, 'Remove')] : []));
    }),
  );
}

function previewCard() {
  const holder = el('div', {}, el('iframe', { id: 'preview', class: 'preview', title: 'Landing page preview', sandbox: 'allow-popups' }));
  const sizes = switcher('Screen size', [['computer', 'Computer'], ['phone', 'Phone']], 'computer', (id) => holder.classList.toggle('phone', id === 'phone'));
  return el(
    'section',
    { class: 'card' },
    el('div', { class: 'card-head' }, el('h2', {}, 'Preview'), sizes, el('button', { type: 'button', onclick: download }, 'Download page')),
    el('div', { class: 'design' },
      el('div', { class: 'looks', id: 'looks', role: 'group', 'aria-label': 'Look of the page' }),
      el('h3', {}, 'Your own photos'),
      el('div', { class: 'photos', id: 'photos' }),
      el('p', { class: 'hint' }, 'Claude can draw, but can’t take real photos. Add yours and they replace the drawings, cropped to fit. Plain shows only the product photo. Photos stay on this computer and are not sent to Claude.'),
      el('p', { class: 'status', id: 'photo-status', role: 'status' })),
    el('div', { id: 'design-tools' }),
    holder,
    el('div', { class: 'block' }, linkField(), el('span', { class: 'hint', id: 'download-status', role: 'status' }, 'The download is one HTML file. Launch Command does not publish it for you.')),
  );
}

// ---------- The sections ----------

const asText = {
  hero: ({ hero: h }) => `${h.headline}\n\n${h.subheadline}\n\nButton: ${h.ctaButton}\n${h.microcopy}`,
  problem: ({ problem: p }) => `${p.heading}\n\n${p.body}`,
  solution: ({ solution: s }) => `${s.heading}\n\n${s.body}\n\n${s.bullets.map((text) => `- ${text}`).join('\n')}`,
  benefits: ({ benefits }) => benefits.map((b) => `${b.heading}\n${b.body}`).join('\n\n'),
  proof: ({ socialProof: s }) => `${s.heading}\n\n${s.testimonials.join('\n\n')}`,
  offer: ({ offer: o }) => `${o.heading}\n\n${o.body}\n\n${o.terms}`,
  faq: ({ faq }) => faq.map((f) => `${f.question}\n${f.answer}`).join('\n\n'),
  final: ({ finalCta: f }) => `${f.heading}\n\n${f.body}\n\nButton: ${f.ctaButton}`,
  seo: ({ seo }) => `Search title: ${seo.title}\nSearch description: ${seo.description}`,
};

// One finished page while the user compares all of them: a picture of it, and the words to read.
function sample({ style, layout, output }, name) {
  const look = [...looks, PLAIN].find(({ id }) => id === layout);
  const ready = look === PLAIN || editor.work.designs?.[layout];
  const html = buildLandingHtml({ ...editor.work, output, layout }, photos);
  const { frame, holder } = pageWindow(name, 'tall');
  frame.srcdoc = html;
  if (!ready) holder.append(el('span', { class: 'waiting' }, designing ? 'Claude is drawing this page…' : 'Not designed yet, so shown plain'));
  return [
    el('p', { class: 'look-name' }, el('b', {}, look.name)),
    el('button', { type: 'button', class: 'look', 'aria-label': `See ${name} large`, onclick: () => showLarge(style, name, html) }, holder),
    el('details', {}, el('summary', {}, 'Read the words'), ...words(output)),
  ];
}

function showLarge(style, name, html) {
  const close = () => dialog.close();
  const dialog = el('dialog', { class: 'large', 'aria-label': name, onclose: () => dialog.remove() },
    el('div', { class: 'card-head' },
      el('h2', {}, name),
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'primary', onclick: () => { close(); editor.use(style); } }, 'Use this version'),
        el('button', { type: 'button', onclick: close }, 'Close'))),
    el('iframe', { sandbox: '', title: `${name}, large preview`, srcdoc: html }));
  document.body.append(dialog);
  dialog.showModal();
}

function words({ hero, problem, solution, benefits, socialProof, offer, faq, finalCta }) {
  const title = (text) => el('h5', {}, text.replace(/\*\*/g, ''));
  const button = (text) => el('p', {}, el('span', { class: 'sample-button' }, text));
  const headed = ({ heading, body }) => [title(heading), ...readable(body)];
  return [
    el('p', { class: 'sample-headline' }, hero.headline.replace(/\*\*/g, '')), ...readable(hero.subheadline), button(hero.ctaButton), ...readable(hero.microcopy),
    el('h4', {}, 'Problem'), ...headed(problem),
    el('h4', {}, 'Solution'), ...headed(solution), el('ul', {}, ...solution.bullets.map((text) => el('li', {}, text.replace(/\*\*/g, '')))),
    el('h4', {}, 'Benefits'), ...benefits.flatMap(headed),
    el('h4', {}, 'Social proof'), title(socialProof.heading), ...socialProof.testimonials.flatMap(readable),
    el('h4', {}, 'Offer'), ...headed(offer), ...readable(offer.terms),
    el('h4', {}, 'FAQ'), ...faq.flatMap(({ question, answer }) => [title(question), ...readable(answer)]),
    el('h4', {}, 'Final call to action'), ...headed(finalCta), button(finalCta.ctaButton),
  ];
}

function draw() {
  const { output, productName } = editor.work;
  const copy = (key) => () => asText[key](output);
  const headed = (path) => [field('Heading', `${path}.heading`), field('Text', `${path}.body`)];

  area.replaceChildren(
    editor.head(productName, () => Object.values(asText).map((write) => write(output)).join('\n\n\n')),
    previewCard(),
    editor.checksCard(),
    weakSpots(output.weakSpots),
    el('p', { class: 'hint' }, 'Words between **double asterisks** appear in bold. Clear a section’s text to leave it off the page.'),
    card('Hero', copy('hero'), block('',
      field('Headline', 'hero.headline'),
      field('Sub-headline', 'hero.subheadline'),
      grid(field('Main button', 'hero.ctaButton'), field('Line under the button', 'hero.microcopy')))),
    card('Problem', copy('problem'), block('', ...headed('problem'))),
    card('Solution', copy('solution'), block('', ...headed('solution'),
      ...output.solution.bullets.map((_, i) => field(`Bullet ${i + 1}`, `solution.bullets.${i}`)))),
    card('Benefits', copy('benefits'), ...output.benefits.map((_, i) => block(`Benefit ${i + 1}`, ...headed(`benefits.${i}`)))),
    card('Social proof', copy('proof'), block('',
      el('p', { class: 'email-date' }, 'Replace each gap with a real quote you have permission to use, or clear it.'),
      field('Heading', 'socialProof.heading'),
      ...output.socialProof.testimonials.map((_, i) => field(`Quote ${i + 1}`, `socialProof.testimonials.${i}`)))),
    card('Offer', copy('offer'), block('', ...headed('offer'), field('Terms in small print', 'offer.terms'))),
    card('FAQ', copy('faq'), ...output.faq.map((_, i) =>
      block('', field(`Question ${i + 1}`, `faq.${i}.question`), field('Answer', `faq.${i}.answer`)))),
    card('Final call to action', copy('final'), block('', ...headed('finalCta'), field('Button', 'finalCta.ctaButton'))),
    card('Search listing', copy('seo'), block('',
      field('Title shown in Google', 'seo.title', { limit: SEARCH.title }),
      field('Description shown in Google', 'seo.description', { limit: SEARCH.description }))),
  );
  drawPhotos();
  drawDesignTools();
  drawPreview();
}

// ---------- Start ----------

try {
  const [health, { brief }, saved, templates, ownPhotos] = await Promise.all([api.health(), api.getBrief(), api.getDocument(PAGE), api.getTemplates(), api.getPhotos()]);
  photos = savedPhotos = ownPhotos;
  ({ styles, looks } = templates.find(({ id }) => id === PAGE));
  apiKeySet = health.apiKeySet;
  markMade();
  drawBrief(brief);
  fillInputs(saved.document?.inputs ?? { keywords: brief?.keywords });
  showNotice(saved.stale);
  editor.show(asWork(saved));
} catch (error) {
  setNotice(error.message);
}
