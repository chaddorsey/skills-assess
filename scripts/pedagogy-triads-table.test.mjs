// Plan 018, unit FT1: the generated triad table (packages/contracts/src/statements/triads.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { SIMS, tableRows } from './pedagogy-triads.mjs';
import { DEFAULT_OUT, TABLES, buildTriads, run } from './pedagogy-triads-table.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const doc = (sim) => JSON.parse(read(SIMS[sim].triads));
const table = (sim) => tableRows(read(SIMS[sim].table));

// The committed file's rows, read back: { const name -> rows }.
function committed() {
  const text = readFileSync(DEFAULT_OUT, 'utf8');
  const out = {};
  for (const m of text.matchAll(/export const (\w+): readonly TriadRow\[\] = \[\n([\s\S]*?)\n\];/g)) {
    out[m[1]] = m[2].split('\n').map((line) => {
      const r = /^ {2}\{ id: ("[^"]+"), kind: ("[^"]+"), target: ("[^"]+"), retired: (true|false), signs: \[(.*)\] \},$/.exec(line);
      assert.ok(r, `unparsed line: ${line}`);
      const signs = [...r[5].matchAll(/\{ ref: ("[^"]+"), stance: ("[^"]+"), proposed: (true|false) \}/g)].map((s) => ({ ref: JSON.parse(s[1]), stance: JSON.parse(s[2]), proposed: s[3] === 'true' }));
      return { id: JSON.parse(r[1]), kind: JSON.parse(r[2]), target: JSON.parse(r[3]), retired: r[4] === 'true', signs };
    });
  }
  return out;
}

test('two runs write identical bytes, and the committed file is what the generator writes now', () => {
  const d = mkdtempSync(path.join(tmpdir(), 'triads-table-'));
  run(path.join(d, 'a.ts'));
  run(path.join(d, 'b.ts'));
  const a = readFileSync(path.join(d, 'a.ts'));
  assert.deepEqual(a, readFileSync(path.join(d, 'b.ts')));
  assert.ok(!a.includes('\r'));
  assert.deepEqual(a, readFileSync(DEFAULT_OUT));
});

test('the committed tables equal the authored stores: every triad in file order, its target, kind, retired mark and signs in order', () => {
  const file = committed();
  assert.deepEqual(Object.keys(file), TABLES.map((t) => t.name));
  for (const { sim, name } of TABLES) {
    const want = doc(sim).triads.map((t) => ({
      id: t.id,
      kind: t.kind,
      target: t.target.statement,
      retired: Boolean(t.retired),
      signs: t.positions.map((p) => ({ ref: p.proposed ? p.proposal : p.statement, stance: p.stance, proposed: p.proposed === true })),
    }));
    assert.deepEqual(file[name], want, name);
  }
  // As of 2026-12-06: 21 wildfire triads (TR-W-19 retired), 17 flood triads; TR-F-03 as plan 018 FT1's spec poses it.
  assert.equal(file.WILDFIRE_TRIADS.length, 21);
  assert.equal(file.FLOOD_TRIADS.length, 17);
  assert.deepEqual(file.WILDFIRE_TRIADS.filter((t) => t.retired).map((t) => t.id), ['TR-W-19']);
  assert.deepEqual(file.FLOOD_TRIADS.find((t) => t.id === 'TR-F-03'), {
    id: 'TR-F-03', kind: 'interaction', target: 'ST-F-008', retired: false,
    signs: [{ ref: 'ST-F-008', stance: 'target', proposed: false }, { ref: 'ST-F-005', stance: 'against', proposed: false }, { ref: 'ST-F-006', stance: 'against', proposed: false }],
  });
  // The flood triads that hold a proposal sign (refused by the poser until FT2's answer T4).
  assert.deepEqual(file.FLOOD_TRIADS.filter((t) => t.signs.some((s) => s.proposed)).map((t) => t.id), ['TR-F-01', 'TR-F-04', 'TR-F-17', 'TR-F-08', 'TR-F-10', 'TR-F-13']);
});

test('no wording is carried: the file holds no statement-table words', () => {
  const text = readFileSync(DEFAULT_OUT, 'utf8');
  for (const { sim } of TABLES) for (const row of table(sim).values()) assert.ok(!text.includes(JSON.stringify(row.words)), `${row.id}'s words`);
});

test('fails, naming the triad, on a statement not in the table, an unknown proposal or stance', () => {
  const t = table('flooding-model');
  const base = doc('flooding-model');
  const one = (pos) => ({ ...base, triads: [{ id: 'TR-X', kind: 'two-rivals', target: { statement: 'ST-F-008' }, positions: [pos] }] });
  assert.throws(() => buildTriads(one({ statement: 'ST-F-999', proposed: false, stance: 'against' }), t), /TR-X sign 1: ST-F-999 is not in the approved statement table/);
  assert.throws(() => buildTriads(one({ proposal: 'PROP-NONE', proposed: true, stance: 'against' }), t), /TR-X sign 1: proposal PROP-NONE is not in the file's proposals/);
  assert.throws(() => buildTriads(one({ statement: 'ST-F-005', proposed: false, stance: 'sideways' }), t), /TR-X sign 1: stance sideways/);
  assert.throws(() => buildTriads({ ...base, triads: [{ id: 'TR-Y', kind: 'two-rivals', target: { statement: 'ST-F-999' }, positions: [] }] }, t), /TR-Y: target ST-F-999/);
});

// ---- Plan 023, unit EC6: Evolution Readiness's triad table (triads-evo.ts) ---------------------------------------------
test('evo: triads-evo.ts is what the generator writes (two runs, identical bytes) and equals triads-evo.json; triads.ts is unchanged by it', async () => {
  const { EVO_TRIADS } = await import('./pedagogy-triads.mjs');
  const { EVO_OUT, buildEvo, renderEvo, checkEvoCommitted } = await import('./pedagogy-triads-table.mjs');
  const d = mkdtempSync(path.join(tmpdir(), 'triads-table-evo-'));
  run(path.join(d, 'a.ts'));
  run(path.join(d, 'b.ts'));
  const a = readFileSync(path.join(d, 'a.evo.ts'), 'utf8');
  assert.equal(a, readFileSync(path.join(d, 'b.evo.ts'), 'utf8'));
  assert.equal(a, readFileSync(EVO_OUT, 'utf8'));
  assert.deepEqual(readFileSync(path.join(d, 'a.ts')), readFileSync(DEFAULT_OUT));
  assert.deepEqual(checkEvoCommitted(), []);
  // Plan 028, unit AP (was: PROPOSED, NOT APPROVED (plan 023 D3)): every triad approved by the owner.
  assert.match(a, /every triad APPROVED by the owner/);
  const doc = JSON.parse(read(EVO_TRIADS.triads));
  const rows = buildEvo();
  assert.deepEqual(rows, doc.triads.map((t) => ({
    id: t.id, kind: t.kind, target: t.target.statement, retired: false,
    signs: t.positions.map((p) => ({ ref: p.proposed ? p.proposal : p.statement, stance: p.stance, proposed: p.proposed === true })),
  })));
  assert.equal(rows.length, 26);
  assert.ok(rows.every((r) => /^TR-E-\d{2}$/.test(r.id) && /^ST-E-\d{3}$/.test(r.target)));
  // Plan 028, unit AP (was: the one proposal sign, TR-E-07's rival PROP-E-R1): PROP-E-R1 is entered as ST-E-051, so
  // no sign holds a proposal.
  assert.deepEqual(rows.flatMap((r) => r.signs.filter((s) => s.proposed).map((s) => `${r.id} ${s.ref}`)), []);
  assert.deepEqual(rows.find((r) => r.id === 'TR-E-07').signs.map((s) => s.ref), ['ST-E-010', 'ST-E-051', 'ST-E-011']);
  assert.equal(renderEvo(rows, true), a);
});

test('evo: an approved triad, a sign outside the ST-E table and a stale committed table are refused', async () => {
  const { EVO_TRIADS } = await import('./pedagogy-triads.mjs');
  const { buildEvo, checkEvoCommitted } = await import('./pedagogy-triads-table.mjs');
  const swap = (f) => (file) => {
    if (file !== EVO_TRIADS.triads) return read(file);
    const doc = JSON.parse(read(file));
    f(doc);
    return JSON.stringify(doc);
  };
  // Plan 028, unit AP (was: approved true threw): approved without the owner's mark throws.
  assert.throws(() => buildEvo(swap((d) => { delete d.triads[0].approvedBy; })), /evo triad TR-E-01: "approved" is not false, nor true with the owner's mark/);
  assert.throws(() => buildEvo(swap((d) => { d.triads[0].positions[1].statement = 'ST-F-001'; })), /evo triad TR-E-01 sign 2: ST-F-001 is not in the approved statement table/);
  assert.match(checkEvoCommitted(swap((d) => { d.triads.pop(); })).join('\n'), /triads-evo\.ts differs from what the generator writes/);
});
