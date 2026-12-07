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
// Lab adapter's starterVocabulary names their ids). L5 gives K2 to K4, every one PROPOSED (`drafts`), so no feature
// shows them without drafts=1:
//  - K2 `statements`: the approved flood statements the Lab reveals (the claims of LAB_CLAIM_MAP: ST-F-010, ST-F-034,
//    ST-F-035), each row flood's own words and responses (the same strings: asserted byte-equal in lab-face.test.ts)
//    with `pages` remapped to the Lab pages its Lab reveal entry offers in full; flood's sign wordings by reference.
//    The two misconceptions of section 2.3 (MC-F-rain-only-in-river, MC-F-groundwater-lake) have no approved
//    statement, so they are not here (the owner's sheet asks).
//  - K3 `triads`: LAB_TRIADS, the two NEW triads (TR-F-L1, TR-F-L2), proposed; no approved triad is changed.
//  - K4 `claims`: LAB_CLAIM_MAP and LAB_CLAIM_PATHS (generated from claims-flood.json, reveal-lab.json and the
//    `labProposals` of dependencies-flood.json and triads-flood.json), read with the "lab-fold" set
//    (claims/curriculum.ts). Plan 016, unit L7: its affordances and the derived claim -> affordances table are
//    LAB_AFFORDANCES and LAB_CLAIM_AFFORDANCES (generated from affordances-lab.json, PROPOSED; the owner's sheet is
//    docs/pedagogy/review/affordance-tours-lab.md), so their tours are refused without drafts=1 with the rest of K4.
// L8 gives K9 and K10, PROPOSED (plan 016 6b.3 L8; docs/completion/016-L8.md):
//  - K10 `situations`: flood's parameters (the owner's D3 to D10, the same object), the guided Lab pages' rows
//    LAB_SITUATION_ROWS, and `hosted`, the rows the Lab brings to a page that hosts it as a companion,
//    COMPANION_SITUATION_ROWS (read both frames; machinery until plan 019 F5). Read by claims/lab-situations.ts
//    and claims/companion-situations.ts; no page mounts them yet (features/engine.ts mounts flood's scaffold
//    only for flood's rows, and refuses the Lab's with a stated reason).
//  - K9 `ladder`: the Lab's wordless targets (engine/ladder/lab-targets.ts, from unit L7's LAB_AFFORDANCES).
//  - K4 gains `ruleMoves` (contracts LAB_RULE_MOVES: pose:flood-card and tour:affordance widened to the Lab's pages), so a
//    Lab menu built with the menu option `floodRules` keeps the `rule` channel for them.
// They are not added to `drafts` (lab-face.test.ts pins that list); every reader of them also reads the claims member,
// which is in `drafts`, so none runs without drafts=1.
//
// Data only, as ./index.ts is.
import {
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  FLOOD_SIGN_WORDINGS,
  FLOOD_STATEMENTS,
  LAB_AFFORDANCES,
  LAB_CLAIM_AFFORDANCES,
  LAB_CLAIM_MAP,
  LAB_CLAIM_PATHS,
  LAB_RULE_MOVES,
  LAB_STARTER_WORDS,
  LAB_TRIADS,
  type Curriculum,
  type CurriculumStatement,
} from "@hazbot/contracts";
import { LAB_LADDER_CEILING, LAB_LADDER_TARGET_TABLE } from "../../engine/ladder/lab-targets";
import { FLOOD_CURRICULUM_ID, floodCurriculum, type FloodCurriculumParts } from "./index";
import { COMPANION_SITUATION_ROWS, FLOOD_SCAFFOLD_DEFAULTS, LAB_SITUATION_ROWS, type FloodScaffoldDecisions, type LabSituationRow } from "./situations";

// Plan 016, unit L8: the Lab face's member types (flood's, with the Lab's ladder and situations).
export interface LabFaceParts extends Omit<FloodCurriculumParts, "ladder" | "situations"> {
  readonly ladder: { readonly targets: typeof LAB_LADDER_TARGET_TABLE; readonly ceiling: typeof LAB_LADDER_CEILING };
  readonly situations: { readonly defaults: FloodScaffoldDecisions; readonly rows: readonly LabSituationRow[]; readonly hosted: readonly LabSituationRow[] };
}

// The Lab pages each claim's Lab reveal entry offers in full (LAB_CLAIM_MAP, from reveal-lab.json `availableOn`).
const labPagesOf = (id: string): readonly string[] => {
  const r = LAB_CLAIM_MAP.claims.find((c) => c.id === id)?.reveal;
  return r !== undefined && r.kind === "conditions" ? r.availableOn.filter((a) => a.offers === "all").map((a) => a.page) : [];
};

// K2: flood's approved rows for the claims the Lab reveals, in flood's table order, pages remapped.
export const LAB_STATEMENTS: readonly CurriculumStatement[] = FLOOD_STATEMENTS.filter((s) => LAB_CLAIM_MAP.claims.some((c) => c.id === s.id)).map((s) => ({
  ...s,
  pages: labPagesOf(s.id),
}));

export const labFace: Curriculum<LabFaceParts> = {
  id: FLOOD_CURRICULUM_ID,
  title: "GEO flood (Concord sequence 678): the Lab water model's pages",
  // K1: the two pages of sequence 678 that embed the Lab water model (contracts LAB_PAGE_IDS, in the module's order).
  pages: { ids: ["a2p5", "a3p2"] },
  // K5: flood's interface wording rows, the same array (so no row is copied, and a row's status is one row's).
  wording: floodCurriculum.wording,
  // K6 (plan 016, unit L4): the Lab's starter rows (contracts LAB_STARTER_WORDS, generated from the authored flood
  // wording file's `labStarters`), every one a draft until the owner's marks.
  starters: { prefix: "W-ST-lab-", rows: LAB_STARTER_WORDS },
  // K2 to K4 (plan 016, unit L5), every one PROPOSED (OL13): see the header.
  statements: { table: LAB_STATEMENTS, ids: LAB_STATEMENTS.map((s) => s.id), signWordings: FLOOD_SIGN_WORDINGS },
  triads: LAB_TRIADS,
  // Plan 016, unit L7: affordances and claimAffordances (were empty lists until L7).
  // Plan 016, unit L8: ruleMoves (LAB_RULE_MOVES, PROPOSED).
  claims: { map: LAB_CLAIM_MAP, paths: LAB_CLAIM_PATHS, affordances: LAB_AFFORDANCES, claimAffordances: LAB_CLAIM_AFFORDANCES, reading: "lab-fold", ruleMoves: LAB_RULE_MOVES },
  // Plan 016, unit L8 (K9, K10), PROPOSED: see the header.
  ladder: { targets: LAB_LADDER_TARGET_TABLE, ceiling: LAB_LADDER_CEILING },
  situations: { defaults: FLOOD_SCAFFOLD_DEFAULTS, rows: LAB_SITUATION_ROWS, hosted: COMPANION_SITUATION_ROWS },
  drafts: ["statements", "triads", "claims"],
};

// Plan 016, unit L5 (section 2.2): what claims/linked.ts `linkedPieces` reads for the open flood page with the Lab as
// its companion: flood's map and edges as the host, the Lab's map under its frame name ("lab", the companion's key,
// plan 016 L3). PROPOSED with the Lab's claims content (OL13); no feature reads it yet.
export const FLOOD_LAB_LINKS = {
  host: { sim: FLOOD_CLAIM_MAP.sim, map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS },
  companions: [{ sim: LAB_CLAIM_MAP.sim, frame: LAB_CLAIM_MAP.sim, map: LAB_CLAIM_MAP }],
} as const;
