import test from 'node:test';
import assert from 'node:assert/strict';
import { checkEmails } from '../src/checks.js';
import { checkDesign, copySlots } from '../src/design.js';
import { templates } from '../src/templates/index.js';
import { buildLandingHtml, countGaps, safeLink } from '../public/landing-html.js';
import { useVersion } from '../public/versions.js';
import { startApp, startFakeClaude, validBrief } from './helpers.js';

const email = (id, extra = {}) => ({
  id,
  subjects: ['Need a hand?', 'Softer light', 'One lamp'],
  previewText: 'About your lamp',
  body: 'Hi {{First_Name}},\n\nYour cart: {{Cart_Items_Summary}}',
  cta: 'Go back',
  ...extra,
});
const cartReply = () => ({ emails: [email('cart-reminder'), email('cart-help')], weakSpots: ['No returns policy'] });
const cartInputs = { abandonedAt: 'At payment', realDeadline: '' };

const pageReply = () => ({
  hero: { headline: 'Rest your eyes', subheadline: 'Light that **adjusts**', ctaButton: 'Buy', microcopy: '' },
  problem: { heading: 'Harsh light', body: 'It hurts.' },
  solution: { heading: 'Soft light', body: 'It helps.', bullets: ['Adjusts'] },
  benefits: [{ heading: 'Calm', body: 'Yes.' }],
  socialProof: { heading: 'Reviews', testimonials: ['"I love it" says Priya', '[ADD: a quote about glare]'] },
  offer: { heading: '$40', body: 'One lamp.', terms: '' },
  faq: [{ question: 'Is it bright?', answer: '[ADD: brightness]' }],
  finalCta: { heading: 'Ready?', body: 'Go.', ctaButton: 'Buy' },
  seo: { title: 'Desk lamp', description: 'A lamp.' },
  weakSpots: [],
});

async function appWithBrief(t, reply) {
  const fake = await startFakeClaude(t);
  fake.reply = reply;
  const request = await startApp(t, { fake });
  await request('PUT', '/api/brief', validBrief());
  return { fake, request };
}

test('emails come back in our order, with our names and send times', async (t) => {
  const { request } = await appWithBrief(t, cartReply());
  const { status, json } = await request('POST', '/api/documents/email-cart/generate', { inputs: cartInputs });
  assert.equal(status, 200);
  assert.deepEqual(json.document.output.emails.map(({ id, timing }) => [id, timing]), [
    ['cart-help', '1 hour after they leave'],
    ['cart-reminder', '24 hours after they leave'],
  ]);
  assert.deepEqual(json.issues, []);
});

test('an email Claude leaves out is a must fix, and stays one after a save', async (t) => {
  const reply = cartReply();
  reply.emails.pop();
  const { request } = await appWithBrief(t, reply);
  const { json } = await request('POST', '/api/documents/email-cart/generate', { inputs: cartInputs });
  const saved = await request('PUT', '/api/documents/email-cart', json.document);
  for (const { issues } of [json, saved.json]) {
    assert.ok(issues.some(({ level, field }) => level === 'error' && field === 'emails.0.body'));
  }
});

test('launch emails use the brief dates, and the campaign plan only for the same product', async (t) => {
  const { request } = await appWithBrief(t, {});
  const preview = async () => (await request('POST', '/api/preview', { templateId: 'email-launch' })).json.prompt;
  assert.match(await preview(), /announcement".*\(2027-03-15\)/);
  assert.doesNotMatch(await preview(), /<email_plan>/);

  // The example campaign's brief and plan stand in for a generated one.
  const { json: example } = await request('GET', '/api/example');
  const fakeRequest = await appWithBrief(t, {
    ...example.campaign.output,
    emailOverview: example.campaign.output.emailOverview.map(({ id, summary }) => ({ id, summary, subjectIdea: `Plan for ${id}` })),
  });
  await fakeRequest.request('POST', '/api/campaign/generate', {});
  const planned = async () => (await fakeRequest.request('POST', '/api/preview', { templateId: 'email-launch' })).json.prompt;
  assert.match(await planned(), /<email_plan>[\s\S]*Plan for announcement/);
  await fakeRequest.request('PUT', '/api/brief', { product: { ...validBrief().product, name: 'Another Lamp' } });
  assert.doesNotMatch(await planned(), /<email_plan>/);
});

test('each kind of email is saved on its own, with edits and a previous version', async (t) => {
  const { request } = await appWithBrief(t, cartReply());
  const first = (await request('POST', '/api/documents/email-cart/generate', { inputs: cartInputs })).json.document;
  assert.equal((await request('GET', '/api/documents/email-welcome')).json.document, null);

  first.output.emails[0].body = 'Join 5,000 happy customers';
  const edited = await request('PUT', '/api/documents/email-cart', first);
  assert.deepEqual(edited.json.issues.map(({ field }) => field), ['emails.0.body']);

  const second = (await request('POST', '/api/documents/email-cart/generate', { inputs: cartInputs })).json;
  assert.equal(second.hasPrevious, true);
  assert.equal((await request('PUT', '/api/documents/email-cart', first)).status, 409);
  const restored = (await request('POST', '/api/documents/email-cart/restore', {})).json.document;
  assert.equal(restored.output.emails[0].body, 'Join 5,000 happy customers');
  assert.equal((await request('PUT', '/api/documents/email-welcome', first)).status, 400);
});

test('a changed brief is pointed out, and saving the same brief again is not', async (t) => {
  const { request } = await appWithBrief(t, cartReply());
  await request('POST', '/api/documents/email-cart/generate', { inputs: cartInputs });
  const stale = async () => (await request('GET', '/api/documents/email-cart')).json.stale;
  await request('PUT', '/api/brief', validBrief());
  assert.equal(await stale(), false);
  await request('PUT', '/api/brief', { tone: 'Bold' });
  assert.equal(await stale(), true);
});

test('required answers are named, and unknown pages are refused', async (t) => {
  const { fake, request } = await appWithBrief(t, cartReply());
  const missing = await request('POST', '/api/documents/email-cart/generate', { inputs: {} });
  assert.equal(missing.status, 400);
  assert.ok(missing.json.fields.abandonedAt);
  assert.equal(fake.requests.length, 0, 'nothing is paid for');
  for (const id of ['nothing', 'campaign-workspace', 'social-pillars', '..%2fbrief']) {
    assert.equal((await request('GET', `/api/documents/${id}`)).status, 404, id);
  }
});

test('an invented testimonial never reaches the page, but a real one can be added', async (t) => {
  const { request } = await appWithBrief(t, pageReply());
  const { document, issues } = (await request('POST', '/api/documents/landing-page/generate', { inputs: { goal: 'Buy' } })).json;
  assert.match(document.output.socialProof.testimonials[0], /^\[ADD:/);
  assert.equal(issues.filter(({ level }) => level === 'todo').length, 3);
  document.output.socialProof.testimonials[0] = 'A real quote';
  document.link = 'https://example.com/buy';
  const saved = (await request('PUT', '/api/documents/landing-page', document)).json.document;
  assert.equal(saved.output.socialProof.testimonials[0], 'A real quote');
  assert.equal(saved.link, 'https://example.com/buy');
});

test('email checks count characters and spot unknown personal details', () => {
  const [, long, tag, ...rest] = [
    null,
    ...checkEmails(
      [{ ...email('x'), name: 'Email 1', subjects: ['a'.repeat(51), 'b'.repeat(50)], body: 'Hi {{Company}} {{First_Name}}' }],
      ['{{First_Name}}'],
    ),
  ];
  assert.equal(long.field, 'emails.0.subjects.0');
  assert.match(tag.message, /\{\{Company\}\}/);
  assert.deepEqual(rest, []);
});

test('the downloaded page escapes copy, marks gaps and refuses unsafe links', () => {
  const output = pageReply();
  output.hero.headline = '<script>alert(1)</script> & **bold**';
  output.offer = { heading: '', body: '', terms: '' };
  const html = buildLandingHtml({ productName: 'A "lamp"', output, link: 'javascript:alert(1)' });
  assert.doesNotMatch(html, /<script|javascript:/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; <strong>bold<\/strong>/);
  assert.match(html, /<mark>\[ADD: brightness\]<\/mark>/);
  assert.doesNotMatch(html, /class="offer"/);
  assert.equal(countGaps({ productName: 'Lamp', output, link: '' }), 2);
  assert.equal(safeLink('yourshop.com/buy'), 'https://yourshop.com/buy');
  assert.equal(safeLink('//evil.example'), '');
  assert.equal(safeLink('data:text/html,x'), '');
});

const designReply = (output, extra = '') => ({
  css: 'h1 { color: navy }',
  html: `<main><h1>{{hero.headline}}</h1>${copySlots(output)
    .filter(({ path }) => path !== 'hero.headline')
    .map(({ path }) => `<div class="box"><div>{{${path}}}</div></div>`)
    .join('')}<a href="{{link}}">{{hero.ctaButton}}</a>{{photo.product}}{{photo.people}}{{photo.detail}}</main>${extra}`,
  drawings: { product: '<svg><title>x</title><path id="lamp" onclick="alert(1)"/></svg>', people: '<svg id="reader"></svg>', detail: '<svg id="glow"></svg>' },
});

async function generatedPage(t) {
  const { fake, request } = await appWithBrief(t, pageReply());
  const { document } = (await request('POST', '/api/documents/landing-page/generate', { inputs: { goal: 'Buy' } })).json;
  const design = (reply) => {
    fake.reply = reply;
    return request('POST', '/api/documents/landing-page/design', {});
  };
  return { fake, request, document, design };
}

test('a design keeps the copy, follows later edits and drops the box around cleared copy', async (t) => {
  const { fake, request, document, design } = await generatedPage(t);
  const { status, json } = await design(designReply(document.output));
  assert.equal(status, 200);
  assert.match(fake.requests.at(-1).body.messages[0].content, /\{\{hero\.headline\}\}\nRest your eyes/);
  assert.deepEqual(json.issues.filter(({ level }) => level !== 'todo'), []);

  const page = json.document;
  page.output.hero.headline = 'A new <headline>';
  page.output.problem.body = '';
  page.link = 'myshop.com';
  const saved = (await request('PUT', '/api/documents/landing-page', page)).json.document;
  const html = buildLandingHtml(saved);
  assert.match(html, /<h1>A new &lt;headline&gt;<\/h1>/);
  assert.match(html, /<a href="https:\/\/myshop\.com">Buy<\/a>/);
  assert.doesNotMatch(html, /\{\{|\0|It hurts|<div class="box"><\/div>/);
  assert.match(html, /script-src 'none'/);
  assert.doesNotMatch(buildLandingHtml({ ...saved, layout: 'simple' }), /class="box"/);

  const again = (await design(designReply(document.output, '<p>Second</p>'))).json.document;
  assert.match(again.designs.sell.html, /Second/);
  assert.doesNotMatch(again.previousDesigns.sell.html, /Second/);
  assert.equal(again.output.hero.headline, 'A new <headline>');
});

test('scripts and outside files are taken out of a design', async (t) => {
  const { document, design } = await generatedPage(t);
  const reply = designReply(
    document.output,
    `<script>alert(1)</script><svg/onload=alert(1)><path fill="url(#a)"/><animate attributeName="href" to="javascript:alert(1)"/></svg>
    <img src="https://evil.example/x.png" onerror='alert(1)'><a href="java&#115;cript:alert(1)">{{hero.ctaButton}}</a><iframe src="//evil.example"></iframe>
    <p style="background:url(https://evil.example/y)">{{hero.headline}}</p><a href="#faq">{{hero.ctaButton}}</a>`,
  );
  reply.css = '@import "https://evil.example/a.css"; b { background: url("https://evil.example/b.png"); fill: url(#a) } @media (width < 600px) { b { content: "\\2713" } }';
  const { html, css } = (await design(reply)).json.document.designs.sell;
  assert.doesNotMatch(html + css, /evil|alert|script|onload|onerror|iframe|animate/i);
  assert.match(html, /url\(#a\)[\s\S]*href="\{\{link\}\}"[\s\S]*href="#faq"/);
  assert.match(css, /width < 600px/);

  reply.css = '</style ><script>alert(1)</script>';
  assert.equal((await design(reply)).status, 502);
});

test('a design is refused if it drops the copy, and words it adds are pointed out', async (t) => {
  const { document, design, request } = await generatedPage(t);
  assert.equal((await design({ ...designReply(document.output), html: '<h1>{{hero.headline}}</h1>' })).status, 502);
  assert.equal((await request('GET', '/api/documents/landing-page')).json.document.designs, null);

  const reply = designReply(document.output, '<p>Rated 4.9 by experts</p><p>[PHOTO: a lamp]</p><text>{{productName}}</text>');
  reply.html = reply.html.replace('{{problem.heading}}', '');
  const { issues } = (await design(reply)).json;
  assert.ok(issues.some(({ level, message }) => level === 'warning' && message.includes('Rated 4.9 by experts')));
  assert.ok(issues.some(({ level, field }) => level === 'error' && field === 'problem.heading'));
  assert.ok(issues.some(({ level, message }) => level === 'todo' && message.includes('[PHOTO: a lamp]')));
});

test('pages saved by older versions still open, and there must be a page to design', async (t) => {
  const { request, document, design } = await generatedPage(t);
  const { designs, previousDesigns, layout, style, options, ...older } = document;
  const plain = (await request('PUT', '/api/documents/landing-page', older)).json;
  assert.deepEqual([plain.document.style, plain.document.options], ['', []]);
  assert.match(buildLandingHtml(older), /Rest your eyes/);
  const from050 = { ...older, style: '', options: [{ style: 'doubts', output: older.output, designs: { sell: designReply(older.output) }, previousDesigns: null, layout: 'sell' }] };
  assert.match((await request('PUT', '/api/documents/landing-page', from050)).json.document.designs.sell.html, /class="box"/);
  const designed = { ...older, design: designReply(document.output), previousDesign: null, layout: 'designed' };
  const upgraded = (await request('PUT', '/api/documents/landing-page', designed)).json.document;
  assert.equal(upgraded.layout, 'sell');
  assert.match(buildLandingHtml(upgraded), /class="box"/);
  const empty = await appWithBrief(t, {});
  assert.equal((await empty.request('POST', '/api/documents/landing-page/design', {})).status, 409);
});

test('GENERATE writes every style, and switching keeps the edits to each', async (t) => {
  const { fake, request } = await appWithBrief(t, cartReply());
  const { json } = await request('POST', '/api/documents/email-cart/generate', { inputs: cartInputs });
  const { document } = json;
  assert.deepEqual(document.options.map(({ style }) => style), ['doubts', 'edited', 'classic']);
  assert.equal(document.style, '', 'the user has not picked one yet');
  assert.equal(new Set(fake.requests.map(({ body }) => body.messages[0].content)).size, 3);
  assert.equal(new Set(fake.requests.map(({ body }) => body.system)).size, 3);

  useVersion(document, 'edited');
  document.output.emails[0].body = 'Join 5,000 happy customers';
  useVersion(document, 'classic');
  assert.doesNotMatch(document.output.emails[0].body, /5,000/);
  const saved = (await request('PUT', '/api/documents/email-cart', document)).json;
  assert.deepEqual(saved.issues, []);
  assert.equal(saved.optionIssues.edited[0].field, 'emails.0.body');
  useVersion(saved.document, 'edited');
  assert.match(saved.document.output.emails[0].body, /5,000/);
});

test('one style that fails does not waste the others', async (t) => {
  const { fake, request } = await appWithBrief(t, cartReply());
  fake.replies = [{ wrong: true }];
  const { status, json } = await request('POST', '/api/documents/email-cart/generate', { inputs: cartInputs });
  assert.equal(status, 200);
  assert.equal(json.document.options.length, 2);
  assert.equal(json.failed.length, 1);
  assert.match(json.failed[0].message, /wrong format/);

  fake.replies = [{}, {}, {}];
  assert.equal((await request('POST', '/api/documents/email-cart/generate', { inputs: cartInputs })).status, 502);
  assert.equal((await request('GET', '/api/documents/email-cart')).json.document.id, json.document.id, 'the old work is untouched');
});

test('each version first opens in a look of its own, one stays plain, and every look fits every version', async (t) => {
  const { fake, document, design } = await generatedPage(t);
  assert.deepEqual(document.options.map(({ layout }) => layout), ['sell', 'brand', 'simple']);
  const before = fake.requests.length;
  const { json } = await design(designReply(document.output));
  assert.equal(fake.requests.length - before, 2);
  assert.deepEqual(Object.keys(json.document.designs), ['sell', 'brand']);
  useVersion(json.document, 'classic');
  assert.doesNotMatch(buildLandingHtml(json.document), /class="box"/);
  assert.match(buildLandingHtml({ ...json.document, layout: 'brand' }), /class="box"/);
});

test('a look is designed with room for copy that only another version has', async (t) => {
  const longer = pageReply();
  longer.solution.bullets.push('Folds flat');
  const { fake, request } = await appWithBrief(t, pageReply());
  fake.replies = [pageReply(), pageReply(), longer];
  await request('POST', '/api/documents/landing-page/generate', { inputs: { goal: 'Buy' } });
  fake.reply = designReply(longer);
  await request('POST', '/api/documents/landing-page/design', {});
  for (const { body } of fake.requests.slice(-2)) {
    assert.match(body.messages[0].content, /bullets\.0\}\}\nAdjusts\n\n\{\{solution\.bullets\.1\}\}\nFolds flat\n\n\{\{benefits/);
  }
});

test('the user\'s own photos replace the drawings, are kept for new pages and never go to Claude', async (t) => {
  const { fake, request, document, design } = await generatedPage(t);
  const { json } = await design(designReply(document.output));
  const drawn = buildLandingHtml(json.document);
  assert.match(drawn, /id="lamp"[\s\S]*id="reader"[\s\S]*id="glow"/);
  assert.doesNotMatch(drawn, /alert|<img/);

  const image = 'data:image/webp;base64,UklGRg==';
  const photos = (await request('PUT', '/api/photos/product', { image })).json;
  assert.deepEqual(photos, { product: image });
  const html = buildLandingHtml(json.document, photos);
  assert.match(html, /<img class="own-photo" src="data:image\/webp;base64,UklGRg==" alt="Example Lamp">/);
  assert.doesNotMatch(html, /id="lamp"/);
  assert.match(html, /id="reader"/);
  assert.match(buildLandingHtml({ ...json.document, layout: 'simple' }, photos), /own-photo" src/);

  await request('POST', '/api/documents/landing-page/generate', { inputs: { goal: 'Buy' } });
  assert.deepEqual((await request('GET', '/api/photos')).json, photos);
  assert.doesNotMatch(JSON.stringify(fake.requests), /UklGRg/);

  for (const bad of ['data:image/svg+xml;base64,PHN2Zz4=', 'https://evil.example/x.png', 'data:image/png;base64,"onerror=', 5, undefined]) {
    assert.equal((await request('PUT', '/api/photos/product', { image: bad })).status, 400, String(bad));
  }
  assert.equal((await request('PUT', '/api/photos/other', { image })).status, 404);
  assert.deepEqual((await request('PUT', '/api/photos/product', { image: '' })).json, {});
});

test('"generate new" tells Claude what was seen and what to change, and keeps the old set', async (t) => {
  const { fake, request } = await appWithBrief(t, cartReply());
  const first = (await request('POST', '/api/documents/email-cart/generate', { inputs: cartInputs })).json.document;
  assert.doesNotMatch(fake.requests[0].body.messages[0].content, /<another_version>/);
  const again = (await request('POST', '/api/documents/email-cart/generate', { inputs: cartInputs, again: true, note: 'Funnier' })).json;
  const prompts = fake.requests.slice(3).map(({ body }) => body.messages[0].content);
  assert.equal(prompts.length, 3);
  for (const prompt of prompts) assert.match(prompt, /<another_version>[\s\S]*Funnier[\s\S]*- Softer light/);
  assert.equal(again.hasPrevious, true);
  assert.equal((await request('POST', '/api/documents/email-cart/restore', {})).json.document.id, first.id);
});

test('new designs are asked to look different, and the ones before them are kept', async (t) => {
  const { fake, document, design, request } = await generatedPage(t);
  await design({ ...designReply(document.output), css: 'h1 { color: #aa3311 }' });
  fake.reply = { ...designReply(document.output), css: 'h1 { color: #113355 }' };
  const { json } = await request('POST', '/api/documents/landing-page/design', { note: 'More playful' });
  assert.match(fake.requests.at(-1).body.messages[0].content, /<another_version>[\s\S]*#aa3311[\s\S]*More playful/);
  assert.match(json.document.previousDesigns.sell.css, /#aa3311/);
});

test('every example is complete, has nothing that must be fixed and saves nothing', async (t) => {
  const request = await startApp(t);
  const withExamples = templates.filter(({ hasExample }) => hasExample);
  assert.equal(withExamples.length, 3);
  for (const { id } of withExamples) {
    const { status, json } = await request('GET', `/api/documents/${id}/example`);
    assert.equal(status, 200, id);
    assert.equal(json.document.options.length, 3, id);
    for (const [style, issues] of Object.entries(json.optionIssues)) {
      assert.deepEqual(issues.filter(({ level }) => level !== 'todo'), [], `${id} ${style}`);
    }
    for (const [look, design] of Object.entries(json.document.designs ?? {})) {
      assert.deepEqual(checkDesign(design, json.document, '').filter(({ level }) => level !== 'todo'), [], look);
    }
    assert.equal((await request('GET', `/api/documents/${id}`)).json.document, null);
  }
});

test('all three pages open', async (t) => {
  const request = await startApp(t);
  for (const page of ['/', '/emails', '/landing', '/ui.js', '/landing-html.js', '/versions.js']) {
    assert.equal((await request('GET', page)).status, 200, page);
  }
});
