import { describe, expect, it } from "vitest";
import { aggregate, cell, privacyViolations } from "./aggregate";
import { simulate } from "./simulate";
import type { ReplayRun } from "../facts/replay";

// Invented runs only (no student data): the replay's books and the disclosure rule.
const run = (t: number, zones: [string, string], sparks: [number, number] = [1, 1]): ReplayRun => ({ t, zones, sparks, wind: ["0", "N"] });
const DEFAULTS = (t: number) => run(t, ["Ps1", "Ps1"]);

describe("simulate (invented runs)", () => {
  it("a student who never runs triggers nothing", () => {
    const r = simulate([], "unanswered");
    expect(r.fired).toEqual([]);
    expect(r.interventions).toBe(0);
  });

  it("defaults: row 2 asks once; unanswered it lapses to a free notice; scenario 2 routes the third option to nameGap", () => {
    const runs = [DEFAULTS(10), DEFAULTS(200)];
    const a = simulate(runs, "unanswered");
    expect(a.fired.map((f) => [f.row, f.intent, f.run, f.counted])).toEqual([
      [2, "elicit", 1, true],
      [2, "notice", 1, false],
    ]);
    expect(a.interventions).toBe(1);
    const b = simulate(runs, "third-option");
    expect(b.fired.map((f) => [f.row, f.intent, f.run, f.counted])).toEqual([
      [2, "elicit", 1, true],
      [2, "nameGap", 1, false],
    ]);
  });

  it("an unanswered card blocks later decisions until it lapses; the old question never gets its notice", () => {
    const a = simulate([DEFAULTS(10), DEFAULTS(20), DEFAULTS(30), DEFAULTS(40)], "unanswered");
    // Runs 2-4 all end within 45 s of the card, so row 6 (third identical setup) cannot act until it
    // lapses; it then asks its own question after run 4. Row 2's lapse notice is not given (a newer run exists).
    expect(a.fired.map((f) => [f.row, f.intent, f.run])).toEqual([
      [2, "elicit", 1],
      [6, "elicit", 4],
      [6, "holdBack", 4],
    ]);
  });

  // Changed by plan amendment 53: the `reason` was counted (true) and the pair cost 2.
  it("a fair drought contrast is row-silent; a confounded one draws row 3's two episodes, as ONE intervention", () => {
    expect(simulate([run(10, ["Ps1", "Ps2"])], "unanswered").fired).toEqual([]);
    const c = simulate([run(10, ["Ps1", "Fg2"])], "unanswered");
    expect(c.fired.map((f) => [f.row, f.intent, f.counted])).toEqual([
      [3, "compare", true],
      [3, "reason", false],
    ]);
    expect(c.interventions).toBe(1);
  });

  // Replaced by plan amendment 53. The test here was "never charges beyond six interventions
  // and records the refusal": six confounded runs at two interventions each gave 6 spent,
  // exhausted at run 3, and refusals. Under the amendment row 3 fires twice per page and each
  // pair costs one, so that record spends 2 and nothing is refused.
  it("row 3 fires at most twice per page, one intervention each time; later confounded runs draw nothing", () => {
    // A different confounded setup each time, so the repeat question (row 6) stays out of it.
    const other = ["Fg2", "Pg2", "Pf2", "Ff2", "Mg2", "Mf2"];
    const runs = other.map((z, i) => run(10 + i * 300, ["Ps1", z]));
    const r = simulate(runs, "unanswered");
    expect(r.fired.map((f) => [f.row, f.intent, f.run, f.counted])).toEqual([
      [3, "compare", 1, true],
      [3, "reason", 1, false],
      [3, "compare", 2, true],
      [3, "reason", 2, false],
    ]);
    expect(r.interventions).toBe(2);
    expect(r.exhaustedAtRun).toBeNull();
    expect(r.refusedForBudget).toBe(0);
  });

  it("the rows the replay can evaluate cannot spend more than four of six: row 2 once, row 3 twice, row 6 once", () => {
    const confounded = (t: number) => run(t, ["Ps1", "Fg2"]);
    const runs = [DEFAULTS(10), confounded(400), confounded(800), confounded(1200), confounded(1600), confounded(2000)];
    for (const scenario of ["unanswered", "third-option"] as const) {
      const r = simulate(runs, scenario);
      expect(r.fired.filter((f) => f.counted).map((f) => [f.row, f.intent])).toEqual([
        [2, "elicit"],
        [3, "compare"],
        [3, "compare"],
        [6, "elicit"],
      ]);
      expect(r.interventions).toBe(4);
      expect(r.interventions).toBeLessThanOrEqual(6);
      expect(r.refusedForBudget).toBe(0);
    }
  });
});

describe("disclosure rule", () => {
  it("writes 1 to 4 as \"<5\" and leaves 0 and 5 alone", () => {
    expect([0, 1, 4, 5, 116].map(cell)).toEqual([0, "<5", "<5", 5, 116]);
  });
  it("the self-check catches a key, a long array and a bare small count", () => {
    expect(privacyViolations({ a: "R0001" })).toHaveLength(1);
    expect(privacyViolations({ a: Array.from({ length: 9 }, () => 0) })).toHaveLength(1);
    expect(privacyViolations({ a: 3 })).toHaveLength(1);
    expect(privacyViolations({ a: 0, b: 12, c: "<5" })).toEqual([]);
  });
  it("an aggregate over invented students has no small cell", () => {
    const many = (s: "unanswered" | "third-option") => [
      ...Array.from({ length: 5 }, () => simulate([DEFAULTS(10)], s)),
      ...Array.from({ length: 6 }, () => simulate([], s)),
      simulate([DEFAULTS(10), DEFAULTS(20)], s),
    ];
    const results = { unanswered: many("unanswered"), "third-option": many("third-option") };
    const out = aggregate({ dataFile: "x.json", results, runKeys: "t", runsTotal: 12, studentsWithNoRuns: 6 });
    expect(privacyViolations(out)).toEqual([]);
    expect(out.studentsRead).toBe(12);
  });
});
