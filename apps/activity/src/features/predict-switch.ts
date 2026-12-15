// Plan 031, unit W4 (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, last section; the owner,
// 2026-12-14, verbatim: "Let's put predictions behind a switch and off by default."): the `predict=1` switch's parsing
// only. The wildfire causal engine's row 1 (engine/policy/causal.ts: the invitation to write a prediction before the
// first run, spoken with WORDS.row1.ask and shown as the engine's card) runs only with this switch. It is in NO defaults
// profile (defaults.ts), so by default the live engine is given `predict: false` and behaves as if row 1 had already
// been spent: no invitation, no engine card, no `support` entry with intent "predict". With `predict=1` in the address
// the engine is exactly as before this unit.
//
// The owner lifted the earlier rule "do not change row 1 without the owner" by this decision (plan 031, unit W).
// Callers that give the engine no `predict` option (every test, the offline replay and its pins) get row 1 as before.
export const PREDICT_PARAM = "predict";
export const predictOn = (search: string): boolean => new URLSearchParams(search).get(PREDICT_PARAM) === "1";
