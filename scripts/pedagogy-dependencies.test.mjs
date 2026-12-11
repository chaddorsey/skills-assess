import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import {
  DEP_SIMS, OWNER_CHOICES, checkDependencies, loadContext, deriveDisplayEdges, findCycle, reviewList, renderSheet, run, shape, codeNames,
} from './pedagogy-dependencies.mjs';

const W = 'wildfire-model', F = 'flooding-model';
const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const docOf = (sim) => JSON.parse(readRoot(DEP_SIMS[sim].deps));
const ctxW = loadContext(W), ctxF = loadContext(F);
const ctxOf = (sim) => (sim === W ? ctxW : ctxF);
const has = (errs, re) => assert.ok(errs.some((e) => re.test(e)), errs.join('\n') || '(no errors)');
const edge = (doc, id) => doc.edges.find((x) => x.id === id);
const noSheet = (ctx) => ({ ...ctx, sheetText: null });

test('the repository dependency files pass the check', () => {
  assert.deepEqual(checkDependencies(docOf(W), ctxW), []);
  assert.deepEqual(checkDependencies(docOf(F), ctxF), []);
});

test('fact names are read from the contracts source; every "today" experience names one that exists there', () => {
  // An independent reading of packages/contracts/src/engine.ts and evidence.ts.
  const engine = readRoot('packages/contracts/src/engine.ts');
  const block = /export const PROCESS_FACTS = \{([\s\S]*?)\} as const/.exec(engine)[1];
  const processFacts = [...block.matchAll(/"([a-z-]+)"/g)].map((m) => m[1]);
  assert.ok(processFacts.includes('ran') && processFacts.includes('fair-test') && processFacts.length >= 10);
  assert.deepEqual(codeNames(W)['process-fact'], processFacts);
  const kindsBlock = /export const EVIDENCE_KINDS = \[([\s\S]*?)\] as const/.exec(readRoot('packages/contracts/src/evidence.ts'))[1];
  const entryKinds = [...kindsBlock.replace(/\/\/[^\n]*/g, '').matchAll(/"([a-z-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(codeNames(W).entry, entryKinds);
  for (const sim of [W, F]) {
    for (const x of [...docOf(sim).experiences, ...docOf(sim).skills].filter((y) => y.detectable === 'today')) {
      assert.ok(x.shownBy.length > 0, x.id);
      for (const s of x.shownBy) {
        if (s.kind === 'process-fact') assert.ok(processFacts.includes(s.name), `${x.id}: ${s.name}`);
        else if (s.kind === 'entry') assert.ok(entryKinds.includes(s.name), `${x.id}: ${s.name}`);
        else assert.ok(codeNames(sim)[s.kind].includes(s.name), `${x.id}: ${s.kind} ${s.name}`);
      }
    }
  }
  // flood may not name wildfire's facts as its own
  const f = docOf(F);
  f.experiences[0].shownBy = [{ kind: 'process-fact', name: 'ran' }];
  has(checkDependencies(f, ctxF), /EXP-F-ran: shownBy process-fact "ran" is not in the code/);
  const w = docOf(W);
  w.experiences[0].shownBy = [{ kind: 'process-fact', name: 'ran-twice' }];
  w.experiences[1].detectable = 'after';
  w.experiences[1].after = { plan: '099', unit: 'Z9', what: 'x' };
  w.experiences[2].detectable = 'never';
  has(checkDependencies(w, ctxW), /EXP-W-ran: shownBy process-fact "ran-twice" is not in the code/);
  has(checkDependencies(w, ctxW), /EXP-W-predicted-before-run: detectable after names no known plan and unit/);
  has(checkDependencies(w, ctxW), /EXP-W-compared-zones: detectable never with no reason/);
});

test('every edge\'s two ends exist', () => {
  const d = docOf(W);
  edge(d, 'DE-W-06').to = 'ST-W-999';
  edge(d, 'DE-W-07').from = 'ST-W-998';
  edge(d, 'DE-W-08').to = 'EXP-W-flew-a-plane';
  edge(d, 'DE-W-14').to = 'smoke-plume';
  d.edges.push({ id: 'PE-W-09', from: 'GAP-W-11', to: 'ST-W-001', kind: 'conceptual', basis: 'inferred', strength: 'requires', provisional: true, reasoning: 'x' });
  d.edges.push({ id: 'DE-W-99', from: 'ST-W-001', to: 'ST-W-006', kind: 'conceptual', basis: 'inferred', strength: 'requires', reasoning: 'x', provisional: true });
  const errs = checkDependencies(d, noSheet(ctxW));
  has(errs, /DE-W-06: to "ST-W-999" is not a claim record/);
  has(errs, /DE-W-07: from "ST-W-998" is not a claim record/);
  has(errs, /DE-W-08: to "EXP-W-flew-a-plane" is not an experience/);
  has(errs, /DE-W-14: to "smoke-plume" is neither a skill nor a display/);
  has(errs, /PE-W-09: GAP-W-11 is not a gap the owner marked to author/);
  has(errs, /DE-W-99: provisional must be true exactly when an end is a proposed gap statement/);
});

test('a cycle among requires edges is reported, not broken', () => {
  for (const sim of [W, F]) {
    const ctx = ctxOf(sim);
    assert.equal(findCycle(docOf(sim).edges, (id) => ctx.records.has(id) || /^GAP-/.test(id)), null, sim);
  }
  const d = docOf(F);
  d.edges.push({ id: 'DE-F-99', from: 'ST-F-019', to: 'ST-F-023', kind: 'conceptual', basis: 'inferred', strength: 'requires', reasoning: 'a test' });
  has(checkDependencies(d, noSheet(ctxF)), /a cycle among requires edges: ST-F-019 -> ST-F-023 -> ST-F-019/);
  // an order-only edge the other way is not a cycle
  const d2 = docOf(F);
  d2.edges.push({ id: 'DE-F-98', from: 'ST-F-019', to: 'ST-F-023', kind: 'conceptual', basis: 'inferred', strength: 'order-only', reasoning: 'a test' });
  assert.ok(!checkDependencies(d2, noSheet(ctxF)).some((e) => /cycle/.test(e)));
});

test('every stated edge\'s quote is in its source, at the line its locator names', () => {
  const d = docOf(F);
  edge(d, 'DE-F-01').source.quote = 'students will first explore nothing at all';
  edge(d, 'DE-F-06').source.locator = 'line 40, te:F:17848';
  edge(d, 'DE-F-18').source.file = 'docs/pedagogy/flooding-model/NO-SUCH-FILE.md';
  const errs = checkDependencies(d, noSheet(ctxF));
  has(errs, /DE-F-01: quote not in docs\/pedagogy\/flooding-model\/TEACHER-EDITION.md/);
  has(errs, /DE-F-06: quote is not at docs\/pedagogy\/flooding-model\/TEACHER-EDITION.md line 40/);
  has(errs, /DE-F-18: docs\/pedagogy\/flooding-model\/NO-SUCH-FILE.md does not exist/);
  const w = docOf(W);
  delete edge(w, 'DE-W-12').source;
  edge(w, 'DE-W-06').reasoning = '';
  const errsW = checkDependencies(w, noSheet(ctxW));
  has(errsW, /DE-W-12: stated with no source/);
  has(errsW, /DE-W-06: inferred with no reasoning/);
});

test('every requires edge that is not stated is in the review list, and the printed sheet lists it with the owner\'s choices', () => {
  for (const sim of [W, F]) {
    const d = docOf(sim);
    const rl = reviewList(d);
    for (const x of d.edges) if (x.strength === 'requires' && x.basis !== 'stated') assert.ok(rl.includes(x.id), x.id);
    for (const x of d.edges) if (x.pushedDown && x.strength === 'requires') assert.ok(rl.includes(x.id), x.id);
    const sheet = renderSheet(d, ctxOf(sim));
    const sec = sheet.split('\n## ').find((s) => s.startsWith('For the owner'));
    for (const id of rl) assert.match(sec, new RegExp(`\\*\\*${id}\\*\\*[^\\n]*\\n  - ${OWNER_CHOICES.replace(/[|]/g, '\\|')}`), id);
  }
  // a stale sheet is caught
  const stale = { ...ctxW, sheetText: '# old\n\n## For the owner\n\n- **DE-W-01**\n  - ' + OWNER_CHOICES + '\n' };
  has(checkDependencies(docOf(W), stale), /does not list DE-W-06 for review/);
  // an order-only edge never needs review, and implied-by-order may not be requires
  const d = docOf(W);
  edge(d, 'DE-W-19').strength = 'requires';
  edge(d, 'DE-W-20').kind = 'conceptual';
  edge(d, 'DE-W-20').strength = 'requires';
  const errs = checkDependencies(d, noSheet(ctxW));
  has(errs, /DE-W-19: a curricular-order edge is order-only/);
  has(errs, /DE-W-20: an edge only page order implies may not be requires/);
});

test('each anyOf group has at least two routes, each route an edge, all from the group\'s claim', () => {
  const g = docOf(F).anyOf.find((x) => x.id === 'ANY-F-028-routes');
  assert.deepEqual(g.routes.map((r) => r.id), ['each-factor-first', 'connections-first']);
  assert.deepEqual(docOf(F).edges.filter((x) => x.route?.route === 'connections-first').map((x) => x.to), ['EXP-F-met-flood-diamond']);
  const d = docOf(F);
  d.anyOf[0].routes.push({ id: 'third-way', plain: 'a test' });
  edge(d, 'DE-F-07').route = { group: 'ANY-F-028-routes', route: 'each-factor-first' };
  has(checkDependencies(d, noSheet(ctxF)), /anyOf ANY-F-028-routes route third-way has no edge/);
  has(checkDependencies(d, noSheet(ctxF)), /DE-F-07: in group ANY-F-028-routes, whose claim is ST-F-028, but runs from ST-F-004/);
  const d2 = docOf(W);
  d2.anyOf[0].routes = [d2.anyOf[0].routes[0]];
  has(checkDependencies(d2, noSheet(ctxW)), /anyOf ANY-W-044-tools has fewer than two routes/);
});

test('curricular-order edges run from a later page to an earlier one', () => {
  const d = docOf(W);
  edge(d, 'DE-W-16').from = 'ST-W-001';
  edge(d, 'DE-W-16').to = 'ST-W-006';
  has(checkDependencies(d, noSheet(ctxW)), /DE-W-16: ST-W-001's first page does not come after ST-W-006's/);
});

test('every learning-point edge of the store is disposed of exactly once', () => {
  assert.equal(ctxW.lpEdges.length, 20);
  assert.equal(ctxF.lpEdges.length, 25);
  const d = docOf(W);
  const gone = d.learningPointEdges.pop();
  has(checkDependencies(d, noSheet(ctxW)), new RegExp(`learning-point edge "${gone.edge}" of knowledge.json is not disposed of`));
  const d2 = docOf(F);
  d2.learningPointEdges.push({ ...d2.learningPointEdges[0] });
  d2.learningPointEdges[3] = { edge: 'K-LP-F-C5 requires K-LP-F-C4', disposition: 'pushed-down', edges: ['DE-F-77'] };
  const errs = checkDependencies(d2, noSheet(ctxF));
  has(errs, /is disposed of twice/);
  has(errs, /names edge DE-F-77, which does not exist/);
});

test('display and tool needs are derived from G3, never gate, and each is the affordance of an experience', () => {
  const dw = deriveDisplayEdges(ctxW.reveal);
  assert.deepEqual(dw.filter((x) => x.from === 'ST-W-036').map((x) => x.to), ['graph', 'fireline-button', 'helitack-button']);
  assert.deepEqual(dw.filter((x) => x.from === 'ST-W-024').map((x) => x.to), ['burn-index']);
  assert.ok(!dw.some((x) => x.to === 'map'));
  assert.ok(!dw.some((x) => x.from === 'ST-W-012'), 'a claim pointing at its counterpart has no needs of its own');
  const df = deriveDisplayEdges(ctxF.reveal);
  assert.deepEqual(df.filter((x) => x.from === 'ST-F-009').map((x) => x.to), ['graph', 'time-slider']);
  assert.deepEqual(df.filter((x) => x.from === 'ST-F-019').map((x) => x.to), ['levees']);
  for (const x of [...dw, ...df]) assert.equal(x.strength, 'order-only');
  const d = docOf(W);
  d.experiences = d.experiences.filter((x) => x.id !== 'EXP-W-saw-burn-index');
  has(checkDependencies(d, noSheet(ctxW)), /"burn-index" is needed by a reveal condition but no experience names it as an affordance/);
});

test('entry and top claims, and the systems edges', () => {
  const sw = shape(docOf(W), ctxW), sf = shape(docOf(F), ctxF);
  for (const id of ['ST-W-001', 'ST-W-006', 'ST-W-016']) assert.ok(sw.entry.includes(id), id);
  for (const id of ['ST-W-024', 'ST-W-027', 'ST-W-028', 'ST-W-044', 'ST-W-010']) assert.ok(sw.top.includes(id), id);
  assert.ok(!sw.entry.includes('ST-W-024') && !sw.top.includes('ST-W-001'));
  for (const id of ['ST-F-001', 'ST-F-008', 'ST-F-014', 'ST-F-019', 'ST-F-026']) assert.ok(sf.entry.includes(id), id);
  for (const id of ['ST-F-028', 'ST-F-031', 'ST-F-023', 'ST-F-030']) assert.ok(sf.top.includes(id), id);
  // Plan 018 unit P1 (the owner's answer c8, 2026-12-05): 2 -> 1. ST-F-028 requires ST-F-011 (DE-F-03), which no longer requires ST-F-008 (DE-F-08 order-only).
  assert.equal(sf.depth.get('ST-F-028'), 1);
  const d = docOf(W);
  d.systems.against = [];
  has(checkDependencies(d, noSheet(ctxW)), /systems must record evidence for and against/);
});

test('no forbidden word', () => {
  const d = docOf(F);
  d.experiences[0].plain = 'ran the model properly';
  has(checkDependencies(d, noSheet(ctxF)), /forbidden word "properly"/);
});

test('the sheets are deterministic and match the committed files', () => {
  const a = mkdtempSync(path.join(tmpdir(), 'deps-a-')), b = mkdtempSync(path.join(tmpdir(), 'deps-b-'));
  assert.deepEqual(run({ outDir: a }).errs, []);
  assert.deepEqual(run({ outDir: b }).errs, []);
  for (const s of Object.values(DEP_SIMS)) {
    const name = path.basename(s.sheet);
    const x = readFileSync(path.join(a, name), 'utf8');
    assert.equal(x, readFileSync(path.join(b, name), 'utf8'));
    assert.equal(x, readRoot(s.sheet), `${s.sheet} is stale: run node scripts/pedagogy-dependencies.mjs`);
  }
});

// ---- Plan 023, unit EC5: Evolution Readiness's dependencies (checkEvoDependencies) ----------------------------------
test('evo: the edges are the learning-point edges carried to claims, all order-only; EXP-E-ran has a reader; the check catches a gating edge', async () => {
  const { EVO_DEPS, checkEvoDependencies, loadEvoContext, deriveEvoEdges } = await import('./pedagogy-dependencies.mjs');
  const ctx = loadEvoContext();
  const d = JSON.parse(readRoot(EVO_DEPS.deps));
  assert.deepEqual(checkEvoDependencies(d, ctx), []);
  // Plan 028, unit AP2 (named edit; was `d.edges.length + d.notPushedDown.length` and `deriveEvoEdges(ctx.kEdges,
  // ctx.claims)`): the edge the owner dropped in round 2 (DE-E-15, row AP-DE-E-15) is in `ownerDropped`, keeps its id's
  // place (DE-E-16 stays DE-E-16), and the check refuses it back among the edges or with no answer row named.
  const bad0 = (f) => { const x = JSON.parse(readRoot(EVO_DEPS.deps)); f(x); return checkEvoDependencies(x, ctx).join('\n'); };
  assert.equal(d.edges.length + d.notPushedDown.length + d.ownerDropped.length, ctx.kEdges.length);
  assert.equal(deriveEvoEdges(ctx.kEdges, ctx.claims, d.ownerDropped).edges.length, d.edges.length);
  assert.deepEqual(d.ownerDropped.map((x) => [x.id, x.lpEdge]), [['DE-E-15', 'K-LP-E-C15 requires K-LP-E-C11']]);
  assert.equal(d.edges.some((e) => e.id === 'DE-E-15'), false);
  assert.ok(d.edges.some((e) => e.id === 'DE-E-16'));
  assert.match(bad0((x) => { x.ownerDropped = []; }), /deriveEvoEdges|ownerDropped/);
  assert.match(bad0((x) => { x.ownerDropped[0].why = 'gone'; }), /does not name the owner's answer row/);
  assert.ok(d.edges.every((e) => e.strength === 'order-only'));
  const bad = (f) => { const x = JSON.parse(readRoot(EVO_DEPS.deps)); f(x); return checkEvoDependencies(x, ctx).join('\n'); };
  assert.match(bad((x) => { x.edges[0].strength = 'requires'; }), /every Evolution Readiness edge is order-only/);
  assert.match(bad((x) => { x.experiences[0].shownBy[0].name = 'RunEnded'; }), /not in ER_EVENTS/);
  assert.match(bad((x) => { x.edges.pop(); }), /deriveEvoEdges/);
});

test('evo: the sheet is deterministic and matches the committed file', async () => {
  const { EVO_DEPS } = await import('./pedagogy-dependencies.mjs');
  const a = mkdtempSync(path.join(tmpdir(), 'deps-evo-a-')), b = mkdtempSync(path.join(tmpdir(), 'deps-evo-b-'));
  run({ outDir: a });
  run({ outDir: b });
  const name = path.basename(EVO_DEPS.sheet);
  assert.equal(readFileSync(path.join(a, name), 'utf8'), readFileSync(path.join(b, name), 'utf8'));
  assert.equal(readFileSync(path.join(a, name), 'utf8'), readRoot(EVO_DEPS.sheet));
});
