// Plan 031, unit Q (Q2(c); docs/completion/031-Q.md): PROPOSED words for the controls a page tour rings that have
// neither a caption row on their page nor approved first-use gloss wording (features/tour-words.ts). Every row here is a
// DRAFT written by the build: it is shown ONLY with drafts=1 (marked "[draft]"), never approved here, and listed for the
// owner in docs/completion/031-Q-rows.json (control, family, page, the proposed text, why no approved text existed).
// Approving one means moving it into that family's wording store (docs/pedagogy/store/authored/) with the owner's
// `approvedBy`, and reading it from there; nothing in the app treats a row here as approved (features/tour-words.ts
// shows a row only when its status is "draft" and drafts=1 is on).
import { WILDFIRE_TOUR_WORD_DRAFTS } from "../curricula/wildfire-830/tour-words-drafts";

export interface TourWordDraft {
  // The simulation's key and the anchor the tour rings.
  readonly sim: string;
  readonly anchor: string;
  // A wording row id (contracts WORDING_ROW_ID_PATTERN), unique here and in no store.
  readonly id: string;
  readonly text: string;
  readonly status: "draft";
  // The page tours that ring it with no other words (for the owner's list).
  readonly pages: readonly string[];
}

// Plan 031, unit R (docs/completion/031-R.md): EMPTY. Its one row, W-Q-E-tour-mountains (Evolution Readiness a4p3,
// `mountains1`, "Click a height to make the mountains taller or shorter."), was approved by the owner in chat on
// 2026-12-15 ("1) approve") and moved, words unchanged, into docs/pedagogy/store/authored/scaffold-wording-evo.json
// `tourWords` (contracts EVO_TOUR_WORDS), read through curricula/evolution-readiness/tour-words.ts. Old value: that one
// row here, status "draft".
// Plan 031, unit S (S4; docs/completion/031-S.md): wildfire's one draft, W-S-W-tour-start (the words of its Start cue),
// kept in curricula/wildfire-830/tour-words-drafts.ts (a feature names no simulation's key). Was: empty.
export const TOUR_WORD_DRAFTS: readonly TourWordDraft[] = [...WILDFIRE_TOUR_WORD_DRAFTS];
