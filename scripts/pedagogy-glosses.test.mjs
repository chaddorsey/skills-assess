// Plan 019, unit F3: wildfire's gloss table, its generator and its review sheet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { AUTHORED, TS_OUT, build, checkCommitted, checkGlosses, load, renderSheet, renderTs } from './pedagogy-glosses.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');

// Unit M1 (owner's G2 marks, 2026-12-07; was "are PROPOSED and unreviewed", status 'PROPOSED', reviewed_by_owner false).
test('F3: the authored glosses pass their checks, are APPROVED and reviewed by the owner (M1), and the committed outputs are current', () => {
  const input = load();
  assert.deepEqual(checkGlosses(input), []);
  assert.equal(input.doc.status, 'APPROVED');
  assert.equal(input.doc.reviewed_by_owner, true);
  assert.equal(input.doc.review.answer, '2. Wildfire glosses (seven draft lines): drought=A, vegetation=A, terrain=A, wind-speed=A, wind-direction=B, spark=B (changed), graph=B (changed)');
  assert.deepEqual(checkCommitted(), []);
  assert.equal(read(TS_OUT), renderTs(input));
  assert.equal(read(input.doc.sheet), renderSheet(input));
  assert.equal(build().ts, read(TS_OUT));
});

// Unit M1 (owner's G2 marks, 2026-12-07; was "every wording row is a draft" (status 'draft') and "one empty owner line"
// (n lines exactly '- **Owner:**')). Now every row is approved and every owner line carries the owner's mark.
test('F3: every wording row is approved (M1); the sheet has the owner\'s mark on each owner line, a best guess and options A, B and C per gloss', () => {
  const input = load();
  for (const r of input.wording.glosses) assert.equal(r.status, 'approved', r.id);
  const sheet = renderSheet(input);
  const n = input.doc.glosses.length;
  assert.equal(sheet.split('\n').filter((l) => l === '- **Owner:**').length, 0);
  assert.deepEqual(sheet.split('\n').filter((l) => l.startsWith('- **Owner:** ')).map((l) => l.split(' (2026-12-07)')[0]), ['A', 'A', 'A', 'A', 'B', 'B (changed)', 'B (changed)'].map((m) => `- **Owner:** ${m}`));
  assert.equal(sheet.split('\n').filter((l) => l.startsWith('- **Best guess:** ')).length, n);
  for (const o of ['A', 'B', 'C']) assert.equal(sheet.split('\n').filter((l) => l.startsWith(`  - **${o}:** `)).length, n);
});

test('F3: the check refuses an event wildfire does not log (by the approved affordance table), a wrong key, an anchor not a target, an unknown row, and a reviewed flag without APPROVED', () => {
  const mut = (fn, re) => {
    const x = structuredClone(load());
    fn(x);
    assert.ok(checkGlosses(x).some((e) => re.test(e)), String(re));
  };
  mut((x) => { x.doc.glosses[0].when.event = 'DroughtChanged'; }, /drought: when DroughtChanged\.moisture is not affordance drought's use \(ZoneUpdated\.moisture\)/);
  mut((x) => { x.doc.glosses[0].when.field = 'droughtLevel'; }, /drought: when ZoneUpdated\.droughtLevel is not affordance drought's use/);
  mut((x) => { x.doc.glosses[0].affordance = 'map'; }, /affordance map is not-observable: wildfire logs no event for it/);
  mut((x) => { x.doc.glosses[0].anchor = 'start-button'; }, /anchor start-button is not among affordance drought's targets/);
  mut((x) => { x.doc.glosses[0].anchor = 'drought-slider'; }, /anchor drought-slider is not a wildfire anchor/);
  mut((x) => { x.doc.glosses[0].rows = ['W4-W-nothing']; }, /row W4-W-nothing is not in/);
  mut((x) => { x.doc.glosses[1].rows = ['W4-W-drought']; }, /row W4-W-drought is used by two glosses/);
  // Unit M1 (owner's G2 marks, 2026-12-07; was reviewed_by_owner = true on the PROPOSED file): the file is APPROVED now.
  mut((x) => { x.doc.reviewed_by_owner = false; }, /PROPOSED goes with false/);
  // Unit M1: an APPROVED file needs every gloss's owner mark, the review record, and no draft row.
  mut((x) => { delete x.doc.glosses[5].owner; }, /spark: APPROVED with no owner mark/);
  mut((x) => { delete x.doc.review; }, /APPROVED with no review record/);
  mut((x) => { x.wording.glosses[5].status = 'draft'; }, /spark: row W4-W-spark is still a draft in an APPROVED file/);
  mut((x) => { x.doc.status = 'PROPOSED'; x.doc.reviewed_by_owner = false; }, /drought: an owner mark on a PROPOSED file/);
  mut((x) => { x.doc.glosses.push({ ...x.doc.glosses[0], rows: [] }); }, /gloss drought appears twice/);
});

test('F3: the generated table names the authored file and imports only a type', () => {
  const ts = read(TS_OUT);
  assert.ok(ts.includes(AUTHORED));
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('import')), ['import type { GlossSpec } from "../geo-flood-678/glosses";']);
});

// Plan 023, unit EC8: the Evolution Readiness glosses (wildfire's tests above are unchanged).
const evoG = await import('./pedagogy-glosses.mjs');

test('EC8: glosses-evo.json passes its checks, is PROPOSED and unreviewed, and its outputs are what the generator writes', () => {
  const input = evoG.loadEvo();
  assert.deepEqual(evoG.checkEvoGlosses(input), []);
  assert.equal(input.doc.status, 'PROPOSED');
  assert.equal(input.doc.reviewed_by_owner, false);
  assert.deepEqual(input.doc.words.map((w) => w.word), ['species', 'offspring', 'extinct', 'environment', 'population', 'trait', 'predator', 'prey']);
  assert.equal(read(evoG.EVO_TS_OUT), evoG.renderEvoTs(input));
  assert.equal(read(input.doc.sheet), evoG.renderEvoSheet(input));
  assert.equal(evoG.buildEvo().ts, evoG.buildEvo().ts);
  assert.deepEqual(evoG.checkEvoCommitted(), []);
});

// Plan 028 SQ (was "the 4 questions"): ten real questions; the real curriculum's words are not counted (evoRealText).
// Plan 028, unit AP (named edit; was 49): + ST-E-051.
test('EC8: as counted, none of the eight words occurs in the 50 statements, our questions or our wording rows, so there is no gloss', () => {
  const input = evoG.loadEvo();
  assert.equal(input.statements.statements.length, 50);
  assert.equal(input.questions.questions.length, 10);
  for (const w of evoG.EVO_GLOSS_WORDS_LIST) assert.deepEqual(evoG.evoOccurrences(w, input), [], w);
  assert.deepEqual(input.doc.glosses, []);
  // Plan 031, unit G (named edit; was: the table renders empty): no WORD gloss is rendered; the table holds only the
  // tour-only control glosses (`tourGlosses`, the owner's round-12 words), one entry per anchor, `when: {tour: true}`.
  const ts = evoG.renderEvoTs(input);
  const entries = [...ts.matchAll(/^  (\{.*\}),$/gm)].map((m) => JSON.parse(m[1]));
  // Plan 031, unit K (K1; named edit; was 20 entries, one per anchor, each `when: {tour: true}`): one FIRST-USE entry per
  // round-12 gloss (16), each with a student act (contracts ER_STUDENT_ACTS); several anchors render as `anchor` + `orAt`.
  assert.equal(entries.length, 16);
  assert.ok(entries.every((g) => g.id.startsWith('tour-') && typeof g.when.event === 'string' && !('tour' in g.when)));
  assert.ok(!entries.some((g) => JSON.stringify(g.anchor).includes('mountains1')));
  assert.deepEqual(entries.find((g) => g.id === 'tour-seeds'), { id: 'tour-seeds', lines: [{ row: 'W4-E-tour-seeds' }], anchor: 'add-seeds', orAt: ['add-seeds-1', 'add-seeds-x'], when: { event: 'OrganismsAdded', field: 'species', values: ['varied plants'] } });
  assert.deepEqual(entries.find((g) => g.id === 'tour-remove').anchor, { foxes: 'remove-foxes', hawks: 'remove-hawks' });
});

// Plan 031, unit K (K1): a round-12 gloss's first-use trigger is checked: a student act of the simulation, read keys
// only, and anchorByValue's keys exactly when.values, each one of the entry's anchors.
test('K1 (plan 031): a round-12 gloss with no when, a non-act event, an unread key or a wrong anchorByValue is refused', () => {
  const mut = (f) => { const x = structuredClone(evoG.loadEvo()); f(x); return evoG.checkEvoGlosses(x).join('\n'); };
  assert.match(mut((x) => { delete x.doc.tourGlosses[0].when; }), /no when/);
  assert.match(mut((x) => { x.doc.tourGlosses[0].when = { event: 'ModelLoaded' }; }), /not one of the simulation's student acts/);
  assert.match(mut((x) => { x.doc.tourGlosses[0].when.tour = true; }), /when.tour is not read/);
  const remove = (x) => x.doc.tourGlosses.find((g) => g.id === 'tour-remove');
  assert.match(mut((x) => { remove(x).anchorByValue = { foxes: 'remove-foxes' }; }), /keys are not exactly when.values/);
  assert.match(mut((x) => { remove(x).anchorByValue.hawks = 'play'; }), /is not one of its anchors/);
  const wf = structuredClone(load());
  wf.doc.tourGlosses[0].when = { event: 'SimulationMouseEnter' };
  assert.match(checkGlosses(wf).join('\n'), /not one of the simulation's student acts/);
});

// Plan 031, unit G (G1): tourGlosses are checked: approved rows of the file's form, used once, anchors the simulation's.
test('G1 (plan 031): a tour gloss with a draft row, an unknown anchor or a reused row is refused', () => {
  const mut = (f) => { const x = structuredClone(evoG.loadEvo()); f(x); return evoG.checkEvoGlosses(x).join('\n'); };
  assert.equal(mut(() => {}), '');
  assert.match(mut((x) => { x.wording.glosses[0].status = 'draft'; }), /is draft, not approved/);
  assert.match(mut((x) => { x.doc.tourGlosses[0].anchors.push('no-such-anchor'); }), /anchor no-such-anchor is not the simulation's/);
  assert.match(mut((x) => { x.doc.tourGlosses[1].rows = [x.doc.tourGlosses[0].rows[0]]; }), /used by two glosses/);
});

test('EC8: a gloss if and only if its word occurs: a word used with no gloss fails, a gloss for an unused word fails, and a gloss for a used word passes', () => {
  const gloss = { id: 'species', word: 'species', rows: ['W4-E-species'], anchor: 'play', when: { event: 'ModelStarted' }, bestGuess: 'A' };
  const row = { id: 'W4-E-species', section: 'W4-E', where: 'x', a: '"Species: one kind of plant or animal."', b: '', source: 's', flag: 'gloss', text: 'Species: one kind of plant or animal.', parts: [], status: 'draft' };
  const mut = (f) => { const x = structuredClone(evoG.loadEvo()); f(x); return evoG.checkEvoGlosses(x).join('\n'); };
  // Used, not glossed (in a statement, in a question, in a wording row; a plural counts).
  assert.match(mut((x) => { x.statements.statements[0].text = 'Each species needs light.'; }), /"species" occurs 1 time\(s\) \(first: ST-E-001\) and has no gloss/);
  // Plan 028 SQ: a question or row with real-curriculum provenance is not counted, so the mutation makes it ours.
  assert.match(mut((x) => { Object.assign(x.questions.questions[0], { text: 'Which predators live here?', textBasis: 'ours' }); }), /"predator" occurs 1 time/);
  assert.equal(mut((x) => { x.questions.questions[0].text = 'Which predators live here?'; }), '');
  assert.match(mut((x) => { Object.assign(x.wording.context[6], { text: 'Some kinds go extinct.', basis: 'ours' }); }), /"extinct" occurs 1 time/);
  assert.equal(mut((x) => { x.wording.context[6].text = 'Some kinds go extinct.'; }), '');
  // Glossed, not used.
  assert.match(mut((x) => { x.doc.glosses.push(gloss); x.wording.glosses.push(row); }), /"species" has a gloss and occurs in no statement, question or wording row/);
  // Used and glossed: passes; the gloss's own row is not what makes the word occur.
  assert.equal(mut((x) => { x.doc.glosses.push(gloss); x.wording.glosses.push(row); x.statements.statements[0].text = 'Each species needs light.'; }), '');
  // The other rules.
  assert.match(mut((x) => { x.doc.glosses.push({ ...gloss, word: 'niche' }); x.wording.glosses.push(row); }), /word "niche" is not on the plan's list/);
  assert.match(mut((x) => { x.doc.glosses.push({ ...gloss, anchor: 'rain-intensity' }); x.wording.glosses.push(row); x.statements.statements[0].text = 'A species.'; }), /anchor rain-intensity is not an Evolution Readiness anchor/);
  assert.match(mut((x) => { x.doc.glosses.push({ ...gloss, when: { event: 'SimulationStarted' } }); x.wording.glosses.push(row); x.statements.statements[0].text = 'A species.'; }), /is not an Evolution Readiness event/);
  assert.match(mut((x) => { x.wording.glosses.push(row); }), /row W4-E-species is used by no gloss/);
  assert.match(mut((x) => { x.doc.reviewed_by_owner = true; }), /PROPOSED with false/);
  assert.match(mut((x) => { x.doc.words.pop(); }), /are not the plan's list/);
});

// Plan 028, unit OG: Evolution Readiness's vocabulary glosses (anchored by term in rendered text). The tests above are
// unchanged; wildfire's and the eight-word outputs are not touched by this output.
test('OG: the twelve vocabulary glosses pass their checks, all approved, and vocabulary.ts is what the generator writes', () => {
  const input = evoG.loadEvoVocabulary();
  assert.deepEqual(evoG.checkEvoVocabulary(input), []);
  assert.equal(input.vocab.glosses.length, 12);
  assert.ok(input.vocab.glosses.every((g) => g.status === 'approved'));
  assert.equal(read(evoG.EVO_VOCAB_TS_OUT), evoG.renderEvoVocabularyTs(input));
  assert.deepEqual(evoG.checkEvoVocabularyCommitted(), []);
  assert.deepEqual(evoG.checkCommitted(), []);
  assert.deepEqual(read(evoG.EVO_VOCAB_TS_OUT).split('\n').filter((l) => l.startsWith('import')), ['import type { VocabularyGloss } from "@hazbot/contracts";']);
});

test('OG: forms are the term and its simple plural only (none for a term ending in "s"); whole words, any case', () => {
  assert.deepEqual(evoG.evoVocabForms('ecosystem'), ['ecosystem', 'ecosystems']);
  assert.deepEqual(evoG.evoVocabForms('hypothesis'), ['hypothesis']);
  const re = evoG.evoVocabPattern(evoG.evoVocabForms('common ancestor'));
  assert.ok(re.test('They share a Common Ancestor.'));
  assert.ok(re.test('common ancestors'));
  assert.ok(!re.test('uncommon ancestor'));
});

test('OG: our words may use a term only while its gloss is approved (C-terms): measured on the real store, then with the approval taken away', () => {
  const input = evoG.loadEvoVocabulary();
  // Today three card lines that are ours (not the real text by EC8's rule) use a term: common ancestor, camouflage, ecosystem.
  const ours = input.vocab.glosses.filter((g) => evoG.evoVocabOurOccurrences(evoG.evoVocabForms(g.word), input).length > 0).map((g) => g.id);
  assert.deepEqual(ours, ['GL-E-ecosystem', 'GL-E-camouflage', 'GL-E-common-ancestor']);
  const unapprove = (id) => {
    const x = structuredClone(input);
    const g = x.vocab.glosses.find((y) => y.id === id);
    g.status = 'draft';
    delete g.approvedBy;
    return evoG.checkEvoVocabulary(x).join('\n');
  };
  assert.match(unapprove('GL-E-camouflage'), /"camouflage" occurs in our words \(first: W5-evo-camouflage-1\) and its gloss GL-E-camouflage is not approved/);
  // A term only in the real curriculum's text (variation: the real decks) may stay a draft.
  assert.equal(unapprove('GL-E-variation'), '');
  const x = structuredClone(input);
  delete x.vocab.glosses[0].approvedBy;
  assert.match(evoG.checkEvoVocabulary(x).join('\n'), /approved with no approvedBy.answer/);
});
