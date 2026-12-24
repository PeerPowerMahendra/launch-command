// The Campaign Workspace page. It reads the form, asks our server for a campaign,
// and draws the answer as fields that save themselves when edited.
import { GOOGLE, META, googleLength, openingLine } from '/checks.js';
import { SAMPLE_PICTURES, photoInput, picture, shrink } from '/photos.js';
import { createStage } from '/preview.js';
import { replaceAds } from '/versions.js';
import {
  $, block, card, createEditor, el, getAt, grid, longDate, markMade, setAt, setNotice, setStatus, showFieldErrors, tryAgain, weakSpots, whileBusy, withTimer,
} from '/ui.js';

const form = $('brief');
const area = $('campaign');
const api = window.LaunchCommand;

// The server calls it a campaign. The shared editor calls it the work.
const asWork = ({ campaign, ...rest }) => ({ work: campaign, ...rest });
const editor = createEditor({
  area,
  save: (work) => api.saveCampaign(work),
  restore: async () => {
    const restored = asWork(await api.restoreCampaign());
    stage.update({ work: restored.work }, true);
    return restored;
  },
  draw,
  onChange: () => stage.update({ work: editor.work }),
});
const { field } = editor;

// ---------- The brief, the results and the previews ----------

const openAgainBox = (part) => {
  openTab('results');
  $(`${part}-note`).scrollIntoView({ block: 'center' });
  $(`${part}-note`).focus({ preventScroll: true });
};
const stage = createStage($('stage'), { newAds: openAgainBox });

function openTab(name) {
  const hasResults = Boolean(editor.work);
  const results = hasResults && name === 'results';
  $('tabs').hidden = !hasResults;
  $('tab-brief').setAttribute('aria-pressed', String(!results));
  $('tab-results').setAttribute('aria-pressed', String(results));
  form.hidden = results;
  $('results').hidden = !results;
}
$('tab-brief').addEventListener('click', () => openTab('brief'));
$('tab-results').addEventListener('click', () => openTab('results'));

// The landing page preview uses the real page once there is one for this product.
const pageFor = (saved, productName) => (productName && saved?.document?.productName === productName ? saved.document.output : null);

let photo = ''; // The user's own product photo.

function showWork(response, { example = false, page = null, typed = false } = {}) {
  editor.show(asWork(response), example);
  openTab('results');
  $('results').scrollTop = 0;
  stage.update({ brief: readForm(), work: editor.work, page, sample: example, photo: example ? '' : photo }, typed);
  drawPhoto();
}

function drawPhoto() {
  const change = async (getImage) => {
    try {
      const image = await getImage();
      if (!editor.isExample) ({ product: photo = '' } = await api.savePhoto('product', image));
      stage.update({ photo: image });
      setStatus(editor.isExample ? 'Shown in this example only, not saved.' : 'Photo saved. It stays on this computer and is not sent to Claude.', false, 'photo-status');
      drawThumb(image);
    } catch (error) {
      setStatus(error.message, true, 'photo-status');
    }
  };
  const drawThumb = (image) => {
    const shown = image || (editor.isExample ? SAMPLE_PICTURES.story : '');
    $('brief-photo').replaceChildren(
      el('label', { class: 'file' }, shown ? picture(shown) : el('span', { class: 'photo-empty', 'aria-hidden': 'true' }, '+'),
        el('span', {}, image ? 'Change photo' : 'Add a product photo'),
        photoInput('Product photo', (file) => change(() => shrink(file)))),
      ...(image ? [el('button', { type: 'button', class: 'quiet', onclick: () => change(async () => '') }, 'Remove photo')] : []));
  };
  setStatus('', false, 'photo-status');
  drawThumb(editor.isExample ? '' : photo);
}

// ---------- The brief ----------

const briefFields = () => [...form.querySelectorAll('[name]')];

function readForm() {
  const brief = { persona: {} };
  for (const { name, value } of briefFields()) setAt(brief, name, value);
  return brief;
}
function fillForm(brief) {
  for (const field of briefFields()) field.value = getAt(brief, field.name) ?? '';
  countFilled();
}

// The ring next to GENERATE fills up with the answers that shape the copy most.
const MAIN_FIELDS = ['product.name', 'product.category', 'product.price', 'dates.launch', 'dates.promotionStart', 'tone', 'product.offer', 'product.problem', 'product.mechanism', 'product.proof', 'persona.summary', 'persona.objections', 'persona.customerWords', 'keywords'];
function countFilled() {
  const filled = MAIN_FIELDS.filter((name) => form.elements[name].value.trim()).length;
  $('filled').textContent = `${filled} of ${MAIN_FIELDS.length} filled in`;
  $('ring').style.strokeDashoffset = 100 - (filled / MAIN_FIELDS.length) * 100;
}
form.addEventListener('input', ({ target }) => {
  // The product name can wrap over two lines, but it is one line of text.
  if (target.name === 'product.name' && target.value.includes('\n')) target.value = target.value.replace(/\s*\n\s*/g, ' ');
  countFilled();
  stage.update({ brief: readForm() });
});
async function saveBrief() {
  showFieldErrors(form);
  try {
    return await api.saveBrief(readForm());
  } catch (error) {
    showFieldErrors(form, error.fields);
    throw error;
  }
}

$('save').addEventListener('click', () =>
  whileBusy(form, async () => {
    const { warnings } = await saveBrief();
    setStatus(['Brief saved. Every page will use it.', ...warnings].join(' '));
  }),
);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  whileBusy(form, async () => {
    await editor.flush();
    await saveBrief();
    stage.reveal();
    const written = await withTimer('Claude is planning and writing. This can take a few minutes.', api.generateCampaign);
    const page = pageFor(await api.getDocument('landing-page').catch(() => null), written.campaign.productName);
    showWork(written, { page, typed: true });
    setNotice('');
    setStatus('Done. Your campaign is in the Results tab.');
  });
});

$('example').addEventListener('click', () =>
  whileBusy(form, async () => {
    await editor.flush();
    const [example, page] = await Promise.all([api.getExample(), api.getDocumentExample('landing-page')]);
    fillForm(example.brief);
    showFieldErrors(form);
    showWork(example, { example: true, page: page.document.output, typed: true });
    setNotice(
      'This is an example: a sample sunscreen brief with a sample result. A Claude helper wrote it ahead of time with the prompt in this app, so it costs nothing. Nothing here is saved unless you click Save brief or GENERATE. Reload the page to go back to your own work.',
    );
    setStatus('Example loaded. See the Results tab.');
  }),
);

// ---------- The campaign ----------

const ANGLES = { hook: 'Hook', story: 'Story', offer: 'Offer' };
const PERSONA = {
  summary: 'Who they are',
  ageRange: 'Age range',
  location: 'Location',
  currentAlternative: 'What they use today',
  wants: 'What they want',
  objections: 'What stops them buying',
};

// Plain text versions, for pasting into Ads Manager, Google Ads or a document.
const asText = {
  strategy: ({ strategy: s }) =>
    `TARGET AUDIENCE\n${s.targetAudience}\n\nCORE POSITIONING\n${s.coreMessage}\n\nWHAT TO MEASURE\n${s.kpis.map((k) => `- ${k}`).join('\n')}`,
  persona: ({ persona }) => Object.entries(PERSONA).map(([key, label]) => `${label}: ${persona[key]}`).join('\n'),
  meta: ({ metaAds }) =>
    Object.entries(ANGLES)
      .map(([key, label]) => {
        const ad = metaAds[key];
        return `META AD: ${label.toUpperCase()}\n${ad.primaryText}\n\nHeadline: ${ad.headline}\nDescription: ${ad.description}\nButton: ${ad.cta}\nVisual: ${ad.visual}`;
      })
      .join('\n\n'),
  google: ({ googleAds: g }) => `HEADLINES\n${g.headlines.join('\n')}\n\nDESCRIPTIONS\n${g.descriptions.join('\n')}`,
  emails: ({ emailOverview }) =>
    emailOverview.map((e) => `${e.date} · ${e.name}\nSubject: ${e.subjectIdea}\n${e.summary}`).join('\n\n'),
  social: ({ distributionLog }) => distributionLog.map((p) => `${p.channel}, ${p.format}: ${p.idea}`).join('\n'),
};
const everything = () => Object.values(asText).map((write) => write(editor.work.output)).join('\n\n\n');

// New ads for one card. The rest of the campaign, and any edits to it, stay as they are.
function newAds(id, part, settings) {
  const redraw = () => {
    editor.redraw();
    $(`${id}-note`).scrollIntoView({ block: 'center' });
  };
  const swap = () => {
    replaceAds(editor.work, part, editor.work.previousAds[part]);
    editor.changed();
    redraw();
  };
  return tryAgain({
    id,
    isExample: editor.isExample,
    extra: editor.work.previousAds?.[part] ? [el('button', { type: 'button', onclick: swap }, 'Swap with previous ads')] : [],
    ...settings,
    run: async (note, statusId) => {
      const { id: campaignId } = editor.work;
      await editor.flush();
      const { campaign } = await withTimer('Claude is writing new ads. You can keep editing the rest.', () => api.newAds(id, note), statusId);
      if (editor.work.id !== campaignId) return;
      replaceAds(editor.work, part, campaign.output[part]);
      editor.changed();
      redraw();
      stage.update({ work: editor.work }, true);
      setStatus('Done. Your new ads are above, and the ones before them are kept.', false, statusId);
    },
  });
}

function draw() {
  const { output, productName } = editor.work;
  const copy = (key) => () => asText[key](output);
  const lines = (label, key, { max }) =>
    el('div', { class: 'lines' }, ...output.googleAds[key].map((_, i) => field(`${label} ${i + 1}`, `googleAds.${key}.${i}`, { limit: max, measure: googleLength })));

  area.replaceChildren(
    editor.head(productName, everything),
    editor.checksCard(),
    weakSpots(output.weakSpots),
    card(
      'Strategy',
      copy('strategy'),
      block(
        '',
        field('Target audience', 'strategy.targetAudience'),
        field('Core positioning', 'strategy.coreMessage'),
        ...output.strategy.kpis.map((_, i) => field(`Measure ${i + 1}`, `strategy.kpis.${i}`)),
      ),
    ),
    card(
      'Persona',
      copy('persona'),
      block('', grid(...Object.entries(PERSONA).map(([key, label]) => field(label, `persona.${key}`)))),
      el(
        'div',
        { class: 'card-foot' },
        el('button', { type: 'button', onclick: usePersona }, 'Use this persona and positioning in my brief'),
        el('span', { class: 'hint', id: 'persona-status', role: 'status' }, 'Every page will then write to the same buyer.'),
      ),
    ),
    card(
      'Meta ads',
      copy('meta'),
      ...Object.entries(ANGLES).map(([key, label]) =>
        block(
          label,
          field('Primary text (the counter is for the opening line)', `metaAds.${key}.primaryText`, {
            limit: META.openingLine,
            measure: (text) => [...openingLine(text)].length,
          }),
          grid(
            field('Headline', `metaAds.${key}.headline`, { limit: META.headline }),
            field('Description', `metaAds.${key}.description`),
            field('Button', `metaAds.${key}.cta`),
          ),
          field('Visual idea', `metaAds.${key}.visual`),
        ),
      ),
      newAds('meta-ads', 'metaAds', {
        button: 'Generate 3 new Meta ads · 1 paid request',
        hint: 'Only the Meta ads change. The three above are kept, so you can swap back.',
      }),
    ),
    card(
      'Google search ads',
      copy('google'),
      block('Headlines', lines('Headline', 'headlines', GOOGLE.headline)),
      block('Descriptions', lines('Description', 'descriptions', GOOGLE.description)),
      newAds('google-ads', 'googleAds', {
        button: 'Generate new Google ads · 1 paid request',
        hint: 'Only the Google ads change, and the ones above are kept. If a new line is too long, a second small request shortens it.',
      }),
    ),
    card(
      'Email plan',
      copy('emails'),
      ...output.emailOverview.map((email, i) =>
        block(
          email.name,
          el('p', { class: 'email-date' }, longDate(email.date)),
          field('Subject idea', `emailOverview.${i}.subjectIdea`),
          field('What it says', `emailOverview.${i}.summary`),
        ),
      ),
    ),
    card(
      'Organic social ideas',
      copy('social'),
      ...output.distributionLog.map((post, i) => block(`${post.channel} · ${post.format}`, field('Idea', `distributionLog.${i}.idea`))),
    ),
    card('Launch board', null, el('div', { class: 'board', id: 'board' }), addTaskForm()),
  );
  drawBoard();
}

async function usePersona() {
  try {
    const { persona, strategy } = editor.work.output;
    for (const key of Object.keys(PERSONA)) form.elements[`persona.${key}`].value = persona[key];
    form.elements.positioning.value = strategy.coreMessage;
    await saveBrief();
    $('persona-status').textContent = 'Saved to your brief.';
  } catch (error) {
    $('persona-status').textContent = error.message;
  }
}

// ---------- The launch board ----------

const COLUMNS = { todo: 'To do', doing: 'Doing', done: 'Done' };

function drawBoard() {
  const redraw = () => {
    drawBoard();
    editor.changed();
  };
  $('board').replaceChildren(
    ...Object.entries(COLUMNS).map(([status, title]) => {
      const tasks = editor.work.tasks.filter((task) => task.status === status).sort((a, b) => a.due.localeCompare(b.due));
      return el(
        'div',
        { class: 'column' },
        el('h3', {}, `${title} (${tasks.length})`),
        ...tasks.map((task) => {
          const move = el('select', { 'aria-label': `Move "${task.title}"` }, ...Object.entries(COLUMNS).map(([value, name]) => new Option(name, value)));
          move.value = task.status;
          move.addEventListener('change', () => {
            task.status = move.value;
            redraw();
          });
          const remove = el('button', {
            type: 'button',
            class: 'quiet',
            'aria-label': `Remove "${task.title}"`,
            onclick: () => {
              editor.work.tasks = editor.work.tasks.filter((other) => other !== task);
              redraw();
            },
          }, 'Remove');
          return el('div', { class: 'task' }, el('p', {}, task.title), el('span', { class: 'hint' }, task.due ? longDate(task.due) : 'No date'), el('div', {}, move, remove));
        }),
      );
    }),
  );
}

function addTaskForm() {
  const title = el('input', { required: true, maxLength: 300 });
  const due = el('input', { type: 'date' });
  const add = (event) => {
    event.preventDefault();
    if (!title.value.trim()) return;
    editor.work.tasks.push({ id: crypto.randomUUID(), title: title.value.trim(), due: due.value, status: 'todo' });
    title.value = '';
    due.value = '';
    drawBoard();
    editor.changed();
  };
  return el('form', { class: 'add-task', onsubmit: add }, el('label', { class: 'blk' }, el('span', {}, 'New task'), title), el('label', { class: 'blk' }, el('span', {}, 'Due'), due), el('button', {}, 'Add task'));
}

// ---------- Start ----------

try {
  const [health, { brief }, saved, page, photos] = await Promise.all([api.health(), api.getBrief(), api.getCampaign(), api.getDocument('landing-page'), api.getPhotos()]);
  photo = photos.product ?? '';
  if (brief) fillForm(brief);
  countFilled();
  stage.update({ brief: readForm(), photo, page: pageFor(page, saved.campaign?.productName ?? brief?.product.name) });
  if (saved.campaign) showWork(saved, { page: pageFor(page, saved.campaign.productName) });
  else drawPhoto();
  markMade();
  if (!health.apiKeySet) {
    setNotice('No API key is set yet, so GENERATE will not work. Try an example and everything else will.');
  }
} catch (error) {
  setNotice(error.message);
}
