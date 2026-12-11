// Plan 028, unit AP: the approved set (docs/completion/028-AP-approved.json) is what scripts/er-028-approved-set.mjs
// builds from the owner's record, and NO store item of Evolution Readiness is approved outside it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, build2, sheet, OUT, OUT2, SHEET, renamePages, LEGEND_038 } from './er-028-approved-set.mjs';
import { apply, approvedItems } from './er-028-apply-marks.mjs';
import { evoOwnerApproval } from './pedagogy-scaffold-wording.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const ap = JSON.parse(read(OUT));
// Plan 028, unit AP2: and round 2's approved set (was: round 1 only).
const ap2 = JSON.parse(read(OUT2));
const applied = new Set([...ap.rows, ...ap2.rows].filter((r) => r.apply === true).map((r) => r.storeRow));
// Approved before plan 028 (plan 026 S2, docs/completion/026-OWNER-ANSWERS-2026-12-10.md): the one row not in this set.
const BEFORE = new Set(['W16-film-time']);

test('AP: 028-AP-approved.json and the record sheet are what the script builds from the owner\'s record', () => {
  const b = build();
  assert.equal(`${JSON.stringify(b, null, 1)}\n`, read(OUT));
  // Plan 028, unit AP2 (named edit; was `sheet(b)`): the sheet holds both rounds; round 2's set is its own file.
  const b2 = build2();
  assert.equal(`${JSON.stringify(b2, null, 1)}\n`, read(OUT2));
  assert.equal(sheet(b, b2), read(SHEET));
  // Every row the owner answered approve or edit on a content section is in the set, the set's rows, rejected rows
  // and superseded rows are disjoint, and every `row <id>:` line of the sheet names an applied (or record-only) row.
  const ids = (xs) => xs.map((r) => r.id);
  const all = [...ids(b.rows), ...ids(b.notApproved), ...ids(b.superseded)];
  assert.equal(new Set(all).size, all.length);
  assert.ok(b.notApproved.some((r) => r.id === 'ST-E-041' && /rejected/.test(r.why)));
  assert.ok(b.notApproved.some((r) => r.id === 'DE-E-15' && /instruction/.test(r.why)));
  const lines = [...read(SHEET).matchAll(/^- row ([^:]+): /gm)].map((m) => m[1]);
  const marked = new Set([...b.rows, ...b2.rows].filter((r) => r.apply === true || r.apply === 'record').map((r) => r.storeRow));
  assert.deepEqual(lines.filter((id) => !marked.has(id)), []);
  assert.equal(new Set(lines).size, lines.length);
});

test('AP: no item of an Evolution Readiness store is approved outside the approved set (the owner\'s marks only)', () => {
  const { docs, problems } = apply({ write: false });
  assert.deepEqual(problems, []);
  const items = approvedItems(docs);
  assert.ok(items.length > 200);
  const outside = items.filter(([, , row]) => !applied.has(row) && !BEFORE.has(row));
  assert.deepEqual(outside, []);
  // And every approved item carries the mark, naming the record sheet.
  for (const [file, own, row] of items) {
    const item = (function find(v) {
      if (Array.isArray(v)) { for (const x of v) { const f = find(x); if (f) return f; } return null; }
      if (!v || typeof v !== 'object') return null;
      if ((v.id ?? v.page ?? v.name ?? v.variable ?? v.row) === own && (v.approvedBy?.row ?? own) === row && v.approvedBy) return v;
      for (const x of Object.values(v)) { const f = find(x); if (f) return f; }
      return null;
    })(JSON.parse(read(file)));
    assert.ok(item, `${file} ${row}`);
    assert.equal(evoOwnerApproval(item), null, `${file} ${row}`);
  }
});

test('AP: the statements the table holds are exactly the approved statement rows; ST-E-041 is not there', () => {
  const owner = JSON.parse(read('docs/pedagogy/store/approved-statements-evo.json')).rows;
  const entered = owner.filter((r) => r.decision === 'approve' || r.decision === 'edit').map((r) => r.id).sort();
  const want = ap.rows.filter((r) => r.apply === true && /^ST-E-\d{3}$/.test(r.id)).map((r) => r.id).sort();
  assert.deepEqual(entered, want);
  assert.equal(entered.length, 50);
  assert.ok(!entered.includes('ST-E-041'));
  // Each edit is the approved set's text, exactly: round 2's where the owner answered the statement again (plan 028
  // unit AP2, named edit; was round 1's always: ST-E-038 by the ruling of plan 028 section 8i, the model's chart words;
  // ST-E-040 the owner's edit), else round 1's.
  const r2 = new Map(ap2.rows.filter((r) => r.store === 'statements' && r.apply === true).map((r) => [r.storeRow, r.text]));
  for (const r of owner.filter((x) => x.decision === 'edit')) assert.equal(r.new_wording, r2.get(r.id) ?? ap.rows.find((x) => x.id === r.id).text, r.id);
  assert.equal(r2.get('ST-E-038'), LEGEND_038);
  assert.equal(r2.get('ST-E-040'), 'When the water comes back, small and medium grass grow below the dam again.');
});

// Plan 028, unit AP2: round 2 applies only rows whose store text the owner saw (or the owner's edit); rejected rows and
// the owner's rulings are recorded with their reasons.
test('AP2: round 2 applies every approved row (none differs), rejects the fifteen "(no picture)" rows, SW-E-036 and DE-E-15', () => {
  assert.equal(ap2.rows.filter((r) => r.apply === false).length, 0);
  assert.equal(ap2.notApproved.filter((r) => /-picture$/.test(r.id)).length, 15);
  assert.deepEqual(ap2.notApproved.filter((r) => !/-picture$/.test(r.id)).map((r) => r.id), ['AP-SW-E-036', 'AP-DE-E-15']);
  const by = (id) => ap2.rows.filter((r) => r.id === id);
  assert.match(by('W-CX-a4-3-s2')[0].how, /That was a slip/);
  assert.equal(by('W-CX-a8-1-s1')[0].text, 'In this activity, you will explore how adding a dam to an ecosystem affects the plants and animals there.');
  assert.equal(by('CQ-E-a4')[0].text.length, 103);
  assert.deepEqual(by('card:passed-down').filter((r) => r.text !== r.seen).map((r) => r.storeRow), ['W5-evo-passed-down-1']);
  assert.equal(by('PIC2-a2-1')[0].storeRow, 'W-CX-a2-1-alt');
  assert.match(by('PIC2-a2-1')[0].current.note, /byte-identical/);
});

test('AP: the stores the owner\'s record does not reach carry no mark (glosses, lesson, misconceptions, knowledge edges)', () => {
  for (const f of ['glosses-evo', 'lesson-evolution-readiness', 'misconceptions-evo', 'knowledge-edges-evo', 'statements-evo']) {
    assert.doesNotMatch(read(`docs/pedagogy/store/authored/${f}.json`), /"approvedBy"|"status": "approved"|"reviewed_by_owner": true/, f);
  }
});

test('AP: the page-id rename used for "identical after the rename" is PAGE-IDS.json\'s mapping, and a dropped page is not a rename', () => {
  assert.deepEqual(renamePages('Page tour on a1p1 and a10p2.'), { text: 'Page tour on a1p3 and a10p8.', pure: true });
  assert.equal(renamePages('on a1p2').pure, false);
});
