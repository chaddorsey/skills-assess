// Plan 020, unit WF7 (docs/completion/020-WF7.md; the review sheet docs/pedagogy/review/wildfire-starter-words-2026-12-11.md,
// D-1..D-8 best guesses, approved by the owner on 2026-12-11: "build it", plan 020's last section): a claim-card version
// made with the sentence starter is read by the engine as a frame (with `claimReading: "cards"` only: engine/state/cards.ts
// for row 5, engine/facts/statements.ts for the wish to test, engine/state/index.ts for the reasoning notes). Pure; reads
// contracts only.
//
// THE VARIABLE MAPPING. The starter's ids are wildfire's starterVocabulary (sims/wildfire-model/starter-vocabulary.ts):
// the thinking frame's ids, less wind direction and intensity (D-3 B). Each is mapped here, explicitly, to the id the
// engine's facts use when they say a run changed a variable (engine/facts/compare.ts `differsBetween`, `zonesDifferOn`;
// engine/facts/thinking.ts `bearingOf`). A starter whose ids are not all in these tables is read as free text.
import type { FrameDirection, FrameOutcome, FrameVariable, ThinkingFrame, ThinkingStarter } from "@hazbot/contracts";

export const STARTER_FRAME: {
  readonly variables: { readonly [starterId: string]: FrameVariable };
  readonly outcomes: { readonly [starterId: string]: FrameOutcome };
  readonly directions: { readonly [starterId: string]: FrameDirection };
} = {
  variables: { drought: "drought", "wind-speed": "wind-speed", terrain: "terrain", vegetation: "vegetation", "spark-position": "spark-position" },
  outcomes: { spread: "spread", "burned-area": "burned-area" },
  directions: { increase: "increase", decrease: "decrease", "stay-the-same": "stay-the-same" },
};

// A card version's starter as the engine's frame, or null (free text, or ids the table above does not map).
export function starterFrame(starter: ThinkingStarter | undefined): ThinkingFrame | null {
  if (starter === undefined) return null;
  const own = (t: { readonly [k: string]: string }, k: string) => (Object.prototype.hasOwnProperty.call(t, k) ? t[k] : undefined);
  const variable = own(STARTER_FRAME.variables, starter.variable) as FrameVariable | undefined;
  const outcome = own(STARTER_FRAME.outcomes, starter.outcome) as FrameOutcome | undefined;
  const direction = own(STARTER_FRAME.directions, starter.direction) as FrameDirection | undefined;
  return variable && outcome && direction ? { variable, outcome, direction } : null;
}

