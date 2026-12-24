// The Email Generator page. Each kind of email has its own form fields and its own saved copy.
import { EMAIL } from '/checks.js';
import { SAMPLE_PICTURES, picture } from '/photos.js';
import {
  $, NO_KEY, STALE, block, card, createEditor, drawBrief, el, failures, markMade, readable, setNotice, setStatus, showFieldErrors, showTiming, weakSpots, whileBusy, withTimer,
} from '/ui.js';

const form = $('email-form');
const area = $('emails');
const api = window.LaunchCommand;

let kinds = [];
let kind; // The kind of email now on screen.
let apiKeySet = false;
let photo = ''; // The user's own product photo.
let refresh = []; // Redraws each email preview after an edit.

const asWork = ({ document: work, ...rest }) => ({ work, ...rest });
const editor = createEditor({
  area,
  save: (work) => api.saveDocument(work.templateId, work),
  restore: async () => {
    const restored = asWork(await api.restoreDocument(kind.id));
    fillInputs(restored.work.inputs);
    return restored;
  },
  draw,
  onChange: () => refresh.forEach((redraw) => redraw()),
  styles: () => kinds.find(({ id }) => id === editor.work.templateId).styles,
  intro: () => [el('p', {}, 'Each one is written in a different style from the same brief. Use the one you like best, then edit it. The others are kept, so you can switch at any time.')],
  again: () => ({
    title: 'Don’t like any of the three?',
    button: 'Generate 3 new ones · 3 paid requests',
    hint: 'Uses the form on this page and takes a different angle. The set you have now is kept as the previous one, so Bring back previous returns it.',
    run: (note, statusId) => write({ again: true, note }, statusId),
  }),
  sample: ({ output: { emails } }) => emails.flatMap(({ name, subjects, previewText, body, cta }, i) => [
    el('h4', {}, name),
    ...pictureFor(i),
    el('ul', {}, ...subjects.map((subject) => el('li', {}, subject))),
    el('p', { class: 'hint' }, previewText),
    ...readable(body),
    el('p', {}, el('span', { class: 'sample-button' }, cta)),
  ]),
});
const { field } = editor;

// Examples use pictures of the sample product. Your own emails show your own photo, if you added one.
const pictureFor = (i) => {
  const src = editor.isExample ? Object.values(SAMPLE_PICTURES)[(i + 1) % 3] : photo;
  return src ? [picture(src)] : [];
};

// How an email could look in an inbox. It follows every edit.
function inboxPreview(email, i) {
  const holder = el('div', { class: 'inbox', 'aria-label': `Preview of ${email.name}`, role: 'group' });
  const redraw = () =>
    holder.replaceChildren(
      el('p', { class: 'inbox-from' }, editor.work.productName),
      el('h4', {}, email.subjects[0]),
      el('p', { class: 'hint' }, email.previewText),
      ...pictureFor(i),
      ...readable(email.body),
      ...(email.cta.trim() ? [el('p', {}, el('span', { class: 'sample-button' }, email.cta))] : []),
    );
  refresh.push(redraw);
  redraw();
  return holder;
}

// ---------- The form ----------

const inputFields = () => [...$('inputs').querySelectorAll('[name]')];
const fillInputs = (values = {}) => inputFields().forEach((input) => (input.value = values[input.name] ?? ''));

function drawKinds() {
  $('kinds').replaceChildren(
    ...kinds.map(({ id, name, about }) =>
      el(
        'label',
        {},
        el('input', { type: 'radio', name: 'kind', value: id, onchange: () => choose(id) }),
        el('b', {}, name),
        el('small', {}, about),
      ),
    ),
  );
}

function drawForm() {
  form.elements.kind.value = kind.id;
  $('details').hidden = !kind.inputs.length;
  $('inputs').replaceChildren(
    ...kind.inputs.map(({ key, label, hint, required, maxLength }) =>
      el('label', { class: 'blk' }, el('span', {}, `${label}${required ? ' *' : ''}`), el('textarea', { name: key, rows: 1, maxLength, placeholder: hint })),
    ),
  );
  $('sends').replaceChildren(
    ...(kind.emails.length
      ? kind.emails.map(({ name, timing }) => el('li', {}, `${name} `, el('span', {}, `· ${showTiming(timing)}`)))
      : [el('li', {}, 'Save your brief first. The emails and their dates depend on your two dates.')]),
  );
  $('example').hidden = !kind.hasExample;
}

function showNotice(stale) {
  setNotice([apiKeySet ? '' : NO_KEY, stale ? STALE : ''].filter(Boolean).join(' '));
}

// Opens a kind of email and whatever was last written for it.
async function choose(id) {
  const byKeyboard = document.activeElement?.type === 'radio';
  await whileBusy(form, async () => {
    try {
      await editor.flush();
    } catch (error) {
      form.elements.kind.value = kind.id;
      throw error;
    }
    const next = kinds.find((other) => other.id === id);
    const saved = asWork(await api.getDocument(next.id));
    kind = next;
    drawForm();
    fillInputs(saved.work?.inputs);
    setStatus('');
    showNotice(saved.stale);
    editor.show(saved);
    history.replaceState(null, '', `#${kind.id}`);
  });
  // The choices are off while loading, which drops the focus. Put it back for the arrow keys.
  if (byKeyboard) form.querySelector('input[type=radio]:checked')?.focus();
}

// Writes three versions. `again` asks for something different from the ones on screen.
const write = (again, statusId) =>
  whileBusy(form, async () => {
    showFieldErrors(form);
    await editor.flush();
    const inputs = Object.fromEntries(inputFields().map(({ name, value }) => [name, value]));
    let response;
    try {
      response = asWork(await withTimer('Claude is writing three versions. This can take a few minutes.', () => api.generateDocument(kind.id, inputs, again), statusId));
      editor.show(response);
    } catch (error) {
      showFieldErrors(form, error.fields);
      throw error;
    }
    showNotice(false);
    setStatus(`Done. Compare the versions and use the one you like.${failures(response.failed)}`);
    $('stage').scrollIntoView({ behavior: 'smooth' });
    $('stage').scrollTop = 0;
  }, statusId);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  write();
});

$('example').addEventListener('click', () =>
  whileBusy(form, async () => {
    await editor.flush();
    const example = asWork(await api.getDocumentExample(kind.id));
    showFieldErrors(form);
    fillInputs(example.work.inputs);
    editor.show(example, true);
    setNotice(
      'This is an example for a sample sunscreen, not for your brief. Claude wrote it ahead of time while testing this page’s prompts, so it costs nothing. Nothing here is saved. Reload the page to go back to your own work.',
    );
    setStatus('Example loaded.');
  }),
);

// ---------- The emails ----------

const emailText = ({ name, timing, subjects, previewText, body, cta }) =>
  `${name.toUpperCase()}\nSend: ${showTiming(timing)}\n${subjects.map((subject, i) => `Subject ${'ABC'[i]}: ${subject}`).join('\n')}\nPreview text: ${previewText}\n\n${body}\n\nButton: ${cta}`;

function draw() {
  const { output, productName } = editor.work;
  const { name } = kinds.find(({ id }) => id === editor.work.templateId);
  refresh = [];
  area.replaceChildren(
    editor.head(`${name}: ${productName}`, () => output.emails.map(emailText).join('\n\n\n')),
    editor.checksCard(),
    weakSpots(output.weakSpots),
    ...output.emails.map((email, i) =>
      card(
        email.name,
        () => emailText(email),
        block(
          '',
          el('p', { class: 'email-date' }, `Send: ${showTiming(email.timing)}`),
          ...email.subjects.map((_, j) => field(`Subject ${'ABC'[j]}`, `emails.${i}.subjects.${j}`, { limit: EMAIL.subject })),
          field('Preview text', `emails.${i}.previewText`, { limit: EMAIL.preview }),
          field('Email', `emails.${i}.body`),
          field('Button', `emails.${i}.cta`),
        ),
        inboxPreview(email, i),
      ),
    ),
    card(
      'Before you send',
      null,
      el(
        'ul',
        { class: 'notes' },
        el('li', {}, 'Launch Command writes emails but does not send them. Copy each one into your email tool.'),
        el('li', {}, 'Swap {{First_Name}} and any other {{details}} for your email tool’s own tags. Each tool writes them differently.'),
        el('li', {}, 'Set the link on the button, and keep your email tool’s unsubscribe link and business address in the footer.'),
        el('li', {}, 'Test two subject lines at a time. Judge the winner by clicks or sales, because open rates are unreliable.'),
      ),
    ),
  );
}

// ---------- Start ----------

try {
  const [health, { brief }, templates, photos] = await Promise.all([api.health(), api.getBrief(), api.getTemplates(), api.getPhotos()]);
  photo = photos.product ?? '';
  markMade();
  apiKeySet = health.apiKeySet;
  drawBrief(brief);
  kinds = templates.filter(({ page }) => page === 'email');
  drawKinds();
  kind = kinds[0];
  const asked = location.hash.slice(1);
  await choose(kinds.some(({ id }) => id === asked) ? asked : kind.id);
  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (id !== kind.id && kinds.some((other) => other.id === id)) choose(id);
  });
} catch (error) {
  setNotice(error.message);
}
