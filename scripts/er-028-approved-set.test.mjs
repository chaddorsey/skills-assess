// Plan 028, unit AP: the approved set (docs/completion/028-AP-approved.json) is what scripts/er-028-approved-set.mjs
// builds from the owner's record, and NO store item of Evolution Readiness is approved outside it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, sheet, OUT, SHEET, renamePages } from './er-028-approved-set.mjs';
import { apply, approvedItems } from './er-028-apply-marks.mjs';
import { evoOwnerApproval } from './pedagogy-scaffold-wording.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const ap = JSON.parse(read(OUT));
const applied = new Set(ap.rows.filter((r) => r.apply === true).map((r) => r.storeRow));
// Approved before plan 028 (plan 026 S2, docs/completion/026-OWNER-ANSWERS-2026-12-10.md): the one row not in this set.
const BEFORE = new Set(['W16-film-time']);

test('AP: 028-AP-approved.json and the record sheet are what the script builds from the owner\'s record', () => {
  const b = build();
  assert.equal(`${JSON.stringify(b, null, 1)}\n`, read(OUT));
  assert.equal(sheet(b), read(SHEET));
  // Every row the owner answered approve or edit on a content section is in the set, the set's rows, rejected rows
  // and superseded rows are disjoint, and every `row <id>:` line of the sheet names an applied (or record-only) row.
  const ids = (xs) => xs.map((r) => r.id);
  const all = [...ids(b.rows), ...ids(b.notApproved), ...ids(b.superseded)];
  assert.equal(new Set(all).size, all.length);
  assert.ok(b.notApproved.some((r) => r.id === 'ST-E-041' && /rejected/.test(r.why)));
  assert.ok(b.notApproved.some((r) => r.id === 'DE-E-15' && /instruction/.test(r.why)));
  const lines = [...read(SHEET).matchAll(/^- row ([^:]+): /gm)].map((m) => m[1]);
  const marked = new Set(b.rows.filter((r) => r.apply === true || r.apply === 'record').map((r) => r.storeRow));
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
  // Each edit is the approved set's text, exactly.
  for (const r of owner.filter((x) => x.decision === 'edit')) assert.equal(r.new_wording, ap.rows.find((x) => x.id === r.id).text, r.id);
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
