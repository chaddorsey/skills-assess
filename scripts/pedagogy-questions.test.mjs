// Plan 020, unit CQ1: flood's central questions, their generator and its checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { AUTHORED, TS_OUT, build, checkCommitted, checkQuestions, renderTs } from './pedagogy-questions.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const doc = () => JSON.parse(read(AUTHORED));

test('CQ1: the authored questions pass their checks, are APPROVED, and the committed output is current', () => {
  assert.deepEqual(checkQuestions(doc()), []);
  assert.equal(doc().status, 'APPROVED');
  assert.deepEqual(checkCommitted(), []);
  assert.equal(read(TS_OUT), renderTs(doc()));
  assert.equal(build().ts, read(TS_OUT));
});

test('CQ1: two runs give identical bytes', () => {
  assert.equal(build().ts, build().ts);
});

test('CQ1: five questions, one per activity, in the approved words; every flood page in one activity; open in none', () => {
  const d = doc();
  assert.deepEqual(d.questions.map((q) => [q.id, q.activity, q.text]), [
    ['CQ-F-a1', 'a1', 'Why do some places along a river flood while others stay dry?'],
    ['CQ-F-a2', 'a2', 'What causes floods to be different sizes?'],
    ['CQ-F-a3', 'a3', 'What makes floods change as a town grows into a city?'],
    ['CQ-F-a4', 'a4', 'What harm can floods do, and how can people reduce it?'],
    ['CQ-F-a5', 'a5', "How might flood risk for Silver City's people change in the next 100 years?"],
  ]);
  assert.deepEqual(d.questions.flatMap((q) => q.pages).sort(), ['a1p7', 'a2p1', 'a2p6', 'a3p4', 'a4p5', 'a4p7', 'a5p2', 'a5p4', 'a5p5']);
  assert.deepEqual(d.open.pages, ['open']);
});

test('CQ1: the check refuses changed words, a second question for an activity, a page in two activities or none, a draft row, an open page that is an activity page', () => {
  const mut = (fn, re) => {
    const x = doc();
    fn(x);
    const errs = checkQuestions(x);
    assert.ok(errs.some((m) => re.test(m)), `${re} not in ${JSON.stringify(errs)}`);
  };
  mut((x) => { x.questions[1].text = 'What makes floods bigger?'; }, /approved table does not hold "What makes floods bigger\?"/);
  mut((x) => { x.questions[1].activity = 'a1'; x.questions[1].id = 'CQ-F-a1'; }, /a second question/);
  mut((x) => { x.questions[0].pages.push('a2p1'); }, /page "a2p1" is not a page of activity a1/);
  mut((x) => { x.questions[1].pages = ['a2p1']; }, /curriculum page a2p6 is in no activity/);
  mut((x) => { x.questions[2].status = 'draft'; }, /is not approved/);
  mut((x) => { delete x.questions[2].approvedBy; }, /no approvedBy/);
  mut((x) => { x.open.pages = ['a1p7']; }, /open page a1p7 is also an activity page/);
  mut((x) => { x.status = 'PROPOSED'; }, /not APPROVED/);
});

// Plan 021, unit OX3: the keyword table that pre-selects the variable chips under a written question (PROPOSED).
import { VARIABLES_AUTHORED, VARIABLES_TS_OUT, checkVariables, renderVariablesTs, starterVariables } from './pedagogy-questions.mjs';

const varsDoc = () => JSON.parse(read(VARIABLES_AUTHORED));

// Named edit (plan 020, "Owner's decisions review, round 3 (2026-12-09, verbatim)", item OX3 keyword table: approved as
// drafted): the status is APPROVED (was PROPOSED); the stems are unchanged.
test('OX3: the keyword table passes its checks, is APPROVED (plan 020 round 3), and its committed output is current; two runs give identical bytes', () => {
  assert.deepEqual(checkVariables(varsDoc(), starterVariables()), []);
  assert.equal(varsDoc().status, 'APPROVED');
  assert.equal(read(VARIABLES_TS_OUT), renderVariablesTs(varsDoc()));
  assert.equal(build().varsTs, build().varsTs);
  assert.equal(build().varsTs, read(VARIABLES_TS_OUT));
});

test('OX3: the variables are exactly the starter vocabulary, in its order', () => {
  assert.deepEqual(starterVariables(), ['rain-amount', 'storm-length', 'starting-water-level', 'levees', 'time-period']);
  assert.deepEqual(varsDoc().variables.map((v) => v.variable), starterVariables());
});

test('OX3: the check refuses a status, a missing or reordered variable, an empty stem list, a malformed stem, a repeated stem', () => {
  const mut = (fn, re) => {
    const x = varsDoc();
    fn(x);
    const errs = checkVariables(x, starterVariables());
    assert.ok(errs.some((m) => re.test(m)), `${re} not in ${JSON.stringify(errs)}`);
  };
  mut((x) => { x.status = 'DRAFT'; }, /neither PROPOSED nor APPROVED/);
  mut((x) => { x.variables.pop(); }, /not the starter vocabulary/);
  mut((x) => { x.variables.reverse(); }, /not the starter vocabulary/);
  mut((x) => { x.variables[0].stems = []; }, /rain-amount: no stems/);
  mut((x) => { x.variables[0].stems.push('Rain'); }, /is not lower-case/);
  mut((x) => { x.variables[0].stems.push('two  spaces'); }, /is not lower-case/);
  mut((x) => { x.variables[3].stems.push('rain'); }, /stem "rain" appears twice/);
});

// Plan 023, unit EC2 (decision D8): Evolution Readiness's questions, PROPOSED. Plan 028, unit SQ
// (docs/completion/028-SQ.md; was one per investigation i1 … i4, 18 ordered pages, open a10p5, a10p8, a10p9): one per
// real activity a1 … a10, each with its full real question (teacherText) and provenance; 19 ordered pages; open a10p8,
// a10p9.
const evoMod = await import('./pedagogy-questions.mjs');
const evoDoc = () => JSON.parse(read(evoMod.EVO_AUTHORED));
const ACTS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10'];
const fullEvo = () => ({
  status: 'PROPOSED',
  questions: ACTS.map((a) => ({
    id: `CQ-E-${a}`, activity: a, text: `Question ${a}?`, status: 'proposed', textBasis: 'verbatim',
    teacherText: `Long question ${a}? Question ${a}?`, basis: 'verbatim', source: 'docs/x.md', locator: 'te:E:1',
    pages: evoMod.ER_PAGE_TABLE_FOR_TESTS.filter((r) => !r.open && `a${r.sourceActivity}` === a).map((r) => r.id),
  })),
  open: { pages: ['a10p9'] }, // plan 028 AP (was ['a10p8', 'a10p9']): a10p8 carries CQ-E-a10
});

test('CQ-E: the authored file passes its checks, is PROPOSED, and questions-evo.ts is what the generator writes (twice, identical bytes)', () => {
  assert.deepEqual(evoMod.checkEvoQuestions(evoDoc()), []);
  assert.equal(evoDoc().status, 'PROPOSED');
  assert.equal(evoMod.buildEvo().ts, read(evoMod.EVO_TS_OUT));
  assert.equal(evoMod.buildEvo().ts, evoMod.buildEvo().ts);
  assert.deepEqual(checkCommitted(), []);
});

// Plan 028, unit AP (named edit; was 19 ordered pages and open a10p8, a10p9): a10p8 is ordered and carries CQ-E-a10 (the
// orchestrator's structure call: the real page A10P8 sets a fixed challenge), so 20 ordered pages and one open page.
test('CQ-E: ten proposed rows on the page table\'s real activities pass; the 20 ordered pages each in one; open is a10p9', () => {
  const d = fullEvo();
  assert.deepEqual(evoMod.checkEvoQuestions(d), []);
  const pages = d.questions.flatMap((q) => q.pages);
  assert.equal(pages.length, 20);
  assert.equal(new Set(pages).size, 20);
  const ts = evoMod.renderEvoTs(d);
  assert.match(ts, /"CQ-E-a10"/);
  assert.doesNotMatch(ts, /Long question/); // the full real question stays in the store
  assert.match(ts, /EVO_QUESTION_OPEN_PAGES: readonly string\[\] = \["a10p9"\]/);
});

test('CQ-E: approved status, a missing activity, wrong pages, a forbidden word, approvedBy, an investigation key and missing provenance each fail', () => {
  const bad = (f) => { const d = fullEvo(); f(d); return evoMod.checkEvoQuestions(d); };
  assert.match(bad((d) => { d.status = 'APPROVED'; }).join('\n'), /not PROPOSED/);
  // Plan 028, unit AP (was: /is not proposed/): an approved row needs the owner's mark; with it, it passes.
  assert.match(bad((d) => { d.questions[0].status = 'approved'; }).join('\n'), /"approved" without the owner's mark/);
  assert.match(bad((d) => { d.questions[0].status = 'agreed'; }).join('\n'), /is not proposed/);
  assert.deepEqual(bad((d) => { d.questions[0].status = 'approved'; d.questions[0].approvedBy = { sheet: 'docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md', answer: 'row CQ-E-a1: approved' }; }), []);
  assert.match(bad((d) => { d.questions.pop(); }).join('\n'), /9 questions/);
  assert.match(bad((d) => { d.questions[1].pages = d.questions[1].pages.slice(1); }).join('\n'), /are not the page table's non-open pages of a2/);
  assert.match(bad((d) => { d.questions[2].text = 'Which rabbit is wrong?'; d.questions[2].teacherText = 'Which rabbit is wrong?'; }).join('\n'), /forbidden word "wrong"/);
  assert.match(bad((d) => { d.questions[3].approvedBy = { sheet: 'x', answer: 'y' }; }).join('\n'), /approvedBy/);
  assert.match(bad((d) => { d.open.pages = ['a10p5']; }).join('\n'), /open pages/);
  assert.match(bad((d) => { d.questions[0].id = 'CQ-E-i1'; d.questions[0].activity = 'i1'; }).join('\n'), /is not CQ-E-a<n>/);
  assert.match(bad((d) => { delete d.questions[4].teacherText; }).join('\n'), /no teacherText/);
  assert.match(bad((d) => { d.questions[4].locator = ''; }).join('\n'), /a source and a locator/);
  assert.match(bad((d) => { d.questions[5].text = 'Not in it?'; }).join('\n'), /not a part of teacherText/);
  assert.match(bad((d) => { d.questions[6].textBasis = 'paraphrase'; }).join('\n'), /no paraphraseOf/);
});

// Plan 023, unit EC8: Evolution Readiness's keyword table.
test('EC8: question-variables-evo.json passes its checks, is PROPOSED with every variable marked approved by the owner, has one entry per starter variable, and its output is what the generator writes', () => {
  const vars = JSON.parse(read(evoMod.EVO_VARIABLES_AUTHORED));
  const vocabulary = evoMod.evoStarterVariables();
  assert.deepEqual(vocabulary, ['plants', 'rabbits', 'hawks', 'foxes', 'removed', 'seed-type', 'place', 'mountain-height', 'rain', 'dam', 'speed', 'steering']);
  assert.deepEqual(evoMod.checkEvoVariables(vars, vocabulary), []);
  assert.equal(vars.status, 'PROPOSED');
  // Plan 028, unit AP: every variable carries the owner's mark (rows QV-*), so the generated table says APPROVED.
  assert.ok(vars.variables.every((v) => v.status === 'approved' && v.approvedBy.row === `QV-${v.variable}`));
  assert.deepEqual(vars.variables.map((v) => v.variable), vocabulary);
  for (const v of vars.variables) for (const s of v.stems) assert.match(s, /^[a-z0-9]+( [a-z0-9]+)*$/);
  assert.equal(evoMod.buildEvo().varsTs, read(evoMod.EVO_VARIABLES_TS_OUT));
  assert.equal(evoMod.buildEvo().varsTs, evoMod.buildEvo().varsTs);
  // Plan 028, unit AP (was: /status: "PROPOSED"/).
  assert.match(read(evoMod.EVO_VARIABLES_TS_OUT), /status: "APPROVED"/);
  assert.deepEqual(checkCommitted(), []);
});

test('EC8: the keyword table\'s check refuses an APPROVED status, a missing variable, an upper-case stem and a stem used twice', () => {
  const vocabulary = evoMod.evoStarterVariables();
  const bad = (f) => { const d = JSON.parse(read(evoMod.EVO_VARIABLES_AUTHORED)); f(d); return evoMod.checkEvoVariables(d, vocabulary).join('\n'); };
  assert.match(bad((d) => { d.status = 'APPROVED'; }), /EC8: status is "APPROVED", not PROPOSED/);
  assert.match(bad((d) => { d.variables.pop(); }), /are not the starter vocabulary/);
  assert.match(bad((d) => { d.variables[0].stems.push('Grass seed'); }), /is not lower-case words/);
  assert.match(bad((d) => { d.variables[1].stems.push('fox'); }), /stem "fox" appears twice/);
  // Plan 028, unit AP: a variable approved without the owner's mark is refused.
  assert.match(bad((d) => { delete d.variables[2].approvedBy; }), /hawks: status "approved" without the owner's mark/);
});

// Plan 031, unit W1: wildfire's central question, PROPOSED.
import { WILDFIRE_AUTHORED, WILDFIRE_TS_OUT, buildWildfire, checkWildfireQuestions, renderWildfireTs } from './pedagogy-questions.mjs';
const wdoc = () => JSON.parse(read(WILDFIRE_AUTHORED));

test('CQ-W (plan 031 W1): the authored question passes its checks, is PROPOSED, and the committed output is current', () => {
  assert.deepEqual(checkWildfireQuestions(wdoc()), []);
  assert.equal(wdoc().status, 'PROPOSED');
  assert.equal(read(WILDFIRE_TS_OUT), renderWildfireTs(wdoc()));
  assert.equal(buildWildfire().ts, buildWildfire().ts);
  assert.deepEqual(wdoc().questions.map((q) => [q.id, q.status, q.pages, q.text, q.alternatives.map((a) => a.text)]), [[
    // Plan 031, unit G (named edit; was 'proposed'): the owner approved the recommended question, 2026-12-15.
    'CQ-W-a2', 'approved', ['a2p3', 'a2p4', 'a2p5'],
    'How do environmental factors affect how and where wildfires spread?',
    ["Why don't all wildfires behave the same way?", 'What environmental factors change how a wildfire spreads?'],
  ]]);
});

test('CQ-W (plan 031 W1): the check refuses an agent-approved row, a long or non-question text, a missing page, a teacherText not in its source', () => {
  const mut = (fn, re) => {
    const x = wdoc();
    fn(x);
    const errs = checkWildfireQuestions(x);
    assert.ok(errs.some((e) => re.test(e)), `${re}: ${errs.join(' | ')}`);
  };
  // Plan 031, unit G (named edit; was status set to approved on a proposed row): the row is approved now, so the
  // mutation removes its approvedBy.
  mut((x) => { delete x.questions[0].approvedBy; }, /approved with no approvedBy/);
  mut((x) => { x.questions[0].approvedBy.sheet = 'docs/elsewhere.md'; }, /approved with no approvedBy/);
  mut((x) => { x.status = 'APPROVED'; }, /not PROPOSED/);
  mut((x) => { x.questions[0].text = 'How do the many different environmental factors of a place affect how and where wildfires spread?'; }, /words \(at most 15\)/);
  mut((x) => { x.questions[0].text = 'Environmental factors affect wildfires.'; }, /not one question sentence/);
  mut((x) => { x.questions[0].pages = ['a2p3', 'a2p4']; }, /a2p5 of activity a2 is not in/);
  mut((x) => { x.questions[0].teacherText = 'In this activity you will investigate.'; }, /not in docs\/pedagogy\/wildfire-model\/PAGES.md verbatim/);
  mut((x) => { x.questions[0].alternatives[0].source = ''; }, /alternative 1: no source/);
});
