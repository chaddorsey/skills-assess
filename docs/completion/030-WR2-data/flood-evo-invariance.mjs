#!/usr/bin/env node
// Plan 030 WR2: the proof that the intro-triad check's results for flood (geo-flood-678) and Evolution Readiness
// (evolution-readiness-000) did not change when WR2 changed the check for wildfire (IT4 tightened to the page's zone
// count, IT11/IT12 read against the page's own targets and prescribed settings, a wildfire page-run table for IT13).
// Prints JSON: for each of the two curricula,
//   - `committed`: checkIntroRows + checkSurfaces + checkIntroStatements on the committed rows (the errors, verbatim);
//   - `table`: the generated rows (introTableRows, introStatementRows) of the curriculum;
//   - `sheet`: the curriculum's section of the generated review sheet (renderIntroSheet);
//   - `search`: the search script's markdown for the curriculum's intro-scope pages;
//   - `exhaustive`: every three-sign row of the curriculum's statements with a computable reader plus its intro-only
//     statements, on every activity of its page order, checked by checkIntroRows (errors verbatim);
// and the sha1 of each part. Run from the repo root, before and after the change, and compare:
//   node docs/completion/030-WR2-data/flood-evo-invariance.mjs > <out>.json
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { loadIntroContext, checkIntroRows, checkSurfaces, checkIntroStatements, readIntroFile, introTableRows, introStatementRows, renderIntroSheet, activityOf, scopePagesOf } from '../../../scripts/pedagogy-intro-triads.mjs';
import { readerStatus } from '../../../scripts/pedagogy/reader-status.mjs';

const sha = (x) => createHash('sha1').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex');
const doc = readIntroFile();
const readers = readerStatus();
const out = {};
const sheet = renderIntroSheet(doc);
for (const [cur, sim] of [['geo-flood-678', 'flooding-model'], ['evolution-readiness-000', 'evolution-readiness']]) {
  const entry = doc.curricula[cur];
  const ctx = loadIntroContext(cur, undefined, readers, entry.surfaces ?? {}, entry.statements ?? [], entry.rows);
  const committed = [...checkIntroRows(cur, entry.rows, ctx), ...checkSurfaces(cur, entry.surfaces, ctx), ...checkIntroStatements(cur, entry, ctx)];
  const table = { rows: introTableRows(doc).filter((r) => r.curriculum === cur), statements: introStatementRows(doc).filter((r) => r.curriculum === cur) };
  const m = new RegExp(`\\n## ${cur}\\n[\\s\\S]*?(?=\\n## |$)`).exec(sheet);
  const section = m ? m[0] : '';
  const search = execFileSync('node', ['scripts/pedagogy-intro-triads-search.mjs', '--curriculum', cur, '--pages', scopePagesOf(ctx).join(',')], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const pool = [...new Set([...readers[sim].computable].filter((id) => ctx.table.has(id)).concat([...(ctx.introStatements?.keys() ?? [])]))].sort();
  const activities = [...new Set(ctx.pageOrder.map(activityOf))];
  const exhaustive = [];
  for (const a of activities) for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) for (let k = j + 1; k < pool.length; k++) {
    const signs = [pool[i], pool[j], pool[k]];
    exhaustive.push({ a, signs, errs: checkIntroRows(cur, [{ id: `I${ctx.info.prefix}-99`, activity: a, signs, why: 'probe', status: 'PROPOSED' }], ctx) });
  }
  out[cur] = {
    sha1: { committed: sha(committed), table: sha(table), sheet: sha(section), search: sha(search), exhaustive: sha(exhaustive) },
    counts: { committedErrors: committed.length, tableRows: table.rows.length, pool: pool.length, activities: activities.length, exhaustiveRows: exhaustive.length, exhaustivePassing: exhaustive.filter((r) => r.errs.length === 0).length },
    committed,
  };
}
console.log(JSON.stringify(out, null, 1));
