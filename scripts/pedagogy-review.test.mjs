import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSheet, buildRows, splitRow } from './pedagogy-review-sheet.mjs';
import { parseSheet, validate, readSheet, mergeSheets, defaultAddenda } from './pedagogy-review-read.mjs';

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

// Plan 012 G2b (2026-12-03): 53 -> 56 and 47 -> 50, ST-W-048 to 050 approved by the owner (recorded in an addendum).
test('the sheet has 56 statement rows plus the ask rows, all decision cells empty', () => {
  const { statements, asks } = buildRows();
  assert.equal(statements.length, 56);
  assert.equal(statements.filter((s) => s.id.startsWith('ST-W-')).length, 50);
  assert.equal(statements.filter((s) => s.id.startsWith('ST-X-')).length, 6);
  assert.ok(asks.length >= 11);
  const { rows } = parseSheet(renderSheet());
  assert.equal(rows.length, 56 + asks.length);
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

// Plan 012 G2b (2026-12-03): statements approved after the sheet was filled are read from an addendum; the filled
// sheet is never regenerated or edited.
const ADD = (ids, date = '2026-12-04') => {
  const L = ['# addendum', '', `Date: ${date}`, '', '| id | words | node | pages | responses | leads-to | decision | new wording | reviewer |', '|---|---|---|---|---|---|---|---|---|'];
  for (const s of buildRows().statements.filter((x) => ids.includes(x.id))) L.push(`| ${[s.id, s.words, s.node, s.pages, s.responses, s.leads].join(' | ')} | approve |  | Owner |`);
  return L.join('\n') + '\n';
};
test('addenda: the filled sheet and its addenda are read together, each row dated by its own file', () => {
  const ids = buildRows().statements.map((s) => s.id), late = ids.slice(-2);
  const main = fill(renderSheet(), () => ['approve', '']).split('\n').filter((l) => !late.some((id) => l.startsWith(`| ${id} `))).join('\n');
  assert.throws(() => validate(parseSheet(main)), new RegExp(`${late[0]}: store row is missing`));
  const o = validate(mergeSheets([parseSheet(main), parseSheet(ADD(late))]));
  assert.equal(o.rows.find((r) => r.id === late[0]).date, '2026-12-04');
  assert.equal(o.rows.find((r) => r.id === late[0]).reviewer, 'Owner');
  assert.equal(o.rows.find((r) => r.id === ids[0]).date, '2026-12-03');
  // a row in both, and an addendum with no date line, are rejected
  assert.throws(() => validate(mergeSheets([parseSheet(fill(renderSheet(), () => ['approve', ''])), parseSheet(ADD(late))])), new RegExp(`${late[0]}: row appears twice`));
  assert.throws(() => validate(mergeSheets([parseSheet(main), parseSheet(ADD(late).replace('Date: 2026-12-04', 'Date: '))])), /date line is missing/);
  // through readSheet and the command line, writing only to a temporary directory
  const d = tmp(), sheet = path.join(d, 's.md'), add = path.join(d, 'a.md'), out = path.join(d, 'o.json');
  writeFileSync(sheet, main); writeFileSync(add, ADD(late));
  assert.equal(readSheet(sheet, out, 'wildfire', [add]).rows.length, o.rows.length);
  const r = spawnSync('node', [path.join(DIR, 'pedagogy-review-read.mjs'), '--addendum', add, sheet, path.join(d, 'o2.json')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(path.join(d, 'o2.json'), 'utf8'), readFileSync(out, 'utf8'));
});
// Plan 012 G13b (2026-12-03): a later decision on a decided row, from a file that names the earlier one in `Revises:`.
test('revisions: a file with a Revises line decides a row again, the earlier decision kept in previous', () => {
  const ids = buildRows().statements.map((s) => s.id), late = ids.slice(-2);
  const main = fill(renderSheet(), () => ['approve', '']).split('\n').filter((l) => !late.some((id) => l.startsWith(`| ${id} `))).join('\n');
  const add = { ...parseSheet(ADD(late, '2026-12-04')), file: 'a.md' };
  const rev = (date, revises) => ({ ...parseSheet((revises ? `Revises: ${revises}\n` : '') + ADD([late[0]], date).replace('| approve |  | Owner |', '| drop |  | Owner |')), file: 'r.md' });
  const o = validate(mergeSheets([{ ...parseSheet(main), file: 's.md' }, add, rev('2026-12-05', 'a.md')]));
  const row = o.rows.find((r) => r.id === late[0]);
  assert.equal(row.decision, 'drop');
  assert.equal(row.date, '2026-12-05');
  assert.deepEqual(row.previous, [{ decision: 'approve', new_wording: null, reviewer: 'Owner', date: '2026-12-04' }]);
  assert.equal(o.rows.find((r) => r.id === late[1]).previous, undefined);
  assert.throws(() => validate(mergeSheets([{ ...parseSheet(main), file: 's.md' }, add, rev('2026-12-05', null)])), new RegExp(`${late[0]}: row appears twice`));
  assert.throws(() => validate(mergeSheets([{ ...parseSheet(main), file: 's.md' }, add, rev('2026-12-05', 'other.md')])), new RegExp(`${late[0]}: row appears twice`));
  assert.throws(() => validate(mergeSheets([{ ...parseSheet(main), file: 's.md' }, add, rev('2026-12-01', 'a.md')])), new RegExp(`${late[0]}: a revision is dated before the decision it revises`));
  // the repository: ST-W-048 dropped after its approval, the approval kept
  const w = JSON.parse(readFileSync(path.join(DIR, '..', 'docs', 'pedagogy', 'store', 'approved-statements.json'), 'utf8')).rows.find((r) => r.id === 'ST-W-048');
  assert.equal(w.decision, 'drop');
  assert.deepEqual(w.previous.map((p) => p.decision), ['approve']);
});
// Plan 012 G5c (2026-12-03): a revisions file may revise a row of the filled sheet itself (no reader change needed).
test('revisions: a Revises line naming the filled sheet decides one of its rows again', () => {
  const first = buildRows().statements[0].id;
  const main = { ...parseSheet(fill(renderSheet(), () => ['approve', ''])), file: 's.md' };
  const rev = (revises) => ({ ...parseSheet(`Revises: ${revises}\n` + ADD([first], '2026-12-03').replace('| approve |  | Owner |', '| drop |  | Owner |')), file: 'r.md' });
  const row = validate(mergeSheets([main, rev('s.md')])).rows.find((r) => r.id === first);
  assert.equal(row.decision, 'drop');
  assert.deepEqual(row.previous.map((p) => p.decision), ['approve']);
  assert.throws(() => validate(mergeSheets([main, rev('other.md')])), new RegExp(`${first}: row appears twice`));
  // the repository: ST-W-023 and ST-W-029, approved in the filled sheet on 2026-12-01, retired on 2026-12-03
  const rows = JSON.parse(readFileSync(path.join(DIR, '..', 'docs', 'pedagogy', 'store', 'approved-statements.json'), 'utf8')).rows;
  for (const id of ['ST-W-023', 'ST-W-029']) {
    const w = rows.find((r) => r.id === id);
    assert.deepEqual([w.decision, w.date, w.previous], ['drop', '2026-12-03', [{ decision: 'approve', new_wording: null, reviewer: 'Chad Dorsey', date: '2026-12-01' }]], id);
  }
});
test('addenda: the repository sheet and its addenda give the committed approved-statements files', () => {
  // Plan 012 G13b (2026-12-03): + the revisions files (ST-W-048 dropped, ST-F-032 edited), read after the additions.
  // Plan 012 G5c (2026-12-03): + wildfire-statements-revisions-2026-12-03b.md (ST-W-023 and ST-W-029 dropped; it revises
  // rows of the filled sheet itself).
  assert.deepEqual(defaultAddenda('wildfire').map((f) => path.basename(f)), ['wildfire-statements-additions-2026-12-03.md', 'wildfire-statements-revisions-2026-12-03.md', 'wildfire-statements-revisions-2026-12-03b.md']);
  // Plan 015 A2c (2026-12-05): + flood-statements-additions-2026-12-05.md (ST-F-033 to ST-F-041), read before the revisions.
  // Unit G3a (owner, 2026-12-08, hand-over item 1; was ['flood-statements-additions-2026-12-03.md',
  // 'flood-statements-additions-2026-12-05.md', 'flood-statements-revisions-2026-12-03.md']): + flood-statements-additions-2026-12-07.md
  // (ST-F-043, ST-F-044), read before the revisions.
  assert.deepEqual(defaultAddenda('flood').map((f) => path.basename(f)), ['flood-statements-additions-2026-12-03.md', 'flood-statements-additions-2026-12-05.md', 'flood-statements-additions-2026-12-07.md', 'flood-statements-revisions-2026-12-03.md']);
  const review = path.join(DIR, '..', 'docs', 'pedagogy', 'review'), store = path.join(DIR, '..', 'docs', 'pedagogy', 'store');
  for (const [mod, sheet, file] of [['wildfire', 'wildfire-statements.md', 'approved-statements.json'], ['flood', 'flood-statements.md', 'approved-statements-flood.json']]) {
    const d = tmp(), out = path.join(d, 'o.json');
    readSheet(path.join(review, sheet), out, mod, defaultAddenda(mod));
    assert.equal(readFileSync(out, 'utf8'), readFileSync(path.join(store, file), 'utf8'), mod);
  }
});
