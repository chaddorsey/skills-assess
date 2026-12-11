// Plan 023, unit EC2 ("Done when", section 8): the Evolution Readiness curriculum's shape. The page table has the 21
// pages of plan section 2.1, each provisional, each in an investigation or open; the curriculum's page order is the
// paper's 19; every content member it has is in `drafts`; `curriculumParts` accepts it; the registry holds five
// curricula; and the simulation names it since EC9 (D14; before EC9 `curriculumOf("evolution-readiness")` was null).
import { CURRICULUM_MEMBERS, ER_CURRICULUM_PAGE_IDS, ER_INCARNATION_IDS, ER_OPEN_PAGE_IDS, ER_PAGE_ORDER, ER_PAGE_TABLE, type CurriculumMember } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { erAdapter } from "../../sims/evolution-readiness/adapter";
import { curriculumOf, reaches } from "../index";
import { curriculumParts } from "../parts";
import { CURRICULA, curriculumOfClaimsSim } from "../registry";
import { ER_CURRICULUM_PAGES, erAttachedAdapter } from "./attached";
import { ER_CURRICULUM_ID, ER_DRAFT_MEMBERS, erCurriculum } from "./index";

// Plan 023 section 2.1: page id -> [incarnation, open?]. Plan 028, unit SQ (docs/completion/028-SQ.md; was
// [incarnation, investigation], i1 … i4 or "open"): the investigations are withdrawn; a page is open (the student writes
// or chooses the question) or carries its real activity's question. a10p5 is no longer open (activity 10's question).
const SECTION_2_1: Readonly<Record<string, readonly [string, boolean]>> = {
  a1p3: ["five-sunlight-one-plant", false],
  a1p4: ["five-sunlight-three-plants-graph", false],
  a5p2: ["five-water-three-plants", false],
  a2p2: ["field-three-plants-breed-true", false],
  a2p7: ["three-sunlight", false],
  a3p2: ["three-sunlight", false],
  a4p2: ["field-one-plant-one-sunlight", false],
  a3p5: ["field-one-plant-variation", false],
  a5p4: ["field-water-one-plant-variation", false],
  a6p2: ["rabbit-controllable", false],
  a6p4: ["rabbit-controllable-multi", false],
  a7p3: ["grass-variation", false],
  a7p5: ["grass-rabbits-variation", false],
  a9p4: ["hawk-controllable", false],
  a4p3: ["mountain-sunlight-variation", false],
  a8p4: ["dam-plants-rabbits", false],
  a8p6: ["dam-plants-rabbits-reverse", false],
  a9p5: ["hawk-rabbit-evolution", false],
  a10p5: ["super-model-no-foxes", false],
  a10p8: ["super-model-foxes-open", false], // plan 028 AP (was true): ordered, carries CQ-E-a10 (the real page's fixed challenge)
  a10p9: ["super-model-foxes-open", true],
};
// Plan 028, unit SQ (was 18, ending at a9p5): a10p5 is in the order.
// Plan 028, unit AP (named edit; was ending "a10p5", 19 pages): a10p8 is ordered, after a10p5 (20 pages).
const PAGE_ORDER = ["a1p3", "a1p4", "a2p2", "a2p7", "a3p2", "a3p5", "a4p2", "a4p3", "a5p2", "a5p4", "a6p2", "a6p4", "a7p3", "a7p5", "a8p4", "a8p6", "a9p4", "a9p5", "a10p5", "a10p8"];
// Plan 023 D3: the content members, every one PROPOSED.
// Plan 028, unit RC (named edit; was the list ending at "context"): and "resources", the PROPOSED resource cards.
const D3_CONTENT: readonly CurriculumMember[] = ["statements", "triads", "claims", "wording", "starters", "glosses", "situations", "questions", "context", "resources"];
// Plan 028, unit AP (the owner's sign-off of 2026-12-10, docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md): the content
// members the owner approved whole, now out of `drafts`.
// Plan 028, unit AP2 (named edit; was ["statements", "triads", "starters", "questions"]): round 2 approved the rest, so
// every D3 member is out of `drafts` (docs/completion/028-AP2.md).
const APPROVED_MEMBERS: readonly CurriculumMember[] = D3_CONTENT;

describe("the page table (contracts ER_PAGE_TABLE): section 2.1's 21 pages, PROVISIONAL", () => {
  it("has 21 rows with section 2.1's ids, incarnations and open flags, each provisional", () => {
    expect(ER_PAGE_TABLE).toHaveLength(21);
    expect([...ER_CURRICULUM_PAGE_IDS].sort()).toEqual(Object.keys(SECTION_2_1).sort());
    for (const r of ER_PAGE_TABLE) {
      expect([r.id, r.incarnation, r.open, r.provisional]).toEqual([r.id, ...SECTION_2_1[r.id]!, true]);
      expect("investigation" in r).toBe(false); // plan 028 SQ: nothing depends on an investigation
      expect(ER_INCARNATION_IDS as readonly string[]).toContain(r.incarnation);
      expect(r.id).toMatch(new RegExp(`^a${r.sourceActivity}p\\d$`));
    }
  });

  it("no incarnation is on two pages, and the three outside the sequence are on none (BG4)", () => {
    const used = ER_PAGE_TABLE.map((r) => r.incarnation as string);
    expect(new Set(used).size).toBe(19); // plan 028 RN: three-sunlight and super-model-foxes-open each stand on two pages
    for (const id of ["dam-plants", "hawk-rabbit-snow", "hawk-rabbit-brown"]) expect(used).not.toContain(id);
  });

  // Plan 028, unit SQ (was "the page order is 18 ...; the open pages are a10p5, a10p8 and a10p9").
  // Plan 028, unit AP (named edit; was "the page order is 19 ...; the open pages are a10p8 and a10p9").
  it("the page order is 20 (plan 028 SQ: a10p5, plan 028 AP: a10p8 carry activity 10's question); the open page is a10p9", () => {
    expect(ER_PAGE_ORDER).toEqual(PAGE_ORDER);
    expect(ER_OPEN_PAGE_IDS).toEqual(["a10p9"]);
  });
});

describe("the curriculum (plan 023 D1, D3, D11, D14)", () => {
  it("is evolution-readiness-000, titled PROVISIONAL, with the 21 pages and the 20-entry page order (plan 028 AP; SQ: 19; was 18)", () => {
    expect(erCurriculum.id).toBe(ER_CURRICULUM_ID);
    expect(ER_CURRICULUM_ID).toBe("evolution-readiness-000");
    expect(erCurriculum.title).toMatch(/PROVISIONAL/);
    expect(erCurriculum.pages!.ids).toEqual([...ER_CURRICULUM_PAGE_IDS]);
    expect(erCurriculum.pageOrder).toEqual(PAGE_ORDER);
    expect(erCurriculum.pageOrder).toHaveLength(20);
  });

  // Plan 028, unit OP (named edit; was `present.filter((m) => m !== "pages" && m !== "pageOrder")` and no `opening`
  // line, title "every content member it has is in drafts, ..."): `opening` (contracts EVO_OPENING) is the one content
  // member the owner approved (2026-12-10, docs/completion/028-OWNER-ANSWERS-2026-12-10.md rows D-opening-captions,
  // D-opening-know, D-opening-wonder), so it is present and NOT in drafts.
  // Plan 028, unit AP (named edit; was: every present content member but the opening in drafts, and drafts = D3_CONTENT):
  // statements, triads, starters and questions are approved and out of drafts (APPROVED_MEMBERS); the rest of D3 stays.
  it("every content member it has is in drafts except the approved opening and the members approved on 2026-12-10, and drafts names the rest of D3", () => {
    const drafts = erCurriculum.drafts ?? [];
    const present = CURRICULUM_MEMBERS.filter((m) => (erCurriculum as unknown as Record<string, unknown>)[m] !== undefined);
    expect(present).toContain("opening");
    expect(drafts.includes("opening")).toBe(false);
    // Plan 030 EP (named edit; was the same loop with no introTriads): K18 `introTriads` is present and NOT in drafts:
    // its rows are each CANDIDATE (the owner's round-4 BR4-E-IE-* = candidate), posed only with intro=1, not approved.
    expect(drafts.includes("introTriads")).toBe(false);
    // Plan 030 EA (named edit; the owner's round-5 EP-E-candidates = approve): APPROVED; was CANDIDATE.
    expect(erCurriculum.introTriads!.map((r) => [r.id, r.status, r.pages])).toEqual([["IE-1", "APPROVED", ["a1p3"]], ["IE-2", "APPROVED", ["a1p4"]], ["IE-3", "APPROVED", ["a1p4"]]]);
    for (const m of present.filter((m) => m !== "pages" && m !== "pageOrder" && m !== "opening" && m !== "introTriads")) expect([m, drafts.includes(m)]).toEqual([m, !APPROVED_MEMBERS.includes(m)]);
    expect([...drafts].sort()).toEqual(D3_CONTENT.filter((m) => !APPROVED_MEMBERS.includes(m)).sort());
    expect(ER_DRAFT_MEMBERS).toBe(drafts);
  });

  it("curriculumParts accepts it, alone and on the attached adapter", () => {
    expect(() => curriculumParts(erCurriculum)).not.toThrow();
    const parts = curriculumParts(erCurriculum, erAttachedAdapter)!;
    expect(parts.pages!.ids).toHaveLength(21);
    expect(parts.pageOrder).toHaveLength(20); // plan 028 AP (SQ: 19; was 18): a10p5 and a10p8 are in the order
    expect(parts.statements!.ids).toEqual(parts.statements!.table.map((s) => s.id));
  });

  // Plan 023, unit EC5 (BG12; the claims member it adds): was "…; it is no claims map's curriculum yet" with
  // `expect(curriculumOfClaimsSim("evolution-readiness")).toBeNull()`.
  it("CURRICULA holds five entries, Evolution Readiness's before the Lab's face; since EC5 it is the evolution-readiness claims map's curriculum", () => {
    expect(CURRICULA).toHaveLength(5);
    expect(CURRICULA.indexOf(erCurriculum)).toBe(3);
    expect(CURRICULA.at(-1)!.id).toBe("geo-flood-678");
    expect(curriculumOfClaimsSim("evolution-readiness")).toBe(erCurriculum);
  });

  // Plan 023, unit EC9 (BG12; was "the simulation does not name it until EC9: curriculumOf('evolution-readiness') is
  // null", asserting `toBeNull()` and `erAdapter.curriculum` undefined): section 6.3 edit 1 attaches it.
  it("the simulation names it since EC9: curriculumOf('evolution-readiness') is the curriculum", () => {
    expect(curriculumOf("evolution-readiness")).toBe(erCurriculum);
    expect(erAdapter.curriculum).toBe(erCurriculum);
  });
});

describe("attached.ts: the registry's adapter with section 6.3's edits (D14)", () => {
  it("appends the 21 curriculum pages after plan 022's 24, none removed, and names the curriculum, which reaches it", () => {
    expect(erAttachedAdapter.pages.list).toHaveLength(45);
    // Plan 023, unit EC9 (BG12; was `.slice(0, 24)).toEqual(erAdapter.pages.list)` and, at the end,
    // `reaches(erCurriculum, erAdapter)).toBe(false)`): attached.ts is now the real adapter, whose list is the 45; the
    // 21 rows are pages.json's last 21, exactly ER_CURRICULUM_PAGES.
    expect(erAttachedAdapter).toBe(erAdapter);
    expect(erAdapter.pages.list.slice(24)).toEqual(ER_CURRICULUM_PAGES);
    expect(erAttachedAdapter.pages.list.slice(24).map((p) => p.id)).toEqual([...ER_CURRICULUM_PAGE_IDS]);
    for (const p of ER_CURRICULUM_PAGES) {
      expect([p.id, p.params.model, p.sourcePage, p.embedRef]).toEqual([p.id, SECTION_2_1[p.id]![0], null, null]);
      expect(erAttachedAdapter.pages.query(p)).toBe(`model=${p.params.model}`);
    }
    expect(erAttachedAdapter.curriculum).toBe(erCurriculum);
    expect(reaches(erCurriculum, erAttachedAdapter)).toBe(true);
    expect(reaches(erCurriculum, erAdapter)).toBe(true);
  });
});
