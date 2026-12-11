// The descriptors of evidence items (plan 010, unit C4): every one the
// extractors can emit, for every simulation, in one list. A descriptor is a
// named, deterministic predicate over a record; an extractor emits one item per
// match. Each names what the student did (design rule 4: never whether a
// set-up was good or bad), its evidence kind (E1 to E15) and the indicators an
// item of it bears on, in both frameworks. An item's `bearsOn` is always its
// descriptor's: the list below is the whole of what an item can bear on.
//
// Which simulation emits which descriptor is in `sims`. Wildfire's and flood's
// extractors live beside their adapters (apps/activity/src/sims/*/reporting/);
// what is shared lives here (runsets.ts, statements.ts, extract.ts).

import type { EvidenceItemKind, IndicatorRef } from "./frameworks";
import type { SimKey } from "./refs";

const ct = (indicator: "1.1" | "1.2" | "1.3" | "2.1" | "2.2" | "3.1" | "3.2" | "4.1" | "4.2"): IndicatorRef => ({
  framework: "critical-thinking",
  indicator,
});
const sr = (indicator: "S1" | "S2" | "S3" | "S4" | "S5" | "S6"): IndicatorRef => ({ framework: "systems-reasoning", indicator });

export interface Descriptor {
  readonly id: string;
  // One line a teacher could read.
  readonly description: string;
  readonly kind: EvidenceItemKind;
  readonly bearsOn: readonly [IndicatorRef, ...IndicatorRef[]];
  readonly sims: readonly SimKey[];
}

const W = "wildfire-model";
const F = "flooding-model";
const BOTH = [W, F] as const;
// Plan 028, unit AP2 (the owner's round-2 answers DB-2 = "no", i.e. "Apply all as they are", and DB-1 = "no", "Not yet:
// bring me a list"; docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md, docs/completion/028-DB.md): the six shared
// descriptors that fired on Evolution Readiness's test record name it too; no other descriptor does. Registering them
// weighs nothing yet: the dashboard's offerFor still refuses an Evolution Readiness offer (ER_NOT_WEIGHED), so no level
// is shown until an offer for it is built (owed). Wildfire's and flood's lists are unchanged.
// Plan 028, unit SB2 (docs/completion/028-SB2.md; the owner's round-3 answers, docs/pedagogy/review/
// answers-2026-12-11-evo-round-3/responses.json, every DB1-* row = "apply-as-it-is"; the rows as the owner saw them:
// docs/pedagogy/review/evo-round-3-2026-12-11/extra-sections.json section db1-list): the 27 listed descriptors name
// Evolution Readiness too, words and indicators unchanged (each was `BOTH` or `[F]`). The 20 that need wildfire's or
// flood's own controls or readers were not asked and still do not name it.
const E = "evolution-readiness";

export const DESCRIPTORS = [
  // ---- Runs and sets of runs, described by what differs between them --------
  {
    id: "ran-a-set-up",
    description: "Ran the simulation through to its end with a set-up of their choosing.",
    kind: "E1",
    bearsOn: [ct("1.2")],
    sims: [W, F, E],
  },
  {
    id: "ran-pair-differing-in-one-variable",
    description: "Ran two set-ups that differ in one setting (named on the item).",
    kind: "E1",
    bearsOn: [ct("1.2")],
    sims: [W, F, E],
  },
  {
    id: "ran-pair-differing-in-two-variables",
    description: "Ran two set-ups that differ in two settings together (named on the item).",
    kind: "E1",
    bearsOn: [ct("1.2"), sr("S3")],
    sims: [W, F, E],
  },
  {
    id: "ran-pair-differing-in-several-variables",
    description: "Ran two set-ups that differ in three or more settings (named on the item).",
    kind: "E1",
    bearsOn: [ct("1.2")],
    sims: [W, F, E],
  },
  {
    id: "repeated-a-set-up",
    description: "Ran the same set-up again.",
    kind: "E13",
    bearsOn: [ct("1.2")],
    sims: [W, F, E],
  },
  {
    id: "tried-same-change-under-two-circumstances",
    description: "Made the same change in one setting under two different circumstances (both named on the item).",
    kind: "E1",
    bearsOn: [ct("1.2"), sr("S2"), sr("S3")],
    sims: [W, F, E],
  },
  {
    id: "returned-to-an-earlier-set-up",
    description: "Went back to a set-up run earlier, after trying something else.",
    kind: "E13",
    bearsOn: [ct("1.2"), sr("S4")],
    sims: [W, F, E],
  },
  {
    id: "touched-materials-by-varying-a-setting",
    description: "Varied a setting about what the land is made of or holds (materials).",
    kind: "E1",
    bearsOn: [sr("S1")],
    sims: [W, F, E],
  },
  {
    id: "touched-space-by-varying-a-setting",
    description: "Varied a setting about where things are (space).",
    kind: "E1",
    bearsOn: [sr("S1")],
    sims: [W, F, E],
  },
  {
    id: "touched-time-by-varying-a-setting",
    description: "Varied a setting about how long something lasts (time).",
    kind: "E1",
    bearsOn: [sr("S1")],
    sims: [F, E],
  },
  {
    id: "varied-rain-ground-water-and-land-across-runs",
    description: "Across their runs, varied the rain, the starting water level and the land (time period's map).",
    kind: "E1",
    bearsOn: [ct("1.2"), sr("S5")],
    sims: [F],
  },
  // ---- Two cases side by side within one run (wildfire's zones) -------------
  {
    id: "ran-zones-differing-in-one-variable",
    description: "Ran one set-up whose zones differ in one setting (named on the item).",
    kind: "E15",
    bearsOn: [ct("1.2")],
    sims: [W],
  },
  {
    id: "ran-zones-differing-in-two-variables",
    description: "Ran one set-up whose zones differ in two settings together (named on the item).",
    kind: "E15",
    bearsOn: [ct("1.2"), sr("S3")],
    sims: [W],
  },
  {
    id: "ran-zones-differing-in-several-variables",
    description: "Ran one set-up whose zones differ in three or more settings (named on the item).",
    kind: "E15",
    bearsOn: [ct("1.2")],
    sims: [W],
  },
  // ---- Displays the student opened or moved ---------------------------------
  {
    id: "opened-the-graph",
    description: "Opened the graph of change over time.",
    kind: "E11",
    bearsOn: [ct("1.2"), sr("S1"), sr("S4")],
    sims: [W, F, E],
  },
  {
    id: "toggled-the-graph-range",
    description: "Switched the graph between the latest run and all the data.",
    kind: "E11",
    bearsOn: [sr("S4")],
    sims: [W],
  },
  {
    id: "opened-the-vegetation-key",
    description: "Opened the vegetation key.",
    kind: "E12",
    bearsOn: [ct("1.2")],
    sims: [W],
  },
  {
    id: "opened-a-gauge",
    description: "Opened a river gauge's chart (which gauge is named on the item).",
    kind: "E10",
    bearsOn: [ct("1.2"), sr("S1"), sr("S4")],
    sims: [F],
  },
  {
    id: "opened-a-second-gauge",
    description: "Opened the chart of a second river gauge, at another place on the river.",
    kind: "E10",
    bearsOn: [ct("1.2"), sr("S1")],
    sims: [F],
  },
  {
    id: "moved-the-time-slider",
    description: "Moved the time slider to a day of the run.",
    kind: "E11",
    bearsOn: [sr("S1"), sr("S4")],
    sims: [F],
  },
  {
    id: "paused-a-run-midway",
    description: "Paused a run before its end.",
    kind: "E11",
    bearsOn: [sr("S4")],
    sims: [F, E],
  },
  {
    id: "placed-or-removed-a-levee",
    description: "Placed or removed a levee on the river.",
    kind: "E10",
    bearsOn: [ct("1.2"), sr("S1")],
    sims: [F],
  },
  {
    id: "clicked-a-place-on-the-map",
    description: "Clicked a place on the map.",
    kind: "E10",
    bearsOn: [ct("1.2"), sr("S1")],
    sims: [F],
  },
  {
    id: "opened-the-permeability-layer",
    description: "Opened the map layer showing how much water the ground lets through.",
    kind: "E12",
    bearsOn: [ct("1.2"), sr("S1")],
    sims: [F],
  },
  {
    id: "opened-a-map-layer",
    description: "Opened a map layer (street, topographic, places or points of interest).",
    kind: "E12",
    bearsOn: [ct("1.2")],
    sims: [F],
  },
  // ---- Ideas framed with the fill-in frame (dimension from its choices) ------
  {
    id: "touched-materials-in-a-framed-idea",
    description: "Built an idea or prediction with the fill-in frame about a setting or outcome of materials.",
    kind: "E2",
    bearsOn: [sr("S1")],
    sims: [W],
  },
  {
    id: "touched-space-in-a-framed-idea",
    description: "Built an idea or prediction with the fill-in frame about a setting or outcome of space.",
    kind: "E2",
    bearsOn: [sr("S1")],
    sims: [W],
  },
  {
    id: "touched-time-in-a-framed-idea",
    description: "Built an idea or prediction with the fill-in frame about an outcome over time.",
    kind: "E2",
    bearsOn: [sr("S1")],
    sims: [W],
  },
  // ---- Statements, answers and runs tied to them ------------------------------
  // A run after a Wonder or a framed idea, and the Wonder-run-answer chain, also
  // bear on 1.1: testing a claim is asking a question of it (the owner's review of
  // rule set 1, 2026-12-02, docs/completion/C5.md).
  {
    id: "wondered-about-a-statement",
    description: "Answered a posed statement with Wonder and a prediction.",
    kind: "E3",
    bearsOn: [ct("1.1")],
    sims: [W, F, E],
  },
  {
    id: "ran-after-wondering",
    description: "Ran the simulation after wondering about a statement (the first run after it).",
    kind: "E9",
    bearsOn: [ct("1.1"), ct("1.3")],
    sims: [W, F, E],
  },
  {
    id: "ran-after-framing-an-idea",
    description: "Ran the simulation after writing an idea with the fill-in frame (the first run after it).",
    kind: "E9",
    bearsOn: [ct("1.1"), ct("1.3")],
    sims: [W, F, E],
  },
  {
    id: "cited-runs-for-a-statement",
    description: "Agreed or disagreed with a posed statement, citing a run.",
    kind: "E4",
    bearsOn: [ct("1.3")],
    sims: [W, F, E],
  },
  {
    id: "cited-run-bearing-on-claim",
    description: "Cited a run whose set-up bears on the kind of claim the statement makes.",
    kind: "E4",
    bearsOn: [ct("2.2"), ct("4.2")],
    sims: [W, F, E],
  },
  {
    id: "tested-statement-before-answering",
    description: "Wondered about a statement, ran the simulation, then agreed or disagreed with it.",
    kind: "E9",
    bearsOn: [ct("1.1"), ct("1.3"), ct("4.1")],
    sims: [W, F, E],
  },
  {
    id: "answered-competing-statements",
    description: "Answered two statements about ideas that compete with each other.",
    kind: "E3",
    bearsOn: [ct("3.1")],
    sims: [W, F, E],
  },
  {
    id: "disagreed-with-a-misconception-citing-a-run",
    description: "Disagreed with a statement of a common misconception, citing a run.",
    kind: "E4",
    bearsOn: [ct("4.2")],
    sims: [W, F, E],
  },
  {
    id: "answered-a-statement-about-model-limits",
    description: "Answered a statement about what the model leaves out or cannot show.",
    kind: "E3",
    bearsOn: [sr("S6")],
    sims: [W, F, E],
  },
  {
    id: "cited-an-earlier-run",
    description: "Cited a run that was not their latest when they answered.",
    kind: "E4",
    bearsOn: [sr("S4")],
    sims: [W, F, E],
  },
  {
    id: "cited-a-run-in-the-thinking-box",
    description: "Filled the evidence slot of their own idea with a run, where nothing asked for one.",
    kind: "E4",
    bearsOn: [ct("3.2")],
    sims: [W, F, E],
  },
  // ---- Plan 018, unit R1: the flood stance surface (design section 10) ---------
  // Added last, so the rows above keep their order wherever DESCRIPTORS is listed
  // (the owner's answer of 2026-12-05 in plan 018, "Amendment 2026-12-05 (R1
  // bail-out)": new rows only). No rule set names any of them, so each is
  // unscored; none is made from an absence (a skipped "Why?" writes nothing, so it
  // is no item; ruling S4). All four are flood's alone; what each needs from an
  // activity is in opportunity.ts, and docs/completion/018-R1.md lists where that
  // gives an indicator an opportunity it did not have (flood with statements=1 only).
  {
    // The reply's words are never read: the item rests on the reply's entry and
    // its stance, and names the statement, nothing typed. Rubric 3.2, as the
    // authored evidence matrix places a flood reason (ct-evidence.json, flood 3.2).
    id: "gave-a-reason-for-a-stance",
    description: "Wrote a reply to \"Why?\" after answering a posed statement (recorded only: the words are not read and no rule weighs the item).",
    kind: "E5",
    bearsOn: [ct("3.2")],
    sims: [F, E],
  },
  {
    // The item is stamped `cued` by the evidence request (design section 10),
    // derived by flood's extractor from the record: no entry is written for it.
    // 1.1 and 1.3 as for a run after Wonder (testing a claim asks a question of it).
    id: "ran-after-saying-not-seen-yet",
    description: "Said \"I haven't seen it yet\" about a statement a run can show, then ran the simulation to its end (the first such run after; stamped cued by the request).",
    kind: "E4",
    bearsOn: [ct("1.1"), ct("1.3")],
    sims: [F],
  },
  {
    id: "revised-a-stance-after-a-run",
    description: "Gave a different answer to a statement they had answered before, with a run completed in between (both answers named on the item).",
    kind: "E6",
    bearsOn: [ct("1.3")],
    sims: [F],
  },
  {
    id: "said-not-seen-yet-on-a-claim-no-run-can-show",
    description: "Said \"I haven't seen it yet\" about a statement whose claim no run of the model can show (a named limit of the model).",
    kind: "E3",
    bearsOn: [sr("S6")],
    sims: [F],
  },
  // ---- Plan 019, unit G2c: the linked piece (plan 016 section 2.2; O3 (iv)) -----
  // The owner, 2026-12-07, "all recommendations", item 1
  // (docs/completion/019-G2-review.md, "Owner's later answers"; Lab sheet
  // docs/pedagogy/review/lab-link-2026-12-07.md row 14 (a)). Added last, as R1's
  // were. Rubric 3.2, the row of `cited-a-run-in-the-thinking-box`; no rule set
  // names it, so it counts toward no level until the owner says. Made by the
  // shared `linkedPieceDrafts` (linked.ts) from any host's linked pieces: one
  // idea carrying attached items of a companion simulation (the mechanism) and
  // of the host (the effect it explains). Flood, with the Lab water model as its
  // companion, is the only host today; the description is the owner's words
  // verbatim (no full stop added) and names that pair.
  {
    id: "linked-mechanism-and-effect-with-evidence",
    description: "Attached evidence from the Lab water model and from the Flood Explorer to one idea, for a mechanism and the effect it explains",
    kind: "E4",
    bearsOn: [ct("3.2")],
    sims: [F],
  },
  // ---- Plan 020, unit RS3: plan 020's evidence, approved -------------------------
  // The owner's decisions review, round 2 (2026-12-09; plan 020, last section,
  // verbatim: "Decisions review: answers (untouched items = best guess)", RP-1 to
  // RP-12 untouched): every descriptor proposed on
  // docs/pedagogy/review/reporting-020-evidence-2026-12-09.md is approved with the
  // indicators the sheet proposed (`bearsOn` below is the sheet's), except RP-2
  // (`chose-a-question-to-investigate`, recorded only) and RP-6, split in two:
  // `detached-a-claim-after-new-evidence` (here, 1.3) and `detached-a-claim` (any
  // other detach, recorded only; RECORDED_DESCRIPTORS). Ids are the sheet's (RP1's
  // draft ids), the split's new one the sheet's own alternative name. Added last,
  // so every row above keeps its order. Made by the shared `notebookDrafts`
  // (notebook.ts), called by flood's extractor; rule set 3 (rules/ct-rules-3.json)
  // weighs them. No text is read by any of them.
  {
    id: "wrote-own-question",
    description: "Wrote their own question to explore on a page with no fixed question (the words are not read).",
    kind: "E5",
    bearsOn: [ct("1.1")],
    sims: [F, E],
  },
  {
    id: "wrote-a-sub-question",
    description: "Wrote a sub-question under the activity's question (the words are not read).",
    kind: "E5",
    bearsOn: [ct("1.1")],
    sims: [F, E],
  },
  {
    id: "attached-a-claim-with-evidence",
    description: "Attached one of their own claims, with its evidence, to the question or to a sub-question (target, evidence and stance named on the item).",
    kind: "E4",
    bearsOn: [ct("3.2"), ct("2.2")],
    sims: [F, E],
  },
  {
    id: "attached-a-claim-resting-on-two-or-more-pieces",
    description: "Attached one of their own claims to the question or a sub-question while it rested on two or more pieces of evidence.",
    kind: "E4",
    bearsOn: [ct("2.1")],
    sims: [F, E],
  },
  {
    // RP-6, first half: the detach with a completed run of the page, or a saved
    // item attached against the claim, between its attach and the detach.
    id: "detached-a-claim-after-new-evidence",
    description: "Took one of their own claims off the question or a sub-question after a run completed or evidence was attached against it since they attached it (facet since names which; evidenceThen none when its last evidence had been removed).",
    kind: "E6",
    bearsOn: [ct("1.3")],
    sims: [F, E],
  },
  {
    id: "made-a-claim-after-investigating",
    description: "Turned an \"I think\" of their own into an \"I claim\" (Make this a Claim) once it had evidence.",
    kind: "E6",
    bearsOn: [ct("3.2"), ct("1.3")],
    sims: [F, E],
  },
  {
    id: "marked-a-claim-still-investigating",
    description: "Turned an \"I claim\" of their own with no evidence yet into an \"I think\" (Still investigating).",
    kind: "E6",
    bearsOn: [ct("1.1")],
    sims: [F, E],
  },
  {
    id: "revised-a-claim-after-new-evidence",
    description: "Edited a claim of their own after new evidence came in since its previous version (facet after: a completed run, a piece attached).",
    kind: "E6",
    bearsOn: [ct("1.3")],
    sims: [F, E],
  },
  {
    id: "disagreed-with-a-counterclaim-citing-a-run",
    description: "Answered a counterclaim put to them in the counterclaim card by disagreeing and citing a run (facet reason: given when they wrote one).",
    kind: "E4",
    bearsOn: [ct("3.1")],
    sims: [F, E],
  },
] as const satisfies readonly Descriptor[];

export type DescriptorId = (typeof DESCRIPTORS)[number]["id"];

// Looks in DESCRIPTORS only: a rule set can name no recorded descriptor (below).
export function descriptorById(id: string): Descriptor | undefined {
  return (DESCRIPTORS as readonly Descriptor[]).find((d) => d.id === id);
}

// ---- Recorded, read by no rule (plan 010, unit C11) --------------------------
// A descriptor whose items bear on NO indicator of any framework: the item is
// recorded and shown to the teacher as written, and feeds nothing else (no
// packet, no rating, no profile entry) until a model reads it (C11.md, "The
// owner's answers to the four open points", point 2). Kept out of DESCRIPTORS
// so that every rule-facing list (the rule sets' check, the activity offers,
// the replay's descriptor table, the report file's descriptor list) is
// unchanged.
export interface RecordedDescriptor {
  readonly id: string;
  readonly description: string;
  readonly kind: EvidenceItemKind;
  readonly bearsOn: readonly [];
  readonly sims: readonly SimKey[];
  // True when its item carries the learner's words (`text`) and `beforeAnyRun`
  // (an opening answer); false when the item is described by its descriptor
  // and facets only (plan 012 G15b: the opinion answer).
  readonly asWritten: boolean;
}

export const RECORDED_DESCRIPTORS = [
  {
    id: "answered-an-opening-question",
    description: "Answered one of the opening's two questions in their own words (shown as written; no rule reads it).",
    kind: "E5",
    bearsOn: [],
    sims: BOTH,
    asWritten: true,
  },
  // Plan 012, unit G15b: the owner's ruling 10 of 2026-12-04 on the card's
  // fourth answer: "it should be recorded, since it's evidence of the student's
  // discriminating between testable claims and opinions." Made by opinion.ts.
  {
    id: "chose-the-opinion-answer",
    description:
      "Chose \"Can't test -- this statement is an opinion.\" for a statement (facet statement); facet untestableTriads names the triads of kind opinion or cannot-be-tested-here that have it as a position, none when empty (shown as chosen; no rule reads it).",
    kind: "E3",
    bearsOn: [],
    sims: BOTH,
    asWritten: false,
  },
  // Plan 020, unit RS3: the owner's decisions review, round 2 (2026-12-09), RP-2
  // and RP-6 at their best guesses (docs/pedagogy/review/reporting-020-evidence-2026-12-09.md,
  // 1b and 4a). Made by notebook.ts; described by facets only.
  {
    id: "chose-a-question-to-investigate",
    description: "Chose one of the activity questions to investigate from the list offered (facet activity; shown as chosen; no rule reads it).",
    kind: "E1",
    bearsOn: [],
    sims: [F],
    asWritten: false,
  },
  {
    // RP-6, second half: every detach that is not `detached-a-claim-after-new-evidence`.
    id: "detached-a-claim",
    description: "Took one of their own claims off the question or a sub-question with no run completed and no evidence attached against it since they attached it (facet since: new-version when a new version came between; evidenceThen none when its last evidence had been removed; shown as recorded; no rule reads it).",
    kind: "E6",
    bearsOn: [],
    sims: [F],
    asWritten: false,
  },
] as const satisfies readonly RecordedDescriptor[];

export type RecordedDescriptorId = (typeof RECORDED_DESCRIPTORS)[number]["id"];

export function recordedDescriptorById(id: string): RecordedDescriptor | undefined {
  return (RECORDED_DESCRIPTORS as readonly RecordedDescriptor[]).find((d) => d.id === id);
}

// ---- Draft, proposed for the owner (plan 020, unit RP1) -----------------------
// Descriptors of the evidence plan 020 added (the central question, sub-questions,
// claims as cards, claims attached to the question, the counterclaim card), PROPOSED
// on docs/pedagogy/review/reporting-020-evidence-2026-12-09.md and NOT APPROVED
// (plan 010, K3: the owner approves the weighing rules). An item of one is
// extracted so the dashboard can list it, but it bears on NO indicator: it is in
// no packet, gives no indicator an opportunity, and no rule set names it, so every
// rating stays exactly as rule set 2 gives it. `proposed` names the indicators the
// review sheet proposes it bear on once approved; until then nothing reads it but
// the dashboard's draft list. Kept out of DESCRIPTORS and RECORDED_DESCRIPTORS so
// that every rule-facing list (the rule sets' check, the offers' needs, the replay's
// descriptor table, the report file's descriptor list) is unchanged. An item of a
// draft descriptor carries `draft: true` (items.ts, DraftItem).
export interface DraftDescriptor {
  readonly id: string;
  readonly description: string;
  readonly kind: EvidenceItemKind;
  readonly bearsOn: readonly [];
  // What the review sheet proposes; empty when it proposes the item stay recorded only.
  readonly proposed: readonly IndicatorRef[];
  readonly sims: readonly SimKey[];
  readonly status: "draft";
}

// Plan 020, unit RS3: empty. The ten drafts RP1 entered here were answered by the
// owner's decisions review, round 2 (2026-12-09): eight moved into DESCRIPTORS
// (one of them, RP-6, split: `detached-a-claim-after-new-evidence`), and
// `chose-a-question-to-investigate` and `detached-a-claim` into
// RECORDED_DESCRIPTORS. The list, its item kind (items.ts, DraftItem) and the
// dashboard's draft section stay for the next proposal.
export const DRAFT_DESCRIPTORS = [
] as const satisfies readonly DraftDescriptor[];

export type DraftDescriptorId = (typeof DRAFT_DESCRIPTORS)[number]["id"];

export function draftDescriptorById(id: string): DraftDescriptor | undefined {
  return (DRAFT_DESCRIPTORS as readonly DraftDescriptor[]).find((d) => d.id === id);
}
