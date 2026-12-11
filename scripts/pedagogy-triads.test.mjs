import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { SIMS, MAPPING_SHEET, checkTriads, loadContext, renderSheet, run, summarize, FORBIDDEN, firstPersonIn } from './pedagogy-triads.mjs';

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const W = 'wildfire-model', F = 'flooding-model';
const docOf = (sim) => JSON.parse(readRoot(SIMS[sim].triads));
const ctxW = loadContext(W), ctxF = loadContext(F);
const has = (errs, re) => assert.ok(errs.some((e) => re.test(e)), errs.join('\n') || '(no errors)');
const find = (d, id) => d.triads.find((t) => t.id === id);

test('the repository triad files pass the check', () => {
  assert.deepEqual(checkTriads(docOf(W), ctxW), []);
  assert.deepEqual(checkTriads(docOf(F), ctxF), []);
});

test('every claim record has a triad or a stated reason, and the counts are those of G1', () => {
  // Plan 012 G2b (2026-12-03): 28 -> 31 and 21 -> 22, the four statements the owner approved (ST-W-048 to 050, ST-F-032).
  // Plan 012 G13b (2026-12-03): 31 -> 30, ST-W-048 withdrawn by the owner.
  // Plan 012 G5c (2026-12-03): 30 -> 28, ST-W-023 and ST-W-029 retired by the owner (and so out of noTriad).
  // Plan 015 A2c (2026-12-05): flood 22 -> 26, the new mechanisms ST-F-034, 035, 036, 040, each in noTriad (the ruling
  // on TR-F-05 stands: none of the new statements is put on a triad).
  // Plan 015 A2d (2026-12-05): flood 26 -> 25, ST-F-040 held by the owner and taken out (and so out of noTriad).
  // Plan 018 unit 015-F2 (2026-12-05): flood 25 -> 26, ST-F-042 (ST-F-032's reason) in noTriad (the ruling on TR-F-05 stands).
  // Unit G4 (owner, 2026-12-08, P1 (a): ST-F-044 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was flood 26): 26 -> 27, ST-F-044 in noTriad (no triad was approved for it).
  // Unit G4 (owner, 2026-12-08, P2 (a): ST-F-043 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was flood 27): 27 -> 28, ST-F-043 in noTriad.
  // Unit CG2 (plan 020, 2026-12-09, CG1's best guesses CG-01, 02, 04, 11, 12, entered on the owner's standing instruction; docs/completion/020-CG2.md; was flood 28): 28 -> 33, ST-F-012, 013, 016, 017 and 033 in noTriad (CG1 drafted no triad).
  for (const [sim, ctx, n] of [[W, ctxW, 28], [F, ctxF, 33]]) {
    const d = docOf(sim);
    assert.equal(ctx.claims.size, n);
    const served = new Set(d.triads.flatMap((t) => t.serves));
    const none = new Set(d.noTriad.map((x) => x.claim));
    for (const id of ctx.claims.keys()) assert.ok(served.has(id) !== none.has(id), `${id}: served ${served.has(id)}, noTriad ${none.has(id)}`);
  }
  // Unit G4 (owner, 2026-12-08, P1 (a); docs/completion/019-G4.md; was ['ST-F-034', 'ST-F-035', 'ST-F-036', 'ST-F-042']): + ST-F-044.
  // Unit G4 (owner, 2026-12-08, P2 (a): ST-F-043 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was without ST-F-043): + ST-F-043.
  // Unit CG2 (plan 020, 2026-12-09, CG1's best guesses CG-01, 02, 04, 11, 12, entered on the owner's standing instruction; docs/completion/020-CG2.md; was without the five): + ST-F-012, 013, 016, 017 and 033, appended in id order.
  assert.deepEqual(docOf(F).noTriad.map((x) => x.claim), ['ST-F-034', 'ST-F-035', 'ST-F-036', 'ST-F-042', 'ST-F-043', 'ST-F-044', 'ST-F-012', 'ST-F-013', 'ST-F-016', 'ST-F-017', 'ST-F-033']);
  const d = docOf(F);
  for (const t of d.triads) t.serves = t.serves.filter((x) => x !== 'ST-F-021');
  has(checkTriads(d, ctxF), /claim record ST-F-021 has no triad and no stated reason/);
});

test('an unknown or unapproved statement id fails', () => {
  const d = docOf(W);
  // Plan 012 G13b (2026-12-03): TR-W-01's second sign is now a proposal, so the first sign is changed.
  d.triads[0].positions[0].statement = 'ST-W-999';
  has(checkTriads(d, ctxW), /ST-W-999 is not in the approved wildfire table/);
  const d2 = docOf(F);
  d2.triads[0].positions[0].statement = 'ST-W-001';
  has(checkTriads(d2, ctxF), /ST-W-001 is not in the approved flood table/);
});

test('approved wording copied into the file, or a words field on a sign, fails', () => {
  const d = docOf(W);
  d.triads[0].notes.push(ctxW.table.get('ST-W-001').words);
  has(checkTriads(d, ctxW), /wording of ST-W-001 is copied/);
  const d2 = docOf(W);
  d2.triads[0].positions[0].words = 'anything';
  has(checkTriads(d2, ctxW), /holds a "words" or "text" field/);
});

test('the disagree rule: three true or three false fails, and so does a triad with nothing against the target', () => {
  const d = docOf(F);
  const t = find(d, 'TR-F-03'); // ST-F-008 true, ST-F-005 and 006 false
  t.positions[0] = { ...t.positions[1], statement: 'ST-F-009' };
  t.positions[0].stance = 'target';
  has(checkTriads(d, ctxF), /all three statements are false/);
  const d2 = docOf(F);
  const t2 = find(d2, 'TR-F-07'); // 014 true, 015 false, 027 true
  t2.positions[1] = { ...t2.positions[1], statement: 'ST-F-001', truth: true, stance: 'beside', endsAt: 'confirms-target' };
  const errs = checkTriads(d2, ctxF);
  has(errs, /all three statements are true/);
  has(errs, /no position pulls against the target/);
});

test('a truth that differs from G1, or a rival that is true, fails', () => {
  const d = docOf(W);
  find(d, 'TR-W-04').positions[1].truth = 'unknown';
  has(checkTriads(d, ctxW), /ST-W-012 truth "unknown" differs from G1's record \(false\)/);
  const d2 = docOf(W);
  const p = find(d2, 'TR-W-04').positions[1];
  p.statement = 'ST-W-016'; p.truth = true;
  has(checkTriads(d2, ctxW), /a position against the target is true in the model/);
});

test('an untestable sign needs G15, and G15 is not claimed without one', () => {
  const d = docOf(F);
  find(d, 'TR-F-01').needs = [];
  has(checkTriads(d, ctxF), /needs must include "G15"/);
  const d2 = docOf(F);
  find(d2, 'TR-F-03').needs = ['G15'];
  has(checkTriads(d2, ctxF), /needs "G15" but no sign is untestable/);
});

test('a triad without the target on a sign needs a withoutTarget note', () => {
  const d = docOf(F);
  delete find(d, 'TR-F-17').withoutTarget;
  has(checkTriads(d, ctxF), /has 0 target positions, want 1 \(or 0 with a withoutTarget note\)/);
});

test('every fits.pages page exists and is one G3 offers in full', () => {
  const d = docOf(W);
  find(d, 'TR-W-01').fits.pages.push('a9p9');
  has(checkTriads(d, ctxW), /fits.pages names "a9p9", not a wildfire page/);
  const d2 = docOf(F);
  find(d2, 'TR-F-12').fits.pages.push('a1p7');
  has(checkTriads(d2, ctxF), /fits.pages has a1p7, but G3 does not list it as offering all of ST-F-019/);
});

test('proposed wording with a forbidden word fails, and an approval must be recorded and kept out of the tables', () => {
  for (const w of FORBIDDEN) {
    const d = docOf(F);
    d.proposals[0].words = `That would be ${w} to say.`;
    has(checkTriads(d, ctxF), new RegExp(`wording uses ${w}`));
  }
  // Plan 012 G13b (2026-12-03): the owner approved seven proposals as drafted, and on the same day PROP-F-O3 (edited) and
  // PROP-W-C1; the one new sentence, PROP-W-C2 (TR-W-10's rework), was approved by the owner later that day ("1) approve").
  // Nothing in either bank is still proposed.
  const state = (sim) => docOf(sim).proposals.map((p) => `${p.id} ${p.approved}`);
  assert.deepEqual(state(W), ['PROP-W-R1 true', 'PROP-W-O1 true', 'PROP-W-O2 true', 'PROP-W-O3 true', 'PROP-W-C1 true', 'PROP-W-C2 true']);
  assert.deepEqual(state(F), ['PROP-F-R1 true', 'PROP-F-O1 true', 'PROP-F-O2 true', 'PROP-F-O3 true']);
  const o3 = docOf(F).proposals.find((p) => p.id === 'PROP-F-O3');
  assert.match(o3.words, /^It's better to sit through /);
  assert.match(o3.status, /^APPROVED 2026-12-03 as edited by the owner, NOT IN ANY TABLE/);
  assert.doesNotMatch(o3.truthNote, /Flag/);
  assert.match(o3.truthNote, /ruled on 2026-12-03 \(D: keep\) that it stays an opinion/);
  // answer A: PROP-F-R1 is impersonal, the first-person wording kept in previous
  const r1 = docOf(F).proposals.find((p) => p.id === 'PROP-F-R1');
  assert.equal(r1.words, 'Where levees are placed along the river does not matter.');
  assert.equal(r1.previous[0].words, 'Where I put a levee along the river does not matter.');
  assert.equal(r1.previous[0].date, '2026-12-03');
  for (const sim of [W, F]) for (const p of docOf(sim).proposals) assert.equal(p.shownToStudents, false, p.id);
  const d = docOf(W);
  const c2 = d.proposals.find((p) => p.id === 'PROP-W-C2');
  delete c2.approval;
  has(checkTriads(d, ctxW), /PROP-W-C2 is approved, so it needs approval/);
  const d2 = docOf(W);
  d2.proposals[0].status = 'APPROVED 2026-12-03';
  has(checkTriads(d2, ctxW), /PROP-W-R1 is approved: its status must begin APPROVED and say NOT IN ANY TABLE/);
  const d3 = docOf(W);
  d3.proposals[0].shownToStudents = true;
  has(checkTriads(d3, ctxW), /PROP-W-R1 must have shownToStudents: false/);
});

// Plan 012 G13b (2026-12-03): "not \"I\" since the student is refuting the family member but taking on the claim" (the owner).
test('no sign reads in the first person: first-person statements use a proposed sign wording', () => {
  assert.deepEqual(firstPersonIn('Where I put a levee matters.'), ['I']);
  assert.deepEqual(firstPersonIn('My answer has to match the runs we did.'), ['My', 'we']);
  assert.deepEqual(firstPersonIn('If you can\'t be completely sure, wait. Use the bus.'), []);
  // every sign, as rendered, is free of the first person; the card wording is untouched
  for (const [sim, ctx] of [[W, ctxW], [F, ctxF]]) {
    const d = docOf(sim), sws = new Map(d.signWordings.map((w) => [w.id, w])), props = new Map(d.proposals.map((p) => [p.id, p]));
    for (const t of d.triads) for (const p of t.positions) {
      const text = p.signWords.source === 'signWording' ? sws.get(p.signWords.id).words : p.statement ? ctx.table.get(p.statement).words : props.get(p.proposal).words;
      assert.deepEqual(firstPersonIn(text), [], `${t.id} ${p.statement ?? p.proposal}`);
    }
    // the owner approved all twelve sign wordings on 2026-12-03 (SW-F-R1 became PROP-F-R1's own wording); none is in a table
    for (const w of d.signWordings) {
      assert.equal(w.approved, true, w.id);
      assert.equal(w.approval.date, '2026-12-03', w.id);
      // Plan 012 G13d: shown by the sibling poser where a page has the family (wildfire: true); the flood page does not use the poser yet (false)
      assert.equal(w.shownToStudents, sim === W, w.id);
      assert.match(w.status, /^APPROVED 2026-12-03, NOT IN ANY TABLE/, w.id);
      assert.match(w.status, /sign-wordings table/, w.id);
    }
  }
  // Plan 012 G13d: the owner's "3) accept the wordings." added eight (ST-X-001 with wildfire): wildfire 6 + 6, flood 5 + 2.
  assert.equal(docOf(W).signWordings.length, 12);
  assert.equal(docOf(F).signWordings.length, 7);
  assert.deepEqual(docOf(W).signWordings.filter((w) => w.forSiblingPoser).map((w) => w.for), ['ST-W-002', 'ST-W-005', 'ST-X-001', 'ST-W-004', 'ST-W-030', 'ST-W-042']);
  assert.deepEqual(docOf(F).signWordings.filter((w) => w.forSiblingPoser).map((w) => w.for), ['ST-F-018', 'ST-F-025']);
  assert.equal(docOf(W).signWordings.length + docOf(F).signWordings.length, 19);
  assert.equal(docOf(F).signWordings.some((w) => w.id === 'SW-F-R1'), false);
  assert.deepEqual(find(docOf(F), 'TR-F-13').positions[1].signWords, { source: 'proposal' });
  assert.equal(ctxF.table.get('ST-F-021').words, 'Where I put a levee matters, because water can go around the end of it.');
  // a first-person statement put back on its card wording fails
  const d = docOf(F);
  find(d, 'TR-F-13').positions[0].signWords = { source: 'table' };
  const errs = checkTriads(d, ctxF);
  has(errs, /TR-F-13: sign 1: the sign reads in the first person \(I\): ST-F-021 needs a sign wording/);
  has(errs, /ST-F-021 has sign wording SW-F-021, but this sign does not use it/);
  // a sign wording in the first person, or one no sign uses, fails
  const d2 = docOf(W);
  d2.signWordings[0].words = 'Where I put the spark does not matter.';
  has(checkTriads(d2, ctxW), /sign wording SW-W-003: words are in the first person \(I\)/);
  const d3 = docOf(W);
  d3.signWordings.push({ ...d3.signWordings[0], id: 'SW-W-099', for: 'ST-W-002' });
  has(checkTriads(d3, ctxW), /sign wording SW-W-099 is on no sign/);
});

// Plan 012 G13d: an approved sign wording may be on no triad's sign only when it says forSiblingPoser: true.
test('an approved sign wording on no sign needs forSiblingPoser: true; nothing else lets it through', () => {
  for (const [sim, ctx] of [[W, ctxW], [F, ctxF]]) assert.deepEqual(checkTriads(docOf(sim), ctx), [], 'the data as committed is clean');
  // accept: the committed unused wordings carry the field and pass; so does a new approved one
  const d = docOf(W);
  const sw = d.signWordings.find((w) => w.id === 'SW-W-002');
  assert.equal(sw.forSiblingPoser, true);
  assert.deepEqual(checkTriads(d, ctxW), []);
  // reject: the same wording without the field is on no sign
  const d2 = docOf(W);
  delete d2.signWordings.find((w) => w.id === 'SW-W-002').forSiblingPoser;
  has(checkTriads(d2, ctxW), /sign wording SW-W-002 is on no sign/);
  // reject: a bad value of the field
  for (const bad of [false, 'yes', 1, null]) {
    const d3 = docOf(W);
    d3.signWordings.find((w) => w.id === 'SW-W-002').forSiblingPoser = bad;
    has(checkTriads(d3, ctxW), /sign wording SW-W-002: forSiblingPoser must be true when present/);
  }
  // reject: a proposed (not approved) wording on no sign, even with the field
  const d4 = docOf(W);
  const p = d4.signWordings.find((w) => w.id === 'SW-W-002');
  Object.assign(p, { approved: false, shownToStudents: false, status: 'PROPOSED, NOT APPROVED' });
  delete p.approval;
  const e4 = checkTriads(d4, ctxW);
  has(e4, /sign wording SW-W-002: forSiblingPoser is only for an approved sign wording/);
  has(e4, /sign wording SW-W-002 is on no sign/);
  // shownToStudents: a proposed wording must be false; an approved one must be a boolean
  const d5 = docOf(W);
  d5.signWordings.find((w) => w.id === 'SW-W-002').shownToStudents = 'yes';
  has(checkTriads(d5, ctxW), /sign wording SW-W-002: is approved: shownToStudents must be true or false/);
  const d6 = docOf(W);
  Object.assign(d6.signWordings.find((w) => w.id === 'SW-W-002'), { approved: false, status: 'PROPOSED, NOT APPROVED', shownToStudents: true });
  has(checkTriads(d6, ctxW), /sign wording SW-W-002: is not approved, so it must have shownToStudents: false/);
});

// Plan 012 G13b (2026-12-03): the mechanism rule.
test('the mechanism rule: a sign naming a mechanism says how a run settles it', () => {
  const count = (sim, rule) => docOf(sim).triads.flatMap((t) => t.positions).filter((p) => p.mechanism?.rule === rule).length;
  // Plan 012 G13b (2026-12-03, the owner's answer C): TR-W-10 reworked; the awaiting-owner exception is gone.
  assert.deepEqual([count(W, 'refutable'), count(W, 'shown'), count(W, 'awaiting-owner')], [11, 0, 0]);
  assert.deepEqual([count(F, 'refutable'), count(F, 'shown'), count(F, 'awaiting-owner')], [2, 2, 0]);
  const t10 = find(docOf(W), 'TR-W-10');
  assert.equal(t10.target.statement, 'ST-W-021');
  assert.deepEqual(t10.positions.map((p) => p.statement ?? p.proposal), ['PROP-W-C2', 'ST-W-022', 'ST-W-028']);
  assert.ok(t10.withoutTarget);
  assert.equal(ctxW.claims.get('ST-W-021').claimKind, 'mechanism');
  const d7 = docOf(W);
  Object.assign(find(d7, 'TR-W-10').positions[0], { proposal: undefined, statement: 'ST-W-021', proposed: false, signWords: { source: 'table' }, stance: 'target', truth: true, mechanism: { rule: 'awaiting-owner', question: 'x' } });
  delete find(d7, 'TR-W-10').positions[0].proposal;
  find(d7, 'TR-W-10').withoutTarget = '';
  has(checkTriads(d7, ctxW), /ST-W-021 names a mechanism: the sign must say how a run settles it/);
  const d = docOf(W);
  delete find(d, 'TR-W-04').positions[1].mechanism;
  has(checkTriads(d, ctxW), /TR-W-04: sign 2: ST-W-012 names a mechanism: the sign must say how a run settles it/);
  const d2 = docOf(W);
  find(d2, 'TR-W-04').positions[1].mechanism.refutedBy = 'ST-W-001';
  has(checkTriads(d2, ctxW), /mechanism.refutedBy must name the sign's own G3 comparison \(ST-W-011\)/);
  const d3 = docOf(F);
  find(d3, 'TR-F-13').positions[0].mechanism.read = 'water going round';
  has(checkTriads(d3, ctxF), /mechanism.read is not one of ST-F-021's reads in G3/);
  const d4 = docOf(F);
  find(d4, 'TR-F-13').positions[0].mechanism = { rule: 'refutable', refutedBy: 'ST-F-021', run: 'x' };
  has(checkTriads(d4, ctxF), /mechanism rule refutable needs a statement false in the model, not true/);
  const d5 = docOf(W);
  find(d5, 'TR-W-01').positions[0].mechanism = { rule: 'refutable', refutedBy: 'ST-W-001', run: 'x' };
  has(checkTriads(d5, ctxW), /ST-W-001 names no mechanism/);
  // a mechanism unknown in the model is never on a sign: ST-W-038 (unknown) put on a sign. Plan 012 G5c (2026-12-03):
  // ST-W-038 in place of ST-W-023, retired by the owner; ST-W-038 is the one unknown mechanism claim left in wildfire.
  const d6 = docOf(W);
  Object.assign(find(d6, 'TR-W-10').positions[1], { statement: 'ST-W-038', truth: 'unknown', mechanism: { rule: 'refutable', refutedBy: 'ST-W-021', run: 'x' } });
  has(checkTriads(d6, ctxW), /mechanism rule refutable needs a statement false in the model, not "unknown"/);
});

// Plan 012 G13b (2026-12-03): the owner's marks on particular triads.
test('the owner\'s marks: ST-W-048 is on no triad, TR-W-20 targets the effect, TR-W-01 disputes drought', () => {
  for (const t of docOf(W).triads) for (const p of t.positions) assert.notEqual(p.statement, 'ST-W-048', t.id);
  const w = docOf(W);
  assert.equal(find(w, 'TR-W-20').target.statement, 'ST-W-011');
  assert.deepEqual(find(w, 'TR-W-20').positions.map((p) => p.statement), ['ST-W-011', 'ST-W-020', 'ST-W-012']);
  // answer B (2026-12-03): TR-W-19 retired, five stay
  assert.deepEqual(w.triads.filter((t) => t.target.statement === 'ST-W-011' && !t.retired).map((t) => t.id), ['TR-W-04', 'TR-W-05', 'TR-W-06', 'TR-W-07', 'TR-W-20']);
  assert.deepEqual(w.triads.filter((t) => t.retired).map((t) => t.id), ['TR-W-19']);
  assert.equal(find(w, 'TR-W-19').retired.date, '2026-12-03');
  for (const t of w.triads) for (const a of t.alternativeTo || []) assert.notEqual(a.triad, 'TR-W-19', t.id);
  assert.deepEqual(find(w, 'TR-W-01').positions.map((p) => p.statement ?? p.proposal), ['ST-W-001', 'PROP-W-R1', 'PROP-W-C1']);
  assert.deepEqual(find(w, 'TR-W-03').positions[2].signWords, { source: 'signWording', id: 'SW-W-009' });
  assert.match(w.signWordings.find((x) => x.id === 'SW-W-009').words, /, because /);
  const f = docOf(F);
  assert.equal(find(f, 'TR-F-05').positions[0].truth, true);
  assert.equal(ctxF.table.get('ST-F-032').words, 'A flood can keep going after the rain stops.');
});

test('sign fit and responses are the data\'s', () => {
  const d = docOf(F);
  const t = find(d, 'TR-F-11');
  assert.deepEqual(t.responses, { missing: [{ statement: 'ST-F-024', lacks: ['agree'] }], affected: true });
  t.responses = { missing: [], affected: false };
  has(checkTriads(d, ctxF), /responses.missing differs from the table/);
  const d2 = docOf(F);
  find(d2, 'TR-F-03').signFit['ST-F-008'] = 'measured: fits stagger';
  has(checkTriads(d2, ctxF), /signFit .* differs from the sign-length data/);
  // Plan 012 G2b (2026-12-03): ST-W-048, 049 and 050 were approved after the sign-length snapshot was taken, so they are
  // unmeasured; every other wildfire statement on a sign is measured. Plan 012 G13b: ST-W-048 withdrawn, on no sign.
  const NEW = ['ST-W-049', 'ST-W-050'];
  for (const t2 of docOf(W).triads) for (const [k, v] of Object.entries(t2.signFit)) if (k.startsWith('ST-')) assert.equal(v, NEW.includes(k) ? 'unmeasured' : 'measured: fits stagger', `${t2.id} ${k}`);
});

test('a systems entry G1 does not record on the triad\'s statements fails', () => {
  const d = docOf(W);
  find(d, 'TR-W-01').systems.push({ entry: 'S5', why: 'x' });
  has(checkTriads(d, ctxW), /systems entry S5 is not in G1's records/);
});

test('the sheet quotes the table\'s wording at render time and marks proposals', () => {
  const readFile = (f) => {
    const t = readRoot(f);
    return f === SIMS[F].table ? t.replace('"How much rain and how long it rains work together to decide how big the flood is."', '"CHANGED WORDS FOR THE TEST."') : t;
  };
  const ctx = loadContext(F, readFile);
  const sheet = renderSheet(docOf(F), ctx);
  assert.match(sheet, /"CHANGED WORDS FOR THE TEST\."/);
  // Plan 012 G13b (2026-12-03): proposals the owner approved are marked APPROVED, NOT IN ANY TABLE; the rest PROPOSED.
  for (const p of docOf(F).proposals) assert.ok(sheet.includes(`${p.approved ? `APPROVED ${p.approval.date}, NOT IN ANY TABLE` : 'PROPOSED, NOT APPROVED'}: "${p.words}"`), p.id);
  for (const w of docOf(F).signWordings) assert.ok(sheet.includes(`${w.approved ? `APPROVED ${w.approval.date}, NOT IN ANY TABLE` : 'PROPOSED, NOT APPROVED'}: "${w.words}"`), w.id);
  assert.match(sheet, /Owner: keep \| change: \| drop/);
});

test('two renders are identical and the summary counts match the data', () => {
  const a = mkdtempSync(path.join(tmpdir(), 'triads-a-'));
  const b = mkdtempSync(path.join(tmpdir(), 'triads-b-'));
  assert.deepEqual(run({ outDir: a }).errors, []);
  assert.deepEqual(run({ outDir: b }).errors, []);
  for (const f of [...Object.values(SIMS).map((s) => path.basename(s.sheet)), path.basename(MAPPING_SHEET)]) {
    assert.equal(readFileSync(path.join(a, f), 'utf8'), readFileSync(path.join(b, f), 'utf8'));
  }
  const sw = summarize(docOf(W), ctxW), sf = summarize(docOf(F), ctxF);
  assert.equal(sw.allApproved.length + sw.needing.length, sw.triads.length);
  assert.equal(sf.allApproved.length + sf.needing.length, sf.triads.length);
  assert.equal(sf.unmeasured.length, sf.stmts.length);
  // Plan 012 G2b (2026-12-03): 0 -> 3, ST-W-048, 049 and 050 (approved after the sign-length snapshot).
  // Plan 012 G13b (2026-12-03): 3 -> 2, ST-W-048 withdrawn.
  assert.deepEqual(sw.unmeasured, ['ST-W-049', 'ST-W-050']);
});

// Plan 012 G13b (2026-12-03, the owner's answer B): a retired triad stays in the file and is left out of the counts.
test('a retired triad is checked, kept, listed at the end of the sheet, and left out of every count', () => {
  const d = docOf(W), sum = summarize(d, ctxW);
  assert.equal(d.triads.length, 21);
  assert.equal(sum.triads.length, 20);
  assert.deepEqual(sum.retired.map((t) => t.id), ['TR-W-19']);
  assert.ok(!sum.triads.some((t) => t.id === 'TR-W-19'));
  assert.ok(!(sum.per.get('ST-W-011') || []).includes('TR-W-19'));
  assert.deepEqual(sum.byTarget.get('ST-W-011'), ['TR-W-04', 'TR-W-05', 'TR-W-06', 'TR-W-07', 'TR-W-20']);
  const sheet = renderSheet(d, ctxW);
  const tail = sheet.slice(sheet.indexOf('## Retired'));
  assert.match(tail, /\*\*TR-W-19\*\* \(opinion; target ST-W-011/);
  assert.ok(!sheet.slice(0, sheet.indexOf('## Retired')).includes('#### TR-W-19'));
  // the three kinds of wording, mutually exclusive, add up to the active triads
  for (const [dd, ctx] of [[d, ctxW], [docOf(F), ctxF]]) {
    const s2 = summarize(dd, ctx);
    assert.equal(s2.allTable.length + s2.usingApprovedNotInTable.length + s2.usingProposed.length, s2.triads.length);
  }
  assert.deepEqual(sum.usingProposed.map((t) => t.id), []);
  assert.deepEqual(summarize(docOf(F), ctxF).usingProposed, []);
  // a retired triad needs its record, lists no alternatives, and nobody lists it as an alternative
  const d2 = docOf(W);
  delete find(d2, 'TR-W-19').retired.how;
  has(checkTriads(d2, ctxW), /TR-W-19: is retired, so it needs retired/);
  const d3 = docOf(W);
  find(d3, 'TR-W-04').alternativeTo.push({ triad: 'TR-W-19', differs: 'x' });
  has(checkTriads(d3, ctxW), /alternativeTo names TR-W-19, which is retired/);
  // a retired triad serves nothing: a claim only it served has no triad
  const d4 = docOf(W);
  find(d4, 'TR-W-04').serves = find(d4, 'TR-W-04').serves.filter((x) => x !== 'ST-W-013');
  find(d4, 'TR-W-19').serves.push('ST-W-013');
  has(checkTriads(d4, ctxW), /claim record ST-W-013 has no triad/);
});

// Plan 012 G10b (2026-12-03; the owner: "3) Create and I'll review."): the triads' experience names mapped onto G4's
// ids, checked, and rendered for the owner's review. Plan 012 R1: approved by the owner on 2026-12-04, every row with
// the owner's answer; placed-levees changed (ruling 9) to EXP-F-ran-with-levee.
test('the approved experience mapping: every name has an entry, every target is a G4 id, every row carries the owner\'s answer', () => {
  const answers = JSON.parse(readRoot('docs/pedagogy/review/answers-2026-12-04-mapping/responses.json')).answers;
  for (const [sim, ctx] of [[W, ctxW], [F, ctxF]]) {
    const d = docOf(sim);
    assert.equal(d.experienceMapping.status, 'approved');
    assert.equal(d.experienceMapping.approval.date, '2026-12-04');
    for (const x of d.experienceMapping.entries) {
      const a = answers[`${sim === W ? 'w' : 'f'}-${x.name}`];
      assert.deepEqual(x.owner, { answer: a.choice, note: a.note }, x.name);
    }
    assert.deepEqual(d.experienceMapping.entries.map((x) => x.name).sort(), Object.keys(d.experiences).sort());
    for (const x of d.experienceMapping.entries) for (const id of x.targets) assert.ok(ctx.g4.has(id), `${x.name} ${id}`);
  }
  const w = docOf(W);
  assert.deepEqual(w.experienceMapping.entries.find((x) => x.name === 'used-firelines-or-helitack').targets, ['EXP-W-used-fireline', 'EXP-W-used-helitack']);
  assert.deepEqual(docOf(F).experienceMapping.entries.find((x) => x.name === 'compared-two-runs').targets, ['EXP-F-changed-one-setting']);
  // refusals
  const d1 = docOf(W);
  d1.experienceMapping.entries = d1.experienceMapping.entries.filter((x) => x.name !== 'read-the-graph');
  has(checkTriads(d1, ctxW), /experienceMapping: the experience name "read-the-graph" is used in fits but has no entry/);
  const d2 = docOf(F);
  d2.experienceMapping.entries[0].targets = ['EXP-F-no-such'];
  has(checkTriads(d2, ctxF), /experienceMapping: made-prediction-then-ran names EXP-F-no-such, not an experience or skill/);
  const d3 = docOf(W);
  d3.experienceMapping.entries[0].noCounterpart = 'x';
  has(checkTriads(d3, ctxW), /must have exactly one of targets or noCounterpart/);
  const d4 = docOf(W);
  delete d4.experienceMapping.approval;
  has(checkTriads(d4, ctxW), /approved with no approval record/);
  const d4b = docOf(W);
  delete d4b.experienceMapping.entries[0].owner;
  has(checkTriads(d4b, ctxW), /placed-spark-and-ran is in an approved mapping with no owner answer/);
  const d4c = docOf(W);
  d4c.experienceMapping.status = 'proposed';
  has(checkTriads(d4c, ctxW), /proposed but carries an approval record/);
  const d5 = docOf(F);
  delete d5.experienceMapping;
  has(checkTriads(d5, ctxF), /experienceMapping is missing/);
  const d6 = docOf(W);
  d6.experienceMapping.entries.push({ name: 'no-such-name', noCounterpart: 'x', why: 'x' });
  has(checkTriads(d6, ctxW), /no-such-name is not an experience name of this file/);
  // the sheet
  const sheet = readRoot(MAPPING_SHEET);
  assert.equal(sheet, run({ write: false }).mapping);
  assert.doesNotMatch(sheet, /PROPOSED, NOT APPROVED/);
  assert.match(sheet, /\*\*Status\.\*\* APPROVED by the owner on 2026-12-04/);
  assert.equal((sheet.match(/\| approve( \\\| change:)? \|$/gm) || []).length + (sheet.match(/\| (approve|change): "[^|]*" \|$/gm) || []).length, Object.keys(docOf(W).experiences).length + Object.keys(docOf(F).experiences).length);
  assert.equal((sheet.match(/\| approve \\\| change: \|$/gm) || []).length, 0);
  const levees = sheet.split('\n').find((l) => l.startsWith('| `placed-levees` |'));
  assert.match(levees, /`EXP-F-ran-with-levee`/);
  assert.match(levees, /Changed by the owner's ruling of 2026-12-04/);
  assert.match(levees, /\| change: "Does the mapped-to portion need to record that a run was triggered\?" \|$/);
  const other = sheet.split('\n').find((l) => l.startsWith('| `saw-levee-worsen-other-bank` |'));
  assert.match(other, /\*\*Note\.\*\* What detecting it would need/);
  assert.match(other, /\| approve: "Should note what would need to change for us to detect this" \|$/);
});

// Plan 012 R1 (2026-12-04): TR-F-05's ST-F-026 leadsTo is the owner's approved wording, verbatim; a leadsTo with an
// approval record is exempt from the one-or-two-sentence rule, and one without it is not.
test('an owner-approved leadsTo is kept verbatim, whatever its length', () => {
  const p = find(docOf(F), 'TR-F-05').positions.find((x) => x.statement === 'ST-F-026');
  assert.equal(p.leadsTo, 'Bolstering it means heavy against extreme rain, reading how long the flood lasts (G3). G1 quotes "flooding for more than 11 days" in the extreme case. A Very Long storm is 4 days (measured, plan 011 F6), and the rain stops at hour 24 + 24 x the storm\'s days (measured, plan 012 G7b). In every measured run that flooded, the flooding continued after the rain stopped (46 to 265 hours of it). Extreme rain was not among the measured runs, so the result of this comparison is still not established.');
  assert.equal(p.leadsToApproval.date, '2026-12-04');
  assert.deepEqual(checkTriads(docOf(F), ctxF), []);
  const d = docOf(F);
  delete find(d, 'TR-F-05').positions.find((x) => x.statement === 'ST-F-026').leadsToApproval;
  has(checkTriads(d, ctxF), /TR-F-05: sign 3: leadsTo has 5 sentences, want one or two/);
  const d2 = docOf(F);
  find(d2, 'TR-F-05').positions.find((x) => x.statement === 'ST-F-026').leadsToApproval = { date: '2026-12-04' };
  has(checkTriads(d2, ctxF), /leadsToApproval has no date, by or how/);
});

// ---- Plan 023, unit EC6: Evolution Readiness's triads and sign wordings (triads-evo.json) ------------------------------
// The ST-F- and ST-[WX]- cases above, for ST-E-: the same checkTriads through the curriculum's own context, and the
// rules only Evolution Readiness has (checkEvoTriads).
// Plan 028, unit AP (named edit; was 44 claim records and 49 statements): + ST-E-051 (PROP-E-R1 entered), served by
// TR-E-07, whose rival sign it is.
test('evo: the repository file passes; 26 triads serve all 45 claim records; SIMS is still wildfire and flood', async () => {
  const { EVO_TRIADS, loadEvoContext, checkEvoTriads } = await import('./pedagogy-triads.mjs');
  assert.deepEqual(Object.keys(SIMS), [W, F]);
  const ctx = loadEvoContext();
  const doc = JSON.parse(readRoot(EVO_TRIADS.triads));
  assert.deepEqual(checkEvoTriads(doc, ctx), []);
  assert.equal(ctx.claims.size, 45);
  assert.equal(ctx.table.size, 50);
  assert.equal(ctx.pages.length, 21);
  assert.equal(ctx.settings.length, 12);
  assert.equal(doc.triads.length, 26);
  assert.deepEqual(doc.noTriad, []);
  assert.deepEqual([...new Set(doc.triads.flatMap((t) => t.serves))].sort(), [...ctx.claims.keys()].sort());
  assert.equal(doc.status, 'PROPOSED');
  // Plan 028, unit AP (was: every triad approved false): every triad approved by the owner, with the mark.
  const { evoOwnerMarked } = await import('./pedagogy-scaffold-wording.mjs');
  assert.ok(doc.triads.every((t) => t.approved === true && evoOwnerMarked(t)));
  for (const t of doc.triads) {
    const st = t.positions.map((p) => p.stance);
    assert.equal(st.filter((x) => x === 'target').length, 1, t.id);
    assert.ok(st.includes('against'), t.id);
    assert.ok(st.every((x) => ['target', 'against', 'beside', 'untestable'].includes(x)), t.id);
  }
  // Plan 028, unit AP2 (named edit; was the five with SW-E-036): the owner rejected SW-E-036 in round 2; it is withdrawn.
  assert.deepEqual(doc.signWordings.map((w) => [w.id, w.for]), [['SW-E-030', 'ST-E-030'], ['SW-E-035', 'ST-E-035'], ['SW-E-039', 'ST-E-039'], ['SW-E-043', 'ST-E-043']]);
  assert.deepEqual(doc.withdrawnSignWordings.map((w) => w.id), ['SW-E-036']);
  for (const w of [...doc.signWordings, ...doc.proposals]) assert.deepEqual(firstPersonIn(w.words), [], w.id);
});

test('evo: the check catches an unserved claim, a copied wording, a wrong truth, all-true signs, the first person and a mechanism with no record', async () => {
  const { EVO_TRIADS, loadEvoContext, checkEvoTriads } = await import('./pedagogy-triads.mjs');
  const ctx = loadEvoContext();
  const fresh = () => JSON.parse(readRoot(EVO_TRIADS.triads));
  const tr = (d, id) => d.triads.find((t) => t.id === id);
  const sign = (d, id, st) => tr(d, id).positions.find((p) => p.statement === st);

  let d = fresh();
  for (const t of d.triads) t.serves = t.serves.filter((x) => x !== 'ST-E-040');
  has(checkEvoTriads(d, ctx), /G13 evo: claim record ST-E-040 has no triad and no stated reason/);

  d = fresh();
  tr(d, 'TR-E-01').notes.push(ctx.table.get('ST-E-001').words);
  has(checkEvoTriads(d, ctx), /the wording of ST-E-001 is copied into the file; refer to it by id/);

  d = fresh();
  sign(d, 'TR-E-01', 'ST-E-004').truth = true;
  has(checkEvoTriads(d, ctx), /TR-E-01: sign 2: ST-E-004 truth true differs from G1's record \(false\)/);

  d = fresh(); // ST-E-001, 002 and 005 are all true in the model
  tr(d, 'TR-E-01').positions[1] = { ...sign(d, 'TR-E-01', 'ST-E-002'), statement: 'ST-E-005', reveal: 'ST-E-005' };
  has(checkEvoTriads(d, ctx), /TR-E-01: all three statements are true in the model/);

  d = fresh();
  d.signWordings[0].words = 'When my rabbit eats grass, that grass is gone.';
  has(checkEvoTriads(d, ctx), /sign wording SW-E-030: words are in the first person \(my\)/);

  d = fresh(); // ST-E-032 names a mechanism and is false in the model
  delete sign(d, 'TR-E-20', 'ST-E-032').mechanism;
  has(checkEvoTriads(d, ctx), /TR-E-20: sign 2: ST-E-032 names a mechanism: the sign must say how a run settles it/);

  d = fresh();
  tr(d, 'TR-E-19').fits.pages.push('a6p4'); // ST-E-028's reveal entry is offered on a6p2 only
  has(checkEvoTriads(d, ctx), /TR-E-19: fits.pages has a6p4, but G3 does not list it as offering all of ST-E-028/);

  d = fresh();
  tr(d, 'TR-E-19').fits.pages = ['a2p9'];
  has(checkEvoTriads(d, ctx), /fits.pages names "a2p9", not a evo page/);
});

test('evo: the rules of plan 023 D3 and D9: nothing approved without the owner\'s mark, a target a rival and a companion, the reading bar, no "evolve" or "adapt"', async () => {
  const { EVO_TRIADS, EVO_SIGN_BAR, loadEvoContext, checkEvoTriads } = await import('./pedagogy-triads.mjs');
  assert.deepEqual(EVO_SIGN_BAR, { maxWords: 25, maxChars: 118 });
  const ctx = loadEvoContext();
  const fresh = () => JSON.parse(readRoot(EVO_TRIADS.triads));

  // Plan 028, unit AP (was: approved true refused): approved without the owner's mark is refused.
  let d = fresh();
  delete d.triads[0].approvedBy;
  has(checkEvoTriads(d, ctx), /TR-E-01: "approved" must be false, or true with the owner's mark/);
  d = fresh();
  delete d.triads[3].approved;
  has(checkEvoTriads(d, ctx), /TR-E-04: "approved" must be false/);
  d = fresh();
  d.status = 'APPROVED';
  has(checkEvoTriads(d, ctx), /status is "APPROVED", not PROPOSED/);
  d = fresh();
  d.reviewed_by_owner = true;
  has(checkEvoTriads(d, ctx), /reviewed_by_owner must be false/);

  d = fresh(); // the rival made a second companion: ST-E-002 is true, so it may stand beside
  const t = d.triads.find((x) => x.id === 'TR-E-26');
  Object.assign(t.positions[1], { statement: 'ST-E-030', stance: 'beside', truth: true, endsAt: 'confirms-target', reveal: 'ST-E-030', signWords: { source: 'signWording', id: 'SW-E-030' } });
  has(checkEvoTriads(d, ctx), /TR-E-26: wants a rival \(a sign with stance against\)/);

  // Plan 028, unit AP (was: SW-E-030 set approved; it now is, with the mark): SW-E-036 (still proposed) set approved.
  // Plan 028, unit AP2 (named edit; was SW-E-036, withdrawn in round 2): an approved sign wording without its mark.
  d = fresh();
  delete d.signWordings.find((w) => w.id === 'SW-E-039').approvedBy;
  has(checkEvoTriads(d, ctx), /SW-E-039: "approved" must be false/);
  d = fresh();
  d.signWordings[0].words = Array.from({ length: 26 }, () => 'grass').join(' ') + '.';
  has(checkEvoTriads(d, ctx), /SW-E-030: 26 words, more than 25/);
  d = fresh();
  d.signWordings[0].words = `${'a'.repeat(119)}.`;
  has(checkEvoTriads(d, ctx), /SW-E-030: 120 characters, more than 118/);
  d = fresh();
  d.signWordings[0].words = 'A rabbit adapts when the grass is gone.';
  has(checkEvoTriads(d, ctx), /SW-E-030: the words say "adapts"/);
  d = fresh();
  // Plan 028, unit AP (was: proposals[0], PROP-E-R1, now entered as ST-E-051; no proposal is left): a proposal added
  // with the barred word.
  d.proposals.push({ id: 'PROP-E-R9', kind: 'claim', words: 'The plants evolve to live through the winter.', status: 'PROPOSED, NOT APPROVED: a test', approved: false, shownToStudents: false, namesMechanism: false, truth: false });
  has(checkEvoTriads(d, ctx), /PROP-E-R9: the words say "evolve"/);
  d = fresh();
  d.signWordings[0].id = 'SW-E-031';
  for (const x of d.triads) for (const p of x.positions) if (p.signWords.id === 'SW-E-030') p.signWords.id = 'SW-E-031';
  has(checkEvoTriads(d, ctx), /SW-E-031: the sign wording of ST-E-030 is named SW-E-030/);
});

test('evo: the sheet is written twice to identical bytes, equals the committed sheet, and says PROPOSED; the other sheets keep their bytes', async () => {
  const { EVO_TRIADS } = await import('./pedagogy-triads.mjs');
  const a = mkdtempSync(path.join(tmpdir(), 'triads-evo-a-')), b = mkdtempSync(path.join(tmpdir(), 'triads-evo-b-'));
  assert.deepEqual(run({ outDir: a }).errors, []);
  assert.deepEqual(run({ outDir: b }).errors, []);
  const name = path.basename(EVO_TRIADS.sheet);
  const sheet = readFileSync(path.join(a, name), 'utf8');
  assert.equal(sheet, readFileSync(path.join(b, name), 'utf8'));
  assert.equal(sheet, readRoot(EVO_TRIADS.sheet));
  assert.match(sheet, /^# Family dispute triads: Evolution Readiness \(plan 023, unit EC6\)\n/);
  assert.match(sheet, /Everything here is PROPOSED, NOT APPROVED \(plan 023 D3\)/);
  assert.match(sheet, /Not reviewed by the owner\./);
  assert.equal((sheet.match(/^Owner: keep \| change: \| drop$/gm) || []).length, 26);
  assert.ok(!/^Owner: (keep|drop)$/m.test(sheet));
  for (const s of Object.values(SIMS)) assert.equal(readFileSync(path.join(a, path.basename(s.sheet)), 'utf8'), readRoot(s.sheet));
  assert.equal(readFileSync(path.join(a, path.basename(MAPPING_SHEET)), 'utf8'), readRoot(MAPPING_SHEET));
});
