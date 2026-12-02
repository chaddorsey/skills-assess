// What the types refuse (checked by `tsc --noEmit`, which includes this file;
// each `@ts-expect-error` fails the type check if the line below it compiles).
// The runtime checks for ratings read as data are asserted alongside.
import { describe, expect, it } from "vitest";
import { ratingProblem, scorerResultProblem, type EvidenceItem, type Rating, type ScorerResult } from "./index";

const common = {
  learner: { id: "learner-1" },
  scope: { kind: "activity", activity: { sim: "wildfire-model", page: "a2p5" } },
  rule: "test-rule",
  ruleSet: { id: "test-rules", version: 1 },
} as const;

describe("ratings: what the types refuse", () => {
  it("a systems-reasoning entry cannot carry a level", () => {
    // @ts-expect-error: systems reasoning has no levels, so no rating of it has state "level".
    const a: Rating = { ...common, framework: "systems-reasoning", indicator: "S2", state: "level", level: "Analyzing", basis: ["i1"] };
    // @ts-expect-error: a no-rating state carries no level either.
    const b: Rating = { ...common, framework: "systems-reasoning", indicator: "S2", state: "not-enough-evidence", level: "Analyzing", basis: [] };
    const ok: Rating = { ...common, framework: "systems-reasoning", indicator: "S2", state: "no-opportunity", basis: [] };
    expect(ratingProblem(a)).toMatch(/has no levels/);
    expect(ratingProblem(b)).toMatch(/carries no level/);
    expect(ratingProblem(ok)).toBeNull();
  });

  it("a level rating cannot have an empty basis", () => {
    // @ts-expect-error: a level rests on at least one item.
    const a: Rating = { ...common, framework: "critical-thinking", indicator: "1.2", state: "level", level: "Analyzing", basis: [] };
    const ok: Rating = { ...common, framework: "critical-thinking", indicator: "1.2", state: "level", level: "Analyzing", basis: ["i1"] };
    expect(ratingProblem(a)).toMatch(/at least one item/);
    expect(ratingProblem(ok)).toBeNull();
  });

  it("a level must be one of its framework's levels, and an indicator one of its framework's", () => {
    // @ts-expect-error: "Mastered" is not a level of the progression.
    const a: Rating = { ...common, framework: "critical-thinking", indicator: "1.2", state: "level", level: "Mastered", basis: ["i1"] };
    // @ts-expect-error: S1 is a systems-reasoning entry, not a critical thinking indicator.
    const b: Rating = { ...common, framework: "critical-thinking", indicator: "S1", state: "no-opportunity", basis: [] };
    expect(ratingProblem(a)).toMatch(/not a level/);
    expect(ratingProblem(b)).toMatch(/no indicator "S1"/);
  });
});

describe("items and scorer results: what the types refuse", () => {
  it("an item rests on at least one sequence number, bears on at least one indicator, and an 'about' statement has no flag", () => {
    const base = {
      id: "i1",
      learner: { id: "learner-1" },
      activity: { sim: "wildfire-model", page: "a2p5" },
      sessionId: "s",
      kind: "E3",
      descriptor: "answered-a-posed-statement",
      assistance: "unaided",
      at: 1,
    } as const;
    // @ts-expect-error: no sequence numbers.
    const a: EvidenceItem = { ...base, seqs: [], bearsOn: [{ framework: "critical-thinking", indicator: "1.3" }] };
    // @ts-expect-error: no indicator.
    const b: EvidenceItem = { ...base, seqs: [4], bearsOn: [] };
    const c: EvidenceItem = {
      ...base,
      seqs: [4],
      bearsOn: [{ framework: "critical-thinking", indicator: "1.3" }],
      // @ts-expect-error: a statement with an "about" label carries no bearsOnClaim.
      claim: { statementId: "ST-F-003", about: "representation", bearsOnClaim: true },
    };
    expect([a, b, c]).toHaveLength(3);
  });

  it("a scorer result needs a justification", () => {
    // @ts-expect-error: the justification is required.
    const r: ScorerResult = { level: "Analyzing" };
    expect(scorerResultProblem("critical-thinking", r)).toMatch(/justification/);
    expect(scorerResultProblem("critical-thinking", { level: "Analyzing", justification: "  " })).toMatch(/justification/);
    expect(scorerResultProblem("critical-thinking", { level: "Analyzing", justification: "Cites two runs." })).toBeNull();
  });
});
