// Plan 029, Part C, unit C-U1 (docs/plans/2026-12-10-029-intro-triads-investigation.md, C3 units table: "pure test: flood
// a1p7, a2p1 -> 1; a2p6, a3p4 -> 2; a4p5 and later -> 3"), and the owner's C-wildfire "one-each" as data on wildfire's
// curriculum; plus the adaptation readers the arc's rows use (C-U3, C-U5).
import { describe, expect, it } from "vitest";
import { floodCurriculum } from "../curricula/geo-flood-678";
import { wildfireCurriculum } from "../curricula/wildfire-830";
import { labFace as labCurriculum } from "../curricula/geo-flood-678/lab";
import { introScopeListOf } from "../curricula/index";
import { ADAPT_UNTIL_MODEL_PAGE, ARC_STAGES_DEFAULT, adaptationsOf, arcStagesOf, effectiveStage, heldStatements, stageOf, unpromptedAdaptations, wroteOn } from "./arc-stages";
import { INTRO_SCOPE_MODEL_PAGES } from "./intro-sequence";
import { LiveRecord, cited } from "../engine/external/flood-situations.testkit";
import { planTestClaim } from "./claims";

describe("plan 029 C-U1: stageOf on the curriculum's page list", () => {
  it("the constants are the owner's C-stages answer: intro on pages 1-2, adapt on 3-4, write from 5", () => {
    expect(INTRO_SCOPE_MODEL_PAGES).toBe(2);
    expect(ADAPT_UNTIL_MODEL_PAGE).toBe(4);
    expect(ARC_STAGES_DEFAULT).toEqual({ introPages: 2, adaptUntilPage: 4 });
  });

  it("flood: a1p7, a2p1 -> 1; a2p6, a3p4 -> 2; a4p5 and later -> 3 (FLOOD_PAGE_ORDER, flood's default boundaries)", () => {
    const order = floodCurriculum.pageOrder!;
    const b = arcStagesOf(floodCurriculum);
    expect(floodCurriculum.arcStages).toBeUndefined();
    expect(order.map((p) => [p, stageOf(order, p, b)])).toEqual([
      ["a1p7", 1],
      ["a2p1", 1],
      ["a2p6", 2],
      ["a3p4", 2],
      ["a4p5", 3],
      ["a5p2", 3],
      ["a5p5", 3],
    ]);
    // A page on no list (the open page's view pages) has no stage.
    expect(stageOf(order, "open:past", b)).toBeNull();
  });

  it("wildfire (the owner's C-wildfire one-each, as data on its curriculum): a2p3 -> 1, a2p4 -> 2, a2p5 -> 3", () => {
    const order = wildfireCurriculum.pageOrder!;
    expect(wildfireCurriculum.arcStages).toEqual({ introPages: 1, adaptUntilPage: 2 });
    expect(order.map((p) => stageOf(order, p, arcStagesOf(wildfireCurriculum)))).toEqual([1, 2, 3]);
  });

  // Plan 029 BR (named edit of this branch's own test; was "... its own pages are not listed: no stage (recorded in
  // 029-C.md)", expecting [null, null]): the owner's C-lab-pages = stage-2 ("both Lab pages are adapt pages, counted by
  // their place"), as data on the Lab face (`arcStages.places`).
  it("the Lab face counts flood's page order (round 3, R2-Q4); its own pages are placed by data: a2p5 and a3p2 -> 2 (the owner's C-lab-pages)", () => {
    const order = introScopeListOf(labCurriculum)!;
    expect(order).toEqual(floodCurriculum.pageOrder);
    expect(order).not.toContain("a2p5");
    expect(order).not.toContain("a3p2");
    expect(["a2p5", "a3p2"].map((p) => stageOf(order, p, arcStagesOf(labCurriculum)))).toEqual([2, 2]);
    // Without the data they have no stage; flood's own pages are unchanged by it.
    expect(["a2p5", "a3p2"].map((p) => stageOf(order, p, ARC_STAGES_DEFAULT))).toEqual([null, null]);
    expect(order.map((p) => stageOf(order, p, arcStagesOf(labCurriculum)))).toEqual(order.map((p) => stageOf(order, p, arcStagesOf(floodCurriculum))));
    // A place naming a page off the list gives no stage.
    expect(stageOf(order, "a2p5", { ...ARC_STAGES_DEFAULT, places: { a2p5: "nowhere" } })).toBeNull();
    // The intro scope still never includes them: the Lab face has no intro rows, and the scope list does not hold them.
    expect(labCurriculum.introTriads).toBeUndefined();
  });

  it("the early trigger moves a stage-2 page to stage 3 after two unprompted adaptations; never a stage-1 page", () => {
    expect(effectiveStage(2, 1)).toBe(2);
    expect(effectiveStage(2, 2)).toBe(3);
    expect(effectiveStage(1, 5)).toBe(1);
    expect(effectiveStage(3, 0)).toBe(3);
    expect(effectiveStage(null, 9)).toBeNull();
  });
});

describe("plan 029 C-U3/C-U5: adaptations, unprompted, held statements", () => {
  it("an adaptation is unprompted unless a point at page:test-this came after its card's posing (or a support stamped it)", () => {
    const r = new LiveRecord("a2p6", "arc");
    cited(r, "ST-F-001", "agree", [1]);
    r.record.append(planTestClaim(r.entries(), { text: "Water goes to the low land by the river.", from: "ST-F-001" })!);
    expect(unpromptedAdaptations(r.entries())).toBe(1);
    // A second statement: answered, then Hazbot points at "Test this", then the student adapts it: prompted.
    cited(r, "ST-F-032", "agree", [1]);
    r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "pointAt", target: { kind: "anchor", id: "page:test-this" } } } as never);
    r.record.append(planTestClaim(r.entries(), { text: "The flood stays after the rain.", from: "ST-F-032" })!);
    expect(adaptationsOf(r.entries()).map((a) => [a.from, a.unprompted])).toEqual([
      ["ST-F-001", true],
      ["ST-F-032", false],
    ]);
    // A later posing of the same statement starts a new window: an adaptation after it, with no point, is unprompted.
    cited(r, "ST-F-009", "disagree", [1]);
    r.record.append(planTestClaim(r.entries(), { text: "It keeps flooding after the rain.", from: "ST-F-009" })!);
    expect(unpromptedAdaptations(r.entries())).toBe(2);
    expect([...heldStatements(r.entries())].sort()).toEqual(["ST-F-001", "ST-F-009", "ST-F-032"]);
    expect(wroteOn(r.entries(), "a2p6")).toBe(true);
    expect(wroteOn(r.entries(), "a3p4")).toBe(false);
  });
});
