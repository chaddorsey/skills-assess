#!/usr/bin/env node
// Plan 019, unit R2 (docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md, "R2"; plan 018's amendment
// "(owner: flood's module pictures for internal testing; the held flood cards built)"; docs/completion/019-R1.md, "The
// owner on pictures"): copy the module pictures the orchestrator downloaded for INTERNAL TESTING ONLY into the folder
// the dev server serves, so the resource cards can show them with `pictures=1`.
//
// RETIRED AS THE WAY THE APP GETS ITS PICTURES by plan 019, unit AM1 (the plan's amendment "(the owner, 2026-12-11):
// the "About this model" modals"; docs/completion/019-AM1.md). The owner cleared the module's pictures for product use
// (2026-12-08, recorded in plan 020), so the pictures the resource tables reference are now COMMITTED under
// apps/activity/public/resource-media/{flood,wildfire}/, each listed with its source in
// apps/activity/public/resource-media/SOURCES.md; the folder is no longer git-ignored and the production build keeps
// it. Several committed files are re-encoded (smaller) copies, so copying the held originals over them would dirty the
// tree and add files no table names. The command line therefore only CHECKS now: it reports whether each file of the
// held manifests is still present at the source, and copies nothing. To refresh a committed picture, follow its row in
// SOURCES.md (the command that made it). Was: `node scripts/copy-resource-media.mjs` copied every listed file into the
// git-ignored folder. `copyMedia` itself is unchanged (its tests, scripts/copy-resource-media.test.mjs, use a
// throwaway root).
//
//   node scripts/copy-resource-media.mjs                 check ~/hazbot-data (or $HAZBOT_DATA); copy nothing
//   node scripts/copy-resource-media.mjs --from <dir>    check <dir>/{wildfire,flood}-media
//   node scripts/copy-resource-media.mjs --check         the same (kept so older instructions still work)
//
// Source: <from>/wildfire-media/manifest.tsv and <from>/flood-media/manifest.tsv (tab-separated: id, file, kind, URL,
// and for flood the fetch status and type). Nothing is fetched (no network); the source folders are only read.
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
      // `status`: the HTTP status recorded when the orchestrator fetched the file (flood's manifest has it as its fifth
      // column; wildfire's has none, so it is undefined there).
      const [id, file, kind, , status] = l.split('\t');
      return { id, file, kind, status };
    });
}

// Copies (or, with check, only looks). Returns { copied, missing, notFetched } with paths relative to the source folder.
// `notFetched` (2026-12-12): a listed file that is absent AND whose manifest row records a fetch that failed (a status
// other than 200). It was never held, so it is reported but is not "missing": the check does not fail on it. Found on
// main: flood's CI-a5p1-22373, `...Global_Air_Temp_Anomaly.png`, status 403 at the module's host; no resource table
// names it. A file whose row says 200 (or has no status) and is absent IS missing, as before.
export function copyMedia({ from, root = ROOT, check = false }) {
  const copied = [];
  const missing = [];
  const notFetched = [];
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
        if (row.status !== undefined && row.status !== '' && row.status !== '200') notFetched.push(`${dir}/${row.file} (fetch status ${row.status})`);
        else missing.push(`${dir}/${row.file}`);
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
  return { copied, missing, notFetched };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const i = args.indexOf('--from');
  const from = i >= 0 ? args[i + 1] : process.env.HAZBOT_DATA ?? path.join(homedir(), 'hazbot-data');
  // Plan 019, unit AM1: always a check (see the header). Was: `const check = args.includes('--check');`.
  const check = true;
  const { copied, missing, notFetched } = copyMedia({ from, check });
  console.log(`${check ? 'found' : 'copied'} ${copied.length} file(s)${check ? '' : ` into ${TARGET}`}; missing ${missing.length}`);
  for (const m of missing) console.log(`  missing: ${m}`);
  for (const m of notFetched) console.log(`  never fetched (not held, not counted as missing): ${m}`);
  process.exit(check && missing.length > 0 ? 1 : 0);
}
