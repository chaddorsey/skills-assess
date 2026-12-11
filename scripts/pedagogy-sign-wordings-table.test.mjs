// Plan 012, G13c: the generated sign-wording table (packages/contracts/src/statements/sign-wordings.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { SIMS, firstPersonIn, tableRows } from './pedagogy-triads.mjs';
import { DEFAULT_OUT, TABLES, build, buildSignWordings, render, run } from './pedagogy-sign-wordings-table.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const doc = (sim) => JSON.parse(read(SIMS[sim].triads));
const table = (sim) => tableRows(read(SIMS[sim].table));
// The committed file's rows, read back: { const name -> { statement id -> words } }.
function committed() {
  const text = readFileSync(DEFAULT_OUT, 'utf8');
  const out = {};
  for (const m of text.matchAll(/export const (\w+): Readonly<Record<string, string>> = \{([^}]*)\};/g)) {
    out[m[1]] = Object.fromEntries([...m[2].matchAll(/^ {2}("ST-[^"]+"): ("(?:[^"\\]|\\.)*"),$/gm)].map((x) => [JSON.parse(x[1]), JSON.parse(x[2])]));
  }
  return out;
}

test('two runs write identical bytes, and the committed file is what the generator writes now', () => {
  const d = mkdtempSync(path.join(tmpdir(), 'sign-wordings-'));
  run(path.join(d, 'a.ts'));
  run(path.join(d, 'b.ts'));
  const a = readFileSync(path.join(d, 'a.ts'));
  assert.deepEqual(a, readFileSync(path.join(d, 'b.ts')));
  assert.ok(!a.includes('\r'));
  assert.deepEqual(a, readFileSync(DEFAULT_OUT));
});

test('the committed tables agree with the authored data: exactly the approved sign wordings of statements', () => {
  const file = committed();
  assert.deepEqual(Object.keys(file), TABLES.map((t) => t.name));
  for (const { sim, name } of TABLES) {
    const want = Object.fromEntries(
      doc(sim).signWordings.filter((w) => w.approved === true && w.for.startsWith('ST-')).map((w) => [w.for, w.words]),
    );
    assert.deepEqual(file[name], want, name);
  }
  // As of 2026-12-03 (G13d): twelve wildfire (six, then the owner's "3) accept the wordings." added ST-W-002, 005, 004, 030, 042 and ST-X-001),
  // seven flood (five, then ST-F-018 and ST-F-025); SW-F-R1 became PROP-F-R1's own wording, so it is no sign wording.
  assert.deepEqual(Object.keys(file.WILDFIRE_SIGN_WORDINGS), ['ST-W-002', 'ST-W-003', 'ST-W-004', 'ST-W-005', 'ST-W-009', 'ST-W-010', 'ST-W-030', 'ST-W-040', 'ST-W-041', 'ST-W-042', 'ST-W-043', 'ST-X-001']);
  assert.deepEqual(Object.keys(file.FLOOD_SIGN_WORDINGS), ['ST-F-002', 'ST-F-007', 'ST-F-018', 'ST-F-021', 'ST-F-024', 'ST-F-025', 'ST-F-029']);
});

test("every id is in its simulation's approved statement table; no wording is in the first person or equal to the card wording", () => {
  const file = committed();
  for (const { sim, name } of TABLES) {
    const t = table(sim);
    for (const [id, words] of Object.entries(file[name])) {
      assert.ok(t.has(id), `${name} ${id} is not in ${SIMS[sim].table}`);
      assert.deepEqual(firstPersonIn(words), [], `${name} ${id}`);
      assert.notEqual(words, t.get(id).words, `${name} ${id}`);
    }
  }
});

test('only approved entries enter; a proposed one never does', () => {
  const d = doc('wildfire-model');
  const sw = d.signWordings.find((w) => w.id === 'SW-W-003');
  sw.approved = false;
  sw.status = 'PROPOSED, NOT APPROVED';
  const rows = buildSignWordings(d, table('wildfire-model'));
  assert.ok(!rows.some((r) => r.id === 'ST-W-003'));
  assert.equal(rows.length, 11); // wildfire's 12 approved sign wordings (G13d: 6 + 6), less the one made proposed
});

test('the generator fails on bad data: an unknown statement, the first person, the card wording, no approval record, a duplicate', () => {
  const t = table('wildfire-model');
  const bad = (edit, re) => {
    const d = doc('wildfire-model');
    edit(d.signWordings.find((w) => w.id === 'SW-W-003'), d);
    assert.throws(() => buildSignWordings(d, t), re);
  };
  bad((w) => (w.for = 'ST-W-999'), /SW-W-003: ST-W-999 is not in the approved statement table/);
  bad((w) => (w.for = 'ST-W-048'), /ST-W-048 is not in the approved statement table/); // withdrawn (G13b)
  bad((w) => (w.words = 'Where I put the spark does not matter.'), /first person \(I\)/);
  bad((w) => (w.words = 'Our spark does not matter.'), /first person \(Our\)/);
  // (every card wording with a sign wording is in the first person, so the test borrows a statement that is not)
  bad((w) => ((w.for = 'ST-W-012'), (w.words = t.get('ST-W-012').words)), /identical to ST-W-012's card wording/);
  bad((w) => delete w.approval, /approved but has no approval record/);
  bad((w, d) => d.signWordings.push({ ...w, id: 'SW-W-003b' }), /a second approved sign wording for ST-W-003/);
});

test('the rows the generator builds today render to the committed file', () => {
  assert.equal(render(build()), readFileSync(DEFAULT_OUT, 'utf8'));
});

// ---- Plan 023, unit EC6: Evolution Readiness's sign wordings (sign-wordings-evo.ts) ------------------------------------
test('evo: sign-wordings-evo.ts is what the generator writes (two runs, identical bytes); sign-wordings.ts is unchanged by it', async () => {
  const { EVO_TRIADS } = await import('./pedagogy-triads.mjs');
  const { EVO_OUT, buildEvo, renderEvo, checkEvoCommitted } = await import('./pedagogy-sign-wordings-table.mjs');
  const d = mkdtempSync(path.join(tmpdir(), 'sign-wordings-evo-'));
  run(path.join(d, 'a.ts'));
  run(path.join(d, 'b.ts'));
  const a = readFileSync(path.join(d, 'a.evo.ts'), 'utf8');
  assert.equal(a, readFileSync(path.join(d, 'b.evo.ts'), 'utf8'));
  assert.equal(a, readFileSync(EVO_OUT, 'utf8'));
  assert.deepEqual(readFileSync(path.join(d, 'a.ts')), readFileSync(DEFAULT_OUT));
  assert.deepEqual(checkEvoCommitted(), []);
  // Plan 028, unit AP (was: PROPOSED, NOT APPROVED, every sign wording in the table): the owner approved SW-E-030, 035,
  // 039 and 043; SW-E-036 restates ST-E-036's OLD wording (the owner edited the statement), so it stays proposed and,
  // once any is approved, the table holds only the approved ones.
  assert.match(a, /only the sign wordings the owner APPROVED/);
  const rows = buildEvo();
  assert.equal(renderEvo(rows, true), a);
  const doc = JSON.parse(read(EVO_TRIADS.triads));
  assert.deepEqual(rows.map((r) => [r.id, r.words, r.from]), doc.signWordings.filter((w) => w.approved === true).map((w) => [w.for, w.words, w.id]));
  assert.deepEqual(rows.map((r) => r.id), ['ST-E-030', 'ST-E-035', 'ST-E-039', 'ST-E-043']);
  // Plan 028, unit AP2 (named edit; was: SW-E-036 present, approved false): the owner rejected it in round 2; it is
  // withdrawn (triads-evo.json withdrawnSignWordings) and in no table.
  assert.equal(doc.signWordings.find((w) => w.id === 'SW-E-036'), undefined);
  assert.equal(doc.withdrawnSignWordings.find((w) => w.id === 'SW-E-036').approved, false);
  const cards = tableRows(read(EVO_TRIADS.table));
  for (const r of rows) {
    assert.deepEqual(firstPersonIn(r.words), [], r.id);
    assert.notEqual(r.words, cards.get(r.id).words);
    assert.ok(r.words.split(/\s+/).length <= 25 && r.words.length <= 118, r.id);
  }
});

test('evo: an approved entry, the first person, the card wording, a statement outside the table and a second wording are refused', async () => {
  const { EVO_TRIADS } = await import('./pedagogy-triads.mjs');
  const { buildEvoSignWordings } = await import('./pedagogy-sign-wordings-table.mjs');
  const cards = tableRows(read(EVO_TRIADS.table));
  const w = (over = {}) => ({ id: 'SW-E-030', for: 'ST-E-030', words: 'When a rabbit eats grass, that grass is gone.', approved: false, ...over });
  assert.deepEqual(buildEvoSignWordings({ signWordings: [w()] }, cards), [{ id: 'ST-E-030', words: 'When a rabbit eats grass, that grass is gone.', from: 'SW-E-030' }]);
  // Plan 028, unit AP (was: any approved entry threw): an approved entry needs the owner's mark; with it, only the
  // approved entries are in the table.
  assert.throws(() => buildEvoSignWordings({ signWordings: [w({ approved: true })] }, cards), /SW-E-030: "approved" is not false, nor true with the owner's mark/);
  const mark = { sheet: 'docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md', answer: 'row SW-E-030: approve' };
  assert.deepEqual(buildEvoSignWordings({ signWordings: [w({ approved: true, approvedBy: mark }), w({ id: 'SW-E-035', for: 'ST-E-035', words: 'Grass is not all alike.' })] }, cards).map((r) => r.from), ['SW-E-030']);
  assert.throws(() => buildEvoSignWordings({ signWordings: [w({ words: 'When my rabbit eats, the grass is gone.' })] }, cards), /first person \(my\)/);
  assert.throws(() => buildEvoSignWordings({ signWordings: [w({ words: cards.get('ST-E-030').words })] }, cards), /identical to ST-E-030's card wording/);
  assert.throws(() => buildEvoSignWordings({ signWordings: [w({ for: 'ST-F-002' })] }, cards), /ST-F-002 is not in the statement table/);
  assert.throws(() => buildEvoSignWordings({ signWordings: [w(), w({ id: 'SW-E-A1' })] }, cards), /a second sign wording for ST-E-030/);
  // A sign wording for a proposal is not a statement's: left out.
  assert.deepEqual(buildEvoSignWordings({ signWordings: [w({ for: 'PROP-E-R1' })] }, cards), []);
});
