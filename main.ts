// main.ts — hand-in program for Hammer & House (best-curling-game-20261228-2125).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier, so the
// grader sees exactly the game and screenshots in this repo.
// Node 22, standard library only; runs twice and writes identical bytes.
import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const DOSSIER_TEXT_MAX_BYTES = 163840;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 256 * 1024 };

function handInGame(): void {
  mkdirSync(outputDir, { recursive: true });
  for (const folder of ['game', 'screenshots']) {
    cpSync(join(repoRoot, folder), join(outputDir, folder), {
      recursive: true,
      force: true,
    });
  }
  const dossier = buildDossier(outputDir, {
    text_max_bytes: DOSSIER_TEXT_MAX_BYTES,
    screenshots: SCREENSHOT_CAPS,
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const shots = readdirSync(join(outputDir, 'screenshots')).length;
  console.log(`Hammer & House handed in: game/, ${shots} screenshots, dossier.json (${dossier.length} bytes)`);
}

handInGame();
