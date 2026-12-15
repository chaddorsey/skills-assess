// Plan 028, unit AP: the approved set (docs/completion/028-AP-approved.json) is what scripts/er-028-approved-set.mjs
// builds from the owner's record, and NO store item of Evolution Readiness is approved outside it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, build2, build3, build4, sheet, OUT, OUT2, OUT3, OUT4, SHEET, renamePages, LEGEND_038 } from './er-028-approved-set.mjs';
import { apply, approvedItems } from './er-028-apply-marks.mjs';
import { evoOwnerApproval } from './pedagogy-scaffold-wording.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const ap = JSON.parse(read(OUT));
// Plan 028, unit AP2: and round 2's approved set (was: round 1 only).
const ap2 = JSON.parse(read(OUT2));
// Plan 028, unit AP2-approve (named edit; was rounds 1 and 2): and round 3's, the owner's chat approval of 2026-12-11.
const ap3 = JSON.parse(read(OUT3));
// Plan 028, unit LO2 (named edit; was rounds 1 to 3): and round 4's, the owner's answers on unit LO's rows (2026-12-11).
const ap4 = JSON.parse(read(OUT4));
const applied = new Set([...ap.rows, ...ap2.rows, ...ap3.rows, ...ap4.rows].filter((r) => r.apply === true).map((r) => r.storeRow));
// Approved before plan 028 (plan 026 S2, docs/completion/026-OWNER-ANSWERS-2026-12-10.md): the one row not in this set.
const BEFORE = new Set(['W16-film-time']);
// Plan 031, unit G (named edit; was BEFORE and the four plan-028 sets only): the sixteen tour-gloss rows W4-E-tour-*, the
// owner's round-12 answers (docs/pedagogy/review/answers-2026-12-15-round-12/responses.json, rows W3-gloss-evo-*: every
// one an edit), each marked in docs/completion/031-G.md. A row counts only if its store text is the owner's edit exactly.
const ROUND12 = JSON.parse(read('docs/pedagogy/review/answers-2026-12-15-round-12/responses.json')).answers;
const G031 = new Set([...read('docs/completion/031-G.md').matchAll(/^- row (W4-E-tour-[a-z-]+): /gm)].map((m) => m[1]).filter((id) => {
  const a = ROUND12[`W3-gloss-evo-${id.slice('W4-E-tour-'.length)}`];
  const row = JSON.parse(read('docs/pedagogy/store/authored/scaffold-wording-evo.json')).glosses.find((r) => r.id === id);
  return a?.choice === 'edit' && row?.text === a.edit;
}));
// Plan 031, unit R (named edit; was BEFORE, the four plan-028 sets and G031 only): the owner's chat approval of 2026-12-15
// ("1) approve") of unit Q's draft W-Q-E-tour-mountains, marked in docs/completion/031-R.md and recorded as the answer in
// docs/completion/031-Q-rows.json. A row counts only if that answer is "approve" and its store text is the proposed text.
const Q_ROWS = JSON.parse(read('docs/completion/031-Q-rows.json')).sections.flatMap((s) => s.rows);
const R031 = new Set([...read('docs/completion/031-R.md').matchAll(/^- row (W-Q-E-[a-z-]+): /gm)].map((m) => m[1]).filter((id) => {
  const q = Q_ROWS.find((r) => r.id === id);
  const row = (JSON.parse(read('docs/pedagogy/store/authored/scaffold-wording-evo.json')).tourWords ?? []).find((r) => r.id === id);
  return q?.answer?.choice === 'approve' && row?.text === q.proposed;
}));

test('AP: 028-AP-approved.json and the record sheet are what the script builds from the owner\'s record', () => {
  const b = build();
  assert.equal(`${JSON.stringify(b, null, 1)}\n`, read(OUT));
  // Plan 028, unit AP2 (named edit; was `sheet(b)`): the sheet holds both rounds; round 2's set is its own file.
  const b2 = build2();
  assert.equal(`${JSON.stringify(b2, null, 1)}\n`, read(OUT2));
  // Plan 028, unit AP2-approve (named edit; was `sheet(b, b2)`): the sheet holds round 3 too.
  const b3 = build3();
  assert.equal(`${JSON.stringify(b3, null, 1)}\n`, read(OUT3));
  // Plan 028, unit LO2 (named edit; was `sheet(b, b2, b3)`): the sheet holds round 4 too.
  const b4 = build4();
  assert.equal(`${JSON.stringify(b4, null, 1)}\n`, read(OUT4));
  assert.equal(sheet(b, b2, b3, b4), read(SHEET));
  // Every row the owner answered approve or edit on a content section is in the set, the set's rows, rejected rows
  // and superseded rows are disjoint, and every `row <id>:` line of the sheet names an applied (or record-only) row.
  const ids = (xs) => xs.map((r) => r.id);
  const all = [...ids(b.rows), ...ids(b.notApproved), ...ids(b.superseded)];
  assert.equal(new Set(all).size, all.length);
  assert.ok(b.notApproved.some((r) => r.id === 'ST-E-041' && /rejected/.test(r.why)));
  assert.ok(b.notApproved.some((r) => r.id === 'DE-E-15' && /instruction/.test(r.why)));
  const lines = [...read(SHEET).matchAll(/^- row ([^:]+): /gm)].map((m) => m[1]);
  const marked = new Set([...b.rows, ...b2.rows, ...b3.rows, ...b4.rows].filter((r) => r.apply === true || r.apply === 'record').map((r) => r.storeRow));
  assert.deepEqual(lines.filter((id) => !marked.has(id)), []);
  assert.equal(new Set(lines).size, lines.length);
});

test('AP: no item of an Evolution Readiness store is approved outside the approved set (the owner\'s marks only)', () => {
  const { docs, problems } = apply({ write: false });
  assert.deepEqual(problems, []);
  const items = approvedItems(docs);
  assert.ok(items.length > 200);
  const outside = items.filter(([, , row]) => !applied.has(row) && !BEFORE.has(row) && !G031.has(row) && !R031.has(row));
  assert.equal(G031.size, 16);
  assert.deepEqual([...R031], ['W-Q-E-tour-mountains']);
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

// Plan 028, unit AP2-approve: round 3 is the owner's chat approval of 2026-12-11, "I approve the alt text and page
// tours.": exactly the three rows of docs/completion/028-AP2-rows.json, applied as written there, and nothing else.
test('AP3: round 3 approves exactly W-CX-a3-1-alt, TOUR-a3p2 and TOUR-a10p9, with the owner\'s words, and marks them', () => {
  assert.deepEqual(ap3.rows.map((r) => r.storeRow), ['W-CX-a3-1-alt', 'TOUR-a3p2', 'TOUR-a10p9']);
  assert.ok(ap3.rows.every((r) => r.apply === true && /I approve the alt text and page tours\./.test(r.how)));
  const rows = JSON.parse(read('docs/completion/028-AP2-rows.json')).sections.flatMap((s) => s.rows);
  for (const r of ap3.rows) assert.equal(r.text, rows.find((x) => x.id === r.id).text, r.id);
  const lines = read(SHEET).split('\n');
  for (const id of ap3.rows.map((r) => r.storeRow)) assert.ok(lines.some((l) => l.startsWith(`- row ${id}: approve`) && l.includes('(2026-12-11)')), id);
  const w = JSON.parse(read('docs/pedagogy/store/authored/scaffold-wording-evo.json'));
  assert.equal(w.context.find((r) => r.id === 'W-CX-a3-1-alt').status, 'approved');
  const t = JSON.parse(read('docs/pedagogy/store/authored/affordances-evo.json')).pageTours;
  assert.deepEqual(t.filter((x) => x.status !== 'approved').map((x) => x.page), []);
});

// Plan 028, unit LO2 (docs/completion/028-LO2.md): round 4 is the owner's answers on unit LO's rows of the round-3 review
// page (docs/pedagogy/review/answers-2026-12-11-evo-round-3/responses.json): the 50 framing rows approved (a5p4's card
// with the slip fixed), 26 teacher-side grass texts reworded exactly as the owner saw them, 4 kept, and the decisions.
test('LO2: round 4 approves the 50 framing rows, rewords 26 grass texts as shown, keeps 4, and records the decisions', () => {
  const seen = JSON.parse(read('docs/pedagogy/review/evo-round-3-2026-12-11/extra-sections.json')).sections;
  const rowsOf = (id) => seen.find((s) => s.id === id).rows;
  assert.deepEqual(ap4.rows.map((r) => r.id), [...rowsOf('lo-prompts-cards'), ...rowsOf('lo-prompts-captions')].map((r) => r.id));
  assert.ok(ap4.rows.every((r) => r.apply === true && r.current.state === 'identical'));
  for (const r of ap4.rows) if (r.id !== 'W-FR-E-a5p4-card') assert.equal(r.text, r.seen, r.id);
  assert.equal(ap4.rows.find((r) => r.id === 'W-FR-E-a5p4-card').text, 'Your challenge: Spend as little money as possible to get a field full of plants.');
  const w = JSON.parse(read('docs/pedagogy/store/authored/scaffold-wording-evo.json'));
  for (const r of ap4.rows) {
    const x = w.framing.find((y) => y.id === r.id);
    assert.deepEqual([r.id, x.status, x.text, evoOwnerApproval(x)], [r.id, 'approved', r.text, null]);
  }
  assert.deepEqual(ap4.kept.map((r) => r.id), ['LO-GW-17', 'LO-GW-21', 'LO-GW-22', 'LO-GW-23']);
  assert.equal(ap4.reworded.length, 26);
  const at = (doc, pointer) => pointer.split('/').reduce((v, p) => v[Array.isArray(v) ? Number(p) : p], doc);
  for (const g of ap4.reworded) assert.equal(at(JSON.parse(read(g.file)), g.pointer), rowsOf('lo-grass-words').find((r) => r.id === g.id).text, g.id);
  for (const g of ap4.kept) assert.equal(at(JSON.parse(read(g.file)), g.pointer), g.before, g.id);
  assert.deepEqual(Object.fromEntries(ap4.decisions.map((d) => [d.id, d.answer])), {
    'LO-cards-skip': 'keep', 'LO-typo-a5p4': 'fix', 'LO-captions-play': 'keep-the-play-captions', 'LO-caption-a9p5': 'keep',
    'LO-021-runs': 'yes', 'LO-021-one-side': 'keep', 'LO-021-use': 'later', 'LO-GW-note-student': 'leave',
  });
});
