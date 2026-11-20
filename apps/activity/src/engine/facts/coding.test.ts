import type { RunSetupFacts } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { codeRuns, ecGroupOf, letterOf, markerOf, runCodes, simGroupOf, streaksOf, symbolOf } from "./coding";
import { zoneLabels } from "./replay";
import { readSetup } from "./setup";

// The examples of rules.py's own tests (ISLAND-intro-analysis/tests/test_rules.py)
// and of the researchers' analysis doc (2-island-derivations.md §3 D2.2–D2.3).

const GOOD = [1, 1];
const BAD = [1, 0];
function setup(codes: readonly string[], sparks: readonly number[] = GOOD, wind = { speed: 0, direction: 0 }): RunSetupFacts {
  return readSetup({
    zones: codes.map(zoneLabels),
    sparks: sparks.flatMap((n, zoneIdx) => Array.from({ length: n }, (_, k) => ({ x: (zoneIdx + 0.3 + 0.1 * k) / codes.length, y: 0.5, zoneIdx }))),
    wind: { ...wind, scaleFactor: 0.2 },
  });
}
const level2 = (setups: RunSetupFacts[], target: "drought" | "spark-position" = "drought") => runCodes(setups, target).level2;

describe("level 2, as rules.py", () => {
  it("doc example nO+: default with a bad spark, then two drought contrasts", () => {
    const rs = [setup(["Ps1", "Ps1"], BAD), setup(["Ps1", "Ps0"]), setup(["Ps2", "Ps0"])];
    expect(level2(rs)).toBe("nO+");
    expect(runCodes(rs, "drought").level3).toBe("EC");
  });

  it("doc example O===+: one contrast repeated, then a new drought contrast", () => {
    const rs = [...Array(4)].map(() => setup(["Ps0", "Ps1"])).concat([setup(["Ps1", "Ps2"])]);
    expect(level2(rs)).toBe("O===+");
    expect(runCodes(rs, "drought").level3).toBe("C");
  });

  it("doc example MN", () => {
    expect(level2([setup(["Ff2", "Pg2"]), setup(["Ms2", "Ms2"])])).toBe("MN");
  });

  it("letters: N, O, I, M and lower case when sparks are not one per zone", () => {
    expect(letterOf(setup(["Ps1", "Ps1"]), "drought")).toBe("N");
    expect(letterOf(setup(["Ps1", "Ps2"]), "drought")).toBe("O");
    expect(letterOf(setup(["Ps1", "Pg1"]), "drought")).toBe("I");
    expect(letterOf(setup(["Ps1", "Fg2"]), "drought")).toBe("M");
    expect(letterOf(setup(["Ps1", "Ps2"], [2, 0]), "drought")).toBe("o");
    expect(letterOf(setup(["Ps1", "Ps2"], [0, 0]), "drought")).toBe("o");
  });

  it("O is relative to the page's target: on the terrain page a drought-only run is I", () => {
    expect(letterOf(setup(["Ms1", "Ms2"]), "spark-position")).toBe("I");
    expect(letterOf(setup(["Ms1", "Ms1"]), "spark-position")).toBe("N");
  });

  it("markers: = exact repeat; * same zones, wind or sparks changed; + same differing variables", () => {
    const a = setup(["Ps1", "Ps2"]);
    expect(markerOf(a, setup(["Ps1", "Ps2"]))).toBe("=");
    expect(markerOf(a, setup(["Ps1", "Ps2"], GOOD, { speed: 2, direction: 90 }))).toBe("*");
    expect(markerOf(a, setup(["Ps1", "Ps2"], [1, 2]))).toBe("*");
    expect(markerOf(a, setup(["Ps0", "Ps2"]))).toBe("+");
    // A control variable changing with the target still counts (rules.py calibration).
    expect(markerOf(a, setup(["Pg0", "Pg2"]))).toBe("+");
    // A change of spark state starts a new letter.
    expect(markerOf(a, setup(["Ps0", "Ps2"], BAD))).toBeNull();
    // A different set of differing variables starts a new letter.
    expect(markerOf(a, setup(["Ps1", "Pg2"]))).toBeNull();
  });

  it("calm wind: a direction turned with no wind is not a change", () => {
    expect(markerOf(setup(["Ps1", "Ps1"]), setup(["Ps1", "Ps1"], GOOD, { speed: 0, direction: 180 }))).toBe("=");
  });

  it("symbol is the marker when there is one, else the letter", () => {
    const coded = codeRuns([setup(["Ps1", "Ps1"]), setup(["Ps1", "Ps1"])], "drought");
    expect(coded.map(symbolOf)).toEqual(["N", "="]);
  });
});

describe("level 3 streaks, as rules.py", () => {
  // The doc's level-2 strings, decoded back to runs is not needed: streaksOf
  // reads only symbols, so feed it symbols.
  const fromSymbols = (s: string) =>
    [...s].map((ch) => ("=*+".includes(ch) ? { letter: "N" as const, marker: ch as "=" | "*" | "+" } : { letter: ch as "N", marker: null }));
  const level3 = (s: string) => streaksOf(fromSymbols(s)).map((x) => x.kind).join("");

  it("the doc's examples", () => {
    expect(level3("N=O++*=+")).toBe("EC");
    expect(level3("OI+O==*")).toBe("EcE");
    expect(level3("m+iNO++IN")).toBe("ECE");
    expect(level3("M+O=")).toBe("E");
    expect(level3("nm=*==")).toBe("E");
    expect(level3("nO")).toBe("E");
    expect(level3("")).toBe("");
  });

  it("streaks carry the run numbers they span", () => {
    expect(streaksOf(fromSymbols("N=O++*=+"))).toEqual([
      { kind: "E", runs: [1, 2] },
      { kind: "C", runs: [3, 4, 5, 6, 7, 8] },
    ]);
  });
});

describe("groups, as rules.py", () => {
  it("sim group and EC group", () => {
    expect([simGroupOf(""), simGroupOf("nO"), simGroupOf("no"), simGroupOf("MI"), simGroupOf("mM")]).toEqual([0, 4, 1, 3, 2]);
    expect([ecGroupOf("", false), ecGroupOf("E", true), ecGroupOf("C", true), ecGroupOf("CE", true), ecGroupOf("EC", true)]).toEqual([0, 1, 2, 3, 4]);
  });
});

describe("three zones (where the researchers' two-zone scheme is generalised)", () => {
  it("a variable differs when the zones are not all equal on it; an identical pair is a replicate", () => {
    expect(letterOf(setup(["Ps1", "Ps1", "Ps2"], [1, 1, 1]), "drought")).toBe("O");
    expect(letterOf(setup(["Ps0", "Ps1", "Ps2"], [1, 1, 1]), "drought")).toBe("O");
    expect(letterOf(setup(["Pg1", "Ps1", "Pf2"], [1, 1, 1]), "drought")).toBe("M");
    // Two sparks on three zones is not one per zone.
    expect(letterOf(setup(["Ps0", "Ps1", "Ps2"], [1, 1, 0]), "drought")).toBe("o");
  });
});
