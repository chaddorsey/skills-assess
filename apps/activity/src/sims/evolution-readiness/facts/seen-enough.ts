// Plan 023, unit EC7 (decision D6): the "seen enough" moments of an Evolution Readiness run, each the first point in
// the record at which a run has shown what its page is about. Pure: no page global, no clock.
//
// Two layers (D6):
//  - events (layer 1, buildable now): `model-ended`, a run the model itself completed (`ModelStopped {by: "model"}`;
//    every model that ends itself shows its verdict then: plan 022 appendix A, "End conditions"); `snow-gone`, the
//    hawk-rabbit-evolution model's own message that all the snow is gone (verdicts.ts `snow-gone`; the model's line
//    127);
//  - state (layer 2, live once plan 022 ER3 records state; state-read.ts): `season-passed`, two states of one run whose
//    seasons differ; `dam-year-10`, a state of a dam model at or past its year 10.
//
// The dam's year, from its source (interactives/models/dam-plants-rabbits.coffee lines 213-215, and
// dam-plants-rabbits-reverse.coffee lines 230-232): `t = Math.floor(@env.date * Environment.DEFAULT_RUN_LOOP_DELAY /
// 1000)`, `year = t/changeInterval`, with `changeInterval = 10` (line 204; reverse line 221) and
// `Environment.DEFAULT_RUN_LOOP_DELAY = 54.5` (the pinned library, js/vendor.js line 36078). Year 10 is t >= 100.
import type { ErIncarnationId } from "@hazbot/contracts";
import type { ErStateRead } from "./state-read";

export const ER_RUN_LOOP_DELAY_MS = 54.5;
export const ER_DAM_CHANGE_INTERVAL = 10;
export const erDamYear = (date: number): number => Math.floor((date * ER_RUN_LOOP_DELAY_MS) / 1000) / ER_DAM_CHANGE_INTERVAL;

export type ErSeenEnoughId = "model-ended" | "snow-gone" | "season-passed" | "dam-year-10";

export interface ErSeenEnoughRule {
  readonly id: ErSeenEnoughId;
  readonly layer: "events" | "state";
  // The incarnations it applies to; null: every one.
  readonly models: readonly ErIncarnationId[] | null;
}

export const ER_SEEN_ENOUGH_RULES: readonly ErSeenEnoughRule[] = [
  { id: "model-ended", layer: "events", models: null },
  { id: "snow-gone", layer: "events", models: ["hawk-rabbit-evolution"] },
  { id: "season-passed", layer: "state", models: null },
  { id: "dam-year-10", layer: "state", models: ["dam-plants-rabbits", "dam-plants-rabbits-reverse"] },
];

export const ruleApplies = (rule: ErSeenEnoughRule, model: ErIncarnationId | null): boolean => rule.models === null || (model !== null && rule.models.includes(model));

// Whether a state rule holds at a state, given the states of the same run before it.
export function stateRuleHolds(id: ErSeenEnoughId, state: ErStateRead, before: readonly ErStateRead[]): boolean {
  switch (id) {
    case "season-passed":
      return state.season !== null && before.some((b) => b.season !== null && b.season !== state.season);
    case "dam-year-10":
      return erDamYear(state.date) >= 10;
    default:
      return false;
  }
}
