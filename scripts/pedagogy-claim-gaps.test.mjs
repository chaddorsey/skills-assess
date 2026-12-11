import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { SIMS, checkGaps, derive, loadContext, renderSheet, run } from './pedagogy-claim-gaps.mjs';
import { FORBIDDEN } from './pedagogy-ct-evidence.mjs';

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const docOf = (sim) => JSON.parse(readRoot(SIMS[sim].gaps));
const W = 'wildfire-model', F = 'flooding-model';
const ctxW = loadContext(W), ctxF = loadContext(F);
const has = (errs, re) => assert.ok(errs.some((e) => re.test(e)), errs.join('\n') || '(no errors)');

test('the repository gap files pass the check', () => {
  assert.deepEqual(checkGaps(docOf(W), ctxW), []);
  assert.deepEqual(checkGaps(docOf(F), ctxF), []);
});

test('every id a gap names exists in the stores', () => {
  for (const [sim, ctx] of [[W, ctxW], [F, ctxF]]) {
    const lps = new Set(ctx.lesson.learning_points.map((l) => l.id));
    const nodes = new Set([...ctx.knowledge.nodes, ...ctx.misconceptions.nodes].map((n) => n.id));
    const tg = new Set(ctx.guidance.entries.map((e) => e.id));
    const cells = ctx.ctEvidence.sims[sim].matrix['systems-reasoning'];
    for (const g of docOf(sim).gaps) {
      const ev = g.evidence;
      for (const x of ev.learningPoints || []) assert.ok(lps.has(x), `${g.id} ${x}`);
      for (const x of ev.statements || []) assert.ok(ctx.approved.includes(x) && ctx.table.has(x), `${g.id} ${x}`);
      for (const x of ev.nodes || []) assert.ok(nodes.has(x), `${g.id} ${x}`);
      for (const x of ev.teacherGuidance || []) assert.ok(tg.has(x), `${g.id} ${x}`);
      for (const x of ev.cells || []) assert.ok(cells[x], `${g.id} ${x}`);
    }
  }
  const d = docOf(W);
  d.gaps[0].evidence.statements = ['ST-W-999'];
  d.gaps[1].evidence.learningPoints = ['LP-W-C99'];
  d.gaps[2].evidence.nodes = ['MC-W-nothing'];
  const errs = checkGaps(d, ctxW);
  has(errs, /ST-W-999 is not an approved statement/);
  has(errs, /learning point LP-W-C99 is not in lesson.json/);
  has(errs, /node MC-W-nothing is in neither/);
  const f = docOf(F);
  f.gaps[0].evidence.statements = ['ST-X-004'];
  has(checkGaps(f, ctxF), /ST-X-004 is not an approved statement of this simulation/);
});

test('every G1 gap record appears exactly once', () => {
  // Plan 012 G2b (2026-12-03): 12 -> 5 and 1 -> 0. The approved statements ST-W-048 to 050 and ST-F-032 closed the G1
  // gap records of ST-W-012, 013, 014, 015, 018, 020, 037 and ST-F-009 (gaps GAP-W-10, 12, 15 and GAP-F-06, now
  // closed); only open gaps carry records. The mutation below used ST-W-013, whose record is closed; it uses ST-W-023.
  // Plan 012 G13b (2026-12-03): 5 -> 10. ST-W-048 was withdrawn, so ST-W-012, 013, 014, 015 and 020 carry their gap
  // records again (GAP-W-10, reopened).
  // Plan 012 G5c (2026-12-03): 10 -> 8. The owner retired ST-W-023 and ST-W-029, so their claim records and gap records
  // are gone (GAP-W-13, which carried them, removed); the mutation below uses ST-W-038 in place of ST-W-023.
  // Unit G4 (owner, 2026-12-08, P2 (a): ST-F-043 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was flood 0): 0 -> 1, ST-F-043's gap record (GAP-F-20, open).
  for (const [sim, ctx, n] of [[W, ctxW, 8], [F, ctxF, 1]]) {
    const g1 = ctx.claims.claims.filter((r) => r.counterpart?.gap).map((r) => r.id);
    assert.equal(g1.length, n);
    const carried = docOf(sim).gaps.filter((g) => !g.closed).flatMap((g) => g.evidence.g1Gaps || []);
    assert.deepEqual([...carried].sort(), [...g1].sort());
  }
  const d = docOf(W);
  const g = d.gaps.find((x) => !x.closed && (x.evidence.g1Gaps || []).includes('ST-W-038'));
  g.evidence.g1Gaps = g.evidence.g1Gaps.filter((x) => x !== 'ST-W-038');
  has(checkGaps(d, ctxW), /G1 gap record ST-W-038 appears 0 times/);
  const d2 = docOf(W);
  d2.gaps.find((x) => x.kind === 'false-only' && !x.closed && !(x.evidence.g1Gaps || []).includes('ST-W-007')).evidence.g1Gaps.push('ST-W-007');
  has(checkGaps(d2, ctxW), /G1 gap record ST-W-007 appears 2 times/);
});

test('every learning point with no statement, derived here from the stores, appears', () => {
  for (const [sim, ctx] of [[W, ctxW], [F, ctxF]]) {
    const rows = ctx.approved.map((id) => ctx.table.get(id));
    const cw = ctx.misconceptions.edges.filter((e) => e.type === 'competes-with');
    const none = [], rivalOnly = [];
    for (const lp of ctx.lesson.learning_points.filter((l) => l.module === sim)) {
      const k = `K-${lp.id}`;
      const direct = rows.filter((r) => r.nodeId === k);
      const rival = rows.filter((r) => r.nodeKind === 'misconception' && cw.some((e) => e.from === r.nodeId && e.to === k));
      if (!direct.length && !rival.length) none.push(lp.id);
      if (!direct.length && rival.length) rivalOnly.push(lp.id);
    }
    const listed = (kind) => docOf(sim).gaps.filter((g) => g.kind === kind).flatMap((g) => g.evidence.learningPoints);
    assert.deepEqual([...listed('no-statement')].sort(), none);
    assert.deepEqual([...listed('rival-only')].sort(), rivalOnly);
  }
  // The lists as the inventory report gives them, with G1's finding that ST-X statements are not flood's.
  assert.deepEqual(derive(ctxW).noStatement, ['LP-W-C2', 'LP-W-C3', 'LP-W-P1', 'LP-W-P4', 'LP-W-P5', 'LP-W-P6']);
  assert.deepEqual(derive(ctxW).rivalOnly, ['LP-W-C1', 'LP-W-P3', 'LP-W-R3']);
  assert.deepEqual(derive(ctxF).noStatement, ['LP-F-P1', 'LP-F-P2', 'LP-F-P4']);
  assert.deepEqual(derive(ctxF).rivalOnly, ['LP-F-C1', 'LP-F-C6']);
  const d = docOf(F);
  d.gaps = d.gaps.filter((g) => !(g.evidence.learningPoints || []).includes('LP-F-P2'));
  has(checkGaps(d, ctxF), /LP-F-P2 is a no-statement learning point by the data and appears 0 times/);
});

test('ST-W-027 has its own node-question entry; low claim kinds, weak cells and the about list are all carried', () => {
  const d = docOf(W);
  d.gaps = d.gaps.filter((g) => g.kind !== 'node-question');
  has(checkGaps(d, ctxW), /ST-W-027: its node question/);
  const d2 = docOf(W);
  d2.gaps = d2.gaps.filter((g) => g.evidence.claimKind !== 'whole');
  const errs = checkGaps(d2, ctxW);
  has(errs, /claim kind whole has 0 true claim/);
  has(errs, /cell S5 is rated weak and no gap cites it/);
  const f = docOf(F);
  f.gaps.find((g) => g.kind === 'about-group').evidence.statements.pop();
  has(checkGaps(f, ctxF), /statements differ from the about list/);
  const f2 = docOf(F);
  f2.gaps.find((g) => g.evidence.scope === 'non-simulation-pages').evidence.counts.teacherGuidance = 1;
  has(checkGaps(f2, ctxF), /counts .* differ from the data/);
});

test('a quote not found where its ref points fails', () => {
  const d = docOf(W);
  d.gaps.find((g) => (g.evidence.quotes || []).length).evidence.quotes[0].text = 'words that are in no source';
  has(checkGaps(d, ctxW), /quote is not in/);
});

test('none of the forbidden words appears in the files or the sheets, and the check catches one', () => {
  for (const sim of [W, F]) {
    const text = (readRoot(SIMS[sim].gaps) + renderSheet(docOf(sim), loadContext(sim))).toLowerCase();
    for (const w of FORBIDDEN) assert.ok(!text.includes(w), `${sim}: ${w}`);
  }
  assert.deepEqual(FORBIDDEN, ['correct', 'incorrect', 'wrong', 'failed', 'mistake', 'properly']);
  const d = docOf(W);
  d.gaps[0].missing = 'The statement is wrong.';
  has(checkGaps(d, ctxW), /forbidden word "wrong"/);
});

test('no gap carries statement wording of its own: the fields are the listed ones', () => {
  // Plan 012 G2b (2026-12-03): `closed` added, for gaps closed by statements approved since.
  // Plan 012 G13b (2026-12-03): `reopened` added; GAP-W-10 carries the owner's own mark, leave out (every other owner null).
  const allowed = new Set(['id', 'kind', 'missing', 'evidence', 'note', 'authoring', 'wouldNeed', 'recommendation', 'owner', 'closed', 'reopened']);
  for (const sim of [W, F]) for (const g of docOf(sim).gaps) {
    for (const k of Object.keys(g)) assert.ok(allowed.has(k), `${g.id} has field ${k}`);
    assert.equal(g.owner, g.id === 'GAP-W-10' ? 'leave out' : null, g.id);
  }
});

test('the sheets are generated twice to identical bytes and equal the committed files', () => {
  const a = run({ write: false }), b = run({ write: false });
  assert.deepEqual(a.errs, []);
  for (const sim of [W, F]) {
    assert.equal(a.sheets[sim], b.sheets[sim]);
    assert.equal(a.sheets[sim], readRoot(SIMS[sim].gapSheet));
  }
});

// Plan 015 A2b (2026-12-05): the owner directed A1's C1 to C5 be integrated; they are listed as owner-directed gaps
// (their wording is not approved, so they cannot be statements or claim records: plan 012 decision D1).
test('owner-directed gaps: A1 C1 to C5 on flood only, and what the check requires of each', () => {
  const directed = (sim) => docOf(sim).gaps.filter((g) => g.kind === 'owner-directed').map((g) => `${g.id} ${g.evidence.a1} ${g.wouldNeed}`);
  assert.deepEqual(directed(W), []);
  assert.deepEqual(directed(F), ['GAP-F-15 C1 1', 'GAP-F-16 C2 1', 'GAP-F-17 C3 1', 'GAP-F-18 C4 1', 'GAP-F-19 C5 3']);
  const mut = (f) => { const d = docOf(F); f(d.gaps.find((g) => g.id === 'GAP-F-16'), d); return checkGaps(d, ctxF); };
  has(mut((g) => { g.recommendation.mark = 'later'; }), /GAP-F-16: an owner-directed gap is marked author/);
  has(mut((g) => { g.wouldNeed = 0; }), /GAP-F-16: an owner-directed gap needs at least one new statement/);
  has(mut((g) => { g.evidence.a1 = 'X2'; }), /GAP-F-16: evidence.a1 is not an A1 proposal id/);
  has(mut((g) => { g.evidence.a1 = 'C1'; }), /A1 proposal C1 appears in 2 owner-directed gaps/);
  has(mut((g) => { g.evidence.questions = []; }), /GAP-F-16: an owner-directed gap names no question/);
  has(mut((g) => { g.evidence.questions[0].id = 'managed_interactive_1'; }), /question managed_interactive_1 is not in tools\/flood-data\/question-map.json/);
  has(mut((g) => { g.evidence.questions[0].page = 'a2p6'; }), /question managed_interactive_22292 is on a2p5, not a2p6/);
  has(mut((g) => { g.evidence.pages = ['a2p5']; }), /page a2p5 is not a simulation page of flooding-model/);
  has(mut((g) => { g.evidence.pages = []; delete g.note; }), /GAP-F-16: no simulation page and no note saying why/);
  // Plan 015 A2c (2026-12-05): the owner approved the wording, the statements were entered and the five gaps closed.
  // Closing needs at least wouldNeed statements, each approved and entered in the claims file (a record or about).
  // Plan 015 A2d (2026-12-05): the owner put ST-F-040 on hold, so it left the store and GAP-F-17 (A1 C3, its source)
  // is reopened for it; ST-F-035 stays entered (the closing record keeps both, as closedBefore).
  assert.deepEqual(docOf(F).gaps.filter((g) => g.kind === 'owner-directed').map((g) => `${g.id} ${g.closed ? g.closed.by.join(' ') : `reopened, was ${g.reopened.closedBefore.by.join(' ')}`}`), ['GAP-F-15 ST-F-033', 'GAP-F-16 ST-F-034', 'GAP-F-17 reopened, was ST-F-035 ST-F-040', 'GAP-F-18 ST-F-036', 'GAP-F-19 ST-F-037 ST-F-038 ST-F-039 ST-F-041']);
  assert.deepEqual(checkGaps(docOf(F), ctxF), []);
  const mut19 = (f) => { const d = docOf(F); f(d.gaps.find((g) => g.id === 'GAP-F-19')); return checkGaps(d, ctxF); };
  has(mut19((g) => { g.closed.by = ['ST-F-037']; }), /GAP-F-19: closed by 1 statement\(s\), but it needs 3/);
  has(mut19((g) => { g.closed.by = ['ST-F-037', 'ST-F-038', 'ST-F-999']; }), /GAP-F-19: closed by ST-F-999, which is not an approved statement/);
  has(mut19((g) => { g.closed.by = ['ST-F-037', 'ST-F-038', 'ST-F-999']; }), /GAP-F-19: closed by ST-F-999, which is neither a claim record nor an about entry/);
  const sheet = renderSheet(docOf(F), ctxF);
  assert.match(sheet, /## f\. A claim the module targets that the store lacks/);
  assert.match(sheet, /Question 22292 \(activity 2, a2p5, no Flood Explorer on this page\)/);
  assert.doesNotMatch(renderSheet(docOf(W), ctxW), /owner-directed|## f\./);
});

// Plan 012 G2b (2026-12-03): a gap closed by statements approved since it was listed.
// Plan 012 G13b (2026-12-03): three of the seven reopened (ST-W-048 withdrawn; ST-F-032 no longer a mechanism).
test('closed gaps: four still closed, three reopened, and what the check requires of each', () => {
  const closed = (sim) => docOf(sim).gaps.filter((g) => g.closed).map((g) => `${g.id} ${g.closed.by.join(' ')}`);
  assert.deepEqual(closed(W), ['GAP-W-12 ST-W-049', 'GAP-W-15 ST-W-050']);
  // Plan 015 A2c (2026-12-05): + GAP-F-07 closed again (reopened 2026-12-03) by the four new mechanism claims, and the
  // five owner-directed gaps closed by the statements entered for them.
  // Plan 015 A2d (2026-12-05): ST-F-040 held by the owner and out of the store: GAP-F-07 is closed by the other three,
  // and GAP-F-17 is reopened (below).
  assert.deepEqual(closed(F), ['GAP-F-06 ST-F-032', 'GAP-F-07 ST-F-034 ST-F-035 ST-F-036', 'GAP-F-10 ST-F-032', 'GAP-F-15 ST-F-033', 'GAP-F-16 ST-F-034', 'GAP-F-18 ST-F-036', 'GAP-F-19 ST-F-037 ST-F-038 ST-F-039 ST-F-041']);
  assert.match(renderSheet(docOf(F), ctxF), /\*\*Reopened on 2026-12-03\.\*\*[^\n]*\n- \*\*Closed again on 2026-12-05 by ST-F-034, ST-F-035, ST-F-036\.\*\*/);
  const reopened = (sim) => docOf(sim).gaps.filter((g) => g.reopened).map((g) => `${g.id} ${g.reopened.closedBefore.by.join(' ')}`);
  assert.deepEqual(reopened(W), ['GAP-W-10 ST-W-048', 'GAP-W-19 ST-W-048']);
  assert.deepEqual(reopened(F), ['GAP-F-07 ST-F-032', 'GAP-F-17 ST-F-035 ST-F-040']);
  // Plan 015 A2d: GAP-F-17 cannot be closed again by the held ST-F-040, which is no longer an approved statement
  const d6 = docOf(F);
  Object.assign(d6.gaps.find((g) => g.id === 'GAP-F-17'), { closed: { by: ['ST-F-035', 'ST-F-040'], date: '2026-12-06', how: 'x' } });
  has(checkGaps(d6, ctxF), /GAP-F-17: closed by ST-F-040, which is not an approved statement/);
  // closed again by the withdrawn statement: not approved, and its records carry a gap again
  const d = docOf(W);
  const g10 = d.gaps.find((g) => g.id === 'GAP-W-10');
  g10.closed = g10.reopened.closedBefore; delete g10.reopened;
  const errs = checkGaps(d, ctxW);
  has(errs, /GAP-W-10: closed by ST-W-048, which is not an approved statement/);
  has(errs, /GAP-W-10: closed, but ST-W-012 still has a G1 gap record/);
  // a reopened gap keeps the closing record it replaces, and is never also closed
  const d1 = docOf(F);
  delete d1.gaps.find((g) => g.id === 'GAP-F-07').reopened.closedBefore;
  has(checkGaps(d1, ctxF), /GAP-F-07: reopened without the closing record it replaces/);
  const d5 = docOf(F);
  d5.gaps.find((g) => g.id === 'GAP-F-07').closed = { by: ['ST-F-032'], date: '2026-12-03', how: 'x' };
  has(checkGaps(d5, ctxF), /GAP-F-07: both closed and reopened/); // closed on the day it was reopened: not closed again
  assert.match(renderSheet(docOf(W), ctxW), /\*\*Reopened on 2026-12-03\.\*\*/);
  // closed by a statement no record names as its counterpart
  const d2 = docOf(W);
  d2.gaps.find((g) => g.id === 'GAP-W-12').closed.by = ['ST-W-050'];
  has(checkGaps(d2, ctxW), /GAP-W-12: closed, but ST-W-018's counterpart names none of ST-W-050/);
  // closed while the data still shows the gap
  const d3 = docOf(W);
  d3.gaps.find((g) => g.id === 'GAP-W-18').closed = { by: ['ST-W-049'], date: '2026-12-03', how: 'x' };
  const errs3 = checkGaps(d3, ctxW);
  has(errs3, /GAP-W-18: closed, but claim kind whole still has 0 claim/);
  has(errs3, /GAP-W-18: closed, but none of ST-W-049 is a whole claim/);
  // a kind that cannot be closed; a closing id that is not approved; no date
  const d4 = docOf(W);
  Object.assign(d4.gaps.find((g) => g.kind === 'about-group'), { closed: { by: ['ST-W-999'], how: 'x' } });
  const errs4 = checkGaps(d4, ctxW);
  has(errs4, /a gap of kind about-group cannot be closed/);
  has(errs4, /closed by ST-W-999, which is not an approved statement/);
  has(errs4, /closed with no date/);
  // the sheet says what closed each
  assert.match(renderSheet(docOf(F), ctxF), /\*\*Closed on 2026-12-03 by ST-F-032\.\*\*/);
});

// ---- Plan 023, unit EC5: Evolution Readiness's gaps (checkEvoGaps) ------------------------------------------------
test('evo: every gap is what the data gives; the check catches evidence that drifts and an owner mark', async () => {
  const { EVO_GAPS, checkEvoGaps, loadEvoContext, deriveEvo } = await import('./pedagogy-claim-gaps.mjs');
  const ctx = loadEvoContext();
  const d = JSON.parse(readRoot(EVO_GAPS.gaps));
  assert.deepEqual(checkEvoGaps(d, ctx), []);
  assert.deepEqual(d.gaps.find((g) => g.kind === 'about-group').evidence, deriveEvo(ctx)['about-group']);
  const bad = (f) => { const x = JSON.parse(readRoot(EVO_GAPS.gaps)); f(x); return checkEvoGaps(x, ctx); };
  has(bad((x) => { x.gaps[0].evidence.statements.pop(); }), /is not what the data gives/);
  has(bad((x) => { x.gaps[0].owner = 'later'; }), /owner is not null/);
  has(bad((x) => { x.gaps[0].id = 'GAP-E-9'; }), /is not GAP-E-01/);
});

test('evo: the sheet is generated twice to identical bytes and equals the committed file', async () => {
  const { EVO_GAPS } = await import('./pedagogy-claim-gaps.mjs');
  const a = run({ write: false }), b = run({ write: false });
  assert.equal(a.sheets[EVO_GAPS.sim], b.sheets[EVO_GAPS.sim]);
  assert.equal(a.sheets[EVO_GAPS.sim], readRoot(EVO_GAPS.gapSheet));
});
