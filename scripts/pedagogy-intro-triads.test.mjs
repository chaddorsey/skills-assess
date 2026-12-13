// Plan 030, unit U3 (docs/plans/2026-12-10-030-intro-triads-investigation.md B7, U3 "Done when": "fixtures: IF-1
// passes, IF-2 (all true) passes, an all-false row fails IT10, a row with ST-F-008 fails IT4, with ST-F-004 fails IT3,
// with a PROP-* fails IT2, with ST-W-011 fails IT6 [plan 030 WR: now ST-W-006; ST-W-011 has a reader]; node scripts/pedagogy-check.mjs exits 0 on HEAD data").
//
// IF-2 here is the row as authored (unit U11): activity a3, not a1 as B5 wrote it. B5 believed ST-F-033's reveal offers
// all on a1p7; reveal-flood.json gives a1p7 `offers: "part"` (missing "time-period at present"), so on a1 the row fails
// IT5 (pinned below), and on a3 (a3p4) all three are offered in full.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { ROOT } from './pedagogy/lib.mjs';
import { achievableOn, scopePagesOf, scopedPagesOf, introTableRows, introStatementRows, checkIntroStatements, checkIntroRows, checkIntroTriads, floodPageRun, loadIntroContext, offeredPagesOf, pageOffers, pagesOf, recipeText, revealOf } from './pedagogy-intro-triads.mjs';

const F = 'geo-flood-678', W = 'wildfire-830';
const ctxF = loadIntroContext(F), ctxW = loadIntroContext(W);
const row = (id, activity, signs, extra = {}) => ({ id, activity, signs, why: 'fixture', status: 'PROPOSED', ...extra });
const SHOWN_033 = { 'ST-F-033': { rule: 'shown', shownBy: 'ST-F-033', read: 'whether water covers Route 8 while places beside it stay dry' } };
const IF1 = row('IF-1', 'a1', ['ST-F-001', 'ST-F-002', 'ST-F-032']);
const IF2 = row('IF-2', 'a3', ['ST-F-001', 'ST-F-032', 'ST-F-033'], { mechanism: SHOWN_033 });
const only = (errs, rule) => {
  assert.ok(errs.length > 0, 'expected errors');
  assert.ok(errs.some((e) => e.includes(`${rule}:`)), `${rule} not among:\n${errs.join('\n')}`);
};

// Plan 030 round 2 (named edit of this branch's own tests; was "U3: IF-1 passes (a1p7)" and "U3: IF-2, all three true,
// passes (a3p4)"): under rule IT13 (achievable) neither passes any more, and both are WITHDRAWN in the authored file.
// Plan 030 round 3 (named edit; docs/completion/030-R3.md Q1): with ST-F-032's short-storm hold lifted (the owner's
// R2-Q1), IF-1 no longer fails for its run; it still fails IT13 for its surface (no gauge on a1p7). Was also asserted:
// "no one run settles every sign: storm-length: ST-F-001 holds long, ST-F-002 holds long, ST-F-032 holds short".
test('round 2, IT13: IF-1 fails on a1p7, for its surface (no gauge on a1p7); since round 3 not for its run', () => {
  const errs = checkIntroRows(F, [IF1], ctxF);
  assert.deepEqual(offeredPagesOf(IF1, ctxF), ['a1p7']);
  assert.deepEqual(pagesOf(IF1, ctxF), []);
  assert.ok(errs.some((e) => e.includes('IT13: not achievable on a1p7: ST-F-001\'s surface "gauge1" is not on a1p7')), errs.join('\n'));
  assert.ok(!errs.some((e) => e.includes('no one run settles every sign')), errs.join('\n'));
});

test('round 2, IT13: IF-2 (all true) fails on a3p4: no one run settles every sign', () => {
  assert.deepEqual(offeredPagesOf(IF2, ctxF), ['a3p4']);
  only(checkIntroRows(F, [IF2], ctxF), 'IT13');
});

test('round 2, IT13 positive: the page offers its surfaces (from affordances-flood.json) and one run settles signs that agree', () => {
  assert.deepEqual(pageOffers(ctxF, 'a1p7').filter((a) => ctxF.affordances.get(a).kind === 'display'), ['graph', 'maps', 'map', 'time-slider']);
  assert.ok(pageOffers(ctxF, 'a2p6').includes('gauge1'));
  // a1p7's run: what the page tells the student to set (pages.md: heavy, long, medium), on the past map, no levee.
  const run = floodPageRun('a1p7');
  assert.deepEqual(Object.fromEntries(Object.entries(run).map(([k, v]) => [k, v.allowed])), { 'rain-amount': ['heavy'], 'storm-length': ['long'], 'starting-water-level': ['medium'], 'time-period': ['past'], levees: ['none'] });
  // a2p1 asks the student to vary rain and storm: any offered value; the water level is the one it sets.
  assert.deepEqual(floodPageRun('a2p1')['storm-length'].allowed, ['short', 'medium', 'long']);
  const one = achievableOn(['ST-F-002'], 'a1p7', ctxF);
  assert.equal(one.ok, true);
  assert.equal(recipeText(one.recipe), 'rain-amount heavy, storm-length long, starting-water-level medium, time-period past, levees none');
  // Two signs that agree on one run, with their gauges on the page (a2p6: heavy, medium storm, medium water).
  assert.equal(achievableOn(['ST-F-013', 'ST-F-012'], 'a2p6', ctxF).ok, true);
  // A sign with no authored surface fails (a) with that reason.
  assert.deepEqual(achievableOn(['ST-F-002'], 'a1p7', { ...ctxF, surfaces: {} }).reasons, ['ST-F-002 names no surface (surfaces.ST-F-002.shows)']);
  // A simulation with no page-run table. Plan 030 WR2 (named edit; was wildfire itself, which now has wildfirePageRun):
  // wildfire's context with its page run taken away.
  assert.ok(achievableOn(['ST-W-011'], 'a2p5', { ...ctxW, pageRun: () => null }).reasons.some((r) => r.startsWith('no page-run table for wildfire-model')));
});

test('round 2: a WITHDRAWN row needs its record, is not checked by IT1-IT13, and is not generated', () => {
  const w = { ...IF1, status: 'WITHDRAWN' };
  assert.ok(checkIntroRows(F, [w], ctxF).some((e) => e.includes('is WITHDRAWN, so it needs withdrawn')));
  assert.deepEqual(checkIntroRows(F, [{ ...w, withdrawn: { date: '2026-12-11', by: 'fixture', reason: 'fixture' } }], ctxF), []);
  assert.ok(checkIntroRows(F, [{ ...IF1, withdrawn: { date: '2026-12-11', by: 'x', reason: 'x' } }], ctxF).some((e) => e.includes('carries no withdrawn record')));
  const doc = JSON.parse(execFileSync('cat', ['docs/pedagogy/store/authored/intro-triads.json'], { cwd: ROOT, encoding: 'utf8' }));
  // Plan 030 round 3 (named edit; was the three WITHDRAWN rows only, and an empty table): IF-4 (PROPOSED) is added; the
  // withdrawn rows are still not generated, so the table holds IF-4 alone.
  // Plan 030 round 4 (named edit; was IF-4 PROPOSED and the table [IF-4]): IF-4 is WITHDRAWN (the owner: "still a pretty
  // weak triad"); IF-5 to IF-8 are PROPOSED.
  // Plan 030, "Owner's answers on round 4" (named edit; was IF-5 to IF-8 PROPOSED): the four are APPROVED.
  assert.deepEqual(doc.curricula[F].rows.map((r) => [r.id, r.status]), [['IF-1', 'WITHDRAWN'], ['IF-2', 'WITHDRAWN'], ['IF-3', 'WITHDRAWN'], ['IF-4', 'WITHDRAWN'], ['IF-5', 'APPROVED'], ['IF-6', 'APPROVED'], ['IF-7', 'APPROVED'], ['IF-8', 'APPROVED']]);
  // Plan 030 EP (named edit; was the four flood ids only): flood's live rows, then Evolution Readiness's three candidates.
  // Plan 030 WP (named edit; was without IW-6): then wildfire's approved IW-6 (the owner's round-9 WR2-rows, note "IW-6").
  assert.deepEqual(introTableRows(doc).map((r) => r.id), ['IF-5', 'IF-6', 'IF-7', 'IF-8', 'IE-1', 'IE-2', 'IE-3', 'IW-6']);
});

test('U3: IF-2 on a1, as B5 placed it, fails IT5 (ST-F-033 is offered only in part on a1p7)', () => {
  assert.equal(revealOf('ST-F-033', ctxF).availableOn.find((a) => a.page === 'a1p7').offers, 'part');
  only(checkIntroRows(F, [{ ...IF2, activity: 'a1' }], ctxF), 'IT5');
});

test('U3: an all-false row fails IT10', () => {
  // ST-F-002 (F, via ST-F-001), ST-F-009 (F, mechanism refuted by its own within-run read), ST-F-017 (F, via ST-F-033).
  const r = row('IF-9', 'a3', ['ST-F-002', 'ST-F-009', 'ST-F-017'], {
    mechanism: { 'ST-F-009': { rule: 'refutable', refutedBy: 'ST-F-009', run: 'fixture run' }, 'ST-F-017': { rule: 'refutable', refutedBy: 'ST-F-033', run: 'fixture run' } },
  });
  const errs = checkIntroRows(F, [r], ctxF);
  only(errs, 'IT10');
});

test('U3: a row with ST-F-008 fails IT4 (four runs)', () => only(checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-001', 'ST-F-002', 'ST-F-008'])], ctxF), 'IT4'));
test('U3: a row with ST-F-004 fails IT3 (G1 truth unknown)', () => only(checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-001', 'ST-F-002', 'ST-F-004'])], ctxF), 'IT3'));
// Plan 030 round 2, Part 1: the owner's IT-unknown "no" (2026-12-10: the two Lab statements whose truth is recorded as
// unknown may not be intro signs). IT3 already enforces it; pinned here on exactly those two statements.
test('round 2, IT-unknown (owner: no): ST-F-034 and ST-F-035 (G1 truth unknown) each fail IT3', () => {
  for (const id of ['ST-F-034', 'ST-F-035']) {
    assert.equal(ctxF.claims.get(id).trueInModel, 'unknown');
    const errs = checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-002', 'ST-F-032', id])], ctxF);
    assert.ok(errs.some((e) => e.includes(`(${id}): IT3: G1 truth is "unknown"`)), errs.join('\n'));
  }
});
test('U3: a row with a PROP-* sign fails IT2', () => only(checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-001', 'ST-F-002', 'PROP-F-O1'])], ctxF), 'IT2'));
// Plan 030 WR (named edit; was "U3: a row with ST-W-011 fails IT6 (wildfire has no claim-specific reader)"): wildfire's
// claim readers (apps/activity/src/sims/wildfire-model/facts/claims.ts) make ST-W-011, 012 and 013 computable, so IW-1
// no longer fails IT6; a wildfire statement with no reader still does.
// Plan 030 WR2 (named edit; was ST-W-006, which now has the two-run wind reader facts/wind.ts): ST-W-021 (no reader).
test('U3: a wildfire row fails IT6 on a statement with no reader (ST-W-021); IW-1 (ST-W-011, 012, 013) no longer fails IT6', () => {
  only(checkIntroRows(W, [row('IW-9', 'a2', ['ST-W-011', 'ST-W-012', 'ST-W-021'])], ctxW), 'IT6');
  const errs = checkIntroRows(W, [row('IW-1', 'a2', ['ST-W-011', 'ST-W-012', 'ST-W-013'])], ctxW);
  assert.ok(!errs.some((e) => e.includes('IT6:')), errs.join('\n'));
});

test('U3: the other rules each fire on their own fixture', () => {
  only(checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-001', 'ST-F-001', 'ST-F-032'])], ctxF), 'IT1');
  only(checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-001', 'ST-F-032'])], ctxF), 'IT1');
  // ST-F-033 is a mechanism: without a record IT7 fails.
  only(checkIntroRows(F, [{ ...IF2, mechanism: undefined }], ctxF), 'IT7');
  // Two signs that need a setting change (ST-F-005, ST-F-006 vary storm length and rain): IT11 (and IT4).
  only(checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-001', 'ST-F-005', 'ST-F-006'])], ctxF), 'IT11');
  // ST-F-002 reads its approved sign wording (SW-F-002), not the table's first-person words, so IT8 passes for it.
  // (Round 2: was deepEqual [] on IF-1, which now fails IT13; the IT8 claim is what is asserted.)
  assert.ok(!checkIntroRows(F, [IF1], ctxF).some((e) => e.includes('IT8:')));
  // A row may not copy wording, nor be APPROVED without an approval record.
  only(checkIntroRows(F, [{ ...IF1, status: 'APPROVED' }], ctxF), 'needs approval');
});

test('U3: the authored file passes, and pedagogy-check exits 0 on HEAD data', () => {
  assert.deepEqual(checkIntroTriads(JSON.parse(execFileSync('cat', ['docs/pedagogy/store/authored/intro-triads.json'], { cwd: ROOT, encoding: 'utf8' }))), []);
  execFileSync(process.execPath, ['scripts/pedagogy-check.mjs'], { cwd: ROOT, stdio: 'pipe' });
});

// Plan 030 round 3 (named edit; was "round 2, IT13 + IT14: the near row passes only under the what-if of no short-storm
// hold, and only in the intro scope"): the owner's R2-Q1 lifted the hold in reveal-flood.json, so the what-if is now the
// data. The near row passes the WHOLE check on HEAD data; the authored IF-4 is that row; restoring the old hold (a what-if
// the other way) makes it fail IT13 again; IT14 still refuses it past the scope.
// Plan 030 round 4 (named edit; was: IF-4 PROPOSED, passing on HEAD data, and "the old hold would fail it" as a
// what-if): the owner's R3-effect (intro-only) restored the hold in reveal-flood.json; the row passes only with the
// intro-only conditions (IT15) of the file's rows, which ctxF merges; with the ordinary holds alone it fails IT13. IF-4
// itself is WITHDRAWN.
test('round 3/4, IT13 + IT14: ST-F-002 / ST-F-009 / ST-F-032 passes at a1p7 only by the intro-only conditions, only in the intro scope', () => {
  const near = row('IF-9', 'a1', ['ST-F-002', 'ST-F-009', 'ST-F-032'], { mechanism: { 'ST-F-009': { rule: 'refutable', refutedBy: 'ST-F-009', run: 'fixture run' } } });
  assert.deepEqual(scopePagesOf(ctxF), ['a1p7', 'a2p1']);
  assert.deepEqual(checkIntroRows(F, [near], ctxF), []);
  assert.deepEqual(scopedPagesOf(near, ctxF), ['a1p7']);
  assert.equal(recipeText(achievableOn(near.signs, 'a1p7', ctxF).recipe), 'rain-amount heavy, storm-length long, starting-water-level medium, time-period past, levees none');
  const authored = JSON.parse(execFileSync('cat', ['docs/pedagogy/store/authored/intro-triads.json'], { cwd: ROOT, encoding: 'utf8' }));
  const if4 = authored.curricula[F].rows.find((r) => r.id === 'IF-4');
  assert.equal(if4.status, 'WITHDRAWN');
  assert.deepEqual(if4.signs, near.signs);
  for (const id of ['ST-F-009', 'ST-F-032']) assert.deepEqual(ctxF.reveal.get(id).hold, [{ setting: 'storm-length', values: ['short'] }]);
  only(checkIntroRows(F, [near], { ...ctxF, introConditions: {} }), 'IT13');
  const errs = checkIntroRows(F, [near], { ...ctxF, scope: 0 });
  assert.ok(errs.some((e) => e.includes('IT14: posable only on a1p7, past the intro scope (the first 0 model pages: )')), errs.join('\n'));
});

// ---- Plan 030 round 4 (docs/completion/030-R4.md): IT15 (intro-only run conditions) and IT16 (intro-only statements).
const RULING = "The owner's ruling, docs/plans/2026-12-10-030-intro-triads-investigation.md, section x.";
const authored4 = () => JSON.parse(execFileSync('cat', ['docs/pedagogy/store/authored/intro-triads.json'], { cwd: ROOT, encoding: 'utf8' }));

// Plan 030, "Owner's answers on round 4" (named edit; was "the four proposed rows" and a filter on PROPOSED): the four rows
// are APPROVED, each with its approval record citing that plan section.
test('round 4: the four rows (APPROVED by the owner, round 4) pass IT1-IT16 on HEAD data; IF-5, IF-6, IF-7 on a1p7, IF-8 on a2p1', () => {
  const doc = authored4();
  assert.deepEqual(checkIntroTriads(doc), []);
  const rows = doc.curricula[F].rows.filter((r) => r.status === 'APPROVED');
  for (const r of rows) assert.ok(r.approval.how.includes("Owner's answers on round 4"), r.id);
  assert.deepEqual(rows.map((r) => [r.id, r.signs, scopedPagesOf(r, ctxF)]), [
    ['IF-5', ['ST-FI-001', 'ST-FI-003', 'ST-F-009'], ['a1p7']],
    ['IF-6', ['ST-FI-005', 'ST-F-009', 'ST-FI-001'], ['a1p7']],
    ['IF-7', ['ST-FI-001', 'ST-FI-003', 'ST-F-032'], ['a1p7']],
    ['IF-8', ['ST-FI-005', 'ST-F-009', 'ST-FI-002'], ['a2p1']],
  ]);
  // Plan 030 EP (named edit; was over every row): flood's rows' truths.
  assert.deepEqual(introTableRows(doc).filter((r) => r.curriculum === F).map((r) => r.truths), [[true, true, false], [true, false, true], [true, true, true], [true, false, true]]);
});

// Plan 030 EP (the owner's round-4 BR4-E-IE-* = candidate, BR4-E-reader = fund, BR4-E-scope = confirm): Evolution
// Readiness's three candidate rows pass IT1-IT15 now that their readers exist; IE-1 on a1p3, IE-2 and IE-3 on a1p4 (each
// intro-scope page poses its own); without the readers (IT6) and without the candidate record they fail.
// Plan 030 EA (named edit; the owner's round-5 EP-E-candidates = approve, docs/pedagogy/review/answers-2026-12-11-intro-
// round-5/responses.json): the three rows are APPROVED now, each with its approval record. Was: CANDIDATE, with the
// candidate record checked.
test('EP: evo rows IE-1 (a1p3), IE-2 and IE-3 (a1p4) pass on HEAD data; IT6 and the approval record are checked', () => {
  const doc = authored4();
  const E = 'evolution-readiness-000';
  const ctxE = loadIntroContext(E);
  const rows = doc.curricula[E].rows;
  assert.deepEqual(checkIntroRows(E, rows, ctxE), []);
  assert.deepEqual(rows.map((r) => [r.id, r.status, r.signs, scopedPagesOf(r, ctxE)]), [
    ['IE-1', 'APPROVED', ['ST-E-001', 'ST-E-002', 'ST-E-004'], ['a1p3']],
    ['IE-2', 'APPROVED', ['ST-E-005', 'ST-E-006', 'ST-E-007'], ['a1p4']],
    ['IE-3', 'APPROVED', ['ST-E-001', 'ST-E-005', 'ST-E-008'], ['a1p4']],
  ]);
  const noReaders = { ...ctxE, readers: { ...ctxE.readers, 'evolution-readiness': { computable: new Set(), approximate: new Set() } } };
  assert.ok(checkIntroRows(E, rows, noReaders).some((x) => x.includes('IT6')));
  const { approval: _a, ...bare } = rows[0];
  assert.ok(checkIntroRows(E, [bare], ctxE).some((x) => x.includes('approval: { date, by, how }')));
});

test('round 4, IT15: a row naming ST-F-009 passes IT13 on a1p7 only with its intro-only condition', () => {
  const IF5 = authored4().curricula[F].rows.find((r) => r.id === 'IF-5');
  assert.deepEqual(checkIntroRows(F, [IF5], ctxF), []);
  only(checkIntroRows(F, [IF5], { ...ctxF, introConditions: {} }), 'IT13');
});

test('round 4, IT15: the condition must name a sign of the row, an ordinary statement, a hold, and the owner\'s ruling with the plan; nothing else', () => {
  const base = authored4().curricula[F].rows.find((r) => r.id === 'IF-5');
  const w = (c) => checkIntroRows(F, [{ ...base, introConditions: c }], ctxF);
  only(w({ 'ST-F-032': { hold: [], ruling: RULING } }), 'IT15');
  only(w({ 'ST-FI-003': { hold: [], ruling: RULING } }), 'IT15');
  only(w({ 'ST-F-009': { hold: [], ruling: 'lifted' } }), 'IT15');
  only(w({ 'ST-F-009': { hold: [{ setting: 'storm-length' }], ruling: RULING } }), 'IT15');
  only(w({ 'ST-F-009': { hold: [], ruling: RULING, seenEnough: 'A' } }), 'IT15');
});

test('round 4, IT15: every live row naming a sign carries the same condition, or none', () => {
  const rows = authored4().curricula[F].rows;
  const changed = rows.map((r) => (r.id === 'IF-6' ? { ...r, introConditions: undefined } : r));
  const errs = checkIntroRows(F, changed, ctxF);
  assert.ok(errs.some((e) => e.includes('IF-5: IT15: ST-F-009\'s intro-only condition differs from IF-6\'s')), errs.join('\n'));
});

test('round 4, IT16: the intro-only statements pass, and each guard bites (scope, wording, reading bar, reader, approval, learning points)', () => {
  const doc = authored4();
  const entry = doc.curricula[F];
  assert.deepEqual(checkIntroStatements(F, entry, ctxF), []);
  const bad = (patch, i = 0) => {
    const statements = entry.statements.map((s, k) => (k === i ? { ...s, ...patch } : s));
    return checkIntroStatements(F, { ...entry, statements }, ctxF);
  };
  const has = (errs, frag) => assert.ok(errs.some((e) => e.includes(frag)), `${frag} not among:\n${errs.join('\n')}`);
  has(bad({ id: 'ST-F-009' }), 'is not ST-FI-nnn');
  has(bad({ id: 'ST-F-009' }), 'an intro-only statement is in none of them');
  has(bad({ text: 'I think most of the land stays dry.' }), 'IT8');
  has(bad({ text: 'Even in a very very very big storm with lots and lots of rain falling for days and days, most of the land on the map stays dry.' }), 'reading bar');
  has(bad({ reader: { kind: 'eyeballed', why: 'x' } }), 'IT6');
  has(bad({ approval: undefined }), 'needs approval');
  has(bad({ learningPoints: ['LP-F-Z9'] }), 'learningPoints');
  has(bad({ learningPointFlag: '' }), 'learningPointFlag');
  has(checkIntroStatements(F, { ...entry, statementsScope: undefined }, ctxF), 'statementsScope');
  // Not in any ordinary table: the flood statement table, approval store, G1 claims and G3 reveal hold none of them.
  for (const s of entry.statements) for (const m of [ctxF.table, ctxF.claims, ctxF.reveal]) assert.equal(m.has(s.id), false, s.id);
  for (const s of entry.statements) assert.equal(ctxF.approved.has(s.id), false, s.id);
});

test('round 4, IT16: the generated table holds the five approved wordings exactly (Q2-M1, M2, G1, G2, G3), with their readers', () => {
  // Plan 030 WP (named edit; was the whole table): flood's rows (wildfire's ST-WI-002..006 follow them; the WP test pins those).
  assert.deepEqual(introStatementRows(authored4()).filter((s) => s.curriculum === 'geo-flood-678').map((s) => [s.id, s.words, s.reader.kind]), [
    ['ST-FI-001', 'Even in a big storm, most of the land on the map stays dry.', 'peak-below-fraction'],
    ['ST-FI-002', 'In this storm, the water covers only a small part of the map.', 'peak-below-fraction'],
    ['ST-FI-003', 'The flood grows to its biggest size, then gets smaller.', 'past-the-peak'],
    ['ST-FI-004', 'In this storm, the flooded area goes up and then comes back down.', 'past-the-peak'],
    ['ST-FI-005', 'It has to rain for a while before the land starts to flood.', 'floods-after-rain-start'],
  ]);
});
