import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { AppError } from './errors.js';
import { checkSavedCampaign, exampleCampaign, findPart, parseCampaign, startCampaign } from './campaign.js';
import { designPage } from './design.js';
import { checkDocument, exampleDocument, findSaved, isStale, parseDocument, readDocument, startDocument } from './documents.js';
import { generate, prepare, runAll } from './generate.js';
import { buildEmailSchedule, scheduleWarnings } from './schedule.js';
import { listTemplates } from './templates/index.js';
import { addDesigns, replaceAds } from '../public/versions.js';

const checksFile = fileURLToPath(new URL('./checks.js', import.meta.url));

const briefResponse = (brief) => ({
  brief,
  emailSchedule: brief ? buildEmailSchedule(brief.dates) : [],
  warnings: brief ? scheduleWarnings(brief.dates) : [],
});

export function createApp({ store, campaigns, documents, photos, claude, publicDir, samplesFile, exampleFile, examplesDir }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '6mb' }));

  // Says whether a key is set, never what it is.
  app.get('/api/health', (req, res) => {
    res.json({ ok: true, apiKeySet: claude.configured, model: claude.model });
  });

  // Which pages already have something made for them, for the ticks in the menu.
  app.get('/api/progress', async (req, res) => {
    const made = async (ids) => {
      const saved = await Promise.all(ids.map((id) => readDocument(documents(id), findSaved(id))));
      return saved.some((record) => record?.document);
    };
    const emails = listTemplates(await store.read()).filter(({ page }) => page === 'email').map(({ id }) => id);
    res.json({
      campaign: Boolean((await campaigns.read())?.current),
      emails: await made(emails),
      landing: await made(['landing-page']),
    });
  });

  app.get('/api/brief', async (req, res) => {
    res.json(briefResponse(await store.read()));
  });

  app.put('/api/brief', async (req, res) => {
    res.json(briefResponse(await store.save(req.body)));
  });

  app.get('/api/samples', async (req, res) => {
    res.json(JSON.parse(await fs.readFile(samplesFile, 'utf8')));
  });

  app.get('/api/templates', async (req, res) => {
    res.json(listTemplates(await store.read()));
  });

  // The plan from the Campaign Workspace, but only if it is for the product now in the brief.
  const currentPlan = async (brief) => {
    const campaign = (await campaigns.read())?.current;
    return brief && campaign?.productName === brief.product.name ? campaign.output.emailOverview : [];
  };

  // Shows the finished prompt without calling Claude, so it costs nothing.
  app.post('/api/preview', async (req, res) => {
    const { templateId, style, inputs } = req.body ?? {};
    const brief = await store.read();
    const { system, prompt } = prepare({ templateId, style, inputs, brief, plan: await currentPlan(brief) });
    res.json({ system, prompt });
  });

  app.post('/api/generate', async (req, res) => {
    const { templateId, inputs } = req.body ?? {};
    const brief = await store.read();
    res.json(await generate({ claude, templateId, inputs, brief, plan: await currentPlan(brief) }));
  });

  // What the user typed next to a "generate new" button.
  const noteFrom = (body) => (typeof body?.note === 'string' ? body.note.trim().slice(0, 500) : '');

  const campaignResponse = async (record) => {
    if (!record?.current) return { campaign: null, issues: [], hasPrevious: false };
    return {
      campaign: record.current,
      issues: checkSavedCampaign(record.current.output, await store.read()),
      hasPrevious: Boolean(record.previous),
    };
  };

  app.get('/api/campaign', async (req, res) => {
    res.json(await campaignResponse(await campaigns.read()));
  });

  // Writes a new campaign from the saved brief. The one it replaces is kept as "previous".
  app.post('/api/campaign/generate', async (req, res) => {
    const brief = await store.read();
    const result = await generate({ claude, templateId: 'campaign-workspace', brief });
    res.json(await campaignResponse(await campaigns.replace(startCampaign(result, brief))));
  });

  // Writes new Meta or Google ads and leaves the rest of the campaign alone. `:part` is a template id.
  app.post('/api/campaign/new/:part', async (req, res) => {
    const template = findPart(req.params.part);
    const brief = await store.read();
    const campaign = (await campaigns.read())?.current;
    if (!campaign || !brief) throw new AppError(409, 'Generate a campaign first.');
    const again = { note: noteFrom(req.body), seen: template.seen(campaign.output), strategy: campaign.output.strategy };
    const { output } = await generate({ claude, templateId: template.id, brief, again });
    // Edits made while Claude was writing are kept.
    const latest = (await campaigns.read()).current;
    replaceAds(latest, template.part, output[template.part]);
    res.json(await campaignResponse(await campaigns.edit({ ...latest, id: campaign.id })));
  });

  // Saves the marketer's edits and runs the checks again.
  app.put('/api/campaign', async (req, res) => {
    res.json(await campaignResponse(await campaigns.edit(parseCampaign(req.body))));
  });

  app.post('/api/campaign/restore', async (req, res) => {
    res.json(await campaignResponse(await campaigns.restore()));
  });

  // A finished example, so the page can be tried without a key. It is never saved.
  app.get('/api/example', async (req, res) => {
    res.json(exampleCampaign(JSON.parse(await fs.readFile(exampleFile, 'utf8'))));
  });

  // The Email Generator and Landing Page Generator. Each kind of email and the landing page
  // is saved on its own, so writing a newsletter never replaces the abandoned cart emails.
  const documentResponse = async (id, failed = []) => {
    const saved = await readDocument(documents(id), findSaved(id));
    if (!saved) return { document: null, issues: [], optionIssues: {}, hasPrevious: false, stale: false, failed };
    const brief = await store.read();
    return { ...saved, ...checkDocument(saved.document, brief), stale: isStale(saved.document, brief), failed };
  };

  app.get('/api/documents/:id', async (req, res) => {
    res.json(await documentResponse(req.params.id));
  });

  // Writes every style at once, one paid request each, so the user can compare and pick. With
  // `again`, each style is told what the user has already seen and what they want to change.
  app.post('/api/documents/:id/generate', async (req, res) => {
    const template = findSaved(req.params.id);
    const brief = await store.read();
    const request = { claude, templateId: template.id, inputs: req.body?.inputs, brief, plan: await currentPlan(brief) };
    const seen = req.body?.again ? (await readDocument(documents(template.id), template))?.document : null;
    const again = (style) => {
      if (!req.body?.again) return undefined;
      const last = seen?.options.find((option) => option.style === style) ?? seen;
      return { note: noteFrom(req.body), seen: last ? template.seen(last.output) : [] };
    };
    prepare(request); // Finds missing answers before anything is paid for.
    const { done, failed } = await runAll(
      template.styles.map(({ id, name }) => ({ id, name, run: () => generate({ ...request, style: id, again: again(id) }) })),
    );
    await documents(template.id).replace(startDocument(done, brief));
    res.json(await documentResponse(template.id, failed));
  });

  // Draws the two visual looks. Edits made while Claude was working are kept.
  app.post('/api/documents/landing-page/design', async (req, res) => {
    const versions = documents('landing-page');
    const template = findSaved('landing-page');
    const page = (await readDocument(versions, template))?.document;
    const brief = await store.read();
    if (!page || !brief) throw new AppError(409, 'Generate the page first, then design it.');
    const { designs, failed } = await designPage(claude, page, brief, noteFrom(req.body));
    const latest = (await readDocument(versions, template)).document;
    addDesigns(latest, designs);
    await versions.edit({ ...latest, id: page.id });
    res.json(await documentResponse('landing-page', failed));
  });

  app.get('/api/photos', async (req, res) => {
    res.json(await photos.read());
  });

  // An empty image takes the photo away.
  app.put('/api/photos/:spot', async (req, res) => {
    res.json(await photos.save(req.params.spot, req.body?.image));
  });

  app.put('/api/documents/:id', async (req, res) => {
    const template = findSaved(req.params.id);
    await documents(template.id).edit(parseDocument(template, req.body));
    res.json(await documentResponse(template.id));
  });

  app.post('/api/documents/:id/restore', async (req, res) => {
    const { id } = findSaved(req.params.id);
    await documents(id).restore();
    res.json(await documentResponse(id));
  });

  // The ready-made examples all use the sample brief from the campaign example.
  app.get('/api/documents/:id/example', async (req, res) => {
    const template = findSaved(req.params.id);
    if (!template.hasExample) throw new AppError(404, 'There is no example for this one yet.');
    const { brief } = JSON.parse(await fs.readFile(exampleFile, 'utf8'));
    const example = JSON.parse(await fs.readFile(path.join(examplesDir, `${template.id}.json`), 'utf8'));
    res.json(exampleDocument(template, example, brief));
  });

  // The browser uses the same character counter as the server.
  app.get('/checks.js', (req, res) => {
    res.sendFile(checksFile);
  });

  app.use('/api', () => {
    throw new AppError(404, 'That address does not exist.');
  });
  app.use(express.static(publicDir, { extensions: ['html'] }));

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof AppError) {
      return res.status(error.status).json({ error: error.message, fields: error.fields ?? {} });
    }
    if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
      return res.status(error.status).json({ error: 'The server could not read that request.', fields: {} });
    }
    console.error(error);
    res.status(500).json({ error: 'Something went wrong on the server.', fields: {} });
  });

  return app;
}
