// Plan 012, units G8 and G10 (and the generated data they read): what is
// within reach of a student, and the menu of moves for one claim within reach.
// Types only (the package exports no function). The data is generated into
// ./claim-paths.ts by `node scripts/pedagogy-claims-paths-table.mjs` from the
// owner-reviewed authored files (docs/pedagogy/store/authored/dependencies-*.json,
// G4; triads-*.json, G13). The moves table (G9) is ./claim-moves.ts. The
// functions are apps/activity/src/claims/reach.ts (G8) and menu.ts (G10),
// mounted nowhere.
//
// Rules every output field keeps (plan 012, "Boundaries"; decisions D3, D4, D6):
//  - facts with reasons, never a ranking of claims or of the student. Where an
//    order is needed for stable output it is the map's own order (the claims
//    file's), or the moves table's, and the output says so in `order`;
//  - no score, level, rank, weight, threshold or verdict. Numbers are pinned by
//    apps/activity/src/claims/reach-no-score.test.ts (none today: every field
//    is an id, a closed word or a reason);
//  - a "requires" edge gates only once the owner has kept it (D4); an
//    order-only edge never gates and is reported, never blocking;
//  - nothing chooses: the menu lists options with reasons; a script or a model
//    chooses (D6). No menu item carries words shown to a student.

import type { AssistanceState, LadderRung } from "../engine";
import type { Tier } from "../actions";
import type { ClaimMapSim } from "./claim-state";

// ---- The generated paths (./claim-paths.ts) --------------------------------------------

// One authored dependency edge of G4 (ids and kinds only; no quote, no reasoning).
export interface ClaimDependencyEdge {
  readonly id: string;
  // The claim being approached.
  readonly from: string;
  readonly to: string;
  // What the far end is: a claim record, an experience or a skill of G4's
  // vocabulary (the generator refuses any other end).
  readonly toKind: "claim" | "experience" | "skill";
  readonly kind: "conceptual" | "needs-experience" | "needs-display-or-skill" | "curricular-order";
  readonly basis: "stated" | "implied-by-order" | "inferred";
  readonly strength: "requires" | "order-only";
  // The drafting agent's mapping onto a statement (G4's `pushedDown`).
  readonly pushedDown: boolean;
  // Its route of an "any of" group, or null when it is not in a group.
  readonly route: { readonly group: string; readonly route: string } | null;
  // True for a `requires` edge the owner's review of G4 covers; false for an
  // order-only edge and for a `requires` edge still awaiting the owner
  // (`awaitingReview` then says why, quoting the file).
  readonly gates: boolean;
  readonly awaitingReview: string | null;
}

export interface ClaimAnyOfGroup {
  readonly id: string;
  readonly from: string;
  readonly routes: readonly string[];
}

// One sign of a triad (G13). `ref` is an approved statement id or a proposal id.
export interface ClaimTriadPosition {
  readonly ref: string;
  readonly proposed: boolean;
  readonly stance: "target" | "against" | "beside" | "untestable";
  readonly endsAt: "confirms-target" | "refutes-rival" | "cannot-be-tested";
  // Where the sign's words would come from: the statement table, an approved
  // sign wording (contracts sign-wordings.ts), or a proposal (in no table).
  readonly signWords: "table" | "sign-wording" | "proposal";
  // True when the sign's words exist in a table or an approved sign wording
  // today; false for a proposal (shown to no student until it is in a table).
  readonly wordsInTable: boolean;
}

// The triad's own `fits` data, copied as ids (the cue words that need a reader
// are not copied: they are never matched by code, G13's convention).
export interface ClaimTriadFits {
  readonly interestSettings: readonly string[];
  readonly interestWonders: readonly string[];
  readonly hasReaderWords: boolean;
  readonly holdsStatements: readonly string[];
  // The triad file's own experience names (not G4 ids; see the G10 note).
  readonly holdsExperiences: readonly string[];
  readonly notYetStatements: readonly string[];
  readonly notYetExperiences: readonly string[];
  readonly pages: readonly string[];
  // True when only a page with more settings than any page offers would do.
  readonly openExplorationOnly: boolean;
}

export interface ClaimTriad {
  readonly id: string;
  readonly target: string;
  readonly serves: readonly string[];
  readonly kind: string;
  // Units the triad needs that are not built (G15 for an untestable sign).
  readonly needs: readonly string[];
  readonly retired: boolean;
  readonly withoutTarget: boolean;
  readonly positions: readonly ClaimTriadPosition[];
  readonly fits: ClaimTriadFits;
  readonly alternativeTo: readonly string[];
}

// Plan 012 R1: one row of the triads' experience mapping (triads-<sim>.json
// `experienceMapping`, approved by the owner on 2026-12-04): a triad experience
// name and the G4 experience or skill ids it corresponds to (any one of them);
// empty when the name has no counterpart. Copied only once the mapping is approved.
export interface ClaimExperienceMapping {
  readonly name: string;
  readonly targets: readonly string[];
}

export interface ClaimPaths {
  readonly sim: ClaimMapSim;
  readonly edges: readonly ClaimDependencyEdge[];
  readonly anyOf: readonly ClaimAnyOfGroup[];
  readonly triads: readonly ClaimTriad[];
  // Claims the bank gives no triad, with G13's reason kept in the authored file.
  readonly noTriad: readonly string[];
  // The approved experience mapping (empty while it is proposed).
  readonly experienceMapping: readonly ClaimExperienceMapping[];
}

// ---- G8: what is within reach ------------------------------------------------------------

// What a G6 heading holds for the claim: pieces, an empty list (not observed),
// or "not-derivable" (G6 says the record cannot give it).
export type HeadingPresence = "pieces" | "empty" | "not-derivable";

export interface ReachEvidence {
  readonly predicted: HeadingPresence;
  readonly produced: HeadingPresence;
  readonly consulted: HeadingPresence;
  readonly stated: HeadingPresence;
}

// The far end of an edge, as the record shows it:
//  - claim: "observed" when G6 lists anything under produced or stated (the
//    owner's answer 2 on G4; a prediction alone does not count);
//  - experience or skill: "observed" when G7 lists a piece; "not-observed"
//    when G7 reads it and lists none; "cannot-observe" when G7 cannot read it
//    (with G7's reason).
export interface ReachEdgeFact {
  readonly edge: string;
  readonly to: string;
  readonly toKind: "claim" | "experience" | "skill";
  readonly strength: "requires" | "order-only";
  readonly gates: boolean;
  readonly status: "observed" | "not-observed" | "cannot-observe";
  readonly reason: string | null;
}

export interface ReachRouteFact {
  readonly route: string;
  // Every gating edge of the route (non-gating edges are under `notGating`).
  readonly edges: readonly ReachEdgeFact[];
  // Every gating edge of the route is observed.
  readonly complete: boolean;
}

export interface ReachGroupFact {
  readonly group: string;
  readonly routes: readonly ReachRouteFact[];
  // The routes that are complete (any one is enough: "any of").
  readonly completeRoutes: readonly string[];
}

// Whether the current page can reveal the claim (G3's availableOn; a
// misconception that points at a counterpart reads the counterpart's).
//  - in-full: the page offers every condition;
//  - separate-page-piece: flood, the page offers one time period of a claim
//    that varies it, so G6 lists each run here as its own piece (the owner's
//    ruling 3 on G3);
//  - in-part-only: the page offers part, missing what `missing` names;
//  - instruction-cannot-reveal: the page offers everything, but G3 records
//    that its own instruction cannot meet the conditions (plan 015 015-F1,
//    the owner's answer f4-reveal-026: ST-F-026 on a5p2);
//  - not-offered: the page is not in availableOn;
//  - cannot-show: G3 says the model cannot show the claim;
//  - no-page: no current page was given.
export interface ReachPageFact {
  readonly page: string | null;
  readonly reveals: "in-full" | "separate-page-piece" | "in-part-only" | "instruction-cannot-reveal" | "not-offered" | "cannot-show" | "no-page";
  readonly via: string | null;
  readonly missing: readonly string[];
  // The pages of availableOn that offer it in full (the map's order), so a
  // reader can see where it would be revealable.
  readonly inFullOn: readonly string[];
}

// Why a claim is not within reach. Empty for a claim within reach.
export type ReachOutReason =
  | { readonly kind: "evidenced"; readonly headings: readonly ("produced" | "stated")[] }
  | { readonly kind: "requires"; readonly edge: string; readonly to: string; readonly status: "not-observed" | "cannot-observe" }
  | { readonly kind: "any-of"; readonly group: string }
  | { readonly kind: "page"; readonly reveals: ReachPageFact["reveals"] };

export interface ClaimReachFacts {
  readonly id: string;
  readonly inReach: boolean;
  readonly evidence: ReachEvidence;
  // Gating edges with no route.
  readonly requires: readonly ReachEdgeFact[];
  readonly anyOf: readonly ReachGroupFact[];
  // Order-only edges and requires edges awaiting the owner: reported, never blocking.
  readonly notGating: readonly ReachEdgeFact[];
  readonly page: ReachPageFact;
  readonly outOfReachBecause: readonly ReachOutReason[];
}

export interface ClaimsWithinReach {
  readonly sim: ClaimMapSim;
  readonly page: string | null;
  // How `claims` and `withinReach` are ordered: the map's own order.
  readonly order: "claims-file";
  // The ids of claims within reach, in the map's order (not a ranking).
  readonly withinReach: readonly string[];
  readonly claims: readonly ClaimReachFacts[];
}

// ---- G9: the moves, typed (data in ./claim-moves.ts) --------------------------------------

export type MoveSim = ClaimMapSim | "connected-bio-spaces";
export type EvidenceHeading = "predicted" | "produced" | "consulted" | "stated";

// Who the student sees making the move.
export type MoveWho = "hazbot" | "activity" | "sibling" | "family" | "student-control";

export type MoveKind =
  | "action"
  | "ladder-rung"
  | "ladder-target"
  | "policy-row"
  | "statement-posing"
  | "elicitation"
  | "family"
  | "tour"
  | "script"
  | "opening"
  | "page-change"
  | "proposal";

// How a move can be set going today (each one, if any, is a fact of the code):
//  - rule: the engine's own policy fires it (no one chooses);
//  - proposal: an external proposal (engine/external/propose.ts; wildfire with engine=causal and model=recorded:<name>);
//  - script: an authored `.hazbot` script named in the page URL, played from page load;
//  - page-entry: played when a page is entered (the tours);
//  - debug-handle: only the page's debug handle (window.__hazbot);
//  - student: the student presses our page's control.
export type MoveChannel = "rule" | "proposal" | "script" | "page-entry" | "debug-handle" | "student";

// Page switches (URL parameters) a move needs.
export type PageSwitch = "engine=causal" | "family" | "tour=1" | "statements=1" | "opening" | "script" | "model=recorded" | "nextbutton";

export interface MoveCodeRef {
  readonly file: string;
  // A declared name in the file (const, function, interface, type), or a
  // quoted key; null for a script file, whose existence is the reference.
  readonly symbol: string | null;
}

export interface MovePages {
  readonly sim: MoveSim;
  // "every": every page of the simulation's page table.
  readonly pages: readonly string[] | "every";
}

export interface MoveEntry {
  readonly id: string;
  readonly kind: MoveKind;
  readonly who: MoveWho;
  // What it is, in plain words (for the sheet; never shown to a student).
  readonly what: string;
  // The highest tier among the actions it dispatches; null when it dispatches none.
  readonly tier: Tier | null;
  readonly actions: readonly string[];
  // The least help it gives as a ladder rung (its lowest rung), or null when it is not a rung.
  readonly rung: LadderRung | null;
  readonly channels: readonly MoveChannel[];
  // What triggers or gates it in the existing code.
  readonly trigger: string;
  readonly switches: readonly PageSwitch[];
  // Record entry kinds it writes.
  readonly writes: readonly string[];
  // The assistance state the evidence that follows it carries, or null when it stamps none (with why).
  readonly assistance: AssistanceState | null;
  readonly assistanceNote: string;
  // Words shown to the student: none, an approved statement table, the engine's authored sentences, or caller-supplied.
  // Plan 016, unit L8: "draft-rows", interface wording rows that are drafts (the owner's alone; shown only with drafts=1
  // and marked), e.g. `ask:link`'s W-LK-* rows. Type only.
  // Plan 020, unit FR2: "approved-rows", interface wording rows the owner approved (a tour caption's W-FR-* row). Type only.
  readonly words: "none" | "approved-table" | "engine-sentences" | "opening-questions" | "caller-supplied" | "draft-rows" | "approved-rows";
  readonly where: readonly MovePages[];
  // The G6 headings it aims at (a change of state toward them), or empty with `aimsAtNone`.
  readonly aimsAt: readonly EvidenceHeading[];
  readonly aimsAtNone: string | null;
  // How it is matched to a claim in G10: by the claim's own statement, by the
  // G3 items (settings, tools, displays) it draws attention to, by any claim
  // whose heading it feeds is derivable, or not at all (with `menu` saying why).
  readonly scope: "statement" | "items" | "any-claim" | "none";
  readonly reaches: readonly string[];
  readonly reachesBasis: string;
  // Whether G10 may offer it, and if not, why.
  readonly menu: { readonly offered: true } | { readonly offered: false; readonly why: string };
  readonly limits: readonly string[];
  readonly code: readonly MoveCodeRef[];
}

// A move the plan anticipates that is not built (listed apart, never mixed in).
export interface MoveNotBuilt {
  readonly id: string;
  readonly unit: string;
  readonly what: string;
  readonly aimsAt: readonly EvidenceHeading[];
  readonly why: string;
}

// Concord's fourteen kinds of teacher move (docs/pedagogy/store/teacher-guidance.json `moves`), mapped onto the moves.
export interface ConcordMoveMapping {
  readonly concord: string;
  readonly moves: readonly string[];
  // Set when the avatar cannot make it (whole-class, teacher-facing), with why.
  readonly avatarCannot: string | null;
  readonly note: string;
}

// ---- G10: the transition menu ------------------------------------------------------------

// What the student has shown interest in (G13's `fits.interest.detectable`):
// settings varied (setting ids) and statements wondered about (statement ids).
export interface MenuInterest {
  readonly settings?: readonly string[];
  readonly statements?: readonly string[];
}

// Why a menu item cannot be used now (each a fact; none is a judgement).
export type MenuNotNow =
  | { readonly kind: "page"; readonly page: string | null }
  | { readonly kind: "switch-off"; readonly switch: PageSwitch }
  | { readonly kind: "not-built"; readonly unit: string }
  | { readonly kind: "heading-not-derivable"; readonly heading: EvidenceHeading }
  | { readonly kind: "statement-not-on-page"; readonly statement: string; readonly page: string | null }
  // Wildfire: the statement row's own test (engine/policy/causal.ts poseableOn) does not offer it on this page.
  | { readonly kind: "statement-not-poseable"; readonly statement: string; readonly page: string | null }
  | { readonly kind: "no-chooser-channel"; readonly channels: readonly MoveChannel[] };

export interface MenuItem {
  readonly move: string;
  readonly rung: LadderRung | null;
  // The headings it would feed, with what each holds now.
  readonly feeds: readonly { readonly heading: EvidenceHeading; readonly now: HeadingPresence }[];
  // The claim's G3 items it would draw attention to (scope "items"), or the statement it poses (scope "statement").
  readonly about: readonly string[];
  // Order-only edges whose far end it addresses (an experience whose G4 affordance it reaches).
  readonly addresses: readonly string[];
  // Triads of the bank this move could put up or that use the posed statement.
  readonly triads: readonly string[];
  readonly channels: readonly MoveChannel[];
  readonly needsSwitches: readonly PageSwitch[];
  readonly notNow: readonly MenuNotNow[];
}

// Plan 012 R1: a triad experience name evaluated through the approved mapping.
export interface MenuExperienceFit {
  readonly name: string;
  // The G4 ids it maps to (any one of them).
  readonly targets: readonly string[];
  readonly status: "observed" | "not-observed";
}

// One triad of the bank that serves the claim, with how its own `fits` data
// stands against the record (no new matching rule: set membership of ids only).
export interface MenuTriadFit {
  readonly triad: string;
  readonly kind: string;
  // Interest: which of the triad's settings and wondered statements the
  // supplied interest names (empty when none was supplied).
  readonly interestSettings: readonly string[];
  readonly interestStatements: readonly string[];
  // `holds.statements` and `notYet.statements` against G6 (observed = produced or stated pieces).
  readonly holds: readonly { readonly statement: string; readonly status: "observed" | "not-observed" }[];
  readonly notYet: readonly { readonly statement: string; readonly status: "observed" | "not-observed" }[];
  // Plan 012 R1: the triad file's experience names (fits.holds.experiences,
  // fits.notYet.experiences) set against G7's facts through the approved
  // experience mapping: observed when G7 shows a piece for any target; not
  // observed when G7 reads every target and shows none.
  readonly holdsExperiences: readonly MenuExperienceFit[];
  readonly notYetExperiences: readonly MenuExperienceFit[];
  // The names that are not evaluated: no G7 facts were given to the menu, the
  // name has no mapping row (or no counterpart), or a target is one G7 cannot
  // observe and no target is observed.
  readonly experiencesNotEvaluated: readonly string[];
  readonly onPage: boolean;
  // Signs whose words are in no table today (proposals).
  readonly signsNotInTable: readonly string[];
  readonly needs: readonly string[];
  readonly openExplorationOnly: boolean;
}

export interface TransitionMenu {
  readonly sim: ClaimMapSim;
  readonly page: string | null;
  readonly claim: string;
  readonly interestSupplied: boolean;
  // How items are ordered: least help first (the move's lowest ladder rung,
  // plan G10), moves with no rung after, ties in the moves table's order. It
  // orders moves by the help they give, never by merit or by the student.
  readonly order: "least-help-then-moves-table";
  readonly items: readonly MenuItem[];
  readonly triads: readonly MenuTriadFit[];
  // Plan-anticipated moves that are not built and would serve this claim.
  readonly notBuilt: readonly { readonly id: string; readonly unit: string }[];
}
