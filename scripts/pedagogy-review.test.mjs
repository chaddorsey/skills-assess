import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSheet, buildRows, splitRow } from './pedagogy-review-sheet.mjs';
import { parseSheet, validate, readSheet } from './pedagogy-review-read.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const tmp = () => mkdtempSync(path.join(os.tmpdir(), 'review-'));
// Fill every row (decision, then reviewer) of a generated sheet; `fn(id, i)` gives [decision, newWording].
function fill(sheet, fn, date = '2026-12-03') {
  let i = 0;
  return sheet.replace('Date: \n', `Date: ${date}\n`).split('\n').map((line) => {
    if (!line.startsWith('| ') || line.startsWith('| id ')) return line;
    const [dec, nw] = fn(splitRow(line)[0], i++);
    return line.replace(/\|  \|  \|  \|$/, `| ${dec} | ${nw} | Test Reviewer |`);
  }).join('\n');
}

test('the generator is byte-identical on two runs, also through the command line', () => {
  assert.equal(renderSheet(), renderSheet());
  const d = tmp(), a = path.join(d, 'a.md'), b = path.join(d, 'b', 'b.md');
  for (const p of [a, b]) assert.equal(spawnSync('node', [path.join(DIR, 'pedagogy-review-sheet.mjs'), p], { encoding: 'utf8' }).status, 0);
  assert.equal(readFileSync(a, 'utf8'), readFileSync(b, 'utf8'));
  assert.equal(readFileSync(a, 'utf8'), renderSheet());
  assert.ok(!readFileSync(a, 'utf8').includes('\r'));
});

test('the sheet has 53 statement rows plus the ask rows, all decision cells empty', () => {
  const { statements, asks } = buildRows();
  assert.equal(statements.length, 53);
  assert.equal(statements.filter((s) => s.id.startsWith('ST-W-')).length, 47);
  assert.equal(statements.filter((s) => s.id.startsWith('ST-X-')).length, 6);
  assert.ok(asks.length >= 11);
  const { rows } = parseSheet(renderSheet());
  assert.equal(rows.length, 53 + asks.length);
  assert.ok(rows.every((r) => r.decision === '' && r.newWording === '' && r.reviewer === ''));
});

test('wording with pipes and newlines survives a round trip', () => {
  const s = renderSheet({ statements: [{ id: 'ST-W-001', words: 'a | b\nc \\ d', node: 'n', pages: 'p', responses: 'r', leads: 'none' }], asks: [] });
  assert.equal(parseSheet(s).rows[0].original, 'a | b\nc \\ d');
});

test('the reader rejects the fresh sheet and names the first blank row', () => {
  const first = buildRows().statements[0].id;
  assert.throws(() => validate(parseSheet(renderSheet())), new RegExp(`^Error: ${first}: decision is blank`));
  const d = tmp(), sheet = path.join(d, 's.md'), out = path.join(d, 'o.json');
  spawnSync('node', [path.join(DIR, 'pedagogy-review-sheet.mjs'), sheet]);
  const r = spawnSync('node', [path.join(DIR, 'pedagogy-review-read.mjs'), sheet, out], { encoding: 'utf8' });
  assert.notEqual(r.status, 0);
  assert.ok(r.stderr.includes(first));
  assert.equal(existsSync(out), false);
});

test('a fully filled sheet is accepted and written with decision, edit, reviewer and date', () => {
  const d = tmp(), sheet = path.join(d, 's.md'), out = path.join(d, 'sub', 'approved.json');
  const filled = fill(renderSheet(), (id, i) => (i === 1 ? ['edit', 'New wording \\| here'] : i === 2 ? ['drop', ''] : ['approve', '']));
  writeFileSync(sheet, filled);
  const o = readSheet(sheet, out);
  const text = readFileSync(out, 'utf8');
  assert.ok(text.endsWith('\n'));
  const j = JSON.parse(text);
  assert.equal(j.rows.length, o.rows.length);
  const ids = j.rows.map((r) => r.id);
  assert.deepEqual(ids, [...ids].sort());
  const { statements } = buildRows();
  const e = j.rows.find((r) => r.id === statements[1].id);
  assert.equal(e.decision, 'edit'); assert.equal(e.new_wording, 'New wording | here');
  assert.equal(e.original, statements[1].words); assert.equal(e.reviewer, 'Test Reviewer'); assert.equal(e.date, '2026-12-03');
  assert.equal(j.rows.find((r) => r.id === statements[2].id).decision, 'drop');
  assert.equal(readFileSync(out, 'utf8'), text);
});

test('a blank cell, an unknown decision, an edit with no wording, no reviewer, no date and unknown or missing rows are rejected', () => {
  const base = renderSheet(), ids = [...buildRows().statements, ...buildRows().asks].map((r) => r.id);
  const ok = (id, i) => ['approve', ''];
  assert.doesNotThrow(() => validate(parseSheet(fill(base, ok))));
  assert.throws(() => validate(parseSheet(fill(base, (id, i) => (i === 4 ? ['', ''] : ok())))), new RegExp(`${ids[4]}: decision is blank`));
  assert.throws(() => validate(parseSheet(fill(base, (id, i) => (i === 3 ? ['maybe', ''] : ok())))), new RegExp(`${ids[3]}: decision "maybe"`));
  assert.throws(() => validate(parseSheet(fill(base, (id, i) => (i === 5 ? ['edit', ''] : ok())))), new RegExp(`${ids[5]}: .*no new wording`));
  assert.throws(() => validate(parseSheet(fill(base, ok).replace('| Test Reviewer |', '|  |'))), new RegExp(`${ids[0]}: reviewer is missing`));
  assert.throws(() => validate(parseSheet(fill(base, ok, ''))), /date line is missing/);
  const lines = fill(base, ok).split('\n');
  assert.throws(() => validate(parseSheet(lines.filter((l) => !l.startsWith(`| ${ids[7]} `)).join('\n'))), new RegExp(`${ids[7]}: store row is missing`));
  assert.throws(() => validate(parseSheet(fill(base, ok).replace(`| ${ids[8]} |`, '| ST-W-999 |'))), /ST-W-999: row id is not in the stores/);
});
