// Plan 019, unit A1: the flood curriculum (Concord sequence 678, "GEO flood": the nine pages that embed the Flood
// Explorer, and the two that embed the Lab water model), named by the flood adapter and by the Lab adapter
// (`sims/flooding-model/adapter.ts`, `sims/lab/adapter.ts`, `curriculum`). Members are added by plan 019's units A2 to
// A7; at A1 every member is absent.
//
// Data only (tables from contracts, and from this folder: the gloss, resource and situations tables unit A7 moved here):
// everything under sims/ may import this file, so it imports nothing from features/, realisers/, actions/dispatcher or
// the stage (actions/import-graph.test.ts, "nothing under sims/ realises an action"). One code module is named: the
// ladder member's target table, engine/ladder/flood-targets.ts, which imports contracts and types only.
import {
  FLOOD_AFFORDANCES,
  FLOOD_COMPANION_WORDS,
  FLOOD_CLAIM_AFFORDANCES,
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  FLOOD_OPENING,
  FLOOD_PAGE_IDS,
  FLOOD_QUESTION_OPEN_PAGES,
  FLOOD_QUESTION_PAGES,
  FLOOD_QUESTION_VARIABLES,
  FLOOD_QUESTION_WORDS,
  FLOOD_QUESTIONS,
  FLOOD_RULE_CHANNEL_MOVES,
  FLOOD_RULE_MOVES,
  FLOOD_SIGN_WORDINGS,
  FLOOD_STATEMENT_IDS,
  FLOOD_STATEMENTS,
  FLOOD_SCAFFOLD_WORDS,
  FLOOD_STARTER_WORDS,
  FLOOD_TRIADS,
  type Curriculum,
  type StarterWording,
  // Plan 030, unit U11.
  INTRO_TRIADS,
} from "@hazbot/contracts";
import { FLOOD_LADDER_CEILING, FLOOD_LADDER_TARGET_TABLE } from "../../engine/ladder/flood-targets";
import { FLOOD_GLOSSES, type GlossSpec } from "./glosses";
import { FLOOD_RESOURCES, type ResourceOffer } from "./resources";
import { FLOOD_SCAFFOLD_DEFAULTS, FLOOD_SITUATION_ROWS, type FloodScaffoldDecisions, type FloodSituationRow } from "./situations";
import type { OpenPagesMember } from "../open-pages";
import { FLOOD_OPEN_PAGES } from "./open-pages";
import { FLOOD_CONTEXT } from "./context";

// Plan 019, unit A7: the types of the members whose types live in the app (contracts CurriculumParts).
export interface FloodCurriculumParts {
  readonly glosses: readonly GlossSpec[];
  readonly resources: readonly ResourceOffer[];
  readonly ladder: { readonly targets: typeof FLOOD_LADDER_TARGET_TABLE; readonly ceiling: typeof FLOOD_LADDER_CEILING };
  readonly situations: { readonly defaults: FloodScaffoldDecisions; readonly rows: readonly FloodSituationRow[] };
  // Plan 019, unit F5: the open page's maps and the curriculum pages that use each (./open-pages.ts).
  readonly openPages: OpenPagesMember;
  readonly starters: StarterWording;
  readonly reporting: unknown;
}

export const FLOOD_CURRICULUM_ID = "geo-flood-678";

// K12 (plan 019, unit F6; OD10, proceeding on the best guess): the order of the nine flood pages "Next page" follows:
// Concord's own (sequence 678; the same order as contracts' FLOOD_PAGE_IDS, checked in features/page-change-flood.test.ts).
// The open page is not in it, so it has no control. Read only with `nextpage=1` (features/page-change.ts), off by
// default until DF3; the button's words are the existing, unreviewed PAGE_CHANGE_WORDS (the owner's: OD10).
// Plan 020, unit PA3: a4p7 and a5p4 are retired into a4p5 and a5p5 (contracts FLOOD_RETIRED_PAGES), so the order is the
// seven pages served (contracts FLOOD_LIVE_PAGE_IDS, pages.json). Was the nine of Concord's sequence.
export const FLOOD_PAGE_ORDER = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5"] as const;

export const floodCurriculum: Curriculum<FloodCurriculumParts> = {
  id: FLOOD_CURRICULUM_ID,
  title: "GEO flood (Concord sequence 678)",
  // K1 (unit A2): the nine pages that embed the Flood Explorer. The Lab model's two pages are not among them yet
  // (plan 016 L5), so this curriculum does not reach the Lab model (curricula/index.ts `reaches`).
  // Plan 020, unit PA3: kept as the nine ids a flood RECORD may carry (FLOOD_PAGE_IDS), so the claims reader
  // (claims/runs.ts readRecord) still reads a record written on a retired page (a4p7, a5p4) as that page, unchanged.
  // The pages served are `pageOrder` (seven, FLOOD_LIVE_PAGE_IDS) and the adapter's list; FLOOD_RETIRED_PAGES maps a
  // retired id to the page that now serves it. Rejected: the seven here (an old record's retired-page runs would fall
  // into pagesNotInTable and stop being read).
  pages: { ids: FLOOD_PAGE_IDS },
  // K2 (unit A3): the approved statements (contracts' generated tables, unchanged) and the sign wordings.
  statements: { table: FLOOD_STATEMENTS, ids: FLOOD_STATEMENT_IDS, signWordings: FLOOD_SIGN_WORDINGS },
  // K3 (unit A4): the triad bank (contracts' generated FLOOD_TRIADS, unchanged).
  triads: FLOOD_TRIADS,
  // K5 (unit A5): the interface wording rows (contracts' generated FLOOD_SCAFFOLD_WORDS, all 88, unchanged). The rows
  // that name no simulation are also the common table (COMMON_SCAFFOLD_WORDS), read after a curriculum's own.
  wording: FLOOD_SCAFFOLD_WORDS,
  // K6 (unit F1): the words of the sentence starter, rows W-ST-* (contracts' generated FLOOD_STARTER_WORDS, from the
  // authored flood wording document's `starters`), all draft: the owner's alone (OD3).
  starters: { prefix: "W-ST-", rows: FLOOD_STARTER_WORDS },
  // K7 to K10 (unit A7): the gloss table, the resource table, the wordless ladder's targets and ceiling (engine/ladder/
  // flood-targets.ts, unchanged), and the situations table's parameters (the owner's D3 to D10 defaults) and rows. The
  // gloss, resource and situations tables were moved verbatim into this folder from features/glosses.ts,
  // features/resources.ts and engine/external/flood-situations.ts, which re-export them.
  glosses: FLOOD_GLOSSES,
  resources: FLOOD_RESOURCES,
  ladder: { targets: FLOOD_LADDER_TARGET_TABLE, ceiling: FLOOD_LADDER_CEILING },
  situations: { defaults: FLOOD_SCAFFOLD_DEFAULTS, rows: FLOOD_SITUATION_ROWS },
  // K4 (unit A2 for the affordance tours; unit A3 for the claims machinery, read with the "flood-fold" set, and the
  // situations table's rule moves, plan 018 S1).
  claims: {
    map: FLOOD_CLAIM_MAP,
    paths: FLOOD_CLAIM_PATHS,
    affordances: FLOOD_AFFORDANCES,
    claimAffordances: FLOOD_CLAIM_AFFORDANCES,
    reading: "flood-fold",
    ruleMoves: FLOOD_RULE_MOVES,
    ruleChannelMoves: FLOOD_RULE_CHANNEL_MOVES,
  },
  // K13 (plan 019, unit F5; OD2, confirmed in 6a): the open page -> the curriculum pages that use each map, from
  // pages.json's `preset` (past a1p7, a2p1, a2p6; present a3p4, a4p5, a5p2; future a5p5 (PA3); checked against
  // pages.json in features/open-statements.test.ts). Read only with open-statements=1 (features/open-statements.ts).
  openPages: FLOOD_OPEN_PAGES,
  // K11 (unit A2): contracts' FLOOD_OPENING, unchanged (page a1p7; its captions and questions are the owner's).
  opening: FLOOD_OPENING,
  // K12 (plan 019, unit F6; OD10): Concord's order, above.
  pageOrder: FLOOD_PAGE_ORDER,
  // K15 (plan 016, unit L2; 6b.2 Addition 2): the open flood page hosts the Lab water model, each of its two setups its
  // own tab (owner answers O4: the open page only; O5: each setup its own companion choice). The tab row's words are
  // contracts' generated FLOOD_COMPANION_WORDS (rows W-CO-*, all draft: OL4, the owner's alone).
  companions: {
    pages: { open: [{ sim: "lab", page: "a2p5" }, { sim: "lab", page: "a3p2" }] },
    wording: { prefix: "W-CO-", rows: FLOOD_COMPANION_WORDS },
  },
  // K16 (plan 020, unit CQ1; the owner's Q-A1, "one per activity"): the five approved central questions, every page's
  // activity and the open page (contracts' generated FLOOD_QUESTIONS, FLOOD_QUESTION_PAGES, FLOOD_QUESTION_OPEN_PAGES,
  // from docs/pedagogy/store/authored/questions-flood.json by scripts/pedagogy-questions.mjs), and the open page's
  // control words (FLOOD_QUESTION_WORDS, rows W-CQ-*). Read only with question=1 (features/question.ts). Plan 021, unit
  // OX3: `variables`, the PROPOSED keyword table that pre-selects the variable chips under a written question.
  questions: { rows: FLOOD_QUESTIONS, pages: FLOOD_QUESTION_PAGES, open: FLOOD_QUESTION_OPEN_PAGES, wording: { prefix: "W-CQ-", rows: FLOOD_QUESTION_WORDS }, variables: FLOOD_QUESTION_VARIABLES },
  // K17 (plan 020, unit CX1): the context slides (./context.ts), shown only with context=1 (features/context.ts). Every
  // slide word is a draft row (W-CX-*), shown only with drafts=1; the questions are the approved central questions.
  context: FLOOD_CONTEXT,
  // K18 (plan 030, unit U11; docs/plans/2026-12-10-030-intro-triads-investigation.md B5): the intro triads, generated
  // from docs/pedagogy/store/authored/intro-triads.json (the owner's sheet is docs/pedagogy/review/intro-triads.md).
  // Plan 030 round 2 (docs/completion/030-R2.md): IF-1, IF-2 and IF-3 are WITHDRAWN (not achievable, rule IT13; IF-2 and
  // IF-3 also past the intro scope), and no achievable row exists among the approved statements on flood's first two
  // model pages, so this list is EMPTY and intro=1 is refused on flood ("no intro triads (K18)"). Kept as the member
  // so that a row the owner approves later needs only the authored file and the generator. Read only with intro=1 (in
  // flood's defaults profile since plan 030 EA; intro=0 turns it off) and, while PROPOSED, drafts=1 (features/engine.ts mountIntroPresenter).
  introTriads: INTRO_TRIADS.filter((r) => r.curriculum === "geo-flood-678"),
};
