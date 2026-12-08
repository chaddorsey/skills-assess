// Plan 016, unit L5 (section 6b.3): the Lab's claims content, PROPOSED (OL13).
//  - G3 for the Lab (docs/pedagogy/store/authored/reveal-lab.json, scripts/pedagogy-reveal.mjs `checkLabReveal`, run by
//    pedagogy-check's G3): the file passes, and a read naming no anchor, a place naming no region, a seenEnough that is
//    not LAB_SEEN_ENOUGH_RULES's, a setting the Lab lacks and a hand-edited availableOn are each caught.
//  - The three generated Lab tables (claim-map-lab.ts, claim-paths-lab.ts, statements/triads-lab.ts) are what their
//    generators write, two runs give identical bytes, and they carry the labProposals only (flood's tables are
//    covered unchanged by each generator's own test, which compares the committed flood file to the generator).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { LAB_REVEAL, checkLabReveal, loadLabContext } from './pedagogy-reveal.mjs';
import * as mapT from './pedagogy-claims-map-table.mjs';
import * as pathsT from './pedagogy-claims-paths-table.mjs';
import * as triadsT from './pedagogy-triads-table.mjs';

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const doc = () => JSON.parse(readRoot(LAB_REVEAL.reveal));
const ctx = loadLabContext();
const has = (errs, re) => assert.ok(errs.some((e) => re.test(e)), errs.join('\n') || '(no errors)');
const entry = (d, id) => d.entries.find((x) => x.id === id);

// Plan 016, unit L5m (owner approval 2026-12-07; was: PROPOSED, status 'PROPOSED, NOT APPROVED', reviewed_by_owner false).
test('reveal-lab.json passes G3 for the Lab, APPROVED, with ST-F-010, ST-F-034 and ST-F-035', () => {
  const d = doc();
  assert.deepEqual(checkLabReveal(d, ctx), []);
  assert.equal(d.status, 'APPROVED');
  assert.equal(d.reviewed_by_owner, true);
  // Unit G4 (owner, 2026-12-08, P1 (a): ST-F-044 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was ['ST-F-010', 'ST-F-034', 'ST-F-035']): + ST-F-044.
  // Unit G4 (owner, 2026-12-08, P2 (a): ST-F-043 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was ['ST-F-010', 'ST-F-034', 'ST-F-035', 'ST-F-044']): + ST-F-043, in flood's table order.
  assert.deepEqual(d.entries.map((x) => x.id), ['ST-F-010', 'ST-F-034', 'ST-F-035', 'ST-F-043', 'ST-F-044']);
});

test('a read naming no anchor, a place naming no region, a wrong seenEnough, a foreign setting, a hand-edited availableOn are caught', () => {
  let d = doc();
  entry(d, 'ST-F-034').read[0].display = 'graph';
  has(checkLabReveal(d, ctx), /ST-F-034 read\[0\]: display "graph" is not an anchor/);
  d = doc();
  entry(d, 'ST-F-035').read[0].at = ['levee'];
  has(checkLabReveal(d, ctx), /ST-F-035 read\[0\]: place "levee" is not a region/);
  d = doc();
  entry(d, 'ST-F-034').seenEnough = 'pavement-standing-over-farm';
  has(checkLabReveal(d, ctx), /ST-F-034: seenEnough must be "water-table-at-surface"/);
  d = doc();
  entry(d, 'ST-F-010').vary[0].setting = 'storm';
  has(checkLabReveal(d, ctx), /ST-F-010 vary: "storm" is not a Lab setting/);
  d = doc();
  entry(d, 'ST-F-035').availableOn = [{ page: 'a2p5', offers: 'all' }];
  has(checkLabReveal(d, ctx), /ST-F-035 availableOn differs from the Lab's page table/);
  d = doc();
  // Plan 016, unit L5m (owner approval 2026-12-07; was: the committed file with only status set to 'APPROVED', when
  // its reviewed_by_owner was false): the file is now reviewed, so the case unsets the review to stay the same case.
  d.reviewed_by_owner = false;
  d.status = 'APPROVED';
  has(checkLabReveal(d, ctx), /status is not "PROPOSED, NOT APPROVED"/);
});

for (const [name, mod, out, opts] of [
  ['claim-map-lab.ts', mapT, mapT.LAB_OUT, (dir) => [path.join(dir, 'm.ts'), undefined, path.join(dir, 'lab.ts')]],
  ['claim-paths-lab.ts', pathsT, pathsT.LAB_PATHS_OUT, (dir) => [path.join(dir, 'p.ts'), undefined, path.join(dir, 'p.pre.ts'), path.join(dir, 'lab.ts')]],
  ['triads-lab.ts', triadsT, triadsT.LAB_OUT, (dir) => [path.join(dir, 't.ts'), undefined, path.join(dir, 'lab.ts')]],
]) {
  test(`${name}: two runs write identical bytes, and the committed file is what the generator writes now`, () => {
    const a = mkdtempSync(path.join(tmpdir(), 'lab-a-'));
    const b = mkdtempSync(path.join(tmpdir(), 'lab-b-'));
    mod.run(...opts(a));
    mod.run(...opts(b));
    const x = readFileSync(path.join(a, 'lab.ts'));
    assert.deepEqual(x, readFileSync(path.join(b, 'lab.ts')));
    assert.ok(!x.includes('\r'));
    assert.deepEqual(x, readFileSync(out));
  });
}

test('the Lab tables carry the labProposals only: TR-F-L1, TR-F-L2, DE-F-L01 to L03, the Lab experiences; no anyOf group', () => {
  const triads = readFileSync(triadsT.LAB_OUT, 'utf8');
  assert.deepEqual([...triads.matchAll(/id: "(TR-[^"]+)"/g)].map((m) => m[1]), ['TR-F-L1', 'TR-F-L2']);
  const paths = readFileSync(pathsT.LAB_PATHS_OUT, 'utf8');
  assert.deepEqual([...new Set([...paths.matchAll(/"(DE-F-[^"]+)"/g)].map((m) => m[1]))], ['DE-F-L01', 'DE-F-L02', 'DE-F-L03']);
  assert.ok(!/"gates": true|gates: true/.test(paths), 'a Lab edge gates');
  assert.match(paths, /"anyOf": \[\n {2}\],/);
  const map = readFileSync(mapT.LAB_OUT, 'utf8');
  // Unit G4 (owner, 2026-12-08, P1 (a): ST-F-044 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was ['ST-F-010', 'ST-F-034', 'ST-F-035']): + ST-F-044.
  assert.deepEqual([...map.matchAll(/\{"id":"(ST-F-\d+)"/g)].map((m) => m[1]), ['ST-F-010', 'ST-F-034', 'ST-F-035', 'ST-F-043', 'ST-F-044']);
  // (the line above: Unit G4 (owner, 2026-12-08, P2 (a): ST-F-043 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was without ST-F-043.)
  assert.ok(!map.includes('seenEnough'), 'seenEnough is flood-typed; the Lab rule is in reveal-lab.json and LAB_SEEN_ENOUGH_RULES');
});
