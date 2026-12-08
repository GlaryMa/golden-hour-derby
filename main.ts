// GOLDEN HOUR DERBY — hand-in program for the make.fun soccer bounty.
//
// What it does, in plain terms:
//   - works out where the repository lives (the folder holding this file),
//   - decides where the hand-in goes (the grader's /output, unless
//     MAKEFUN_OUTPUT_DIR says otherwise),
//   - copies the playable game and its four screenshots there,
//   - asks the kit's buildDossier to inventory those files,
//   - saves that inventory beside them as dossier.json.
//
// The grader re-runs buildDossier on the handed-in files with the same
// limits and expects the same dossier back byte for byte. The limits
// below are the competition's own: 160 KiB of source text, at most 4
// screenshots of at most 256 KiB each, game/ holding at most 993 files
// and 48 MiB in total, no path longer than 1000 bytes.
//
// To try it outside the grader:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const gameSource = join(repoRoot, "game");
const shotsSource = join(repoRoot, "screenshots");

mkdirSync(outputRoot, { recursive: true });
cpSync(gameSource, join(outputRoot, "game"), { recursive: true });
cpSync(shotsSource, join(outputRoot, "screenshots"), { recursive: true });

const dossier = buildDossier(outputRoot, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

const dossierPath = join(outputRoot, "dossier.json");
writeFileSync(dossierPath, dossier);
console.log(`dossier.json: ${dossier.length} bytes written to ${dossierPath}`);
