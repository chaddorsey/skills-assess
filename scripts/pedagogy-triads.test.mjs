import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { SIMS, checkTriads, loadContext, renderSheet, run, summarize, FORBIDDEN } from './pedagogy-triads.mjs';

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
  for (const [sim, ctx, n] of [[W, ctxW, 31], [F, ctxF, 22]]) {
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
  d.triads[0].positions[1].statement = 'ST-W-999';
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

test('proposed wording with a forbidden word fails, and proposals stay unapproved', () => {
  for (const w of FORBIDDEN) {
    const d = docOf(F);
    d.proposals[0].words = `That would be ${w} to say.`;
    has(checkTriads(d, ctxF), new RegExp(`wording uses ${w}`));
  }
  const d = docOf(W);
  d.proposals[0].approved = true;
  has(checkTriads(d, ctxW), /must have approved: false/);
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
  // unmeasured; every other wildfire statement on a sign is measured.
  const NEW = ['ST-W-048', 'ST-W-049', 'ST-W-050'];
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
  for (const p of docOf(F).proposals) assert.ok(sheet.includes(`PROPOSED, NOT APPROVED: "${p.words}"`), p.id);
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
  assert.deepEqual(sw.unmeasured, ['ST-W-048', 'ST-W-049', 'ST-W-050']);
});
