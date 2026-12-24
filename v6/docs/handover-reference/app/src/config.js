import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export const config = {
  port: Number(process.env.PORT || 3000),
  // There is no login yet, so by default only this computer can reach the server.
  host: process.env.HOST || '127.0.0.1',
  model: process.env.CLAUDE_MODEL || 'claude-opus-5-6',
  publicDir: path.join(root, 'public'),
  samplesFile: path.join(root, 'samples', 'briefs.json'),
  exampleFile: path.join(root, 'samples', 'example-campaign.json'),
  examplesDir: path.join(root, 'samples', 'examples'),
  documentsDir: process.env.DOCUMENTS_DIR || path.join(root, 'data'),
  campaignFile: process.env.CAMPAIGN_FILE || path.join(root, 'data', 'campaign.json'),
  photosFile: process.env.PHOTOS_FILE || path.join(root, 'data', 'photos.json'),
  briefFile: process.env.BRIEF_FILE || path.join(root, 'data', 'brief.json'),
};
