// Plan 020, unit WF5 (docs/completion/020-WF5.md; the review sheet docs/pedagogy/review/wildfire-engine-claim-cards-
// 2026-12-11.md, the recommended package, approved by the owner on 2026-12-11: "Please do, yes."): the `cards=1`
// switch's parsing only. With it the causal engine is given `claimReading: "cards"` (features/engine.ts mountEngine;
// the inspector's policy view reads the same, features/inspector/mount.ts): rows 1, 5 and 7 and the record's notes read
// the claim cards card by card (WE-1, WE-2, WE-3, WE-5, WE-6; engine/state/cards.ts) instead of as one standing claim
// per page. In wildfire's defaults profile (defaults.ts). Without it the engine is exactly as before. No words change.
export const CARDS_PARAM = "cards";
export const cardsOn = (search: string): boolean => new URLSearchParams(search).get(CARDS_PARAM) === "1";

// The engine option the switch gives (engine/index.ts EngineOptions.claimReading), or undefined (the default, "page").
export const claimReadingFor = (search: string): "cards" | undefined => (cardsOn(search) ? "cards" : undefined);
