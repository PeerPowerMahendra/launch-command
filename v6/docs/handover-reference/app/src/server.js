import { createApp } from './app.js';
import { createBriefStore } from './brief.js';
import { createClaude } from './claude.js';
import { config } from './config.js';
import { createDocumentStores } from './documents.js';
import { createPhotoStore } from './photos.js';
import { createVersionStore } from './versions.js';

const claude = createClaude({ model: config.model });
const app = createApp({
  store: createBriefStore(config.briefFile),
  campaigns: createVersionStore(config.campaignFile),
  documents: createDocumentStores(config.documentsDir),
  photos: createPhotoStore(config.photosFile),
  claude,
  publicDir: config.publicDir,
  samplesFile: config.samplesFile,
  exampleFile: config.exampleFile,
  examplesDir: config.examplesDir,
});

app.listen(config.port, config.host, (error) => {
  if (error) {
    console.error(
      error.code === 'EADDRINUSE'
        ? `Port ${config.port} is already in use. Close the other program or set PORT in .env.`
        : error.message,
    );
    process.exit(1);
  }
  console.log(`Launch Command is running at http://localhost:${config.port}`);
  console.log(claude.configured ? 'API key: set' : 'API key: not set. GENERATE will not work yet.');
});
