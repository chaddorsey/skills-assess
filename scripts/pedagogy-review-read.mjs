#!/usr/bin/env node
// Plan 007, T0: read the filled review sheet.
//   node scripts/pedagogy-review-read.mjs [sheet] [out]
// Defaults: docs/pedagogy/review/wildfire-statements.md and docs/pedagogy/store/approved-statements.json.
// Exits 1 with a message naming the first offending row id; writes nothing unless every row is valid.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, STORE } from './pedagogy/lib.mjs';
import { DEFAULT_SHEET, NO_ASK, buildRows, splitRow } from './pedagogy-review-sheet.mjs';

export const DEFAULT_OUT = path.join(STORE, 'approved-statements.json');
export const DECISIONS = ['approve', 'edit', 'drop'];

// Sheet text -> { date, rows: [{ id, original, decision, newWording, reviewer }] } in sheet order.
export function parseSheet(text) {
  const rows = []; let date = null;
  for (const line of text.split('\n')) {
    const d = /^Date:(.*)$/.exec(line);
    if (d) { date = d[1].trim(); continue; }
    if (!line.startsWith('|')) continue;
    const c = splitRow(line);
    if (c[0] === 'id' || /^-+$/.test(c[0])) continue;
    if (c.length < 6) throw new Error(`malformed row: ${line.slice(0, 60)}`);
    const n = c.length;
    rows.push({ id: c[0], original: c[1], decision: c[n - 3], newWording: c[n - 2], reviewer: c[n - 1] });
  }
  return { date, rows };
}

// Throws an Error naming the first offending row id. Returns the output object when valid.
export function validate(parsed) {
  const { statements, asks } = buildRows();
  const expected = new Map([...statements, ...asks].map((r) => [r.id, r.words]));
  const seen = new Set();
  for (const r of parsed.rows) {
    if (!expected.has(r.id)) throw new Error(`${r.id}: row id is not in the stores`);
    if (seen.has(r.id)) throw new Error(`${r.id}: row appears twice`);
    seen.add(r.id);
  }
  for (const id of expected.keys()) if (!seen.has(id)) throw new Error(`${id}: store row is missing from the sheet`);
  for (const r of parsed.rows) {
    const want = expected.get(r.id) ?? NO_ASK;
    if (r.original !== want.trim()) throw new Error(`${r.id}: original wording in the sheet differs from the store`);
    if (r.decision === '') throw new Error(`${r.id}: decision is blank`);
    if (!DECISIONS.includes(r.decision)) throw new Error(`${r.id}: decision "${r.decision}" is not one of ${DECISIONS.join(', ')}`);
    if (r.decision === 'edit' && r.newWording === '') throw new Error(`${r.id}: decision is edit but there is no new wording`);
    if (r.reviewer === '') throw new Error(`${r.id}: reviewer is missing`);
  }
  if (!parsed.date) throw new Error('the date line is missing');
  const rows = parsed.rows.map((r) => ({
    id: r.id, decision: r.decision, original: expected.get(r.id) ?? null,
    new_wording: r.decision === 'edit' ? r.newWording : null, reviewer: r.reviewer, date: parsed.date,
  })).sort((a, b) => (a.id < b.id ? -1 : 1));
  return { rows };
}

export const render = (o) => JSON.stringify(o, null, 1) + '\n';

export function readSheet(sheet = DEFAULT_SHEET, out = DEFAULT_OUT) {
  const o = validate(parseSheet(readFileSync(sheet, 'utf8')));
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, render(o));
  return o;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1] === fileURLToPath(import.meta.url)) {
  const sheet = path.resolve(process.argv[2] || DEFAULT_SHEET), out = path.resolve(process.argv[3] || DEFAULT_OUT);
  try { const o = readSheet(sheet, out); console.log(`wrote ${out}: ${o.rows.length} rows`); }
  catch (e) { console.error(`review sheet rejected: ${e.message}`); process.exit(1); }
}
