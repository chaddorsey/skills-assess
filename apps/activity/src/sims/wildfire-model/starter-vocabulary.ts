// Plan 020, unit WF7 (docs/completion/020-WF7.md): the ids wildfire's sentence starter offers, in the thinking frame's
// order (contracts FRAME_VARIABLES, FRAME_OUTCOMES, FRAME_DIRECTIONS), less the two the starter words sheet's D-3 B
// leaves out (docs/pedagogy/review/wildfire-starter-words-2026-12-11.md; approved by the owner's "build it", plan 020's
// section "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)"):
//  - `wind-direction`: direction has no order, so "If I increase wind direction" has no meaning;
//  - `intensity`: the model does not report it, so no run can show it.
// Each variable's setting is its own id: the frame's variable ids are the settings the engine's facts read
// (engine/facts), and the engine reads a starter-made card's ids as its frame (engine/state/cards.ts STARTER_FRAME).
// Data only.
import { FRAME_DIRECTIONS, FRAME_OUTCOMES, FRAME_VARIABLES, type StarterVocabulary } from "@hazbot/contracts";

export const WILDFIRE_STARTER_LEFT_OUT = { variables: ["wind-direction"], outcomes: ["intensity"] } as const;

export const WILDFIRE_STARTER_VOCABULARY: StarterVocabulary = {
  variables: FRAME_VARIABLES.filter((id) => !(WILDFIRE_STARTER_LEFT_OUT.variables as readonly string[]).includes(id)).map((id) => ({ id, setting: id })),
  outcomes: FRAME_OUTCOMES.filter((id) => !(WILDFIRE_STARTER_LEFT_OUT.outcomes as readonly string[]).includes(id)),
  directions: FRAME_DIRECTIONS,
};
