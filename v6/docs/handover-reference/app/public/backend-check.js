const $ = (id) => document.getElementById(id);
const briefForm = $('brief');
const generateForm = $('generate');
let templates = [];
let dirty = false;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function setStatus(id, text, isError = false) {
  $(id).textContent = text;
  $(id).classList.toggle('error', isError);
}

function showFieldErrors(form, fields = {}) {
  form.querySelectorAll('.field-error').forEach((node) => node.remove());
  for (const field of form.querySelectorAll('[name]')) {
    const message = fields[field.name];
    field.setAttribute('aria-invalid', String(Boolean(message)));
    if (message) field.after(element('span', message, 'field-error'));
  }
}

function readBriefForm() {
  const brief = { product: {}, persona: {}, dates: {} };
  for (const { name, value } of briefForm.querySelectorAll('[name]')) {
    const [section, key] = name.split('.');
    if (key) brief[section][key] = value;
    else brief[section] = value;
  }
  return brief;
}

function fillBriefForm(brief) {
  for (const field of briefForm.querySelectorAll('[name]')) {
    const [section, key] = field.name.split('.');
    field.value = (key ? brief[section]?.[key] : brief[section]) ?? '';
  }
}

function showSchedule({ emailSchedule, warnings }) {
  if (!emailSchedule.length) return;
  const table = element('table');
  for (const { date, name, purpose } of emailSchedule) {
    const row = element('tr');
    row.append(element('td', date), element('td', name), element('td', purpose));
    table.append(row);
  }
  $('schedule').replaceChildren(...warnings.map((text) => element('p', text, 'error')), table);
}

function showInputs() {
  const { inputs } = templates.find(({ id }) => id === $('template').value);
  $('inputs').replaceChildren(
    ...inputs.map(({ key, label, required, maxLength }) => {
      const wrapper = element('label', `${label}${required ? ' *' : ''}`);
      const field = element('textarea');
      Object.assign(field, { name: key, rows: 2, maxLength });
      wrapper.append(field);
      return wrapper;
    }),
  );
  $('result').replaceChildren();
  setStatus('generate-status', '');
}

async function runTemplate(action, busyText) {
  const buttons = generateForm.querySelectorAll('button');
  buttons.forEach((button) => (button.disabled = true));
  showFieldErrors(generateForm);
  $('result').replaceChildren();
  setStatus('generate-status', busyText);
  try {
    const inputs = Object.fromEntries(new FormData(generateForm));
    const result = await action($('template').value, inputs);
    setStatus('generate-status', dirty ? 'Done, using the last saved brief. Your unsaved changes were not used.' : 'Done.');
    return result;
  } catch (error) {
    showFieldErrors(generateForm, error.fields);
    setStatus('generate-status', error.message, true);
  } finally {
    buttons.forEach((button) => (button.disabled = false));
  }
}

briefForm.addEventListener('input', () => {
  dirty = true;
});

briefForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showFieldErrors(briefForm);
  try {
    const saved = await LaunchCommand.saveBrief(readBriefForm());
    dirty = false;
    showSchedule(saved);
    setStatus('brief-status', 'Saved. Reload the page to check that it is still here.');
  } catch (error) {
    showFieldErrors(briefForm, error.fields);
    setStatus('brief-status', error.message, true);
  }
});

$('template').addEventListener('change', showInputs);

$('preview').addEventListener('click', async () => {
  const result = await runTemplate(LaunchCommand.preview, 'Building the prompt...');
  if (result) $('result').replaceChildren(element('pre', `${result.system}\n\n${result.prompt}`));
});

generateForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const result = await runTemplate(LaunchCommand.generate, 'Claude is writing. This can take a minute or more.');
  if (!result) return;
  const checks = result.issues.length
    ? result.issues.map(({ level, message }) =>
        element('p', `${level === 'error' ? 'Must fix' : 'Check'}: ${message}`, level === 'error' ? 'error' : ''),
      )
    : [element('p', 'The automatic checks found no problems. Still read the copy before you use it.')];
  $('result').replaceChildren(...checks, element('pre', JSON.stringify(result.output, null, 2)));
});

async function start() {
  const [health, current, samples, list] = await Promise.all([
    LaunchCommand.health(),
    LaunchCommand.getBrief(),
    LaunchCommand.getSamples(),
    LaunchCommand.getTemplates(),
  ]);
  setStatus(
    'health',
    health.apiKeySet
      ? `Server running. API key set. Model: ${health.model}.`
      : 'Server running. No API key yet, so GENERATE will not work. Everything else will.',
  );
  if (current.brief) fillBriefForm(current.brief);
  showSchedule(current);

  samples.forEach(({ label }, index) => $('sample').append(new Option(label, index)));
  $('sample').addEventListener('change', ({ target }) => {
    if (target.value === '') return;
    // Samples have no dates because the product guide gives none.
    const { dates } = readBriefForm();
    fillBriefForm({ ...samples[target.value].brief, dates });
    dirty = true;
    setStatus('brief-status', 'Sample loaded, not saved yet. Choose the two dates, then save.');
  });

  templates = list;
  $('template').append(...list.map(({ id, name }) => new Option(name, id)));
  showInputs();
}

start().catch((error) => setStatus('health', error.message, true));
