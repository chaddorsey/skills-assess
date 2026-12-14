// Plan 030 WR2 (docs/completion/030-WR2.md; the owner's round-8 answers WR-W-IT11-IT12 = page-target, WR-W-018-zones =
// tighten, WR-W-IT13 = after-rows, WR-W-intro-a2p3 = commission, WR-W-IW-1 = drop, WR-W-IW-2-IW-3 = withdraw): the
// intro-triad check's wildfire changes and the drafts' check, each pinned on its own fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkIntroDrafts, checkIntroRows, loadIntroContext, readDraftsFile, readIntroFile, wildfirePageRun, wildfirePageAsks, wildfireZoneCount, introTableRows, IT_RULES } from './pedagogy-intro-triads.mjs';

const W = 'wildfire-830';
const ctxW = loadIntroContext(W);
const row = (id, signs, extra = {}) => ({ id, activity: 'a2', signs, why: 'fixture', status: 'PROPOSED', ...extra });
const allowed = (p) => Object.fromEntries(Object.entries(wildfirePageRun(p)).map(([k, v]) => [k, v.allowed]));

test('WR2, IT13 (b): wildfire page runs from wildfire-page-table.ts', () => {
  assert.deepEqual(allowed('a2p3'), { drought: ['No Drought', 'Mild Drought', 'Medium Drought'], vegetation: ['Shrub'], terrain: ['Plains'], 'wind-speed': [0], 'wind-direction': [0], 'spark-position': ['any place'] });
  assert.equal(allowed('a2p4')['wind-speed'].length, 31);
  assert.deepEqual(allowed('a2p4').drought, ['Mild Drought']);
  assert.deepEqual(allowed('a2p5')['spark-position'], ['bottom', 'top']);
  assert.deepEqual(allowed('a2p5').terrain, ['Mountains']);
  assert.equal(wildfirePageRun('a9p9'), null);
  assert.deepEqual(['a2p3', 'a2p4', 'a2p5'].map((p) => wildfireZoneCount(p)), [2, 2, 2]);
  assert.deepEqual(['a2p3', 'a2p4', 'a2p5'].map((p) => wildfirePageAsks(p)), [['drought'], ['wind-speed', 'wind-direction'], ['spark-position']]);
});

test('WR2, IT4 tightened: ST-W-018 (three zones) is not one run on a2 (two zones); ST-W-001 (two) is', () => {
  const errs = checkIntroRows(W, [row('IW-9', ['ST-W-001', 'ST-W-018', 'ST-W-016'])], ctxW);
  assert.ok(errs.some((e) => e.includes('(ST-W-018): IT4: not one run (comparison zones-or-runs, minimumRuns 3; the pages of a2 have at most 2 zones)')), errs.join('\n'));
  assert.ok(!errs.some((e) => e.includes('(ST-W-001): IT4')), errs.join('\n'));
});

test('WR2, IT11/IT12 page-target: a change the page asks for is its own run (a2p5 asks for the spark at the bottom and the top)', () => {
  const mech = { 'ST-W-012': { rule: 'refutable', refutedBy: 'ST-W-011', run: 'fixture' } };
  // ST-W-001 (drought) is the one change a2p5 does not ask for; ST-W-011 and 012 (spark) are a2p5's own run.
  const ok = checkIntroRows(W, [row('IW-9', ['ST-W-001', 'ST-W-011', 'ST-W-012'], { mechanism: mech })], ctxW);
  assert.ok(!ok.some((e) => / IT1[12]:/.test(e)), ok.join('\n'));
  // Two vegetation signs: no wildfire page of a2 asks for vegetation, so two changes on every page.
  const bad = checkIntroRows(W, [row('IW-9', ['ST-W-001', 'ST-W-016', 'ST-W-018'])], ctxW);
  assert.ok(bad.some((e) => e.includes('IT11: on every page more than one sign needs a setting change the page does not ask for')), bad.join('\n'));
});

test('WR2: IW-1 to IW-3 are WITHDRAWN on the owner\'s round-8 answers', () => {
  // Plan 030 WP (named edit; was: the file's wildfire rows were IW-1..3 only, no wildfire row generated, no statements):
  // the round-9 answers add IW-4 and IW-7 WITHDRAWN, IW-6 APPROVED and generated on a2p3 only, and ST-WI-002..006 (the
  // WP test, scripts/pedagogy-intro-triads-wp.test.mjs, pins those).
  const doc = readIntroFile();
  assert.deepEqual(doc.curricula[W].rows.slice(0, 3).map((r) => [r.id, r.status]), [['IW-1', 'WITHDRAWN'], ['IW-2', 'WITHDRAWN'], ['IW-3', 'WITHDRAWN']]);
  assert.ok(doc.curricula[W].rows.slice(0, 3).every((r) => /WR-W-IW-(1|2-IW-3)/.test(r.withdrawn.reason)));
});

test('WR2 drafts: the committed drafts pass their own check; a draft row of IW-5\'s signs passes IT1 to IT14 as drafted and with the drafts approved', () => {
  // Plan 030 WP (named edit; was four draft rows IW-4..7, each failing only IT2 as drafted, posable on a2p3 and a2p4):
  // ST-WI-002..006 are approved (in intro-triads.json), so IW-5's signs are all approved and it passes as drafted too.
  // Plan 030 WA (named edit; was: the committed file's IW-5): the owner's round-10 WP-IW-5 = withdraw moved IW-5 to
  // intro-triads.json as WITHDRAWN, so the committed drafts hold no row; the same signs are checked as fixture row IW-8.
  const committed = checkIntroDrafts(readDraftsFile());
  assert.deepEqual(committed.errors, []);
  assert.deepEqual(committed.report[W] ?? [], []);
  const withRow = structuredClone(readDraftsFile());
  withRow.curricula[W].rows = [row('IW-8', ['ST-W-001', 'ST-WI-002', 'ST-WI-005'])];
  const { errors, report } = checkIntroDrafts(withRow);
  assert.deepEqual(errors, []);
  assert.deepEqual(report[W].map((r) => r.id), ['IW-8']);
  for (const r of report[W]) {
    for (const k of IT_RULES) assert.deepEqual(r.approved[k], [], `${r.id} ${k}`);
    for (const k of IT_RULES) assert.deepEqual(r.asDrafted[k], [], `${r.id} ${k}`);
    assert.deepEqual(r.posedOn, ['a2p3', 'a2p4']);
  }
});

test('WR2 drafts: an approved draft, a status other than PROPOSED, a colliding id, or an unknown reader kind fails the drafts check', () => {
  // Plan 030 WP (named edit; was: the committed drafts file's first statement, ST-WI-001): the file holds no draft
  // statement now, so the cases put a draft of the same shape back (ST-WI-007, an id never used) and change it.
  const base = readDraftsFile();
  const draft = { id: 'ST-WI-007', status: 'PROPOSED', draft: 'fixture', text: 'When the fire goes out, most of the land in each zone has not burned.', trueInModel: true, evidence: 'fixture', surface: 'map', reader: { kind: 'most-unburned', why: 'fixture' }, hold: [], holdWhy: 'fixture', learningPoints: ['LP-W-C4'], learningPointFlag: 'fixture' };
  const withStatement = (f) => { const d = structuredClone(base); const s = structuredClone(draft); f(s); d.curricula[W].statements = [s]; d.curricula[W].surfaces = { 'ST-WI-007': { shows: ['map'], why: 'fixture' } }; return checkIntroDrafts(d).errors; };
  assert.deepEqual(withStatement(() => {}), []);
  assert.ok(withStatement((s) => { s.approval = { date: '2026-12-11', by: 'x', how: 'x' }; }).some((e) => e.includes('a draft carries no approval')));
  assert.ok(withStatement((s) => { s.status = 'APPROVED'; }).some((e) => e.includes("a draft's status is PROPOSED")));
  assert.ok(withStatement((s) => { s.reader.kind = 'past-the-peak'; }).some((e) => e.includes('IT6: reader kind "past-the-peak" is not one of most-unburned, speeds-up, burns-out')));
  assert.ok(withStatement((s) => { s.text = 'I think the fire goes out and most of the land in each zone has not burned.'; }).some((e) => e.includes('IT8')));
  // Plan 030 WA (named edit; was: the committed file's first row, IW-5, renamed): the committed file holds no row now.
  const d = structuredClone(base);
  d.curricula[W].rows = [row('IW-1', ['ST-W-001', 'ST-WI-002', 'ST-WI-005'])];
  assert.ok(checkIntroDrafts(d).errors.some((e) => e.includes('IW-1: the id is already a row of')));
});
