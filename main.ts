// main.ts — the entrypoint make.fun runs. It copies this repository's game/ and
// screenshots/ into the output directory (the grader's /output, or MAKEFUN_OUTPUT_DIR
// on a laptop) and writes dossier.json, the summary the judge reads, with the kit's
// buildDossier. Two runs of this file must write the same bytes.
//
// Node 22, standard library only. Run it with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps (reference/gate.json). They shape the dossier's bytes and refuse
// the entries the scorer refuses.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy a directory tree one file at a time: a full recursive copy is not dependable
 *  on every filesystem, and a single file copy always is. */
function copyTree(from: string, to: string, root = from): void {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from).sort()) {
    const src = join(from, name);
    const dst = join(to, name);
    const info = statSync(src);
    if (info.isDirectory()) {
      copyTree(src, dst, root);
    } else if (info.isFile()) {
      copyFileSync(src, dst);
    } else {
      throw new Error(`main.ts: ${relative(root, src)} is not a plain file or directory`);
    }
  }
}

mkdirSync(out, { recursive: true });

const gameDir = join(here, 'game');
if (!existsSync(gameDir)) throw new Error('main.ts: game/ is missing beside main.ts');
copyTree(gameDir, join(out, 'game'));

const shotsDir = join(here, 'screenshots');
if (existsSync(shotsDir)) copyTree(shotsDir, join(out, 'screenshots'));

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`main.ts: wrote ${join(out, 'dossier.json')} (${dossier.length} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
