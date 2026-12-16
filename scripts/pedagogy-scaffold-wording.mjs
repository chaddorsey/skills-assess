#!/usr/bin/env node
// Plan 018, unit W0 (docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md, "W0: the wording table,
// its guard, and the owner's review sheet"; technical decision TD5): the flood scaffolding wording, from the authored
// table to the two things built from it.
//   node scripts/pedagogy-scaffold-wording.mjs           write both outputs
//   node scripts/pedagogy-scaffold-wording.mjs --check   exit 1 if the table fails its checks or an output would change
//
// Input (read, never written): docs/pedagogy/store/authored/scaffold-wording-flood.json (rows W1-* to W15-*, each with
// a status; imported once from the hand-written drafting sheet docs/pedagogy/review/flood-scaffold-wording-2026-12-05.md,
// which this script never reads or writes).
// Outputs:
//  - packages/contracts/src/statements/scaffold-wording-flood.ts: FLOOD_SCAFFOLD_WORDS, one entry per row (id, status,
//    text, parts, statement). Nothing else from the row is copied: no where, source or alternative is shown.
//    apps/activity/src/features/scaffold-words.ts reads it and shows a row's words only when the row is approved (or
//    only reuses approved words) or the page has drafts=1.
//  - the review sheet named by the table's `sheet` (dated by its `date`, not by the day of the run, so two runs give the
//    same bytes): every row with its where, draft, alternative, source, flag and status, and a blank for the owner.
//    A sheet the owner has filled is never regenerated: unit W1 reads the owner's marks back into the authored table.
//  - packages/contracts/src/statements/scaffold-wording-common.ts (plan 019, unit A5, option (b)): COMMON_SCAFFOLD_WORDS,
//    the rows listed by id in docs/pedagogy/store/authored/scaffold-wording-common.json (the rows that name no
//    simulation), each read from the flood table and written exactly as FLOOD_SCAFFOLD_WORDS writes it. No row moves:
//    the flood table keeps all its rows and stays the one place their words and statuses change.
//  - packages/contracts/src/statements/scaffold-wording-flood-starters.ts (plan 019, unit F1): FLOOD_STARTER_WORDS, the
//    authored document's `starters` (rows W-ST-*, the words of flood's optional sentence starter, all draft), each row
//    written as FLOOD_SCAFFOLD_WORDS writes it. They are not in `rows`, so neither the flood table nor the sheet changes.
//  - packages/contracts/src/statements/scaffold-wording-flood-companions.ts (plan 016, unit L2): FLOOD_COMPANION_WORDS, the
//    authored document's `companions` (rows W-CO-*, the words of the model tabs on the open flood page, all draft: OL4,
//    the owner's alone), each row written by rowLine, as the starters are. Neither the flood table nor the sheet changes.
//  - packages/contracts/src/statements/scaffold-wording-lab-starters.ts (plan 016, unit L4): LAB_STARTER_WORDS, the
//    authored document's `labStarters` (rows W-ST-lab-*, the words of the optional sentence starter on the guided Lab
//    pages, all draft: OL5, the owner's alone), each row written by rowLine. Neither the flood table, the flood starter
//    table nor the sheet changes.
//  - packages/contracts/src/statements/scaffold-wording-lab-run-card.ts (plan 016, unit L6a): LAB_RUN_CARD_WORDS, the
//    authored document's `labRunCard` (rows W-RC-lab-*, the setup lines of a saved Lab run's card, all draft: OL7, the
//    owner's alone), each row written by rowLine. Neither the flood table, the other tables nor the sheet changes.
//  - packages/contracts/src/statements/scaffold-wording-lab-choices.ts (plan 016, unit L6c (b)): LAB_CHOICE_WORDS, the
//    authored document's `labChoices` (rows W-CH-lab-*, the label of a saved Lab run among the statement card's evidence
//    choices on the companion page, all draft: the owner's alone), each row written by rowLine. Neither the flood table,
//    the other tables nor the sheet changes.
//  - packages/contracts/src/statements/scaffold-wording-lab-link.ts (plan 016, unit L8): LAB_LINK_WORDS, the authored
//    document's `labLink` (rows W-LK-*, the words of the move ask:link, all draft: OL9, the owner's alone), each row
//    written by rowLine. Neither the flood table, the other tables nor the sheet changes.
//  - packages/contracts/src/statements/scaffold-wording-flood-context.ts (plan 020, unit CX1): FLOOD_CONTEXT_WORDS, the
//    authored document's `context` (rows W-CX-*, the words of the activity context slides, page cards and the open
//    page's orientation slides, and the deck's controls, all draft; the central questions are CQ1's, not copied here),
//    each row written by rowLine. Neither the flood table, the other tables nor the sheet changes.
//  - packages/contracts/src/statements/scaffold-wording-flood-questions.ts (plan 020, unit CQ1): FLOOD_QUESTION_WORDS, the
//    authored document's `questionWords` (rows W-CQ-*, the words of the central question's controls on the open flood
//    page: two approved in the owner's own words, one approved-reuse, one draft), each row written by rowLine. Neither
//    the flood table, the other tables nor the sheet changes. The questions themselves are scripts/pedagogy-questions.mjs's.
//  - packages/contracts/src/statements/scaffold-wording-notebook.ts (plan 020, unit NB1): NOTEBOOK_WORDS, the authored
//    document's `notebook` (rows W-NB-*, the notebook's tab names and its expand control's label, common to every
//    simulation that mounts the notebook; approved by the owner 2026-12-08), each row written by rowLine. Neither the flood
//    table, the other tables nor the sheet changes.
//  - packages/contracts/src/statements/scaffold-wording-claims.ts (plan 020, unit CL1): CLAIM_CARD_WORDS, the authored
//    document's `claimCards` (rows W-CL-*, the words of the claim cards in the notebook's "My claims" tab: four approved
//    in the owner's own words, the rest draft), each row written by rowLine. Neither the flood table, the other tables
//    nor the sheet changes.
//  - packages/contracts/src/statements/scaffold-wording-claim-test.ts (plan 021, unit OX9): CLAIM_TEST_WORDS, the authored
//    document's `claimTest` (rows W-CT-*, the words of "Test this" on an answered statement card and of the new "I think"
//    card it opens; all draft), each row written by rowLine. Their own key, not `claimCards`: the claim cards are
//    refused while any W-CL row may not be shown. Neither the flood table, the other tables nor the sheet changes.
//  - packages/contracts/src/statements/scaffold-wording-flood-framing.ts (plan 020, unit FR2): FLOOD_FRAMING_WORDS, the
//    authored document's `framing` (rows W-FR-*, the framing lines of the flood activity pages: frame lines on the
//    question card, affordance captions on page-tour steps, the a3p4 and a5p5 invitations and the open deck's slide-2
//    lines; docs/pedagogy/review/framing-flood-2026-12-09.md, approved in plan 020's round 3), each row written by
//    rowLine. Draft, approved or withdrawn; an approved row's text is the words of its A or B cell, or words its
//    approvedBy answer quotes exactly (the owner's own text, as a2p1's frame). Neither the flood table, the other tables
//    nor the sheet changes.
//  - packages/contracts/src/statements/scaffold-wording-change-my-mind.ts (plan 024, unit CM1): CHANGE_MY_MIND_WORDS,
//    the authored document's `changeMyMind` (rows W-CM-*, the words of the "Change my mind" panel and one row per
//    worded move of the sibling's closed menu), each row written by rowLine; all drafts.
//  - packages/contracts/src/statements/scaffold-wording-storyboard.ts (plan 025, unit SB-G): STORYBOARD_WORDS, the
//    authored document's `storyboard` (rows W-SB-*, the words of the storyboard, apps/activity/src/storyboard/; they name
//    no simulation), each row written by rowLine. Draft or approved; an approved row's text is its A or B cell's words,
//    or words its approvedBy answer quotes exactly (the Change my mind rows' rule). Plan 025 round 5 approved every
//    W-SB word of docs/completion/025-SBE.md and the axis word "Hours"; round 6 (unit SB-H) approved the six drafts
//    W-SB-replay-goto, W-SB-too-large and W-SB-wf-sparks, -fastest, -length, -hours.
//  - packages/contracts/src/statements/scaffold-wording-flood-prove.ts (plan 020, unit PW1): FLOOD_PROVE_WORDS, the
//    authored document's `prove` (rows W-PW-*, the words of the "Prove me wrong" card, features/prove.ts), each row
//    written by rowLine. Neither the flood table, the other tables nor the sheet changes. Its heading is the owner's own
//    words, "Prove me wrong:" (plan 020, last sections, verbatim), approved; it holds a word of the forbidden list below.
//    Only in this list, and only on an approved row whose `ownerWords` quotes the owner's sentence holding the row's
//    exact words, is a forbidden word let through (the design rule is about verdicts on the student; this is the
//    owner's heading for a claim the student is invited to disprove). Every other row of every list is checked as before.
//  - packages/contracts/src/statements/scaffold-wording-wildfire.ts (plan 019, unit R2): WILDFIRE_SCAFFOLD_WORDS, the rows
//    of docs/pedagogy/store/authored/scaffold-wording-wildfire.json (W5-W-* resource cards, W6-W-* the "About this
//    model" note; R0's proposals with the owner's R1 marks, docs/completion/019-R1.md), each written by rowLine. Checked
//    by the same row rules, ids W<n>-W-<name>, and every sentence of an approved row's words found in its A or B cell
//    (the owner chose A or B; R2 only applies the choice), or, for flood's W9 form "Word: words." (amendment 2026-12-07,
//    plan 019 section 6e), the cell's `word: "words"` (isLabelForm). No review sheet is written for it: the owner's filled sheet,
//    docs/pedagogy/review/wildfire-resources.md, is never regenerated.
//  - packages/contracts/src/statements/scaffold-wording-wildfire-engine.ts (plan 020, unit WF2): WILDFIRE_ENGINE_DRAFT_WORDS,
//    the wildfire table's `engineDrafts` (rows W-EN-W-*, draft words for the causal engine's rows 2, 3 and 4 on the wind
//    page; drafted by WF2, approved by the owner's round 2 and wired by plan 020 unit AP2), each written by rowLine, and
//    their review line (the table's `engineDraftsSheet`).
//  - packages/contracts/src/statements/scaffold-wording-wildfire-glosses.ts (plan 019, unit F3): WILDFIRE_GLOSS_WORDS, the
//    wildfire table's `glosses` (rows W4-W-*, the words of wildfire's glosses, all draft: the owner's alone), each row
//    written by rowLine. Which gloss shows which row is docs/pedagogy/store/authored/glosses-wildfire.json
//    (scripts/pedagogy-glosses.mjs, which also writes their review sheet).
//
// Fails (with every problem named) if: an id is repeated or not of the form W<n>-<name>, or its section is not its
// prefix; a status is not one of draft, approved, approved-reuse, withdrawn; an approved row has no approvedBy naming
// the sheet and the answer, or no words; an approved-reuse row has no reuses, or its words are not the exact string in
// the file it cites, or (for a statement on a sign) the statement is not an approved flood statement whose words are the
// ones quoted in the row's draft cell; a statement's words are copied into text or parts; a withdrawn row has no
// answer and note; a draft row's text or parts are not what its draft cell holds; a forbidden word of plan 010 design
// rule 4 (with fair and confounded, packages/reporting/src/boundaries.test.ts) is in any string a student could see.
// Output bytes depend on the input only.
//
// Plan 023, unit EC8 (docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md, "EC8 — the words of the
// scaffolding"): also the Evolution Readiness wording, a document of its own (the section "Plan 023, unit EC8" at the
// end of this file). Flood's, wildfire's and the common tables and sheets above are written exactly as before.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';

export const AUTHORED = 'docs/pedagogy/store/authored/scaffold-wording-flood.json';
export const TS_OUT = 'packages/contracts/src/statements/scaffold-wording-flood.ts';
// Plan 019, unit A5: the common id list and the table built from it.
export const COMMON = 'docs/pedagogy/store/authored/scaffold-wording-common.json';
export const COMMON_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-common.ts';
// Plan 019, unit F1: the starter rows' table.
export const STARTERS_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-flood-starters.ts';
// Plan 016, unit L2: the model tabs' rows' table.
export const COMPANIONS_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-flood-companions.ts';
// Plan 016, unit L4: the Lab's starter rows' table.
export const LAB_STARTERS_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-lab-starters.ts';
// Plan 016, unit L6a: the Lab run card's rows' table.
export const LAB_RUN_CARD_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-lab-run-card.ts';
// Plan 016, unit L6c (b): the Lab run choice label's table.
export const LAB_CHOICES_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-lab-choices.ts';
// Plan 016, unit L8: the ask:link rows' table.
export const LAB_LINK_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-lab-link.ts';
// Plan 031, unit G (G1): the words of flood's and the Lab's tour-only control glosses (the authored document's
// `tourGlosses`, rows W4-tour-*, section W4), the owner's round-12 words, every one approved. Under their own key, not in
// `rows`, so the 88 rows of the drafting sheet and its generated sheet stay as they are (the pattern of `labLink`).
export const FLOOD_TOUR_GLOSS_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-flood-tour-glosses.ts';
export const FLOOD_TOUR_GLOSS_ID = /^W4-tour-[a-z0-9-]+$/;
// Plan 020, unit CX1: the context slides' rows' table.
export const CONTEXT_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-flood-context.ts';
// Plan 020, unit CQ1: the central question's control rows' table.
export const QUESTION_WORDS_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-flood-questions.ts';
// Plan 020, unit NB1: the notebook's rows' table.
export const NOTEBOOK_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-notebook.ts';
// Plan 020, unit CL1: the claim cards' rows' table.
export const CLAIM_CARDS_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-claims.ts';
// Plan 021, unit OX9: the "Test this" rows' table.
export const CLAIM_TEST_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-claim-test.ts';
// Plan 020, unit PW1: the "Prove me wrong" card's rows' table.
export const PROVE_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-flood-prove.ts';
// Plan 020, unit FR2: the framing rows' table.
export const FRAMING_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-flood-framing.ts';
// Plan 024, unit CM1: the "Change my mind" panel's and the sibling's moves' rows' table.
export const CHANGE_MY_MIND_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-change-my-mind.ts';
// Plan 025, unit SB-G: the storyboard rows' table.
export const STORYBOARD_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-storyboard.ts';
// Plan 019, unit R2: the wildfire resource wording.
export const WILDFIRE_AUTHORED = 'docs/pedagogy/store/authored/scaffold-wording-wildfire.json';
export const WILDFIRE_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-wildfire.ts';
// Plan 019, unit F3: the wildfire gloss wording (the wildfire table's `glosses`).
export const WILDFIRE_GLOSS_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-wildfire-glosses.ts';
// Plan 019, unit G2b: wildfire's draft variants of the common picker rows W15-stopped and W15-ended-early (the wildfire
// table's `runLabels`), and the owner's review line for them (the table's `runLabelsSheet`, generated; blank answers).
export const WILDFIRE_RUN_LABELS_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-wildfire-run-labels.ts';
export const WILDFIRE_RUN_LABEL_ID = /^W15-W-[a-z0-9-]+$/;
export const WILDFIRE_RUN_LABEL_SECTION = 'W15-W';
export const WILDFIRE_GLOSS_ID = /^W4-W-[a-z0-9-]+$/;
// Plan 020, unit WF2: draft words for the causal engine's rows 2, 3 and 4 on a page compared across runs (a2p4), the
// wildfire table's `engineDrafts` (rows W-EN-W-*), and their review line (the table's `engineDraftsSheet`, generated).
// Plan 020, unit AP2: approved by the owner's decisions review, round 2, and wired (docs/completion/020-AP2.md).
export const WILDFIRE_ENGINE_DRAFTS_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-wildfire-engine.ts';
export const WILDFIRE_ENGINE_DRAFT_ID = /^W-EN-W-[a-z0-9-]+$/;
// Plan 020, unit WF7 (docs/completion/020-WF7.md): the words of the optional sentence starter in wildfire's claim-card
// box, the wildfire table's `starters` (rows W-ST-W-*, every one approved by the owner's "build it", plan 020's section
// "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)").
export const WILDFIRE_STARTERS_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-wildfire-starters.ts';
export const WILDFIRE_STARTER_ID = /^W-ST-W-[a-z0-9-]+$/;
export const WILDFIRE_STARTER_SECTION = 'W-ST-W';
export const WILDFIRE_STARTER_PLAN = 'docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md';
export const WILDFIRE_STARTER_SECTION_TITLE = "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)";
// The two words D-3 B leaves out: offered nowhere (no row may hold them).
export const WILDFIRE_STARTER_LEFT_OUT = { 'W-ST-W-variable-wind-direction': 'wind direction', 'W-ST-W-outcome-intensity': "the fire's intensity" };
// The box's own lines and directions, each a copy of flood's approved row of the same name (D-5 A).
export const WILDFIRE_STARTER_COPIES = ['legend', 'choose', 'slot-variable', 'slot-outcome', 'slot-direction', 'sentence', 'direction-increase', 'direction-decrease', 'direction-stay-the-same'];
export const WILDFIRE_ENGINE_DRAFT_SECTION = 'W-EN-W';
// The engine's own word rules (apps/activity/src/engine/policy/words.ts, enforced there by words.test.ts): at most 140
// characters; amendment 47's words never in a sentence shown before the student has set up a comparison (row 2).
export const ENGINE_SENTENCE_MAX = 140;
export const ENGINE_EARLY_FORBIDDEN = ['test', 'compare', 'experiment', 'control', 'variable'];
export const WILDFIRE_GLOSS_SECTION = 'W4-W';
export const WILDFIRE_ID = /^W\d+-W-[a-z0-9-]+$/;
const APPROVED_FLOOD = 'docs/pedagogy/store/approved-statements-flood.json';
export const STATUSES = ['draft', 'approved', 'approved-reuse', 'withdrawn'];
// Plan 019, unit M2 (the owner's G2 mark 5=A, 2026-12-07): the starter, companion and Lab lists, drafted one row at a
// time and "every one a draft" until then, may now hold rows the owner approved (checkRows then asks for `approvedBy`
// naming the sheet and the answer). Was: every row of those lists `draft`.
export const DRAFT_OR_APPROVED = ['draft', 'approved'];
export const FORBIDDEN = ['correct', 'incorrect', 'wrong', 'failed', 'mistake', 'properly', 'fair', 'confounded'];

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');

// The strings a row's draft cell holds: one quoted string (text), or several (parts), or none (a decision).
export function wordsOfCell(a) {
  const one = /^"([^"]*)"$/.exec(a);
  if (one) return { text: one[1], parts: [] };
  if (a.startsWith('**')) return { text: null, parts: [] };
  return { text: null, parts: [...a.matchAll(/"([^"]*)"/g)].map((m) => m[1]) };
}

function approvedFloodWords(readFile) {
  const doc = JSON.parse(readFile(APPROVED_FLOOD));
  const rows = doc.rows ?? doc.statements ?? doc;
  const m = new Map();
  for (const r of Array.isArray(rows) ? rows : Object.values(rows)) {
    if (r.decision === 'approve') m.set(r.id, r.original);
    else if (r.decision === 'edit') m.set(r.id, r.new_wording);
  }
  return m;
}

export function checkTable(doc, readFile = readRoot) {
  const errs = [];
  const e = (m) => errs.push(`W0: ${m}`);
  const sections = new Set((doc.sections || []).map((s) => s.id));
  const seen = new Set();
  let approvedWords = null;
  const statementWords = () => (approvedWords ??= approvedFloodWords(readFile));
  checkRows(doc.rows || [], { idRe: /^W\d+-[a-z0-9-]+$/, idShape: 'W<n>-<name>', sections, seen, statementWords, readFile, e });
  // Plan 019, unit F1: the starter rows (W-ST-*), kept under their own key; checked by the same rules, ids unique across
  // both lists, and every one a draft (the owner's words: OD3; a later status comes only from the owner's marks).
  if (doc.starters !== undefined) {
    if (!Array.isArray(doc.starters)) e('starters is not a list');
    else {
      checkRows(doc.starters, { idRe: STARTER_ID, idShape: 'W-ST-<name>', sections: new Set([STARTER_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.starters) if (!DRAFT_OR_APPROVED.includes(r.status)) e(`${r.id}: a starter row is ${r.status}; F1 drafts them, and only the owner's marks change a status`);
    }
  }
  // Plan 016, unit L2: the model tabs' rows (W-CO-*), kept under their own key, checked as the starter rows are; every one
  // a draft (OL4, the owner's alone; a later status comes only from the owner's marks).
  if (doc.companions !== undefined) {
    if (!Array.isArray(doc.companions)) e('companions is not a list');
    else {
      checkRows(doc.companions, { idRe: COMPANION_ID, idShape: 'W-CO-<name>', sections: new Set([COMPANION_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.companions) if (!DRAFT_OR_APPROVED.includes(r.status)) e(`${r.id}: a companion row is ${r.status}; L2 drafts them, and only the owner's marks change a status`);
    }
  }
  // Plan 016, unit L4: the Lab's starter rows (W-ST-lab-*), under their own key, checked as the starter rows are (ids
  // unique across every list); every one a draft (OL5, the owner's alone; a later status comes only from the owner's marks).
  if (doc.labStarters !== undefined) {
    if (!Array.isArray(doc.labStarters)) e('labStarters is not a list');
    else {
      checkRows(doc.labStarters, { idRe: LAB_STARTER_ID, idShape: 'W-ST-lab-<name>', sections: new Set([STARTER_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.labStarters) if (!DRAFT_OR_APPROVED.includes(r.status)) e(`${r.id}: a Lab starter row is ${r.status}; L4 drafts them, and only the owner's marks change a status`);
    }
  }
  // Plan 016, unit L6a: the Lab run card's rows (W-RC-lab-*), under their own key, checked as the starter rows are (ids
  // unique across every list); every one a draft (OL7, the owner's alone; a later status comes only from the owner's marks).
  if (doc.labRunCard !== undefined) {
    if (!Array.isArray(doc.labRunCard)) e('labRunCard is not a list');
    else {
      checkRows(doc.labRunCard, { idRe: LAB_RUN_CARD_ID, idShape: 'W-RC-lab-<name>', sections: new Set([LAB_RUN_CARD_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.labRunCard) if (!DRAFT_OR_APPROVED.includes(r.status)) e(`${r.id}: a Lab run card row is ${r.status}; L6a drafts them, and only the owner's marks change a status`);
    }
  }
  // Plan 016, unit L6c (b): the Lab run choice label's rows (W-CH-lab-*), under their own key, checked as the starter rows
  // are (ids unique across every list); every one a draft (the owner's alone; a later status comes only from the owner's marks).
  if (doc.labChoices !== undefined) {
    if (!Array.isArray(doc.labChoices)) e('labChoices is not a list');
    else {
      checkRows(doc.labChoices, { idRe: LAB_CHOICE_ID, idShape: 'W-CH-lab-<name>', sections: new Set([LAB_CHOICE_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.labChoices) if (!DRAFT_OR_APPROVED.includes(r.status)) e(`${r.id}: a Lab choice row is ${r.status}; L6c (b) drafts them, and only the owner's marks change a status`);
    }
  }
  // Plan 016, unit L8: the ask:link rows (W-LK-*), under their own key, checked as the starter rows are (ids unique
  // across every list); every one a draft (OL9, the owner's alone; a later status comes only from the owner's marks).
  if (doc.labLink !== undefined) {
    if (!Array.isArray(doc.labLink)) e('labLink is not a list');
    else {
      checkRows(doc.labLink, { idRe: LAB_LINK_ID, idShape: 'W-LK-<name>', sections: new Set([LAB_LINK_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.labLink) if (!DRAFT_OR_APPROVED.includes(r.status)) e(`${r.id}: an ask:link row is ${r.status}; L8 drafts them, and only the owner's marks change a status`);
    }
  }
  // Plan 031, unit G (G1): the tour-only gloss rows (W4-tour-*), under their own key, ids unique across every list;
  // every one approved (only the owner's words are ever shown by a tour; features/tour-glosses.ts).
  if (doc.tourGlosses !== undefined) {
    if (!Array.isArray(doc.tourGlosses)) e('tourGlosses is not a list');
    else {
      checkRows(doc.tourGlosses, { idRe: FLOOD_TOUR_GLOSS_ID, idShape: 'W4-tour-<name>', sections: new Set(['W4']), seen, statementWords, readFile, e });
      for (const r of doc.tourGlosses) if (r.status !== 'approved') e(`${r.id}: a tour gloss row is ${r.status}, not approved (a tour shows approved words only)`);
    }
  }
  // Plan 020, unit CX1: the context rows (W-CX-*), under their own key, checked as the starter rows are (ids unique
  // across every list). A row is a draft until the owner's marks (CX2: approved, or withdrawn). The central questions are not here: a deck's last card
  // reads them from the curriculum's `questions` member (CQ1's FLOOD_QUESTIONS, scripts/pedagogy-questions.mjs); the
  // merge of CQ1 and CX1 retired the rows W-CX-q-a1 to W-CX-q-a5 that copied them (docs/completion/020-CX1.md).
  if (doc.context !== undefined) {
    if (!Array.isArray(doc.context)) e('context is not a list');
    else {
      checkRows(doc.context, { idRe: CONTEXT_ID, idShape: 'W-CX-<name>', sections: new Set([CONTEXT_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.context) {
        // Plan 020, unit CX2: a row the owner's review takes out (the open-3 slide's title) is withdrawn, kept so its id
        // stays readable, as in rows; approved-reuse is still refused (a slide names a reused row by id instead).
        if (![...DRAFT_OR_APPROVED, 'withdrawn'].includes(r.status)) e(`${r.id}: a context row is ${r.status}; CX1 drafts them, and only the owner's marks change a status`);
        if (/^W-CX-q-/.test(r.id)) e(`${r.id}: a central question is read from the curriculum's questions member, not copied here`);
      }
    }
  }
  // Plan 020, unit CQ1: the central question's control rows (W-CQ-*), under their own key, checked by W0's rules (ids
  // unique across every list). A row is a draft, approved (the owner's own words: approvedBy, W0's rule) or
  // approved-reuse (W0's rule: the reused words are found in the file it cites; shown only once the place is confirmed).
  if (doc.questionWords !== undefined) {
    if (!Array.isArray(doc.questionWords)) e('questionWords is not a list');
    else {
      checkRows(doc.questionWords, { idRe: QUESTION_WORD_ID, idShape: 'W-CQ-<name>', sections: new Set([QUESTION_WORD_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.questionWords) if (r.statement !== undefined) e(`${r.id}: a question control row names no statement`);
    }
  }
  // Plan 020, unit NB1: the notebook's rows (W-NB-*), under their own key, checked as the starter rows are (ids unique
  // across every list); every one a draft (the owner's alone; a later status comes only from the owner's marks).
  if (doc.notebook !== undefined) {
    if (!Array.isArray(doc.notebook)) e('notebook is not a list');
    else {
      checkRows(doc.notebook, { idRe: NOTEBOOK_ID, idShape: 'W-NB-<name>', sections: new Set([NOTEBOOK_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.notebook) if (!DRAFT_OR_APPROVED.includes(r.status)) e(`${r.id}: a notebook row is ${r.status}; NB1 drafts them, and only the owner's marks change a status`);
    }
  }
  // Plan 020, unit CL1: the claim cards' rows (W-CL-*), under their own key, draft or approved (the owner's own words).
  if (doc.claimCards !== undefined) {
    if (!Array.isArray(doc.claimCards)) e('claimCards is not a list');
    else {
      checkRows(doc.claimCards, { idRe: CLAIM_CARD_ID, idShape: 'W-CL-<name>', sections: new Set([CLAIM_CARD_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.claimCards) if (!DRAFT_OR_APPROVED.includes(r.status)) e(`${r.id}: a claim card row is ${r.status}; CL1 drafts them, and only the owner's marks change a status`);
    }
  }
  // Plan 021, unit OX9: the "Test this" rows (W-CT-*), under their own key, draft or approved.
  if (doc.claimTest !== undefined) {
    if (!Array.isArray(doc.claimTest)) e('claimTest is not a list');
    else {
      checkRows(doc.claimTest, { idRe: CLAIM_TEST_ID, idShape: 'W-CT-<name>', sections: new Set([CLAIM_TEST_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.claimTest) if (!DRAFT_OR_APPROVED.includes(r.status)) e(`${r.id}: a Test this row is ${r.status}; OX9 drafts them, and only the owner's marks change a status`);
    }
  }
  // Plan 020, unit PW1: the "Prove me wrong" card's rows (W-PW-*), under their own key, draft or approved.
  if (doc.prove !== undefined) {
    if (!Array.isArray(doc.prove)) e('prove is not a list');
    else {
      checkRows(doc.prove, { idRe: PROVE_ID, idShape: 'W-PW-<name>', sections: new Set([PROVE_SECTION]), seen, statementWords, readFile, e, ownerWords: true });
      for (const r of doc.prove) if (!DRAFT_OR_APPROVED.includes(r.status)) e(`${r.id}: a Prove me wrong row is ${r.status}; PW1 drafts them, and only the owner's marks change a status`);
    }
  }
  // Plan 020, unit FR2: the framing rows (W-FR-*), under their own key, checked by W0's rules (ids unique across every
  // list). A row is a draft, approved (round 3) or withdrawn (a line the best guess drops). An approved row's words are
  // its A cell's or its B cell's (the owner chose a drafted option), or words its approvedBy answer quotes exactly (the
  // owner's own text: W-FR-a2p1-frame), as the wildfire table's D2 rule: no words are written that no one approved.
  if (doc.framing !== undefined) {
    if (!Array.isArray(doc.framing)) e('framing is not a list');
    else {
      checkRows(doc.framing, { idRe: FRAMING_ID, idShape: 'W-FR-<name>', sections: new Set([FRAMING_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.framing) {
        if (![...DRAFT_OR_APPROVED, 'withdrawn'].includes(r.status)) e(`${r.id}: a framing row is ${r.status}; F1 drafts them, and only the owner's marks change a status`);
        if (r.statement !== undefined) e(`${r.id}: a framing row names no statement`);
        if ((r.parts || []).length) e(`${r.id}: a framing row is one line (no parts)`);
        if (r.status === 'approved' && typeof r.text === 'string') {
          const cells = [wordsOfCell(r.a || '').text, wordsOfCell(r.b || '').text];
          const quoted = typeof r.approvedBy?.answer === 'string' && r.approvedBy.answer.includes(`"${r.text}"`);
          if (!cells.includes(r.text) && !quoted) e(`${r.id}: approved text is neither its A or B cell's words nor words its approvedBy answer quotes`);
        }
      }
    }
  }
  // Plan 024, unit CM1: the "Change my mind" rows (W-CM-*), under their own key, draft or approved; one row
  // W-CM-move-<move> for each worded move of the closed menu (CHANGE_MY_MIND_WORDED_MOVES), and no other move row.
  if (doc.changeMyMind !== undefined) {
    if (!Array.isArray(doc.changeMyMind)) e('changeMyMind is not a list');
    else {
      checkRows(doc.changeMyMind, { idRe: CHANGE_MY_MIND_ID, idShape: 'W-CM-<name>', sections: new Set([CHANGE_MY_MIND_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.changeMyMind) if (!DRAFT_OR_APPROVED.includes(r.status)) e(`${r.id}: a Change my mind row is ${r.status}; CM1 drafts them, and only the owner's marks change a status`);
      // Plan 024, unit AP4 (the owner's round 4 approved every W-CM row as drafted): an approved row's words are its A or
      // B cell's, or words its approvedBy answer quotes exactly (the framing rows' rule), so no word is shown that no one
      // approved. Was: no check of an approved row's text (every row was a draft, held to its draft cell by checkRows).
      for (const r of doc.changeMyMind) {
        if (r.status !== 'approved' || typeof r.text !== 'string') continue;
        const cells = [wordsOfCell(r.a || '').text, wordsOfCell(r.b || '').text];
        const quoted = typeof r.approvedBy?.answer === 'string' && r.approvedBy.answer.includes(`"${r.text}"`);
        if (!cells.includes(r.text) && !quoted) e(`${r.id}: approved text is neither its A or B cell's words nor words its approvedBy answer quotes`);
      }
      const moves = doc.changeMyMind.filter((r) => r.id.startsWith('W-CM-move-')).map((r) => r.id.slice('W-CM-move-'.length));
      for (const m of CHANGE_MY_MIND_WORDED_MOVES) if (!moves.includes(m)) e(`W-CM-move-${m}: the move ${m} has no word row`);
      for (const m of moves) if (!CHANGE_MY_MIND_WORDED_MOVES.includes(m)) e(`W-CM-move-${m}: ${m} is not a worded move of the menu (${CHANGE_MY_MIND_WORDED_MOVES.join(', ')})`);
    }
  }
  // Plan 025, unit SB-G: the storyboard rows (W-SB-*), under their own key, checked by W0's rules (ids unique across
  // every list). Draft or approved, one line each, no statement; an approved row's words are its A or B cell's, or
  // words its approvedBy answer quotes exactly (the Change my mind rows' rule).
  if (doc.storyboard !== undefined) {
    if (!Array.isArray(doc.storyboard)) e('storyboard is not a list');
    else {
      checkRows(doc.storyboard, { idRe: STORYBOARD_ID, idShape: 'W-SB-<name>', sections: new Set([STORYBOARD_SECTION]), seen, statementWords, readFile, e });
      for (const r of doc.storyboard) {
        if (!DRAFT_OR_APPROVED.includes(r.status)) e(`${r.id}: a storyboard row is ${r.status}; only draft or approved`);
        if (r.statement !== undefined) e(`${r.id}: a storyboard row names no statement`);
        if ((r.parts || []).length) e(`${r.id}: a storyboard row is one line (no parts)`);
        if (r.status !== 'approved' || typeof r.text !== 'string') continue;
        const cells = [wordsOfCell(r.a || '').text, wordsOfCell(r.b || '').text];
        const quoted = typeof r.approvedBy?.answer === 'string' && r.approvedBy.answer.includes(`"${r.text}"`);
        if (!cells.includes(r.text) && !quoted) e(`${r.id}: approved text is neither its A or B cell's words nor words its approvedBy answer quotes`);
      }
    }
  }
  for (const s of doc.sections || []) if (!/^W\d+$/.test(s.id)) e(`section id "${s.id}"`);
  if (typeof doc.sheet !== 'string' || !doc.sheet.startsWith('docs/pedagogy/review/') || doc.sheet === doc.drafting) e(`sheet "${doc.sheet}" must be a new file under docs/pedagogy/review/, not the drafting sheet`);
  return errs;
}

// Plan 019, unit F1: the starter rows' id form and section.
export const STARTER_ID = /^W-ST-[a-z0-9-]+$/;
export const STARTER_SECTION = 'W-ST';
// Plan 016, unit L2: the model tabs' rows' id form and section.
export const COMPANION_ID = /^W-CO-[a-z0-9-]+$/;
export const COMPANION_SECTION = 'W-CO';
// Plan 016, unit L4: the Lab's starter rows' id form (section W-ST, as flood's starters).
export const LAB_STARTER_ID = /^W-ST-lab-[a-z0-9-]+$/;
// Plan 016, unit L6a: the Lab run card's rows' id form and section.
export const LAB_RUN_CARD_ID = /^W-RC-lab-[a-z0-9-]+$/;
export const LAB_RUN_CARD_SECTION = 'W-RC';
// Plan 016, unit L6c (b): the Lab run choice label's rows' id form and section.
export const LAB_CHOICE_ID = /^W-CH-lab-[a-z0-9-]+$/;
export const LAB_CHOICE_SECTION = 'W-CH';
// Plan 020, unit CQ1: the central question's control rows' id form and section.
export const QUESTION_WORD_ID = /^W-CQ-[a-z0-9-]+$/;
export const QUESTION_WORD_SECTION = 'W-CQ';
// Plan 020, unit NB1: the notebook's rows' id form and section.
export const NOTEBOOK_ID = /^W-NB-[a-z0-9-]+$/;
export const NOTEBOOK_SECTION = 'W-NB';
// Plan 020, unit CL1: the claim cards' rows' id form and section.
export const CLAIM_CARD_ID = /^W-CL-[a-z0-9-]+$/;
export const CLAIM_CARD_SECTION = 'W-CL';
// Plan 021, unit OX9: the "Test this" rows' id form and section.
export const CLAIM_TEST_ID = /^W-CT-[a-z0-9-]+$/;
export const CLAIM_TEST_SECTION = 'W-CT';
// Plan 016, unit L8: the ask:link rows' id form and section.
export const LAB_LINK_ID = /^W-LK-[a-z0-9-]+$/;
export const LAB_LINK_SECTION = 'W-LK';
// Plan 020, unit CX1: the context rows' id form and section.
export const CONTEXT_ID = /^W-CX-[a-z0-9-]+$/;
export const CONTEXT_SECTION = 'W-CX';
// Plan 020, unit FR2: the framing rows' id form and section.
export const FRAMING_ID = /^W-FR-[a-z0-9-]+$/;
export const FRAMING_SECTION = 'W-FR';
// Plan 020, unit PW1: the "Prove me wrong" card's rows' id form and section.
export const PROVE_ID = /^W-PW-[a-z0-9-]+$/;
export const PROVE_SECTION = 'W-PW';
// Plan 024, unit CM1: the "Change my mind" rows' id form and section, and the moves of the closed menu that have words
// (packages/contracts/src/evidence.ts CMM_MOVES without "close", which packs up and says nothing; a vitest test,
// apps/activity/src/features/change-my-mind.test.ts, checks the two lists agree).
export const CHANGE_MY_MIND_ID = /^W-CM-[a-z0-9-]+$/;
export const CHANGE_MY_MIND_SECTION = 'W-CM';
export const CHANGE_MY_MIND_WORDED_MOVES = ['ask-for-run', 'ask-which', 'not-yet', 'reconsider', 'concede'];
// Plan 025, unit SB-G: the storyboard rows' id form and section.
export const STORYBOARD_ID = /^W-SB-[a-z0-9-]+$/;
export const STORYBOARD_SECTION = 'W-SB';

// One list of rows, checked by W0's rules (moved here unchanged from checkTable so the starter rows share them).
function checkRows(rows, { idRe, idShape, sections, seen, statementWords, readFile, e, ownerWords = false }) {
  for (const r of rows) {
    const id = r.id;
    if (!idRe.test(id)) e(`row id "${id}" is not ${idShape}`);
    if (seen.has(id)) e(`row id ${id} appears twice`);
    seen.add(id);
    if (!sections.has(r.section) || !id.startsWith(`${r.section}-`)) e(`${id}: section ${r.section} is not its prefix or not a section`);
    if (!STATUSES.includes(r.status)) e(`${id}: status "${r.status}" is not one of ${STATUSES.join(', ')}`);
    if (r.text !== null && typeof r.text !== 'string') e(`${id}: text is neither a string nor null`);
    if (!Array.isArray(r.parts)) e(`${id}: parts is not a list`);
    const shown = [r.text, ...(r.parts || [])].filter((x) => typeof x === 'string');
    if (r.status === 'approved') {
      const by = r.approvedBy;
      if (!by || typeof by.sheet !== 'string' || !by.sheet || typeof by.answer !== 'string' || !by.answer) e(`${id}: approved with no approvedBy naming the sheet and the answer`);
      if (!shown.length) e(`${id}: approved with no words`);
    } else if (r.approvedBy !== undefined) e(`${id}: approvedBy on a row that is ${r.status}`);
    if (r.status === 'approved-reuse') {
      if (!r.reuses || !r.reuses.file || !r.reuses.symbol) e(`${id}: approved-reuse with no reuses (file and symbol)`);
      else if (r.statement) {
        const words = statementWords().get(r.statement);
        if (words === undefined) e(`${id}: ${r.statement} is not an approved flood statement`);
        else if (!r.a.includes(`"${words}"`)) e(`${id}: the draft cell does not quote ${r.statement}'s approved words exactly`);
        if (r.text !== null || (r.parts || []).length) e(`${id}: a statement's words are copied into the table (they come only from FLOOD_STATEMENTS)`);
      } else {
        if (typeof r.text !== 'string') e(`${id}: approved-reuse with no text`);
        else {
          let file = '';
          try { file = readFile(r.reuses.file); } catch { e(`${id}: reuses ${r.reuses.file}, which does not exist`); }
          if (file && !file.includes(`"${r.text}"`)) e(`${id}: "${r.text}" is not in ${r.reuses.file} (${r.reuses.symbol})`);
        }
      }
    } else if (r.statement !== undefined) e(`${id}: statement on a row that is ${r.status}`);
    // Amendment 2026-12-05 (W0), by the orchestrator: an approved-reuse row's words are approved but its new place is
    // not, until the owner confirms it; placeConfirmedBy records that, with its source verbatim.
    if (r.placeConfirmedBy !== undefined) {
      const p = r.placeConfirmedBy;
      if (r.status !== 'approved-reuse') e(`${id}: placeConfirmedBy on a row that is ${r.status}`);
      if (!p || typeof p.by !== 'string' || !p.by || typeof p.date !== 'string' || !p.date) e(`${id}: placeConfirmedBy with no owner and date`);
      if (!p || typeof p.source !== 'string' || !p.source.trim()) e(`${id}: placeConfirmedBy with no source`);
    }
    // Plan 020, unit AP2: an APPROVED row's words placed somewhere new (the owner confirming the place, as placeConfirmedBy
    // does for an approved-reuse row) are recorded in `placesConfirmed`: each with the place, the owner, the date and the
    // source verbatim. The first: W-CL-on's "On: <question>" (plan 021 OX2), confirmed in plan 020's round 2.
    if (r.placesConfirmed !== undefined) {
      if (r.status !== 'approved') e(`${id}: placesConfirmed on a row that is ${r.status}`);
      if (!Array.isArray(r.placesConfirmed) || r.placesConfirmed.length === 0) e(`${id}: placesConfirmed is not a non-empty list`);
      else for (const p of r.placesConfirmed) {
        if (!p || typeof p.place !== 'string' || !p.place.trim()) e(`${id}: a confirmed place with no place`);
        if (!p || typeof p.by !== 'string' || !p.by || typeof p.date !== 'string' || !p.date) e(`${id}: a confirmed place with no owner and date`);
        if (!p || typeof p.source !== 'string' || !p.source.trim()) e(`${id}: a confirmed place with no source`);
      }
    }
    if (r.status === 'withdrawn') {
      if (!r.withdrawn || !r.withdrawn.answer || !r.withdrawn.note) e(`${id}: withdrawn with no answer and note`);
    } else if (r.withdrawn !== undefined) e(`${id}: withdrawn reason on a row that is ${r.status}`);
    if (r.status === 'draft' || r.status === 'withdrawn' || (r.status === 'approved-reuse' && !r.statement)) {
      const w = wordsOfCell(r.a);
      if (r.text !== w.text || JSON.stringify(r.parts) !== JSON.stringify(w.parts)) e(`${id}: text and parts are not what the draft cell holds`);
    }
    // Plan 020, unit PW1: in the prove list only, an approved row's words that the owner's own sentence holds exactly
    // (`ownerWords`, quoted verbatim from the plan) may hold a forbidden word.
    const owners = ownerWords && r.status === 'approved' && typeof r.ownerWords === 'string' ? r.ownerWords : null;
    if (r.ownerWords !== undefined && !ownerWords) e(`${id}: ownerWords on a row outside the prove list`);
    if (r.ownerWords !== undefined && ownerWords && r.status !== 'approved') e(`${id}: ownerWords on a row that is ${r.status}`);
    for (const s of shown) {
      if (owners !== null && owners.includes(s)) continue;
      for (const f of FORBIDDEN) if (new RegExp(`\\b${f}\\b`, 'i').test(s)) e(`${id}: forbidden word "${f}" in "${s}"`);
    }
  }
}

export function renderTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\`. Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 018, unit W0 (TD5): every new student-facing string of the flood scaffolding, by row id, with its status.',
    '// apps/activity/src/features/scaffold-words.ts shows a row\'s words only when the row is approved or approved-reuse,',
    '// or the page has drafts=1; a withdrawn row is never shown. A row naming a statement carries no words: those come only',
    '// from FLOOD_STATEMENTS.',
    '',
    'export type ScaffoldWordStatus = "draft" | "approved" | "approved-reuse" | "withdrawn";',
    '',
    'export interface ScaffoldWordRow {',
    '  readonly id: string;',
    '  readonly status: ScaffoldWordStatus;',
    '  readonly text: string | null;',
    '  readonly parts: readonly string[];',
    '  readonly statement: string | null;',
    '  // approved-reuse only: the owner confirmed the words in this new place (amendment 2026-12-05 (W0)).',
    '  readonly placeConfirmed: boolean;',
    '}',
    '',
    'export const FLOOD_SCAFFOLD_WORDS: readonly ScaffoldWordRow[] = [',
    ...doc.rows.map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// One generated row, exactly as both tables write it.
export const rowLine = (r) => `  ${JSON.stringify({ id: r.id, status: r.status, text: r.text, parts: r.parts, statement: r.statement ?? null, placeConfirmed: r.placeConfirmedBy !== undefined })},`;

// Plan 019, unit A5: the common list names the flood table it reads, and ids that are rows of it, each once.
export function checkCommon(common, doc) {
  const errs = [];
  const e = (m) => errs.push(`A5: ${m}`);
  if (common.from !== AUTHORED) e(`common list's "from" is "${common.from}", not ${AUTHORED}`);
  if (!Array.isArray(common.ids) || !common.ids.length) e('common list has no ids');
  const rows = new Set((doc.rows || []).map((r) => r.id));
  const seen = new Set();
  for (const id of common.ids || []) {
    if (typeof id !== 'string' || !rows.has(id)) e(`common id ${JSON.stringify(id)} is not a row of ${AUTHORED}`);
    if (seen.has(id)) e(`common id ${id} appears twice`);
    seen.add(id);
  }
  return errs;
}

export function renderCommonTs(common, doc) {
  const byId = new Map(doc.rows.map((r) => [r.id, r]));
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${COMMON}\` (ids) and \`${AUTHORED}\` (each row).`,
    '// Do not edit by hand: change the authored files and rerun the script.',
    '//',
    '// Plan 019, unit A5 (option (b)): the scaffold wording rows that name no simulation. Each row is written exactly as',
    '// FLOOD_SCAFFOLD_WORDS writes it; no row moved, and the flood table is the one place its words and status change.',
    '// apps/activity/src/features/scaffold-words.ts reads a row from the curriculum\'s table, then from this one.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const COMMON_SCAFFOLD_WORDS: readonly ScaffoldWordRow[] = [',
    ...common.ids.map((id) => rowLine(byId.get(id))),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 019, unit F1: FLOOD_STARTER_WORDS, the starter rows (the authored document's `starters`), each written by rowLine.
export function renderStartersTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`starters\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 019, unit F1 (OD3, OD4): the words of flood\'s optional sentence starter, rows W-ST-*, all draft until the owner',
    '// approves them, so shown only with drafts=1 and marked. The flood curriculum\'s starters member (K6) names this table;',
    '// apps/activity/src/features/words-box.ts reads W-ST-variable-<id>, W-ST-outcome-<id> and W-ST-direction-<id> for each id',
    '// of the simulation\'s starterVocabulary, and the box\'s own lines (W-ST-legend, -choose, -slot-*, -sentence).',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const FLOOD_STARTER_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.starters ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 016, unit L2: FLOOD_COMPANION_WORDS, the model tabs' rows (the authored document's `companions`), each written by
// rowLine.
export function renderCompanionsTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`companions\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 016, unit L2 (OL4): the words of the model tabs on the open flood page, rows W-CO-*, all draft until the owner',
    '// approves them, so shown only with drafts=1 and marked; without them the companion switch is refused. The flood',
    '// curriculum\'s companions member (K15) names this table; apps/activity/src/features/companion.ts reads',
    '// W-CO-tab-<host simulation key>, W-CO-tab-<sim>-<page> for each companion, and W-CO-running.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const FLOOD_COMPANION_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.companions ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 016, unit L4: LAB_STARTER_WORDS, the Lab's starter rows (the authored document's `labStarters`), each written by
// rowLine.
export function renderLabStartersTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`labStarters\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 016, unit L4 (OL5): the words of the optional sentence starter on the guided Lab pages, rows W-ST-lab-*, all',
    '// draft until the owner approves them, so shown only with drafts=1 and marked. The Lab face\'s starters member (K6,',
    '// prefix W-ST-lab-) names this table; apps/activity/src/features/words-box.ts reads W-ST-lab-variable-<id>,',
    '// W-ST-lab-outcome-<id> and W-ST-lab-direction-<id> for each id of the Lab adapter\'s starterVocabulary, and the box\'s',
    '// own lines (W-ST-lab-legend, -choose, -slot-*, -sentence).',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const LAB_STARTER_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.labStarters ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 016, unit L6a: LAB_RUN_CARD_WORDS, the Lab run card's rows (the authored document's `labRunCard`), each written by
// rowLine.
export function renderLabRunCardTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`labRunCard\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 016, unit L6a (OL7): the setup lines of a saved Lab run\'s card on the saved-runs shelf, rows W-RC-lab-*, all',
    '// draft until the owner approves them, so shown only with drafts=1 and marked; without them a Lab card has no setup',
    '// lines. The Lab\'s saved-runs member (apps/activity/src/sims/lab/run-record.ts, card.setup) reads W-RC-lab-template',
    '// ({level}: the interactive\'s own option text) and W-RC-lab-rain ({value}: the rain slider\'s value).',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const LAB_RUN_CARD_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.labRunCard ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 016, unit L6c (b): LAB_CHOICE_WORDS, the Lab run choice label's rows (the authored document's `labChoices`), each
// written by rowLine.
export function renderLabChoicesTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`labChoices\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 016, unit L6c (b) (the owner, 2026-12-07: "short draft label for Lab runs to differentiate, yes"): the label of',
    '// a saved Lab run among the statement card\'s evidence choices on the companion page, rows W-CH-lab-*, all draft until',
    '// the owner approves them, so shown only with drafts=1 and marked; without them no Lab run is offered there. The',
    '// Lab\'s saved-runs member (apps/activity/src/sims/lab/run-record.ts, card.choiceLabel) reads W-CH-lab-run ({n}: the',
    '// Lab run\'s own ordinal).',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const LAB_CHOICE_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.labChoices ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 016, unit L8: LAB_LINK_WORDS, the words of the move ask:link (the authored document's `labLink`), each written by
// rowLine.
export function renderLabLinkTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`labLink\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 016, unit L8 (OL9): the words of the move ask:link (contracts claim-moves.ts ASK_LINK_MOVE), rows W-LK-*, all',
    '// draft until the owner approves them, so shown only with drafts=1 and marked. No page shows them yet: the companion',
    '// row R-co-link that raises the move is machinery until plan 019 F5 (open-statements=1).',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const LAB_LINK_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.labLink ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 031, unit G (G1): FLOOD_TOUR_GLOSS_WORDS, the words of flood's and the Lab's tour-only glosses (the authored
// document's `tourGlosses`), each written by rowLine.
export function renderTourGlossTs(doc) {
  return [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`tourGlosses\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 031, unit G (G1): the words of flood\'s and the Lab\'s tour-only control glosses, rows W4-tour-*, the owner\'s',
    '// round-12 words (2026-12-15), every one approved. Which gloss shows which row beside which anchor:',
    '// apps/activity/src/curricula/geo-flood-678/glosses.ts (FLOOD_GLOSSES, LAB_GLOSSES, `when: { tour: true }`).',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const FLOOD_TOUR_GLOSS_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.tourGlosses ?? []).map(rowLine),
    '];',
    '',
  ].join('\n');
}

// Plan 020, unit CX1: FLOOD_CONTEXT_WORDS, the context rows (the authored document's `context`), each written by rowLine.
export function renderContextTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`context\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 020, unit CX1: the words of the activity context slides, page cards and open-page orientation slides, and of',
    '// the deck\'s controls, rows W-CX-*. Approved by the owner\'s review of 2026-12-09 (plan 020 unit CX2) except one draft',
    '// (shown only with drafts=1, marked) and one withdrawn row (shown nowhere).',
    '// A deck\'s question card reads the curriculum\'s questions member (CQ1). The flood curriculum\'s context member names',
    '// this table (apps/activity/src/curricula/geo-flood-678/',
    '// context.ts); apps/activity/src/features/context.ts reads it through features/scaffold-words.ts.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const FLOOD_CONTEXT_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.context ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 020, unit CQ1: FLOOD_QUESTION_WORDS, the central question's control rows (the authored document's
// `questionWords`), each written by rowLine.
export function renderQuestionWordsTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`questionWords\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 020, unit CQ1: the words of the central question\'s controls on the open flood page, rows W-CQ-*, each with its',
    '// status (scaffold-words\' rules: a draft, or an approved-reuse whose place is not confirmed, shows only with drafts=1,',
    '// marked). W-CQ-write and W-CQ-choose-link are the owner\'s own words (2026-12-08). The flood curriculum\'s questions',
    '// member names this table; apps/activity/src/features/question.ts reads W-CQ-write, W-CQ-choose-link, W-CQ-save and',
    '// W-CQ-change.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const FLOOD_QUESTION_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.questionWords ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 020, unit NB1: NOTEBOOK_WORDS, the notebook's tab names and its expand control's label (the authored document's
// `notebook`), each written by rowLine.
export function renderNotebookTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`notebook\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 020, unit NB1: the notebook\'s words (apps/activity/src/features/notebook.ts), rows W-NB-*, common to every',
    '// simulation that mounts the notebook; draft until the owner approves them, so shown only with drafts=1 and marked.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const NOTEBOOK_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.notebook ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 020, unit CL1: CLAIM_CARD_WORDS, the words of the claim cards (the authored document's `claimCards`), each
// written by rowLine.
export function renderClaimCardsTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`claimCards\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 020, unit CL1: the words of the claim cards in the notebook\'s "My claims" tab',
    '// (apps/activity/src/features/claim-cards.ts), rows W-CL-*: four approved in the owner\'s own words, the rest draft',
    '// (shown only with drafts=1 and marked).',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const CLAIM_CARD_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.claimCards ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 021, unit OX9: CLAIM_TEST_WORDS, the words of "Test this" and the new "I think" card it opens (the authored
// document's `claimTest`), each written by rowLine.
export function renderClaimTestTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`claimTest\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 021, unit OX9: the words of "Test this" on an answered statement card (apps/activity/src/features/statement.ts)',
    '// and of the new "I think" card it opens in the notebook (apps/activity/src/features/claim-cards.ts), rows W-CT-*, all',
    '// draft (shown only with drafts=1 and marked). apps/activity/src/features/claim-test.ts reads them, all or nothing.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const CLAIM_TEST_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.claimTest ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 020, unit FR2: FLOOD_FRAMING_WORDS, the framing lines (the authored document's `framing`), each written by
// rowLine.
export function renderFramingTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`framing\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 020, unit FR2: the framing lines of the flood activity pages (docs/pedagogy/review/framing-flood-2026-12-09.md;',
    '// approved in plan 020\'s round 3), rows W-FR-*: frame lines on the question card of the context deck (context=1),',
    '// affordance captions on page-tour steps (tour=1), the a3p4 and a5p5 invitations (glosses=1 and the question card) and',
    '// the open deck\'s slide-2 lines. Read through apps/activity/src/features/scaffold-words.ts: approved rows always, a',
    '// draft only with drafts=1 and marked, a withdrawn row never.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const FLOOD_FRAMING_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.framing ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 024, unit CM1: CHANGE_MY_MIND_WORDS, the words of the "Change my mind" panel and the sibling's moves (the authored
// document's `changeMyMind`), each written by rowLine.
export function renderChangeMyMindTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`changeMyMind\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 024, unit CM1: the words of the "Change my mind" panel (apps/activity/src/features/change-my-mind.ts) and of',
    '// the sibling\'s moves (one row W-CM-move-<move> per worded move of the closed menu), rows W-CM-*, draft or approved (a',
    '// draft is shown only with drafts=1 and marked; plan 024 unit AP4 approved every row). The panel reads them all or nothing.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const CHANGE_MY_MIND_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.changeMyMind ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 025, unit SB-G: STORYBOARD_WORDS, the words of the storyboard (the authored document's `storyboard`), each
// written by rowLine.
export function renderStoryboardTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`storyboard\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 025, unit SB-G: the words of the storyboard (apps/activity/src/storyboard/), rows W-SB-*, common to every',
    '// curriculum that mounts it (they name no simulation). Approved in plan 025\'s rounds 5 and 6; a draft row is shown',
    '// only with drafts=1, marked. apps/activity/src/storyboard/words.ts reads them through features/scaffold-words.ts.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const STORYBOARD_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.storyboard ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 020, unit PW1: FLOOD_PROVE_WORDS, the words of the "Prove me wrong" card (the authored document's `prove`), each
// written by rowLine.
export function renderProveTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${AUTHORED}\` (its \`prove\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 020, unit PW1: the words of the "Prove me wrong" card (apps/activity/src/features/prove.ts), rows W-PW-*. The',
    '// heading is the owner\'s own words; a row is shown once approved (both are, plan 020 "Owner\'s answers on PA4 and',
    '// PW1"), a draft only with drafts=1 and marked.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const FLOOD_PROVE_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.prove ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 019, unit R2: the wildfire table's checks. The row rules are W0's (checkRows); ids are W<n>-W-<name> in the
// sections W5-W and W6-W; an approved row's every sentence is in its A or B cell, so R2 applied the owner's choice and
// wrote no new words; no row reuses or names a statement.
export const sentencesOf = (s) => s.split(/(?<=[.?!:])\s+/).map((x) => x.trim()).filter(Boolean);
// Amendment 2026-12-07 (the owner, plan 019 section 6e: W5-W-risk-words as three cards): flood's W9 form, "Word: words."
// (as W9-hazard), is accepted when a cell holds that word in lower case with those words quoted, `word: "words"`, as
// W5-W-risk-words' B cell writes each of its three cards. Only the capital and the final full stop are the form's.
export const isLabelForm = (s, cells) => {
  const m = /^([A-Z][a-z]+): (.+)\.$/.exec(s);
  return m !== null && cells.includes(`${m[1].toLowerCase()}: "${m[2]}"`);
};
export function checkWildfireTable(doc, readFile = readRoot) {
  const errs = [];
  const e = (m) => errs.push(`R2: ${m}`);
  const sections = new Set((doc.sections || []).map((s) => s.id));
  for (const id of sections) if (!/^W\d+-W$/.test(id)) e(`section id "${id}"`);
  const seen = new Set();
  checkRows(doc.rows || [], { idRe: WILDFIRE_ID, idShape: 'W<n>-W-<name>', sections, seen, statementWords: () => new Map(), readFile, e });
  // Plan 019, unit F3: the gloss rows (W4-W-*), under their own key, checked by W0's rules (ids unique across both
  // lists); every one a draft (the owner's alone; a later status comes only from the owner's marks).
  // Unit M1 (the owner's G2 marks, 2026-12-07, docs/completion/019-M1.md): a gloss row is a draft or approved; an approved
  // one has approvedBy (W0's rule) and its text is exactly the words of its A cell or of its B cell (the owner chose A
  // or B; M1 only applies the choice), with no parts.
  if (doc.glosses !== undefined) {
    if (!Array.isArray(doc.glosses)) e('glosses is not a list');
    else {
      checkRows(doc.glosses, { idRe: WILDFIRE_GLOSS_ID, idShape: 'W4-W-<name>', sections: new Set([WILDFIRE_GLOSS_SECTION]), seen, statementWords: () => new Map(), readFile, e });
      for (const r of doc.glosses) {
        if (r.status !== 'draft' && r.status !== 'approved') e(`${r.id}: a gloss row is ${r.status}; F3 drafts them, and only the owner's marks change a status`);
        if (r.status === 'approved') {
          const choices = [wordsOfCell(r.a ?? ''), wordsOfCell(r.b ?? '')].filter((w) => w.text !== null).map((w) => w.text);
          if (!choices.includes(r.text) || (r.parts || []).length) e(`${r.id}: an approved gloss row's text is neither its A cell's words nor its B cell's`);
        }
        if (r.statement !== undefined || r.reuses !== undefined) e(`${r.id}: a gloss row reuses nothing and names no statement`);
      }
    }
  }
  // Plan 019, unit G2b: the run-label rows (W15-W-*), under their own key, checked by W0's rules (ids unique across
  // every list); each names the common row it stands in for (`variantOf`, one of the common ids, at most one variant per
  // common row); a draft or, by the owner's mark, approved; the review sheet named.
  if (doc.runLabels !== undefined) {
    if (!Array.isArray(doc.runLabels)) e('runLabels is not a list');
    else {
      checkRows(doc.runLabels, { idRe: WILDFIRE_RUN_LABEL_ID, idShape: 'W15-W-<name>', sections: new Set([WILDFIRE_RUN_LABEL_SECTION]), seen, statementWords: () => new Map(), readFile, e });
      let common = { ids: [] };
      try { common = JSON.parse(readFile(COMMON)); } catch { e(`${COMMON} cannot be read`); }
      const of = new Set();
      for (const r of doc.runLabels) {
        // The owner approved both rows (docs/completion/019-G2-review.md, "Owner's later answers", item 3): a row is a
        // draft or approved; an approved one has approvedBy (W0's rule) and its text is exactly its A cell's words.
        if (r.status !== 'draft' && r.status !== 'approved') e(`${r.id}: a run-label row is ${r.status}; G2b drafts them, and only the owner's marks change a status`);
        if (r.status === 'approved' && (wordsOfCell(r.a ?? '').text !== r.text || (r.parts || []).length)) e(`${r.id}: an approved run-label row's text is not its A cell's words`);
        if (typeof r.variantOf !== 'string' || !common.ids.includes(r.variantOf)) e(`${r.id}: variantOf "${r.variantOf}" is not a common row`);
        else if (of.has(r.variantOf)) e(`${r.id}: a second variant of ${r.variantOf}`);
        of.add(r.variantOf);
        if (r.statement !== undefined || r.reuses !== undefined) e(`${r.id}: a run-label row reuses nothing and names no statement`);
      }
      if (typeof doc.runLabelsSheet !== 'string' || !doc.runLabelsSheet.endsWith('.md')) e('runLabelsSheet does not name a .md sheet');
    }
  }
  // Plan 020, unit WF2: the engine draft rows (W-EN-W-*), checked by W0's rules (ids unique across every list), each a
  // draft (only the owner's marks change a status), naming its row (2, 3 or 4) and the approved words it would stand in
  // for (`stands`), and kept to the engine's own rules; the review sheet named.
  // Plan 020, unit AP2: a row may now be approved (the owner's round 2); its text is then its A cell's words, or words
  // its approvedBy answer quotes exactly (the owner's own edit, as D2's).
  if (doc.engineDrafts !== undefined) {
    if (!Array.isArray(doc.engineDrafts)) e('engineDrafts is not a list');
    else {
      checkRows(doc.engineDrafts, { idRe: WILDFIRE_ENGINE_DRAFT_ID, idShape: 'W-EN-W-<name>', sections: new Set([WILDFIRE_ENGINE_DRAFT_SECTION]), seen, statementWords: () => new Map(), readFile, e });
      for (const r of doc.engineDrafts) {
        if (!DRAFT_OR_APPROVED.includes(r.status)) e(`${r.id}: an engine draft row is ${r.status}; WF2 drafts them, and only the owner's marks approve them`);
        if (r.status === 'approved' && typeof r.text === 'string' && r.approvedBy && typeof r.approvedBy.answer === 'string') {
          if (r.text !== wordsOfCell(r.a).text && !r.approvedBy.answer.includes(`"${r.text}"`)) e(`${r.id}: approved text is neither its A cell's words nor words its approvedBy answer quotes`);
        }
        // Plan 020, unit WF5 (docs/completion/020-WF5.md): row 5 too (W-EN-W-row5-ask-a2p4, a draft). Was [2, 3, 4], "is not 2, 3 or 4".
        if (![2, 3, 4, 5].includes(r.row)) e(`${r.id}: row ${r.row} is not 2, 3, 4 or 5`);
        if (typeof r.stands !== 'string' || !r.stands.startsWith('WORDS.')) e(`${r.id}: stands does not name the approved words (WORDS.…) it would stand in for`);
        if (r.statement !== undefined || r.reuses !== undefined) e(`${r.id}: an engine draft row reuses nothing and names no statement`);
        for (const t of [r.text, ...(r.parts || [])].filter((x) => typeof x === 'string')) {
          if (t.length > ENGINE_SENTENCE_MAX) e(`${r.id}: ${t.length} characters, more than the engine's ${ENGINE_SENTENCE_MAX}`);
          if (r.row === 2) for (const f of ENGINE_EARLY_FORBIDDEN) if (new RegExp(`\\b${f}`, 'i').test(t)) e(`${r.id}: "${f}" in a row-2 sentence (amendment 47)`);
        }
      }
      if (typeof doc.engineDraftsSheet !== 'string' || !doc.engineDraftsSheet.endsWith('.md')) e('engineDraftsSheet does not name a .md sheet');
    }
  }
  // Plan 020, unit WF7: the starter rows (W-ST-W-*), checked by W0's rules (ids unique across every list). Every row is
  // approved, its approvedBy naming plan 020 and its answer quoting the section and the owner's "build it". A copy
  // (`copyOf`, one of WILDFIRE_STARTER_COPIES) holds exactly the words of flood's approved row it names; any other row
  // holds exactly its A cell's words. The two words D-3 left out have no row and are in no row's words. Each copy is there.
  if (doc.starters !== undefined) {
    if (!Array.isArray(doc.starters)) e('starters is not a list');
    else {
      checkRows(doc.starters, { idRe: WILDFIRE_STARTER_ID, idShape: 'W-ST-W-<name>', sections: new Set([WILDFIRE_STARTER_SECTION]), seen, statementWords: () => new Map(), readFile, e });
      let flood = new Map();
      try { flood = new Map((JSON.parse(readFile(AUTHORED)).starters || []).map((r) => [r.id, r])); } catch { e(`${AUTHORED} cannot be read`); }
      for (const r of doc.starters) {
        if (r.status !== 'approved') e(`${r.id}: a wildfire starter row is ${r.status}; the owner approved them all ("build it")`);
        const by = r.approvedBy;
        if (by && (by.sheet !== WILDFIRE_STARTER_PLAN || !String(by.answer).includes('"build it"') || !String(by.answer).includes(WILDFIRE_STARTER_SECTION_TITLE))) e(`${r.id}: approvedBy does not name plan 020's section and quote "build it"`);
        if (r.statement !== undefined || r.reuses !== undefined) e(`${r.id}: a wildfire starter row reuses nothing and names no statement`);
        if ((r.parts || []).length) e(`${r.id}: a wildfire starter row has no parts`);
        if (r.id in WILDFIRE_STARTER_LEFT_OUT) e(`${r.id}: left out by D-3 (offered nowhere)`);
        for (const w of Object.values(WILDFIRE_STARTER_LEFT_OUT)) if (r.text === w) e(`${r.id}: "${w}" was left out by D-3 (offered nowhere)`);
        if (r.copyOf !== undefined) {
          const src = flood.get(r.copyOf);
          if (!WILDFIRE_STARTER_COPIES.some((n) => r.copyOf === `W-ST-${n}` && r.id === `W-ST-W-${n}`)) e(`${r.id}: copyOf ${r.copyOf} is not the flood row of the same name`);
          else if (!src || src.status !== 'approved') e(`${r.id}: copyOf ${r.copyOf} is not an approved flood starter row`);
          else if (src.text !== r.text) e(`${r.id}: the words are not ${r.copyOf}'s exactly`);
        } else if (r.text !== wordsOfCell(r.a ?? '').text) e(`${r.id}: the words are not its A cell's`);
      }
      for (const n of WILDFIRE_STARTER_COPIES) if (!doc.starters.some((r) => r.id === `W-ST-W-${n}` && r.copyOf === `W-ST-${n}`)) e(`W-ST-W-${n}: missing (a copy of W-ST-${n})`);
    }
  }
  for (const r of doc.rows || []) {
    if (r.status === 'approved-reuse' || r.statement !== undefined) e(`${r.id}: the wildfire table reuses nothing and names no statement`);
    if (r.status !== 'approved') continue;
    for (const s of [r.text, ...(r.parts || [])].filter((x) => typeof x === 'string')) {
      if (isLabelForm(s, `${r.a}\n${r.b}`)) continue;
      for (const sentence of sentencesOf(s)) if (!`${r.a}\n${r.b}`.includes(sentence)) e(`${r.id}: "${sentence}" is in neither its A nor its B cell`);
    }
  }
  return errs;
}

export function renderWildfireTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${WILDFIRE_AUTHORED}\`. Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 019, unit R2: the wildfire resource wording (W5-W-* cards, W6-W-* the "About this model" note), each row with its',
    '// status, from R0\'s proposals and the owner\'s marks (docs/completion/019-R1.md). The wildfire curriculum\'s wording member',
    '// (K5) names this table; apps/activity/src/features/scaffold-words.ts shows a row as it shows a flood row.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const WILDFIRE_SCAFFOLD_WORDS: readonly ScaffoldWordRow[] = [',
    ...doc.rows.map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 019, unit F3: WILDFIRE_GLOSS_WORDS, the words of wildfire's glosses (the wildfire table's `glosses`), each written
// by rowLine.
export function renderWildfireGlossTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${WILDFIRE_AUTHORED}\` (its \`glosses\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 019, unit F3: the words of wildfire\'s glosses, rows W4-W-*, each with its status: a draft is shown only with',
    '// glosses=1 and drafts=1, marked [draft]; an approved row (unit M1, the owner\'s G2 marks, 2026-12-07) is shown with',
    '// glosses=1 alone. Which gloss shows which row, at which logged event and beside which anchor:',
    '// docs/pedagogy/store/authored/glosses-wildfire.json (apps/activity/src/curricula/wildfire-830/glosses.ts).',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const WILDFIRE_GLOSS_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.glosses ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

const STATUS_CELL = (r) => {
  if (r.status === 'withdrawn') return `withdrawn (${r.withdrawn.answer}; the owner: ${r.withdrawn.note})`;
  if (r.status === 'approved-reuse') return `approved-reuse (${r.reuses.symbol}, \`${r.reuses.file}\`; ${r.reuses.approved}); ${r.placeConfirmedBy ? `place confirmed by ${r.placeConfirmedBy.by}, ${r.placeConfirmedBy.date}: ${r.placeConfirmedBy.source}` : 'new place not yet confirmed: shown only with drafts=1'}`;
  if (r.status === 'approved') return `approved (${r.approvedBy.sheet}, ${r.approvedBy.answer})`;
  return 'draft';
};

export function renderSheet(doc) {
  const count = (s) => doc.rows.filter((r) => r.status === s).length;
  const L = [
    `# Flood scaffolding wording: review sheet (W1 to W15), generated ${doc.date}`,
    '',
    `**Generated** by \`node scripts/pedagogy-scaffold-wording.mjs\` from \`${AUTHORED}\` (plan 018, unit W0). Do not edit`,
    'by hand: change the authored table and rerun. A copy the owner has filled is never regenerated; unit W1 reads the',
    'marks back into the table.',
    '',
    `The rows, their ids and their cells (where, draft, alternative, source, flag) are the hand-written drafting sheet's,`,
    `\`${doc.drafting}\`, unchanged; that sheet also holds the drafting agent's checklist (rules,`,
    'near-collisions, sources not found) and the source abbreviations (`sim:`, `PAGES:`, `CI-`, `CN-F-`) used below.',
    '',
    `**Status** (column before the owner's answer): ${STATUSES.map((s) => `**${s}**, ${doc.statuses[s]}`).join(' ')}`,
    '',
    `**Counts.** ${doc.rows.length} rows: ${STATUSES.map((s) => `${count(s)} ${s}`).join(', ')}.`,
    '',
    '**How to answer.** In each row\'s last column write one of: **approve A**, **approve B**, **edit:** followed by the',
    'exact words, **drop**, or a question. A row left blank stays draft; a question or "maybe" stays draft (plan 018, W1).',
    '',
  ];
  for (const s of doc.sections) {
    L.push('---', '', `## ${s.id}. ${s.title}`, '');
    if (s.intro) L.push(s.intro, '');
    const rows = doc.rows.filter((r) => r.section === s.id);
    if (!rows.length) continue;
    const head = ['Id', ...(s.gapColumn ? ['Gap (concept id)'] : []), 'Where and when', 'Draft (A)', 'Alternative (B)', s.sourceColumn, 'Flag', 'Status', "Owner's answer"];
    L.push(`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`);
    for (const r of rows) {
      const cells = [r.id, ...(s.gapColumn ? [r.gap] : []), r.where, r.a, r.b, r.source, r.flag, STATUS_CELL(r)];
      L.push(`| ${cells.join(' | ')} | |`);
    }
    L.push('');
  }
  return L.join('\n');
}

// Plan 019, unit G2b: WILDFIRE_RUN_LABEL_WORDS (the wildfire table's `runLabels`, each written by rowLine) and
// WILDFIRE_WORDING_VARIANTS (common row id -> the variant row's id).
export function renderWildfireRunLabelsTs(doc) {
  const rows = doc.runLabels ?? [];
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${WILDFIRE_AUTHORED}\` (its \`runLabels\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 019, unit G2b: wildfire\'s variants of the common picker rows W15-stopped and W15-ended-early (a wildfire run',
    '// counts hours, not days), approved by the owner 2026-12-07 (docs/completion/019-G2-review.md, "Owner\'s later',
    '// answers", item 3). The wildfire curriculum\'s `wordingVariants` names them; a variant is shown when its status allows,',
    '// and otherwise the common row is (apps/activity/src/features/scaffold-words.ts `scaffoldWordingVariant`).',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const WILDFIRE_RUN_LABEL_WORDS: readonly ScaffoldWordRow[] = [',
    ...rows.map(rowLine),
    '];',
    '',
    'export const WILDFIRE_WORDING_VARIANTS: Readonly<Record<string, string>> = {',
    ...rows.map((r) => `  ${JSON.stringify(r.variantOf)}: ${JSON.stringify(r.id)},`),
    '};',
    '',
  ];
  return L.join('\n');
}

// Plan 020, unit WF7: WILDFIRE_STARTER_WORDS (the wildfire table's `starters`, each written by rowLine).
export function renderWildfireStartersTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${WILDFIRE_AUTHORED}\` (its \`starters\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 020, unit WF7 (docs/completion/020-WF7.md): the words of the optional sentence starter in wildfire\'s claim-card',
    '// box, rows W-ST-W-*, every one approved (the owner, 2026-12-11: "build it"). The wildfire curriculum\'s starters member',
    '// (K6, prefix W-ST-W-) names this table; apps/activity/src/features/words-box.ts reads W-ST-W-variable-<id>,',
    '// W-ST-W-outcome-<id> and W-ST-W-direction-<id> for each id of the wildfire adapter\'s starterVocabulary, and the box\'s',
    '// own lines (W-ST-W-legend, -choose, -slot-*, -sentence), copies of flood\'s approved W-ST-* rows.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const WILDFIRE_STARTER_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.starters ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 020, unit WF2: WILDFIRE_ENGINE_DRAFT_WORDS (the wildfire table's `engineDrafts`, each written by rowLine).
export function renderWildfireEngineDraftsTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${WILDFIRE_AUTHORED}\` (its \`engineDrafts\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 020, unit WF2 (docs/completion/020-WF2.md): draft words for the causal engine\'s rows 2, 3 and 4 on a page whose',
    '// target is compared between runs (the wind page, a2p4), drafts D1-D3 of docs/completion/020-WF1.md. Plan 020, unit',
    '// AP2 (docs/completion/020-AP2.md): approved by the owner\'s round 2 and WIRED (features/engine.ts gives the causal',
    '// policy the rows whose words may be shown, as its acrossRunWords); their review line is',
    `// ${doc.engineDraftsSheet ?? '(none)'}.`,
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const WILDFIRE_ENGINE_DRAFT_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.engineDrafts ?? []).map(rowLine),
    '];',
    '',
  ];
  return L.join('\n');
}

// Plan 020, unit WF2: the owner's review line for the engine draft rows (blank answers; regenerated from the table, so a
// mark is entered in the table, never in the sheet).
export function renderWildfireEngineDraftsSheet(doc) {
  const rows = doc.engineDrafts ?? [];
  const L = [
    '<!-- GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `\`${WILDFIRE_AUTHORED}\` (its \`engineDrafts\`). Do not edit by hand. -->`,
    '',
    '# Wildfire engine words on the wind page (W-EN-W): review sheet',
    '',
    'Plan 020, unit WF2 (`docs/completion/020-WF2.md`), drafts D1-D3 of `docs/completion/020-WF1.md`. On the wind page',
    '(a2p4) the target, wind speed, is compared between runs, and the approved words of rows 2, 3 and 4',
    '(`apps/activity/src/engine/policy/words.ts`) speak of zones; so since WF1 rows 2 and 3 are silent there and row 4',
    'stops at rung 5 (wordless). These rows let them speak. Plan 020, unit AP2 (`docs/completion/020-AP2.md`): the owner',
    'approved them in the decisions review, round 2 (2026-12-09; D2 in the owner\'s words), and AP2 wired them.',
    '',
    '**How to answer.** In the last column write **approve A**, **approve B** (keep the row silent), **edit:** with the',
    'exact words, or **drop**. The marks are entered in the authored table, not here.',
    '',
    "| Id | Row | Stands in for | Where and when | Draft (A) | Alternative (B) | Status | Owner's answer |",
    '|---|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.id} | ${r.row} | ${r.stands} | ${r.where} | ${r.a} | ${r.b} | ${r.status} | ${r.status === 'approved' ? `${r.approvedBy.sheet}: ${r.approvedBy.answer}` : ''} |`),
    '',
  ];
  return L.join('\n');
}

// Plan 019, unit G2b: the owner's review line for the run-label rows (blank answers; regenerated from the table, so a
// mark is entered in the table, never in the sheet).
export function renderWildfireRunLabelsSheet(doc) {
  const rows = doc.runLabels ?? [];
  const L = [
    '<!-- GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `\`${WILDFIRE_AUTHORED}\` (its \`runLabels\`). Do not edit by hand. -->`,
    '',
    '# Wildfire run labels in the evidence picker (W15-W): review sheet',
    '',
    'Plan 019, unit G2b (`docs/completion/019-G2b.md`, fault 6). The common picker rows W15-stopped and W15-ended-early are',
    'approved with "day {d} of {length}" (flood counts days); a wildfire run counts hours. These rows are wildfire\'s',
    'variants, read on wildfire pages in place of the common rows (flood keeps the common rows). Their status is in the',
    'table below; the owner approved both on 2026-12-07 (`docs/completion/019-G2-review.md`, "Owner\'s later answers",',
    'item 3). The picker entry for an unfinished run (plan 018 D2) is not built on any simulation yet, so neither the',
    'common rows nor these reach a page today.',
    '',
    '**How to answer.** In the last column write **approve A**, **approve B** (keep the common row), **edit:** with the',
    'exact words, or **drop**. The marks are entered in the authored table, not here.',
    '',
    "| Id | Stands in for | Where and when | Draft (A) | Alternative (B) | Status | Owner's answer |",
    '|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.id} | ${r.variantOf} | ${r.where} | ${r.a} | ${r.b} | ${r.status} | ${r.status === 'approved' ? `${r.approvedBy.sheet}: ${r.approvedBy.answer}` : ''} |`),
    '',
  ];
  return L.join('\n');
}

export function build(readFile = readRoot) {
  const doc = JSON.parse(readFile(AUTHORED));
  const common = JSON.parse(readFile(COMMON));
  const wildfire = JSON.parse(readFile(WILDFIRE_AUTHORED));
  const errs = [...checkTable(doc, readFile), ...checkCommon(common, doc), ...checkWildfireTable(wildfire, readFile)];
  if (errs.length) throw new Error(errs.join('\n'));
  return { doc, ts: renderTs(doc), sheet: renderSheet(doc), common, commonTs: renderCommonTs(common, doc), startersTs: renderStartersTs(doc), companionsTs: renderCompanionsTs(doc), labStartersTs: renderLabStartersTs(doc), labRunCardTs: renderLabRunCardTs(doc), labChoicesTs: renderLabChoicesTs(doc), labLinkTs: renderLabLinkTs(doc), tourGlossTs: renderTourGlossTs(doc), questionWordsTs: renderQuestionWordsTs(doc), notebookTs: renderNotebookTs(doc), contextTs: renderContextTs(doc), proveTs: renderProveTs(doc), claimCardsTs: renderClaimCardsTs(doc), claimTestTs: renderClaimTestTs(doc), framingTs: renderFramingTs(doc), changeMyMindTs: renderChangeMyMindTs(doc), storyboardTs: renderStoryboardTs(doc), wildfireTs: renderWildfireTs(wildfire), wildfireGlossTs: renderWildfireGlossTs(wildfire), wildfire, wildfireRunLabelsTs: renderWildfireRunLabelsTs(wildfire), wildfireRunLabelsSheet: renderWildfireRunLabelsSheet(wildfire), wildfireEngineDraftsTs: renderWildfireEngineDraftsTs(wildfire), wildfireEngineDraftsSheet: renderWildfireEngineDraftsSheet(wildfire), wildfireStartersTs: renderWildfireStartersTs(wildfire) };
}

export function run(readFile = readRoot, root = ROOT) {
  const { doc, ts, sheet, commonTs, startersTs, companionsTs, labStartersTs, labRunCardTs, labChoicesTs, labLinkTs, tourGlossTs, questionWordsTs, notebookTs, contextTs, proveTs, claimCardsTs, claimTestTs, framingTs, changeMyMindTs, storyboardTs, wildfireTs, wildfireGlossTs, wildfire, wildfireRunLabelsTs, wildfireRunLabelsSheet, wildfireEngineDraftsTs, wildfireEngineDraftsSheet, wildfireStartersTs } = build(readFile);
  const runLabelOut = wildfire.runLabels !== undefined ? [[WILDFIRE_RUN_LABELS_TS_OUT, wildfireRunLabelsTs], [wildfire.runLabelsSheet, wildfireRunLabelsSheet]] : [];
  // Plan 020, unit WF2: the engine draft rows' table and review line.
  if (wildfire.engineDrafts !== undefined) runLabelOut.push([WILDFIRE_ENGINE_DRAFTS_TS_OUT, wildfireEngineDraftsTs], [wildfire.engineDraftsSheet, wildfireEngineDraftsSheet]);
  // Plan 020, unit WF7: the starter rows' table.
  if (wildfire.starters !== undefined) runLabelOut.push([WILDFIRE_STARTERS_TS_OUT, wildfireStartersTs]);
  for (const [f, t] of [[TS_OUT, ts], [doc.sheet, sheet], [COMMON_TS_OUT, commonTs], [STARTERS_TS_OUT, startersTs], [COMPANIONS_TS_OUT, companionsTs], [LAB_STARTERS_TS_OUT, labStartersTs], [LAB_RUN_CARD_TS_OUT, labRunCardTs], [LAB_CHOICES_TS_OUT, labChoicesTs], [LAB_LINK_TS_OUT, labLinkTs], [FLOOD_TOUR_GLOSS_TS_OUT, tourGlossTs], [QUESTION_WORDS_TS_OUT, questionWordsTs], [NOTEBOOK_TS_OUT, notebookTs], [CONTEXT_TS_OUT, contextTs], [PROVE_TS_OUT, proveTs], [CLAIM_CARDS_TS_OUT, claimCardsTs], [CLAIM_TEST_TS_OUT, claimTestTs], [FRAMING_TS_OUT, framingTs], [CHANGE_MY_MIND_TS_OUT, changeMyMindTs], [STORYBOARD_TS_OUT, storyboardTs], [WILDFIRE_TS_OUT, wildfireTs], [WILDFIRE_GLOSS_TS_OUT, wildfireGlossTs], ...runLabelOut]) {
    mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    writeFileSync(path.join(root, f), t);
  }
  // Plan 023, unit EC8: and Evolution Readiness's four outputs (was: the list below without `...evoOut`).
  const evoOut = evoOutputs(buildEvo(readFile));
  for (const [f, t] of evoOut) {
    mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    writeFileSync(path.join(root, f), t);
  }
  // Plan 031, unit W1: and wildfire's context words and member (was: the list below without `...wfContextOut`).
  const wfContextOut = wildfireContextOutputs(readFile);
  for (const [f, t] of wfContextOut) {
    mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    writeFileSync(path.join(root, f), t);
  }
  return [TS_OUT, doc.sheet, COMMON_TS_OUT, STARTERS_TS_OUT, COMPANIONS_TS_OUT, LAB_STARTERS_TS_OUT, LAB_RUN_CARD_TS_OUT, LAB_CHOICES_TS_OUT, LAB_LINK_TS_OUT, FLOOD_TOUR_GLOSS_TS_OUT, QUESTION_WORDS_TS_OUT, NOTEBOOK_TS_OUT, CONTEXT_TS_OUT, PROVE_TS_OUT, CLAIM_CARDS_TS_OUT, CLAIM_TEST_TS_OUT, FRAMING_TS_OUT, CHANGE_MY_MIND_TS_OUT, STORYBOARD_TS_OUT, WILDFIRE_TS_OUT, WILDFIRE_GLOSS_TS_OUT, ...runLabelOut.map(([f]) => f), ...evoOut.map(([f]) => f), ...wfContextOut.map(([f]) => f)];
}

export function checkCommitted(readFile = readRoot) {
  let out;
  try {
    out = build(readFile);
  } catch (err) {
    return String(err.message).split('\n');
  }
  const errs = [];
  for (const [f, t] of [[TS_OUT, out.ts], [out.doc.sheet, out.sheet], [COMMON_TS_OUT, out.commonTs], [STARTERS_TS_OUT, out.startersTs], [COMPANIONS_TS_OUT, out.companionsTs], [LAB_STARTERS_TS_OUT, out.labStartersTs], [LAB_RUN_CARD_TS_OUT, out.labRunCardTs], [LAB_CHOICES_TS_OUT, out.labChoicesTs], [LAB_LINK_TS_OUT, out.labLinkTs], [FLOOD_TOUR_GLOSS_TS_OUT, out.tourGlossTs], [QUESTION_WORDS_TS_OUT, out.questionWordsTs], [NOTEBOOK_TS_OUT, out.notebookTs], [CONTEXT_TS_OUT, out.contextTs], [PROVE_TS_OUT, out.proveTs], [CLAIM_CARDS_TS_OUT, out.claimCardsTs], [CLAIM_TEST_TS_OUT, out.claimTestTs], [FRAMING_TS_OUT, out.framingTs], [CHANGE_MY_MIND_TS_OUT, out.changeMyMindTs], [STORYBOARD_TS_OUT, out.storyboardTs], [WILDFIRE_TS_OUT, out.wildfireTs], [WILDFIRE_GLOSS_TS_OUT, out.wildfireGlossTs], ...(out.wildfire.runLabels !== undefined ? [[WILDFIRE_RUN_LABELS_TS_OUT, out.wildfireRunLabelsTs], [out.wildfire.runLabelsSheet, out.wildfireRunLabelsSheet]] : []), ...(out.wildfire.engineDrafts !== undefined ? [[WILDFIRE_ENGINE_DRAFTS_TS_OUT, out.wildfireEngineDraftsTs], [out.wildfire.engineDraftsSheet, out.wildfireEngineDraftsSheet]] : []), ...(out.wildfire.starters !== undefined ? [[WILDFIRE_STARTERS_TS_OUT, out.wildfireStartersTs]] : [])]) {
    let have = null;
    try { have = readFile(f); } catch { /* missing */ }
    if (have !== t) errs.push(`W0: ${f} differs from what the generator writes (rerun node scripts/pedagogy-scaffold-wording.mjs)`);
  }
  // Plan 023, unit EC8: Evolution Readiness's outputs (was: `return errs;` here).
  // Plan 031, unit W1: and wildfire's context outputs (was: `return [...errs, ...checkEvoCommitted(readFile)];`).
  return [...errs, ...checkEvoCommitted(readFile), ...checkWildfireContextCommitted(readFile)];
}

// ---- Plan 023, unit EC8: the Evolution Readiness wording -----------------------------------------------------------
//
// Input (read, never written): docs/pedagogy/store/authored/scaffold-wording-evo.json (PROPOSED; every row a draft:
// plan 023 D3). Its lists, each checked by W0's row rules (checkRows), ids unique across all of them:
//   rows (W<n>-*, the curriculum's K5 table), starters (W-ST-*), questionWords (W-CQ-*), notebook (W-NB-*), claimCards
//   (W-CL-*), prove (W-PW-*), context (W-CX-*), glosses (W4-E-*), tourWords (W-Q-E-*; plan 031 unit R); and contextDecks, which says which context rows each
//   slide of each deck shows.
// Outputs:
//  - packages/contracts/src/statements/scaffold-words-evo.ts: EVO_SCAFFOLD_WORDS, EVO_STARTER_WORDS,
//    EVO_QUESTION_WORDS, EVO_NOTEBOOK_WORDS, EVO_CLAIM_CARD_WORDS, EVO_PROVE_WORDS, EVO_CONTEXT_WORDS, EVO_GLOSS_WORDS,
//    each row written by rowLine;
//  - apps/activity/src/curricula/evolution-readiness/context.ts: ER_CONTEXT_DECKS and ER_CONTEXT, the curriculum's
//    `context` member (K17), from contextDecks;
//  - the two owner's sheets the document names (`sheet`: every row with its where, draft, alternative, source and a
//    blank for the owner; `contextSheet`: the decks, slide by slide, as a student would read them).
// Fails (every problem named) if: the status is not PROPOSED; a row is not a draft (D3: only the owner's marks change a
// status), or fails a W0 row rule (id form, section, draft cell = text, a forbidden word); a string is over the
// reading bar of plan 023 D9 (25 words, 118 characters); the chip rows W-CQ-vars-<id> are not exactly the starter
// variables, in order; a deck's page, question or reopen page is not the page table's; there is not exactly one
// activity deck per real activity (plan 028 SQ; was per plan 023 investigation), on the activity's first page in the
// page table, re-openable on all its pages, and at most one open deck on an open page (plan 028 SQ: was exactly one); a
// slide's picture is not a model still or one public-domain open photo (or, with a credit, an open photo that needs one); a slide
// names a row that is not a context row, or a context row is shown by no slide and is no control; a sheet is not
// under docs/pedagogy/review/.
export const EVO_AUTHORED = 'docs/pedagogy/store/authored/scaffold-wording-evo.json';
export const EVO_TS_OUT = 'packages/contracts/src/statements/scaffold-words-evo.ts';
export const EVO_CONTEXT_TS_OUT = 'apps/activity/src/curricula/evolution-readiness/context.ts';
export const EVO_GLOSS_ID = /^W4-E-[a-z0-9-]+$/;
export const EVO_GLOSS_SECTION = 'W4-E';
// Plan 031, unit R (docs/completion/031-R.md): the words a page tour shows at a control's first tour encounter when it
// has no caption row on its page and no approved first-use gloss wording (apps/activity/src/features/tour-words.ts), rows
// W-Q-E-*, the document's `tourWords`; the anchor each shows at is curricula/evolution-readiness/tour-words.ts.
export const EVO_TOUR_WORDS_ID = /^W-Q-E-[a-z0-9-]+$/;
export const EVO_TOUR_WORDS_SECTION = 'W-Q-E';
export const EVO_READING_BAR = { maxWords: 25, maxChars: 118 };
export const EVO_CONTEXT_CONTROLS = { back: 'W-CX-back', next: 'W-CX-next', dot: 'W-CX-dot', reopen: 'W-CX-reopen', questionTitle: 'W-CX-question-title' };
// list key -> [exported table, id form, its words, the list's one section (null: the document's `sections`)]
export const EVO_LISTS = [
  ['rows', 'EVO_SCAFFOLD_WORDS', /^W\d+-[a-z0-9-]+$/, 'W<n>-<name>', null],
  ['starters', 'EVO_STARTER_WORDS', STARTER_ID, 'W-ST-<name>', STARTER_SECTION],
  ['questionWords', 'EVO_QUESTION_WORDS', QUESTION_WORD_ID, 'W-CQ-<name>', QUESTION_WORD_SECTION],
  ['notebook', 'EVO_NOTEBOOK_WORDS', NOTEBOOK_ID, 'W-NB-<name>', NOTEBOOK_SECTION],
  ['claimCards', 'EVO_CLAIM_CARD_WORDS', CLAIM_CARD_ID, 'W-CL-<name>', CLAIM_CARD_SECTION],
  ['prove', 'EVO_PROVE_WORDS', PROVE_ID, 'W-PW-<name>', PROVE_SECTION],
  ['context', 'EVO_CONTEXT_WORDS', CONTEXT_ID, 'W-CX-<name>', CONTEXT_SECTION],
  ['glosses', 'EVO_GLOSS_WORDS', EVO_GLOSS_ID, 'W4-E-<name>', EVO_GLOSS_SECTION],
  // Plan 031, unit R (was: the list ended at 'glosses').
  ['tourWords', 'EVO_TOUR_WORDS', EVO_TOUR_WORDS_ID, 'W-Q-E-<name>', EVO_TOUR_WORDS_SECTION],
];
// Plan 028, unit LO (the owner's O-prompts = yes, plan 028 section 8h: "carry the real pages' prompts as flood does"):
// the framing rows of the evo pages, W-FR-E-*, in the document's own `framing` list (kept apart from EVO_LISTS, as
// flood keeps its `framing` apart from its rows), placed by `framingPlaces` {cards, tourCaptions} (contracts
// ContextFraming). Generated into EVO_FRAMING_WORDS and ER_CONTEXT.framing.
export const EVO_FRAMING_ID = /^W-FR-E-[a-z0-9-]+$/;
export const EVO_FRAMING_SECTION = 'W-FR-E';
export const EVO_PROMPTS_REAL = 'docs/pedagogy/review/evo-real-2026-12-10/prompts-real.json';
export const EVO_AFFORDANCES = 'docs/pedagogy/store/authored/affordances-evo.json';
// A real page's words as a row may quote them: its text blocks and its questions, whitespace collapsed, with the
// source's picture markers ([image ...]) and bracketed ids ([8486b7b3-...]) taken out.
export const evoPromptWords = (s) => String(s).replace(/\[image [^\]]*\]/g, '').replace(/\[[0-9a-f]{8}-[0-9a-f-]+\]/g, '').replace(/\s+/g, ' ').replace(/ ([.,!?])/g, '$1').trim();
// Plan 028 SQ (was also ER_INVESTIGATION_IDS and ER_PAGE_ORDER): decks are keyed by real activity.
const { ER_PAGE_TABLE: EVO_PAGE_TABLE, ER_OPEN_PAGE_IDS: EVO_OPEN_PAGES } = await import(new URL('../packages/contracts/src/sims/evolution-readiness-page-table.ts', import.meta.url).href);
const { checkList: evoReading } = await import('./pedagogy-reading.mjs');
// Plan 028, unit PIC: a slide's still is served from apps/activity/public/context/evolution-readiness/ (sources in
// apps/activity/public/context/SOURCES.md; captured by apps/activity/e2e/er-context-capture.skip.ts).
export const EVO_PICTURE_PATH = /^\/context\/evolution-readiness\/[a-z0-9-]+\.jpg$/;
const evoPictureExists = (src) => existsSync(path.join(ROOT, 'apps/activity/public', src));
// Plan 028, unit SQ (unit MEDIA's photos; plan 028 section 8e): an open photo is `<name>-photo.jpg` in the same folder,
// and its row in apps/activity/public/context/SOURCES.md says whether it is public domain (then no credit is needed;
// otherwise the slide's picture must carry the credit its licence requires). A still is never a -photo file.
export const EVO_PHOTO_PATH = /^\/context\/evolution-readiness\/[a-z0-9-]+-photo\.jpg$/;
export const EVO_PICTURE_SOURCES = ['model', 'open'];
const EVO_SOURCES_MD = 'apps/activity/public/context/SOURCES.md';
export function evoPhotoPublicDomain(src, readFile = readRoot) {
  let md = '';
  try { md = readFile(EVO_SOURCES_MD); } catch { return null; }
  const file = src.replace(/^\/context\//, '');
  const line = md.split('\n').find((l) => l.startsWith(`| \`${file}\``));
  if (line === undefined) return null;
  return /\|\s*Public domain\b/i.test(line);
}

// Every string a student could read, in the document's order (each row's text, then its parts).
export function evoStrings(doc) {
  return EVO_LISTS.flatMap(([key]) => (doc[key] ?? []).flatMap((r) => [r.text, ...(r.parts ?? [])].filter((x) => typeof x === 'string')));
}

// Plan 026, unit S2 (plan 023 D3 kept: only the owner's marks change a status; this is how a mark is shown). An
// Evolution Readiness row may be `approved` only with the owner's mark on record: `approvedBy.sheet` is a file under
// docs/completion/ that exists and names the row ("row <id>:"), and `approvedBy.answer` names it too. Null when the
// mark is there; else why not. scripts/pedagogy-check.mjs line E1 applies the same rule.
//
// Plan 028, unit AP (the owner's DEC-record-sheet yes and DEC-guards yes, 2026-12-10;
// docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md): the same rule serves every evo store whose items are objects. An
// item's own name is its `id`, or else its `page` (a page tour) or `name` (an experience-mapping entry). Where the
// owner's page names the item by another row id (claim record ST-E-001 is page row CL-ST-E-001; page tour a1p3 is
// TOUR-a1p3; affordance field is AF-field; keyword-table variable plants is QV-plants), `approvedBy.row` names that
// row, and it must end with the item's own name (`id`, `page`, `name`, `variable` or, for a general question of the
// tours sheet, `row`).
// Old value: `typeof r.id !== 'string'` refused every item without an `id`, and the row was always `r.id`.
export function evoOwnerApproval(r, readFile = readRoot) {
  const by = r?.approvedBy;
  const own = r && (typeof r.id === 'string' ? r.id : typeof r.page === 'string' ? r.page : typeof r.name === 'string' ? r.name : typeof r.variable === 'string' ? r.variable : typeof r.row === 'string' ? r.row : null);
  if (!r || own === null || !by || typeof by.sheet !== 'string' || typeof by.answer !== 'string') return 'no approvedBy naming the sheet and the answer';
  const row = by.row === undefined ? own : by.row;
  if (typeof row !== 'string' || !(row === own || row.endsWith(`-${own}`))) return `its approvedBy.row "${by.row}" does not end with "${own}"`;
  if (!/^docs\/completion\/[\w.-]+\.md$/.test(by.sheet)) return `its sheet "${by.sheet}" is not a file of docs/completion/`;
  if (!by.answer.includes(`row ${row}:`)) return `its answer does not name "row ${row}:"`;
  let text;
  try { text = readFile(by.sheet); } catch { return `its sheet ${by.sheet} is not there`; }
  if (typeof text !== 'string' || !text.includes(`row ${row}:`)) return `its sheet ${by.sheet} does not name "row ${row}:"`;
  return null;
}
// Plan 028, unit AP: an item carries the owner's mark (approvedBy passes evoOwnerApproval). Every evo guard that
// refuses an approved item (approved true, reviewed_by_owner true, status approved) lets a marked item through.
export const evoOwnerMarked = (r, readFile = readRoot) => r?.approvedBy !== undefined && evoOwnerApproval(r, readFile) === null;

export function checkEvoTable(doc, readFile = readRoot) {
  const errs = [];
  const e = (m) => errs.push(`EC8: ${m}`);
  if (doc.status !== 'PROPOSED') e(`status is "${doc.status}", not PROPOSED (plan 023 D3)`);
  if (doc.sim !== 'evolution-readiness') e(`sim "${doc.sim}" is not evolution-readiness`);
  const sections = new Set((doc.sections || []).map((s) => s.id));
  for (const id of sections) if (!/^W\d+$/.test(id)) e(`section id "${id}"`);
  const seen = new Set();
  for (const [key, , idRe, idShape, section] of EVO_LISTS) {
    if (!Array.isArray(doc[key])) { e(`${key} is not a list`); continue; }
    checkRows(doc[key], { idRe, idShape, sections: section === null ? sections : new Set([section]), seen, statementWords: () => new Map(), readFile, e });
    for (const r of doc[key]) {
      // Plan 026, unit S2 (the owner's decision of 2026-12-10, "a; yes": docs/completion/026-S2.md): a row is a draft,
      // or approved with the owner's mark on record (evoOwnerApproval). Old value:
      // `if (r.status !== 'draft') e(... is not draft ...)` (plan 023 D3, when no row had the owner's mark).
      if (r.status === 'approved') { const why = evoOwnerApproval(r, readFile); if (why) e(`${r.id}: status "approved" without the owner's mark: ${why} (plan 023 D3: only the owner's marks change a status)`); }
      else if (r.status !== 'draft') e(`${r.id}: status "${r.status}" is not draft (plan 023 D3: only the owner's marks change a status)`);
      if (r.statement !== undefined || r.reuses !== undefined) e(`${r.id}: an Evolution Readiness row reuses nothing and names no statement`);
    }
  }
  for (const x of evoReading(evoStrings(doc), EVO_READING_BAR).errs) e(`reading bar (plan 023 D9): ${x}`);
  // The chips: one row per starter variable, in the starters' order.
  const ids = (key, prefix) => (Array.isArray(doc[key]) ? doc[key] : []).map((r) => String(r.id)).filter((id) => id.startsWith(prefix)).map((id) => id.slice(prefix.length));
  const chips = ids('questionWords', 'W-CQ-vars-').filter((id) => id !== 'prompt' && id !== 'save');
  if (JSON.stringify(chips) !== JSON.stringify(ids('starters', 'W-ST-variable-'))) e(`the chip rows W-CQ-vars-<id> ${JSON.stringify(chips)} are not the starter variables ${JSON.stringify(ids('starters', 'W-ST-variable-'))}, in order`);
  for (const k of ['sheet', 'contextSheet']) if (typeof doc[k] !== 'string' || !doc[k].startsWith('docs/pedagogy/review/') || !doc[k].endsWith('.md')) e(`${k} "${doc[k]}" is not a .md file under docs/pedagogy/review/`);
  if (doc.sheet === doc.contextSheet) e('sheet and contextSheet are one file');
  // The decks.
  const contextIds = new Set((Array.isArray(doc.context) ? doc.context : []).map((r) => r.id));
  for (const id of Object.values(EVO_CONTEXT_CONTROLS)) if (!contextIds.has(id)) e(`context has no control row ${id}`);
  // Plan 028 SQ (was pagesOf(investigation) and firstOf by ER_PAGE_ORDER): an activity's model pages, open ones included,
  // in the page table's order; its first is where its deck is mounted.
  const activities = [...new Set(EVO_PAGE_TABLE.map((r) => `a${r.sourceActivity}`))];
  const pagesOf = (a) => EVO_PAGE_TABLE.filter((r) => `a${r.sourceActivity}` === a).map((r) => r.id);
  const firstOf = (a) => pagesOf(a)[0];
  const shown = new Set(Object.values(EVO_CONTEXT_CONTROLS));
  const deckIds = new Set();
  const pages = new Set();
  const decks = Array.isArray(doc.contextDecks) ? doc.contextDecks : [];
  if (!Array.isArray(doc.contextDecks)) e('contextDecks is not a list');
  for (const d of decks) {
    if (typeof d.id !== 'string' || !/^er-[a-z0-9-]+$/.test(d.id)) e(`deck id "${d.id}" is not er-<name>`);
    if (deckIds.has(d.id)) e(`deck ${d.id} appears twice`);
    deckIds.add(d.id);
    if (pages.has(d.page)) e(`${d.id}: page ${d.page} has two decks (features/context.ts shows the first only)`);
    pages.add(d.page);
    if (d.kind === 'activity') {
      if (!activities.includes(d.question)) e(`${d.id}: question "${d.question}" is not a real activity of the page table (a<n>)`);
      else {
        if (d.page !== firstOf(d.question)) e(`${d.id}: page ${d.page} is not ${d.question}'s first page in the page table (${firstOf(d.question)})`);
        if (JSON.stringify(d.reopenOn) !== JSON.stringify(pagesOf(d.question))) e(`${d.id}: reopenOn ${JSON.stringify(d.reopenOn)} is not ${d.question}'s pages ${JSON.stringify(pagesOf(d.question))}`);
      }
    } else if (d.kind === 'open') {
      if (d.question !== null) e(`${d.id}: an open deck has no question`);
      if (!EVO_OPEN_PAGES.includes(d.page)) e(`${d.id}: page ${d.page} is not an open page`);
      if (JSON.stringify(d.reopenOn) !== JSON.stringify([...EVO_OPEN_PAGES])) e(`${d.id}: reopenOn ${JSON.stringify(d.reopenOn)} is not the open pages ${JSON.stringify(EVO_OPEN_PAGES)}`);
    } else e(`${d.id}: kind "${d.kind}" is neither activity nor open`);
    if (!Array.isArray(d.slides) || !d.slides.length) e(`${d.id}: no slides`);
    const slideIds = new Set();
    for (const s of d.slides ?? []) {
      if (typeof s.id !== 'string' || !s.id || slideIds.has(s.id)) e(`${d.id}: slide id "${s.id}" is empty or repeated`);
      slideIds.add(s.id);
      if (!Array.isArray(s.sentences) || !s.sentences.length) e(`${d.id} ${s.id}: no sentences`);
      for (const id of [s.title, ...(s.sentences ?? [])]) {
        if (!contextIds.has(id)) e(`${d.id} ${s.id}: ${id} is not a context row`);
        if (shown.has(id)) e(`${d.id} ${s.id}: ${id} is shown twice (or is a control)`);
        shown.add(id);
      }
      // Plan 028, unit PIC (was: `if (s.picture !== null) e(... a picture (none is held; picture is null))` and
      // needsPicture always required): a slide holds a model still (flood's form, geo-flood-678/context.ts: source
      // "model", served paths under /context/evolution-readiness/, files on disk, an alt row W-CX-<slide>-alt shown by
      // no other slide, and no needsPicture), or none (picture null and a needsPicture saying what it would show).
      if (s.picture === null) {
        if (typeof s.needsPicture !== 'string' || !s.needsPicture) e(`${d.id} ${s.id}: no picture and no needsPicture`);
        if (s.alt !== undefined) e(`${d.id} ${s.id}: an alt row but no picture`);
      } else {
        // Plan 028, unit SQ (was: source "model" only, no other key): a model still (one or two images, never a -photo
        // file), or one open photo alone (`<name>-photo.jpg`; a credit only if SOURCES.md does not say public domain,
        // and then required); `imageSources`, when given, names each image's source and matches its file.
        const p = s.picture;
        if (!p || typeof p !== 'object' || !EVO_PICTURE_SOURCES.includes(p.source)) e(`${d.id} ${s.id}: picture source "${p?.source}" is neither "model" (our own redraw, plan 022 K12) nor "open" (a prepared open photo, plan 028 MEDIA)`);
        const images = Array.isArray(p?.images) ? p.images : [];
        if (!images.length || images.length > 2) e(`${d.id} ${s.id}: a picture has one or two images, not ${images.length}`);
        const sources = p?.imageSources ?? images.map(() => p?.source);
        if (p?.imageSources !== undefined && (!Array.isArray(p.imageSources) || p.imageSources.length !== images.length || p.imageSources.some((x) => !EVO_PICTURE_SOURCES.includes(x)) || !p.imageSources.includes(p.source))) e(`${d.id} ${s.id}: imageSources ${JSON.stringify(p.imageSources)} is not one source ("model" or "open") per image, including the picture's source`);
        let needsCredit = false;
        images.forEach((src, i) => {
          if (typeof src !== 'string' || !EVO_PICTURE_PATH.test(src)) { e(`${d.id} ${s.id}: image "${src}" is not /context/evolution-readiness/<name>.jpg`); return; }
          if (!evoPictureExists(src)) e(`${d.id} ${s.id}: image ${src} is not in apps/activity/public`);
          const photo = EVO_PHOTO_PATH.test(src);
          if (sources[i] === 'model' && photo) e(`${d.id} ${s.id}: image ${src} is a photo, not a still of the model`);
          if (sources[i] === 'open') {
            if (!photo) e(`${d.id} ${s.id}: image ${src} is said to be open but is not a prepared photo (<name>-photo.jpg)`);
            const pd = evoPhotoPublicDomain(src, readFile);
            if (pd === null) e(`${d.id} ${s.id}: image ${src} has no row in ${EVO_SOURCES_MD}`);
            else if (!pd) needsCredit = true;
          }
        });
        if (p?.source === 'open' && images.length !== 1) e(`${d.id} ${s.id}: an open photo stands alone on its slide (plan 028 section 8e), not with ${images.length - 1} other image(s)`);
        if (needsCredit && (typeof p?.credit !== 'string' || !p.credit)) e(`${d.id} ${s.id}: an open photo that is not public domain needs its credit`);
        if (!needsCredit && p?.credit !== undefined) e(`${d.id} ${s.id}: a credit on a picture that needs none (a model still, or a public-domain photo)`);
        if (p && Object.keys(p).some((k) => !['source', 'images', 'imageSources', 'credit'].includes(k))) e(`${d.id} ${s.id}: picture has keys other than source, images, imageSources and credit`);
        if (s.needsPicture !== undefined) e(`${d.id} ${s.id}: a picture is held, so no needsPicture`);
        const alt = `W-CX-${s.id}-alt`;
        if (s.alt !== alt) e(`${d.id} ${s.id}: alt "${s.alt}" is not ${alt}`);
        else {
          if (!contextIds.has(alt)) e(`${d.id} ${s.id}: ${alt} is not a context row`);
          if (shown.has(alt)) e(`${d.id} ${s.id}: ${alt} is shown twice (or is a control)`);
          shown.add(alt);
        }
      }
    }
  }
  for (const a of activities) {
    const n = decks.filter((d) => d.kind === 'activity' && d.question === a).length;
    if (n !== 1) e(`${n} decks for activity ${a}; want one`);
  }
  // Plan 028, unit SQ (was: exactly one open deck): activity 10's deck re-opens on the open pages; an open deck is allowed.
  const open = decks.filter((d) => d.kind === 'open').length;
  if (open > 1) e(`${open} open decks; want at most one for the open pages`);
  for (const id of contextIds) if (!shown.has(id)) e(`context row ${id} is shown by no slide and is no control`);
  for (const x of checkEvoFraming(doc, readFile)) e(x);
  return errs;
}

// Plan 028, unit LO: the framing rows and their places. Fails if a row breaks W0's row rules or the reading bar, is not
// a draft (or approved with the owner's mark), is said to be verbatim and is not in its real page's words
// (evoPromptWords of prompts-real.json), or is a paraphrase and its `paraphraseOf` is not; if a place names a page that is not
// a model page of the page table, a row that is not a framing row, or a caption anchor that the page's tour
// (affordances-evo.json `pageTours`) never rings; if a card line repeats a sentence of the deck shown on its page; or if
// a row is placed other than exactly once.
export function checkEvoFraming(doc, readFile = readRoot) {
  const errs = [];
  const e = (m) => errs.push(`framing: ${m}`);
  if (doc.framing === undefined && doc.framingPlaces === undefined) return errs;
  if (!Array.isArray(doc.framing)) { e('framing is not a list'); return errs; }
  const seen = new Set(EVO_LISTS.flatMap(([key]) => (doc[key] ?? []).map((r) => r.id)));
  checkRows(doc.framing, { idRe: EVO_FRAMING_ID, idShape: 'W-FR-E-<page>-<name>', sections: new Set([EVO_FRAMING_SECTION]), seen, statementWords: () => new Map(), readFile, e });
  for (const x of evoReading(doc.framing.map((r) => r.text).filter((t) => typeof t === 'string'), EVO_READING_BAR).errs) e(`reading bar (plan 023 D9): ${x}`);
  let prompts = null;
  try { prompts = JSON.parse(readFile(EVO_PROMPTS_REAL)); } catch { e(`${EVO_PROMPTS_REAL} cannot be read`); }
  const pageWords = new Map((prompts?.pages ?? []).map((p) => [p.locator, evoPromptWords([...p.texts.map((t) => t.text), ...p.questions.map((q) => q.prompt)].join(' \n '))]));
  const byId = new Map();
  for (const r of doc.framing) {
    byId.set(r.id, r);
    if (r.status === 'approved') { const why = evoOwnerApproval(r, readFile); if (why) e(`${r.id}: status "approved" without the owner's mark: ${why}`); }
    else if (r.status !== 'draft') e(`${r.id}: status "${r.status}" is not draft (only the owner's marks change a status)`);
    if (r.realSource !== 'docs/pedagogy/evolution-readiness/PAGES.md') e(`${r.id}: realSource is not docs/pedagogy/evolution-readiness/PAGES.md`);
    const words = pageWords.get(r.locator);
    if (words === undefined) { e(`${r.id}: locator "${r.locator}" is not a page of ${EVO_PROMPTS_REAL}`); continue; }
    if (r.basis === 'verbatim') {
      if (!words.includes(r.text)) e(`${r.id}: said to be verbatim, but "${r.text}" is not in ${r.locator}'s words`);
      if (r.paraphraseOf !== undefined) e(`${r.id}: a verbatim row has no paraphraseOf`);
    } else if (r.basis === 'paraphrase') {
      if (typeof r.paraphraseOf !== 'string' || !words.includes(evoPromptWords(r.paraphraseOf)) || !/\bPARAPHRASE\b/.test(r.source ?? '')) e(`${r.id}: a paraphrase names the real words it changes (paraphraseOf, in ${r.locator}'s words) and says PARAPHRASE in its source`);
      if (typeof r.paraphraseOf === 'string' && evoPromptWords(r.paraphraseOf) === r.text) e(`${r.id}: a paraphrase, but its text is the real text`);
    } else e(`${r.id}: basis "${r.basis}" is neither verbatim nor paraphrase`);
  }
  const places = doc.framingPlaces;
  if (!places || typeof places !== 'object' || typeof places.cards !== 'object' || typeof places.tourCaptions !== 'object') { e('framingPlaces is not {cards, tourCaptions}'); return errs; }
  const modelPages = new Set(EVO_PAGE_TABLE.map((r) => r.id));
  const placed = new Map();
  const place = (id, where) => placed.set(id, [...(placed.get(id) ?? []), where]);
  let tours = [];
  try { tours = JSON.parse(readFile(EVO_AFFORDANCES)).pageTours ?? []; } catch { e(`${EVO_AFFORDANCES} cannot be read`); }
  const deckOf = (page) => (doc.contextDecks ?? []).find((d) => d.page === page || (d.reopenOn ?? []).includes(page));
  const contextText = new Map((doc.context ?? []).map((r) => [r.id, r.text]));
  for (const [page, ids] of Object.entries(places.cards)) {
    if (!modelPages.has(page)) e(`card page ${page} is not a page of the page table`);
    const deck = deckOf(page);
    if (deck === undefined || deck.question === null) e(`card page ${page} shows no deck with a question card`);
    const sentences = new Set((deck?.slides ?? []).flatMap((s) => s.sentences.map((id) => contextText.get(id))));
    for (const id of Array.isArray(ids) ? ids : []) {
      if (!byId.has(id)) { e(`card ${page}: ${id} is not a framing row`); continue; }
      if (sentences.has(byId.get(id).text)) e(`card ${page}: ${id} repeats a sentence of deck ${deck.id}`);
      place(id, `card ${page}`);
    }
  }
  for (const [page, list] of Object.entries(places.tourCaptions)) {
    if (!modelPages.has(page)) e(`caption page ${page} is not a page of the page table`);
    const tour = tours.find((t) => t.page === page);
    const rung = new Set((tour?.tour ?? []).flatMap((l) => /^pulse\s+(\S+)$/.exec(String(l).trim())?.[1] ?? []));
    for (const c of Array.isArray(list) ? list : []) {
      if (!byId.has(c.row)) { e(`caption ${page}: ${c.row} is not a framing row`); continue; }
      if (!rung.has(c.anchor)) e(`caption ${page}: ${c.row}'s anchor ${c.anchor} is rung by no step of the ${page} tour`);
      place(c.row, `caption ${page} ${c.anchor}`);
    }
  }
  for (const r of doc.framing) {
    const at = placed.get(r.id) ?? [];
    if (at.length !== 1) e(`${r.id} is placed ${at.length} times (${at.join('; ') || 'nowhere'}); want once`);
  }
  return errs;
}

export function renderEvoTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${EVO_AUTHORED}\`. Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 023, unit EC8: the interface wording rows of the Evolution Readiness curriculum, by list. PROPOSED, NOT APPROVED',
    '// (plan 023 D3): every row is a draft, so apps/activity/src/features/scaffold-words.ts shows its words only with',
    '// drafts=1, marked "[draft]". apps/activity/src/curricula/evolution-readiness/index.ts names these tables.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
  ];
  for (const [key, name] of EVO_LISTS) {
    L.push('', `// The authored document's \`${key}\`.`, `export const ${name}: readonly ScaffoldWordRow[] = [`, ...(doc[key] ?? []).map(rowLine), '];');
  }
  // Plan 028, unit LO: the framing rows (the real pages' prompts), when the document has them.
  if (doc.framing !== undefined) L.push('', "// The authored document's `framing` (plan 028 unit LO: the real pages' prompts, W-FR-E-*).", 'export const EVO_FRAMING_WORDS: readonly ScaffoldWordRow[] = [', ...doc.framing.map(rowLine), '];');
  L.push('');
  return L.join('\n');
}

export function renderEvoContextTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${EVO_AUTHORED}\` (its \`contextDecks\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 023, unit EC8: the Evolution Readiness curriculum\'s context member (K17; contracts context.ts), read by',
    '// features/context.ts only with context=1. Plan 028, unit SQ: one deck per REAL Concord activity (on the activity\'s',
    '// first model page, re-openable on all its model pages), its words the real pages\' (docs/pedagogy/review/',
    '// evo-real-2026-12-10/decks-real.json). Every title and sentence is a row of EVO_CONTEXT_WORDS (W-CX-*), every one a',
    '// draft (plan 023 D3): no slide shows without drafts=1. A deck\'s last card is its activity\'s central question, which',
    '// features/context.ts shows only once the question is approved.',
    '// Plan 028, unit PIC: a slide\'s picture is a still of the model (source "model"; our own redraw, plan 022 K12),',
    '// served from apps/activity/public/context/evolution-readiness/ (sources in public/context/SOURCES.md), with its alt',
    '// text row W-CX-<slide>-alt, a draft like every other row. Plan 028, unit SQ: or one public-domain open photo alone',
    '// (source "open", unit MEDIA), on an introduction slide. A slide with no picture names, in `needsPicture`, what a',
    '// still would show (to the owner only, with drafts=1); it is owed (docs/completion/028-SQ.md).',
    '// Data only: this file imports contracts and nothing else.',
    ...(doc.framing !== undefined
      ? [
          '// Plan 028, unit LO (the owner\'s O-prompts = yes): ER_FRAMING, the real pages\' prompts placed as flood places its framing',
          '// lines (contracts ContextFraming): a card line under the central question of the deck shown on the page, and a caption',
          '// on the page tour\'s step that rings the control. Every row is a draft (EVO_FRAMING_WORDS): a card line shows only with',
          '// drafts=1, marked; a caption only once approved (features/tour-captions.ts).',
          'import { EVO_CONTEXT_WORDS, EVO_FRAMING_WORDS, type ContextDeck, type ContextFraming, type CurriculumContext } from "@hazbot/contracts";',
        ]
      : ['import { EVO_CONTEXT_WORDS, type ContextDeck, type CurriculumContext } from "@hazbot/contracts";']),
    '',
    'export const ER_CONTEXT_DECKS: readonly ContextDeck[] = [',
  ];
  for (const d of doc.contextDecks) {
    L.push('  {', `    id: ${JSON.stringify(d.id)},`, `    kind: ${JSON.stringify(d.kind)},`, `    page: ${JSON.stringify(d.page)},`, '    slides: [');
    for (const s of d.slides) {
      const slide = s.picture === null
        ? { id: s.id, title: s.title, sentences: s.sentences, picture: null, needsPicture: s.needsPicture }
        : { id: s.id, title: s.title, alt: s.alt, sentences: s.sentences, picture: { source: s.picture.source, images: s.picture.images, ...(s.picture.imageSources ? { imageSources: s.picture.imageSources } : {}), ...(s.picture.credit ? { credit: s.picture.credit } : {}) } };
      L.push(`      ${JSON.stringify(slide)},`);
    }
    L.push('    ],', `    question: ${JSON.stringify(d.question)},`, `    reopenOn: ${JSON.stringify(d.reopenOn)},`, '  },');
  }
  if (doc.framing === undefined) L.push('];', '', 'export const ER_CONTEXT: CurriculumContext = {', '  decks: ER_CONTEXT_DECKS,', '  wording: EVO_CONTEXT_WORDS,', `  controls: ${JSON.stringify(EVO_CONTEXT_CONTROLS)},`, '};', '');
  else {
    // Plan 028, unit LO: the framing member and its rows (was: `wording: EVO_CONTEXT_WORDS` and no `framing`).
    const fp = doc.framingPlaces;
    L.push('];', '', 'export const ER_FRAMING: ContextFraming = {', '  cards: {');
    for (const [page, ids] of Object.entries(fp.cards)) L.push(`    ${page}: ${JSON.stringify(ids)},`);
    L.push('  },', '  tourCaptions: {');
    for (const [page, list] of Object.entries(fp.tourCaptions)) L.push(`    ${page}: [${list.map((c) => `{ anchor: ${JSON.stringify(c.anchor)}, row: ${JSON.stringify(c.row)} }`).join(', ')}],`);
    L.push('  },', '};', '', 'export const ER_CONTEXT: CurriculumContext = {', '  decks: ER_CONTEXT_DECKS,', '  wording: [...EVO_CONTEXT_WORDS, ...EVO_FRAMING_WORDS],', '  framing: ER_FRAMING,', `  controls: ${JSON.stringify(EVO_CONTEXT_CONTROLS)},`, '};', '');
  }
  return L.join('\n');
}

const evoCell = (s) => String(s ?? '').replace(/\|/g, '\\|');
const EVO_LIST_TITLES = {
  rows: 'The curriculum\'s own rows (K5 `wording`)',
  starters: 'The sentence starter (K6 `starters`)',
  questionWords: 'The central question\'s controls on the open pages (K16 `questions.wording`)',
  notebook: 'The notebook',
  claimCards: 'The claim cards',
  prove: 'The card that poses a claim to test against',
  context: 'The context slides (K17 `context`)',
  glosses: 'The glosses (K7 `glosses`)',
  tourWords: 'The words at a control\'s first tour encounter (plan 031 unit R)',
};
const EVO_ABOUT = { rows: '_aboutRows', starters: '_aboutStarters', questionWords: '_aboutQuestionWords', notebook: '_aboutNotebook', claimCards: '_aboutClaimCards', prove: '_aboutProve', context: '_aboutContext', glosses: '_aboutGlosses', tourWords: '_aboutTourWords' };

export function renderEvoSheet(doc) {
  const n = EVO_LISTS.reduce((a, [key]) => a + doc[key].length, 0);
  const L = [
    `# Evolution Readiness scaffolding wording: review sheet, generated ${doc.date}`,
    '',
    `**Generated** by \`node scripts/pedagogy-scaffold-wording.mjs\` from \`${EVO_AUTHORED}\` (plan 023, unit EC8). Do not`,
    'edit by hand: the owner\'s marks are entered in the authored table and the sheet is generated again.',
    '',
    `**Status: PROPOSED.** ${n} rows, every one a **draft**: no student sees these words. They show only with \`drafts=1\`, each`,
    'marked "[draft]". Written for grade 4 (plan 023 section 2.3): every string is at most 25 words and 118 characters, and',
    'none uses the words species, offspring, extinct, environment, population, trait, predator or prey.',
    '',
    '**How to answer.** In each row\'s last column write one of: **approve A**, **approve B**, **edit:** followed by the',
    'exact words, **drop**, or a question. A row left blank stays a draft.',
    '',
  ];
  for (const [key, name] of EVO_LISTS) {
    L.push('---', '', `## ${EVO_LIST_TITLES[key]}: \`${key}\` (${name}, ${doc[key].length} rows)`, '', doc[EVO_ABOUT[key]] ?? '', '');
    if (!doc[key].length) continue;
    L.push("| Id | Where and when | Draft (A) | Alternative (B) | Source | Flag | Status | Owner's answer |", '|---|---|---|---|---|---|---|---|');
    for (const r of doc[key]) L.push(`| ${[r.id, r.where, r.a, r.b, r.source, r.flag, r.status].map(evoCell).join(' | ')} | |`);
    L.push('');
  }
  return L.join('\n');
}

export function renderEvoContextSheet(doc) {
  const byId = new Map(doc.context.map((r) => [r.id, r]));
  const L = [
    `# Evolution Readiness context slides: review sheet, generated ${doc.date}`,
    '',
    `**Generated** by \`node scripts/pedagogy-scaffold-wording.mjs\` from \`${EVO_AUTHORED}\` (its \`contextDecks\` and`,
    '`context` rows; plan 023, unit EC8). Do not edit by hand: the owner\'s marks are entered in the authored table and the',
    'sheet is generated again.',
    '',
    '**Status: PROPOSED.** Every word is a **draft**: the slides show only with `context=1&drafts=1`, each line marked',
    '"[draft]". A deck is short background a fourth grader reads before the pages. It says what is on the page; it never',
    'says which statements hold. Each slide\'s picture is a still of the model (plan 028, unit PIC; how each was made:',
    '`apps/activity/public/context/SOURCES.md`, "Evolution Readiness"); its alt text is a draft row like the others.',
    '',
    '**How to answer.** On each `- **Owner:**` line write **approve**, **edit:** followed by the exact words (name the',
    'row), **drop** (the slide), or a question. A line left blank stays a draft.',
    '',
    '## The controls',
    '',
    '| Control | Row | Draft |',
    '|---|---|---|',
    ...Object.entries(EVO_CONTEXT_CONTROLS).map(([k, id]) => `| ${k} | ${id} | ${evoCell(byId.get(id).a)} |`),
    '',
  ];
  for (const d of doc.contextDecks) {
    L.push('---', '', `## ${d.id}: ${d.kind === 'open' ? 'the open pages' : `activity ${d.question}`}`, '');
    L.push(`- **Shown on:** page \`${d.page}\`, once per student; re-opened from ${d.reopenOn.map((p) => `\`${p}\``).join(', ')}.`);
    L.push(d.question === null ? '- **Last card:** none (the student writes or chooses the question).' : `- **Last card:** the central question \`CQ-E-${d.question}\`, under "Our question" (shown only once the question is approved).`, '');
    for (const s of d.slides) {
      L.push(`### Slide ${s.id}: ${byId.get(s.title).text}`, '', `- \`${s.title}\`: ${byId.get(s.title).a}`);
      for (const id of s.sentences) L.push(`- \`${id}\`: ${byId.get(id).a}`);
      if (s.picture === null) L.push(`- **Picture:** none held. Needs: ${s.needsPicture}.`);
      else L.push(`- **Picture:** ${s.picture.images.map((src) => `\`${src}\``).join(' and ')} (${s.picture.source === 'open' ? 'an open photo' : 'a still of the model'}).`, `- \`${s.alt}\` (alt text): ${byId.get(s.alt).a}`);
      L.push('- **Owner:**', '');
    }
  }
  // Plan 028, unit LO: the real pages' prompts (framing rows), page by page. Answered on the owner's page
  // (docs/completion/028-LO-rows.json), not in this sheet, so no owner line.
  if (doc.framing !== undefined) {
    const fr = new Map(doc.framing.map((r) => [r.id, r]));
    L.push('---', '', '## The real pages\' prompts (framing rows W-FR-E-*, plan 028 unit LO)', '', 'Card lines show under the central question on the question card of the deck shown on the page (only with `drafts=1`, marked, until approved); captions show beside the control a page tour rings (only once approved, with `tour=1`).', '');
    L.push('| Page | Place | Row | Words | Basis |', '|---|---|---|---|---|');
    for (const [page, ids] of Object.entries(doc.framingPlaces.cards)) for (const id of ids) L.push(`| ${page} | card | ${id} | ${evoCell(fr.get(id).text)} | ${fr.get(id).basis} |`);
    for (const [page, list] of Object.entries(doc.framingPlaces.tourCaptions)) for (const c of list) L.push(`| ${page} | caption at \`${c.anchor}\` | ${c.row} | ${evoCell(fr.get(c.row).text)} | ${fr.get(c.row).basis} |`);
    L.push('');
  }
  return L.join('\n');
}

export function buildEvo(readFile = readRoot) {
  const doc = JSON.parse(readFile(EVO_AUTHORED));
  const errs = checkEvoTable(doc, readFile);
  if (errs.length) throw new Error(errs.join('\n'));
  return { doc, ts: renderEvoTs(doc), contextTs: renderEvoContextTs(doc), sheet: renderEvoSheet(doc), contextSheet: renderEvoContextSheet(doc) };
}

export const evoOutputs = (out) => [[EVO_TS_OUT, out.ts], [EVO_CONTEXT_TS_OUT, out.contextTs], [out.doc.sheet, out.sheet], [out.doc.contextSheet, out.contextSheet]];

export function checkEvoCommitted(readFile = readRoot) {
  let out;
  try {
    out = buildEvo(readFile);
  } catch (err) {
    return String(err.message).split('\n');
  }
  const errs = [];
  for (const [f, t] of evoOutputs(out)) {
    let have = null;
    try { have = readFile(f); } catch { /* missing */ }
    if (have !== t) errs.push(`EC8: ${f} differs from what the generator writes (rerun node scripts/pedagogy-scaffold-wording.mjs)`);
  }
  return errs;
}

// ---- Plan 031, unit W1: wildfire's context slides and its tours' captions ------------------------------------------
//
// docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, last section (the owner, 2026-12-14: "Add
// questions and slides to wildfire and use for pills."; "By captions, do you mean glosses? Can we add those?").
// Input (read, never written): docs/pedagogy/store/authored/scaffold-wording-wildfire.json, its lists `context` (rows
// W-CX-W-*, section W-CX-W: the deck's titles, sentences and alt texts), `framing` (rows W-FR-W-*, section W-FR-W: the
// captions of wildfire's page tours), `contextDecks` (which rows each slide shows) and `framingPlaces` ({cards,
// tourCaptions}: which caption goes on which tour stop); docs/pedagogy/store/authored/questions-wildfire.json (the
// activities that have a question); apps/activity/public/resource-media/SOURCES.md (every picture must be listed there).
// Outputs: packages/contracts/src/statements/scaffold-wording-wildfire-context.ts (WILDFIRE_CONTEXT_WORDS,
// WILDFIRE_FRAMING_WORDS, each row written by rowLine) and apps/activity/src/curricula/wildfire-830/context.ts
// (WILDFIRE_CONTEXT_DECKS, WILDFIRE_FRAMING, WILDFIRE_CONTEXT: the curriculum's `context` member, K17; the deck's
// controls are flood's approved W-CX-back/next/dot/reopen/question-title rows, by reference).
// Every row unit W writes is a DRAFT (shown only with drafts=1, marked; a tour caption only once approved, as
// apps/activity/src/features/tour-captions.ts admits approved rows only). Only the owner's marks change a status.
// Fails (every problem named) if: a row fails W0's row rules (id form, section, draft text = its A cell, approvedBy on an
// approved row, a forbidden word); a string is over the reading bar of plan 023 D9 (25 words, 118 characters; the
// statement tables' measured maximum); a deck's page is not a wildfire page (a2p3, a2p4, a2p5) or its question is not
// an activity of questions-wildfire.json; a slide names a row that is neither a context row nor an approved row of the
// wildfire table's `rows` (an approved word reused by id); a picture's source is not "module" or "model", or its file
// is not under /resource-media/wildfire/, not on disk, or not listed in SOURCES.md; a context row is shown by no slide;
// a caption's page is not a wildfire page or its row is not a framing row; a framing row is placed on no tour stop.
export const WILDFIRE_CONTEXT_TS_OUT = 'packages/contracts/src/statements/scaffold-wording-wildfire-context.ts';
export const WILDFIRE_CONTEXT_MEMBER_OUT = 'apps/activity/src/curricula/wildfire-830/context.ts';
export const WILDFIRE_CONTEXT_SECTION = 'W-CX-W';
export const WILDFIRE_FRAMING_SECTION = 'W-FR-W';
export const WILDFIRE_CONTEXT_PAGES = ['a2p3', 'a2p4', 'a2p5'];
export const WILDFIRE_PICTURE_PATH = /^\/resource-media\/wildfire\/[A-Za-z0-9_.-]+\.(jpg|png)$/;
const WILDFIRE_QUESTIONS_AUTHORED = 'docs/pedagogy/store/authored/questions-wildfire.json';
const RESOURCE_SOURCES_MD = 'apps/activity/public/resource-media/SOURCES.md';
export const WILDFIRE_CONTEXT_CONTROLS = { back: 'W-CX-back', next: 'W-CX-next', dot: 'W-CX-dot', reopen: 'W-CX-reopen', questionTitle: 'W-CX-question-title' };

export function checkWildfireContext(doc, readFile = readRoot) {
  const errs = [];
  const e = (m) => errs.push(`CX-W: ${m}`);
  if (doc.context === undefined) return errs;
  if (!Array.isArray(doc.context) || !Array.isArray(doc.framing ?? []) || !Array.isArray(doc.contextDecks)) { e('context, framing and contextDecks must be lists'); return errs; }
  const seen = new Set();
  checkRows(doc.context, { idRe: /^W-CX-W-[a-z0-9-]+$/, idShape: 'W-CX-W-<name>', sections: new Set([WILDFIRE_CONTEXT_SECTION]), seen, statementWords: () => new Map(), readFile, e });
  checkRows(doc.framing ?? [], { idRe: /^W-FR-W-[a-z0-9-]+$/, idShape: 'W-FR-W-<name>', sections: new Set([WILDFIRE_FRAMING_SECTION]), seen, statementWords: () => new Map(), readFile, e });
  for (const r of [...doc.context, ...(doc.framing ?? [])]) if (!['draft', 'approved'].includes(r.status)) e(`${r.id}: status "${r.status}" is neither draft nor approved`);
  const strings = [...doc.context, ...(doc.framing ?? [])].flatMap((r) => [r.text, ...(r.parts ?? [])]).filter((x) => typeof x === 'string');
  for (const x of evoReading(strings, EVO_READING_BAR).errs) e(`reading bar (plan 023 D9): ${x}`);
  let activities = [];
  try { activities = (JSON.parse(readFile(WILDFIRE_QUESTIONS_AUTHORED)).questions ?? []).map((q) => q.activity); } catch { e(`${WILDFIRE_QUESTIONS_AUTHORED} cannot be read`); }
  let sources = '';
  try { sources = readFile(RESOURCE_SOURCES_MD); } catch { e(`${RESOURCE_SOURCES_MD} cannot be read`); }
  const contextIds = new Set(doc.context.map((r) => r.id));
  const approvedRows = new Set((doc.rows ?? []).filter((r) => r.status === 'approved' && typeof r.text === 'string').map((r) => r.id));
  const used = new Set();
  const deckIds = new Set();
  for (const d of doc.contextDecks) {
    if (deckIds.has(d.id)) e(`deck ${d.id} appears twice`);
    deckIds.add(d.id);
    if (!/^wildfire-[a-z0-9-]+$/.test(d.id ?? '')) e(`deck id "${d.id}" is not wildfire-<name>`);
    if (d.kind !== 'activity') e(`${d.id}: kind "${d.kind}" is not activity`);
    if (!WILDFIRE_CONTEXT_PAGES.includes(d.page)) e(`${d.id}: page "${d.page}" is not a wildfire page`);
    if (!activities.includes(d.question)) e(`${d.id}: question "${d.question}" is not an activity of ${WILDFIRE_QUESTIONS_AUTHORED}`);
    for (const p of d.reopenOn ?? []) if (!WILDFIRE_CONTEXT_PAGES.includes(p)) e(`${d.id}: reopen page "${p}" is not a wildfire page`);
    for (const sl of d.slides ?? []) {
      for (const id of [sl.title, ...(sl.sentences ?? []), ...(sl.alt !== undefined ? [sl.alt] : [])]) {
        if (contextIds.has(id)) used.add(id);
        else if (!approvedRows.has(id)) e(`${d.id}/${sl.id}: "${id}" is neither a context row nor an approved row of the wildfire table`);
      }
      if (sl.picture === null) continue;
      if (!['module', 'model'].includes(sl.picture?.source)) e(`${d.id}/${sl.id}: picture source "${sl.picture?.source}" is not module or model`);
      if (sl.alt === undefined) e(`${d.id}/${sl.id}: a picture with no alt row`);
      for (const img of sl.picture?.images ?? []) {
        if (!WILDFIRE_PICTURE_PATH.test(img)) e(`${d.id}/${sl.id}: picture "${img}" is not under /resource-media/wildfire/`);
        else if (!existsSync(path.join(ROOT, 'apps/activity/public', img))) e(`${d.id}/${sl.id}: picture "${img}" is not on disk`);
        else if (sources && !sources.includes(`\`${img.replace(/^\/resource-media\//, '')}\``)) e(`${d.id}/${sl.id}: picture "${img}" is not listed in ${RESOURCE_SOURCES_MD}`);
      }
    }
  }
  for (const id of contextIds) if (!used.has(id)) e(`${id}: shown by no slide`);
  const framingIds = new Set((doc.framing ?? []).map((r) => r.id));
  const placed = new Set();
  const fp = doc.framingPlaces ?? { cards: {}, tourCaptions: {} };
  for (const [page, ids] of Object.entries(fp.cards ?? {})) {
    if (!WILDFIRE_CONTEXT_PAGES.includes(page)) e(`framing card page "${page}" is not a wildfire page`);
    for (const id of ids) { if (!framingIds.has(id)) e(`framing card ${id} is not a framing row`); placed.add(id); }
  }
  for (const [page, list] of Object.entries(fp.tourCaptions ?? {})) {
    if (!WILDFIRE_CONTEXT_PAGES.includes(page)) e(`tour caption page "${page}" is not a wildfire page`);
    for (const c of list) {
      if (typeof c.anchor !== 'string' || !c.anchor) e(`tour caption on ${page} names no anchor`);
      if (!framingIds.has(c.row)) e(`tour caption ${c.row} is not a framing row`);
      placed.add(c.row);
    }
  }
  for (const id of framingIds) if (!placed.has(id)) e(`${id}: placed on no tour stop or card`);
  // Plan 031, unit V (docs/completion/031-V.md): `tourWords`, the words at a control's first tour encounter (rows
  // W-S-W-* of unit S, W-V-W-* of unit V; generated into WILDFIRE_TOUR_WORDS; which anchor shows which row:
  // apps/activity/src/curricula/wildfire-830/tour-words.ts). W0's row rules; draft or approved only; the reading bar; and
  // an approved row's words are quoted exactly in its approvedBy answer (the owner's words, as the framing rows' rule).
  if (doc.tourWords !== undefined) {
    if (!Array.isArray(doc.tourWords)) e('tourWords is not a list');
    else {
      checkRows(doc.tourWords, { idRe: WILDFIRE_TOUR_WORDS_ID, idShape: 'W-<unit>-W-tour-<name>', sections: new Set(WILDFIRE_TOUR_WORDS_SECTIONS), seen, statementWords: () => new Map(), readFile, e });
      for (const r of doc.tourWords) {
        if (!['draft', 'approved'].includes(r.status)) e(`${r.id}: status "${r.status}" is neither draft nor approved`);
        if ((r.parts ?? []).length) e(`${r.id}: a tour-words row is one line (no parts)`);
        if (r.status === 'approved' && typeof r.text === 'string' && !String(r.approvedBy?.answer ?? '').includes(`"${r.text}"`)) e(`${r.id}: its approvedBy answer does not quote its words exactly`);
      }
      for (const x of evoReading(doc.tourWords.map((r) => r.text).filter((x) => typeof x === 'string'), EVO_READING_BAR).errs) e(`reading bar (plan 023 D9): ${x}`);
    }
  }
  return errs;
}
export const WILDFIRE_TOUR_WORDS_ID = /^W-[A-Z]-W-tour-[a-z0-9-]+$/;
export const WILDFIRE_TOUR_WORDS_SECTIONS = ['W-S-W', 'W-V-W', 'W-W-W']; // Plan 031, unit W: + W-W-W (Restart).

export function renderWildfireContextWordsTs(doc) {
  return [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${WILDFIRE_AUTHORED}\` (its \`context\` and \`framing\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 031, unit W1: the words of wildfire\'s activity context slides (rows W-CX-W-*) and of its page tours\' captions',
    '// (rows W-FR-W-*), each with its status. Drafted by unit W: every "draft" row is shown only with drafts=1, marked',
    '// (features/scaffold-words.ts); a caption only once approved (features/tour-captions.ts). The wildfire curriculum\'s',
    '// context member (apps/activity/src/curricula/wildfire-830/context.ts) names these tables.',
    '',
    'import type { ScaffoldWordRow } from "./scaffold-wording-flood";',
    '',
    'export const WILDFIRE_CONTEXT_WORDS: readonly ScaffoldWordRow[] = [',
    ...doc.context.map(rowLine),
    '];',
    '',
    'export const WILDFIRE_FRAMING_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.framing ?? []).map(rowLine),
    '];',
    '',
    // Plan 031, unit V: the words at a control's first tour encounter (the table's `tourWords`).
    '// Plan 031, unit V: the words at a control\'s first tour encounter (rows W-S-W-*, W-V-W-*, W-W-W-*; the table\'s `tourWords`),',
    '// read by apps/activity/src/features/tour-words.ts through apps/activity/src/curricula/wildfire-830/tour-words.ts.',
    'export const WILDFIRE_TOUR_WORDS: readonly ScaffoldWordRow[] = [',
    ...(doc.tourWords ?? []).map(rowLine),
    '];',
    '',
  ].join('\n');
}

export function renderWildfireContextMemberTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-scaffold-wording.mjs` from',
    `// \`${WILDFIRE_AUTHORED}\` (its \`contextDecks\` and \`framingPlaces\`). Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 031, unit W1 (the owner, 2026-12-14: "Add questions and slides to wildfire and use for pills."): the wildfire',
    '// curriculum\'s context member (K17; contracts context.ts), read by features/context.ts only with context=1. One deck,',
    '// on Activity 2\'s first page (a2p3), re-openable on its three pages, ending on Activity 2\'s central question (the',
    '// questions member, CQ-W-a2). Its words are WILDFIRE_CONTEXT_WORDS (drafts by unit W: no slide shows without',
    '// drafts=1) or an approved row of the wildfire table reused by id (W6-W-picture-alt). The pictures are the module\'s',
    '// own (source "module") or our capture of the model (source "model"), served from apps/activity/public/resource-media/',
    '// wildfire/ and listed in apps/activity/public/resource-media/SOURCES.md. WILDFIRE_FRAMING: the captions of the page',
    '// tours\' ringed stops, drafts (shown only once approved: features/tour-captions.ts). The deck\'s controls are flood\'s',
    '// approved rows (FLOOD_CONTEXT_WORDS), by reference. Data only: this file imports contracts and nothing else.',
    'import { FLOOD_CONTEXT_WORDS, WILDFIRE_CONTEXT_WORDS, WILDFIRE_FRAMING_WORDS, type ContextDeck, type ContextFraming, type CurriculumContext } from "@hazbot/contracts";',
    '',
    `const CONTROLS = ${JSON.stringify(WILDFIRE_CONTEXT_CONTROLS)};`,
    '',
    'export const WILDFIRE_CONTEXT_DECKS: readonly ContextDeck[] = [',
  ];
  for (const d of doc.contextDecks) {
    L.push('  {', `    id: ${JSON.stringify(d.id)},`, `    kind: ${JSON.stringify(d.kind)},`, `    page: ${JSON.stringify(d.page)},`, '    slides: [');
    for (const sl of d.slides) {
      const slide = sl.picture === null
        ? { id: sl.id, title: sl.title, sentences: sl.sentences, picture: null }
        : { id: sl.id, title: sl.title, alt: sl.alt, sentences: sl.sentences, picture: { source: sl.picture.source, images: sl.picture.images, ...(sl.picture.credit ? { credit: sl.picture.credit } : {}) } };
      L.push(`      ${JSON.stringify(slide)},`);
    }
    L.push('    ],', `    question: ${JSON.stringify(d.question)},`, `    reopenOn: ${JSON.stringify(d.reopenOn ?? [])},`, '  },');
  }
  const fp = doc.framingPlaces ?? { cards: {}, tourCaptions: {} };
  L.push('];', '', 'export const WILDFIRE_FRAMING: ContextFraming = {', '  cards: {');
  for (const [page, ids] of Object.entries(fp.cards ?? {})) L.push(`    ${page}: ${JSON.stringify(ids)},`);
  L.push('  },', '  tourCaptions: {');
  for (const [page, list] of Object.entries(fp.tourCaptions ?? {})) L.push(`    ${page}: [${list.map((c) => `{ anchor: ${JSON.stringify(c.anchor)}, row: ${JSON.stringify(c.row)} }`).join(', ')}],`);
  L.push(
    '  },',
    '};',
    '',
    'export const WILDFIRE_CONTEXT: CurriculumContext = {',
    '  decks: WILDFIRE_CONTEXT_DECKS,',
    '  wording: [...WILDFIRE_CONTEXT_WORDS, ...WILDFIRE_FRAMING_WORDS, ...FLOOD_CONTEXT_WORDS.filter((r) => Object.values(CONTROLS).includes(r.id))],',
    '  framing: WILDFIRE_FRAMING,',
    '  controls: CONTROLS,',
    '};',
    '',
  );
  return L.join('\n');
}

// The two outputs, or none when the wildfire table has no `context`. Throws (every problem named) when a check fails.
export function wildfireContextOutputs(readFile = readRoot) {
  const doc = JSON.parse(readFile(WILDFIRE_AUTHORED));
  if (doc.context === undefined) return [];
  const errs = checkWildfireContext(doc, readFile);
  if (errs.length) throw new Error(errs.join('\n'));
  return [[WILDFIRE_CONTEXT_TS_OUT, renderWildfireContextWordsTs(doc)], [WILDFIRE_CONTEXT_MEMBER_OUT, renderWildfireContextMemberTs(doc)]];
}

export function checkWildfireContextCommitted(readFile = readRoot) {
  let outs;
  try { outs = wildfireContextOutputs(readFile); } catch (err) { return String(err.message).split('\n'); }
  const errs = [];
  for (const [f, t] of outs) {
    let have = null;
    try { have = readFile(f); } catch { /* missing */ }
    if (have !== t) errs.push(`CX-W: ${f} differs from what the generator writes (rerun node scripts/pedagogy-scaffold-wording.mjs)`);
  }
  return errs;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const errs = checkCommitted();
    for (const x of errs) console.error(x);
    process.exit(errs.length ? 1 : 0);
  }
  try {
    for (const f of run()) console.log(`wrote ${f}`);
  } catch (err) {
    console.error(`pedagogy-scaffold-wording: ${err.message}`);
    process.exit(1);
  }
}
