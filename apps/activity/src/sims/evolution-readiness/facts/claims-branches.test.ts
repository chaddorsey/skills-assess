// Plan 023, unit EC7 (section 7: "only where the fold's shape requires it, one branch each in claims/runs.ts,
// claims/experiences.ts, claims/state.ts"): the "er-fold" branches of readRecord and deriveExperiences, driven end to
// end on a curriculum stream. No curriculum names "er-fold" until unit EC5 writes the claims member, so the claims
// machinery's lookup of the reading set (claims/curriculum.ts `readingOf`, and the page table through `pageIdsOf`) is
// stood in for here, for the Evolution Readiness key only; every other key reads as it does.
import { ER_CURRICULUM_PAGE_IDS, type ClaimMap } from "@hazbot/contracts";
import { describe, expect, it, vi } from "vitest";
import { erStreamFiles, erStreamRecord } from "../../../curricula/evolution-readiness/streams.testkit";

vi.mock("../../../claims/curriculum", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../../claims/curriculum")>();
  const er = (sim: string) => sim === "evolution-readiness";
  return {
    ...real,
    readingOf: (sim: string) => (er(sim) ? "er-fold" : real.readingOf(sim)),
    pageIdsOf: (sim: string) => (er(sim) ? [...ER_CURRICULUM_PAGE_IDS] : real.pageIdsOf(sim)),
  };
});

const { readRecord } = await import("../../../claims/runs");
const { deriveExperiences } = await import("../../../claims/experiences");

const a9p2 = erStreamFiles().find((f) => f.file === "a9p2-snow-melts.jsonl")!;

describe('the "er-fold" branches in claims/ (plan 023, unit EC7)', () => {
  it("readRecord reads the page's closed runs through the facts fold", () => {
    const r = readRecord("evolution-readiness", erStreamRecord(a9p2.text, "a9p2"));
    expect(r.pages.map((p) => p.page)).toEqual(["a9p2"]);
    expect(r.pages[0]!.runs).toHaveLength(1);
    expect(Object.fromEntries(r.pages[0]!.runs[0]!.global)).toMatchObject({ plants: 90, rabbits: 30, hawks: 2, foxes: 0 });
  });

  it("deriveExperiences reads with the Evolution Readiness readers, not flood's", () => {
    const map: ClaimMap = {
      sim: "evolution-readiness",
      claims: [],
      experiences: [
        { id: "EXP-E-ran", detectable: "today", affordances: [], shownBy: [], after: null, never: null },
        { id: "EXP-F-ran", detectable: "today", affordances: [], shownBy: [], after: null, never: null },
      ],
      skills: [],
    };
    const x = deriveExperiences(erStreamRecord(a9p2.text, "a9p2"), map)!;
    expect(x.experiences[0]).toMatchObject({ id: "EXP-E-ran", observable: true });
    expect((x.experiences[0] as unknown as { pieces: unknown[] }).pieces).toHaveLength(1);
    // A flood experience has no reader under "er-fold".
    expect(x.experiences[1]).toMatchObject({ id: "EXP-F-ran", observable: false });
  });
});
