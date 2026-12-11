// Plan 029, Part C, unit C-U2 (docs/plans/2026-12-10-029-intro-triads-investigation.md C3 units table: "evo
// `planTestClaim` accepts an ST-E id; flood tests unedited"): "Test this" reads the curriculum's own statements.
import { describe, expect, it } from "vitest";
import { EVO_PROPOSED_STATEMENTS, FLOOD_TRIAD_STATEMENTS, WILDFIRE_STATEMENTS, type ThinkingEntry } from "@hazbot/contracts";
import { SIMS } from "../sims/index";
import { erCurriculum } from "../curricula/evolution-readiness";
import { floodCurriculum } from "../curricula/geo-flood-678";
import { wildfireCurriculum } from "../curricula/wildfire-830";
import { LiveRecord, stance } from "../engine/external/flood-situations.testkit";
import { STATEMENT_FROM_IDS, TEST_FROM_IDS, planTestClaim, testFromIdsOf, thinkingClaimProblem } from "./claims";

describe("plan 029 C-U2: Test this reads the curriculum's statements", () => {
  it("evo planTestClaim accepts an ST-E id (with evo's own statements), and the record takes the adaptation", () => {
    const ids = testFromIdsOf(erCurriculum.statements);
    expect(ids.has("ST-E-001")).toBe(true);
    // Before C-U2 (the default, TEST_FROM_IDS: flood and wildfire only) it was refused; it still is without the curriculum.
    expect(planTestClaim([], { text: "x", from: "ST-E-001" })).toBeNull();
    const r = new LiveRecord("a1p1", "evo");
    // "Test this" is offered on an answered card only, and the record checks that the statement was answered.
    stance(r, "ST-E-001", "agree");
    const d = planTestClaim(r.entries(), { text: "Plants need the right light to flower.", from: "ST-E-001" }, ids)!;
    expect(d).toMatchObject({ kind: "thinking", version: 1, form: "think", from: "ST-E-001", evidence: [] });
    const e = r.record.append(d) as ThinkingEntry;
    expect(e.from).toBe("ST-E-001");
  });

  it("flood and wildfire: the curriculum's set IS TEST_FROM_IDS (byte-identical behaviour), and TEST_FROM_IDS is unchanged", () => {
    expect(testFromIdsOf(floodCurriculum.statements)).toBe(TEST_FROM_IDS);
    expect(testFromIdsOf(wildfireCurriculum.statements)).toBe(TEST_FROM_IDS);
    expect(testFromIdsOf(undefined)).toBe(TEST_FROM_IDS);
    expect([...TEST_FROM_IDS].sort()).toEqual([...new Set([...FLOOD_TRIAD_STATEMENTS, ...WILDFIRE_STATEMENTS].map((s) => s.id))].sort());
    expect(planTestClaim([], { text: "x", from: "ST-F-999" }, testFromIdsOf(floodCurriculum.statements))).toBeNull();
    // The record's check: every flood and wildfire id as before; an evo id now too; anything else still refused.
    const base = { kind: "thinking", box: "think", version: 1, previousSeq: null, text: "t", because: "", frame: null, evidence: [], ideaSource: "student", kept: false, claim: "claim-1", form: "think" };
    for (const id of ["ST-F-026", "ST-W-011", "ST-E-001"]) expect(thinkingClaimProblem({ ...base, from: id })).toBeNull();
    expect(thinkingClaimProblem({ ...base, from: "ST-F-999" })).toBe("from is not claim-<n>");
  });

  it("every registered curriculum's statements are takeable by the record (STATEMENT_FROM_IDS)", () => {
    for (const key of Object.keys(SIMS)) {
      const c = SIMS[key]!.curriculum;
      for (const id of c?.statements?.ids ?? []) expect(STATEMENT_FROM_IDS.has(id), `${c!.id} ${id}`).toBe(true);
    }
    expect(EVO_PROPOSED_STATEMENTS.every((s) => STATEMENT_FROM_IDS.has(s.id))).toBe(true);
  });
});
