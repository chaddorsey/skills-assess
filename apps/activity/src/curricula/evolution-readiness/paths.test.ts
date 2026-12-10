// Plan 023, unit EC5 (Done when, 5th item): no page is silent by construction (CURRICULUM-PATTERN.md, lesson 7). For each
// of the 21 curriculum pages, its synthetic stream(s) (./streams/, unit EC7) are replayed through the claims fold
// (claims/state.ts deriveClaimStates) with the curriculum's own claims map, EVO_CLAIM_MAP, read with the "er-fold" set:
// at least one claim of that page (a claim whose statement lists the page) ends in a state other than its initial one,
// the state the same fold gives the page's record with no event in it. Nothing is stood in for: the curriculum's
// `claims` member names "er-fold", so claims/curriculum.ts finds the reading set and the page table itself.
import { ER_CURRICULUM_PAGE_IDS, EVO_CLAIM_MAP, EVO_PROPOSED_STATEMENTS } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { deriveClaimStates } from "../../claims/state";
import { readingOf } from "../../claims/curriculum";
import { erStreamFiles, erStreamRecord } from "./streams.testkit";

const files = erStreamFiles();
const pagesOfClaim = new Map<string, readonly string[]>(EVO_PROPOSED_STATEMENTS.map((s) => [s.id, s.pages]));
const claimsOfPage = (page: string) => EVO_CLAIM_MAP.claims.filter((c) => (pagesOfClaim.get(c.id) ?? []).includes(page)).map((c) => c.id);
const stateOf = (states: ReturnType<typeof deriveClaimStates>, id: string) => JSON.stringify(states!.claims.find((c) => c.id === id));

describe("Evolution Readiness: every page's stream moves a claim of that page (plan 023, unit EC5)", () => {
  it('the map is read with the "er-fold" set, through the curriculum\'s claims member', () => {
    expect(readingOf("evolution-readiness")).toBe("er-fold");
  });

  it("every one of the 21 pages has a stream and a claim", () => {
    expect(ER_CURRICULUM_PAGE_IDS).toHaveLength(21);
    for (const page of ER_CURRICULUM_PAGE_IDS) {
      expect(files.filter((f) => f.page === page).length, page).toBeGreaterThan(0);
      expect(claimsOfPage(page).length, page).toBeGreaterThan(0);
    }
  });

  for (const page of ER_CURRICULUM_PAGE_IDS) {
    it(`${page}: replaying its stream(s) leaves at least one of its claims off its initial state`, () => {
      const initial = deriveClaimStates(erStreamRecord("", page), EVO_CLAIM_MAP);
      const moved: string[] = [];
      for (const f of files.filter((x) => x.page === page)) {
        const after = deriveClaimStates(erStreamRecord(f.text, page, f.states), EVO_CLAIM_MAP);
        for (const id of claimsOfPage(page)) if (stateOf(after, id) !== stateOf(initial, id)) moved.push(`${f.file} ${id}`);
      }
      expect(moved.length, `${page}: no claim of the page moved`).toBeGreaterThan(0);
    });
  }
});
