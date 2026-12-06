// Plan 018 unit 015-F2 (docs/completion/018-015-F2.md): the owner approved Draft A of the review sheet
// docs/pedagogy/review/flood-st-f-032-rewording-2026-12-05.md on 2026-12-05 (docs/completion/OWNER-ANSWERS-2026-12-05.md,
// second round, j1-032-reason). It is entered as ST-F-042 (ST-F-040 stays reserved for the held draft): a knowledge
// statement on K-LP-F-C4, kind mechanism, on ST-F-032's pages, revealed through the graph's flooded-acres line after
// the rain ends. Draft B is not entered.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const json = (f) => JSON.parse(read(f));
const SHEET = 'docs/pedagogy/review/flood-st-f-032-rewording-2026-12-05.md';
const draft = (letter) => {
  const m = read(SHEET).match(new RegExp(`\\*\\*Draft ${letter} \\([^)]*\\):\\*\\* "([^"]+)"`));
  assert.ok(m, `Draft ${letter} is on the sheet`);
  return m[1].replace(/\s+/g, ' ');
};

test('015-F2: ST-F-042 is Draft A, character for character, approved, on ST-F-032\'s node and pages', () => {
  const a = draft('A');
  assert.equal(a, 'After the rain stops, the water already on the land takes time to drain away, so the flood goes on for a while.');
  const approved = json('docs/pedagogy/store/approved-statements-flood.json');
  const rows = approved.rows ?? approved.statements ?? approved;
  const r = (Array.isArray(rows) ? rows : Object.values(rows)).find((x) => x.id === 'ST-F-042');
  assert.ok(r, 'ST-F-042 is an approved row');
  assert.equal(r.decision, 'approve');
  assert.equal(r.original, a);
  const st = json('docs/pedagogy/store/statements.json').statements;
  const s42 = st.find((s) => s.id === 'ST-F-042');
  const s32 = st.find((s) => s.id === 'ST-F-032');
  assert.equal(s42.text, a);
  assert.equal(s42.knowledge, 'K-LP-F-C4');
  assert.deepEqual(s42.pages, s32.pages);
  assert.match(read('packages/contracts/src/statements/flood.ts'), /id: "ST-F-042",\n\s+words: "After the rain stops, the water already on the land takes time to drain away, so the flood goes on for a while\.",/);
});

test('015-F2: ST-F-042 is a mechanism claim record revealed through the graph after the rain ends; ST-F-040 stays reserved; Draft B is in no store', () => {
  assert.equal(json('docs/pedagogy/store/authored/claim-kinds.json').classified['ST-F-042'].kind, 'mechanism');
  const rec = json('docs/pedagogy/store/authored/claims-flood.json').claims.find((c) => c.id === 'ST-F-042');
  assert.equal(rec.claimKind, 'mechanism');
  assert.equal(rec.trueInModel, 'unknown');
  const rev = json('docs/pedagogy/store/authored/reveal-flood.json').entries.find((e) => e.id === 'ST-F-042');
  assert.deepEqual(rev.read.map((x) => [x.display, x.outcome, x.when]), [['graph', 'flood-area', 'after-rain-ends']]);
  assert.match(read('packages/contracts/src/claims/claim-map.ts'), /"id":"ST-F-042"/);
  // ST-F-040 is still held, and no statement took its id.
  assert.ok(!json('docs/pedagogy/store/statements.json').statements.some((s) => s.id === 'ST-F-040'));
  const b = draft('B');
  for (const f of ['docs/pedagogy/store/statements.json', 'docs/pedagogy/store/approved-statements-flood.json', 'packages/contracts/src/statements/flood.ts']) {
    assert.ok(!read(f).includes(b), `Draft B is not in ${f}`);
  }
  // The sheet records the owner's answer and note.
  assert.match(read(SHEET), /\*\*Draft A\.\*\* The owner, 2026-12-05[^\n]*"This is the observation -- working with the Lab model would provide room for the B version or a bare mechanism, I'd think"/);
});
