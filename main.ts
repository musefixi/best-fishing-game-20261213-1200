// Penyerahan entry "Senja di Dermaga Bintang" untuk make.fun.
// Menyalin game/ dan screenshots/ ke direktori output, lalu menulis
// dossier.json memakai buildDossier dari vendor kit.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });

for (const part of ['game', 'screenshots']) {
  cpSync(join(repoDir, part), join(outputDir, part), { recursive: true });
  console.log(`tersalin: ${part}/ -> ${join(outputDir, part)}`);
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`dossier.json tertulis (${dossier.length} byte) di ${outputDir}`);
