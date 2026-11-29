// Yest Budget — competition entrypoint (Node 22, standard library only).
// Copies the static offline site in app/ and the verified browser renders in
// screenshots/ into the output directory, then builds dossier.json via the
// unchanged kit library in vendor/makefun-frontend.ts.
//
// Run locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const appDest = join(outDir, 'app');
const shotsDest = join(outDir, 'screenshots');

mkdirSync(outDir, { recursive: true });
rmSync(appDest, { recursive: true, force: true });
rmSync(shotsDest, { recursive: true, force: true });

cpSync(join(repoRoot, 'app'), appDest, { recursive: true });
mkdirSync(shotsDest, { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), shotsDest, { recursive: true });
}

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`Yest Budget dossier built cleanly in ${outDir} (${dossier.length} bytes).`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: failed to write dossier.json: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
