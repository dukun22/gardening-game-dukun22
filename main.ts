// Kebun Warisan — entrypoint: hand the game in.
// Copies game/ and screenshots/ from this repository into /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with buildDossier from vendor/makefun-game.ts. Node 22, standard library
// only, no network, deterministic: two runs write the same bytes.
//
// The grader forbids removing, renaming or chmodding /output itself, so
// this program clears only the entries INSIDE it, never the directory.
// The repository is handed to the grader read-only, so copies land
// read-only (0444/0555); they are chmodded 0644/0755 so the second run
// can still clear them and any user can read them.

import { chmodSync, cpSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Make a tree writable first: a previous run's read-only copies must still
// be removable, and the grader reads the output as another user.
function makeWritableRecursive(p: string): void {
  const st = lstatSync(p);
  if (st.isDirectory()) {
    for (const entry of readdirSync(p)) makeWritableRecursive(join(p, entry));
    chmodSync(p, 0o755);
  } else {
    chmodSync(p, 0o644);
  }
}

// Clear only the entries INSIDE dir. Never rmSync(dir) itself.
function clearDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    makeWritableRecursive(p);
    rmSync(p, { recursive: true, force: true });
  }
}

function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
  makeWritableRecursive(dest);
}

function main(): void {
  // Start from a clean output directory so a stale file can never leak in.
  clearDir(outDir);
  copyTree(join(repoRoot, 'game'), join(outDir, 'game'));
  copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  // A one-line receipt on stdout; the grader reads /output, not this.
  console.log(`Kebun Warisan handed in: ${dossier.length} byte dossier`);
}

main();
