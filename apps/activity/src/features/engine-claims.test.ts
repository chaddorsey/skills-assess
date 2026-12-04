// Plan 012, unit G12: the page switch `claims=1` (off by default) that gives the
// wildfire external its claim table (features/engine.ts), and the page switches
// the page passes so the menu marks a move whose switch is off. The page's
// behaviour with and without it is e2e/claims-demo.spec.ts; the external's,
// engine/external/claims-demo.test.ts.
import { describe, expect, it } from "vitest";
import { claimsOn, knownSwitches } from "./engine";

describe("claims=1", () => {
  it("is on only for the exact value 1", () => {
    expect(claimsOn("")).toBe(false);
    expect(claimsOn("?engine=causal&model=recorded:claims-demo")).toBe(false);
    expect(claimsOn("?engine=causal&claims=1")).toBe(true);
    for (const v of ["0", "true", "yes", ""]) expect(claimsOn(`?claims=${v}`), v).toBe(false);
  });

  it("passes the switches the page knows: the engine, the family, recorded proposals", () => {
    expect(knownSwitches("?engine=causal&claims=1")).toEqual({ "engine=causal": true, family: false, "model=recorded": false });
    expect(knownSwitches("?engine=causal&claims=1&model=recorded:claims-demo&family=1")).toEqual({ "engine=causal": true, family: true, "model=recorded": true });
  });
});
