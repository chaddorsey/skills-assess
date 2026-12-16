// Plan 018, unit W0: the flood scaffolding wording table, its generator and its review sheet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { AUTHORED, COMMON, COMMON_TS_OUT, STARTERS_TS_OUT, TS_OUT, build, checkCommitted, checkCommon, checkTable, renderSheet, renderTs, rowLine, run, wordsOfCell } from './pedagogy-scaffold-wording.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const doc = () => JSON.parse(read(AUTHORED));
const DRAFTING = 'docs/pedagogy/review/flood-scaffold-wording-2026-12-05.md';

// Every row of every "| Id |" table of a sheet, by its column names (the drafting sheet's and the generated one's).
const COLS = { Id: 'id', 'Gap (concept id)': 'gap', 'Where and when': 'where', 'Draft (A)': 'a', 'Alternative (B)': 'b', Source: 'source', 'Source; picture and licence status': 'source', Flag: 'flag', Status: 'status', "Owner's answer": 'answer' };
function sheetRows(text) {
  const out = [];
  let hdr = null;
  for (const l of text.split('\n')) {
    if (l.startsWith('| Id |')) { hdr = l.trim().slice(1, -1).split('|').map((c) => c.trim()); continue; }
    if (!l.startsWith('|')) { hdr = null; continue; }
    if (!hdr || l.startsWith('|---') || !l.startsWith('| W')) continue;
    const cells = l.trim().slice(1, -1).split('|').map((c) => c.trim());
    assert.equal(cells.length, hdr.length, l.slice(0, 60));
    out.push(Object.fromEntries(hdr.map((h, i) => [COLS[h], cells[i]])));
  }
  return out;
}

test('the generated sheet reproduces the drafting sheet\'s 88 rows: ids, where, gap, A, B, source and flag, in order', () => {
  const hand = sheetRows(read(DRAFTING));
  const gen = sheetRows(read(doc().sheet));
  assert.equal(hand.length, 88);
  assert.equal(gen.length, 88);
  const keys = ['id', 'where', 'gap', 'a', 'b', 'source', 'flag'];
  const pick = (r) => Object.fromEntries(keys.map((k) => [k, r[k] ?? null]));
  assert.deepEqual(gen.map(pick), hand.map(pick));
  assert.ok(hand.every((r) => r.answer === ''), 'the drafting sheet is unfilled');
  assert.ok(gen.every((r) => r.answer === ''), 'the generated sheet leaves a blank for the owner');
  assert.deepEqual(gen.map((r) => r.id), doc().rows.map((r) => r.id));
});

test('two renders, and two command-line runs into fresh directories, give identical bytes; the committed outputs are current', () => {
  const a = build();
  const b = build();
  assert.equal(a.ts, b.ts);
  assert.equal(a.sheet, b.sheet);
  const outs = [];
  for (let i = 0; i < 2; i++) {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'w0-'));
    run(undefined, dir);
    outs.push([readFileSync(path.join(dir, TS_OUT), 'utf8'), readFileSync(path.join(dir, a.doc.sheet), 'utf8')]);
  }
  assert.deepEqual(outs[0], outs[1]);
  assert.deepEqual(checkCommitted(), []);
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'pedagogy-scaffold-wording.mjs'), '--check']);
});

test('statuses: D16 withdraws the opening\'s two "Why?" rows (kept, with the owner\'s words); the owner\'s W1 marks approve 55 rows, withdraw 14 and leave 9 reusing approved words', () => {
  const d = doc();
  const by = (s) => d.rows.filter((r) => r.status === s).map((r) => r.id);
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the 14 rows that hold no words by the owner's choice are
  // withdrawn after the two D16 rows (was: only the two D16 rows).
  assert.deepEqual(by('withdrawn'), ['W1-why-after-wonder', 'W1-skip-line', 'W1-opening-know-why', 'W1-opening-wonder-why', 'W1-opening-skip', 'W2-no-run-finished', 'W4-graph-peak', 'W4-relief', 'W4-map-water', 'W4-permeability-key', 'W4-lab-water-table', 'W4-lab-permeability', 'W5-warming', 'W5-upstream', 'W6-one-storm', 'W9-hazard-near-people']);
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the loop reads the two D16 rows only (was: every withdrawn row).
  for (const r of d.rows.filter((x) => x.status === 'withdrawn' && ['W1-opening-know-why', 'W1-opening-wonder-why'].includes(x.id))) {
    assert.match(r.withdrawn.answer, /g5-why-opening \(D16\)/);
    assert.equal(r.withdrawn.note, 'If we already have three questions in the opening, we don\'t need a "Why?" there.');
  }
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): 9 approved-reuse (was 10; W1-skip-line withdrawn), 55 approved (was none), 8 draft (was 76).
  assert.equal(by('approved-reuse').length, 9);
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: 55 approved, 8 draft): 63 approved, none draft.
  assert.equal(by('approved').length, 63);
  assert.equal(by('draft').length, 0);
  assert.ok(d.rows.every((r) => r.status !== 'approved-reuse' || r.reuses.file), 'each reuse cites its source');
});

test('a row marked approved without approvedBy naming the sheet and the answer fails the check', () => {
  const d = doc();
  const r = d.rows.find((x) => x.id === 'W1-why-prompt');
  r.status = 'approved';
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the row is approved with an approvedBy now; removed here to test the check.
  delete r.approvedBy;
  assert.ok(checkTable(d).some((e) => /W1-why-prompt: approved with no approvedBy naming the sheet and the answer/.test(e)));
  r.approvedBy = { sheet: 'docs/pedagogy/review/flood-scaffold-wording-table-2026-12-05.md', answer: '' };
  assert.ok(checkTable(d).some((e) => /W1-why-prompt: approved with no approvedBy/.test(e)));
  r.approvedBy.answer = 'approve A';
  assert.deepEqual(checkTable(d), []);
});

test('the check refuses: a forbidden word, a reuse that is not the cited string, statement words copied in, a withdrawn row with no reason, words that differ from the draft cell, a repeated id', () => {
  const mut = (fn, re) => { const d = doc(); fn(d); assert.ok(checkTable(d).some((e) => re.test(e)), String(re)); };
  mut((d) => { const r = d.rows.find((x) => x.id === 'W1-reply-label'); r.a = '"Your fair reason"'; r.text = 'Your fair reason'; }, /forbidden word "fair"/);
  mut((d) => { d.rows.find((x) => x.id === 'W1-saved').text = 'Saved!'; }, /W1-saved: "Saved!" is not in apps\/activity\/src\/features\/flood-words.ts/);
  mut((d) => { const r = d.rows.find((x) => x.id === 'W13-risk-013'); r.text = 'Risk is higher where a flood is likely and there is more to lose.'; }, /W13-risk-013: a statement's words are copied/);
  mut((d) => { d.rows.find((x) => x.id === 'W13-risk-013').statement = 'ST-F-040'; }, /ST-F-040 is not an approved flood statement/);
  mut((d) => { delete d.rows.find((x) => x.id === 'W1-opening-know-why').withdrawn; }, /W1-opening-know-why: withdrawn with no answer and note/);
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W1-why-prompt is approved now, so a row still draft (W14-heading) is used (was W1-why-prompt,
  // 'Why do you think so?').
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: W14-heading still draft, its text changed): no row of rows is draft now, so the mutation makes it draft again first.
  mut((d) => { const r = d.rows.find((x) => x.id === 'W14-heading'); r.status = 'draft'; delete r.approvedBy; r.text = 'Map'; }, /W14-heading: text and parts are not what the draft cell holds/);
  mut((d) => { d.rows.push({ ...d.rows[0] }); }, /row id W1-why-prompt appears twice/);
  mut((d) => { d.sheet = d.drafting; }, /must be a new file/);
});

test('amendment 2026-12-05 (W0): placeConfirmedBy needs an owner, a date and a source, and only on an approved-reuse row; the table carries placeConfirmed', () => {
  const ok = { by: 'the owner (Chad Dorsey)', date: '2026-12-05', source: 'verbatim words' };
  const mut = (id, p, re) => { const d = doc(); d.rows.find((x) => x.id === id).placeConfirmedBy = p; const errs = checkTable(d); if (re) assert.ok(errs.some((e) => re.test(e)), String(re)); else assert.deepEqual(errs, []); };
  mut('W1-saved', { by: ok.by, date: ok.date }, /W1-saved: placeConfirmedBy with no source/);
  mut('W1-saved', { ...ok, source: '  ' }, /W1-saved: placeConfirmedBy with no source/);
  mut('W1-saved', { source: 'x' }, /W1-saved: placeConfirmedBy with no owner and date/);
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W1-why-prompt is approved now (was: draft).
  mut('W1-why-prompt', ok, /W1-why-prompt: placeConfirmedBy on a row that is approved/);
  mut('W1-saved', ok, null);
  const d = doc();
  d.rows.find((x) => x.id === 'W13-risk-013').placeConfirmedBy = ok;
  assert.match(renderTs(d), /"id":"W13-risk-013"[^\n]*"placeConfirmed":true/);
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): five places confirmed (W1-save-button, W1-saved, W13-risk-012, -013, -016), so 83 (was 88).
  assert.equal((renderTs(doc()).match(/"placeConfirmed":false/g) || []).length, 83);
});

test('words of a draft cell: one quoted string is text; several are parts; a bold decision has none', () => {
  assert.deepEqual(wordsOfCell('"Why?"'), { text: 'Why?', parts: [] });
  assert.deepEqual(wordsOfCell('Title: "Levees". Text: "Levees are high barriers."'), { text: null, parts: ['Levees', 'Levees are high barriers.'] });
  assert.deepEqual(wordsOfCell('**No words.** A gloss would state "x".'), { text: null, parts: [] });
  // The generated TypeScript carries only id, status, text, parts and statement.
  const ts = renderTs(doc());
  assert.ok(!ts.includes('"where"') && !ts.includes('"source"') && !ts.includes('"b"'));
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md) (was: 76 draft, 0 approved, 10 approved-reuse, 2 withdrawn).
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: 8 draft, 55 approved).
  assert.match(renderSheet(doc()), /\*\*Counts\.\*\* 88 rows: 0 draft, 63 approved, 9 approved-reuse, 16 withdrawn\./);
});

// Plan 019, unit A5 (option (b)): the common table is a list of ids; each of its rows is the flood row, byte for byte.
test('A5: every common row is byte-equal to its flood row, in the generated tables and in the authored document', () => {
  const common = JSON.parse(read(COMMON));
  const floodTs = read(TS_OUT);
  const commonTs = read(COMMON_TS_OUT);
  const lineOf = (ts, id) => ts.split('\n').filter((l) => l.startsWith(`  {"id":${JSON.stringify(id)},`));
  const byId = new Map(doc().rows.map((r) => [r.id, r]));
  assert.ok(common.ids.length > 0);
  for (const id of common.ids) {
    const f = lineOf(floodTs, id);
    assert.equal(f.length, 1, id);
    assert.deepEqual(lineOf(commonTs, id), f, id);
    assert.equal(rowLine(byId.get(id)), f[0], id);
  }
  // Exactly the listed rows, in the list's order; the flood table keeps every row.
  assert.deepEqual(commonTs.split('\n').filter((l) => l.startsWith('  {"id":')).map((l) => JSON.parse(l.trim().slice(0, -1)).id), common.ids);
  assert.equal(floodTs.split('\n').filter((l) => l.startsWith('  {"id":')).length, doc().rows.length);
});

test('A5: the common list refuses an id the flood table does not hold, a repeated id, and another source', () => {
  const d = doc();
  const ok = JSON.parse(read(COMMON));
  assert.deepEqual(checkCommon(ok, d), []);
  assert.ok(checkCommon({ ...ok, ids: [...ok.ids, 'W1-nope'] }, d).some((e) => /common id "W1-nope" is not a row/.test(e)));
  assert.ok(checkCommon({ ...ok, ids: [...ok.ids, ok.ids[0]] }, d).some((e) => /appears twice/.test(e)));
  assert.ok(checkCommon({ ...ok, from: 'x.json' }, d).some((e) => /"from" is "x.json"/.test(e)));
});

// Plan 019, unit F1: the starter rows (W-ST-*), under the document's own key `starters`: all draft (OD3, the owner's
// alone), checked by W0's rules, written to their own table; the 88 rows, their table and the review sheet unchanged.
test('F1: the starter rows are 16 drafts W-ST-*, outside rows; their table is rowLine of each, and neither the flood table nor the sheet holds them', () => {
  const d = doc();
  assert.equal(d.starters.length, 16);
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: every row 'draft').
  assert.ok(d.starters.every((r) => r.status === 'approved' && r.approvedBy.sheet === 'docs/completion/019-G2-review.md' && /^W-ST-/.test(r.id) && r.section === 'W-ST'));
  assert.ok(d.rows.every((r) => !r.id.startsWith('W-ST-')));
  const startersTs = read(STARTERS_TS_OUT);
  assert.deepEqual(startersTs.split('\n').filter((l) => l.startsWith('  {"id":')), d.starters.map(rowLine));
  assert.ok(!read(TS_OUT).includes('W-ST-'));
  assert.ok(!read(d.sheet).includes('W-ST-'));
  assert.equal(build().startersTs, startersTs);
});

test('F1: the check refuses a starter row that is not a draft, an id not W-ST-<name>, an id repeated across the lists, and words that differ from the draft cell', () => {
  const mut = (fn, re) => { const d = doc(); fn(d); assert.ok(checkTable(d).some((e) => re.test(e)), String(re)); };
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: status 'approved' refused): approved is now allowed (checkRows asks for approvedBy), so withdrawn stands in.
  mut((d) => { const r = d.starters[0]; r.status = 'withdrawn'; delete r.approvedBy; r.withdrawn = { answer: 'x', note: 'y' }; }, /W-ST-legend: a starter row is withdrawn/);
  // Unit M2: an approved starter row needs approvedBy naming the sheet and the answer (added).
  mut((d) => { delete d.starters[0].approvedBy; }, /W-ST-legend: approved with no approvedBy naming the sheet and the answer/);
  mut((d) => { d.starters[0].id = 'W99-legend'; }, /row id "W99-legend" is not W-ST-<name>/);
  mut((d) => { d.starters.push({ ...d.starters[0] }); }, /row id W-ST-legend appears twice/);
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: the row was draft, only its text changed): the mutation makes it draft again first.
  mut((d) => { const r = d.starters[0]; r.status = 'draft'; delete r.approvedBy; r.text = 'Start here'; }, /W-ST-legend: text and parts are not what the draft cell holds/);
  mut((d) => { d.starters = {}; }, /starters is not a list/);
  assert.deepEqual(checkTable(doc()), []);
});

// Plan 016, unit L2: the model tabs' rows (W-CO-*), under the document's own key `companions`: all draft (OL4, the
// owner's alone), checked by W0's rules, written to their own table; the 88 rows, their table and the review sheet unchanged.
import { COMPANIONS_TS_OUT } from './pedagogy-scaffold-wording.mjs';
test('L2: the companion rows are 4 drafts W-CO-*, outside rows; their table is rowLine of each, and neither the flood table nor the sheet holds them', () => {
  const d = doc();
  assert.deepEqual(d.companions.map((r) => [r.id, r.text]), [
    ['W-CO-tab-flooding-model', 'Town model'],
    ['W-CO-tab-lab-a2p5', 'Water close-up: water table'],
    ['W-CO-tab-lab-a3p2', 'Water close-up: farm and pavement'],
    ['W-CO-running', 'Pause or finish the run to switch models.'],
  ]);
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: every row 'draft').
  assert.ok(d.companions.every((r) => r.status === 'approved' && r.approvedBy.sheet === 'docs/completion/019-G2-review.md' && r.section === 'W-CO'));
  assert.ok(d.rows.every((r) => !r.id.startsWith('W-CO-')));
  const companionsTs = read(COMPANIONS_TS_OUT);
  assert.deepEqual(companionsTs.split('\n').filter((l) => l.startsWith('  {"id":')), d.companions.map(rowLine));
  assert.ok(!read(TS_OUT).includes('W-CO-'));
  assert.ok(!read(d.sheet).includes('W-CO-'));
  assert.equal(build().companionsTs, companionsTs);
});

test('L2: the check refuses a companion row that is not a draft, an id not W-CO-<name>, an id repeated, and words that differ from the draft cell', () => {
  const mut = (fn, re) => { const d = doc(); fn(d); assert.ok(checkTable(d).some((e) => re.test(e)), String(re)); };
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: status 'approved' refused): approved is now allowed (checkRows asks for approvedBy), so withdrawn stands in.
  mut((d) => { const r = d.companions[0]; r.status = 'withdrawn'; delete r.approvedBy; r.withdrawn = { answer: 'x', note: 'y' }; }, /W-CO-tab-flooding-model: a companion row is withdrawn/);
  mut((d) => { d.companions[0].id = 'W99-tab'; }, /row id "W99-tab" is not W-CO-<name>/);
  mut((d) => { d.companions.push({ ...d.companions[0] }); }, /row id W-CO-tab-flooding-model appears twice/);
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: the row was draft, only its text changed): the mutation makes it draft again first.
  mut((d) => { const r = d.companions[0]; r.status = 'draft'; delete r.approvedBy; r.text = 'Town'; }, /W-CO-tab-flooding-model: text and parts are not what the draft cell holds/);
  mut((d) => { d.companions = {}; }, /companions is not a list/);
  assert.deepEqual(checkTable(doc()), []);
});

// Plan 019, unit R2: the wildfire resource wording.
import { WILDFIRE_AUTHORED, WILDFIRE_TS_OUT, checkWildfireTable, renderWildfireTs } from './pedagogy-scaffold-wording.mjs';
const wdoc = () => JSON.parse(read(WILDFIRE_AUTHORED));

test('R2: the wildfire table passes its checks, its generated table is rowLine of each row, and the statuses are the owner\'s marks', () => {
  const d = wdoc();
  assert.deepEqual(checkWildfireTable(d), []);
  assert.equal(read(WILDFIRE_TS_OUT), renderWildfireTs(d));
  const by = Object.fromEntries(d.rows.map((r) => [r.id, r.status]));
  // Changed: owner 2026-12-07, plan 019 6e (W5-W-risk-words as three approved cards). Was: drafts ['W5-W-risk-words'],
  // approved 15.
  // Plan 019, unit AM1 (named edit; the plan's amendment "(the owner, 2026-12-11): the About this model modals"): one draft
  // row added, W6-W-picture-alt, the alt text of the note's new picture (docs/completion/019-AM1.md). Was: [].
  // Plan 019, unit AM2 (named edit; plan 019, "The owner's answers on AM1 (2026-12-11, verbatim)": "The alt texts are fine"): W6-W-picture-alt
  // is approved. Was: ['W6-W-picture-alt'].
  assert.deepEqual(Object.keys(by).filter((id) => by[id] === 'draft'), []);
  assert.deepEqual(Object.keys(by).filter((id) => by[id] === 'withdrawn'), ['W5-W-vulnerability']);
  // Unit M1 (owner's G2 answer 10a=A, 2026-12-07; was 18): the three tray-label rows W5-W-<word>-label are added, approved.
  // Unit AM2 (named edit, as above; was 21): + W6-W-picture-alt.
  assert.equal(Object.values(by).filter((s) => s === 'approved').length, 22);
  assert.deepEqual(d.rows.filter((r) => /^W5-W-(hazard|impact|risk)-label$/.test(r.id)).map((r) => [r.id, r.text, r.status]), [
    ['W5-W-hazard-label', 'Hazard', 'approved'],
    ['W5-W-impact-label', 'Impact', 'approved'],
    ['W5-W-risk-label', 'Risk', 'approved'],
  ]);
  assert.deepEqual(d.rows.filter((r) => ['W5-W-hazard', 'W5-W-impact', 'W5-W-risk'].includes(r.id)).map((r) => [r.text, r.parts]), [
    ['Hazard: anything that can harm people or the environment; for wildfires, fire and smoke.', []],
    ['Impact: what a hazard does, such as homes burning.', []],
    ['Risk: how likely a hazard is to cause an impact.', []],
  ]);
  // Unit M1 (owner's G2 answer 10a=A, 2026-12-07; was: every approved row's answer names docs/completion/019-R1.md). The
  // three tray-label rows are the owner's G2 answer, so their answer names docs/completion/019-G2-review.md, item 10a.
  // Unit AM2 (named edit; plan 019, "The owner's answers on AM1 (2026-12-11, verbatim)"): W6-W-picture-alt's answer quotes
  // the owner's "The alt texts are fine" and names plan 019. Was: the two cases (-label and 019-R1.md) only.
  const aboutAM2 = /The owner's answers on AM1 \(2026-12-11, verbatim\).*"The alt texts are fine/;
  for (const r of d.rows) if (r.status === 'approved') assert.match(r.approvedBy.answer, r.id === 'W6-W-picture-alt' ? aboutAM2 : /-label$/.test(r.id) ? /docs\/completion\/019-G2-review\.md, .*item 10a: A/ : /docs\/completion\/019-R1\.md/);
  assert.equal(d.rows.find((r) => r.id === 'W6-W-picture-alt').approvedBy.sheet, 'docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md');
});

test('R2: the check refuses a changed approved word, an id not W<n>-W-<name>, and a draft whose words differ from its A cell', () => {
  const d = wdoc();
  const changed = structuredClone(d);
  changed.rows.find((r) => r.id === 'W5-W-smoke').parts[1] = 'Wildfire smoke is a mix of gases and small particles.';
  assert.ok(checkWildfireTable(changed).some((e) => e.includes('W5-W-smoke') && e.includes('neither its A nor its B cell')));
  const badId = structuredClone(d);
  badId.rows[0].id = 'W5-fire-triangle';
  assert.ok(checkWildfireTable(badId).some((e) => e.includes('is not W<n>-W-<name>')));
  // Changed: owner 2026-12-07, plan 019 6e. Was: W5-W-risk-words (then the only draft row) with parts[0] 'Risk words'.
  // No row is draft now, so W5-W-smoke is made draft (A's words) and its title changed.
  const draft = structuredClone(d);
  const smoke = draft.rows.find((r) => r.id === 'W5-W-smoke');
  smoke.status = 'draft';
  delete smoke.approvedBy;
  smoke.parts[0] = 'Smoke words';
  assert.ok(checkWildfireTable(draft).some((e) => e.includes('W5-W-smoke') && e.includes('not what the draft cell holds')));
  // Amendment 2026-12-07: flood's W9 form is checked against the cell's `word: "words"`; a changed word or label fails.
  for (const [id, text] of [['W5-W-hazard', 'Hazard: anything that can harm people or the planet; for wildfires, fire and smoke.'], ['W5-W-impact', 'Harm: what a hazard does, such as homes burning.'], ['W5-W-risk', 'Risk: how likely a hazard is to cause an impact']]) {
    const label = structuredClone(d);
    label.rows.find((r) => r.id === id).text = text;
    assert.ok(checkWildfireTable(label).some((e) => e.includes(id) && e.includes('neither its A nor its B cell')), id);
  }
});

// Plan 016, unit L4: the Lab's starter rows (W-ST-lab-*), under the document's own key `labStarters`: all draft (OL5, the
// owner's alone), checked by W0's rules, written to their own table; the 88 rows, the 16 flood starter rows, their tables
// and the review sheet unchanged.
import { LAB_STARTERS_TS_OUT } from './pedagogy-scaffold-wording.mjs';
test('L4: the Lab starter rows are 13 drafts W-ST-lab-*, outside rows and starters; their table is rowLine of each; the check refuses a non-draft, a bad id and a repeated id', () => {
  const d = doc();
  assert.equal(d.labStarters.length, 13);
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: every row 'draft').
  assert.ok(d.labStarters.every((r) => r.status === 'approved' && r.approvedBy.sheet === 'docs/completion/019-G2-review.md' && /^W-ST-lab-/.test(r.id) && r.section === 'W-ST'));
  assert.ok(d.rows.every((r) => !r.id.startsWith('W-ST-lab-')) && d.starters.every((r) => !r.id.startsWith('W-ST-lab-')));
  const ts = read(LAB_STARTERS_TS_OUT);
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":')), d.labStarters.map(rowLine));
  assert.ok(!read(TS_OUT).includes('W-ST-lab-') && !read(STARTERS_TS_OUT).includes('W-ST-lab-') && !read(d.sheet).includes('W-ST-lab-'));
  assert.equal(build().labStartersTs, ts);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: status 'approved' refused): approved is now allowed (checkRows asks for approvedBy), so withdrawn stands in.
  mut((x) => { const r = x.labStarters[0]; r.status = 'withdrawn'; delete r.approvedBy; r.withdrawn = { answer: 'x', note: 'y' }; }, /W-ST-lab-legend: a Lab starter row is withdrawn/);
  mut((x) => { x.labStarters[0].id = 'W-ST-legend2'; }, /row id "W-ST-legend2" is not W-ST-lab-<name>/);
  mut((x) => { x.labStarters.push({ ...x.labStarters[0] }); }, /row id W-ST-lab-legend appears twice/);
  mut((x) => { x.labStarters = {}; }, /labStarters is not a list/);
});

// Plan 016, unit L6a: the Lab run card's rows (W-RC-lab-*), under the document's own key `labRunCard`: all draft (OL7,
// the owner's alone), checked by W0's rules, written to their own table; every other table and the review sheet unchanged.
import { LAB_RUN_CARD_TS_OUT } from './pedagogy-scaffold-wording.mjs';
test('L6a: the Lab run card rows are 2 drafts W-RC-lab-*, outside every other list; their table is rowLine of each; the check refuses a non-draft, a bad id and a repeated id', () => {
  const d = doc();
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: status 'draft' on both rows).
  assert.deepEqual(d.labRunCard.map((r) => [r.id, r.status, r.section, r.text]), [
    ['W-RC-lab-template', 'approved', 'W-RC', 'Starting Water Level: {level}'],
    ['W-RC-lab-rain', 'approved', 'W-RC', 'Rain amount: {value}'],
  ]);
  for (const list of [d.rows, d.starters, d.companions, d.labStarters]) assert.ok(list.every((r) => !r.id.startsWith('W-RC-')));
  const ts = read(LAB_RUN_CARD_TS_OUT);
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":')), d.labRunCard.map(rowLine));
  for (const f of [TS_OUT, STARTERS_TS_OUT, LAB_STARTERS_TS_OUT, d.sheet]) assert.ok(!read(f).includes('W-RC-lab-'), f);
  assert.equal(build().labRunCardTs, ts);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: status 'approved' refused): approved is now allowed (checkRows asks for approvedBy), so withdrawn stands in.
  mut((x) => { const r = x.labRunCard[0]; r.status = 'withdrawn'; delete r.approvedBy; r.withdrawn = { answer: 'x', note: 'y' }; }, /W-RC-lab-template: a Lab run card row is withdrawn/);
  mut((x) => { x.labRunCard[0].id = 'W-RC-template'; }, /row id "W-RC-template" is not W-RC-lab-<name>/);
  mut((x) => { x.labRunCard.push({ ...x.labRunCard[0] }); }, /row id W-RC-lab-template appears twice/);
  mut((x) => { x.labRunCard = {}; }, /labRunCard is not a list/);
});

// Plan 016, unit L6c (b): the Lab run choice label's rows (W-CH-lab-*), under the document's own key `labChoices`: all
// draft (the owner's alone), checked by W0's rules, written to their own table; every other table and the sheet unchanged.
import { LAB_CHOICES_TS_OUT } from './pedagogy-scaffold-wording.mjs';
test('L6c (b): the Lab choice rows are 1 draft W-CH-lab-run, outside every other list; their table is rowLine of each; the check refuses a non-draft, a bad id and a repeated id', () => {
  const d = doc();
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: status 'draft').
  assert.deepEqual(d.labChoices.map((r) => [r.id, r.status, r.section, r.text]), [['W-CH-lab-run', 'approved', 'W-CH', 'Water close-up, run {n}']]);
  for (const list of [d.rows, d.starters, d.companions, d.labStarters, d.labRunCard]) assert.ok(list.every((r) => !r.id.startsWith('W-CH-')));
  const ts = read(LAB_CHOICES_TS_OUT);
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":')), d.labChoices.map(rowLine));
  for (const f of [TS_OUT, STARTERS_TS_OUT, LAB_STARTERS_TS_OUT, LAB_RUN_CARD_TS_OUT, d.sheet]) assert.ok(!read(f).includes('W-CH-lab-'), f);
  assert.equal(build().labChoicesTs, ts);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: status 'approved' refused): approved is now allowed (checkRows asks for approvedBy), so withdrawn stands in.
  mut((x) => { const r = x.labChoices[0]; r.status = 'withdrawn'; delete r.approvedBy; r.withdrawn = { answer: 'x', note: 'y' }; }, /W-CH-lab-run: a Lab choice row is withdrawn/);
  mut((x) => { x.labChoices[0].id = 'W-CH-run'; }, /row id "W-CH-run" is not W-CH-lab-<name>/);
  mut((x) => { x.labChoices.push({ ...x.labChoices[0] }); }, /row id W-CH-lab-run appears twice/);
  mut((x) => { x.labChoices = {}; }, /labChoices is not a list/);
});

// Plan 016, unit L8: the words of the move ask:link (W-LK-*), under the document's own key `labLink`: all draft (OL9, the
// owner's alone), checked by W0's rules, written to their own table; every other table and the review sheet unchanged.
import { LAB_LINK_TS_OUT } from './pedagogy-scaffold-wording.mjs';
test('L8: the ask:link rows are 1 draft W-LK-*, outside every other list; their table is rowLine of each; the check refuses a non-draft, a bad id and a repeated id', () => {
  const d = doc();
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: status 'draft').
  assert.deepEqual(d.labLink.map((r) => [r.id, r.status, r.section, r.text]), [['W-LK-ask-link', 'approved', 'W-LK', 'Which of your saved runs shows why?']]);
  for (const list of [d.rows, d.starters, d.companions, d.labStarters, d.labRunCard]) assert.ok(list.every((r) => !r.id.startsWith('W-LK-')));
  const ts = read(LAB_LINK_TS_OUT);
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":')), d.labLink.map(rowLine));
  for (const f of [TS_OUT, STARTERS_TS_OUT, LAB_STARTERS_TS_OUT, LAB_RUN_CARD_TS_OUT, d.sheet]) assert.ok(!read(f).includes('W-LK-'), f);
  assert.equal(build().labLinkTs, ts);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: status 'approved' refused): approved is now allowed (checkRows asks for approvedBy), so withdrawn stands in.
  mut((x) => { const r = x.labLink[0]; r.status = 'withdrawn'; delete r.approvedBy; r.withdrawn = { answer: 'x', note: 'y' }; }, /W-LK-ask-link: an ask:link row is withdrawn/);
  mut((x) => { x.labLink[0].id = 'W-LK-Ask'; }, /row id "W-LK-Ask" is not W-LK-<name>/);
  mut((x) => { x.labLink.push({ ...x.labLink[0] }); }, /row id W-LK-ask-link appears twice/);
  mut((x) => { x.labLink = {}; }, /labLink is not a list/);
});

// Plan 020, unit PW1: the words of the "Prove me wrong" card (W-PW-*), under the document's own key `prove`: the owner's
// heading (approved, holding a word of design rule 4's list, let through only by `ownerWords`) and the evidence heading
// (approved by the owner's "2) approve all", plan 020 "Owner's answers on PA4 and PW1"; was a draft); written to
// their own table; every other table and the review sheet unchanged.
import { PROVE_TS_OUT } from './pedagogy-scaffold-wording.mjs';
test('PW1: the prove rows are W-PW-*, outside every other list; their table is rowLine of each; a forbidden word passes only on an approved prove row whose ownerWords quote it', () => {
  const d = doc();
  assert.deepEqual(d.prove.map((r) => [r.id, r.status, r.section, r.text]), [['W-PW-heading', 'approved', 'W-PW', 'Prove me wrong:'], ['W-PW-evidence-heading', 'approved', 'W-PW', 'Your evidence']]);
  // Plan 020, the owner's "2) approve all" (was: ['W-PW-evidence-heading', 'draft', 'W-PW', 'Your evidence']).
  assert.match(d.prove[1].approvedBy.answer, /approve all/);
  assert.ok(d.prove[0].ownerWords.includes('"Prove me wrong:"'));
  for (const list of [d.rows, d.starters, d.companions, d.labStarters, d.labRunCard, d.labChoices, d.labLink]) assert.ok(list.every((r) => !r.id.startsWith('W-PW-')));
  const ts = read(PROVE_TS_OUT);
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":')), d.prove.map(rowLine));
  for (const f of [TS_OUT, STARTERS_TS_OUT, d.sheet]) assert.ok(!read(f).includes('W-PW-'), f);
  assert.equal(build().proveTs, ts);
  assert.deepEqual(checkTable(d), []);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  mut((x) => { delete x.prove[0].ownerWords; }, /W-PW-heading: forbidden word "wrong" in "Prove me wrong:"/);
  mut((x) => { x.prove[0].ownerWords = 'The owner said something else.'; }, /W-PW-heading: forbidden word "wrong"/);
  mut((x) => { x.prove[1].text = 'Show it is wrong'; x.prove[1].a = '"Show it is wrong"'; }, /W-PW-evidence-heading: forbidden word "wrong"/);
  // Plan 020 (the row approved; was: ownerWords on the draft row as it stood).
  mut((x) => { const r = x.prove[1]; r.status = 'draft'; delete r.approvedBy; r.ownerWords = 'x'; }, /W-PW-evidence-heading: ownerWords on a row that is draft/);
  mut((x) => { x.labLink[0].ownerWords = 'x'; }, /W-LK-ask-link: ownerWords on a row outside the prove list/);
  mut((x) => { const r = x.prove[1]; r.status = 'withdrawn'; delete r.approvedBy; r.withdrawn = { answer: 'x', note: 'y' }; }, /W-PW-evidence-heading: a Prove me wrong row is withdrawn/);
  mut((x) => { x.prove[0].id = 'W-PW-Heading'; }, /row id "W-PW-Heading" is not W-PW-<name>/);
  mut((x) => { x.prove = {}; }, /prove is not a list/);
});

// Plan 020, unit NB1: the notebook's words (W-NB-*), under the document's own key `notebook`: all draft (the owner's
// alone), checked by W0's rules, written to their own table; every other table and the review sheet unchanged.
import { NOTEBOOK_TS_OUT } from './pedagogy-scaffold-wording.mjs';
// The owner's approval, 2026-12-08, verbatim: "go with my claims and runs and the draft for the other two and merge now"
// (was: all four 'draft', the tabs "Claims" and "Runs").
test('NB1: the notebook rows are 4 approved W-NB-*, outside every other list; their table is rowLine of each; the check refuses a withdrawn row, a bad id and a repeated id', () => {
  const d = doc();
  // Plan 020, unit RN1: the run cards' draft rows (W-NB-rc-*) follow the four; their own test is below.
  assert.deepEqual(d.notebook.filter((r) => !r.id.startsWith('W-NB-rc-')).map((r) => [r.id, r.status, r.section, r.text]), [
    // Plan 031 unit N (named edit): the owner's capitals, "My Claims" and "My Runs" (plan 031 "Wording the owner gave";
    // was 'My claims' and 'My runs', themselves once ['draft', 'Claims'] and ['draft', 'Runs']).
    ['W-NB-tab-claims', 'approved', 'W-NB', 'My Claims'],
    ['W-NB-tab-runs', 'approved', 'W-NB', 'My Runs'],
    ['W-NB-expand', 'approved', 'W-NB', 'Open the notebook wide'], // was 'draft'
    ['W-NB-collapse', 'approved', 'W-NB', 'Put the notebook back at the side'], // was 'draft'
    // Plan 031 unit N (named edit): the owner's own words of plan 031, each approved by being the owner's (the plan's list).
    ['W-NB-tab-questions', 'approved', 'W-NB', 'My Questions'],
    ['W-NB-make-claim', 'approved', 'W-NB', 'Make a claim'],
    ['W-NB-make-another', 'approved', 'W-NB', 'Make another claim'],
    ['W-NB-view-claims', 'approved', 'W-NB', 'View my claims'],
    ['W-NB-add-run', 'approved', 'W-NB', 'Add a run that shows it'],
    ['W-NB-investigate', 'approved', 'W-NB', 'Investigate my claim'],
    ['W-NB-post', 'approved', 'W-NB', 'Post My Claim'],
    ['W-NB-posted', 'approved', 'W-NB', 'My Posted Claims'],
    // Plan 031, unit G (named edit, G3): the owner's "I disagree:" (round 12, 2026-12-15).
    ['W-NB-pill-disagree', 'approved', 'W-NB', 'I disagree:'],
    // Plan 031, unit H (named edit, H3): the owner's "card should read "I disagree" too" (iteration 4, 2026-12-15).
    ['W-NB-card-disagree', 'approved', 'W-NB', 'I disagree'],
    ['W-NB-wonder', 'approved', 'W-NB', 'I wonder'],
    ['W-NB-remove', 'approved', 'W-NB', 'Remove'],
    ['W-NB-pick-sign', 'approved', 'W-NB', 'Whom do you agree or disagree with? Pick a sign.'],
    // Plan 031 iteration 2 (named edit): the owner's first-look words.
    ['W-NB-test-claim', 'approved', 'W-NB', 'Test this claim'],
    ['W-NB-dismiss', 'approved', 'W-NB', 'Dismiss'],
    ['W-NB-discarded', 'approved', 'W-NB', 'Discarded'],
    // Plan 031 iteration 3 (named edit): the owner's second-look words.
    ['W-NB-add-subq', 'approved', 'W-NB', 'Add a sub-question'],
    ['W-NB-attach-subq', 'approved', 'W-NB', 'Attach to subquestion'],
    ['W-NB-attach-run', 'approved', 'W-NB', 'Attach a run'],
    ['W-NB-cancel', 'approved', 'W-NB', 'Cancel'],
    ['W-NB-attach', 'approved', 'W-NB', 'Attach'],
  ]);
  for (const r of d.notebook.filter((r) => ['W-NB-expand', 'W-NB-collapse'].includes(r.id))) assert.match(r.approvedBy.answer, /go with my claims and runs and the draft for the other two and merge now/);
  // Plan 031 unit N: the tabs and the new rows cite the owner's plan-031 direction.
  for (const r of d.notebook.filter((r) => !r.id.startsWith('W-NB-rc-') && !['W-NB-expand', 'W-NB-collapse'].includes(r.id))) assert.match(r.approvedBy.answer, /The owner, 2026-12-1[45], verbatim \(plan 031/); // Plan 031, unit G (named edit; was 2026-12-14 only): W-NB-pill-disagree cites round 12 (2026-12-15).
  for (const list of [d.rows, d.starters, d.companions, d.labStarters, d.labRunCard, d.labChoices, d.labLink]) assert.ok(list.every((r) => !r.id.startsWith('W-NB-')));
  const ts = read(NOTEBOOK_TS_OUT);
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":')), d.notebook.map(rowLine));
  for (const f of [TS_OUT, COMMON_TS_OUT, STARTERS_TS_OUT, d.sheet]) assert.ok(!read(f).includes('W-NB-'), f);
  assert.equal(build().notebookTs, ts);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  mut((x) => { const r = x.notebook[0]; r.status = 'withdrawn'; delete r.approvedBy; r.withdrawn = { answer: 'x', note: 'y' }; }, /W-NB-tab-claims: a notebook row is withdrawn/);
  mut((x) => { x.notebook[0].id = 'W-NB-Tab'; }, /row id "W-NB-Tab" is not W-NB-<name>/);
  mut((x) => { x.notebook.push({ ...x.notebook[0] }); }, /row id W-NB-tab-claims appears twice/);
  mut((x) => { x.notebook = {}; }, /notebook is not a list/);
  // A draft row's words must be its draft cell's (was checked on W-NB-tab-claims itself while it was a draft).
  mut((x) => { const r = x.notebook[0]; r.status = 'draft'; delete r.approvedBy; r.text = 'Ideas'; }, /W-NB-tab-claims: text and parts are not what the draft cell holds/);
  mut((x) => { delete x.notebook[0].approvedBy; }, /W-NB-tab-claims: approved with no approvedBy/);
});

// Plan 020, unit CL1: the claim cards' words (W-CL-*), under the document's own key `claimCards`: four approved in the
// owner's own words, the rest draft; checked by W0's rules, written to their own table; every other table and the review
// sheet unchanged.
import { CLAIM_CARDS_TS_OUT } from './pedagogy-scaffold-wording.mjs';
test('CL1: the claim card rows are W-CL-*, all approved (four the owner\'s own words, the rest 2026-12-09); their table is rowLine of each', () => {
  const d = doc();
  // Named edit (the owner, 2026-12-09: "I approve 1-3 so you can continue."): every W-CL row is now approved. Was: four
  // approved (W-CL-claim, -think, -still, -make-claim, the owner's own words) and the other sixteen draft.
  assert.deepEqual(d.claimCards.slice(0, 4).map((r) => [r.id, r.text]), [['W-CL-claim', 'I claim'], ['W-CL-think', 'I think'], ['W-CL-still', 'Still investigating'], ['W-CL-make-claim', 'Make this a Claim']]);
  for (const r of d.claimCards) assert.equal(r.status, 'approved', r.id);
  for (const r of d.claimCards) assert.equal(r.approvedBy.sheet, 'docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md');
  assert.ok(d.claimCards.slice(4).every((r) => /2026-12-09/.test(r.approvedBy.answer)));
  assert.equal(d.claimCards.length, 20);
  for (const list of [d.rows, d.starters, d.companions, d.labStarters, d.labRunCard, d.labChoices, d.labLink, d.notebook]) assert.ok(list.every((r) => !r.id.startsWith('W-CL-')));
  const ts = read(CLAIM_CARDS_TS_OUT);
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":')), d.claimCards.map(rowLine));
  for (const f of [TS_OUT, COMMON_TS_OUT, STARTERS_TS_OUT, d.sheet]) assert.ok(!read(f).includes('W-CL-'), f);
  assert.equal(build().claimCardsTs, ts);
  assert.deepEqual(checkTable(d), []);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  mut((x) => { const r = x.claimCards[4]; r.status = 'withdrawn'; r.withdrawn = { answer: 'x', note: 'y' }; }, /W-CL-edit: a claim card row is withdrawn/);
  mut((x) => { x.claimCards[0].id = 'W-CL-Claim'; }, /row id "W-CL-Claim" is not W-CL-<name>/);
  mut((x) => { x.claimCards = {}; }, /claimCards is not a list/);
  // Named edit (2026-12-09): row 4 is approved now, so the draft-cell check is exercised on it put back to draft. Was:
  // mut((x) => { x.claimCards[4].text = 'Change'; }, ...).
  mut((x) => { const r = x.claimCards[4]; r.status = 'draft'; delete r.approvedBy; r.text = 'Change'; }, /W-CL-edit: text and parts are not what the draft cell holds/);
  mut((x) => { delete x.claimCards[0].approvedBy; }, /W-CL-claim: approved with no approvedBy/);
});

// Plan 021, unit OX9: the words of "Test this" and the new "I think" card it opens (W-CT-*), under the document's own key
// `claimTest` (NOT `claimCards`, whose rows are all approved: a draft there would refuse the cards without drafts=1); all
// five draft; checked by W0's rules, written to their own table; every other table and the review sheet unchanged.
import { CLAIM_TEST_TS_OUT } from './pedagogy-scaffold-wording.mjs';
// Named edit (plan 020, "Owner's decisions review, round 3 (2026-12-09, verbatim)", item W-CT: W-CT-test, W-CT-prompt,
// W-CT-from, W-CT-save and W-CT-cancel approved as drafted; was "five draft W-CT-*", every status 'draft'). The words are
// unchanged; each row now carries an approvedBy naming plan 020's round 3.
test('OX9: the Test this rows are five approved W-CT-* under claimTest (plan 020 round 3); claimCards stays all approved; their table is rowLine of each', () => {
  const d = doc();
  assert.deepEqual(d.claimTest.map((r) => [r.id, r.text, r.status]), [
    ['W-CT-test', 'Test this', 'approved'],
    ['W-CT-prompt', 'Put this idea in your own words', 'approved'],
    ['W-CT-from', 'The card said:', 'approved'],
    ['W-CT-save', 'Save', 'approved'],
    ['W-CT-cancel', 'Cancel', 'approved'],
  ]);
  for (const r of d.claimTest) assert.match(r.approvedBy.answer, /round 3/, r.id);
  for (const r of d.claimCards) assert.equal(r.status, 'approved', r.id);
  for (const list of [d.rows, d.starters, d.companions, d.labStarters, d.labRunCard, d.labChoices, d.labLink, d.notebook, d.claimCards, d.questionWords, d.prove, d.context]) assert.ok(list.every((r) => !r.id.startsWith('W-CT-')));
  const ts = read(CLAIM_TEST_TS_OUT);
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":')), d.claimTest.map(rowLine));
  for (const f of [TS_OUT, COMMON_TS_OUT, STARTERS_TS_OUT, CLAIM_CARDS_TS_OUT, d.sheet]) assert.ok(!read(f).includes('W-CT-'), f);
  assert.equal(build().claimTestTs, ts);
  assert.deepEqual(checkTable(d), []);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  mut((x) => { const r = x.claimTest[0]; r.status = 'withdrawn'; r.withdrawn = { answer: 'x', note: 'y' }; }, /W-CT-test: a Test this row is withdrawn/);
  mut((x) => { x.claimTest[0].id = 'W-CT-Test'; }, /row id "W-CT-Test" is not W-CT-<name>/);
  mut((x) => { x.claimTest = {}; }, /claimTest is not a list/);
  // Named edit (plan 020, round 3, item W-CT approved): the check compares a row's text with its draft cell only while the
  // row is a draft, so this mutation is made on W-CT-test returned to draft (was: on the draft row as it stood).
  mut((x) => { const r = x.claimTest[0]; r.status = 'draft'; delete r.approvedBy; r.text = 'Try this'; }, /W-CT-test: text and parts are not what the draft cell holds/);
  mut((x) => { x.claimTest.push({ ...x.claimCards[0] }); }, /row id W-CL-claim appears twice|is not W-CT-<name>/);
});

// Plan 024, unit CM1: the words of the "Change my mind" panel and the sibling's moves (W-CM-*), under the document's own
// key `changeMyMind`; all draft; one row W-CM-move-<move> per worded move of the closed menu, and none for another move;
// written to their own table; every other table and the review sheet unchanged.
import { CHANGE_MY_MIND_TS_OUT, CHANGE_MY_MIND_WORDED_MOVES } from './pedagogy-scaffold-wording.mjs';
// Plan 024, round 4, CM-Q1 (unit AP4, named edit; was "are draft W-CM-*"): every row is approved as drafted.
test('CM1: the Change my mind rows are W-CM-* under changeMyMind (plan 024 AP4: approved), one per worded move; their table is rowLine of each', () => {
  const d = doc();
  assert.deepEqual(CHANGE_MY_MIND_WORDED_MOVES, ['ask-for-run', 'ask-which', 'not-yet', 'reconsider', 'concede']);
  assert.deepEqual(d.changeMyMind.filter((r) => r.id.startsWith('W-CM-move-')).map((r) => r.id), CHANGE_MY_MIND_WORDED_MOVES.map((m) => `W-CM-move-${m}`));
  for (const r of d.changeMyMind) assert.equal(r.status, 'approved', r.id); // Plan 024, round 4, CM-Q1 (unit AP4, named edit; was 'draft')
  for (const list of [d.rows, d.starters, d.companions, d.labStarters, d.labRunCard, d.labChoices, d.labLink, d.notebook, d.claimCards, d.claimTest, d.questionWords, d.prove, d.context]) assert.ok(list.every((r) => !r.id.startsWith('W-CM-')));
  const ts = read(CHANGE_MY_MIND_TS_OUT);
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":')), d.changeMyMind.map(rowLine));
  for (const f of [TS_OUT, COMMON_TS_OUT, STARTERS_TS_OUT, CLAIM_CARDS_TS_OUT, CLAIM_TEST_TS_OUT, d.sheet]) assert.ok(!read(f).includes('W-CM-'), f);
  assert.equal(build().changeMyMindTs, ts);
  assert.deepEqual(checkTable(d), []);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  mut((x) => { x.changeMyMind = {}; }, /changeMyMind is not a list/);
  mut((x) => { x.changeMyMind[0].id = 'W-CM-Heading'; }, /row id "W-CM-Heading" is not W-CM-<name>/);
  mut((x) => { const r = x.changeMyMind[0]; r.status = 'withdrawn'; r.withdrawn = { answer: 'x', note: 'y' }; }, /W-CM-heading: a Change my mind row is withdrawn/);
  // Plan 024, round 4, CM-Q1 (unit AP4, named edit; was the text changed on the row as it stood, a draft): the draft-cell
  // check is made on the row returned to draft; on the approved row the same change is refused as an unquoted text.
  mut((x) => { const r = x.changeMyMind[1]; r.status = 'draft'; delete r.approvedBy; r.text = 'Show me.'; }, /W-CM-move-ask-for-run: text and parts are not what the draft cell holds/);
  mut((x) => { x.changeMyMind[1].text = 'Show me.'; }, /W-CM-move-ask-for-run: approved text is neither its A or B cell's words nor words its approvedBy answer quotes/);
  mut((x) => { x.changeMyMind = x.changeMyMind.filter((r) => r.id !== 'W-CM-move-concede'); }, /W-CM-move-concede: the move concede has no word row/);
  mut((x) => { x.changeMyMind.push({ ...x.changeMyMind[1], id: 'W-CM-move-close' }); }, /W-CM-move-close: close is not a worded move/);
  mut((x) => { const r = x.changeMyMind[4]; r.a = '"That is wrong."'; r.text = 'That is wrong.'; }, /forbidden word "wrong"/);
});

// Plan 019, unit F3: the words of wildfire's glosses (W4-W-*), under the wildfire document's own key `glosses`: all draft
// (the owner's alone), checked by W0's rules, written to their own table; the wildfire resource table unchanged.
import { WILDFIRE_GLOSS_TS_OUT, renderWildfireGlossTs } from './pedagogy-scaffold-wording.mjs';
// Unit M1 (owner's G2 marks, 2026-12-07; was "7 draft W4-W-*", every status 'draft', and the refusal of an approved gloss
// row /W4-W-drought: a gloss row is approved/). Now all 7 are approved with the chosen cell's words; the B words of
// wind-direction, spark and graph are pinned; the check refuses a withdrawn gloss row, and an approved one whose text is
// neither cell's words.
test('F3: the gloss rows are 7 approved W4-W-* (M1), outside the resource rows; their table is rowLine of each; the check refuses a withdrawn row, words in neither cell, a bad id and a repeated id', () => {
  const d = wdoc();
  // Plan 031, unit G (named edit; was the seven only): + W4-W-tour-graph-tab, the owner's tour-only Graph-tab gloss.
  assert.deepEqual(d.glosses.map((r) => [r.id, r.status, r.section]), ['drought', 'vegetation', 'terrain', 'wind-speed', 'wind-direction', 'spark', 'graph', 'tour-graph-tab'].map((n) => [`W4-W-${n}`, 'approved', 'W4-W']));
  assert.deepEqual(d.glosses.filter((r) => ['W4-W-wind-direction', 'W4-W-spark', 'W4-W-graph'].includes(r.id)).map((r) => r.text), [
    'Rotate the arrow in the compass to set the wind direction.',
    'Each spark you place starts a fire there.',
    'The graph shows the acres burned in each zone as the hours go by.',
  ]);
  for (const r of d.glosses.filter((x) => x.id !== 'W4-W-tour-graph-tab')) assert.match(r.approvedBy.answer, /019-G2-review\.md/);
  assert.match(d.glosses.at(-1).approvedBy.answer, /W3-gloss-wf-graph/);
  assert.ok(d.rows.every((r) => !r.id.startsWith('W4-W-')));
  const ts = read(WILDFIRE_GLOSS_TS_OUT);
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":')), d.glosses.map(rowLine));
  assert.equal(renderWildfireGlossTs(d), ts);
  assert.ok(!read(WILDFIRE_TS_OUT).includes('W4-W-'));
  const mut = (fn, re) => { const x = wdoc(); fn(x); assert.ok(checkWildfireTable(x).some((e) => re.test(e)), String(re)); };
  mut((x) => { const r = x.glosses[0]; r.status = 'withdrawn'; delete r.approvedBy; r.withdrawn = { answer: 'x', note: 'y' }; }, /W4-W-drought: a gloss row is withdrawn/);
  mut((x) => { x.glosses[5].text = 'A spark starts a fire.'; }, /W4-W-spark: an approved gloss row's text is neither its A cell's words nor its B cell's/);
  mut((x) => { delete x.glosses[5].approvedBy; }, /W4-W-spark: approved with no approvedBy/);
  mut((x) => { x.glosses[0].id = 'W4-W-Drought'; }, /row id "W4-W-Drought" is not W4-W-<name>/);
  mut((x) => { x.glosses.push({ ...x.glosses[0] }); }, /row id W4-W-drought appears twice/);
  mut((x) => { x.glosses = {}; }, /glosses is not a list/);
  // Unit M1: a draft gloss row is still held to its draft cell (shown on a copy set back to draft).
  mut((x) => { const r = x.glosses[0]; r.status = 'draft'; delete r.approvedBy; r.text = 'Drought is dry weather.'; }, /W4-W-drought: text and parts are not what the draft cell holds/);
});

// Plan 019, unit G2b (docs/completion/019-G2b.md, fault 6): wildfire's variants of the common picker rows W15-stopped
// and W15-ended-early, under the wildfire document's own key `runLabels`, APPROVED by the owner 2026-12-07
// (docs/completion/019-G2-review.md, "Owner's later answers", item 3); their table and review line are generated; no
// common row's words or status change. (Written first for two drafts in this unit; rewritten on the owner's approval.)
import { WILDFIRE_RUN_LABELS_TS_OUT, renderWildfireRunLabelsSheet, renderWildfireRunLabelsTs } from './pedagogy-scaffold-wording.mjs';
test('G2b: the run-label rows are 2 approved W15-W-* variants of the common W15 rows, with hour wording; table and sheet are generated; the check refuses a withdrawn row, text not its A cell, an unknown variantOf, a second variant and a bad id', () => {
  const d = wdoc();
  assert.deepEqual(d.runLabels.map((r) => [r.id, r.status, r.section, r.variantOf, r.text]), [
    ['W15-W-stopped', 'approved', 'W15-W', 'W15-stopped', 'Run {n}, stopped at hour {h} of {length}: {setup}'],
    ['W15-W-ended-early', 'approved', 'W15-W', 'W15-ended-early', 'Run {n}, ended at hour {h} of {length}: {setup}'],
  ]);
  for (const r of d.runLabels) assert.deepEqual([r.approvedBy.sheet, /Owner's later answers/.test(r.approvedBy.answer)], ['docs/completion/019-G2-review.md', true]);
  const flood = JSON.parse(read(AUTHORED));
  assert.deepEqual(flood.rows.filter((r) => r.id.startsWith('W15-')).map((r) => [r.id, r.status, r.text]), [
    ['W15-stopped', 'approved', 'Run {n}, stopped at day {d} of {length}: {setup}'],
    ['W15-ended-early', 'approved', 'Run {n}, ended at day {d} of {length}: {setup}'],
  ]);
  assert.equal(renderWildfireRunLabelsTs(d), read(WILDFIRE_RUN_LABELS_TS_OUT));
  assert.equal(renderWildfireRunLabelsSheet(d), read(d.runLabelsSheet));
  assert.equal(read(d.runLabelsSheet).split('\n').filter((l) => l.startsWith('| W15-W-')).length, 2);
  assert.ok(!read(WILDFIRE_TS_OUT).includes('W15-W-'));
  const mut = (fn, re) => { const x = wdoc(); fn(x); assert.ok(checkWildfireTable(x).some((e) => re.test(e)), String(re)); };
  mut((x) => { const r = x.runLabels[0]; r.status = 'withdrawn'; delete r.approvedBy; r.withdrawn = { answer: 'x', note: 'y' }; }, /W15-W-stopped: a run-label row is withdrawn/);
  mut((x) => { x.runLabels[0].text = 'Run {n}, hour {h}: {setup}'; }, /W15-W-stopped: an approved run-label row's text is not its A cell's words/);
  mut((x) => { delete x.runLabels[0].approvedBy; }, /W15-W-stopped: approved with no approvedBy/);
  mut((x) => { x.runLabels[0].variantOf = 'W15-nothing'; }, /W15-W-stopped: variantOf "W15-nothing" is not a common row/);
  mut((x) => { x.runLabels[1].variantOf = 'W15-stopped'; }, /W15-W-ended-early: a second variant of W15-stopped/);
  mut((x) => { x.runLabels[0].id = 'W15-W-Stopped'; }, /row id "W15-W-Stopped" is not W15-W-<name>/);
  mut((x) => { x.runLabels = {}; }, /runLabels is not a list/);
});

// Plan 020, unit CX1: the words of the context slides (W-CX-*), under the document's own key `context`: every slide
// title, sentence and control a draft; the central questions are CQ1's (the merge retired W-CX-q-a1 to a5); written to
// their own table; every other table and the review sheet unchanged.
import { CONTEXT_TS_OUT } from './pedagogy-scaffold-wording.mjs';
test('CX1: the context rows are 74 (52 slide and control rows, 22 alt texts; CX2: all approved but one draft and one withdrawn) and no question copy; their table is rowLine of each; the check refuses a question copy, a bad id and a repeated id', () => {
  const d = doc();
  // Plan 019, unit AM2 (named edit; plan 019, "The owner's answers on AM1 (2026-12-11, verbatim)": "find a picture for the risk word"): one
  // DRAFT row added, W-CX-risk-word-alt, the alt text of the risk-word resource card's picture (not a slide). Was 74 and 22.
  assert.equal(d.context.length, 75);
  assert.equal(d.context.filter((r) => r.id.endsWith('-alt')).length, 23);
  // Named edit (plan 020 unit CX2, the owner's review of 2026-12-09): was assert.ok(d.context.every((r) => r.status === 'draft')).
  // Named edit (plan 020 unit AP2, the owner's round 2, 2026-12-09): was [['W-CX-open-3-title', 'withdrawn'], ['W-CX-a2p1-4-alt', 'draft']].
  // Named edit (AM2): + ['W-CX-risk-word-alt', 'draft'].
  // Named edit (unit CG3, plan 020, "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11, verbatim)": "1-4 are okay", item 1 the risk-word picture's alt text): W-CX-risk-word-alt is
  // approved, so it leaves this list. Was [['W-CX-open-3-title', 'withdrawn'], ['W-CX-risk-word-alt', 'draft']].
  assert.deepEqual(d.context.filter((r) => r.status !== 'approved').map((r) => [r.id, r.status]), [['W-CX-open-3-title', 'withdrawn']]);
  // Named edit (AP2): W-CX-a2p1-4-alt is approved by plan 020's round 2, not by the context review sheet; the two loops skip it.
  // Named edit (plan 020 unit FR2, the owner's round 3, 2026-12-09): W-CX-open-2-body's words changed to the F1 sheet's
  // "To explore your question, ..." form, approved by round 3; the two loops skip it too, and it is checked after them.
  // Was: const byRound2 = (r) => r.id === 'W-CX-a2p1-4-alt';
  const byRound2 = (r) => r.id === 'W-CX-a2p1-4-alt' || r.id === 'W-CX-open-2-body';
  // Named edit (unit CG3, plan 020, "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11, verbatim)"): W-CX-risk-word-alt is approved by the owner's "1-4 are okay", not by the context
  // review sheet; the two loops skip it (was: !byRound2(x) only), and it is checked after them.
  const byCG3 = (r) => r.id === 'W-CX-risk-word-alt';
  for (const r of d.context.filter((x) => x.status === 'approved' && !byRound2(x) && !byCG3(x))) assert.equal(r.approvedBy.sheet, 'docs/pedagogy/review/activity-context-flood-2026-12-08.md', r.id);
  for (const r of d.context.filter((x) => x.status === 'approved' && !byRound2(x) && !byCG3(x))) assert.match(r.approvedBy.answer, /Context slides review: changes \(everything not listed is approved as written\)/, r.id);
  const cg3 = d.context.find(byCG3);
  assert.equal(cg3.approvedBy.sheet, 'docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md');
  assert.match(cg3.approvedBy.answer, /"1-4 are okay -- let's leave the graph units as they are for now\."/);
  assert.match(cg3.approvedBy.answer, /item 1 was "the risk-word picture's alt text"/);
  // Named edit (FR2): every row byRound2 picks (was: the one, d.context.find(byRound2)).
  for (const r of d.context.filter(byRound2)) assert.equal(r.approvedBy.sheet, 'docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md', r.id);
  for (const r of d.context.filter(byRound2)) assert.match(r.approvedBy.answer, /untouched items = best guess/, r.id);
  assert.equal(d.context.find((r) => r.id === 'W-CX-open-2-body').text, 'To explore your question, you can change the storm, how wet the ground is at the start, the map, and where levees go.');
  assert.equal(d.context.find((r) => r.id === 'W-CX-a2p1-2-alt').text, d.context.find((r) => r.id === 'W-CX-a2p1-1-alt').text);
  assert.deepEqual(checkTable(d), []);
  for (const list of [d.rows, d.starters, d.companions, d.labStarters, d.labRunCard, d.labChoices, d.labLink, d.questionWords]) assert.ok(list.every((r) => !r.id.startsWith('W-CX-')));
  const ts = read(CONTEXT_TS_OUT);
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":')), d.context.map(rowLine));
  for (const f of [TS_OUT, STARTERS_TS_OUT, d.sheet]) assert.ok(!read(f).includes('W-CX-'), f);
  assert.equal(build().contextTs, ts);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  mut((x) => { x.context.push({ ...x.context[0], id: 'W-CX-q-a1', a: '"Why?"', text: 'Why?' }); }, /W-CX-q-a1: a central question is read from the curriculum's questions member/);
  mut((x) => { x.context[0].id = 'W-CX-Back'; }, /row id "W-CX-Back" is not W-CX-<name>/);
  mut((x) => { x.context.push({ ...x.context[0] }); }, /row id W-CX-back appears twice/);
  // Named edit (CX2): was x.context[5] (now approved, whose text is the owner's); the check is on the one draft row.
  // Named edit (AP2): the row is approved now; made a draft again here so the draft-cell check still has a row to refuse.
  mut((x) => { const r = x.context.find((r) => r.id === 'W-CX-a2p1-4-alt'); r.status = 'draft'; delete r.approvedBy; r.text = 'Rivers, people'; }, /text and parts are not what the draft cell holds/);
  mut((x) => { x.context = {}; }, /context is not a list/);
  // CX2: a withdrawn context row is allowed (with its reason); approved-reuse is not.
  mut((x) => { delete x.context.find((r) => r.id === 'W-CX-open-3-title').withdrawn; }, /W-CX-open-3-title: withdrawn with no answer and note/);
  mut((x) => { x.context[0].status = 'approved-reuse'; delete x.context[0].approvedBy; }, /W-CX-back: a context row is approved-reuse/);
});

// Plan 020, unit RN1 (docs/completion/020-RN1.md): the run cards' and the wide Runs tab's words, rows W-NB-rc-*, under
// the notebook's key (so the generator is unchanged): all drafts, each its draft cell's words, citing the owner's
// words; in the notebook's table and in no other.
test('RN1: the run-card rows are 37 W-NB-rc-* (approved 2026-12-09), after the four notebook rows, in the notebook table only', () => {
  const d = doc();
  const rc = d.notebook.filter((r) => r.id.startsWith('W-NB-rc-'));
  assert.equal(rc.length, 37);
  assert.deepEqual(d.notebook.slice(0, 4).map((r) => r.id), ['W-NB-tab-claims', 'W-NB-tab-runs', 'W-NB-expand', 'W-NB-collapse']);
  for (const r of rc) {
    // Named edit (the owner, 2026-12-09: "I approve 1-3 so you can continue."): was assert.equal(r.status, 'draft', r.id).
    assert.equal(r.status, 'approved', r.id);
    assert.match(r.approvedBy.answer, /2026-12-09/, r.id);
    assert.equal(r.section, 'W-NB', r.id);
    assert.equal(r.a, `"${r.text}"`, r.id);
    assert.match(r.source, /The owner, 2026-12-08, verbatim/, r.id);
  }
  const ts = read(NOTEBOOK_TS_OUT);
  for (const r of rc) assert.ok(ts.includes(rowLine(r)), r.id);
  for (const f of [TS_OUT, STARTERS_TS_OUT, d.sheet]) assert.ok(!read(f).includes('W-NB-rc-'), f);
  assert.deepEqual(checkTable(d), []);
});

// Plan 020, unit WF2 (docs/completion/020-WF2.md): WF1's drafts D1-D3, the causal engine's words for rows 2, 3 and 4 on
// the wind page (a2p4), under the wildfire document's own key `engineDrafts`: three drafts, their table and review line
// generated, no other table changed, and the engine's own word rules checked (140 characters; amendment 47 on row 2).
import { WILDFIRE_ENGINE_DRAFTS_TS_OUT, renderWildfireEngineDraftsSheet, renderWildfireEngineDraftsTs } from './pedagogy-scaffold-wording.mjs';
// Named edits (plan 020 unit AP2, the owner's round 2, 2026-12-09): the three rows are approved (D2 in the owner's words);
// the check now refuses a status other than draft or approved, and an approved text neither the A cell's nor quoted.
test('WF2: the engine draft rows are 3 W-EN-W-* rows (D1-D3; AP2: approved), outside every other list; table and sheet generated; the check refuses a withdrawn row, an unquoted approved text, a long sentence, amendment 47 words on row 2, an unknown row and a bad id', () => {
  const d = wdoc();
  assert.deepEqual(d.engineDrafts.map((r) => [r.id, r.status, r.section, r.row, r.stands, r.text]), [
    ['W-EN-W-row2-tell-a2p4', 'approved', 'W-EN-W', 2, 'WORDS.row2.nameGapTell.a2p4', 'Both runs had the same wind, so nothing about the wind could make the fires differ.'],
    ['W-EN-W-row3-ask-runs', 'approved', 'W-EN-W', 3, 'WORDS.row3.compareAsk', 'These two runs differ in more than one way. What do you think changed the fire?'],
    ['W-EN-W-row4-ask-runs', 'approved', 'W-EN-W', 4, 'WORDS.row4.ask', "How does this graph differ from your last run's? What does that tell you about the wind?"],
    // Plan 020, round 3, WF-a2p4 (named edit; docs/completion/020-SM1.md; was the three rows above only): unit SM1's
    // run-worded row-2 ask, a draft for the owner; the approvedBy and sheet-count checks below read the approved rows.
    // Plan 024, round 4, WF-a2p4 (unit AP4, named edit; was 'draft'): approved, draft A as drafted.
    ['W-EN-W-row2-ask-a2p4', 'approved', 'W-EN-W', 2, 'WORDS.row2.nameGapAsk', 'Take a look at how each run was set up. What do you notice?'],
    // Plan 020, "The owner approves building WF4's recommended package (2026-12-11)" (unit WF5, named edit;
    // docs/completion/020-WF5.md; was the four rows above only): WF5's run-worded row-5 ask, a draft for the owner.
    // Plan 020, "The owner approves row 5's runs wording on a2p4 (2026-12-11, verbatim)" (unit WF6, named edit; was
    // 'draft'): approved, draft A as drafted ("A is good, yes.").
    ['W-EN-W-row5-ask-a2p4', 'approved', 'W-EN-W', 5, 'WORDS.row5.ask', 'Look at how each run burned. Does this change what you think?'],
  ]);
  // Plan 020 WF6 (added): its approvedBy names plan 020 and quotes the owner's answer.
  assert.equal(d.engineDrafts[4].approvedBy.sheet, 'docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md');
  assert.match(d.engineDrafts[4].approvedBy.answer, /"A is good, yes\."/);
  // Plan 024, round 4, WF-a2p4 (unit AP4, named edit; was assert.equal(d.engineDrafts[3].approvedBy, undefined)): its
  // approvedBy names plan 024 and quotes the round-4 answer (the plan 020 sheet check below is for the first three).
  assert.equal(d.engineDrafts[3].approvedBy.sheet, 'docs/plans/2026-12-09-024-feat-change-my-mind-replaces-prove-plan.md');
  assert.match(d.engineDrafts[3].approvedBy.answer, /"Decisions review: answers \(untouched items = best guess\)"/);
  // Plan 020, round 3, WF-a2p4 (named edit; was "for (const r of d.engineDrafts)"): the approved rows.
  // Plan 024, round 4, WF-a2p4 (unit AP4, named edit; was every approved row): the first three, approved under plan 020.
  for (const r of d.engineDrafts.filter((x) => x.status === 'approved').slice(0, 3)) assert.equal(r.approvedBy.sheet, 'docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md', r.id);
  assert.ok(d.engineDrafts[1].approvedBy.answer.includes('W-wf-D2: CHANGED to "Change"'));
  assert.equal(renderWildfireEngineDraftsTs(d), read(WILDFIRE_ENGINE_DRAFTS_TS_OUT));
  assert.equal(renderWildfireEngineDraftsSheet(d), read(d.engineDraftsSheet));
  // Plan 020, round 3, WF-a2p4 (named edit; was 3): the sheet lists SM1's draft row too.
  // Plan 020, unit WF5 (named edit; was 4): and WF5's draft row 5.
  assert.equal(read(d.engineDraftsSheet).split('\n').filter((l) => l.startsWith('| W-EN-W-')).length, 5);
  for (const f of [WILDFIRE_TS_OUT, WILDFIRE_RUN_LABELS_TS_OUT]) assert.ok(!read(f).includes('W-EN-W-'));
  for (const list of [d.rows, d.glosses, d.runLabels]) assert.ok(list.every((r) => !r.id.startsWith('W-EN-W-')));
  assert.deepEqual(checkWildfireTable(d), []);
  const mut = (fn, re) => { const x = wdoc(); fn(x); assert.ok(checkWildfireTable(x).some((e) => re.test(e)), String(re)); };
  // Named edit (AP2): was "an approved row is refused".
  mut((x) => { const r = x.engineDrafts[0]; r.status = 'withdrawn'; delete r.approvedBy; r.withdrawn = { answer: 'a', note: 'n' }; }, /W-EN-W-row2-tell-a2p4: an engine draft row is withdrawn/);
  mut((x) => { x.engineDrafts[1].text = 'These two runs differ.'; }, /W-EN-W-row3-ask-runs: approved text is neither its A cell's words nor words its approvedBy answer quotes/);
  mut((x) => { const r = x.engineDrafts[1]; r.text = 'x'.repeat(141); r.a = `"${r.text}"`; }, /W-EN-W-row3-ask-runs: 141 characters/);
  mut((x) => { const r = x.engineDrafts[0]; r.text = 'Both runs had the same wind, so you can compare the sparks.'; r.a = `"${r.text}"`; }, /"compare" in a row-2 sentence/);
  // Plan 020, unit WF5 (named edit; was row = 5 and /row 5 is not 2, 3 or 4/): row 5 is now allowed (WF5's draft).
  mut((x) => { x.engineDrafts[2].row = 6; }, /W-EN-W-row4-ask-runs: row 6 is not 2, 3, 4 or 5/);
  mut((x) => { x.engineDrafts[2].stands = 'row4'; }, /W-EN-W-row4-ask-runs: stands does not name/);
  mut((x) => { x.engineDrafts[0].id = 'W-EN-W-Row2'; }, /row id "W-EN-W-Row2" is not W-EN-W-<name>/);
  // Named edit (AP2): the row made a draft again, so the draft-cell check has a row to refuse.
  mut((x) => { const r = x.engineDrafts[0]; r.status = 'draft'; delete r.approvedBy; r.text = 'other words'; }, /W-EN-W-row2-tell-a2p4: text and parts are not what the draft cell holds/);
  mut((x) => { x.engineDrafts = {}; }, /engineDrafts is not a list/);
});

// Plan 023, unit EC8: the Evolution Readiness wording (a document of its own; flood's tests above are unchanged).
const evoW = await import('./pedagogy-scaffold-wording.mjs');
const evoDoc = () => JSON.parse(read(evoW.EVO_AUTHORED));
// Plan 028, unit AP: the wording rows the owner approved and unit AP marked (docs/completion/028-AP-approved.json,
// written by scripts/er-028-approved-set.mjs; `storeRow` of every applied row), plus plan 026's W16-film-time.
const EVO_APPROVED_WORDING = (() => {
  const ap = JSON.parse(read('docs/completion/028-AP-approved.json'));
  const ids = new Set(evoW.EVO_LISTS.flatMap(([key]) => evoDoc()[key]).map((r) => r.id));
  // Plan 028, unit AP2 (named edit; was round 1's rows only): + the wording rows marked from the owner's round-2 answers
  // (docs/completion/028-AP2-approved.json), each once.
  const ap2 = JSON.parse(read('docs/completion/028-AP2-approved.json'));
  // Plan 028, unit AP2-approve (named edit; was rounds 1 and 2): + round 3, the owner's chat approval of 2026-12-11
  // (docs/completion/028-AP3-approved.json: W-CX-a3-1-alt).
  const ap3 = JSON.parse(read('docs/completion/028-AP3-approved.json'));
  // Plan 031, unit G (named edit; was rounds 1 to 3): + the sixteen tour-gloss rows W4-E-tour-* marked in
  // docs/completion/031-G.md (the owner's round-12 edits, 2026-12-15).
  const g031 = [...read('docs/completion/031-G.md').matchAll(/^- row (W4-E-tour-[a-z-]+): /gm)].map((m) => m[1]).filter((id) => ids.has(id));
  // Plan 031, unit R (named edit; was rounds 1 to 3 and g031): + W-Q-E-tour-mountains, the owner's chat approval of
  // 2026-12-15 ("1) approve"), marked in docs/completion/031-R.md.
  const r031 = [...read('docs/completion/031-R.md').matchAll(/^- row (W-Q-E-[a-z-]+): /gm)].map((m) => m[1]).filter((id) => ids.has(id));
  return [...new Set(['W16-film-time', ...ap.rows.filter((r) => r.apply === true && ids.has(r.storeRow)).map((r) => r.storeRow), ...ap2.rows.filter((r) => r.apply === true && ids.has(r.storeRow)).map((r) => r.storeRow), ...ap3.rows.filter((r) => r.apply === true && ids.has(r.storeRow)).map((r) => r.storeRow), ...g031, ...r031])];
})();

test('EC8: the Evolution Readiness wording passes its checks, is PROPOSED with every row a draft, and its four outputs are what the generator writes (twice, identical bytes)', () => {
  const d = evoDoc();
  assert.deepEqual(evoW.checkEvoTable(d), []);
  assert.equal(d.status, 'PROPOSED');
  const rows = evoW.EVO_LISTS.flatMap(([key]) => d[key]);
  assert.ok(rows.length > 90);
  // Plan 026, unit S2 (was: every row a draft and no `approvedBy` anywhere): the one row the owner has approved
  // carries the owner's mark (evoOwnerApproval); every other row is a draft with no `approvedBy`.
  // Plan 028, unit AP (was: the one row W16-film-time): every row of EVO_APPROVED_WORDING (76 rows: W15, W16, W-PW,
  // W-ST, W-CQ, the five deck controls and the thirteen alt texts carried from approved pictures) carries the owner's mark.
  // Plan 028, unit AP2 (named edit; was 76): every row but one, the draft alt text of slide a3-1's new photo.
  // Plan 028, unit AP2-approve (named edit; was "every row but one" with the one row ['W-CX-a3-1-alt'], rows.length - 1):
  // the owner approved that alt text on 2026-12-11 ("I approve the alt text and page tours."), so every row is approved.
  assert.equal(EVO_APPROVED_WORDING.length, rows.length);
  assert.deepEqual(rows.filter((r) => !EVO_APPROVED_WORDING.includes(r.id)).map((r) => r.id), []);
  for (const r of rows) {
    if (EVO_APPROVED_WORDING.includes(r.id)) { assert.equal(r.status, 'approved', r.id); assert.equal(evoW.evoOwnerApproval(r), null); }
    else { assert.equal(r.status, 'draft', r.id); assert.equal(r.approvedBy, undefined, r.id); }
  }
  const a = evoW.buildEvo();
  const b = evoW.buildEvo();
  for (const k of ['ts', 'contextTs', 'sheet', 'contextSheet']) assert.equal(a[k], b[k], k);
  for (const [f, t] of evoW.evoOutputs(a)) assert.equal(read(f), t, f);
  assert.deepEqual(evoW.checkEvoCommitted(), []);
  assert.deepEqual(evoW.evoOutputs(a).map(([f]) => f), [
    'packages/contracts/src/statements/scaffold-words-evo.ts',
    'apps/activity/src/curricula/evolution-readiness/context.ts',
    'docs/pedagogy/review/scaffold-wording-evo.md',
    'docs/pedagogy/review/activity-context-evo.md',
  ]);
});

test('EC8: every student-facing string is within 25 words and 118 characters; the sheets leave the owner\'s cells blank', () => {
  const d = evoDoc();
  const strings = evoW.evoStrings(d);
  assert.equal(strings.length, evoW.EVO_LISTS.reduce((n, [key]) => n + d[key].length, 0));
  for (const s of strings) assert.ok(s.trim().split(/\s+/).length <= 25 && s.length <= 118, s);
  const { sheet, contextSheet } = evoW.buildEvo();
  const lines = sheet.split('\n').filter((l) => /^\| W/.test(l));
  assert.equal(lines.length, strings.length);
  // Plan 026, unit S2 (was: every line ends '| draft | |'): the rows the owner has approved, by id; every other row
  // is a draft, and every row's last cell (the owner's) is blank.
  // Plan 028, unit AP (was: ['W16-film-time']): the rows unit AP marked as well.
  const APPROVED = EVO_APPROVED_WORDING;
  for (const l of lines) assert.ok(l.endsWith(APPROVED.some((id) => l.startsWith(`| ${id} |`)) ? '| approved | |' : '| draft | |'), l.slice(0, 40));
  assert.deepEqual(evoW.EVO_LISTS.flatMap(([key]) => d[key]).filter((r) => r.status !== 'draft').map((r) => r.id).sort(), [...APPROVED].sort());
  const slides = d.contextDecks.reduce((n, deck) => n + deck.slides.length, 0);
  assert.equal(contextSheet.split('\n').filter((l) => l === '- **Owner:**').length, slides);
  assert.equal(/approved by|APPROVED/.test(sheet + contextSheet), false);
});

// Plan 028, unit SQ (was: five decks er-i1 … er-i4 and er-open): one deck per real activity, on its first model page.
test('EC8: one deck per real activity, on its first model page, re-openable on all of them', () => {
  const d = evoDoc();
  assert.deepEqual(d.contextDecks.map((x) => [x.id, x.kind, x.page, x.question]), [
    ['er-a1', 'activity', 'a1p3', 'a1'], ['er-a2', 'activity', 'a2p2', 'a2'], ['er-a3', 'activity', 'a3p2', 'a3'], ['er-a4', 'activity', 'a4p2', 'a4'],
    ['er-a5', 'activity', 'a5p2', 'a5'], ['er-a6', 'activity', 'a6p2', 'a6'], ['er-a7', 'activity', 'a7p3', 'a7'], ['er-a8', 'activity', 'a8p4', 'a8'],
    ['er-a9', 'activity', 'a9p4', 'a9'], ['er-a10', 'activity', 'a10p5', 'a10'],
  ]);
  assert.deepEqual(d.contextDecks.at(-1).reopenOn, ['a10p5', 'a10p8', 'a10p9']);
});

test('EC8: the check refuses an approved row, a row over the reading bar, a forbidden word, a missing chip, a missing or misplaced deck, and an unknown slide row', () => {
  const bad = (f) => { const d = evoDoc(); f(d); return evoW.checkEvoTable(d).join('\n'); };
  assert.match(bad((d) => { d.status = 'APPROVED'; }), /not PROPOSED/);
  // Plan 026, unit S2 (was: any approved row refused, /status "approved" is not draft/): an approved row is refused
  // unless it carries the owner's mark: a sheet under docs/completion/ that exists and names the row.
  const sheet = 'docs/completion/026-OWNER-ANSWERS-2026-12-10.md';
  const approve = (by) => (d) => { d.starters[0].status = 'approved'; d.starters[0].approvedBy = by; };
  assert.match(bad(approve({ sheet: 'x', answer: 'y' })), /W-ST-legend: status "approved" without the owner's mark: its sheet "x" is not a file of docs\/completion\//);
  assert.match(bad(approve({ sheet: '../outside.md', answer: 'row W-ST-legend: a' })), /is not a file of docs\/completion\//);
  assert.match(bad(approve({ sheet, answer: 'choice a' })), /W-ST-legend: status "approved" without the owner's mark: its answer does not name "row W-ST-legend:"/);
  assert.match(bad(approve({ sheet: 'docs/completion/no-such-sheet.md', answer: 'row W-ST-legend: a' })), /its sheet docs\/completion\/no-such-sheet.md is not there/);
  // The real sheet names row W16-film-time only: it approves no other row.
  assert.match(bad(approve({ sheet, answer: 'row W-ST-legend: a' })), /its sheet docs\/completion\/026-OWNER-ANSWERS-2026-12-10.md does not name "row W-ST-legend:"/);
  // Plan 028, unit AP (was: starters[0] set approved with no approvedBy; W-ST-legend now carries the owner's mark): a
  // draft row set approved with no approvedBy.
  // Plan 028, unit AP2-approve (named edit; was `d.context.find((r) => r.status === 'draft')`, W-CX-a3-1-alt, the last
  // draft row): no row is a draft now, so a row's mark is taken off and its status set approved.
  assert.match(bad((d) => { const r = d.context.find((x) => x.id === 'W-CX-a3-1-alt'); delete r.approvedBy; r.status = 'approved'; }), /approved with no approvedBy|without the owner's mark: no approvedBy/);
  assert.match(bad((d) => { d.starters[0].status = 'approved-reuse'; }), /W-ST-legend: status "approved-reuse" is not draft/);
  assert.equal(evoW.evoOwnerApproval(evoDoc().rows.find((r) => r.id === 'W16-film-time')), null);
  assert.match(bad((d) => { const t = Array(27).fill('word').join(' '); d.context[5].text = t; d.context[5].a = `"${t}"`; }), /reading bar \(plan 023 D9\): 27 words/);
  assert.match(bad((d) => { const t = `${'a'.repeat(119)}`; d.prove[1].text = t; d.prove[1].a = `"${t}"`; }), /119 characters/);
  assert.match(bad((d) => { d.prove[0].text = 'Prove me wrong:'; d.prove[0].a = '"Prove me wrong:"'; }), /forbidden word "wrong"/);
  assert.match(bad((d) => { d.questionWords = d.questionWords.filter((r) => r.id !== 'W-CQ-vars-foxes'); }), /chip rows/);
  // Plan 028 SQ (was /0 open decks/ and "is not i3's first page"): a missing activity deck, a misplaced one, two open decks.
  assert.match(bad((d) => { d.contextDecks.pop(); }), /0 decks for activity a10; want one/);
  assert.match(bad((d) => { d.contextDecks[2].page = 'a7p1'; }), /is not a3's first page/);
  assert.match(bad((d) => { d.contextDecks.push({ ...d.contextDecks[9], id: 'o1', kind: 'open', question: null, page: 'a10p8', reopenOn: [] }, { ...d.contextDecks[9], id: 'o2', kind: 'open', question: null, page: 'a10p9', reopenOn: [] }); }), /2 open decks; want at most one/);
  assert.match(bad((d) => { d.contextDecks[0].slides[0].sentences.push('W-CX-nope'); }), /W-CX-nope is not a context row/);
  assert.match(bad((d) => { d.contextDecks[0].slides.pop(); }), /is shown by no slide/);
  // Plan 028, unit PIC: a slide's picture is a model still on disk under /context/evolution-readiness/, with its own
  // alt row and no needsPicture; a slide without one names what it needs.
  // Plan 028 SQ: slide a1-2 (deck 0, slide 1) holds a model still; slide a1-1 (slide 0) one public-domain photo.
  assert.match(bad((d) => { d.contextDecks[0].slides[1].picture.source = 'clip'; }), /picture source "clip" is neither "model"/);
  assert.match(bad((d) => { d.contextDecks[0].slides[1].picture.source = 'open'; }), /i1-1.jpg is said to be open but is not a prepared photo/);
  assert.match(bad((d) => { d.contextDecks[0].slides[0].picture.source = 'model'; }), /i1-1-photo.jpg is a photo, not a still of the model/);
  assert.match(bad((d) => { d.contextDecks[0].slides[0].picture.images.push('/context/evolution-readiness/i1-1.jpg'); d.contextDecks[0].slides[0].picture.imageSources = ['open', 'model']; }), /an open photo stands alone on its slide/);
  assert.match(bad((d) => { d.contextDecks[0].slides[0].picture.credit = 'Photo: USDA'; }), /a credit on a picture that needs none/);
  assert.match(bad((d) => { d.contextDecks[0].slides[1].picture.imageSources = ['open']; }), /imageSources \["open"\] is not one source/);
  assert.equal(bad((d) => { d.contextDecks[0].slides[1].picture.imageSources = ['model']; }), '');
  assert.match(bad((d) => { d.contextDecks[0].slides[1].picture.images = ['/context/evolution-readiness/no-such.jpg']; }), /no-such.jpg is not in apps\/activity\/public/);
  assert.match(bad((d) => { d.contextDecks[0].slides[1].picture.images = ['/context/flood/model-gauges.jpg']; }), /is not \/context\/evolution-readiness\/<name>.jpg/);
  assert.match(bad((d) => { d.contextDecks[0].slides[1].needsPicture = 'x'; }), /a picture is held, so no needsPicture/);
  assert.match(bad((d) => { d.contextDecks[0].slides[1].alt = 'W-CX-a1-3-alt'; }), /alt "W-CX-a1-3-alt" is not W-CX-a1-2-alt/);
  assert.match(bad((d) => { const s = d.contextDecks[0].slides[1]; s.picture = null; delete s.alt; }), /no picture and no needsPicture/);
  // Plan 028, unit AP (was: d.rows[0], W15-stopped, now approved: the draft-cell rule is for drafts): a draft row.
  // Plan 028, unit AP2 (named edit; was a draft row of `rows`, none left): the one draft row, W-CX-a3-1-alt.
  // Plan 028, unit AP2-approve (named edit; was `[...d.rows, ...d.context].find((r) => r.status === 'draft')`, W-CX-a3-1-alt,
  // the last draft row): none is a draft now, so the test turns one approved row back into a draft with other words.
  assert.match(bad((d) => { const r = d.context.find((x) => x.id === 'W-CX-a3-1-alt'); r.status = 'draft'; delete r.approvedBy; r.text = 'Something else'; }), /text and parts are not what the draft cell holds/);
});

test('EC8: flood\'s, wildfire\'s and the common outputs are not among the Evolution Readiness outputs, and build() still returns flood\'s', () => {
  const evoFiles = evoW.evoOutputs(evoW.buildEvo()).map(([f]) => f);
  for (const f of [TS_OUT, COMMON_TS_OUT, STARTERS_TS_OUT, doc().sheet]) assert.equal(evoFiles.includes(f), false, f);
  assert.equal(build().ts, read(TS_OUT));
});

// Plan 020, unit AP2 (docs/completion/020-AP2.md): the owner's decisions review, round 2 (2026-12-09, verbatim, plan
// 020's last section). W-CQ-earlier approved; the place of "On: <question>" (W-CL-on under an earlier question, plan 021
// OX2) confirmed, recorded on W-CL-on's placesConfirmed; the check refuses a confirmed place on a non-approved row or
// without its source.
test('AP2: W-CQ-earlier approved and W-CL-on carries its confirmed place "On: <question>"; the check refuses a bad placesConfirmed', () => {
  const d = doc();
  const earlier = d.questionWords.find((r) => r.id === 'W-CQ-earlier');
  assert.equal(earlier.status, 'approved');
  assert.equal(earlier.text, 'Earlier questions');
  assert.equal(earlier.approvedBy.sheet, 'docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md');
  assert.match(earlier.approvedBy.answer, /untouched items = best guess/);
  const on = d.claimCards.find((r) => r.id === 'W-CL-on');
  assert.equal(on.status, 'approved');
  assert.equal(on.placesConfirmed.length, 1);
  assert.match(on.placesConfirmed[0].place, /On: <question>/);
  assert.equal(on.placesConfirmed[0].date, '2026-12-09');
  assert.deepEqual(checkTable(d), []);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  mut((x) => { delete x.claimCards.find((r) => r.id === 'W-CL-on').placesConfirmed[0].source; }, /W-CL-on: a confirmed place with no source/);
  mut((x) => { x.claimCards.find((r) => r.id === 'W-CL-on').placesConfirmed = []; }, /W-CL-on: placesConfirmed is not a non-empty list/);
  mut((x) => { const r = x.questionWords.find((y) => y.id === 'W-CQ-save'); r.placesConfirmed = on.placesConfirmed; }, /W-CQ-save: placesConfirmed on a row that is approved-reuse/);
});

// Plan 020, unit FR2: the framing lines (W-FR-*), under the document's own key `framing` (round 3, the F1 sheet
// docs/pedagogy/review/framing-flood-2026-12-09.md): 29 rows, 27 approved and the two the best guess drops withdrawn;
// every approved row's text is its A or B cell's words, but a2p1's frame, which is the owner's combined text quoted in
// its approvedBy answer; written to their own table; every other table and the review sheet unchanged.
import { FRAMING_TS_OUT } from './pedagogy-scaffold-wording.mjs';
// Plan 031, unit S (S1; named edit; was "29 W-FR-* ... (27 approved" and `length, 29`): + W-FR-a1p7-aff-graph, the owner's
// own sentence for the a1p7 Graph-tab caption (chat, 2026-12-15, answer 4), approved by those words (docs/completion/031-S.md).
test('FR2: the framing rows are 30 W-FR-* under framing (28 approved, 2 withdrawn); a2p1\'s frame is the owner\'s text; their table is rowLine of each; the check refuses unapproved words', () => {
  const d = doc();
  assert.equal(d.framing.length, 30);
  const S1 = d.framing.find((x) => x.id === 'W-FR-a1p7-aff-graph');
  assert.equal(S1.text, 'The graph shows the number of acres of land submerged during a flood.');
  assert.equal(S1.approvedBy.sheet, 'docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md');
  assert.ok(S1.approvedBy.answer.includes('4) Use "The graph shows the number of acres of land submerged during a flood."'));
  assert.deepEqual(d.framing.filter((r) => r.status !== 'approved').map((r) => [r.id, r.status]), [['W-FR-a1p7-aff-4', 'withdrawn'], ['W-FR-a3p4-aff-2', 'withdrawn']]);
  const PLAN = 'docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md';
  // Plan 031 iteration 2, I2-T1 (named edit): five rows lost their lead-in "To find out, " / "To look closer, " by the
  // owner's edit of 2026-12-14; their approvedBy names plan 031 and quotes the old and the new words.
  const I2T1 = { 'W-FR-a1p7-aff-1': 'Start the storm and watch the map as the water spreads.', 'W-FR-a1p7-aff-3': 'The Maps tab shows the land in other ways.', 'W-FR-a2p1-aff-1': 'You can change how hard it rains and how long the storm lasts.', 'W-FR-a2p6-aff-1': 'You can change how full of water the ground and river are before the storm.', 'W-FR-a5p2-aff-1': 'Try the new Extreme rain and Very Long storm settings.' };
  // Plan 031 iteration 3, I3-T3 (named edit): W-FR-a1p7-aff-2 lost its clause "To look again, " by the owner's edit.
  const I3T3 = { 'W-FR-a1p7-aff-2': 'Drag the time slider to any moment of the flood.' };
  for (const [id, words] of Object.entries(I3T3)) {
    const r = d.framing.find((x) => x.id === id);
    assert.equal(r.text, words, id);
    assert.ok(r.approvedBy.answer.includes('I3-T3') && r.approvedBy.answer.includes(`Now: "${words}"`) && r.approvedBy.answer.includes('Was: "To look again, '), id);
  }
  for (const r of d.framing.filter((x) => x.status === 'approved' && !Object.hasOwn(I2T1, x.id) && !Object.hasOwn(I3T3, x.id) && x.id !== 'W-FR-a1p7-aff-graph')) {
    assert.equal(r.approvedBy.sheet, PLAN, r.id);
    assert.match(r.approvedBy.answer, /untouched items = best guess/, r.id);
  }
  for (const [id, words] of Object.entries(I2T1)) {
    const r = d.framing.find((x) => x.id === id);
    assert.equal(r.text, words, id);
    assert.equal(r.approvedBy.sheet, 'docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md', id);
    assert.ok(r.approvedBy.answer.includes('I2-T1') && r.approvedBy.answer.includes(`Now: "${words}"`) && /Was: "To (find out|look closer), /.test(r.approvedBy.answer), id);
    assert.ok(!/^To (find out|look closer),/.test(r.text), id);
  }
  const text = (id) => d.framing.find((r) => r.id === id).text;
  assert.equal(text('W-FR-a2p1-frame'), 'Every storm is different. What changes how big the flood gets?');
  assert.ok(d.framing.find((r) => r.id === 'W-FR-a2p1-frame').approvedBy.answer.includes('"Every storm is different. What changes how big the flood gets?"'));
  assert.equal(text('W-FR-a1p7-frame'), 'Look closely at the places that flood and the places that stay dry. How are they different?');
  // Plan 031 iteration 2, I2-T1 (named edit; was 'To find out, you can change ...').
  assert.equal(text('W-FR-a2p6-aff-1'), 'You can change how full of water the ground and river are before the storm.');
  // Every line's words are in the F1 sheet, quoted (whitespace folded: the sheet wraps), but the owner's combined text.
  const sheet = read('docs/pedagogy/review/framing-flood-2026-12-09.md').replace(/\s+/g, ' ');
  // Plan 031 I2-T1 (named edit): the five edited rows' words are the sheet's without the lead-in.
  // Plan 031, unit S (named edit; was without the W-FR-a1p7-aff-graph exception): that row is the owner's own sentence from chat, not the F1 sheet's.
  for (const r of d.framing.filter((x) => x.id !== 'W-FR-a2p1-frame' && x.id !== 'W-FR-a1p7-aff-graph' && !Object.hasOwn(I2T1, x.id) && !Object.hasOwn(I3T3, x.id))) assert.ok(sheet.includes(`"${r.text}"`), r.id);
  for (const id of Object.keys(I2T1)) assert.ok(/"To (find out|look closer), /.test(sheet), id);
  assert.deepEqual(checkTable(d), []);
  for (const list of [d.rows, d.starters, d.companions, d.labStarters, d.labRunCard, d.labChoices, d.labLink, d.notebook, d.claimCards, d.questionWords, d.prove, d.context, d.claimTest]) assert.ok(list.every((r) => !r.id.startsWith('W-FR-')));
  const ts = read(FRAMING_TS_OUT);
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":')), d.framing.map(rowLine));
  for (const f of [TS_OUT, COMMON_TS_OUT, STARTERS_TS_OUT, CONTEXT_TS_OUT, d.sheet]) assert.ok(!read(f).includes('W-FR-'), f);
  assert.equal(build().framingTs, ts);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  mut((x) => { x.framing[0].text = 'Where does the water go?'; }, /W-FR-a1p7-frame: approved text is neither its A or B cell's words nor words its approvedBy answer quotes/);
  mut((x) => { const r = x.framing.find((y) => y.id === 'W-FR-a2p1-frame'); r.approvedBy.answer = 'untouched items = best guess'; }, /W-FR-a2p1-frame: approved text is neither/);
  mut((x) => { x.framing[0].id = 'W-FR-A1p7'; }, /row id "W-FR-A1p7" is not W-FR-<name>/);
  mut((x) => { x.framing = {}; }, /framing is not a list/);
  mut((x) => { x.framing.push({ ...x.framing[0] }); }, /row id W-FR-a1p7-frame appears twice/);
  mut((x) => { const r = x.framing[0]; r.status = 'approved-reuse'; delete r.approvedBy; }, /W-FR-a1p7-frame: a framing row is approved-reuse/);
  mut((x) => { delete x.framing[0].approvedBy; }, /W-FR-a1p7-frame: approved with no approvedBy/);
  mut((x) => { x.framing[1].parts = ['a', 'b']; }, /W-FR-a1p7-aff-1: a framing row is one line/);
});

// Plan 024, unit AP4 (docs/completion/024-AP4.md): the owner's decisions review, round 4 (2026-12-09, verbatim, plan 024
// "Owner's decisions review, round 4"). Every W-CM row approved as drafted (CM-Q1 untouched, best guess) and the wildfire
// row W-EN-W-row2-ask-a2p4 approved as drafted (WF-a2p4 untouched, best guess: draft A); each approvedBy names plan 024
// and quotes the opening line; the words are unchanged; the check refuses an approved row without approvedBy.
const PLAN_024 = 'docs/plans/2026-12-09-024-feat-change-my-mind-replaces-prove-plan.md';
test('AP4: the W-CM rows and W-EN-W-row2-ask-a2p4 approved as drafted, approvedBy naming plan 024 round 4; the check refuses a missing approvedBy', () => {
  const d = doc();
  const w = wdoc();
  const rows = [...d.changeMyMind, w.engineDrafts.find((r) => r.id === 'W-EN-W-row2-ask-a2p4')];
  assert.equal(rows.length, 12);
  for (const r of rows) {
    assert.equal(r.status, 'approved', r.id);
    assert.equal(r.approvedBy.sheet, PLAN_024, r.id);
    assert.ok(r.approvedBy.answer.includes('"done with decisions review:" / "Decisions review: answers (untouched items = best guess)"'), r.id);
    assert.match(r.approvedBy.answer, /round 4 \(2026-12-09, verbatim\)/, r.id);
    assert.match(r.approvedBy.answer, /as drafted \(plan 024 unit AP4\)/, r.id);
    // The words are the drafted A cell's, unchanged.
    assert.equal(`"${r.text}"`, r.a, r.id);
  }
  assert.deepEqual(d.changeMyMind.map((r) => r.text), ['Change my mind', 'Show me a run that changes my mind.', 'Which part of that run shows it?', "I'm not convinced yet.", 'Hmm. That run makes me think again.', 'OK, you changed my mind!', 'You', 'Chick', 'Crocodile', 'Rabbit', 'Send']);
  assert.ok(read(CHANGE_MY_MIND_TS_OUT).includes('"status":"approved"'));
  assert.ok(!read(CHANGE_MY_MIND_TS_OUT).includes('"status":"draft"'));
  assert.deepEqual(checkTable(d), []);
  assert.deepEqual(checkWildfireTable(w), []);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  mut((x) => { delete x.changeMyMind[0].approvedBy; }, /W-CM-heading: approved with no approvedBy naming the sheet and the answer/);
  const wmut = (fn, re) => { const x = wdoc(); fn(x); assert.ok(checkWildfireTable(x).some((e) => re.test(e)), String(re)); };
  wmut((x) => { x.engineDrafts[3].text = 'Look at the runs.'; }, /W-EN-W-row2-ask-a2p4: approved text is neither its A cell's words nor words its approvedBy answer quotes/);
});

// Plan 025, unit SB-G (docs/completion/025-SBG.md): the storyboard's words (W-SB-*), under the document's own key
// `storyboard`, written to their own table. Round 5 (plan 025, "Owner's decisions review, round 5 (2026-12-10,
// verbatim)"): every W-SB word of docs/completion/025-SBE.md approved as drafted (SB-Q1 untouched, best guess) and the
// axis word "Hours" (SB-axis); W-SB-replay-goto, the owner's note's link, is a draft. Every other table unchanged.
import { STORYBOARD_TS_OUT } from './pedagogy-scaffold-wording.mjs';
const PLAN_025 = 'docs/plans/2026-12-10-025-feat-storyboard-plan.md';
test('SB-G: the storyboard rows are W-SB-* under storyboard, approved in plan 025 round 5 but W-SB-replay-goto (a draft); their table is rowLine of each', () => {
  const d = doc();
  // Unit SB-G after the merge with SB-R and SB-W (named edit; was 57 rows and only W-SB-replay-goto a draft): five
  // more drafts, SB-R's W-SB-too-large and SB-W's four wildfire words.
  // Plan 025, round 6, unit SB-H (named edit; was 62): one more row, the draft W-SB-wf-stopped.
  // Plan 028, unit SB (named edit; was 63): two DRAFT rows for Evolution Readiness's storyboard views
  // (docs/completion/028-SB.md), W-SB-view-graphs and W-SB-er-moment-unit.
  assert.equal(d.storyboard.length, 65);
  const drafts = d.storyboard.filter((r) => r.status === 'draft').map((r) => r.id);
  // Plan 025, round 6, unit SB-H (named edit; was the six drafts W-SB-replay-goto, W-SB-too-large, W-SB-wf-fastest,
  // -hours, -length, -sparks): those six are approved as drafted (round 6, "Words: approved as drafted"); none is a
  // draft now. The one draft is SB-H's new W-SB-wf-stopped "stopped growing" (round 6, WF-peak).
  // Plan 025, "Owner's answers after round 6 (2026-12-10, verbatim)", unit SB-I (named edit; was ['W-SB-wf-stopped']):
  // "go with B for wildfire and approve 1&2.", item 1 approves W-SB-wf-stopped as drafted. No storyboard draft is left.
  // Plan 028, unit SB (named edit; was []): the two Evolution Readiness drafts, for the owner (028-SB-rows.json).
  // Plan 028, unit SB2 (named edit; was ['W-SB-view-graphs', 'W-SB-er-moment-unit']): the owner's round-3 answers
  // (docs/pedagogy/review/answers-2026-12-11-evo-round-3/responses.json) approve both as drafted. No draft is left.
  assert.deepEqual(drafts, []);
  assert.equal(d.storyboard.find((r) => r.id === 'W-SB-view-graphs').text, 'All graphs');
  assert.equal(d.storyboard.find((r) => r.id === 'W-SB-er-moment-unit').text, 'Second');
  assert.equal(d.storyboard.find((r) => r.id === 'W-SB-wf-stopped').text, 'stopped growing');
  assert.equal(d.storyboard.find((r) => r.id === 'W-SB-wf-stopped').status, 'approved');
  assert.equal(d.storyboard.find((r) => r.id === 'W-SB-wf-fastest').status, 'approved');
  assert.equal(d.storyboard.find((r) => r.id === 'W-SB-wf-hours').text, '{h} hours');
  assert.equal(d.storyboard.find((r) => r.id === 'W-SB-too-large').text, 'That is too big to keep in the storyboard. Make it smaller, then save again.');
  assert.equal(d.storyboard.find((r) => r.id === 'W-SB-replay-goto').text, 'Go to that page to replay it');
  assert.equal(d.storyboard.find((r) => r.id === 'W-SB-axis-hours').text, 'Hours');
  // Every W-SB word SB-E listed, with its words unchanged.
  const listed = [...read('docs/completion/025-SBE.md').matchAll(/^\| `(W-SB-[a-z0-9-]+)` \| (.+?) \| [a-z-]+\.ts \|$/gm)].map((m) => [m[1], m[2]]);
  assert.equal(listed.length, 55);
  for (const [id, text] of listed) assert.equal(d.storyboard.find((r) => r.id === id)?.text, text, id);
  for (const r of d.storyboard) {
    if (r.status !== 'approved') continue;
    // Plan 028, unit SB2 (named edit; was the plan-025 sheet for every approved row): Evolution Readiness's two rows
    // were approved on plan 028's round-3 page; their sheet is the rows as the owner saw them, their answer quotes the
    // recorded choice (docs/pedagogy/review/answers-2026-12-11-evo-round-3/responses.json).
    if (r.id === 'W-SB-view-graphs' || r.id === 'W-SB-er-moment-unit') {
      assert.equal(r.approvedBy.sheet, 'docs/pedagogy/review/evo-round-3-2026-12-11/extra-sections.json', r.id);
      assert.ok(r.approvedBy.answer.includes(`${r.id} = {"choice": "approve"}`), r.id);
      assert.equal(`"${r.text}"`, r.a, r.id);
      continue;
    }
    assert.equal(r.approvedBy.sheet, PLAN_025, r.id);
    // Plan 025, "Owner's answers after round 6", unit SB-I (named edit; was the round-5/6 answer for every row):
    // W-SB-wf-stopped quotes the owner's answer after round 6 and names item 1.
    if (r.id === 'W-SB-wf-stopped') {
      assert.ok(r.approvedBy.answer.includes('"go with B for wildfire and approve 1&2."'), r.id);
      assert.match(r.approvedBy.answer, /Owner's answers after round 6 \(2026-12-10, verbatim\)/, r.id);
      assert.match(r.approvedBy.answer, /Item 1/, r.id);
      assert.equal(`"${r.text}"`, r.a, r.id);
      continue;
    }
    assert.ok(r.approvedBy.answer.includes('"Decisions review: answers (untouched items = best guess)"'), r.id);
    // Plan 025, round 6, unit SB-H (named edit; was round 5 for every row): the six round-6 rows cite round 6.
    const round6 = ['W-SB-replay-goto', 'W-SB-too-large', 'W-SB-wf-fastest', 'W-SB-wf-hours', 'W-SB-wf-length', 'W-SB-wf-sparks'];
    assert.match(r.approvedBy.answer, round6.includes(r.id) ? /round 6 \(2026-12-10, verbatim\)/ : /round 5 \(2026-12-10, verbatim\)/, r.id);
    assert.equal(`"${r.text}"`, r.a, r.id);
  }
  for (const list of [d.rows, d.starters, d.notebook, d.claimCards, d.changeMyMind, d.framing]) assert.ok(list.every((r) => !r.id.startsWith('W-SB-')));
  const ts = read(STORYBOARD_TS_OUT);
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":')), d.storyboard.map(rowLine));
  for (const f of [TS_OUT, COMMON_TS_OUT, CHANGE_MY_MIND_TS_OUT, d.sheet]) assert.ok(!read(f).includes('W-SB-'), f);
  assert.equal(build().storyboardTs, ts);
  assert.deepEqual(checkTable(d), []);
  const mut = (fn, re) => { const x = doc(); fn(x); assert.ok(checkTable(x).some((e) => re.test(e)), String(re)); };
  const at = (x, id) => x.storyboard.find((r) => r.id === id);
  mut((x) => { x.storyboard = {}; }, /storyboard is not a list/);
  mut((x) => { at(x, 'W-SB-flip').id = 'W-SB-Flip'; }, /row id "W-SB-Flip" is not W-SB-<name>/);
  mut((x) => { const r = at(x, 'W-SB-flip'); r.status = 'withdrawn'; delete r.approvedBy; r.withdrawn = { answer: 'x', note: 'y' }; }, /W-SB-flip: a storyboard row is withdrawn/);
  mut((x) => { at(x, 'W-SB-flip').text = 'Turn over'; }, /W-SB-flip: approved text is neither its A or B cell's words nor words its approvedBy answer quotes/);
  mut((x) => { delete at(x, 'W-SB-flip').approvedBy; }, /W-SB-flip: approved with no approvedBy naming the sheet and the answer/);
  // Plan 025, round 6, unit SB-H (named edit; was W-SB-replay-goto, a draft then): the draft rule, on a row made a draft.
  mut((x) => { const r = at(x, 'W-SB-replay-goto'); r.status = 'draft'; delete r.approvedBy; r.text = 'Go there'; }, /W-SB-replay-goto: text and parts are not what the draft cell holds/);
  mut((x) => { const r = at(x, 'W-SB-flip'); r.parts = ['a']; }, /W-SB-flip: a storyboard row is one line/);
  mut((x) => { const r = at(x, 'W-SB-flip'); r.a = '"That is wrong."'; r.text = 'That is wrong.'; }, /forbidden word "wrong"/);
  mut((x) => { x.storyboard.push({ ...x.claimCards[0] }); }, /row id W-CL-claim appears twice|is not W-SB-<name>/);
});

// Plan 028, unit LO (docs/completion/028-LO.md; the owner's O-prompts = yes): the real pages' prompts as evo framing rows
// (the store's `framing`, placed by `framingPlaces`), checked by checkEvoFraming inside checkEvoTable.
test('LO: the evo framing rows pass; every rule refuses its breach', () => {
  const d = evoDoc();
  assert.deepEqual(evoW.checkEvoFraming(d), []);
  assert.equal(d.framing.length, 50);
  // Plan 028, unit LO2 (named edit; was every row a draft with no approvedBy, and four paraphrases): the owner approved
  // all 50 on the round-3 review page; W-FR-E-a5p4-card is a paraphrase by the owner's fix of the real page's slip.
  assert.ok(d.framing.every((r) => r.status === 'approved' && r.approvedBy !== undefined));
  assert.deepEqual(d.framing.filter((r) => r.basis === 'paraphrase').map((r) => r.id), ['W-FR-E-a3p2-card', 'W-FR-E-a5p4-card', 'W-FR-E-a8p4-card', 'W-FR-E-a2p7-cap-carry', 'W-FR-E-a3p2-cap-carry']);
  const ts = read(evoW.EVO_TS_OUT);
  assert.ok(ts.includes('export const EVO_FRAMING_WORDS: readonly ScaffoldWordRow[] = ['));
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('  {"id":"W-FR-E-')), d.framing.map(rowLine));
  const bad = (f, re) => { const x = evoDoc(); f(x); const errs = evoW.checkEvoTable(x); assert.ok(errs.some((m) => re.test(m)), `${re}\n${errs.join('\n')}`); };
  const at = (x, id) => x.framing.find((r) => r.id === id);
  bad((x) => { const r = at(x, 'W-FR-E-a6p4-card'); r.text = 'Your challenge: Keep your rabbit alive for 99 seconds.'; r.a = JSON.stringify(r.text); }, /W-FR-E-a6p4-card: said to be verbatim/);
  bad((x) => { const r = at(x, 'W-FR-E-a8p4-card'); r.paraphraseOf = 'Words that are not on the page.'; }, /W-FR-E-a8p4-card: a paraphrase names the real words/);
  bad((x) => { x.framingPlaces.tourCaptions.a8p6[0].anchor = 'play-not'; }, /anchor play-not is rung by no step of the a8p6 tour/);
  bad((x) => { x.framingPlaces.cards.a6p2 = ['W-FR-E-a6p4-card']; }, /W-FR-E-a6p4-card is placed 2 times/);
  bad((x) => { const r = at(x, 'W-FR-E-a1p3-card'); r.text = 'Your challenge: Keep your rabbit alive for 30 seconds.'; r.a = JSON.stringify(r.text); r.locator = 'A6P2'; x.framingPlaces.cards.a6p2 = ['W-FR-E-a1p3-card']; delete x.framingPlaces.cards.a1p3; }, /card a6p2: W-FR-E-a1p3-card repeats a sentence of deck er-a6/);
  // Plan 028, unit LO2 (named edit; was: a draft row set to approved): an approved row whose mark is taken away.
  bad((x) => { delete at(x, 'W-FR-E-a6p4-card').approvedBy; }, /W-FR-E-a6p4-card: status "approved" without the owner's mark/);
  bad((x) => { at(x, 'W-FR-E-a6p4-card').status = 'proposed'; }, /W-FR-E-a6p4-card: status "proposed" is not draft/);
  bad((x) => { x.framingPlaces.cards.a0p1 = []; }, /card page a0p1 is not a page of the page table/);
  bad((x) => { at(x, 'W-FR-E-a1p3-card').id = 'W-FR-a1p3-card'; }, /row id "W-FR-a1p3-card" is not W-FR-E-<page>-<name>/);
});

// Plan 020, unit WF7 (docs/completion/020-WF7.md; plan 020, "The owner approves building wildfire's starter (WE-4) on
// the best guesses (2026-12-11, verbatim)": "build it"): wildfire's starter rows.
import { WILDFIRE_STARTERS_TS_OUT, WILDFIRE_STARTER_COPIES, renderWildfireStartersTs } from './pedagogy-scaffold-wording.mjs';
test('WF7: wildfire\'s starter rows are 16 W-ST-W-*, all approved by "build it"; nine copy flood\'s approved rows; the seven new words exactly; wind direction and intensity nowhere; the check refuses each breach', () => {
  const wf = () => JSON.parse(read(WILDFIRE_AUTHORED));
  const d = wf();
  const flood = new Map(doc().starters.map((r) => [r.id, r]));
  assert.equal(d.starters.length, 16);
  for (const r of d.starters) {
    assert.equal(r.status, 'approved', r.id);
    assert.equal(r.approvedBy.sheet, 'docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md', r.id);
    assert.ok(r.approvedBy.answer.includes('"build it"'), r.id);
    assert.ok(r.approvedBy.answer.includes("The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"), r.id);
  }
  for (const n of WILDFIRE_STARTER_COPIES) {
    const r = d.starters.find((x) => x.id === `W-ST-W-${n}`);
    assert.equal(r.copyOf, `W-ST-${n}`);
    assert.equal(r.text, flood.get(`W-ST-${n}`).text);
    assert.equal(flood.get(`W-ST-${n}`).status, 'approved');
  }
  const words = (kind) => d.starters.filter((r) => r.id.startsWith(`W-ST-W-${kind}-`)).map((r) => r.text);
  assert.deepEqual(words('variable'), ['drought', 'wind speed', 'terrain steepness', 'vegetation', "the spark's position"]);
  assert.deepEqual(words('outcome'), ["the fire's spread", 'the area burned']);
  assert.deepEqual(words('direction'), ['increase', 'decrease', 'stay the same']);
  const generated = read(WILDFIRE_STARTERS_TS_OUT);
  assert.equal(renderWildfireStartersTs(d), generated);
  for (const left of ['wind direction', "the fire's intensity", 'wind-direction', 'intensity']) assert.ok(!generated.includes(left), left);
  assert.deepEqual(checkWildfireTable(d), []);
  const mut = (fn, re) => { const x = wf(); fn(x); assert.ok(checkWildfireTable(x).some((e) => re.test(e)), String(re)); };
  mut((x) => { const r = x.starters[0]; r.status = 'draft'; delete r.approvedBy; }, /W-ST-W-legend: a wildfire starter row is draft/);
  mut((x) => { x.starters[1].approvedBy.answer = 'yes'; }, /W-ST-W-choose: approvedBy does not name plan 020's section and quote "build it"/);
  mut((x) => { x.starters[5].text = 'If I change {variable}, then {outcome} will {direction}.'; }, /W-ST-W-sentence: the words are not W-ST-sentence's exactly/);
  mut((x) => { x.starters[11].text = 'how steep the land is'; }, /W-ST-W-variable-terrain: the words are not its A cell's/);
  mut((x) => { x.starters.push({ ...x.starters[10], id: 'W-ST-W-variable-wind-direction', a: '"wind direction"', text: 'wind direction' }); }, /W-ST-W-variable-wind-direction: left out by D-3/);
  mut((x) => { x.starters.push({ ...x.starters[15], id: 'W-ST-W-outcome-heat', a: '"the fire\'s intensity"', text: "the fire's intensity" }); }, /"the fire's intensity" was left out by D-3/);
  mut((x) => { x.starters.splice(2, 1); }, /W-ST-W-slot-variable: missing/);
  mut((x) => { x.starters[0].copyOf = 'W-ST-choose'; }, /copyOf W-ST-choose is not the flood row of the same name/);
  mut((x) => { x.starters[3].id = 'W-ST-W-Slot'; }, /row id "W-ST-W-Slot" is not W-ST-W-<name>/);
  mut((x) => { x.starters = {}; }, /starters is not a list/);
  // checkCommitted names the generated table.
  assert.deepEqual(checkCommitted().filter((m) => m.includes(WILDFIRE_STARTERS_TS_OUT)), []);
  const files = run((f) => read(f), mkdtempSync(path.join(os.tmpdir(), 'wf7-')));
  assert.ok(files.includes(WILDFIRE_STARTERS_TS_OUT));
});

// Plan 031, unit W1: wildfire's context slides and tour captions (drafts).
import { checkWildfireContext, checkWildfireContextCommitted, renderWildfireContextMemberTs, WILDFIRE_CONTEXT_MEMBER_OUT, WILDFIRE_AUTHORED as W1_WILDFIRE } from './pedagogy-scaffold-wording.mjs';
// Plan 031, unit G (named edit; was "every row a draft"): set B and the captions are approved (the owner's round-12
// answers); the two new alt texts stay drafts.
test('CX-W (plan 031 W1): the wildfire deck and captions pass their checks; set B, the captions and (unit K) the two alt texts approved; the committed outputs are current', () => {
  const d = JSON.parse(readFileSync(path.join(ROOT, W1_WILDFIRE), 'utf8'));
  assert.deepEqual(checkWildfireContext(d), []);
  assert.deepEqual(checkWildfireContextCommitted(), []);
  // Plan 031, unit K (K2; named edit; was the two alt rows drafts, every other row's approvedBy the round-12 answers): the owner, 2026-12-15,
  // "And approve the two alt text wordings." Every row is approved; the two alt rows name the plan (the owner's chat words).
  const ALT = ['W-CX-W-a2p3-b1-alt', 'W-CX-W-a2p3-b2-alt'];
  assert.deepEqual([...d.context, ...d.framing].filter((r) => r.status === 'draft').map((r) => r.id), []);
  assert.ok([...d.context, ...d.framing].every((r) => r.approvedBy.sheet === (ALT.includes(r.id) ? 'docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md' : 'docs/pedagogy/review/answers-2026-12-15-round-12/responses.json')));
  for (const id of ALT) assert.match(d.context.find((r) => r.id === id).approvedBy.answer, /"And approve the two alt text wordings\."/);
  assert.equal(readFileSync(path.join(ROOT, WILDFIRE_CONTEXT_MEMBER_OUT), 'utf8'), renderWildfireContextMemberTs(d));
  assert.deepEqual(d.contextDecks.map((x) => [x.id, x.page, x.question, x.slides.length]), [['wildfire-a2', 'a2p3', 'a2', 3]]);
});
test('CX-W (plan 031 W1): the check refuses a picture not in SOURCES.md, an unused row, an agent-approved row, an unknown slide row', () => {
  const doc = () => JSON.parse(readFileSync(path.join(ROOT, W1_WILDFIRE), 'utf8'));
  const mut = (fn, re) => { const x = doc(); fn(x); const errs = checkWildfireContext(x); assert.ok(errs.some((e) => re.test(e)), `${re}: ${errs.join(' | ')}`); };
  mut((x) => { x.contextDecks[0].slides[0].picture.images = ['/resource-media/wildfire/nope.jpg']; }, /not on disk/);
  mut((x) => { x.contextDecks[0].slides.pop(); }, /shown by no slide/);
  // Plan 031, unit G (named edit; was context[0], now approved): a draft alt row marked approved with no record.
  // Plan 031, unit K (K2; named edit; was the draft alt row marked approved): an approved row whose approval record is taken away.
  mut((x) => { delete x.context.find((r) => r.id === 'W-CX-W-a2p3-b1-alt').approvedBy; }, /approved with no approvedBy/);
  mut((x) => { x.contextDecks[0].slides[0].sentences = ['W-CX-W-nope']; }, /neither a context row nor an approved row/);
  mut((x) => { x.framingPlaces.tourCaptions.a2p4 = []; }, /placed on no tour stop/);
});
// Plan 031, unit V (V1, V4; docs/completion/031-V.md): wildfire's `tourWords`, the two approved rows, and the check's refusals.
test('CX-W (plan 031 V): wildfire tourWords: W-S-W-tour-start and W-V-W-tour-setup, approved, each quoted in its approvedBy; the check refuses a bad id, parts, and words its answer does not quote', () => {
  const doc = () => JSON.parse(readFileSync(path.join(ROOT, W1_WILDFIRE), 'utf8'));
  const d = doc();
  assert.deepEqual(d.tourWords.map((r) => [r.id, r.status, r.text, r.approvedBy.sheet]), [
    ['W-S-W-tour-start', 'approved', 'Press Start to run the model and watch the fire spread.', 'docs/completion/031-V.md'],
    ['W-V-W-tour-setup', 'approved', 'Use Setup to adjust conditions in each zone before sparking a wildfire.', 'docs/completion/031-V.md'],
  ]);
  assert.match(d.tourWords[0].approvedBy.answer, /"1\) approve"/);
  const mut = (fn, re) => { const x = doc(); fn(x); const errs = checkWildfireContext(x); assert.ok(errs.some((e) => re.test(e)), `${re}: ${errs.join(' | ')}`); };
  mut((x) => { x.tourWords[0].id = 'W-S-W-start'; }, /is not W-<unit>-W-tour-<name>/);
  mut((x) => { x.tourWords[1].parts = ['x']; }, /one line \(no parts\)/);
  mut((x) => { x.tourWords[1].text = 'Use Setup now.'; }, /does not quote its words exactly/);
});
