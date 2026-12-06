#!/usr/bin/env node
// Plan 015 units C0b / C1: extract the 66 coded questions' answers (final and every saved version, WITH TEXT) to the
// data side. Student-level output, written ONLY to /Users/chaddorsey/hazbot-data/flood/analysis/c1-text/raw-answers.jsonl.
// Prints only counts. Run from the repository root: node tools/flood-data/c1-prepare.mjs
// Same SQL assembly as run.sh (cohort.sql + events-cte.sql + the file, full-line comments stripped) but jsonl output.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = '/Users/chaddorsey/hazbot-data/flood';
const OUT = join(ROOT, 'analysis/c1-text');
mkdirSync(OUT, { recursive: true });

export function runSql(file, fmt = 'jsonl') {
  const sql = [readFileSync(join(here, 'cohort.sql'), 'utf8'), readFileSync(join(here, 'events-cte.sql'), 'utf8'), '', readFileSync(join(here, file), 'utf8')]
    .join('\n').split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
  const r = spawnSync('cc-data', ['query', '--dataset', 'l=learn.concord.org/flood-2517-completers', '--dataset', 'a=learn.concord.org/flood-2517-completers-answers',
    '--allow-dir', ROOT, '--format', fmt, sql], { env: { ...process.env, CC_DATA_ROOT: ROOT }, maxBuffer: 2 ** 31 - 1, encoding: 'utf8' });
  if (r.status !== 0 || /^\{"error"/.test(r.stdout)) { console.error('cc-data failed (message withheld: it may echo data)'); process.exit(1); }
  return r.stdout;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = runSql('c1-answers.sql');
  writeFileSync(join(OUT, 'raw-answers.jsonl'), out);
  const rows = out.split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const by = {};
  for (const r of rows) by[`${r.src} ${r.question_type}`] = (by[`${r.src} ${r.question_type}`] || 0) + 1;
  console.log(`rows ${rows.length}; ${Object.entries(by).sort().map(([k, v]) => `${k}: ${v}`).join('; ')}`);
  console.log(`students ${new Set(rows.map((r) => r.student_id)).size}; questions ${new Set(rows.map((r) => r.question_id)).size}; null t ${rows.filter((r) => !r.t).length}`);
}
