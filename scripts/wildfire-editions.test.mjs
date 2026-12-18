// Plan 033, the Wildfire curriculum mapping (docs/design/guidance-v1/wildfire/wildfire-sequence-handoff.md): the
// acceptance cases that document names for detecting an incorrect mapping, run against its three CSV files and the
// guidance catalog's own data. 830 is the field reference, 855 its verified ForeverLearning counterpart (different
// identifiers), 856 a related edition whose prompts are proposed correspondences only.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'docs/design/guidance-v1/wildfire');

// RFC 4180: quoted fields, doubled quotes, newlines inside quotes. IDs stay strings.
function csv(file) {
  const text = readFileSync(path.join(DIR, file), 'utf8').replace(/^﻿/, '');
  const rows = [];
  let row = [''];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { row[row.length - 1] += '"'; i++; }
      else if (c === '"') quoted = false;
      else row[row.length - 1] += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') row.push('');
    else if (c === '\n') { rows.push(row); row = ['']; }
    else if (c !== '\r') row[row.length - 1] += c;
  }
  if (row.length > 1 || row[0] !== '') rows.push(row);
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}
const PAGES = csv('wildfire-830-855-856-pages.csv');
const QUESTIONS = csv('wildfire-830-855-856-simulation-questions.csv');
const REVIEW = csv('wildfire-856-simulation-review.csv');
const page = (rule) => PAGES.filter((p) => p['830_855_rule_requested'] === rule);
const question = (ref830) => QUESTIONS.find((q) => q.ref_830 === ref830);
const multi = (s) => s.split(' | ').map((x) => x.trim()).filter(Boolean);

test('the files are what the handoff says: 45 page rows, 54 questions from 830, 56 from 856, none enabled for automatic use', () => {
  assert.equal(PAGES.length, 45);
  assert.equal(QUESTIONS.length, 54);
  assert.equal(REVIEW.length, 56);
  assert.equal(REVIEW.filter((r) => r.auto_enabled !== 'false').length, 0);
  assert.equal(REVIEW.filter((r) => r.related_830 === '').length, 21);
  assert.equal(QUESTIONS.filter((q) => q.ref_856 === '').length, 16);
  // Every 830 question has a 855 counterpart with a DIFFERENT identifier.
  for (const q of QUESTIONS) {
    assert.match(q.ref_855, /^\d+-ManagedInteractive$/, q.ref_830);
    assert.notEqual(q.ref_855, q.ref_830);
  }
  assert.equal(new Set(QUESTIONS.map((q) => q.ref_855)).size, 54);
});

test('23 (the first pilot): 830 Q7 joins 855 Q7; the 856 rate question is a different assessment target, related only', () => {
  const q = question('370873-ManagedInteractive');
  assert.deepEqual([q.page_830_855, q.Q_830_855, q.ref_855], ['A2P3', '7', '374902-ManagedInteractive']);
  assert.equal(q.ref_856, '375083-ManagedInteractive');
  assert.match(q.relation_856, /^Related prompt only/);
  const [p] = page('23');
  assert.deepEqual([p['830_pageID'], p['855_pageID'], p['856_pageID']], ['162892', '164319', '164362']);
  assert.deepEqual([p['830_modelRef'], p['855_modelRef'], p['856_modelRef']], ['106053-MwInteractive', '106719-MwInteractive', '106730-MwInteractive']);
  assert.equal(p.relation_to_856, 'related investigation');
});

test('33 (worked lookup): 830 Q15 joins 855 Q15; the related 856 prompt is Q9; the graph capture is Q14 in 830/855 and Q10 in 856', () => {
  const q = question('369438-ManagedInteractive');
  assert.deepEqual([q.page_830_855, q.Q_830_855, q.ref_855, q.ref_856], ['A3P3', '15', '374945-ManagedInteractive', '375113-ManagedInteractive']);
  const capture = QUESTIONS.find((x) => x.page_830_855 === 'A3P3' && x.Q_830_855 === '14');
  assert.ok(multi(capture.Q_856).includes('Q10'), capture.Q_856);
});

test('24 (the partner example): the wind example is 856 page 164363, model 106731, question 375087; 830 and 855 are other pages and models', () => {
  const [p] = page('24');
  assert.deepEqual([p['856_pageID'], p['856_modelRef'], p['856_activityID']], ['164363', '106731-MwInteractive', '14389']);
  assert.deepEqual([p['830_pageID'], p['830_modelRef'], p['855_pageID'], p['855_modelRef']], ['162893', '106054-MwInteractive', '164320', '106720-MwInteractive']);
  const partner = REVIEW.find((r) => r.ref_856 === '375087-ManagedInteractive');
  assert.deepEqual([partner.page, partner.page_id, partner.question_number], ['A2P4', '164363', '9']);
});

test('25 (same page number, different preset): 830/855 use mountainTwoZoneFixedTerrain, 856 uses shrubThreeZone', () => {
  const [p] = page('25');
  assert.deepEqual([p['830_page'], p['856_page']], ['A2P5', 'A2P5']);
  assert.deepEqual([p['830_preset'], p['855_preset'], p['856_preset']], ['mountainTwoZoneFixedTerrain', 'mountainTwoZoneFixedTerrain', 'shrubThreeZone']);
});

test('34 (evidence at the right moment): the 830/855 capture and the 856 capture are different prompts, related only', () => {
  const q21 = QUESTIONS.find((x) => x.page_830_855 === 'A3P4' && x.Q_830_855 === '21');
  assert.ok(q21, 'A3P4 Q21 is in the lookup');
  assert.notEqual(q21.ref_856, q21.ref_855);
  if (q21.ref_856 !== '') assert.match(q21.relation_856, /^Related prompt only/);
});

test('41 (the critical negative test): the 856 page titled "Estimating risk" has no simulation; the nearest model page is A4P3, a partial match with another preset', () => {
  const rows = page('41');
  assert.ok(rows.length >= 1);
  for (const p of rows) {
    assert.equal(p.relation_to_856, 'partial, risk reorganized');
    assert.deepEqual([p['856_page'], p['856_pageID'], p['856_title']], ['A4P3', '164378', 'Changes in risk']);
    assert.deepEqual([p['830_preset'], p['856_preset']], ['defaultTwoZoneFixedTerrain', 'defaultTwoZone']);
  }
  const sameTitle = PAGES.filter((p) => p['856_title'] === 'Estimating risk');
  assert.ok(sameTitle.length >= 1);
  for (const p of sameTitle) assert.equal(p['856_modelRef'], '', 'the page that shares the title is not a model page');
  // A title match is not a binding: no 830 model page maps to 164377.
  assert.equal(PAGES.filter((p) => p['830_modelRef'] !== '' && p['830_855_rule_requested'] !== '' && p['856_pageID'] === '164377').length, 0);
});

test('54 (requested rule, and no constant page offset): 830/855 A5P5 relates to 856 A5P4; four debrief pages have no 856 counterpart', () => {
  const [p] = page('54');
  assert.deepEqual([p['830_page'], p['855_page'], p['856_page']], ['A5P5', 'A5P5', 'A5P4']);
  assert.match(p.note, /absent in the audited 830 build/);
  assert.equal(PAGES.filter((x) => x.relation_to_856 === 'no 856 debrief').length, 4);
  // Other pages keep their page name across editions, so "minus one page" is not a rule.
  assert.equal(page('23')[0]['856_page'], 'A2P3');
});

test('an unlinked 856 item stays unlinked and disabled: 375084 (which information represents the rate of spread)', () => {
  const r = REVIEW.find((x) => x.ref_856 === '375084-ManagedInteractive');
  assert.deepEqual([r.review_status, r.related_830, r.related_855, r.auto_enabled], ['no proposed link from 830', '', '', 'false']);
  assert.equal(QUESTIONS.some((q) => multi(q.ref_856).includes('375084-ManagedInteractive')), false);
});

test("the guidance catalog's Wildfire questions name the 830 question and its VERIFIED 855 counterpart as the lookup gives them; 856 appears only as related", () => {
  const probes = JSON.parse(readFileSync(path.join(ROOT, 'docs/pedagogy/guidance/probes.json'), 'utf8'));
  const wildfire = probes.drafts.filter((q) => q.sim === 'wildfire-model');
  assert.ok(wildfire.length >= 2);
  for (const d of wildfire) {
    const ref830 = d.editions.verified['830'].replace(/^830\//, '');
    const row = question(ref830);
    assert.ok(row, `${d.id}: ${ref830} is in the 830 lookup`);
    assert.equal(d.editions.verified['855'], `855/${row.ref_855}`, d.id);
    assert.equal(row.page_830_855.toLowerCase(), d.page, d.id);
    assert.deepEqual(d.editions.related856, multi(row.ref_856).map((r) => `856/${r}`), d.id);
    assert.equal(JSON.stringify(d.editions.verified).includes('856'), false, d.id);
  }
  // The library entry each draft was copied from is the same authored question (when the reviewer library is present).
  const lib = path.join(ROOT, 'docs/design/guidance-v1/probes/library.json');
  if (existsSync(lib)) {
    const entries = JSON.parse(readFileSync(lib, 'utf8')).questions;
    for (const d of wildfire) {
      const e = entries.find((x) => x.id === d.library);
      assert.equal(`${e.sequence}/${e.ref}`, d.editions.verified['830'], d.id);
    }
  }
});

test('no 856 identifier is used as an identity in the application, the replay fixtures or the catalog data (it lives only in clearly synthetic partner examples)', () => {
  const ids856 = new Set([...REVIEW.map((r) => r.ref_856), ...PAGES.map((p) => p['856_pageID']).filter(Boolean), ...PAGES.map((p) => p['856_modelRef']).filter(Boolean)]);
  const scan = (file) => [...ids856].filter((id) => readFileSync(path.join(ROOT, file), 'utf8').includes(`"${id}"`));
  for (const f of ['apps/activity/src/guidance/compare.ts', 'apps/activity/src/guidance/partner/project.ts', 'docs/pedagogy/guidance/bindings.json', 'docs/pedagogy/guidance/moves.json']) assert.deepEqual(scan(f), [], f);
  const probes = JSON.parse(readFileSync(path.join(ROOT, 'docs/pedagogy/guidance/probes.json'), 'utf8'));
  for (const d of probes.drafts) assert.equal(JSON.stringify({ ...d, editions: { ...d.editions, related856: undefined } }).includes('856/'), false, d.id);
});

test('the source fingerprints in the handoff are recorded (the authoring JSON itself is not fetched here)', () => {
  const doc = readFileSync(path.join(DIR, 'wildfire-sequence-handoff.md'), 'utf8');
  for (const [seq, hash] of [['830', 'a9975b2c0d1ddc075dd722c921f68fedcf331f5cf9ac9c5ae035e2dc9a9623ba'], ['855', 'c694a7907d7dcf815e9399cd074d91dd1ce474b4f660e56c9bc111bebfb39300'], ['856', 'dc1f4afda940c4b7718b8a14f9a7e1e734164a27220a75eb3db327ce9f78b732']]) assert.ok(doc.includes(`${seq}  ${hash}`), seq);
  assert.equal(createHash('sha256').update('x').digest('hex').length, 64);
});
