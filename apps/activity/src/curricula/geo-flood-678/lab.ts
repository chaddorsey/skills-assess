// Plan 016, unit L1 (section 6b.2 Addition 1, owner decision OL1): the flood curriculum's face for the Lab water model.
//
// One curriculum (Concord sequence 678, id "geo-flood-678"), one `Curriculum` object per simulation that names it. The
// flood adapter names `floodCurriculum` (./index.ts, unchanged); the Lab adapter names this face. A face carries only
// the members that apply to its simulation's pages, and shares content with the other faces BY REFERENCE (the same
// objects), so a word approved once is approved for both.
//
// Why a face and not flood's curriculum (plan 016 6b.2): `reaches(curriculum, adapter)` (curricula/index.ts) is
// whole-curriculum, and flood's members are flood-shaped (glosses, resources, ladder and situations name flood events
// and anchors; the claims reading set is "flood-fold"); adding a2p5 and a3p2 to flood's K1 would also change what the
// flood claims fold reads (`claims/runs.ts` `pagesOf`). Rejected there: flood's K1 gaining the Lab pages; a
// per-member simulation filter on the `Curriculum` type; a second curriculum id.
//
// Members, unit by unit (plan 016 6b.3): L1 gives K1 (the Lab's two pages) and K5 (flood's wording rows, by
// reference). Claims content (K2 to K4) is plan 016 L5's and the owner's (OL13); the face gains no opening, glosses or
// resources (OL11). L4 gives K6 (the Lab's sentence starter words: draft rows W-ST-lab-*, the owner's alone, OL5; the
// Lab adapter's starterVocabulary names their ids).
//
// Data only, as ./index.ts is.
import { LAB_STARTER_WORDS, type Curriculum } from "@hazbot/contracts";
import { FLOOD_CURRICULUM_ID, floodCurriculum, type FloodCurriculumParts } from "./index";

export const labFace: Curriculum<FloodCurriculumParts> = {
  id: FLOOD_CURRICULUM_ID,
  title: "GEO flood (Concord sequence 678): the Lab water model's pages",
  // K1: the two pages of sequence 678 that embed the Lab water model (contracts LAB_PAGE_IDS, in the module's order).
  pages: { ids: ["a2p5", "a3p2"] },
  // K5: flood's interface wording rows, the same array (so no row is copied, and a row's status is one row's).
  wording: floodCurriculum.wording,
  // K6 (plan 016, unit L4): the Lab's starter rows (contracts LAB_STARTER_WORDS, generated from the authored flood
  // wording file's `labStarters`), every one a draft until the owner's marks.
  starters: { prefix: "W-ST-lab-", rows: LAB_STARTER_WORDS },
};
