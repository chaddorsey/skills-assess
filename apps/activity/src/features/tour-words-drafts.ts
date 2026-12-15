// Plan 031, unit Q (Q2(c); docs/completion/031-Q.md): PROPOSED words for the controls a page tour rings that have
// neither a caption row on their page nor approved first-use gloss wording (features/tour-words.ts). Every row here is a
// DRAFT written by the build: it is shown ONLY with drafts=1 (marked "[draft]"), never approved here, and listed for the
// owner in docs/completion/031-Q-rows.json (control, family, page, the proposed text, why no approved text existed).
// Approving one means moving it into that family's wording store (docs/pedagogy/store/authored/) with the owner's
// `approvedBy`, and reading it from there; nothing in the app treats a row here as approved (features/tour-words.ts
// shows a row only when its status is "draft" and drafts=1 is on).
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

export const TOUR_WORD_DRAFTS: readonly TourWordDraft[] = [
  // Evolution Readiness a4p3 (incarnation mountain-sunlight-variation): the first of the five mountain-height radios
  // (`mountains1`, its lowest), rung first by the page tour. No caption row on a4p3 names it and no round-12 gloss was
  // written for it (the sixteen W4-E-tour-* rows cover other controls).
  { sim: "evolution-readiness", anchor: "mountains1", id: "W-Q-E-tour-mountains", text: "Click a height to make the mountains taller or shorter.", status: "draft", pages: ["a4p3"] },
];
