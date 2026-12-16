// Plan 031, unit V (V1, V4; docs/completion/031-V.md; plan docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md,
// "Iteration 9", "Unit V"): wildfire's words at a control's FIRST tour encounter for the controls its tours ring that have
// neither a caption row on their page nor approved first-use gloss wording (features/tour-words.ts, step 3 of "Which
// first-use gloss"; flood's are curricula/geo-flood-678/glosses.ts FLOOD_TOUR_ONLY_WORDS, Evolution Readiness's
// curricula/evolution-readiness/tour-words.ts ER_TOUR_ONLY_WORDS). Each row is a row of contracts WILDFIRE_TOUR_WORDS
// (docs/pedagogy/store/authored/scaffold-wording-wildfire.json `tourWords`), approved with the owner's mark; a row that is
// not approved is not shown (features/tour-words.ts reads approved rows only).
//
// start-button: the Start cue's words (sims/wildfire-model/scripts.ts cue-a2p3-start). W-S-W-tour-start was unit S's draft
//   (curricula/wildfire-830/tour-words-drafts.ts), approved by the owner in chat on 2026-12-16 ("1) approve"), words unchanged.
// terrain-button: the Setup cue's words (cue-a2p3-setup, at the end of the student's first run on a2p3). W-V-W-tour-setup is
//   the owner's own sentence (chat, 2026-12-16), verbatim. Plan 031, unit W (W2): played at the first Restart or Clear All
//   after the first run, no longer at its end.
// restart-button: the Restart cue's words (cue-a2p3-restart, when the student's first a2p3 run ends by itself; plan 031
//   unit W, W1, docs/completion/031-W.md). W-W-W-tour-restart is the owner's own sentence (chat, 2026-12-16), verbatim.
export const WILDFIRE_TOUR_ONLY_WORDS: readonly { readonly anchor: string; readonly row: string }[] = [
  { anchor: "start-button", row: "W-S-W-tour-start" },
  { anchor: "terrain-button", row: "W-V-W-tour-setup" },
  { anchor: "restart-button", row: "W-W-W-tour-restart" },
];
