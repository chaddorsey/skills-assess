// Plan 019, unit A1 (section 3, "The generalized API"): what a CURRICULUM supplies. A simulation is not a curriculum:
// the Lab water model is a second simulation inside flood's curriculum (sequence 678), and a new curriculum could reuse
// the Flood Explorer with other pages and statements. So the simulation's adapter (`SimAdapter`, ./sim.ts) names one
// curriculum (`adapter.curriculum`), and the curriculum carries the authored content every common feature reads.
//
// Every member is optional (plan 004 K7: absent, not stubbed): a feature whose member is absent is off on that page,
// with a stated reason. A present member of the wrong shape is a stated start-up error naming the curriculum and the
// member (apps/activity/src/curricula/parts.ts `curriculumParts`, written as sim-host's `bridgeParts` is).
//
// Contracts holds types and constant tables only (K4). A member whose content type lives in the app is left open here
// through `CurriculumParts`, as `SimParts` leaves the adapter's app-typed members open; each curriculum narrows it.
//
// The checklist for an N-th curriculum is plan 019 section 3.3 (K1 to K14); the member names below follow it.

import type { OpeningContent } from "./opening";
import type { CurriculumContext } from "./context";
import type { AffordanceEntry, ClaimAffordances } from "./claims/claim-affordance";
import type { ClaimMap } from "./claims/claim-state";
import type { ClaimPaths, MoveEntry } from "./claims/claim-reach";
import type { TriadRow } from "./statements/triads";
import type { IntroTriadRow } from "./statements/intro-triads";
import type { ScaffoldWordRow } from "./statements/scaffold-wording-flood";
import type { StatementResponse } from "./engine";
import type { CentralQuestionRow } from "./statements/questions-flood";
import type { ProposedCentralQuestionRow } from "./statements/questions-evo";
import type { QuestionVariablesTable } from "./statements/question-variables-flood";

// K4: the claims map and everything the claims machinery reads with it (apps/activity/src/claims/).
export interface CurriculumClaims {
  readonly map: ClaimMap;
  readonly paths: ClaimPaths;
  // The affordances (settings, tools, displays) the reveal conditions name, with their wordless tours (G14).
  readonly affordances: readonly AffordanceEntry[];
  // Per claim, the affordances its path needs.
  readonly claimAffordances: readonly ClaimAffordances[];
  // Plan 019, unit A3: which of the claims machinery's reading sets reads this map's settings, tools, displays and
  // experiences from the record (apps/activity/src/claims/curriculum.ts, `CLAIMS_READINGS`): "wildfire-fold" (zones,
  // fire lines, helitack, the engine's facts) or "flood-fold" (page settings, levees, flood's consulted fold). A new
  // curriculum names one, or adds its own set there.
  readonly reading: string;
  // Plan 019, unit A3: the engine whose policy poses this curriculum's statements ("causal", wildfire's; the adapter
  // names the same engine). Absent: the chooser is external (plan 014) or the situations table (plan 018 S1).
  readonly engine?: string;
  // Plan 019, unit A3: the rule moves a chooser without the causal engine adds to the moves table (flood's situations
  // table, plan 018 S1), and the moves that gain its rule channel. Absent: no such rules.
  readonly ruleMoves?: readonly MoveEntry[];
  readonly ruleChannelMoves?: readonly string[];
}

// K2: the approved statements, as the common features read them (id and the pages each may be posed on).
export interface CurriculumStatement {
  readonly id: string;
  // The approved words (plan 019 A4: the statement card shows them).
  readonly words: string;
  readonly pages: readonly string[];
  readonly responses?: readonly StatementResponse[];
}

export interface CurriculumStatements {
  readonly table: readonly CurriculumStatement[];
  readonly ids: readonly string[];
  // The sign wordings (statement id -> the words a sibling holds).
  readonly signWordings: { readonly [statementId: string]: string };
  // Plan 028, unit FX (the owner's D-fix-triads, 2026-12-10): the table the statement card and the triad poser read
  // with triads=1 (a triad's signs and target are found in it). Absent (flood, the Lab face): flood's
  // FLOOD_TRIAD_STATEMENTS, exactly as before. Evolution Readiness sets its own statements.
  // Each row carries its node kind (the triad poser reads it).
  readonly triadTable?: readonly (CurriculumStatement & { readonly nodeKind: string })[];
}

// K1: the curriculum's pages (ids in the curriculum's order).
export interface CurriculumPages {
  readonly ids: readonly string[];
}

// K6 (plan 019, unit F1): the words of a simulation's sentence starter, as wording rows with status (scaffold-words'
// rules: a draft shows only with drafts=1, marked). Rows are found by id: `<prefix>variable-<id>`, `<prefix>outcome-<id>`
// and `<prefix>direction-<id>` for each id of the simulation's starterVocabulary, and the box's own lines
// `<prefix>legend`, `<prefix>choose`, `<prefix>slot-variable`, `<prefix>slot-outcome`, `<prefix>slot-direction` and
// `<prefix>sentence` (whose text holds {variable}, {outcome} and {direction}).
export interface StarterWording {
  readonly prefix: string;
  readonly rows: readonly ScaffoldWordRow[];
}

// K15 (plan 016, unit L2; section 6b.2 Addition 2, owner decision OL2): a page that hosts a second simulation beside its
// own, as tabs within one stage (owner answers O2, O4, O5). One companion is a simulation key and one of that
// simulation's pages (its setup); a host page offers its companions in tab order. Read by the one common feature
// apps/activity/src/features/companion.ts, which can host any simulation in any other simulation's page.
export interface CurriculumCompanion {
  readonly sim: string;
  readonly page: string;
}
// `pages`: the plan's map, host page id -> the companions that page offers. `wording`: the tab row's words, as K6's
// starters carry theirs (a prefix and the rows): `<prefix>tab-<host simulation key>` (the host's tab),
// `<prefix>tab-<sim>-<page>` (each companion's tab) and `<prefix>running` (the reason a tab is disabled while the
// visible model runs). Plan 016 6b.2 names only the map; the words travel with it because the curriculum's K5 table is
// the generated 88-row flood table, which this member does not change (docs/completion/016-L2.md says why).
export interface CurriculumCompanions {
  readonly pages: { readonly [hostPageId: string]: readonly CurriculumCompanion[] };
  readonly wording: StarterWording;
}

// K16 (plan 020, unit CQ1; the owner's Q-A1: "one per activity"): the curriculum's central questions. `rows`: one
// approved question per activity (id, activity, the approved words, the activity's pages). `pages`: every curriculum page
// -> its activity, so a page knows its activity's question. `open`: the pages with no fixed question, where the student
// writes one (the default; the owner, 2026-12-08) or chooses one of `rows`. `wording`: the words of those controls, as
// K15 carries its tab row's (`<prefix>write`, `<prefix>choose-link`, `<prefix>save`, `<prefix>change`). Read by the one
// common feature apps/activity/src/features/question.ts (question=1). A curriculum without it shows no question.
// Plan 031, unit W1 (docs/completion/031-W.md): a row may be PROPOSED (wildfire's drafted question, contracts
// questions-wildfire.ts): the question feature shows a proposed row only with drafts=1, marked as a draft
// (apps/activity/src/features/question-switch.ts `questionPlace`), and a context deck's question card likewise
// (features/context.ts). Was `readonly CentralQuestionRow[]` (approved rows only).
export type CurriculumQuestionRow = CentralQuestionRow | ProposedCentralQuestionRow;
export interface CurriculumQuestions {
  readonly rows: readonly CurriculumQuestionRow[];
  readonly pages: { readonly [pageId: string]: string };
  readonly open: readonly string[];
  readonly wording: StarterWording;
  // Plan 021, unit OX3 (OX-D4 (b)): on an open page, after the student writes a question, a row of variable chips
  // (`<prefix>vars-prompt`, `<prefix>vars-<id>` for each id of `variables.variables`, `<prefix>vars-save`), pre-selected
  // by this keyword table; the confirmed set is the `question-set` entry's optional `variables`. Absent: no chips.
  readonly variables?: QuestionVariablesTable;
}

// The members whose types live outside contracts. A curriculum narrows them; the defaults leave them open.
export interface CurriculumParts {
  readonly glosses: unknown;
  readonly resources: unknown;
  readonly ladder: unknown;
  readonly situations: unknown;
  readonly openPages: unknown;
  readonly starters: unknown;
  readonly reporting: unknown;
}

export interface Curriculum<T extends CurriculumParts = CurriculumParts> {
  // The curriculum's id: a name and Concord's sequence number (`wildfire-830`, `geo-flood-678`, `connected-bio-573`).
  readonly id: string;
  readonly title: string;
  // K1
  readonly pages?: CurriculumPages;
  // K2
  readonly statements?: CurriculumStatements;
  // K3
  readonly triads?: readonly TriadRow[];
  // K4
  readonly claims?: CurriculumClaims;
  // K5: the curriculum's interface wording rows (with status); the common table is read after it.
  readonly wording?: readonly ScaffoldWordRow[];
  // K6
  readonly starters?: T["starters"];
  // K7
  readonly glosses?: T["glosses"];
  // K8
  readonly resources?: T["resources"];
  // K9
  readonly ladder?: T["ladder"];
  // K10
  readonly situations?: T["situations"];
  // K11
  readonly opening?: OpeningContent;
  // K12: the page order "Next page" follows.
  readonly pageOrder?: readonly string[];
  // K13
  readonly openPages?: T["openPages"];
  // K14
  readonly reporting?: T["reporting"];
  // K15 (plan 016, unit L2): the companions a page hosts.
  readonly companions?: CurriculumCompanions;
  // K16 (plan 020, unit CQ1): the central questions, one per activity.
  readonly questions?: CurriculumQuestions;
  // K17 (plan 020, unit CX1): the context slides (contracts context.ts): activity decks, page cards, the open deck.
  readonly context?: CurriculumContext;
  // K18 (plan 030, unit U1; docs/plans/2026-12-10-030-intro-triads-investigation.md B2): the intro triads, a class of
  // their own (contracts statements/intro-triads.ts), posed once per activity, only on the curriculum's first two model
  // pages (its page order; plan 030 round 2's scope, apps/activity/src/evidence/intro-sequence.ts
  // INTRO_SCOPE_MODEL_PAGES), after the student's runs and a saved run (plan 030 B3; features/intro-sequence.ts, only
  // with intro=1). A member, not a field
  // of `statements` or `triads` (B2's rejected R4), so a curriculum can list it in `drafts`. Absent: no intro triad.
  readonly introTriads?: readonly IntroTriadRow[];
  // Plan 016, unit L5: the members whose content is PROPOSED, NOT APPROVED (the owner's to approve: a statement's pages,
  // triads, reveal entries, experiences and edges). A feature that would show any of them to a student mounts only with
  // `drafts=1` (apps/activity/src/features/scaffold-words.ts `draftsOn`), and otherwise refuses with a stated reason
  // (`draftMembersRefusal`, the same file). Not a member (not in CURRICULUM_MEMBERS): it describes members, so the
  // capability table is unchanged by it. Absent: every member is approved content.
  // Plan 016, unit L5m: an entry may also name one field of the claims member (`CurriculumDraftPart`), when the owner
  // has approved the member but not that field (the Lab face: its map and paths approved 2026-12-07; its affordances,
  // claimAffordances (unit L7's tours sheet) and ruleMoves (unit L8) still proposed).
  readonly drafts?: readonly CurriculumDraft[];
  // Plan 019, unit G2b: the curriculum's own variants of COMMON wording rows (common row id -> a row of `rows`), for a
  // common row whose words do not fit this curriculum (wildfire: W15's "day {d}" where a run counts hours). A variant
  // is shown only when its status allows (apps/activity/src/features/scaffold-words.ts `scaffoldWordingVariant`), and
  // otherwise the common row is, unchanged. Not a member (not in CURRICULUM_MEMBERS): it refines K5 `wording`, so the
  // capability table is unchanged by it. Absent: the common rows only.
  readonly wordingVariants?: { readonly rows: readonly ScaffoldWordRow[]; readonly of: Readonly<Record<string, string>> };
  // Plan 030, Part C, unit C-U1 (docs/plans/2026-12-10-030-intro-triads-investigation.md, "Owner's answers on the arc":
  // C-stages yes, C-wildfire one-each): where the arc's stages fall on this curriculum's page list (its K12 `pageOrder`),
  // counted from 1: model pages 1..introPages are stage 1 (intro triads), up to adaptUntilPage stage 2 (adapt a given
  // claim), later pages stage 3 (write one's own). Read only by apps/activity/src/evidence/arc-stages.ts `stageOf`, and
  // only with intro=1. Not a member (not in CURRICULUM_MEMBERS): it describes the page list, so the capability table is
  // unchanged by it. Absent: the default (2, 4).
  readonly arcStages?: {
    readonly introPages: number;
    readonly adaptUntilPage: number;
    // Plan 030 BR (the owner's C-lab-pages = stage-2, plan 030 "Owner's answers on Part C's seven choices"): pages of
    // this curriculum that the page list does not hold, each counted with the listed page that follows it in the
    // sequence (its place). The Lab face: a2p5 with a2p6, a3p2 with a3p4. Absent: a page off the list has no stage.
    readonly places?: Readonly<Record<string, string>>;
  };
  // Plan 028, unit OG (plan 028 section 10: "Fix what's needed to show glosses."): glosses anchored BY TERM in the text
  // the page renders, beside K7's glosses anchored by a simulation control at a student event. Read by
  // apps/activity/src/features/vocabulary.ts under the same `glosses=1` switch. Not a member (not in
  // CURRICULUM_MEMBERS): it refines K7 `glosses`, so the capability table is unchanged by it. Absent (wildfire, flood,
  // Connected Bio, the Lab): no term is glossed in text.
  readonly vocabulary?: readonly VocabularyGloss[];
}

// Plan 028, unit OG: one vocabulary gloss. `forms`: the whole words matched, any case (the term and the forms the
// generator derives: scripts/pedagogy-glosses.mjs `evoVocabForms`). `text` and `status` are the authored store's, as a
// central question row carries its own (CentralQuestionRow): only an "approved" gloss is ever shown.
export interface VocabularyGloss {
  readonly id: string;
  readonly term: string;
  readonly forms: readonly string[];
  readonly text: string;
  readonly status: "approved" | "draft";
}

// Plan 016, unit L5m: the fields of the claims member that may be proposed while the member itself is approved.
export type CurriculumDraftPart = "claims.affordances" | "claims.claimAffordances" | "claims.ruleMoves";
// What `Curriculum.drafts` lists: a whole member, or one field of the claims member.
export type CurriculumDraft = CurriculumMember | CurriculumDraftPart;

// The member names, in the checklist's order (K1 to K14; K15 `companions`, plan 016 unit L2; K16 `questions`, plan 020 unit CQ1; K17 `context`, plan 020 unit CX1; K18 `introTriads`, plan 030 unit U1, last). `curriculumParts` checks each one present.
export const CURRICULUM_MEMBERS = [
  "pages",
  "statements",
  "triads",
  "claims",
  "wording",
  "starters",
  "glosses",
  "resources",
  "ladder",
  "situations",
  "opening",
  "pageOrder",
  "openPages",
  "reporting",
  "companions",
  // Plan 020, unit CQ1: K16, the central questions.
  "questions",
  // Plan 020, unit CX1: K17, the context slides.
  "context",
  // Plan 030, unit U1: K18, the intro triads.
  "introTriads",
] as const;
export type CurriculumMember = (typeof CURRICULUM_MEMBERS)[number];
