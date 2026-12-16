// Plan 031, unit S (S4; docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Iteration 8", "Unit
// S"; docs/completion/031-S.md; the owner's list: docs/completion/031-S-rows.json, row W-S-W-tour-start): wildfire's
// PROPOSED first-encounter words, read by features/tour-words-drafts.ts (TOUR_WORD_DRAFTS) and shown only with drafts=1.
// Kept here, not in features/, because a feature names no simulation's key (curricula/no-key-tests.test.ts).
//
// One row: the words of wildfire's Start cue (sims/wildfire-model/scripts.ts `cue-a2p3-start`: after two sparks on a2p3,
// Hazbot rings Start). Wildfire has no approved row for its Start control (no caption row names start-button, no gloss
// of glosses-wildfire.json is on it, wildfire has no tour-only rows), so these words are a draft written by the build,
// NOT approved. The cue's script name stands where a page tour's page would (the owner's list names it).
import type { TourWordDraft } from "../../features/tour-words-drafts";

// Plan 031, unit V (V1; docs/completion/031-V.md): EMPTY. Its one row, W-S-W-tour-start ("Press Start to run the model and
// watch the fire spread."), was approved by the owner in chat on 2026-12-16 ("1) approve") and moved, words unchanged, into
// docs/pedagogy/store/authored/scaffold-wording-wildfire.json `tourWords` (contracts WILDFIRE_TOUR_WORDS), read through
// curricula/wildfire-830/tour-words.ts. Old value: that one row here, status "draft", pages ["cue-a2p3-start"].
export const WILDFIRE_TOUR_WORD_DRAFTS: readonly TourWordDraft[] = [];
