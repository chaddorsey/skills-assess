#!/usr/bin/env node
// Plan 007, T0: read the filled review sheet.
//   node scripts/pedagogy-review-read.mjs [--module flood] [--addendum <file>]... [sheet] [out]
// Defaults: docs/pedagogy/review/wildfire-statements.md and docs/pedagogy/store/approved-statements.json.
// With --module flood: docs/pedagogy/review/flood-statements.md -> docs/pedagogy/store/approved-statements-flood.json (a separate file).
// Exits 1 with a message naming the first offending row id; writes nothing unless every row is valid.
//
// Addenda (plan 012, G2b, 2026-12-03). A statement the owner approves after the sheet was filled is
// recorded in an addendum: a file in the sheet's own format (a `Date:` line and a statement table with
// the same columns) holding only the new rows, so the filled sheet is never regenerated or edited.
// With no sheet argument the reader reads the default sheet and every default addendum of the module,
// `docs/pedagogy/review/<module>-statements-additions-*.md` in name order; with a sheet argument it
// reads only that sheet and the files named by `--addendum`. Each row takes the date of the file it is
// in. Validation is over the rows of all files together: every store row exactly once, each with its
// original wording, a decision and a reviewer.
//
// Revisions (plan 012, G13b, 2026-12-03). A later decision on a row already decided (the owner withdrawing
// or rewording an approved statement) is recorded in a revisions file,
// `docs/pedagogy/review/<module>-statements-revisions-*.md`, read after the addenda (name order), in the same
// format plus a line `Revises: <file name>` for each earlier file whose rows it decides again. A row whose id
// an earlier file already gave is accepted only from a file that names that earlier file in a `Revises:` line,
// and only with a date on or after the earlier row's; the later row is the decision, and the earlier ones are
// kept in the output row's `previous` list (oldest first), so no decision is erased. Without a `Revises:` line
// a second row for an id is still rejected ("row appears twice").
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, STORE } from './pedagogy/lib.mjs';
import { NO_ASK, buildRows, splitRow, defaultSheet, parseModuleArgs } from './pedagogy-review-sheet.mjs';

export const DEFAULT_OUT = path.join(STORE, 'approved-statements.json');
export const DEFAULT_OUT_FLOOD = path.join(STORE, 'approved-statements-flood.json');
// Plan 023, unit EC2: the owner's decisions on Evolution Readiness's sheet (`--module evo`) go to a file of their own.
export const DEFAULT_OUT_EVO = path.join(STORE, 'approved-statements-evo.json');
export const defaultOut = (mod = 'wildfire') => (mod === 'flood' ? DEFAULT_OUT_FLOOD : mod === 'evo' ? DEFAULT_OUT_EVO : DEFAULT_OUT);
export const DECISIONS = ['approve', 'edit', 'drop'];
export const REVIEW_DIR = path.join(ROOT, 'docs', 'pedagogy', 'review');
// The default addenda of a module, in name order (none is an empty list).
// Revisions files follow the addenda: additions first, then revisions, each group in name order.
export function defaultAddenda(mod = 'wildfire', dir = REVIEW_DIR) {
  const of = (kind) => readdirSync(dir).filter((f) => new RegExp(`^${mod}-statements-${kind}-.+\\.md$`).test(f)).sort().map((f) => path.join(dir, f));
  return [...of('additions'), ...of('revisions')];
}

// Sheet text -> { date, revises, rows: [{ id, original, decision, newWording, reviewer }] } in sheet order.
// `revises` lists the file names given on `Revises:` lines (none in a filled sheet or an addendum).
export function parseSheet(text) {
  const rows = [], revises = []; let date = null;
  for (const line of text.split('\n')) {
    const d = /^Date:(.*)$/.exec(line);
    if (d) { date = d[1].trim(); continue; }
    const rv = /^Revises:(.*)$/.exec(line);
    if (rv) { revises.push(rv[1].trim()); continue; }
    if (!line.startsWith('|')) continue;
    const c = splitRow(line);
    if (c[0] === 'id' || /^-+$/.test(c[0])) continue;
    if (c.length < 6) throw new Error(`malformed row: ${line.slice(0, 60)}`);
    const n = c.length;
    rows.push({ id: c[0], original: c[1], decision: c[n - 3], newWording: c[n - 2], reviewer: c[n - 1] });
  }
  return { date, revises, rows };
}

// Parsed sheets (the filled sheet first, then its addenda) -> one parsed sheet whose rows each carry
// the date of their own file, the file's name (`file`, when the parsed sheet has one) and the files it
// revises. A file with rows and no date line leaves its rows dated null, which `validate` rejects.
export function mergeSheets(parsed) {
  return {
    date: parsed[0]?.date ?? null,
    rows: parsed.flatMap((p, i) => p.rows.map((r) => ({ ...r, date: p.date || null, file: p.file ?? `#${i}`, revises: p.revises || [] }))),
  };
}

// Throws an Error naming the first offending row id. Returns the output object when valid.
export function validate(parsed, mod = 'wildfire') {
  const { statements, asks } = buildRows(mod);
  const claims = new Map(statements.map((s) => [s.id, s.claim]));
  const expected = new Map([...statements, ...asks].map((r) => [r.id, r.words]));
  const dateOf = (r) => ('date' in r ? r.date : parsed.date);
  // id -> the rows deciding it, oldest first; a later row is accepted only from a file that revises the earlier one's
  const decided = new Map();
  for (const r of parsed.rows) {
    if (!expected.has(r.id)) throw new Error(`${r.id}: row id is not in the stores`);
    const before = decided.get(r.id);
    if (before) {
      const last = before[before.length - 1];
      if (!last.file || last.file === r.file || !(r.revises || []).includes(last.file)) throw new Error(`${r.id}: row appears twice`);
      if (!dateOf(r) || !dateOf(last) || dateOf(r) < dateOf(last)) throw new Error(`${r.id}: a revision is dated before the decision it revises`);
      before.push(r);
    } else decided.set(r.id, [r]);
  }
  for (const id of expected.keys()) if (!decided.has(id)) throw new Error(`${id}: store row is missing from the sheet`);
  for (const r of parsed.rows) {
    const want = expected.get(r.id) ?? NO_ASK;
    if (r.original !== want.trim()) throw new Error(`${r.id}: original wording in the sheet differs from the store`);
    if (r.decision === '') throw new Error(`${r.id}: decision is blank`);
    if (!DECISIONS.includes(r.decision)) throw new Error(`${r.id}: decision "${r.decision}" is not one of ${DECISIONS.join(', ')}`);
    if (r.decision === 'edit' && r.newWording === '') throw new Error(`${r.id}: decision is edit but there is no new wording`);
    if (r.reviewer === '') throw new Error(`${r.id}: reviewer is missing`);
  }
  if (!parsed.date || parsed.rows.some((r) => !dateOf(r))) throw new Error('the date line is missing');
  const decision = (r) => ({ decision: r.decision, new_wording: r.decision === 'edit' ? r.newWording : null, reviewer: r.reviewer, date: dateOf(r) });
  const rows = [...decided.values()].map((rs) => {
    const r = rs[rs.length - 1];
    return {
      id: r.id, decision: r.decision, original: expected.get(r.id) ?? null,
      new_wording: r.decision === 'edit' ? r.newWording : null, reviewer: r.reviewer, date: dateOf(r),
      ...(mod === 'flood' && claims.has(r.id) ? (([k, v]) => ({ [k]: v }))(claims.get(r.id).split(': ')) : {}),
      ...(rs.length > 1 ? { previous: rs.slice(0, -1).map(decision) } : {}),
    };
  }).sort((a, b) => (a.id < b.id ? -1 : 1));
  return { rows };
}

export const render = (o) => JSON.stringify(o, null, 1) + '\n';

export function readSheet(sheet = defaultSheet(), out = DEFAULT_OUT, mod = 'wildfire', addenda = []) {
  const parsed = [sheet, ...addenda].map((f) => ({ ...parseSheet(readFileSync(f, 'utf8')), file: path.basename(f) }));
  const o = validate(addenda.length ? mergeSheets(parsed) : parsed[0], mod);
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, render(o));
  return o;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { mod, rest } = parseModuleArgs(process.argv.slice(2));
    const named = [];
    for (let i = rest.indexOf('--addendum'); i >= 0; i = rest.indexOf('--addendum')) named.push(path.resolve(rest.splice(i, 2)[1]));
    const addenda = rest[0] ? named : [...defaultAddenda(mod), ...named];
    const sheet = path.resolve(rest[0] || defaultSheet(mod)), out = path.resolve(rest[1] || defaultOut(mod));
    const o = readSheet(sheet, out, mod, addenda);
    console.log(`wrote ${out}: ${o.rows.length} rows${addenda.length ? ` (from ${path.relative(ROOT, sheet)} and ${addenda.map((a) => path.relative(ROOT, a)).join(', ')})` : ''}`);
  } catch (e) { console.error(`review sheet rejected: ${e.message}`); process.exit(1); }
}
