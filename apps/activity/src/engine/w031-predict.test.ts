// Plan 031, unit W4 (docs/completion/031-W.md; the owner, 2026-12-14: "Let's put predictions behind a switch and off by
// default."): the causal policy's row 1 (the prediction invitation) runs only when the engine is given predict !== false;
// the live page gives predictOn(search), and `predict=1` is in no defaults profile.
import { describe, expect, it } from "vitest";
import { RUNG_1, Session, SPARK_A } from "../../../../fixtures/wildfire-model/engine/generate";
import { DEFAULTS_PROFILE, mergeDefaults } from "../defaults";
import { predictOn, PREDICT_PARAM } from "../features/predict-switch";
import { deriveFacts } from "./facts/index";
import { candidates, policySignals, whyNot } from "./policy/causal";
import { deriveState } from "./state/index";

const atSpark = () => {
  const s = new Session("w4", RUNG_1);
  s.sparks([SPARK_A]);
  const entries = s.entries();
  const facts = deriveFacts(entries, RUNG_1);
  const state = deriveState(entries, facts, RUNG_1);
  const ctx = { now: entries.at(-1)!.at, signals: policySignals(entries, RUNG_1) };
  return { facts, state, ctx };
};

describe("plan 031 W4: row 1 behind predict", () => {
  it("absent (every caller before W4: tests, the offline replay) or true: row 1 as before", () => {
    const { facts, state, ctx } = atSpark();
    expect(candidates(facts, state, ctx).map((d) => [d.row, d.intent])).toEqual([[1, "predict"]]);
    expect(candidates(facts, state, { ...ctx, predict: true }).map((d) => [d.row, d.intent])).toEqual([[1, "predict"]]);
    expect(whyNot(1, facts, state, ctx)).toBeNull();
  });
  it("false: no row 1 decision (no invitation, no card), and the reason says why", () => {
    const { facts, state, ctx } = atSpark();
    expect(candidates(facts, state, { ...ctx, predict: false })).toEqual([]);
    expect(whyNot(1, facts, state, { ...ctx, predict: false })).toBe("predictions are off: row 1 runs only with predict=1 (plan 031 W4)");
  });
  it("the switch: predict=1 only; in no defaults profile, so the merged page search has it off", () => {
    expect(PREDICT_PARAM).toBe("predict");
    expect(predictOn("?predict=1")).toBe(true);
    for (const s of ["", "?predict=0", "?predict=", "?predict=yes"]) expect(predictOn(s)).toBe(false);
    for (const [sim, rows] of Object.entries(DEFAULTS_PROFILE)) expect([sim, rows.some(([k]) => k === PREDICT_PARAM)]).toEqual([sim, false]);
    const merged = mergeDefaults("?sim=wildfire-model&page=a2p3", "wildfire-model", { on: true, source: "url" }).search;
    expect(predictOn(merged)).toBe(false);
    expect(predictOn(mergeDefaults("?sim=wildfire-model&page=a2p3&predict=1", "wildfire-model", { on: true, source: "url" }).search)).toBe(true);
  });
});
