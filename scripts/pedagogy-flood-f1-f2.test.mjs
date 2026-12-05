// Plan 015, unit 015-F1, items f1 and f2 (docs/completion/OWNER-ANSWERS-2026-12-05.md, Framework): f1-st041, ST-F-041's
// wording "The bigger a flood is, the less often a flood that big happens." approved by the owner; f2-st040, ST-F-040
// stays on hold until the Lab model is in. And c9-032: ST-F-032's approved wording is not changed by this unit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const approved = JSON.parse(read('docs/pedagogy/store/approved-statements-flood.json'));
const rows = approved.rows ?? approved.statements ?? approved;
const row = (id) => (Array.isArray(rows) ? rows : Object.values(rows)).find((r) => r.id === id);

test('f1: ST-F-041 is approved with its wording unchanged, and marked confirmed by the owner on 2026-12-05', () => {
  const r = row('ST-F-041');
  assert.equal(r.decision, 'approve');
  assert.equal(r.original, 'The bigger a flood is, the less often a flood that big happens.');
  assert.equal(r.new_wording, null);
  assert.match(r.reviewer, /confirmed by the owner 2026-12-05, f1-st041/);
  assert.doesNotMatch(r.reviewer, /for the owner to correct/);
  const st = JSON.parse(read('docs/pedagogy/store/authored/statements-flood.json')).statements.find((s) => s.id === 'ST-F-041');
  assert.doesNotMatch(st.inferred_from, /for the owner to correct/);
});

test('f2: ST-F-040 is still held: in no store, table or claim record; its draft is under "Held"', () => {
  assert.equal(row('ST-F-040'), undefined);
  assert.ok(!JSON.parse(read('docs/pedagogy/store/statements.json')).statements.some((s) => s.id === 'ST-F-040'));
  assert.ok(!JSON.parse(read('docs/pedagogy/store/authored/claims-flood.json')).claims.some((c) => c.id === 'ST-F-040'));
  assert.ok(!/"ST-F-040"/.test(read('packages/contracts/src/statements/flood.ts')));
  const sheet = read('docs/pedagogy/review/flood-statements-additions-2026-12-05.md');
  assert.ok(!/^\| ST-F-040 \|/m.test(sheet));
  assert.match(sheet, /## Held \(1\): not approved, not in the store/);
});

test('c9-032: ST-F-032\'s approved wording is unchanged; the rewording is a draft on its own review sheet', () => {
  const r = row('ST-F-032');
  assert.equal(r.decision, 'edit');
  assert.equal(r.new_wording, 'A flood can keep going after the rain stops.');
  assert.match(read('packages/contracts/src/statements/flood.ts'), /id: "ST-F-032",\n\s+words: "A flood can keep going after the rain stops\.",/);
  assert.match(read('docs/pedagogy/review/flood-st-f-032-rewording-2026-12-05.md'), /Nothing on this sheet is in any store/);
});
