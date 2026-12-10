// Plan 018 unit F1 (docs/completion/018-F1.md): each flood claim's seen-enough condition is store data in
// reveal-flood.json and reaches the generated claim map. The values are exactly the offline harness's CLAIM_SEEN
// (apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts, the constant after "Seen-enough groups"),
// read from that file's text, plus ST-F-034's water-table condition. The owner approved them as product rules (D13).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { build } from './pedagogy-claims-map-table.mjs';
import { REVEAL_SIMS, SEEN_ENOUGH, checkReveal, loadContext } from './pedagogy-reveal.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const F = 'flooding-model';

function claimSeen() {
  const text = read('apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts');
  const m = /const CLAIM_SEEN: Readonly<Record<string, Group>> = \{([\s\S]*?)\};/.exec(text);
  assert.ok(m, 'CLAIM_SEEN is in the harness');
  return Object.fromEntries([...m[1].matchAll(/"(ST-F-\d{3})": "([A-E])"/g)].map((x) => [x[1], x[2]]));
}

// Named edit, plan 020, decisions review round 3 (2026-12-09), item CLAIM_SEEN ("add the five claims"; unit RS4,
// docs/completion/020-RS4.md): the harness's table now holds the five claims CG2 entered, so it has 27 entries and the
// five are no longer added here; was
//   test('... for its 22 claims, plus ST-F-034 and ST-F-042 (= ST-F-032\'s); no other record has one', ...
//   assert.equal(Object.keys(seen).length, 22);
//   assert.deepEqual(got, { ...seen, 'ST-F-034': 'water-table-at-surface', 'ST-F-042': seen['ST-F-032'] });
test('the generated table\'s seenEnough equals the harness\'s CLAIM_SEEN for its 27 claims, plus ST-F-034 and ST-F-042 (= ST-F-032\'s); no other record has one', () => {
  const seen = claimSeen();
  assert.equal(Object.keys(seen).length, 27);
  for (const [c, g] of Object.entries({ 'ST-F-012': 'E', 'ST-F-013': 'E', 'ST-F-016': 'A', 'ST-F-017': 'B', 'ST-F-033': 'B' })) assert.equal(seen[c], g, c);
  const map = build().find((t) => t.sim === F).map;
  const got = Object.fromEntries(map.claims.filter((c) => c.seenEnough !== undefined).map((c) => [c.id, c.seenEnough]));
  // Amendment 2026-12-05 (F1), by the orchestrator: + ST-F-042, given ST-F-032's condition (its reveal reads the same
  // flooded-acres line after the rain ends); the harness's own table is not changed (it has no ST-F-042 stances).
  assert.equal(seen['ST-F-032'], 'C');
  // Unit CG2 (plan 020, 2026-12-09, CG1's best guesses CG-01, 02, 04, 11, 12, entered on the owner's standing instruction; docs/completion/020-CG2.md; was without the five): + ST-F-012 E, ST-F-013 E, ST-F-016 A, ST-F-017 B and ST-F-033 B, as CG1 drafted them
  // (ST-F-013 as ST-F-011, the page's other gauge-read claim; ST-F-033 as ST-F-001, the other map-read within-run claim;
  // each see-counterpart record its counterpart's). The harness's own table was not changed by CG2; RS4 added the five to it.
  assert.deepEqual(got, { ...seen, 'ST-F-034': 'water-table-at-surface', 'ST-F-042': seen['ST-F-032'] });
  // The committed table says the same (one record's line, as written).
  assert.match(read('packages/contracts/src/claims/claim-map.ts'), /"id":"ST-F-032"[^\n]*"seenEnough":"C"/);
  // Wildfire records carry no seenEnough.
  assert.ok(build().find((t) => t.sim === 'wildfire-model').map.claims.every((c) => !('seenEnough' in c)));
});

test('the check refuses a seenEnough that is not a condition, on a claim the simulation cannot show, or on wildfire', () => {
  const ctx = { ...loadContext(F), sheetText: null };
  const doc = () => JSON.parse(read(REVEAL_SIMS[F].reveal));
  const has = (errs, re) => assert.ok(errs.some((e) => re.test(e)), errs.join('\n') || '(no errors)');
  assert.deepEqual(SEEN_ENOUGH, ['A', 'B', 'C', 'D', 'E', 'water-table-at-surface']);
  const d1 = doc();
  d1.entries.find((x) => x.id === 'ST-F-001').seenEnough = 'F';
  has(checkReveal(d1, ctx), /ST-F-001: seenEnough "F" is not one of/);
  const d2 = doc();
  d2.entries.find((x) => x.id === 'ST-F-035').seenEnough = 'A';
  has(checkReveal(d2, ctx), /ST-F-035: seenEnough on a claim the simulation cannot show/);
  assert.deepEqual(checkReveal(doc(), ctx), []);
});
