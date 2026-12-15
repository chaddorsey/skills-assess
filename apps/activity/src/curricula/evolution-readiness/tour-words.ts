// Plan 031, unit R (docs/completion/031-R.md; plan docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md,
// "Iteration 7", "Unit R"): Evolution Readiness's words at a control's FIRST tour encounter for the controls a page tour
// rings that have neither a caption row on their page nor approved first-use gloss wording (features/tour-words.ts,
// step 3 of "Which first-use gloss"; flood's are curricula/geo-flood-678/glosses.ts FLOOD_TOUR_ONLY_WORDS). Each row is
// a row of contracts EVO_TOUR_WORDS (docs/pedagogy/store/authored/scaffold-wording-evo.json `tourWords`), approved with
// the owner's mark; a row that is not approved is not shown (features/tour-words.ts reads approved rows only).
//
// mountains1: the lowest of the five mountain-height buttons, rung first by the a4p3 tour. W-Q-E-tour-mountains was unit
// Q's draft (features/tour-words-drafts.ts), approved by the owner in chat on 2026-12-15 ("1) approve"), words unchanged.
export const ER_TOUR_ONLY_WORDS: readonly { readonly anchor: string; readonly row: string }[] = [
  { anchor: "mountains1", row: "W-Q-E-tour-mountains" },
];
