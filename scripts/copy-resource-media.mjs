#!/usr/bin/env node
// Plan 019, unit R2 (docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md, "R2"; plan 018's amendment
// "(owner: flood's module pictures for internal testing; the held flood cards built)"; docs/completion/019-R1.md, "The
// owner on pictures"): copy the module pictures the orchestrator downloaded for INTERNAL TESTING ONLY into the folder
// the dev server serves, so the resource cards can show them with `pictures=1`.
//
//   node scripts/copy-resource-media.mjs                 copy from ~/hazbot-data (or $HAZBOT_DATA)
//   node scripts/copy-resource-media.mjs --from <dir>    copy from <dir>/{wildfire,flood}-media
//   node scripts/copy-resource-media.mjs --check         copy nothing; exit 1 if a listed file is missing at the source
//
// Source: <from>/wildfire-media/manifest.tsv and <from>/flood-media/manifest.tsv (tab-separated: id, file, kind, URL,
// and for flood the fetch status and type). Each listed file that exists beside its manifest is copied, byte for byte,
// to apps/activity/public/resource-media/<wildfire|flood>/<file>. Nothing is fetched (no network); the source folders
// are only read.
//
// The target folder is GITIGNORED (.gitignore, "apps/activity/public/resource-media"), and the production build drops
// it (apps/activity/vite.config.ts, plugin "no-resource-media-in-build"): the pictures' licences are not established
// (except CI-a2p5-22294, the module's own water-table diagram), so no picture file is ever committed or shipped. A
// card whose file is missing renders its words only (features/resources.ts).
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const TARGET = 'apps/activity/public/resource-media';
// Source folder name -> target sub-folder (the `src` prefix the resource tables use).
export const SETS = [
  ['wildfire-media', 'wildfire'],
  ['flood-media', 'flood'],
];

// The manifest's rows: { id, file, kind } (further columns ignored). Blank lines are skipped.
export function parseManifest(text) {
  return text
    .split('\n')
    .map((l) => l.replace(/\r$/, ''))
    .filter((l) => l.trim() !== '')
    .map((l) => {
      const [id, file, kind] = l.split('\t');
      return { id, file, kind };
    });
}

// Copies (or, with check, only looks). Returns { copied, missing } with paths relative to the source folder.
export function copyMedia({ from, root = ROOT, check = false }) {
  const copied = [];
  const missing = [];
  for (const [dir, sub] of SETS) {
    const src = path.join(from, dir);
    const manifest = path.join(src, 'manifest.tsv');
    if (!existsSync(manifest)) {
      missing.push(`${dir}/manifest.tsv`);
      continue;
    }
    for (const row of parseManifest(readFileSync(manifest, 'utf8'))) {
      if (!row.file || row.file.includes('/') || row.file.includes('..')) {
        missing.push(`${dir}/${row.file} (not a plain file name)`);
        continue;
      }
      const file = path.join(src, row.file);
      if (!existsSync(file)) {
        missing.push(`${dir}/${row.file}`);
        continue;
      }
      if (!check) {
        const out = path.join(root, TARGET, sub);
        mkdirSync(out, { recursive: true });
        copyFileSync(file, path.join(out, row.file));
      }
      copied.push(`${dir}/${row.file}`);
    }
  }
  return { copied, missing };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const i = args.indexOf('--from');
  const from = i >= 0 ? args[i + 1] : process.env.HAZBOT_DATA ?? path.join(homedir(), 'hazbot-data');
  const check = args.includes('--check');
  const { copied, missing } = copyMedia({ from, check });
  console.log(`${check ? 'found' : 'copied'} ${copied.length} file(s)${check ? '' : ` into ${TARGET}`}; missing ${missing.length}`);
  for (const m of missing) console.log(`  missing: ${m}`);
  process.exit(check && missing.length > 0 ? 1 : 0);
}
