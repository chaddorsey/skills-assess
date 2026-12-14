// Plan 030 WP (docs/completion/030-WP.md; the owner's round-9 answers, docs/pedagogy/review/answers-2026-12-12-intro-round-9/
// responses.json, rows as seen in docs/pedagogy/review/intro-round-9-2026-12-11/extra-sections.json): wildfire's
// approved intro-only statements and row, entered by the ST-FI route (intro-triads.json with approval records), the
// dropped draft, the withdrawn rows, and the row's `onlyPages` (WR2-a2p4 = a2p3-only).
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkIntroDrafts, checkIntroRows, introStatementRows, introTableRows, loadIntroContext, readDraftsFile, readIntroFile } from './pedagogy-intro-triads.mjs';

const W = 'wildfire-830';
const RESPONSES = 'docs/pedagogy/review/answers-2026-12-12-intro-round-9/responses.json';

test('WP: ST-WI-002..006 approved as written (WR2-D2..D6 = approve), each with an approval record citing the round-9 answers', () => {
  const doc = readIntroFile();
  const st = doc.curricula[W].statements;
  assert.deepEqual(st.map((s) => s.id), ['ST-WI-002', 'ST-WI-003', 'ST-WI-004', 'ST-WI-005', 'ST-WI-006']);
  for (const s of st) {
    assert.equal(s.approval.date, '2026-12-12');
    assert.ok(s.approval.how.includes(`WR2-D${s.id.slice(-1)} = approve`) && s.approval.how.includes(RESPONSES), s.id);
    assert.equal(s.status, undefined);
  }
  assert.deepEqual(introStatementRows(doc).filter((s) => s.curriculum === W).map((s) => [s.id, s.words, s.trueInModel, s.reader.kind]), [
    ['ST-WI-002', 'At first the fire spreads slowly, and then it spreads faster.', true, 'speeds-up'],
    ['ST-WI-003', 'The fire stops spreading by itself, even though nobody puts it out.', true, 'burns-out'],
    ['ST-WI-004', 'A fire spreads at the same speed from start to finish.', false, 'speeds-up'],
    ['ST-WI-005', 'A fire keeps spreading until all the land in its zone has burned.', false, 'most-unburned'],
    ['ST-WI-006', 'A fire never stops on its own; people have to put it out.', false, 'burns-out'],
  ]);
});

test('WP: ST-WI-001 dropped (WR2-D1 = drop): in neither file as a statement, its id retired in the drafts file', () => {
  const doc = readIntroFile();
  const drafts = readDraftsFile();
  assert.ok(!doc.curricula[W].statements.some((s) => s.id === 'ST-WI-001'));
  assert.deepEqual(drafts.curricula[W].statements, []);
  assert.deepEqual(drafts.curricula[W].dropped.map((x) => x.id), ['ST-WI-001']);
  assert.ok(drafts.curricula[W].dropped[0].reason.includes('WR2-D1 = drop'));
  // A dropped id taken again fails the drafts check.
  const d = structuredClone(drafts);
  d.curricula[W].statements = [{ ...structuredClone(doc.curricula[W].statements[0]), id: 'ST-WI-001', status: 'PROPOSED', approval: undefined }];
  delete d.curricula[W].statements[0].approval;
  assert.ok(checkIntroDrafts(d).errors.some((e) => e.includes("ST-WI-001: a dropped draft's id is retired")), checkIntroDrafts(d).errors.join('\n'));
});

test('WP: rows: IW-6 APPROVED (WR2-rows, note "IW-6"), IW-4 and IW-7 WITHDRAWN (they hold ST-WI-001); WA: IW-5 WITHDRAWN (WP-IW-5 = withdraw)', () => {
  const doc = readIntroFile();
  // Plan 030 WA (named edit; was: IW-5 a PROPOSED draft in intro-drafts.json, not in this list): the owner's round-10
  // WP-IW-5 = withdraw moved IW-5 here as WITHDRAWN, after IW-4.
  assert.deepEqual(doc.curricula[W].rows.map((r) => [r.id, r.status]), [['IW-1', 'WITHDRAWN'], ['IW-2', 'WITHDRAWN'], ['IW-3', 'WITHDRAWN'], ['IW-4', 'WITHDRAWN'], ['IW-5', 'WITHDRAWN'], ['IW-6', 'APPROVED'], ['IW-7', 'WITHDRAWN']]);
  const by = Object.fromEntries(doc.curricula[W].rows.map((r) => [r.id, r]));
  assert.deepEqual(by['IW-6'].signs, ['ST-W-001', 'ST-WI-005', 'ST-WI-006']);
  assert.ok(by['IW-6'].approval.how.includes('note "IW-6"') && by['IW-6'].approval.how.includes(RESPONSES));
  for (const id of ['IW-4', 'IW-7']) assert.ok(by[id].signs.includes('ST-WI-001') && by[id].withdrawn.reason.includes('WR2-D1 = drop'), id);
  // Plan 030 WA (named edit; was [['IW-5', 'PROPOSED']]): no draft row is left.
  assert.deepEqual(readDraftsFile().curricula[W].rows.map((r) => [r.id, r.status]), []);
  assert.deepEqual(by['IW-5'].signs, ['ST-W-001', 'ST-WI-002', 'ST-WI-005']);
  assert.ok(by['IW-5'].withdrawn.reason.includes('WP-IW-5 = withdraw') && by['IW-5'].withdrawn.reason.includes('answers-2026-12-14-intro-round-10/responses.json'));
});

test('WA: the five intro-only statements\' learning-point links are CONFIRMED (WP-LP = confirm)', () => {
  const doc = readIntroFile();
  const links = Object.fromEntries(doc.curricula[W].statements.map((s) => [s.id, s.learningPoints]));
  assert.deepEqual(links, { 'ST-WI-002': ['LP-W-P2'], 'ST-WI-003': ['LP-W-C4'], 'ST-WI-004': ['LP-W-P2'], 'ST-WI-005': ['LP-W-C4'], 'ST-WI-006': ['LP-W-C4'] });
  for (const s of doc.curricula[W].statements) assert.ok(s.learningPointFlag.includes('CONFIRMED by the owner 2026-12-14: WP-LP = confirm') && !s.learningPointFlag.startsWith('NOT confirmed'), s.id);
});

test('WP: IW-6 is generated on a2p3 only (WR2-a2p4 = a2p3-only, `onlyPages`); without the limit the check would pose it on a2p3 and a2p4', () => {
  const doc = readIntroFile();
  assert.deepEqual(introTableRows(doc).filter((r) => r.curriculum === W).map((r) => [r.id, r.status, r.pages, r.truths]), [['IW-6', 'APPROVED', ['a2p3'], [true, false, false]]]);
  const free = structuredClone(doc);
  const iw6 = free.curricula[W].rows.find((r) => r.id === 'IW-6');
  delete iw6.onlyPages;
  delete iw6.onlyPagesWhy;
  assert.deepEqual(introTableRows(free).find((r) => r.id === 'IW-6').pages, ['a2p3', 'a2p4']);
});

test('WP: onlyPages is checked (IT14): a page where the row is not posable in scope, an empty list, or no why fails', () => {
  const doc = readIntroFile();
  const entry = doc.curricula[W];
  const ctx = loadIntroContext(W, undefined, undefined, entry.surfaces, entry.statements, entry.rows);
  const iw6 = entry.rows.find((r) => r.id === 'IW-6');
  assert.deepEqual(checkIntroRows(W, [iw6], ctx), []);
  assert.ok(checkIntroRows(W, [{ ...iw6, onlyPages: ['a2p5'] }], ctx).some((e) => e.includes('IT14: onlyPages names a2p5')));
  assert.ok(checkIntroRows(W, [{ ...iw6, onlyPages: [] }], ctx).some((e) => e.includes('IT14: onlyPages must be a non-empty list')));
  assert.ok(checkIntroRows(W, [{ ...iw6, onlyPagesWhy: '' }], ctx).some((e) => e.includes('IT14: onlyPages needs onlyPagesWhy')));
});
