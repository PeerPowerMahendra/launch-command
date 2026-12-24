import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { createBriefStore } from '../src/brief.js';
import { createClaude } from '../src/claude.js';
import { config } from '../src/config.js';
import { createDocumentStores } from '../src/documents.js';
import { createPhotoStore } from '../src/photos.js';
import { createVersionStore } from '../src/versions.js';

export const FAKE_KEY = 'sk-test-not-a-real-key';

export const validBrief = () => ({
  product: {
    name: 'Example Lamp',
    category: 'Desk lamp',
    price: '$40',
    offer: '',
    problem: 'Harsh light strains your eyes.',
    mechanism: 'Light that adjusts to the room.',
  },
  tone: 'Calm and clear',
  dates: { launch: '2027-03-15', promotionStart: '2027-03-01' },
});

const listen = (server) =>
  new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`)));

// The events Anthropic's server sends for one text answer.
export const streamed = (text, stopReason = 'end_turn') =>
  [
    {
      type: 'message_start',
      message: {
        id: 'msg_test',
        type: 'message',
        role: 'assistant',
        model: 'claude-test',
        content: [],
        stop_reason: null,
        usage: { input_tokens: 1, output_tokens: 1 },
      },
    },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: stopReason }, usage: { output_tokens: 1 } },
    { type: 'message_stop' },
  ]
    .map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`)
    .join('');

// Stands in for Anthropic's server, so tests are free and need no key.
export async function startFakeClaude(t) {
  const fake = { requests: [], reply: {}, status: 200 };
  const server = http.createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    fake.requests.push({ headers: req.headers, body: JSON.parse(body) });
    const reply = fake.replies?.shift() ?? fake.reply;
    if (fake.status !== 200) {
      res.writeHead(fake.status, { 'Content-Type': 'application/json', 'x-should-retry': 'false' });
      res.end(JSON.stringify({ type: 'error', error: { type: 'api_error', message: `secret detail ${FAKE_KEY}` } }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    res.end(streamed(fake.text ?? JSON.stringify(reply), fake.stopReason));
  });
  fake.url = await listen(server);
  t.after(() => server.close());
  return fake;
}

export async function startApp(t, { fake, apiKey = FAKE_KEY } = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'launch-command-'));
  const store = createBriefStore(path.join(dir, 'brief.json'));
  const campaigns = createVersionStore(path.join(dir, 'campaign.json'));
  const documents = createDocumentStores(dir);
  const photos = createPhotoStore(path.join(dir, 'photos.json'));
  const claude = createClaude({ model: 'claude-test', apiKey: fake ? apiKey : '', baseURL: fake?.url });
  const server = http.createServer(createApp({ ...config, store, campaigns, documents, photos, claude }));
  const url = await listen(server);
  t.after(async () => {
    server.close();
    await fs.rm(dir, { recursive: true });
  });

  return async (method, pathname, body) => {
    const response = await fetch(url + pathname, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    });
    const text = await response.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {}
    return { status: response.status, text, json };
  };
}
