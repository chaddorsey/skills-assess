// @vitest-environment jsdom
// Plan 029 BR2 (docs/completion/029-BR2.md; the owner on the first browser run, BR-evo-test-this: "behind the switch for
// now"): evo's "Test this" saves the student's own version of an evo statement only with intro=1. With intro off the page
// passes TEST_FROM_IDS itself, as main does, so planTestClaim refuses an ST-E id there. Flood and wildfire are the same
// set either way.
import { describe, expect, it } from "vitest";
import { erCurriculum } from "../curricula/evolution-readiness";
import { floodCurriculum } from "../curricula/geo-flood-678";
import { wildfireCurriculum } from "../curricula/wildfire-830";
import { TEST_FROM_IDS, planTestClaim } from "../evidence/claims";
import { LiveRecord, stance } from "../engine/external/flood-situations.testkit";
import { testFromIdsFor } from "./flood-words";

describe("plan 029 BR2: evo's Test this only with intro=1", () => {
  it("intro off: TEST_FROM_IDS itself on evo, flood and wildfire; an ST-E answer cannot be taken up (as on main)", () => {
    for (const c of [erCurriculum, floodCurriculum, wildfireCurriculum]) expect(testFromIdsFor("?defaults=on", c.statements)).toBe(TEST_FROM_IDS);
    const r = new LiveRecord("a1p1", "evo-off");
    stance(r, "ST-E-001", "agree");
    expect(planTestClaim(r.entries(), { text: "My own words.", from: "ST-E-001" }, testFromIdsFor("?notebook=1", erCurriculum.statements))).toBeNull();
  });

  it("intro=1: evo's own statements too, and the adaptation is planned", () => {
    const ids = testFromIdsFor("?notebook=1&intro=1", erCurriculum.statements);
    expect(ids.has("ST-E-001")).toBe(true);
    const r = new LiveRecord("a1p1", "evo-on");
    stance(r, "ST-E-001", "agree");
    expect(planTestClaim(r.entries(), { text: "My own words.", from: "ST-E-001" }, ids)).toMatchObject({ kind: "thinking", from: "ST-E-001" });
    // Flood and wildfire: unchanged by the switch.
    expect(testFromIdsFor("?intro=1", floodCurriculum.statements)).toBe(TEST_FROM_IDS);
    expect(testFromIdsFor("?intro=1", wildfireCurriculum.statements)).toBe(TEST_FROM_IDS);
  });
});
