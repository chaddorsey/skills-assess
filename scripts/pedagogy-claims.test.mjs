import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { SIMS, checkClaims, loadContext, renderSheet, run, vocabularyOf } from './pedagogy-claims.mjs';
import { exportedConstBody, arrayStrings } from './pedagogy/ts-tables.mjs';

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const docOf = (sim) => JSON.parse(readRoot(SIMS[sim].claims));
const W = 'wildfire-model', F = 'flooding-model';
const ctxW = loadContext(W), ctxF = loadContext(F);
const has = (errs, re) => assert.ok(errs.some((e) => re.test(e)), errs.join('\n') || '(no errors)');

test('the repository claim files pass the check', () => {
  assert.deepEqual(checkClaims(docOf(W), ctxW), []);
  assert.deepEqual(checkClaims(docOf(F), ctxF), []);
});

test('every approved statement is in exactly one of the two lists, and the counts are those of the data', () => {
  // Plan 012 G2b (2026-12-03): 28 -> 31 and 21 -> 22, the four statements the owner approved (ST-W-048 to 050, ST-F-032).
  // Plan 012 G13b (2026-12-03): 31 -> 30, ST-W-048 withdrawn by the owner.
  // Plan 012 G5c (2026-12-03): 30 -> 28, ST-W-023 and ST-W-029 retired by the owner.
  // Plan 015 A2c (2026-12-05): flood 22 -> 26 claims and 10 -> 15 about, the nine statements the owner approved
  // (ST-F-034, 035, 036, 040 claim records; ST-F-033, 037, 038, 039, 041 about statements).
  // Plan 015 A2d (2026-12-05): flood 26 -> 25 claims, ST-F-040 held by the owner and taken out of the store.
  // Plan 018 unit 015-F2 (2026-12-05): flood 25 -> 26 claims, + ST-F-042 (ST-F-032's reason, the owner's Draft A).
  // Unit G3a (owner, 2026-12-08, hand-over item 1; was flood about 15): flood 15 -> 17 about, + ST-F-043 and ST-F-044
  // (the two misconception statements approved 2026-12-07, classified outside-the-model; docs/completion/019-G2a.md).
  // Unit G4 (owner, 2026-12-08, P1 (a): ST-F-044 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was flood claims 26, about 17): 26 -> 27 claims, 17 -> 16 about (ST-F-044 moved from about to claims).
  // Unit G4 (owner, 2026-12-08, P2 (a): ST-F-043 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was flood claims 27, about 16): 27 -> 28 claims, 16 -> 15 about (ST-F-043 moved from about to claims).
  // Unit CG2 (plan 020, 2026-12-09, CG1's best guesses CG-01, 02, 04, 11, 12, entered on the owner's standing instruction; docs/completion/020-CG2.md; was flood claims 28, about 15): 28 -> 33 claims, 15 -> 10 about (ST-F-012, 013, 016, 017 and 033 moved from about to claims).
  for (const [sim, ctx, claims, about] of [[W, ctxW, 28, 25], [F, ctxF, 33, 10]]) {
    const d = docOf(sim);
    const ids = [...d.claims, ...d.about].map((r) => r.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual([...ids].sort(), [...ctx.approved].sort());
    assert.equal(d.claims.length, claims);
    assert.equal(d.about.length, about);
  }
});

test('a statement dropped from both lists, or listed twice, fails', () => {
  const d = docOf(W);
  const gone = d.claims.shift();
  has(checkClaims(d, ctxW), new RegExp(`${gone.id} is approved but in neither list`));
  const d2 = docOf(W);
  d2.about.push({ ...d2.about[0] });
  has(checkClaims(d2, ctxW), new RegExp(`${d2.about[0].id} appears 2 times`));
});

test('a claim kind that differs from claim-kinds.json, or a claim filed as about, fails', () => {
  const d = docOf(F);
  d.claims[0].claimKind = 'whole';
  has(checkClaims(d, ctxF), /claimKind "whole" differs from claim-kinds.json/);
  const d2 = docOf(F);
  const r = d2.claims.pop();
  d2.about.push({ id: r.id, node: r.node, nodeKind: r.nodeKind, about: 'procedure', basis: 'data' });
  has(checkClaims(d2, ctxF), new RegExp(`about ${r.id} has the claim kind`));
});

test('a statement that is not in the generated table fails', () => {
  const ctx = { ...ctxW, table: new Map([...ctxW.table].filter(([id]) => id !== 'ST-W-001')) };
  has(checkClaims(docOf(W), ctx), /ST-W-001 is not in the generated statement table/);
});

test('a relation naming a variable the simulation does not have fails', () => {
  const d = docOf(W);
  d.claims.find((r) => r.id === 'ST-W-012').relation.causes = ['gravity'];
  has(checkClaims(d, ctxW), /ST-W-012 relation names "gravity", which is not in the wildfire vocabulary/);
  const f = docOf(F);
  f.claims.find((r) => r.id === 'ST-F-008').relation.outcome = 'spread';
  has(checkClaims(f, ctxF), /ST-F-008 relation names "spread", which is not in the flood vocabulary/);
});

test('the vocabulary is read from the code: a setting removed from the source is no longer allowed', () => {
  const readFile = (f) => {
    const t = readRoot(f);
    if (f === 'packages/contracts/src/engine.ts') return t.replace(/("drought",\s*)(?="wind-speed")/, '');
    // Since plan 011 F2 the flood list's literal is FLOOD_PAGE_SETTING_IDS in contracts (the
    // reporting layer's FLOOD_SETTINGS re-exports it); the merge of flood-facts moved this edit there.
    if (f === 'packages/contracts/src/sims/flood-page-table.ts') return t.replace('"storm-length", ', '');
    return t;
  };
  const vw = vocabularyOf(W, readFile), vf = vocabularyOf(F, readFile);
  assert.ok(!vw.ids.has('drought') && vw.ids.has('wind-speed'));
  assert.ok(!vf.ids.has('storm-length') && vf.ids.has('rain-amount'));
  has(checkClaims(docOf(W), { ...ctxW, vocab: vw }), /ST-W-001 relation names "drought"/);
  has(checkClaims(docOf(F), { ...ctxF, vocab: vf }), /ST-F-008 relation names "storm-length"/);
  // and the unmodified sources give the ids the files use
  assert.ok(vocabularyOf(W).ids.has('drought') && vocabularyOf(F).ids.has('storm-length'));
});

test('flood\'s settings and their dimensions are followed from the reporting layer\'s exports to their literals (merge of flood-facts)', () => {
  const dims = 'apps/activity/src/sims/flooding-model/reporting/dimensions.ts';
  const list = exportedConstBody(readRoot, dims, 'FLOOD_SETTINGS');
  assert.equal(list.file, 'packages/contracts/src/sims/flood-page-table.ts');
  assert.equal(list.name, 'FLOOD_PAGE_SETTING_IDS');
  assert.deepEqual(arrayStrings(list.body), ['rain-amount', 'storm-length', 'starting-water-level', 'time-period', 'levees']);
  const table = exportedConstBody(readRoot, dims, 'FLOOD_SETTING_DIMENSION');
  assert.equal(table.file, 'apps/activity/src/sims/flooding-model/facts/settings.ts');
  const v = vocabularyOf(F);
  assert.deepEqual(v.dimension, { 'rain-amount': 'materials', 'storm-length': 'time', 'starting-water-level': 'materials', 'time-period': 'materials', levees: 'space' });
  // the authored refs still name the reporting layer's export, and that export still exists
  assert.deepEqual(v.dimensionRefs, [`${dims} FLOOD_SETTING_DIMENSION`]);
  assert.match(readRoot(dims), /export \{[^}]*\bFLOOD_SETTING_DIMENSION\b[^}]*\} from "\.\.\/facts\/settings"/);
  // a name no file declares resolves to nothing, and a literal in the named file wins
  assert.equal(exportedConstBody(readRoot, dims, 'NO_SUCH_TABLE'), null);
  const local = exportedConstBody((f) => (f === dims ? 'export const FLOOD_SETTINGS = ["x"] as const;' : readRoot(f)), dims, 'FLOOD_SETTINGS');
  assert.deepEqual([local.file, arrayStrings(local.body)], [dims, ['x']]);
});

test('a compared value outside the code\'s labels fails', () => {
  const d = docOf(W);
  d.claims.find((r) => r.id === 'ST-W-016').relation.compare = ['Forest', 'Prairie'];
  has(checkClaims(d, ctxW), /value "Prairie" is not one of vegetation's/);
});

test('a counterpart that does not exist, or a wrong onCompetingNode, fails', () => {
  const d = docOf(W);
  const r = d.claims.find((x) => x.id === 'ST-W-022');
  r.counterpart.statements[0].id = 'ST-W-999';
  has(checkClaims(d, ctxW), /ST-W-022 counterpart ST-W-999 is not an approved knowledge statement/);
  const d2 = docOf(W);
  // Plan 012 G2: with the edge MC-X-causes-dont-add -> K-LP-W-C4 the data says true (it said false before).
  d2.claims.find((x) => x.id === 'ST-W-010').counterpart.statements[0].onCompetingNode = false;
  has(checkClaims(d2, ctxW), /ST-W-010 counterpart ST-W-006 onCompetingNode is false, the data says true/);
  const d3 = docOf(F);
  d3.claims.find((x) => x.id === 'ST-F-020').counterpart.competesWith.pop();
  has(checkClaims(d3, ctxF), /ST-F-020 counterpart.competesWith/);
});

test('trueInModel must be true, false or "unknown", and true or false needs evidence that settles the model', () => {
  const d = docOf(W);
  d.claims[0].trueInModel = 'yes';
  has(checkClaims(d, ctxW), /trueInModel "yes" is not true, false or "unknown"/);
  const d2 = docOf(W);
  const r = d2.claims.find((x) => x.id === 'ST-W-001');
  r.truth.evidence.forEach((x) => { x.settles = 'science'; });
  has(checkClaims(d2, ctxW), /ST-W-001 trueInModel is true with no evidence that settles the model/);
  const d3 = docOf(W);
  const u = d3.claims.find((x) => x.trueInModel === 'unknown');
  u.flags = [];
  has(checkClaims(d3, ctxW), new RegExp(`${u.id} is unknown in the model with no flag`));
});

test('an evidence quote not found in its source, or a needs entry said to settle the model, fails', () => {
  const d = docOf(F);
  d.claims.find((x) => x.id === 'ST-F-014').truth.evidence[0].quote = 'The flood covers fewer acres in the present.';
  has(checkClaims(d, ctxF), /ST-F-014 evidence quote is not in tg:F:17933:1/);
  // Plan 012 G5c (2026-12-03): ST-W-023 was retired; ST-W-038 (MC-W-water-neutralises, needs) stands in for it.
  const d2 = docOf(W);
  const ev38 = d2.claims.find((x) => x.id === 'ST-W-038').truth.evidence.find((x) => x.source === 'tested_by');
  ev38.settles = 'model';
  has(checkClaims(d2, ctxW), /ST-W-038 evidence from MC-W-water-neutralises settles the model, but that tested_by entry is needs/);
});

test('measurement evidence (plan 012 G5c): accepted with a completion note and data files that exist; rejected otherwise', () => {
  // The repository's two measurement entries pass (the first test), and they are where G5c put them.
  const d = docOf(W);
  const m = (id) => d.claims.find((x) => x.id === id).truth.evidence.filter((x) => x.source === 'measurement');
  assert.deepEqual(m('ST-W-021').map((x) => [x.note, x.section, x.data]), [['docs/completion/012-G5b.md', '5', ['docs/completion/012-G5b-data/a3p5-runs.json']]]);
  assert.deepEqual(m('ST-W-037').map((x) => [x.note, x.section, x.data]), [['docs/completion/012-G5b.md', '6', ['docs/completion/012-G5b-data/a4p6-firelines.json', 'docs/completion/012-G5b-data/a5p5-firelines.json']]]);
  const ok = { source: 'measurement', note: 'docs/completion/012-G5b.md', section: '4', data: ['docs/completion/012-G5b-data/a4p1-runs.json'], text: 'Eight runs of one set-up.', settles: 'model' };
  const with_ = (x) => { const e = docOf(W); e.claims.find((r) => r.id === 'ST-W-001').truth.evidence.push(x); return checkClaims(e, ctxW); };
  assert.deepEqual(with_(ok), []);
  has(with_({ ...ok, note: 'docs/completion/012-G9z.md' }), /ST-W-001 measurement evidence: the note docs\/completion\/012-G9z.md does not exist/);
  has(with_({ ...ok, note: 'docs/plans/x.md' }), /ST-W-001 measurement evidence names no completion note/);
  has(with_({ ...ok, note: undefined }), /ST-W-001 measurement evidence names no completion note/);
  has(with_({ ...ok, data: [] }), /ST-W-001 measurement evidence names no data file/);
  has(with_({ ...ok, data: undefined }), /ST-W-001 measurement evidence names no data file/);
  has(with_({ ...ok, data: ['docs/completion/012-G5b-data/none.json'] }), /ST-W-001 measurement evidence: the data file docs\/completion\/012-G5b-data\/none.json does not exist/);
  has(with_({ ...ok, data: ['fixtures/wildfire-model/x.json'] }), /ST-W-001 measurement evidence data "fixtures\/wildfire-model\/x.json" is not under docs\/completion\//);
  has(with_({ ...ok, text: ' ' }), /ST-W-001 measurement evidence says nothing about what was measured/);
  has(with_({ ...ok, settles: 'science' }), /ST-W-001 measurement evidence settles "science": a measurement settles the model only/);
  has(with_({ ...ok, source: 'probe' }), /ST-W-001 evidence source "probe" is not tested_by, teacher-edition or measurement/);
  // The existence check goes through the context's reader, so a missing file is caught whatever the cwd.
  const ctx = loadContext(W, (f) => { if (f === 'docs/completion/012-G5b-data/a3p5-runs.json') throw new Error('ENOENT'); return readRoot(f); });
  has(checkClaims(docOf(W), ctx), /ST-W-021 measurement evidence: the data file docs\/completion\/012-G5b-data\/a3p5-runs.json does not exist/);
  // The sheet prints a measurement with its note, section and data.
  assert.match(renderSheet(docOf(W), ctxW), /^ {2}- measurement, docs\/completion\/012-G5b.md section 5 \(data: docs\/completion\/012-G5b-data\/a3p5-runs.json\), settles model: /m);
});

test('a dimension marked data must agree with the code\'s mapping', () => {
  const d = docOf(W);
  d.claims.find((x) => x.id === 'ST-W-001').dimensions[0].dimension = 'space';
  has(checkClaims(d, ctxW), /ST-W-001 dimension space via drought is marked data, but the mapping gives materials/);
});

test('a systems entry marked data must be named by the ct-evidence cell', () => {
  const d = docOf(W);
  d.claims.find((x) => x.id === 'ST-W-001').systems.push({ entry: 'S5', basis: 'data', ref: 'x' });
  has(checkClaims(d, ctxW), /ST-W-001 systems S5 is marked data, but the wildfire-model S5 cell does not name it/);
});

test('none of the forbidden words appears in an authored string', () => {
  const d = docOf(F);
  d.claims[0].flags = ['This reading is wrong.'];
  has(checkClaims(d, ctxF), /forbidden word "wrong"/);
});

test('the review sheets: identical bytes on two runs, one Owner line per claim and per about statement, every flag printed', () => {
  const a = mkdtempSync(path.join(tmpdir(), 'claims-a-')), b = mkdtempSync(path.join(tmpdir(), 'claims-b-'));
  run({ outDir: a });
  run({ outDir: b });
  for (const [sim, ctx] of [[W, ctxW], [F, ctxF]]) {
    const name = path.basename(SIMS[sim].sheet);
    const x = readFileSync(path.join(a, name));
    assert.deepEqual(x, readFileSync(path.join(b, name)));
    const md = x.toString();
    assert.ok(!md.includes('\r'));
    assert.equal(md, renderSheet(docOf(sim), ctx));
    const d = docOf(sim);
    assert.equal((md.match(/^- Owner: approve \| change:$/gm) || []).length, d.claims.length);
    assert.equal((md.match(/^\| ST-[A-Z]-\d{3} \| [a-z-]+ \|.*\| \|$/gm) || []).length, d.about.length);
    for (const r of d.claims) for (const f of r.flags) assert.ok(md.includes(`**Flag:** ${f}`), `${r.id} flag missing`);
    assert.match(md, /also settles plan 010's ruling S6/);
  }
});

test('the sheets are new files, not one of the existing review sheets', () => {
  for (const s of Object.values(SIMS)) assert.ok(!['wildfire-statements.md', 'flood-statements.md'].includes(path.basename(s.sheet)));
});

// ---- Plan 023, unit EC5: Evolution Readiness's claim records (checkEvoClaims, renderEvoSheet) ----------------------
test('evo: the committed claims-evo.json passes; one record or about entry per statement; every true or false one quoted from a saved input', async () => {
  const { EVO_CLAIMS, EVO_BG9, EVO_BG9_FLAG, checkEvoClaims, loadEvoContext } = await import('./pedagogy-claims.mjs');
  const ctx = loadEvoContext();
  const d = JSON.parse(readRoot(EVO_CLAIMS.claims));
  assert.deepEqual(checkEvoClaims(d, ctx), []);
  assert.equal(d.claims.length + d.about.length, ctx.table.size);
  assert.equal(ctx.table.size, 50); // plan 028 AP: was 49 (+ ST-E-051)
  // Plan 028, unit AP (was: every record reviewed_by_owner false): a record is reviewed by the owner only with the
  // owner's mark, and every record but ST-E-021 (its edit needs a reader) and ST-E-051 (new) has it
  // (docs/completion/028-AP.md).
  const { evoOwnerMarked } = await import('./pedagogy-scaffold-wording.mjs');
  for (const r of d.claims) {
    // ST-E-051: entered by unit AP (PROP-E-R1); its claim record is unit AP's authoring, which the owner has not seen.
    if (r.id === 'ST-E-021' || r.id === 'ST-E-051') assert.equal(r.reviewed_by_owner, false);
    else assert.ok(r.reviewed_by_owner === true && evoOwnerMarked(r), r.id);
    if (r.trueInModel === true || r.trueInModel === false) {
      const x = r.truth.evidence.filter((e) => e.settles === 'model');
      assert.ok(x.length > 0, r.id);
      for (const e of x) {
        assert.match(e.file, /^(docs\/sims\/evolution-readiness\/inputs\/|fixtures\/evolution-readiness\/)/);
        assert.ok(readRoot(e.file).includes(e.quote), `${r.id}: ${e.quote}`);
      }
    } else assert.ok(r.truth.evidence.every((e) => e.settles === 'model-cannot-show'), r.id);
  }
  for (const id of EVO_BG9) assert.ok(d.claims.find((r) => r.id === id).flags.includes(EVO_BG9_FLAG), id);
});

test('evo: the check catches a quote not in its file, a file outside the inputs, a missing BG9 flag, a truth against the node, a missing statement and an owner mark', async () => {
  const { EVO_CLAIMS, checkEvoClaims, loadEvoContext } = await import('./pedagogy-claims.mjs');
  const ctx = loadEvoContext();
  const bad = (f) => { const d = JSON.parse(readRoot(EVO_CLAIMS.claims)); f(d); return checkEvoClaims(d, ctx); };
  has(bad((d) => { d.claims[0].truth.evidence[0].quote += ' and more'; }), /is not in docs\/sims\/evolution-readiness\/inputs\//);
  has(bad((d) => { d.claims[0].truth.evidence.forEach((e) => { e.file = 'docs/pedagogy/store/lesson.json'; }); }), /is not under/);
  has(bad((d) => { d.claims.find((r) => r.id === 'ST-E-042').flags = []; }), /ST-E-042 is a BG9 claim/);
  has(bad((d) => { d.claims[0].trueInModel = false; }), /not listed in disagreementsWithEC4/);
  has(bad((d) => { d.about.pop(); }), /appears 0 times/);
  // Plan 028, unit AP (was: claims[0] reviewed_by_owner true): an owner mark without the owner's approvedBy.
  has(bad((d) => { d.claims[0].reviewed_by_owner = true; delete d.claims[0].approvedBy; }), /reviewed_by_owner is not false/);
  has(bad((d) => { d.claims[0].approvedBy.answer = 'approve'; }), /reviewed_by_owner is not false/);
  has(bad((d) => { d.claims[0].trueInModel = 'unknown'; }), /model-cannot-show/);
  has(bad((d) => { d.claims[0].relation.causes = ['wind-speed']; }), /not in ER_SETTING_IDS/);
});

test('evo: the sheet has one Owner line per claim and one row per about entry, and two runs give identical bytes', async () => {
  const { EVO_CLAIMS } = await import('./pedagogy-claims.mjs');
  const a = mkdtempSync(path.join(tmpdir(), 'claims-evo-a-')), b = mkdtempSync(path.join(tmpdir(), 'claims-evo-b-'));
  run({ outDir: a });
  run({ outDir: b });
  const name = path.basename(EVO_CLAIMS.sheet);
  const x = readFileSync(path.join(a, name));
  assert.deepEqual(x, readFileSync(path.join(b, name)));
  assert.equal(x.toString(), readRoot(EVO_CLAIMS.sheet));
  const d = JSON.parse(readRoot(EVO_CLAIMS.claims));
  assert.equal((x.toString().match(/^- Owner: approve \| change:$/gm) || []).length, d.claims.length);
  assert.equal((x.toString().match(/^\| ST-E-\d{3} \| [a-z-]+ \|.*\| \|$/gm) || []).length, d.about.length);
});
