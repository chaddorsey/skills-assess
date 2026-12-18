// Plan 033, units G2 and G4: which guidance session a page has (guidance/mode.ts).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXPERIMENT_ALLOWANCE_PER_VISIT, PILOT_ALLOWANCE_PER_VISIT, resolveGuidance } from "./mode";

describe("the guidance mode", () => {
  it("absent, empty and off resolve to original, with no guidance module mounted", () => {
    for (const search of ["", "?family=1", "?guidance=off", "?guidance=", "?engine=causal&model=recorded:x"]) {
      const r = resolveGuidance(search);
      expect(r.mounted, search).toBe(false);
      expect(r.problem, search).toBeNull();
      expect(r.session).toEqual({ mode: "original", owner: "native", transport: "none", condition: "native", delivery: false, allowancePerVisit: 0, catalogDigest: "" });
    }
  });

  it("an unknown value mounts nothing, disables delivery and says why", () => {
    for (const v of ["on", "1", "true", "Shadow", "live"]) {
      const r = resolveGuidance(`?guidance=${v}`);
      expect(r.mounted).toBe(false);
      expect(r.session.delivery).toBe(false);
      expect(r.session.mode).toBe("original");
      expect(r.problem).toContain("not a known mode");
    }
  });

  it("the five modes are distinct from transport and condition", () => {
    expect(resolveGuidance("?guidance=shadow").session).toMatchObject({ mode: "shadow", owner: "none", transport: "none", condition: "observe", allowancePerVisit: 0 });
    expect(resolveGuidance("?guidance=shadow&guidance-transport=recorded").session).toMatchObject({ mode: "shadow", transport: "recorded" });
    expect(resolveGuidance("?guidance=local").session).toMatchObject({ mode: "local", owner: "local", transport: "none", condition: "reviewed-experiment", allowancePerVisit: EXPERIMENT_ALLOWANCE_PER_VISIT });
    expect(resolveGuidance("?guidance=partner&guidance-transport=recorded").session).toMatchObject({ mode: "partner", owner: "partner", transport: "recorded" });
    expect(resolveGuidance("?guidance=collaborative&guidance-transport=recorded").session).toMatchObject({ mode: "collaborative", transport: "recorded" });
  });

  it("the partner modes without a transport are unavailable, with the reason; no transport but recorded exists", () => {
    for (const v of ["partner", "collaborative"]) {
      for (const t of ["", "&guidance-transport=live-synthetic", "&guidance-transport=live"]) {
        const r = resolveGuidance(`?guidance=${v}${t}`);
        expect(r.session.transport).toBe("none");
        expect(r.problem).toContain("only guidance-transport=recorded exists");
      }
    }
  });

  it("the pilot is one narrow condition (one glance per visit, here unassigned so it waits), not the machinery's limit", () => {
    const pilot = resolveGuidance("?guidance=pilot");
    expect(pilot.session).toMatchObject({ mode: "local", condition: "g5-wait", allowancePerVisit: PILOT_ALLOWANCE_PER_VISIT });
    expect(PILOT_ALLOWANCE_PER_VISIT).toBe(1);
    expect(EXPERIMENT_ALLOWANCE_PER_VISIT).toBeGreaterThan(PILOT_ALLOWANCE_PER_VISIT);
  });

  it("no URL can turn delivery on", () => {
    for (const v of ["shadow", "local", "pilot", "partner&guidance-transport=recorded", "collaborative&guidance-transport=recorded", "local&delivery=1&guidance-delivery=true"]) {
      expect(resolveGuidance(`?guidance=${v}`).session.delivery, v).toBe(false);
    }
  });

  it("the legacy model switch is not the mode switch: mode.ts never reads it", () => {
    const text = readFileSync(new URL("./mode.ts", import.meta.url), "utf8");
    expect(text).not.toMatch(/["']model["']/);
    expect(resolveGuidance("?model=recorded:x").mounted).toBe(false);
    expect(resolveGuidance("?guidance=local&model=recorded:x").session.mode).toBe("local");
  });
});
