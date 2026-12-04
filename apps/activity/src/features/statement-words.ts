// Plan 007, unit T3 (amendment 16): every student-facing string the statement
// card needs, other than the statement's own words, in one place. The
// statement's words come ONLY from the generated table
// (packages/contracts/src/statements/wildfire.ts); nothing here is statement
// wording.
//
// Where the plan gives the words they are used as given: the three buttons
// ("Agree", "Disagree", "Wonder") and the prediction frame ("If I ____, then
// ____ will ____ because ____", whose four pieces label the four blanks). The
// rest the plan does not word. They were not part of the owner's first wording
// review (E1); the owner reviewed all of them on 2026-12-01 (plan 007 amendment
// 20): every string approved as written except `cardLabel`, which was edited.
//
// No string here says whether an answer is right or wrong.
export const STATEMENT_CARD_WORDS = {
  // The card as a group, for assistive technology.
  cardLabel: "To think about",
  // The three responses (the plan's words).
  agree: "Agree",
  disagree: "Disagree",
  wonder: "Wonder",
  responsesLabel: "Agree, disagree or wonder",
  // With no completed run there is nothing to cite.
  noRunYet: "No run has finished yet, so there is no run to point to. You can wonder instead.",
  // The evidence picker, after Agree or Disagree.
  pickRun: "Which run is your evidence?",
  pickRunNone: "Choose a run",
  useRun: "Use this run",
  chooseRunFirst: "Choose a run first.",
  // The prediction frame, after Wonder (the plan's words).
  frame: "If I ____, then ____ will ____ because ____",
  frameIf: "If I",
  frameThen: "then",
  frameWill: "will",
  frameBecause: "because",
  savePrediction: "Save my prediction",
  fillBlanksFirst: "Fill in each blank first.",
  // A run started while a prediction was being written (amendment 16).
  predictionBeforeRun: "A prediction has to come before a run. That one was not saved.",
  // Leaving the picker or the frame without answering.
  back: "Back",
  // After an answer: the card stays, quietly, for another answer.
  saved: "Saved. You can answer again.",
  close: "Close",
} as const;

// Plan 010, unit C10: the card's new strings. APPROVED BY THE OWNER on
// 2026-12-02 as drafted (plan 010, "Approval and rulings"); the table's name
// is kept from before that review. They
// are kept apart from the reviewed table above so that table stays exactly as
// the owner approved it (plan 007 amendment 20), and they are listed for review
// in docs/completion/C10.md.
//  - The second run in the picker (citing two runs in one answer; the owner:
//    "a must"). Shown always when two or more runs have completed; the reviewed
//    strings above (`pickRun`, `pickRunNone`, `useRun`, `chooseRunFirst`) are
//    reused for the first run.
//  - The certainty question (an orchestrator's draft: wording, scale and
//    placement), shown ONLY with the page switch `certainty=1`. One question,
//    a line saying it may be skipped, and four options, least sure first, in
//    the order of CERTAINTIES (packages/contracts/src/engine.ts).
// No string here says whether an answer is right or wrong, and none of the
// forbidden words (plan 010 design rule 4) is used.
export const STATEMENT_CARD_WORDS_UNREVIEWED = {
  // The picker's optional second run, after Agree or Disagree.
  pickSecondRun: "A second run, if you want to use two",
  pickSecondRunNone: "No second run",
  // The confirm button's label while a second run is chosen.
  useRuns: "Use these runs",
  // The certainty question (switch `certainty=1` only).
  certaintyQuestion: "How sure are you?",
  certaintySkip: "You can skip this.",
  certainty: {
    "not-sure": "Not sure",
    "a-little-sure": "A little sure",
    "fairly-sure": "Fairly sure",
    "very-sure": "Very sure",
  },
} as const;

// Plan 012, unit G15: the fourth answer's button, in the owner's wording
// exactly as plan 012 gives it and as the owner confirmed it on 2026-12-04
// (docs/completion/OWNER-RULINGS-2026-12-04.md, row 4: "3 and 4 are fine.").
// Two hyphens, as written; not restyled. Shown only for a statement whose
// `responses` list `opinion`. It says nothing about whether choosing it is right.
export const STATEMENT_CARD_WORDS_G15 = {
  opinion: "Can't test -- this statement is an opinion.",
} as const;
