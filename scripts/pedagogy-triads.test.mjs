import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { SIMS, checkTriads, loadContext, renderSheet, run, summarize, FORBIDDEN, firstPersonIn } from './pedagogy-triads.mjs';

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
  for (const [sim, ctx, n] of [[W, ctxW, 30], [F, ctxF, 22]]) {
    const d = docOf(sim);
    assert.equal(ctx.claims.size, n);
    const served = new Set(d.triads.flatMap((t) => t.serves));
    const none = new Set(d.noTriad.map((x) => x.claim));
    for (const id of ctx.claims.keys()) assert.ok(served.has(id) !== none.has(id), `${id}: served ${served.has(id)}, noTriad ${none.has(id)}`);
  }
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
  // Plan 012 G13b (2026-12-03): the owner approved seven proposals as drafted; PROP-F-O3 was edited and is proposed again.
  const state = (sim) => docOf(sim).proposals.map((p) => `${p.id} ${p.approved}`);
  assert.deepEqual(state(W), ['PROP-W-R1 true', 'PROP-W-O1 true', 'PROP-W-O2 true', 'PROP-W-O3 true', 'PROP-W-C1 false']);
  assert.deepEqual(state(F), ['PROP-F-R1 true', 'PROP-F-O1 true', 'PROP-F-O2 true', 'PROP-F-O3 false']);
  const o3 = docOf(F).proposals.find((p) => p.id === 'PROP-F-O3');
  assert.match(o3.words, /^It's better to sit through /);
  assert.match(o3.status, /edited by the owner, completion by the orchestrating session, to be confirmed/);
  for (const sim of [W, F]) for (const p of docOf(sim).proposals) assert.equal(p.shownToStudents, false, p.id);
  const d = docOf(W);
  const c1 = d.proposals.find((p) => p.id === 'PROP-W-C1');
  c1.approved = true;
  has(checkTriads(d, ctxW), /PROP-W-C1 is approved, so it needs approval/);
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
    for (const w of d.signWordings) assert.equal(w.approved, false, w.id);
  }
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

// Plan 012 G13b (2026-12-03): the mechanism rule.
test('the mechanism rule: a sign naming a mechanism says how a run settles it', () => {
  const count = (sim, rule) => docOf(sim).triads.flatMap((t) => t.positions).filter((p) => p.mechanism?.rule === rule).length;
  assert.deepEqual([count(W, 'refutable'), count(W, 'shown'), count(W, 'awaiting-owner')], [11, 0, 1]);
  assert.deepEqual([count(F, 'refutable'), count(F, 'shown'), count(F, 'awaiting-owner')], [2, 2, 0]);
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
  // a mechanism unknown in the model is never on a sign: ST-W-023 (unknown) put on a sign
  const d6 = docOf(W);
  Object.assign(find(d6, 'TR-W-10').positions[1], { statement: 'ST-W-023', truth: 'unknown', mechanism: { rule: 'awaiting-owner', question: 'x' } });
  has(checkTriads(d6, ctxW), /only a mechanism true in the model may await the owner/);
});

// Plan 012 G13b (2026-12-03): the owner's marks on particular triads.
test('the owner\'s marks: ST-W-048 is on no triad, TR-W-20 targets the effect, TR-W-01 disputes drought', () => {
  for (const t of docOf(W).triads) for (const p of t.positions) assert.notEqual(p.statement, 'ST-W-048', t.id);
  const w = docOf(W);
  assert.equal(find(w, 'TR-W-20').target.statement, 'ST-W-011');
  assert.deepEqual(find(w, 'TR-W-20').positions.map((p) => p.statement), ['ST-W-011', 'ST-W-020', 'ST-W-012']);
  assert.deepEqual(w.triads.filter((t) => t.target.statement === 'ST-W-011').map((t) => t.id), ['TR-W-04', 'TR-W-05', 'TR-W-06', 'TR-W-07', 'TR-W-19', 'TR-W-20']);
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
  for (const w of docOf(F).signWordings) assert.ok(sheet.includes(`PROPOSED, NOT APPROVED: "${w.words}"`), w.id);
  assert.match(sheet, /Owner: keep \| change: \| drop/);
});

test('two renders are identical and the summary counts match the data', () => {
  const a = mkdtempSync(path.join(tmpdir(), 'triads-a-'));
  const b = mkdtempSync(path.join(tmpdir(), 'triads-b-'));
  assert.deepEqual(run({ outDir: a }).errors, []);
  assert.deepEqual(run({ outDir: b }).errors, []);
  for (const s of Object.values(SIMS)) {
    const f = path.basename(s.sheet);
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
