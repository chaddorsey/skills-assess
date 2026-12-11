// Plan 019, unit A1: the checks of the generalized API's members (curricula/parts.ts), as sim-host's bridgeParts tests
// check its members: absent is null; present and malformed throws a stated message naming the simulation or the
// curriculum and the member. One test per member.
import { describe, expect, it } from "vitest";
import { CURRICULUM_MEMBERS } from "@hazbot/contracts";
import { SIMS } from "../sims/index";
import { curriculumParts, simParts } from "./parts";
import { wildfireCurriculum } from "./wildfire-830/index";
import { floodCurriculum } from "./geo-flood-678/index";
import { labFace } from "./geo-flood-678/lab";
import { cbioCurriculum } from "./connected-bio-573/index";

const base = { id: "test-1", title: "Test curriculum" };

// For each member, a malformed value and the message's shape.
const MALFORMED: { readonly [member: string]: readonly [unknown, string] } = {
  pages: [{ ids: [1] }, "a page table ({ids})"],
  statements: [{ table: [{ id: "S-1" }], ids: [], signWordings: {} }, "a statements member ({table: [{id, pages}], ids, signWordings})"],
  triads: [[{ name: "T" }], "a list of triads ([{id}])"],
  claims: [{ map: {}, paths: {}, affordances: [], claimAffordances: [] }, "a claims member ({map, paths, affordances, claimAffordances})"],
  wording: [[{ id: "W1" }], "a list of wording rows ([{id, status}])"],
  starters: ["drought", "a starters member (an object)"],
  glosses: [42, "a glosses member (an object or a list)"],
  resources: ["cards", "a resources member (an object or a list)"],
  ladder: [[], "a ladder member (an object)"],
  situations: [null, "a situations member (an object)"],
  opening: [{ id: "o" }, "an opening ({id, page})"],
  pageOrder: [[], "a page order (a list of page ids)"],
  openPages: [true, "an open-pages member (an object)"],
  reporting: ["extractor", "a reporting member (an object)"],
  // Plan 016, unit L2 (6b.3 named edit: MALFORMED gains one entry, `companions`; was: no entry).
  companions: [{ pages: { open: [{ sim: "lab" }] }, wording: { prefix: "W-CO-", rows: [] } }, "a companions member ({pages: {<host page>: [{sim, page}]}, wording: {prefix, rows}})"],
  // Plan 020, unit CQ1 (K16; was: no entry).
  questions: [{ rows: [{ id: "CQ-F-a1", activity: "a1" }], pages: {}, open: [], wording: { prefix: "W-CQ-", rows: [] } }, "a questions member ({rows: [{id, activity, text, pages}], pages: {<page>: <activity>}, open, wording: {prefix, rows}})"],
  // Plan 020, unit CX1: MALFORMED gains one entry, `context` (K17).
  context: [{ decks: [{ id: "d", kind: "activity", page: "a1p7", slides: [{ id: "s" }], question: null }], wording: [], controls: {} }, "a context member ({decks: [{id, kind, page, slides: [{id, title, sentences}], question}], wording, controls})"],
  // Plan 030, unit U1: MALFORMED gains one entry, `introTriads` (K18; was: no entry).
  introTriads: [[{ id: "IF-1", curriculum: "c", activity: "a1", signs: ["S-1", "S-2"], status: "PROPOSED", pages: [] }], "a list of intro triads ([{id, curriculum, activity, signs (three), status, pages, truths}])"],
};

const throwsFor = (member: string): void => {
  const [value, shape] = MALFORMED[member]!;
  expect(() => curriculumParts({ ...base, [member]: value })).toThrow(`the curriculum "test-1" has a ${member} member that is not ${shape}`);
};

describe("curriculumParts", () => {
  it("is null for a simulation that names no curriculum", () => {
    expect(curriculumParts(undefined, { key: "x" })).toBeNull();
  });

  it("gives null for every absent member", () => {
    const parts = curriculumParts(base);
    expect(parts).not.toBeNull();
    for (const m of CURRICULUM_MEMBERS) expect(parts![m]).toBeNull();
  });

  it("names the simulation when its curriculum member is not a curriculum", () => {
    expect(() => curriculumParts({ title: "no id" }, { key: "lab" })).toThrow('the simulation "lab" has a curriculum member that is not a curriculum ({id, title})');
  });

  it("has a malformed case for every member", () => {
    expect(Object.keys(MALFORMED)).toEqual([...CURRICULUM_MEMBERS]);
  });

  it("throws the stated message for a malformed pages member", () => throwsFor("pages"));
  it("throws the stated message for a malformed statements member", () => throwsFor("statements"));
  it("throws the stated message for a malformed triads member", () => throwsFor("triads"));
  it("throws the stated message for a malformed claims member", () => throwsFor("claims"));
  it("throws the stated message for a malformed wording member", () => throwsFor("wording"));
  it("throws the stated message for a malformed starters member", () => throwsFor("starters"));
  it("throws the stated message for a malformed glosses member", () => throwsFor("glosses"));
  it("throws the stated message for a malformed resources member", () => throwsFor("resources"));
  it("throws the stated message for a malformed ladder member", () => throwsFor("ladder"));
  it("throws the stated message for a malformed situations member", () => throwsFor("situations"));
  it("throws the stated message for a malformed opening member", () => throwsFor("opening"));
  it("throws the stated message for a malformed pageOrder member", () => throwsFor("pageOrder"));
  it("throws the stated message for a malformed openPages member", () => throwsFor("openPages"));
  it("throws the stated message for a malformed reporting member", () => throwsFor("reporting"));
  it("throws the stated message for a malformed companions member", () => throwsFor("companions"));
  it("throws the stated message for a malformed questions member", () => throwsFor("questions"));
  it("throws the stated message for a malformed context member", () => throwsFor("context"));
  // Plan 030, unit U1.
  it("throws the stated message for a malformed introTriads member", () => throwsFor("introTriads"));

  it("accepts the three curricula and every adapter's curriculum", () => {
    for (const c of [wildfireCurriculum, floodCurriculum, cbioCurriculum]) expect(curriculumParts(c)).not.toBeNull();
    // Plan 022, unit ER2 (named edit added by the owner 2026-12-09; was: every adapter in SIMS, with no skip): an adapter
    // whose `curriculum` member is absent (evolution-readiness: the parallel session's member, plan 022 section 6) is
    // skipped; every adapter that declares one must still give parts.
    for (const adapter of Object.values(SIMS)) {
      if (!("curriculum" in adapter) || adapter.curriculum === undefined) continue;
      expect(curriculumParts(adapter.curriculum, adapter)).not.toBeNull();
    }
  });
});

describe("simParts", () => {
  it("is null for each absent member", () => {
    expect(simParts({ key: "x" })).toEqual({ facts: null, starterVocabulary: null, curriculum: null });
  });

  it("throws the stated message for a malformed facts member", () => {
    expect(() => simParts({ key: "x", facts: { fold: () => null } })).toThrow('the simulation "x" has a facts member that is not a facts member ({fold(entries, page), runOpen(entries)})');
  });

  it("throws the stated message for a malformed starterVocabulary member", () => {
    expect(() => simParts({ key: "x", starterVocabulary: { variables: ["drought"], outcomes: ["spread"], directions: ["increase"] } })).toThrow(
      'the simulation "x" has a starterVocabulary member that is not a starter vocabulary ({variables: [{id, setting}], outcomes, directions})',
    );
  });

  it("throws the stated message for a malformed curriculum member", () => {
    expect(() => simParts({ key: "x", curriculum: { id: "" } })).toThrow('the simulation "x" has a curriculum member that is not a curriculum ({id, title})');
  });

  it("accepts every adapter in the registry", () => {
    for (const adapter of Object.values(SIMS)) expect(() => simParts(adapter)).not.toThrow();
  });

  it("the flood adapter and the Lab adapter name one curriculum, geo-flood-678", () => {
    expect(SIMS["flooding-model"]!.curriculum).toBe(floodCurriculum);
    // Plan 016, unit L1 (owner, 2026-12-07: "yes - make it"; plan 016 6b.2 Addition 1): the Lab names flood's
    // curriculum through its own face, same id (was: expect(SIMS["lab"]!.curriculum).toBe(floodCurriculum)).
    expect(SIMS["lab"]!.curriculum).toBe(labFace);
    expect(SIMS["lab"]!.curriculum!.id).toBe(floodCurriculum.id);
    expect(floodCurriculum.id).toBe("geo-flood-678");
    expect(SIMS["wildfire-model"]!.curriculum!.id).toBe("wildfire-830");
    expect(SIMS["connected-bio-spaces"]!.curriculum!.id).toBe("connected-bio-573");
  });
});
