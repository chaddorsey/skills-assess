// Plan 012, G6/G7: the generated claims-map table (packages/contracts/src/claims/claim-map.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { DEFAULT_OUT, TABLES, build, buildMap, checkCommitted, inputsOf, revealOf, run } from './pedagogy-claims-map-table.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const json = (f) => JSON.parse(read(f));

test('two runs write identical bytes, and the committed file is what the generator writes now', () => {
  const d = mkdtempSync(path.join(tmpdir(), 'claim-map-'));
  run(path.join(d, 'a.ts'));
  run(path.join(d, 'b.ts'));
  const a = readFileSync(path.join(d, 'a.ts'));
  assert.deepEqual(a, readFileSync(path.join(d, 'b.ts')));
  assert.ok(!a.includes('\r'));
  assert.deepEqual(a, readFileSync(DEFAULT_OUT));
  assert.deepEqual(checkCommitted(), []);
});

test('one record per claim record, in the claims file order, each with its reveal kind as G3 has it', () => {
  for (const { sim, short } of TABLES) {
    const files = inputsOf(short);
    const claims = json(files.claims).claims;
    const reveal = new Map(json(files.reveal).entries.map((e) => [e.id, e]));
    const map = buildMap(sim, short);
    assert.deepEqual(map.claims.map((c) => c.id), claims.map((c) => c.id));
    for (const c of map.claims) {
      const e = reveal.get(c.id);
      const want = e.cannotShow ? 'cannot-show' : e.seeCounterpart ? 'see-counterpart' : 'conditions';
      assert.equal(c.reveal.kind, want, c.id);
    }
  }
  // As of 2026-12-03 (G5c): wildfire 28 records (24 conditions or counterpart, 2 cannot show), flood 22.
  // Plan 015 A2c (2026-12-05): flood 22 -> 26, the owner-approved mechanisms ST-F-034, 035, 036 and 040; three cannot
  // show (the owner's option 3: runoff and the levee claim stateable and askable, not testable).
  const [w, f] = build().map((t) => t.map);
  assert.equal(w.claims.length, 28);
  // Plan 015 A2d (2026-12-05): 26 -> 25, ST-F-040 held by the owner and taken out; two cannot show.
  // Plan 018 unit 015-F2 (2026-12-05): 25 -> 26, ST-F-042 (ST-F-032's reason, the owner's Draft A) entered with reveal conditions; still two cannot show.
  // Unit G4 (owner, 2026-12-08, P1 (a): ST-F-044 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was 26 and cannot-show ['ST-F-035', 'ST-F-036']): 26 -> 27, ST-F-044 cannotShow in the Flood Explorer.
  // Unit G4 (owner, 2026-12-08, P2 (a): ST-F-043 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was 27 and cannot-show ['ST-F-035', 'ST-F-036', 'ST-F-044']): 27 -> 28, ST-F-043 cannotShow in the Flood Explorer.
  // Unit CG2 (plan 020, 2026-12-09, CG1's best guesses CG-01, 02, 04, 11, 12, entered on the owner's standing instruction; docs/completion/020-CG2.md; was 28): 28 -> 33, ST-F-012, 013, 016, 017 and 033 (none cannot show).
  assert.equal(f.claims.length, 33);
  assert.deepEqual(w.claims.filter((c) => c.reveal.kind === 'cannot-show').map((c) => c.id), ['ST-W-007', 'ST-W-038']);
  assert.deepEqual(f.claims.filter((c) => c.reveal.kind === 'cannot-show').map((c) => c.id), ['ST-F-035', 'ST-F-036', 'ST-F-043', 'ST-F-044']);
});

test('the experiences and skills are G4\'s, with their detectability; no plain words are copied', () => {
  for (const { sim, short } of TABLES) {
    const deps = json(inputsOf(short).deps);
    const map = buildMap(sim, short);
    assert.deepEqual(map.experiences.map((e) => [e.id, e.detectable]), deps.experiences.map((e) => [e.id, e.detectable]));
    assert.deepEqual(map.skills.map((e) => e.id), deps.skills.map((e) => e.id));
  }
  const text = readFileSync(DEFAULT_OUT, 'utf8');
  assert.ok(!text.includes('"plain"'));
  assert.ok(!text.includes('"what":"the slope'));
  assert.ok(!text.includes('"basis"'));
});

test('a reveal entry with no conditions, a counterpart that is no record, or an item naming neither setting nor tool is refused', () => {
  const ids = new Set(['ST-X-1']);
  assert.throws(() => revealOf({ id: 'ST-X-1' }, ids, 'x'), /no conditions/);
  assert.throws(() => revealOf({ id: 'ST-X-1', seeCounterpart: 'ST-X-2' }, ids, 'x'), /not a claim record/);
  assert.throws(() => revealOf({ id: 'ST-X-1', comparison: 'runs', vary: [{ compare: [[1], [2]] }] }, ids, 'x'), /neither a setting nor a tool/);
  assert.throws(() => revealOf({ id: 'ST-X-1', comparison: 'runs', hold: [{ setting: 'a' }] }, ids, 'x'), /neither same nor values/);
  // A claim record with no reveal entry.
  const bad = (f) => (f.endsWith('reveal-wildfire.json') ? JSON.stringify({ ...json(f), entries: json(f).entries.slice(1) }) : read(f));
  assert.throws(() => buildMap('wildfire-model', 'wildfire', bad), /no reveal entry/);
  assert.deepEqual(checkCommitted(bad).length, 1);
});

// ---- Plan 023, unit EC5: Evolution Readiness's map (claim-map-evo.ts) ----------------------------------------------
test('evo: claim-map-evo.ts is what the generator writes (two runs, identical bytes); one record per claim; claim-map.ts unchanged by it', async () => {
  const { EVO_OUT, buildEvoMap, renderEvo, checkEvoCommitted } = await import('./pedagogy-claims-map-table.mjs');
  const d = mkdtempSync(path.join(tmpdir(), 'claim-map-evo-'));
  run(path.join(d, 'a.ts'));
  run(path.join(d, 'b.ts'));
  assert.equal(readFileSync(path.join(d, 'a.evo.ts'), 'utf8'), readFileSync(path.join(d, 'b.evo.ts'), 'utf8'));
  assert.equal(readFileSync(path.join(d, 'a.evo.ts'), 'utf8'), readFileSync(EVO_OUT, 'utf8'));
  assert.equal(readFileSync(path.join(d, 'a.ts'), 'utf8'), readFileSync(DEFAULT_OUT, 'utf8'));
  assert.deepEqual(checkEvoCommitted(), []);
  const map = buildEvoMap();
  assert.equal(map.sim, 'evolution-readiness');
  assert.deepEqual(map.claims.map((c) => c.id), json('docs/pedagogy/store/authored/claims-evo.json').claims.map((c) => c.id));
  assert.match(renderEvo(map), /PROPOSED, NOT APPROVED/);
});
