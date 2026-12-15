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
// resources (OL11; plan 031 unit G reversed it for three tour-only glosses, see `glosses` below). L4 gives K6 (the Lab's sentence starter words: draft rows W-ST-lab-*, the owner's alone, OL5; the
// Lab adapter's starterVocabulary names their ids). L5 gives K2 to K4, every one PROPOSED (`drafts`) until the owner
// approved the review sheet (docs/pedagogy/review/lab-link-2026-12-07.md) on 2026-12-07, verbatim "lab claims review is
// good as it stands now"; entered by unit L5m (docs/completion/016-L5m.md). Since L5m (each departure below is named):
//  - `statements` is approved and leaves `drafts` (sheet row 5 (a)): the card poses ST-F-010 and ST-F-034 on a2p5 and
//    ST-F-035 on a3p2 without drafts=1, in flood's approved words; a Lab run is cited as "Run 1", "Run 2" with no
//    description line (row 5's "then (b)", a description line for Lab runs, is a later draft for the owner, not here).
//  - `claims` is approved (rows 1 to 4, 10, 11) and leaves `drafts`, except three fields the sheet did not cover, which
//    stay proposed as `claims.affordances`, `claims.claimAffordances` (unit L7's tours sheet) and `claims.ruleMoves`
//    (unit L8): the affordance tour still refuses without drafts=1 (features/affordance-tour.ts).
//    Plan 019, unit M2: the owner approved unit L7's tours sheet on 2026-12-07 (G2 mark "4=A"), so
//    `claims.affordances` and `claims.claimAffordances` left `drafts`: the affordance tour plays without drafts=1.
//    `claims.ruleMoves` stays.
//  - `triads` stays in `drafts`: TR-F-L1 and TR-F-L2 are approved to be posed only on the open flood page (rows 7 and
//    8 (a)); posing them on a2p5 or a3p2, which is all this face's triad poser does, was option (b), not chosen.
//  - `ladder` and `situations` (unit L8, PROPOSED) enter `drafts`: until L5m they were kept from running by the claims
//    member's gate (L8's note below); with `claims` approved, they are named themselves.
// L5's members:
//  - K2 `statements`: the approved flood statements the Lab reveals (the claims of LAB_CLAIM_MAP: ST-F-010, ST-F-034,
//    ST-F-035), each row flood's own words and responses (the same strings: asserted byte-equal in lab-face.test.ts)
//    with `pages` remapped to the Lab pages its Lab reveal entry offers in full; flood's sign wordings by reference.
//    The two misconceptions of section 2.3 (MC-F-rain-only-in-river, MC-F-groundwater-lake) have no approved
//    statement, so they are not here. The owner's answer (sheet row 6 (b), 2026-12-07): ask for statement wordings,
//    drafted on a flood statements additions sheet as plan 015 A2b did; reveal entries follow once they are approved.
//    No wording is drafted here.
//  - K3 `triads`: LAB_TRIADS, the two NEW triads (TR-F-L1, TR-F-L2), approved for the open flood page only (L5m; were
//    proposed); no triad approved before L5 is changed.
//  - K4 `claims`: LAB_CLAIM_MAP and LAB_CLAIM_PATHS (generated from claims-flood.json, reveal-lab.json and the
//    `labProposals` of dependencies-flood.json and triads-flood.json), read with the "lab-fold" set
//    (claims/curriculum.ts). Plan 016, unit L7: its affordances and the derived claim -> affordances table are
//    LAB_AFFORDANCES and LAB_CLAIM_AFFORDANCES (generated from affordances-lab.json, PROPOSED until plan 019 M2, now
//    APPROVED; the owner's sheet is
//    docs/pedagogy/review/affordance-tours-lab.md), so their tours are refused without drafts=1 (since L5m by the
//    draft parts `claims.affordances` and `claims.claimAffordances`; until then with the rest of K4).
// L8 gives K9 and K10, PROPOSED (plan 016 6b.3 L8; docs/completion/016-L8.md):
//  - K10 `situations`: flood's parameters (the owner's D3 to D10, the same object), the guided Lab pages' rows
//    LAB_SITUATION_ROWS, and `hosted`, the rows the Lab brings to a page that hosts it as a companion,
//    COMPANION_SITUATION_ROWS (read both frames; machinery until plan 019 F5). Read by claims/lab-situations.ts
//    and claims/companion-situations.ts. Plan 019, unit G2d: the guided pages' rows are mounted with situations=1
//    and drafts=1 (features/engine.ts mountSituations -> engine/external/rows-situations.ts); the companion rows
//    (`hosted`) are still machinery only.
//  - K9 `ladder`: the Lab's wordless targets (engine/ladder/lab-targets.ts, from unit L7's LAB_AFFORDANCES).
//  - K4 gains `ruleMoves` (contracts LAB_RULE_MOVES: pose:flood-card and tour:affordance widened to the Lab's pages), so a
//    Lab menu built with the menu option `floodRules` keeps the `rule` channel for them.
// L8 did not add them to `drafts` (every reader of them also read the claims member, then in `drafts`). Plan 016, unit
// L5m: with the claims member approved, `situations` and `ladder` are in `drafts` themselves, and `ruleMoves` is the
// draft part `claims.ruleMoves`, so none of L8's members is approved by L5m.
//
// Data only, as ./index.ts is.
import {
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  FLOOD_QUESTION_WORDS,
  FLOOD_QUESTIONS,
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
  type CurriculumQuestions,
  type CurriculumStatement,
} from "@hazbot/contracts";
import { LAB_LADDER_CEILING, LAB_LADDER_TARGET_TABLE } from "../../engine/ladder/lab-targets";
import { FLOOD_CURRICULUM_ID, floodCurriculum, type FloodCurriculumParts } from "./index";
import { LAB_GLOSSES } from "./glosses";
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

// Plan 031, unit W6 (the owner, 2026-12-14, verbatim: "From a Lab page, there should be a Back to the Activity page --
// Next Page happens from there."): the flood page each Lab page belongs to, by its place in flood's sequence (Concord's
// order a2p1, a2p5 (Lab), a2p6, a3p2 (Lab), a3p4): each Lab page is counted with the flood page that follows it in its own
// activity, the page from which the student goes on with Next page. One object, read twice: plan 030 BR's arc stages
// (`arcStages.places`, below; was the same pairs written inline) and the "Back to the Activity" control
// (features/lab-back.ts), which returns the student to that flood page. Rejected for the control: the flood page before
// the Lab page (a2p1 for a2p5): no flood page links to a Lab page today (the Lab is reached by its own address, or as
// a tab on flood's open page, where no control is shown), so there is no page to go back to; the following page is
// where the activity goes on. Row W6-target asks the owner.
export const LAB_ACTIVITY_PAGES: Readonly<Record<string, string>> = { a2p5: "a2p6", a3p2: "a3p4" };

// Plan 031, unit W2 (the owner, 2026-12-14, verbatim: "Fine with pointing Lab at the approved questions."): the Lab's
// central questions are flood's approved CQ-F-a2 and CQ-F-a3, BY REFERENCE (the same row objects of contracts'
// generated FLOOD_QUESTIONS; no word is copied), each Lab page mapped to its Concord activity (a2p5 is Activity 2's
// page 5, a3p2 Activity 3's page 2). No open page; the controls' words are flood's (FLOOD_QUESTION_WORDS, the same array).
// Read only with question=1 (in the Lab's defaults profile since W2; features/question.ts). A claim the student posts on
// a Lab page is attached to that question and shows as a pill under it (features/claim-cards.ts `bindQuestion`, bound by
// main.ts for every page whose words box mounts the claim cards, the Lab's included).
export const LAB_QUESTION_PAGES: Readonly<Record<string, string>> = { a2p5: "a2", a3p2: "a3" };
export const LAB_QUESTIONS: CurriculumQuestions = {
  rows: FLOOD_QUESTIONS.filter((r) => Object.values(LAB_QUESTION_PAGES).includes(r.activity)),
  pages: LAB_QUESTION_PAGES,
  open: [],
  wording: { prefix: "W-CQ-", rows: FLOOD_QUESTION_WORDS },
};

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
  // K2 to K4 (plan 016, unit L5), approved by the owner 2026-12-07 (unit L5m) except as `drafts` says: see the header.
  statements: { table: LAB_STATEMENTS, ids: LAB_STATEMENTS.map((s) => s.id), signWordings: FLOOD_SIGN_WORDINGS },
  triads: LAB_TRIADS,
  // Plan 016, unit L7: affordances and claimAffordances (were empty lists until L7).
  // Plan 016, unit L8: ruleMoves (LAB_RULE_MOVES, PROPOSED).
  claims: { map: LAB_CLAIM_MAP, paths: LAB_CLAIM_PATHS, affordances: LAB_AFFORDANCES, claimAffordances: LAB_CLAIM_AFFORDANCES, reading: "lab-fold", ruleMoves: LAB_RULE_MOVES },
  // Plan 016, unit L8 (K9, K10), PROPOSED until the owner's "Rows yes" of 2026-12-08 (plan 019 unit G4): approved.
  ladder: { targets: LAB_LADDER_TARGET_TABLE, ceiling: LAB_LADDER_CEILING },
  // Plan 020, unit PA1: the Lab keeps D4's budget per page VISIT (flood's became per run; the owner's answer was about
  // the Flood Explorer pages of the path audit, and the Lab's pages were not audited). Was `defaults: FLOOD_SCAFFOLD_DEFAULTS`.
  situations: { defaults: { ...FLOOD_SCAFFOLD_DEFAULTS, d4: { ...FLOOD_SCAFFOLD_DEFAULTS.d4, per: "visit" } }, rows: LAB_SITUATION_ROWS, hosted: COMPANION_SITUATION_ROWS },
  // Plan 016, unit L5m (the owner's approval of 2026-12-07; was ["statements", "triads", "claims"]): see the header.
  // Plan 019, unit M2 (the owner's G2 mark 4=A, 2026-12-07: the Lab tours approved; was ["triads", "claims.affordances",
  // "claims.claimAffordances", "claims.ruleMoves", "ladder", "situations"]): the affordances and the claim -> affordances
  // table leave `drafts`, so the Lab's affordance tours play without drafts=1.
  // Plan 019, unit G4 (the owner, 2026-12-08: "Rows yes": the L8 rows and the Lab ladder approved; was ["triads",
  // "claims.ruleMoves", "ladder", "situations"]): the ladder, the situations rows and their rule moves leave `drafts`, so
  // they run without drafts=1. `triads` stays (the owner's hand-over item 9A: the Lab triads stay drafts on the Lab
  // pages). The draft WORDS the rows can reach stay drafts (W-LK-* of ask:link, W-CO-* of the tab row: OL4, OL9).
  drafts: ["triads"],
  // Plan 030 BR (the owner's C-lab-pages = stage-2, plan 030 "Owner's answers on Part C's seven choices"): both Lab pages
  // are ADAPT pages, counted by their place in flood's sequence: a2p5 with a2p6 (after a2p1, model page 2), a3p2 with
  // a3p4 (after a2p6). Flood's default boundaries. The intro scope never includes them (round 3's R2-Q4 stands: the
  // scope counts flood's page order, which does not list them; the Lab face has no intro rows). The Lab's profile has
  // no notebook, so "Test this" does not exist there; unchanged. Plan 030 LB2 (named edit of that last sentence, now
  // out of date): the Lab's profile has held notebook=1 since plan 030 BR and intro=1 since LB2, so by default "Test
  // this" is on an answered Lab card and the arc's adapt point rings it (sims/intro-ports.ts, docs/completion/030-LB2.md).
  // Plan 031, unit W6 (was `places: { a2p5: "a2p6", a3p2: "a3p4" }` inline): the same pairs, LAB_ACTIVITY_PAGES.
  arcStages: { introPages: 2, adaptUntilPage: 4, places: LAB_ACTIVITY_PAGES },
  // K16 (plan 031, unit W2): flood's approved questions for activities 2 and 3, by reference (LAB_QUESTIONS, above).
  questions: LAB_QUESTIONS,
  // K7 (plan 031, unit G, G1; the owner's round-12 answer W3-gloss-lab: c1, 2026-12-15, which reverses OL11 for these
  // three controls only): tour-only glosses for the Lab tours' three control stops (./glosses.ts LAB_GLOSSES). They show
  // only while the Lab's page tour plays (tour=1, which is NOT in the Lab's profile), never as first-use glosses.
  glosses: LAB_GLOSSES,
};

// Plan 016, unit L5 (section 2.2): what claims/linked.ts `linkedPieces` reads for the open flood page with the Lab as
// its companion: flood's map and edges as the host, the Lab's map under its frame name ("lab", the companion's key,
// plan 016 L3). Approved with the Lab's claims content (sheet row 13 (a), the owner 2026-12-07; unit L5m); no feature
// reads it yet.
export const FLOOD_LAB_LINKS = {
  host: { sim: FLOOD_CLAIM_MAP.sim, map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS },
  companions: [{ sim: LAB_CLAIM_MAP.sim, frame: LAB_CLAIM_MAP.sim, map: LAB_CLAIM_MAP }],
} as const;
