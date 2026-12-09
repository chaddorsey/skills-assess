// Plan 023, unit EC7 (S9): the ids a sentence starter can name on an Evolution Readiness page. Ids only: the words a
// student reads are the curriculum's (`Curriculum.starters`, written by unit EC8 as draft rows, one per id here).
//  - variables: exactly the setting ids the facts fold reads (./facts/settings.ts ER_SETTING_IDS), each tied to itself
//    as its setting (flood's pattern, sims/flooding-model/adapter.ts);
//  - outcomes: exactly the outcome ids the model's verdicts speak to (./facts/verdicts.ts ER_VERDICT_OUTCOMES) and those
//    a state shows (./facts/state-read.ts ER_STATE_OUTCOMES);
//  - directions: wildfire's (contracts FRAME_DIRECTIONS), as flood's and the Lab's are.
// starter-vocabulary.test.ts holds the lists to the fold's exports.
import { FRAME_DIRECTIONS, type StarterVocabulary } from "@hazbot/contracts";

export const ER_STARTER_VOCABULARY: StarterVocabulary = {
  variables: (["plants", "rabbits", "hawks", "foxes", "removed", "seed-type", "place", "mountain-height", "rain", "dam", "speed", "steering"] as const).map((id) => ({ id, setting: id })),
  outcomes: ["flowers", "plant-health", "plants-survive", "animals-survive", "rabbits-caught", "population", "trait-mix"],
  directions: FRAME_DIRECTIONS,
};
