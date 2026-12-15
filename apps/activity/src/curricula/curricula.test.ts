// Plan 019, unit A2: the keyed tables that moved onto curriculum members agree with what they replaced.
//  - contracts' OPENINGS stays exported (contracts may not import the app's curricula, K4); each simulation's opening is
//    its curriculum's, and OPENINGS lists exactly those;
//  - the page order "Next page" follows is the wildfire curriculum's, Concord's own;
//  - the defaults profile (configuration, keyed by simulation; plan 019 section 4 item 1) names only known simulations;
//  - the Lab model names flood's curriculum's Lab face, which reaches its two pages (plan 016, unit L1; until L1 it
//    named flood's curriculum, which reached none of them).
import { describe, expect, it } from "vitest";
import { OPENINGS, WILDFIRE_AFFORDANCES, FLOOD_AFFORDANCES } from "@hazbot/contracts";
import { SIMS } from "../sims/index";
import { DEFAULTS_PROFILE } from "../defaults";
import { curriculumFor, curriculumOf } from "./index";
import { statementCurriculum } from "../features/statement-mount";

describe("the curricula against the tables they replaced", () => {
  it("OPENINGS lists exactly the openings of the curricula that reach each simulation", () => {
    const fromCurricula = Object.fromEntries(Object.entries(SIMS).flatMap(([key, a]) => (curriculumFor(a)?.opening ? [[key, curriculumFor(a)!.opening]] : [])));
    expect(fromCurricula).toEqual(OPENINGS);
    for (const key of Object.keys(OPENINGS)) expect(curriculumOf(key)!.opening).toBe(OPENINGS[key]);
  });

  it("the affordance tables are the curricula's", () => {
    expect(curriculumOf("wildfire-model")!.claims!.affordances).toBe(WILDFIRE_AFFORDANCES);
    expect(curriculumOf("flooding-model")!.claims!.affordances).toBe(FLOOD_AFFORDANCES);
    expect(curriculumOf("connected-bio-spaces")!.claims).toBeUndefined();
  });

  // Plan 019, unit F6 (orchestrator-named edit, 2026-12-07). Was: it("only wildfire's curriculum has a page order, ...")
  // with flood's pageOrder toBeUndefined(). F6 gives flood the nine-page order (PROPOSED, behind nextpage=1).
  // Plan 020, unit PA3 (named edit; was flood's nine pages): a4p7 and a5p4 are retired into a4p5 and a5p5
  // (contracts FLOOD_RETIRED_PAGES), so flood's order is the seven pages served.
  it("wildfire's page order is Concord's a2p3, a2p4, a2p5; flood's is its seven pages served (PA3); Connected Bio has none", () => {
    expect(curriculumOf("wildfire-model")!.pageOrder).toEqual(["a2p3", "a2p4", "a2p5"]);
    expect(curriculumOf("flooding-model")!.pageOrder).toEqual(["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5"]);
    expect(curriculumOf("connected-bio-spaces")!.pageOrder).toBeUndefined();
  });

  // Plan 016, unit L1 (6b.3 named edit, done-when 3). Was: it("the Lab model's curriculum (flood's) reaches none of
  // its pages; an unknown key has none"), expecting `curriculumOf("lab")` toBeNull(). The Lab now names flood's
  // curriculum's Lab face (curricula/geo-flood-678/lab.ts), whose K1 is the Lab's two pages and whose K5 is flood's
  // wording rows by reference.
  it("the Lab model's curriculum is flood's Lab face: same id, the Lab's two pages, flood's wording rows; an unknown key has none", () => {
    expect(SIMS["lab"]!.curriculum!.id).toBe("geo-flood-678");
    expect(curriculumOf("lab")!.id).toBe("geo-flood-678");
    expect(curriculumOf("lab")!.pages!.ids).toEqual(["a2p5", "a3p2"]);
    expect(curriculumOf("lab")!.wording).toBe(floodCurriculum.wording);
    expect(curriculumOf("nope")).toBeNull();
  });

  // Plan 019, unit A4: the statements=1 card's rule, by members (a key alone resolves through the registry).
  // Plan 016, unit L5 (6b.3 named edit; was `lab: null`, and the title "... Connected Bio and the Lab model no
  // statements for their pages"): the Lab face declares statements for the Lab's pages (K2, proposed: shown only with
  // drafts=1), so the card's rule resolves the Lab to the flood curriculum's id.
  it("the statements=1 card can mount on flood and the Lab model: wildfire has an engine; Connected Bio no statements for its pages", () => {
    expect(Object.fromEntries(Object.keys(SIMS).map((k) => [k, statementCurriculum({ key: k })?.id ?? null]))).toEqual({
      "wildfire-model": null,
      "flooding-model": "geo-flood-678",
      "connected-bio-spaces": null,
      // Plan 022, unit ER2 (named edit added by the owner 2026-12-09; was: no "evolution-readiness" entry): the fifth
      // registered key, which has no curriculum (the parallel session's member), so no statements card.
      // Plan 023, unit EC9 (named row, plan 023 section 8 EC9; was null): the curriculum is attached, and its
      // statements (PROPOSED, shown only with drafts=1) are declared for its pages.
      "evolution-readiness": "evolution-readiness-000",
      lab: "geo-flood-678",
    });
  });

  it("every simulation the defaults profile names is in the registry", () => {
    for (const key of Object.keys(DEFAULTS_PROFILE)) expect(Object.keys(SIMS)).toContain(key);
  });
});

// Plan 019, unit A7: the flood curriculum's K7 to K10 members are the very tables the features and the flood external
// read (moved verbatim into curricula/geo-flood-678/ and re-exported from their old homes).
import { FLOOD_GLOSSES } from "../features/glosses";
import { FLOOD_RESOURCES } from "../features/resources";
import { FLOOD_SCAFFOLD_DEFAULTS, FLOOD_SITUATION_ROWS } from "../engine/external/flood-situations";
import { FLOOD_LADDER_CEILING, FLOOD_LADDER_TARGET_TABLE } from "../engine/ladder/flood-targets";
import { floodCurriculum } from "./geo-flood-678/index";

describe("plan 019 A7: glosses, resources, ladder and situations on the flood curriculum only", () => {
  it("are the tables the features read, on flood's curriculum, and on no other", () => {
    expect(floodCurriculum.glosses).toBe(FLOOD_GLOSSES);
    expect(floodCurriculum.resources).toBe(FLOOD_RESOURCES);
    expect(floodCurriculum.ladder).toEqual({ targets: FLOOD_LADDER_TARGET_TABLE, ceiling: FLOOD_LADDER_CEILING });
    expect(floodCurriculum.situations!.defaults).toBe(FLOOD_SCAFFOLD_DEFAULTS);
    expect(floodCurriculum.situations!.rows).toBe(FLOOD_SITUATION_ROWS);
    const members = ["glosses", "resources", "ladder", "situations"] as const;
    // Plan 019, unit R2: the wildfire curriculum gains its resources member (curricula/wildfire-830/resources.ts).
    expect(Object.fromEntries(Object.keys(SIMS).map((k) => [k, members.filter((m) => curriculumOf(k)?.[m] !== undefined)]))).toEqual({
      // Plan 019, unit F3 (orchestrator-named edit, 2026-12-07; was ["resources"]): wildfire's glosses member.
      // Plan 019, unit F4 (named; was ["glosses", "resources"]): wildfire's situations member (K10, PROPOSED).
      "wildfire-model": ["glosses", "resources", "situations"],
      "flooding-model": [...members],
      "connected-bio-spaces": [],
      // Plan 022, unit ER2 (named edit added by the owner 2026-12-09; was: no "evolution-readiness" entry): the fifth
      // registered key, which has no curriculum, so none of the four members.
      // Plan 023, unit EC9 (named row; was []): the attached curriculum's glosses (EC8, empty) and situations (EC9).
      // Plan 028, unit RC (named edit; was ["glosses", "situations"]): its resources member (PROPOSED, in drafts).
      "evolution-readiness": ["glosses", "resources", "situations"],
      // Plan 016, unit L8 (named by the orchestrator after L8's bail-out, 2026-12-07): the Lab face's own ladder and
      // situations tables (LAB_LADDER_TARGET_TABLE, LAB_SITUATION_ROWS), not flood's (was: lab: []).
      // Plan 031, unit G (named edit; was ["ladder", "situations"]): the Lab face's own glosses (LAB_GLOSSES, three
      // tour-only glosses; not flood's table).
      lab: ["glosses", "ladder", "situations"],
    });
  });
});

// Plan 019, unit F7 (OD12: Connected Bio gets only what needs no content: family, Hazbot and the record). The Connected
// Bio curriculum declares K1, its page table, as ids only (section 3.3, K1 column C), and no member that carries
// content: no statements, triads, claims, wording, starters, glosses, resources, ladder, situations, opening, page
// order, open pages, reporting or companions, not even as drafts.
import { CBIO_PAGE_IDS, CURRICULUM_MEMBERS } from "@hazbot/contracts";
import { reaches } from "./index";

describe("plan 019 F7: Connected Bio's curriculum is its page ids and nothing else", () => {
  it("K1 is the 21 pages of sequence 573, the adapter's own page ids, so it reaches every Connected Bio page", () => {
    const a = SIMS["connected-bio-spaces"]!;
    expect(curriculumOf("connected-bio-spaces")!.pages!.ids).toEqual([...CBIO_PAGE_IDS]);
    expect(curriculumOf("connected-bio-spaces")!.pages!.ids).toEqual(a.pages.list.map((p) => p.id));
    expect(reaches(a.curriculum!, a)).toBe(true);
  });

  it("declares no other member, and no drafts", () => {
    const c = curriculumOf("connected-bio-spaces")!;
    expect(CURRICULUM_MEMBERS.filter((m) => c[m] !== undefined)).toEqual(["pages"]);
    expect(c.drafts).toBeUndefined();
  });
});
