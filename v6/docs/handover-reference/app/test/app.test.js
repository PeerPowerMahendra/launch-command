import test from 'node:test';
import assert from 'node:assert/strict';
import { templates } from '../src/templates/index.js';
import { FAKE_KEY, startApp, startFakeClaude, validBrief } from './helpers.js';

const ad = { primaryText: 'Softer light.', headline: 'Meet the lamp', description: 'For desks', cta: 'Shop Now', visual: 'A desk' };
const campaignReply = () => ({
  strategy: { targetAudience: 'Desk workers', coreMessage: 'Light that adjusts', kpis: ['Sales'] },
  persona: { summary: 'Desk workers', ageRange: '', location: '', currentAlternative: '', wants: '', objections: '' },
  metaAds: { hook: ad, story: ad, offer: ad },
  googleAds: { headlines: ['One', 'Two', 'x'.repeat(31)], descriptions: ['One', 'Two'] },
  emailOverview: ['teaser', 'preview', 'announcement', 'deep-dive', 'urgency'].map((id) => ({
    id,
    subjectIdea: `Subject ${id}`,
    summary: 'Summary',
  })),
  distributionLog: [],
  weakSpots: [],
});

test('a brief is saved, read back and keeps sections another page did not send', async (t) => {
  const request = await startApp(t);
  assert.equal((await request('GET', '/api/brief')).json.brief, null);

  const saved = await request('PUT', '/api/brief', validBrief());
  assert.equal(saved.status, 200);
  assert.equal(saved.json.emailSchedule.length, 5);

  await request('PUT', '/api/brief', { persona: { summary: 'Desk workers' } });
  const { brief } = (await request('GET', '/api/brief')).json;
  assert.equal(brief.persona.summary, 'Desk workers');
  assert.equal(brief.product.name, 'Example Lamp');
});

test('two pages saving at once do not lose a change', async (t) => {
  const request = await startApp(t);
  await request('PUT', '/api/brief', validBrief());
  await Promise.all([
    request('PUT', '/api/brief', { tone: 'Bold' }),
    request('PUT', '/api/brief', { positioning: 'The calm lamp' }),
  ]);
  const { brief } = (await request('GET', '/api/brief')).json;
  assert.deepEqual([brief.tone, brief.positioning], ['Bold', 'The calm lamp']);
});

test('both dates are required and must be real', async (t) => {
  const request = await startApp(t);
  const missing = await request('PUT', '/api/brief', { ...validBrief(), dates: {} });
  assert.equal(missing.status, 400);
  assert.deepEqual(missing.json.fields, {
    'dates.launch': 'Product Launch Date is required',
    'dates.promotionStart': 'Promotion Starting Date is required',
  });
  const unreal = await request('PUT', '/api/brief', {
    ...validBrief(),
    dates: { launch: '2027-02-30', promotionStart: '' },
  });
  assert.match(unreal.json.fields['dates.launch'], /real date/);
  assert.match(unreal.json.fields['dates.promotionStart'], /required/);
  assert.equal((await request('GET', '/api/brief')).json.brief, null);
});

test('bad requests get a clear error, not a crash', async (t) => {
  const request = await startApp(t);
  assert.equal((await request('PUT', '/api/brief', '{broken')).status, 400);
  assert.equal((await request('PUT', '/api/brief')).status, 400);
  assert.equal((await request('POST', '/api/generate')).status, 404);
  assert.equal((await request('POST', '/api/preview', { templateId: 'landing-page' })).status, 409);
  assert.equal((await request('GET', '/api/nothing')).status, 404);
});

test('every template builds a prompt from the brief without naming a sample product', async (t) => {
  const request = await startApp(t);
  await request('PUT', '/api/brief', validBrief());
  for (const { id, inputs } of templates) {
    const filled = Object.fromEntries(inputs.map(({ key }) => [key, `answer for ${key}`]));
    const { status, json } = await request('POST', '/api/preview', { templateId: id, inputs: filled });
    assert.equal(status, 200, id);
    assert.match(json.prompt, /Example Lamp/);
    for (const key of Object.keys(filled)) assert.match(json.prompt, new RegExp(`answer for ${key}`));
    assert.doesNotMatch(json.system + json.prompt, /TaskFlow|BeanBox|TerraHome|AeroGrip|undefined/);
    assert.match(json.system, /Never invent testimonials/);
  }
});

test('a missing required template answer is named', async (t) => {
  const request = await startApp(t);
  await request('PUT', '/api/brief', validBrief());
  const { status, json } = await request('POST', '/api/preview', { templateId: 'landing-page' });
  assert.equal(status, 400);
  assert.ok(json.fields.goal);
});

test('generate sends the key only to Claude and returns checked copy with our dates', async (t) => {
  const fake = await startFakeClaude(t);
  fake.reply = campaignReply();
  const request = await startApp(t, { fake });
  await request('PUT', '/api/brief', validBrief());
  const { status, json, text } = await request('POST', '/api/generate', { templateId: 'campaign-workspace' });

  assert.equal(status, 200);
  assert.equal(fake.requests[0].headers.authorization, `Bearer ${FAKE_KEY}`);
  assert.equal(fake.requests[0].body.output_config.format.type, 'json_schema');
  assert.equal(text.includes(FAKE_KEY), false);
  assert.equal(json.output.emailOverview[0].date, '2027-03-01');
  assert.equal(json.output.emailOverview[0].subjectIdea, 'Subject teaser');
  assert.deepEqual(json.issues.map(({ field }) => field), ['googleAds.headlines.2']);
});

test('an email missing from the answer is reported', async (t) => {
  const fake = await startFakeClaude(t);
  fake.reply = campaignReply();
  fake.reply.emailOverview.pop();
  const request = await startApp(t, { fake });
  await request('PUT', '/api/brief', validBrief());
  const { json } = await request('POST', '/api/generate', { templateId: 'campaign-workspace' });
  assert.ok(json.issues.some(({ field }) => field === 'emailOverview.urgency'));
});

test('failures from Claude become safe messages', async (t) => {
  const fake = await startFakeClaude(t);
  const request = await startApp(t, { fake });
  await request('PUT', '/api/brief', validBrief());
  const run = () => request('POST', '/api/generate', { templateId: 'social-pillars' });
  t.mock.method(console, 'error', () => {});

  fake.text = 'not json';
  assert.match((await run()).json.error, /wrong format/);
  fake.text = '{"pillars":"wrong shape"}';
  assert.match((await run()).json.error, /wrong format/);
  fake.stopReason = 'max_tokens';
  assert.match((await run()).json.error, /cut off/);
  fake.stopReason = 'refusal';
  assert.match((await run()).json.error, /declined/);
  for (const [status, message] of [[401, /rejected/], [429, /too many/], [500, /server log/]]) {
    fake.status = status;
    const { json, text } = await run();
    assert.match(json.error, message);
    assert.equal(text.includes(FAKE_KEY), false);
  }
});

test('without a key, everything but generate still works', async (t) => {
  const request = await startApp(t);
  assert.equal((await request('GET', '/api/health')).json.apiKeySet, false);
  await request('PUT', '/api/brief', validBrief());
  assert.equal((await request('POST', '/api/generate', { templateId: 'social-pillars' })).status, 503);
});

test('private files cannot be opened from the browser', async (t) => {
  const request = await startApp(t);
  for (const file of ['/.env', '/..%2f.env', '/%2e%2e/.env', '/..%2fpackage.json', '/data/brief.json', '/src/claude.js']) {
    assert.equal((await request('GET', file)).status >= 400, true, file);
  }
  assert.equal((await request('GET', '/')).status, 200);
});

test('a long Google line is sent back once to be shortened', async (t) => {
  const fake = await startFakeClaude(t);
  fake.replies = [campaignReply(), { lines: ['Short enough now'] }];
  const request = await startApp(t, { fake });
  await request('PUT', '/api/brief', validBrief());
  const { json } = await request('POST', '/api/campaign/generate', {});
  assert.equal(fake.requests.length, 2);
  assert.equal(json.campaign.output.googleAds.headlines[2], 'Short enough now');
  assert.deepEqual(json.issues, []);
});

test('a campaign is saved, edited, rechecked, and the previous one can come back', async (t) => {
  const fake = await startFakeClaude(t);
  fake.reply = campaignReply();
  fake.reply.googleAds.headlines[2] = 'Three';
  const request = await startApp(t, { fake });
  assert.equal((await request('GET', '/api/campaign')).json.campaign, null);
  await request('PUT', '/api/brief', validBrief());

  const first = (await request('POST', '/api/campaign/generate', {})).json.campaign;
  assert.equal(first.tasks.length, 8);
  assert.equal(first.tasks[0].due, '2027-03-01');

  first.output.metaAds.hook.primaryText = 'Join 5,000 happy customers';
  const edited = await request('PUT', '/api/campaign', first);
  assert.deepEqual(edited.json.issues.map(({ field }) => field), ['metaAds.hook.primaryText']);

  const second = (await request('POST', '/api/campaign/generate', {})).json;
  assert.equal(second.hasPrevious, true);
  assert.equal((await request('PUT', '/api/campaign', first)).status, 409, 'an old tab cannot overwrite it');

  const restored = (await request('POST', '/api/campaign/restore', {})).json.campaign;
  assert.equal(restored.output.metaAds.hook.primaryText, 'Join 5,000 happy customers');
  assert.equal((await request('PUT', '/api/campaign', { nonsense: true })).status, 400);
});

test('new Meta or Google ads replace only those ads, and the old ones are kept', async (t) => {
  const fake = await startFakeClaude(t);
  fake.reply = campaignReply();
  const request = await startApp(t, { fake });
  await request('PUT', '/api/brief', validBrief());
  assert.equal((await request('POST', '/api/campaign/new/meta-ads', {})).status, 409);
  const { campaign } = (await request('POST', '/api/campaign/generate', {})).json;
  campaign.output.strategy.coreMessage = 'My own positioning';
  await request('PUT', '/api/campaign', campaign);

  const metaAds = structuredClone(campaign.output.metaAds);
  metaAds.hook.headline = 'A new headline';
  fake.reply = { metaAds };
  const before = fake.requests.length;
  const { json } = await request('POST', '/api/campaign/new/meta-ads', { note: 'Shorter' });
  assert.equal(fake.requests.length - before, 1, 'one paid request');
  assert.match(fake.requests.at(-1).body.messages[0].content, /My own positioning[\s\S]*Shorter/);
  assert.ok(fake.requests.at(-1).body.messages[0].content.includes(`- ${campaign.output.metaAds.hook.headline}`));
  assert.equal(json.campaign.output.metaAds.hook.headline, 'A new headline');
  assert.deepEqual(json.campaign.previousAds, { metaAds: campaign.output.metaAds });
  assert.deepEqual(json.campaign.output.googleAds, campaign.output.googleAds);

  fake.reply = { googleAds: { ...campaign.output.googleAds, descriptions: ['a'.repeat(91), 'Two', 'Three', 'Four'] } };
  fake.replies = [fake.reply, { lines: ['Fits', 'Short'] }];
  const google = (await request('POST', '/api/campaign/new/google-ads', {})).json.campaign;
  assert.equal(google.output.googleAds.descriptions[0], 'Short');
  assert.deepEqual(Object.keys(google.previousAds).sort(), ['googleAds', 'metaAds']);
  assert.equal((await request('POST', '/api/campaign/new/landing-page', {})).status, 404);
});

test('a failed generate keeps the saved campaign', async (t) => {
  const fake = await startFakeClaude(t);
  fake.reply = campaignReply();
  const request = await startApp(t, { fake });
  await request('PUT', '/api/brief', validBrief());
  const { campaign } = (await request('POST', '/api/campaign/generate', {})).json;
  fake.stopReason = 'max_tokens';
  assert.equal((await request('POST', '/api/campaign/generate', {})).status, 502);
  assert.equal((await request('GET', '/api/campaign')).json.campaign.id, campaign.id);
});

test('the example is a valid campaign with nothing that must be fixed, and saves nothing', async (t) => {
  const request = await startApp(t);
  const { json } = await request('GET', '/api/example');
  assert.deepEqual(json.issues.filter(({ level }) => level !== 'todo'), []);
  assert.equal(json.campaign.output.googleAds.headlines.length, 15);
  assert.equal((await request('GET', '/api/campaign')).json.campaign, null);
  assert.equal((await request('PUT', '/api/brief', json.brief)).status, 200);
});

test('the menu knows which pages have something made for them', async (t) => {
  const fake = await startFakeClaude(t);
  fake.reply = campaignReply();
  const request = await startApp(t, { fake });
  assert.deepEqual((await request('GET', '/api/progress')).json, { campaign: false, emails: false, landing: false });
  await request('PUT', '/api/brief', validBrief());
  await request('POST', '/api/campaign/generate', {});
  assert.deepEqual((await request('GET', '/api/progress')).json, { campaign: true, emails: false, landing: false });
});
