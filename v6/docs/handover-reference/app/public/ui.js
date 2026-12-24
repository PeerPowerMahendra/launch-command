// Shared by all three pages: small drawing helpers, and an editor that saves changes by itself.

import { keepEdits, useVersion } from '/versions.js';

export const $ = (id) => document.getElementById(id);

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key.startsWith('aria-') || key === 'role') node.setAttribute(key, value);
    else node[key] = value;
  }
  node.append(...children);
  return node;
}

export const getAt = (object, path) => path.split('.').reduce((value, key) => value?.[key], object);
export function setAt(object, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  keys.reduce((target, key) => (target[key] ??= {}), object)[last] = value;
}

export function setStatus(text, isError = false, id = 'status') {
  if (!$(id)) return; // The part of the page that showed it was redrawn.
  $(id).textContent = text;
  $(id).classList.toggle('error', isError);
}
export function setNotice(text) {
  $('notice').textContent = text;
  $('notice').hidden = !text;
}

export function showFieldErrors(form, fields = {}) {
  form.querySelectorAll('.field-error').forEach((node) => node.remove());
  let first;
  for (const field of form.querySelectorAll('[name]')) {
    const message = fields[field.name];
    field.setAttribute('aria-invalid', String(Boolean(message)));
    if (!message) continue;
    field.after(el('span', { class: 'field-error' }, message));
    first ??= field;
  }
  first?.focus();
}

// Turns the form's controls off while something runs, and shows what went wrong if it fails.
export async function whileBusy(form, work, statusId) {
  const controls = [...form.querySelectorAll('button, input[type=radio]')].filter((control) => !control.disabled);
  controls.forEach((control) => (control.disabled = true));
  try {
    await work();
  } catch (error) {
    setStatus(error.message, true, statusId);
  } finally {
    controls.forEach((control) => (control.disabled = false));
    form.querySelector('[aria-invalid=true]')?.focus();
  }
}

// Claude can take minutes, so show that time is passing.
export async function withTimer(message, work, statusId) {
  document.body.classList.add('busy');
  const started = Date.now();
  const tick = () => setStatus(`${message} ${Math.round((Date.now() - started) / 1000)}s`, false, statusId);
  tick();
  const timer = setInterval(tick, 1000);
  try {
    return await work();
  } finally {
    clearInterval(timer);
    document.body.classList.remove('busy');
  }
}

export function copyButton(text, getText) {
  const button = el('button', { type: 'button' }, text);
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(getText());
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Copy failed';
    }
    setTimeout(() => (button.textContent = text), 1500);
  });
  return button;
}

export function card(title, getText, ...children) {
  return el(
    'section',
    { class: 'card' },
    el('div', { class: 'card-head' }, el('h2', {}, title), ...(getText ? [copyButton('Copy', getText)] : [])),
    ...children,
  );
}
export const block = (title, ...children) =>
  el('div', { class: 'block' }, ...(title ? [el('h3', {}, title)] : []), ...children);
export const grid = (...children) => el('div', { class: 'grid' }, ...children);
// Buttons where one is always pressed, such as COMPUTER and PHONE. `options` are [id, name] pairs.
export function switcher(label, options, pressed, choose) {
  const buttons = options.map(([id, name]) =>
    el('button', {
      type: 'button',
      'aria-pressed': String(id === pressed),
      onclick: () => {
        buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(options[i][0] === id)));
        choose(id);
      },
    }, name),
  );
  return el('div', { class: 'actions', role: 'group', 'aria-label': label }, ...buttons);
}

// Copy to read, not edit: **bold** and [ADD: ...] gaps are shown the way they will look.
export const readable = (text) =>
  text.trim().split(/\n\s*\n/).filter(Boolean).map((part) =>
    el('p', {}, ...part.split(/(\*\*.+?\*\*|\[ADD:[^\]]*\])/i).map((bit) =>
      /^\*\*/.test(bit) ? el('strong', {}, bit.slice(2, -2)) : /^\[ADD:/i.test(bit) ? el('mark', {}, bit) : bit)));

// "Generate new", for results the user doesn't like. The button always says what it costs. `run`
// gets what the user wants to be different, and an example only explains what would happen.
export function tryAgain({ id, title = 'Don’t like these?', button, hint, run, isExample, extra = [], suggestion = 'e.g. funnier, shorter, talk about price first' }) {
  const note = el('input', { id: `${id}-note`, maxLength: 500, placeholder: suggestion });
  const go = el('button', {
    type: 'button',
    onclick: async () => {
      if (isExample) {
        setStatus('This is an example, so nothing was sent or paid for. On your own work, this button writes new ones.', false, `${id}-status`);
        return;
      }
      go.disabled = true;
      try {
        await run(note.value, `${id}-status`);
      } catch (error) {
        setStatus(error.message, true, `${id}-status`);
      } finally {
        go.disabled = false;
      }
    },
  }, button);
  return el('div', { class: 'again', role: 'group', 'aria-label': title },
    el('h3', {}, title),
    el('div', { class: 'again-row' }, el('label', { class: 'blk' }, el('span', {}, 'What should be different? (optional)'), note), go, ...extra),
    el('p', { class: 'hint' }, hint),
    el('p', { class: 'status', id: `${id}-status`, role: 'status' }));
}

// Ticks the pages in the menu that already have something made for them.
export async function markMade() {
  const made = await window.LaunchCommand.progress().catch(() => ({}));
  for (const link of document.querySelectorAll('.pages a')) {
    const done = Boolean(made[link.dataset.page]);
    if (link.classList.contains('made') === done) continue;
    link.classList.toggle('made', done);
    link.querySelector('.sr')?.remove();
    if (done) link.append(el('span', { class: 'sr' }, ', made'));
  }
}

export const failures = (failed = []) =>
  failed.map(({ name, message }) => ` "${name}" could not be made: ${message}`).join('');

export const weakSpots = (notes) =>
  card('Weak spots to fix first', null, el('ul', { class: 'notes' }, ...notes.map((note) => el('li', {}, note))));

export const longDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
// Send times are either a date or words such as "24 hours after they leave".
export const showTiming = (timing) => (/^\d{4}-\d{2}-\d{2}$/.test(timing) ? longDate(timing) : timing);

const LEVELS = { error: 'Must fix', warning: 'Check', todo: 'Fill in' };

// Holds one piece of generated work. `save` and `restore` talk to the server, `draw` fills the
// page, `onChange` runs after each edit, `styles` lists the styles GENERATE writes, and `sample`
// shows one version while the user compares them, below `intro`. `again` returns the settings for
// the "generate new" button.
export function createEditor({ area, save, restore, draw, styles, sample, intro, again, onChange = () => {} }) {
  const editor = { work: null, isExample: false };
  let issues = [];
  let optionIssues = {};
  let comparing = false;
  Object.defineProperty(editor, 'comparing', { get: () => comparing });
  editor.redraw = () => redraw();
  let hasPrevious = false;
  let timer;
  let failure = null;
  let saving = Promise.resolve();

  editor.show = (response, example = false) => {
    clearTimeout(timer);
    timer = undefined;
    failure = null;
    ({ work: editor.work, issues, optionIssues = {}, hasPrevious = false } = response);
    editor.isExample = example;
    comparing = editor.work?.options?.length > 1 && !editor.work.style;
    area.hidden = !editor.work;
    if ($('empty')) $('empty').hidden = Boolean(editor.work);
    if (editor.work && !example) markMade();
    area.replaceChildren();
    if (editor.work) redraw(response);
  };

  function redraw(response) {
    if (comparing) {
      drawVersions();
      return;
    }
    draw(response);
    if (editor.work.options?.length > 1) area.firstChild.after(versionBar());
    drawChecks();
  }

  // ---------- The versions to choose between ----------

  const versions = () => styles().filter(({ id }) => editor.work.options.some(({ style }) => style === id));

  function use(style) {
    const wasComparing = comparing;
    if (style !== editor.work.style) {
      useVersion(editor.work, style);
      issues = optionIssues[style] ?? [];
      editor.changed();
    }
    comparing = false;
    redraw();
    if (wasComparing) area.scrollIntoView();
  }
  editor.use = use;

  const againBox = () => tryAgain({ id: 'again', isExample: editor.isExample, ...again() });

  const versionBar = () =>
    el('section', { class: 'card versions-bar' },
      el('div', { class: 'card-head' },
        el('h2', {}, 'Version'),
        switcher('Version', versions().map(({ id, name }) => [id, name]), editor.work.style, use),
        el('button', {
          type: 'button',
          onclick: () => {
            keepEdits(editor.work);
            optionIssues[editor.work.style] = issues;
            comparing = true;
            redraw();
            area.scrollIntoView();
          },
        }, 'Compare all')),
      againBox());

  function drawVersions() {
    const summary = (id) => {
      const count = (level) => (optionIssues[id] ?? []).filter((found) => found.level === level).length;
      return [[count('error'), 'to fix'], [count('warning'), 'to check'], [count('todo'), 'to fill in']]
        .filter(([number]) => number)
        .map(([number, text]) => `${number} ${text}`)
        .join(' · ') || 'Nothing to fix';
    };
    area.replaceChildren(
      editor.head(editor.work.productName),
      el('section', { class: 'card' },
        el('div', { class: 'card-head' }, el('h2', {}, 'Choose a version')),
        el('div', { class: 'block' }, ...intro()),
        el('div', { class: 'versions' },
          ...versions().map(({ id, name, about }) =>
            el('article', { 'aria-label': name },
              el('div', { class: 'version-head' },
                el('h3', {}, name),
                el('p', {}, about),
                el('p', { class: 'hint' }, summary(id)),
                el('button', { type: 'button', class: 'primary', onclick: () => use(id), 'aria-label': `Use ${name}` }, id === editor.work.style ? 'Keep this version' : 'Use this version')),
              el('div', { class: 'sample' }, ...sample(editor.work.options.find(({ style }) => style === id), name))))),
        againBox()),
    );
  }

  editor.changed = () => {
    onChange();
    if (editor.isExample) return;
    clearTimeout(timer);
    timer = setTimeout(saveNow, 700);
  };

  function saveNow() {
    clearTimeout(timer);
    timer = undefined;
    const snapshot = structuredClone(editor.work);
    const isCurrent = () => editor.work?.id === snapshot.id;
    saving = saving.then(async () => {
      try {
        const saved = await save(snapshot);
        if (!isCurrent()) return;
        failure = null;
        ({ issues, optionIssues = {} } = saved);
        drawChecks();
        $('saved').textContent = 'All edits saved';
      } catch (error) {
        if (!isCurrent()) return;
        failure = error;
        $('saved').textContent = `Not saved. ${error.message}`;
      }
    });
    return saving;
  }

  // Call before replacing the work on screen. Stops if the latest edits could not be saved.
  editor.flush = async () => {
    await (timer || failure ? saveNow() : saving);
    if (failure) throw new Error(`Your last edits are not saved. ${failure.message}`);
  };

  window.addEventListener('beforeunload', (event) => {
    if (timer || failure) event.preventDefault();
  });

  async function bringBack() {
    try {
      await editor.flush();
      editor.show(await restore());
    } catch (error) {
      $('saved').textContent = error.message;
    }
  }

  // One editable field, tied to its place in the work.
  editor.field = (label, path, { limit, measure = (text) => [...text].length } = {}) => {
    const input = el('textarea', { rows: 1, value: getAt(editor.work.output, path), id: `f-${path}` });
    const count = el('span', { class: 'count' });
    const update = () => {
      if (!limit) return;
      const length = measure(input.value);
      count.textContent = `${length} / ${limit}`;
      count.classList.toggle('over', length > limit);
    };
    input.addEventListener('input', () => {
      setAt(editor.work.output, path, input.value);
      update();
      editor.changed();
    });
    update();
    return el('label', { class: 'blk' }, el('span', {}, label, ...(limit ? [count] : [])), input);
  };

  editor.head = (title, copyAll, ...buttons) =>
    el(
      'div',
      { class: 'campaign-head' },
      el('h2', {}, title),
      el('span', { class: 'hint', id: 'saved', role: 'status' }, editor.isExample ? 'Example, not saved' : 'All edits saved'),
      ...(hasPrevious ? [el('button', { type: 'button', onclick: bringBack }, 'Bring back previous')] : []),
      ...buttons,
      ...(copyAll ? [copyButton('Copy all', copyAll)] : []),
    );

  editor.checksCard = () => card('Checks', null, el('ul', { class: 'checks', id: 'checks' }));

  function drawChecks() {
    if (!$('checks')) return;
    const order = Object.keys(LEVELS);
    const sorted = [...issues].sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
    $('checks').replaceChildren(
      ...sorted.map(({ level, field: path, message }) => {
        const target = $(`f-${path}`);
        const text = target
          ? el('a', { href: '#', onclick: (event) => { event.preventDefault(); target.focus(); } }, message)
          : message;
        return el('li', { class: level }, el('b', {}, LEVELS[level]), text);
      }),
      ...(sorted.length ? [] : [el('li', { class: 'ok' }, 'Lengths fit and no unsupported claims were spotted.')]),
      el('li', { class: 'hint' }, 'These checks count characters and look for risky words and numbers. A person still needs to read every claim.'),
    );
  }

  return editor;
}

export const STALE = 'Your brief has changed since this was written. GENERATE again if the change matters here.';

// The Email and Landing Page Generators show the shared brief but don't edit it, so there is
// only ever one place to change it.
export function drawBrief(brief) {
  const facts = brief && {
    Product: brief.product.name,
    Buyer: brief.persona.summary || 'Not described yet. Claude will work from the problem.',
    Offer: brief.product.offer || 'None',
    Tone: brief.tone,
    Launch: longDate(brief.dates.launch),
    'Promotion starts': longDate(brief.dates.promotionStart),
  };
  $('shared-brief').replaceChildren(
    el('div', { class: 'card-head' }, el('h2', {}, 'Your brief'), el('a', { href: '/' }, brief ? 'Edit in Campaign' : 'Fill in your brief')),
    facts
      ? el('dl', { class: 'facts' }, ...Object.entries(facts).map(([name, value]) => el('div', {}, el('dt', {}, name), el('dd', {}, value))))
      : el('p', { class: 'block' }, 'This page writes from the brief on the Campaign page. Fill it in there and click Save brief. You don’t need to generate a campaign first.'),
  );
}

export const NO_KEY = 'No API key is set yet, so GENERATE will not work. The examples and everything else will.';
