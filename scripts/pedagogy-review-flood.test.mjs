// Plan 010, C12: the flood module of the review sheet generator and reader. Tests write only under os.tmpdir().
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSheet, buildRows, splitRow } from './pedagogy-review-sheet.mjs';
import { parseSheet, validate, readSheet } from './pedagogy-review-read.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SHEET = path.join(DIR, 'pedagogy-review-sheet.mjs'), READ = path.join(DIR, 'pedagogy-review-read.mjs');
const tmp = () => mkdtempSync(path.join(os.tmpdir(), 'review-flood-'));
const flood = () => renderSheet(buildRows('flood'), 'flood');
function fill(sheet, fn, date = '2026-12-03') {
  let i = 0;
  return sheet.replace('Date: \n', `Date: ${date}\n`).split('\n').map((line) => {
    if (!line.startsWith('| ') || line.startsWith('| id ')) return line;
    const [dec, nw] = fn(splitRow(line)[0], i++);
    return line.replace(/\|  \|  \|  \|$/, `| ${dec} | ${nw} | Test Reviewer |`);
  }).join('\n');
}

// sha1 of the blank wildfire sheet as `node scripts/pedagogy-review-sheet.mjs <tmp>` writes it. It was
// 7c60bddffe94552dd4eb604b2299607c9adff31c before plan 012 G2b (2026-12-03), which added the rows of ST-W-048, 049 and
// 050 (and the heading count 53 -> 56); with those three rows removed and the count put back, the new sheet gives the old sha1.
// Plan 012 G15b: 9b90959a… -> 87a6baf4…: eight wildfire rows' responses gained "opinion, cannot test" (the owner's
// ruling 10). Ruling 19 (2026-12-04, "only the two, yes.") keeps it on ST-W-046 alone: 87a6baf4… -> c005b15c…;
// checked: deleting ", opinion, cannot test" from the new blank sheet gives 9b90959a… again.
const WILDFIRE_BLANK_SHA1 = 'c005b15c908d6ea248ba29b48a03216cf98ac4b6';

test('the flood generator is byte-identical on two runs, also through the command line', () => {
  assert.equal(flood(), flood());
  const d = tmp(), a = path.join(d, 'a.md'), b = path.join(d, 'b', 'b.md');
  for (const p of [a, b]) assert.equal(spawnSync('node', [SHEET, '--module', 'flood', p], { encoding: 'utf8' }).status, 0);
  assert.equal(readFileSync(a, 'utf8'), readFileSync(b, 'utf8'));
  assert.equal(readFileSync(a, 'utf8'), flood());
  assert.ok(!readFileSync(a, 'utf8').includes('\r'));
});

// Plan 012 G2b (2026-12-03): 31 -> 32, ST-F-032 approved by the owner (recorded in an addendum to the filled sheet).
// Plan 015 A2c (2026-12-05): 32 -> 41, ST-F-033 to ST-F-041 approved by the owner (flood-statements-additions-2026-12-05.md).
// Plan 015 A2d (2026-12-05): 41 -> 40, ST-F-040 held by the owner and taken out of the store (kept under "Held" there).
// Plan 018 unit 015-F2 (2026-12-05): 40 -> 41, ST-F-042 (ST-F-032's reason, Draft A) approved by the owner (row in flood-statements-additions-2026-12-05.md).
// Unit G3a (owner, 2026-12-08, hand-over item 1; was 41 in the title and the three counts): 41 -> 43, ST-F-043 and
// ST-F-044 approved by the owner (rows in flood-statements-additions-2026-12-07.md).
test('the flood sheet has 43 statement rows and the ask rows, all decisions empty, each statement with a claim kind or about label', () => {
  const { statements, asks } = buildRows('flood');
  assert.equal(statements.length, 43);
  assert.ok(statements.every((s) => s.id.startsWith('ST-F-')));
  assert.ok(statements.every((s) => /^(claim|about): [a-z-]+$/.test(s.claim)), 'every statement has claim: <kind> or about: <label>');
  assert.ok(asks.length >= 9);
  assert.ok(asks.every((a) => /^F-A\dP\d-ask-\d+$/.test(a.id)));
  const wild = buildRows().asks.map((a) => a.id);
  assert.ok(asks.every((a) => !wild.includes(a.id)), 'flood ask ids never collide with wildfire ask ids');
  const { rows } = parseSheet(flood());
  assert.equal(rows.length, 43 + asks.length);
  assert.ok(rows.every((r) => r.decision === '' && r.newWording === '' && r.reviewer === ''));
  assert.equal(rows.filter((r) => r.id.startsWith('ST-F-')).length, 43);
});

test('the flood reader rejects the blank sheet naming the first blank row, and writes nothing', () => {
  const first = buildRows('flood').statements[0].id;
  assert.throws(() => validate(parseSheet(flood()), 'flood'), new RegExp(`^Error: ${first}: decision is blank`));
  const d = tmp(), sheet = path.join(d, 's.md'), out = path.join(d, 'o.json');
  assert.equal(spawnSync('node', [SHEET, '--module', 'flood', sheet]).status, 0);
  const r = spawnSync('node', [READ, '--module', 'flood', sheet, out], { encoding: 'utf8' });
  assert.notEqual(r.status, 0);
  assert.ok(r.stderr.includes(first));
  assert.equal(existsSync(out), false);
});

test('a programmatically filled flood sheet is accepted and written, with the claim kind or about label per statement row', () => {
  const d = tmp(), sheet = path.join(d, 's.md'), out = path.join(d, 'sub', 'approved-flood.json');
  writeFileSync(sheet, fill(flood(), (id, i) => (i === 1 ? ['edit', 'New wording \\| here'] : i === 2 ? ['drop', ''] : ['approve', ''])));
  const o = readSheet(sheet, out, 'flood');
  const j = JSON.parse(readFileSync(out, 'utf8'));
  assert.equal(j.rows.length, o.rows.length);
  const { statements, asks } = buildRows('flood');
  assert.equal(j.rows.length, statements.length + asks.length);
  const e = j.rows.find((r) => r.id === statements[1].id);
  assert.equal(e.decision, 'edit'); assert.equal(e.new_wording, 'New wording | here');
  assert.equal(e.reviewer, 'Test Reviewer'); assert.equal(e.date, '2026-12-03');
  for (const s of statements) {
    const r = j.rows.find((x) => x.id === s.id), [k, v] = s.claim.split(': ');
    assert.equal(r[k], v);
  }
  assert.ok(j.rows.filter((r) => r.id.startsWith('F-')).every((r) => !('claim' in r) && !('about' in r)));
});

test('the flood reader applies the same validation as the wildfire reader', () => {
  const base = flood(), ids = [...buildRows('flood').statements, ...buildRows('flood').asks].map((r) => r.id);
  const ok = () => ['approve', ''];
  const v = (t) => validate(parseSheet(t), 'flood');
  assert.doesNotThrow(() => v(fill(base, ok)));
  assert.throws(() => v(fill(base, (id, i) => (i === 4 ? ['maybe', ''] : ok()))), new RegExp(`${ids[4]}: decision "maybe"`));
  assert.throws(() => v(fill(base, (id, i) => (i === 5 ? ['edit', ''] : ok()))), new RegExp(`${ids[5]}: .*no new wording`));
  assert.throws(() => v(fill(base, ok).replace('| Test Reviewer |', '|  |')), new RegExp(`${ids[0]}: reviewer is missing`));
  assert.throws(() => v(fill(base, ok, '')), /date line is missing/);
  assert.throws(() => v(fill(base, ok).replace(`| ${ids[8]} |`, '| ST-F-999 |')), /ST-F-999: row id is not in the stores/);
  const lines = fill(base, ok).split('\n');
  assert.throws(() => v(lines.filter((l) => !l.startsWith(`| ${ids[7]} `)).join('\n')), new RegExp(`${ids[7]}: store row is missing`));
  assert.throws(() => v(fill(base, ok).replace('| The areas next to the river', '| Changed words next to the river')), /ST-F-001: original wording/);
  // a wildfire sheet is not a flood sheet
  assert.throws(() => validate(parseSheet(fill(renderSheet(), ok)), 'flood'), /row id is not in the stores/);
});

test('the wildfire generator output for wildfire is unchanged by the flood module', () => {
  const d = tmp(), p = path.join(d, 'wildfire.md');
  assert.equal(spawnSync('node', [SHEET, p], { encoding: 'utf8' }).status, 0);
  assert.equal(createHash('sha1').update(readFileSync(p)).digest('hex'), WILDFIRE_BLANK_SHA1);
  assert.equal(readFileSync(p, 'utf8'), renderSheet());
});

test('no flood test touches the real wildfire sheet, the wildfire store or the flood store', () => {
  const real = [path.join(DIR, '..', 'docs', 'pedagogy', 'store', 'approved-statements-flood.json')];
  const before = real.map((p) => existsSync(p) && readFileSync(p, 'utf8'));
  const d = tmp();
  writeFileSync(path.join(d, 's.md'), fill(flood(), () => ['approve', '']));
  readSheet(path.join(d, 's.md'), path.join(d, 'o.json'), 'flood');
  assert.deepEqual(real.map((p) => existsSync(p) && readFileSync(p, 'utf8')), before);
});

// Plan 023, unit EC2: `--module evo`: the owner's sheet for Evolution Readiness (ST-E- rows, blank decisions) and its
// reader's own output file.
test('evo: the sheet holds only ST-E- rows, says PROPOSED and names its reader; the reader writes approved-statements-evo.json', async () => {
  const { statements } = buildRows('evo');
  assert.ok(statements.every((s) => s.id.startsWith('ST-E-')));
  const t = renderSheet(buildRows('evo'), 'evo');
  assert.match(t, /^# Evolution Readiness statement review sheet/);
  assert.match(t, /PROPOSED/);
  assert.match(t, /node scripts\/pedagogy-review-read\.mjs --module evo/);
  const r = await import('./pedagogy-review-read.mjs');
  assert.match(r.defaultOut('evo'), /approved-statements-evo\.json$/);
  const s = await import('./pedagogy-review-sheet.mjs');
  assert.match(s.defaultSheet('evo'), /review\/evo-statements\.md$/);
  assert.equal(s.ID_RE.evo.test('ST-E-001'), true);
  assert.equal(s.ID_RE.evo.test('ST-F-001'), false);
});
