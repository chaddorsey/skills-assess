// The evidence record (R26, K7): one append-only, gap-free sequence joining
// what the student did, every action taken toward the student, and the rung.
// It is the dispatcher's only log.

import type { Action, Presenter, RejectionCode, Source } from "./actions";
import type {
  Actor,
  AssistanceState,
  Certainty,
  ElicitationFormat,
  ElicitationResponse,
  EngineTargetId,
  EvidenceRef,
  FloodIdeaTargetId,
  FloodLadderTargetId,
  LabLadderTargetId,
  IdeaSource,
  IdeaTargetId,
  IntentName,
  LadderRung,
  StatementPrediction,
  StatementResponse,
  ThinkingBox,
  ThinkingFrame,
  UptakeOutcome,
} from "./engine";
import type { IdeaId, SiblingId } from "./family";
import type { OpeningForm, OpeningId, OpeningQuestionId } from "./opening";
import type { ContextTrigger } from "./context";
import type { SimRunCore } from "./sim";
import type { LabReadPoint, LabStateRead } from "./sims/lab-facts";

export const EVIDENCE_KINDS = [
  "session",
  "student-event",
  "action-dispatched",
  "action-rejected",
  "action-expired",
  "hold-released",
  "hold-expired",
  "rung",
  "abandoned",
  // Added by the pedagogical engine plan (KE4).
  "thinking",
  "elicitation",
  "support",
  "uptake",
  // Added by Unit E7 (plan amendment 33).
  "intent-refused",
  // Added by plan 008, unit A3 (amendment 7).
  "sign-pick",
  // Added by plan 007, unit T2 (amendment 9).
  "statement",
  // Added by plan 011, unit F7 (decision D8). Placed before `opening`, not
  // after it: `opening` was then the last kind, as plan 010's own test
  // (apps/activity/src/evidence/opening.test.ts) pinned it, so the one pinned
  // test D8 lets this unit change (engine.test.ts) changes only its count.
  // The merge of branches `saved-runs` and `claims-map` (2026-12-04,
  // docs/completion/MERGE-005-012.md) kept each branch's appended kinds in
  // their own order, claims-map's first: `opening` is now 18th of 22 and
  // `replay` last; the "opening last" pins became `indexOf("opening") === 17`.
  "time-course",
  // Added by plan 010, unit C11 (the owner's Q6: "Its own kind, yes").
  "opening",
  // Added by plan 031, unit Q (Q1): a page tour showed words beside a control it rang (TourWordsEntry). Placed right
  // after `opening` and before `saved`, the one place no test pins as adjacent: `opening` stays eighteenth, the run
  // from `attachment` to `question-set` and from `question-set` to `note` is unbroken, and `rationale` stays last.
  "tour-words",
  // Added with the owl (docs/completion/034-OWL.md): the student's response to a question the owl held. Placed right
  // after `tour-words` (twentieth) and before `saved`: every later pin is relative (storyboard after attachment, replay
  // after storyboard, cmm-turn after replay, question-set after cmm-turn, the run to `note`, `rationale` last), so this
  // place breaks none of them, and `tour-words` stays right after `opening`.
  "owl-response",
  // Added by plan 005, unit V1 (K3; owner's answer B1).
  "saved",
  "unsaved",
  "attachment",
  // Added by plan 025, unit SB-R (round 5, SB-record): one edit op of the storyboard. Placed after `attachment` and
  // before `replay`, so `opening` stays eighteenth, `cmm-turn` right after `replay`, the run from `question-set` to
  // `note` unbroken, and `rationale` last.
  "storyboard",
  // Added by plan 005, unit V8 (K3, K13; owner's answer B1).
  "replay",
  // Added by plan 024, unit CM1 (CM-D8): one turn of a "Change my mind" session. Placed after `replay` and before
  // `question-set`, so the run from `question-set` to `note` (question-set, claim-attached, claim-detached,
  // sub-question, context, note) is unbroken, `note` stays just before `rationale`, and `rationale` last.
  "cmm-turn",
  // Added by plan 020, unit CQ1 (the central question): placed before
  // `note`, so `note` stays just before `rationale` and `rationale` last.
  "question-set",
  // Added by plan 020, unit CL1 (claims as cards): placed after
  // `question-set`, before `context` and `note`, so `context` stays just
  // before `note`, `note` just before `rationale`, and `rationale` last.
  "claim-attached",
  "claim-detached",
  "sub-question",
  // Added by plan 020, unit CX1 (the context slides, features/context.ts): placed after `question-set` and before
  // `note`, so `note` stays just before `rationale`, which stays last (evidence/note.test.ts pins both).
  "context",
  // Added by plan 019, unit N1 (the owner's notes on run cards): placed
  // before `rationale`, which stays last as plan 019 section 6b requires.
  "note",
  // Added by plan 018, unit I1 (technical decision TD3): a reply to "Why?".
  "rationale",
] as const;
export type EvidenceKind = (typeof EVIDENCE_KINDS)[number];

// One event from the simulation's log stream, as the LARA host delivers it:
// the simulation's `{action, data}` renamed to `name`, stamped on arrival.
export interface StreamEvent {
  readonly name: string;
  readonly data: unknown;
  readonly at: number;
}

interface EntryBase {
  // Gap-free, starting at 1, continuing across reloads and rung changes.
  readonly seq: number;
  // Milliseconds since the epoch, stamped when appended.
  readonly at: number;
  // The rung id current when appended; null before the first rung is entered.
  readonly rung: string | null;
}

export interface SessionEntry extends EntryBase {
  readonly kind: "session";
  readonly sessionId: string;
  // False when browser storage was unavailable and the record is in memory only.
  readonly persisted: boolean;
  // The simulation's key (`upstream.lock.json`), present only for a simulation
  // other than the default (plan 004, K8): absence means wildfire-model, so
  // wildfire's session entries keep their bytes.
  readonly sim?: string;
}
// The help a student-authored entry was produced under (plan KE4, REQ §4.1).
// `supportSeq` is the `support` entry that set `assistance`; null when no
// support did (always null for `unaided`). There is no "not observed" value:
// that is the absence of an entry.
export interface AssistanceStamp {
  readonly assistance: AssistanceState;
  readonly supportSeq: number | null;
}

// The kind is historical: the entry is one event of the simulation's stream,
// and since KE4 `actor` says who caused it. The simulation logs a panel that
// Hazbot opened exactly as if the student had opened it, so the record
// attributes such an event from an expected echo (EvidenceRecord.expectEcho);
// `causeSeq` is then the `action-dispatched` entry that caused it, and is
// null for anything the student did.
//
// Entries written before KE4 lack `actor`, `causeSeq`, `assistance` and
// `supportSeq`; they are read as student / null / unaided / null (see
// upgradeEntry in apps/activity/src/evidence/upgrade.ts).
//
// Plan 016, unit L3 (section 3.4; 6b.3 L3): a page may host a second
// simulation beside its own (a companion, K15). The companion's events enter
// the page's ONE record as `student-event` entries carrying `frame`, the
// companion simulation's key (`"lab"`). Absence means the page's own
// simulation, so every entry written before L3 keeps its bytes (the pattern
// of `session.sim`); `frame` is omitted, never undefined, when not given.
// The record also writes ONE event of the page's own, not of any simulation's
// stream: `ModelShown` (MODEL_SHOWN_EVENT), the student's press of a model's
// tab, with data `{from, to}` and `frame` = the model now shown (absent when
// it is the page's own). So the kind's older wording, "one event of the
// simulation's stream", now reads "one event of a simulation's stream, or the
// page's `ModelShown`". No new kind (section 3.4: rejected `view`).
export interface StudentEventEntry extends EntryBase, AssistanceStamp {
  readonly kind: "student-event";
  readonly name: string;
  readonly data: unknown;
  // Plan 016, L3: the companion simulation's key; absent for the page's own.
  readonly frame?: string;
  readonly actor: Actor;
  readonly causeSeq: number | null;
}

// Plan 016, unit L3: the page's record of the student pressing a model's tab
// (features/companion.ts). `from` and `to` name the models: the page's own
// simulation by its key (`"flooding-model"`), a companion by `<sim>:<page>`
// as the `companion=` switch names it (`"lab:a2p5"`).
export const MODEL_SHOWN_EVENT = "ModelShown";
export interface ModelShownData {
  readonly from: string;
  readonly to: string;
}
export interface ActionDispatchedEntry extends EntryBase {
  readonly kind: "action-dispatched";
  readonly source: Source;
  readonly action: Action;
}
export interface ActionRejectedEntry extends EntryBase {
  readonly kind: "action-rejected";
  readonly source: string;
  // As received: a rejected action may not be a valid Action at all.
  readonly action: unknown;
  readonly code: RejectionCode;
  readonly reason: string;
}
export interface ActionExpiredEntry extends EntryBase {
  readonly kind: "action-expired";
  readonly source: Source;
  readonly action: Action;
  readonly dispatchedSeq: number;
}
export interface HoldReleasedEntry extends EntryBase {
  readonly kind: "hold-released";
  readonly holdSeq: number;
  readonly anchor: string;
  readonly until: string;
}
export interface HoldExpiredEntry extends EntryBase {
  readonly kind: "hold-expired";
  readonly holdSeq: number;
  readonly anchor: string;
  readonly maxMs: number;
}
export interface RungEntry extends EntryBase {
  readonly kind: "rung";
  readonly enteredRung: string;
}
// A run that was started and then restarted or reloaded before it ended.
export interface AbandonedEntry extends EntryBase {
  readonly kind: "abandoned";
  readonly startedSeq: number;
}

// One saved version of one box of the thinking box (plan KE6, REQ §7.2).
// Versions count from 1 PER BOX; `previousSeq` is the entry holding the
// version before this one of the same box, null for version 1. A save writes
// an entry only for a box whose content changed — with ONE exception (plan
// amendment 19): the "I still think this" control writes a new version of the
// `think` box with unchanged content and `kept: true`. Keeping a claim after
// looking again is evidence; `kept` is false on every other version. Entries
// written before Unit E7 lack the field and are read as `kept: false`
// (apps/activity/src/evidence/upgrade.ts). `because` belongs to the
// `think` box and is "" for `maybe`, or when the student gave none. Free text
// is stored, never interpreted.
export interface ThinkingEntry extends EntryBase, AssistanceStamp {
  readonly kind: "thinking";
  readonly box: ThinkingBox;
  readonly version: number;
  readonly previousSeq: number | null;
  readonly text: string;
  readonly because: string;
  // The fill-in frame, when the text was built with it; null for free text.
  readonly frame: ThinkingFrame | null;
  // The filled evidence slots, in slot order. In this pass only `run`.
  readonly evidence: readonly EvidenceRef[];
  readonly ideaSource: IdeaSource;
  readonly kept: boolean;
  // Plan 019, unit F1 (section 4 item 8; OD4): the sentence starter the text was built with, on a simulation other than
  // wildfire (whose box records `frame`, unchanged). Ids of the simulation's starterVocabulary (contracts sim.ts), never
  // words. Absent for free text and on every entry written before F1, so nothing older needs upgrading; any hand edit of
  // the text drops it, as it drops `frame`.
  readonly starter?: ThinkingStarter;
  // Plan 020, unit CL1 (claims as cards; docs/completion/020-CL1.md): the statement this version belongs to
  // (`claim-<n>`, unique in the record) and its form ("think": an "I think" statement, still investigating; "claim": an
  // "I claim" statement). Both or neither; only on the `think` box. With `claim`, `version` and `previousSeq` count
  // within that statement. Absent on every entry written before CL1 and on every entry written without notebook=1:
  // such an entry reads as the page's single idea, exactly as before.
  readonly claim?: string;
  readonly form?: ClaimForm;
  // Plan 021, unit OX6 (OX-D8 best guess (b); docs/completion/021-OX6.md): on version 1 of a statement only, the past
  // statement it was brought from with "Bring here" (`claim-<n>`, an earlier statement in the record). Such a version
  // is in the `think` form with no evidence: the past statement's evidence does not come with it (OX-D9: runs from
  // other pages are not evidence here). Absent on every other entry, which reads exactly as before.
  // Plan 021, unit OX9 ("Test this" on pushed cards; docs/completion/021-OX9.md): or, on the same terms, the id of an
  // approved statement the student answered on a pushed card and took up to test in their own words (e.g. "ST-F-026").
  // An id, never the statement's words. A `claim-<n>` names a statement of the record; any other value a statement of
  // the statement tables (apps/activity/src/evidence/claims.ts `fromProblem`).
  readonly from?: string;
  // Plan 031, unit N (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md N7, N8, N10;
  // docs/completion/031-N.md "Record additions"):
  //  - A PINNED STATEMENT is version 1 of a statement with `from` naming an approved statement id and `text` "" (the
  //    student wrote nothing; the card shows the words the record already holds on the statement's posing). It is
  //    appended for the student's Agree, Disagree or Wonder on a statement card, or a pick of a triad's sign (whose
  //    posing follows the pick), so the statement becomes a claim under investigation. Its `from` needs a posing of that
  //    statement earlier in the record (an answer is not needed: the pick comes before it). Not an adaptation ("Test
  //    this" always has the student's words). No new field: the shape (empty `text`, `from` a statement id) is the mark.
  //  - `removed`: true only on a later version of a statement, written by "Remove" on a pinned "I wonder" card: the card
  //    leaves the pinned claims. Its words, form and evidence are the version before's. Plan 031 iteration 2 (I2-N1,
  //    I2-N3): the same version is written by a pinned claim's garbage can and by "Dismiss" on the statement card it was
  //    pinned from (DISCARD); the card is then listed under "Discarded". No new field. Absent on every other version,
  //    so every record written before plan 031 reads exactly as before; card-move readers leave such a version out.
  readonly removed?: true;
}

// Plan 020, unit CL1: the two forms of a student's statement (the owner's words, "I think" and "I claim").
export const CLAIM_FORMS = ["think", "claim"] as const;
export type ClaimForm = (typeof CLAIM_FORMS)[number];

// Plan 020, unit WF5 (docs/completion/020-WF5.md): the ONE definition of the moves on a claim card, as the approved
// reporting descriptors name them (plan 020 RP1, approved in RS3). Data only (this package exports no function): it is
// read by @hazbot/reporting (src/card-moves.ts, for notebook.ts's descriptors) and by the activity's common card-move
// fold (apps/activity/src/evidence/card-moves.ts, which the wildfire engine reads with `claimReading: "cards"`). The
// activity may not import @hazbot/reporting outside a reporting/ folder (apps/activity/src/sims/reporting-boundary.test.ts),
// so the shared definition lives here, where both can import it; apps/activity/src/evidence/card-moves.test.ts checks
// that the two readers agree on the same records and that reporting's results are unchanged.
//
// A card version against the version its `previousSeq` names:
//  - none named: "new-card" (no descriptor);
//  - a change of form only, per CARD_FORM_MOVES: "make-claim" ("Make this a Claim") or "still-investigating";
//  - the same form: "edit"; it is CARD_REVISION.descriptor when, between the previous version and it, a completed run
//    of the page the edit was made on ended ("run-completed") or a saved item was attached (op attach) to any version
//    of the card ("attached") — CARD_REVISION.after names the two.
export const CARD_MOVE_KINDS = ["new-card", "make-claim", "still-investigating", "edit"] as const;
export type CardMoveKind = (typeof CARD_MOVE_KINDS)[number];
export const CARD_FORM_MOVES = [
  { from: "think", to: "claim", kind: "make-claim", descriptor: "made-a-claim-after-investigating" },
  { from: "claim", to: "think", kind: "still-investigating", descriptor: "marked-a-claim-still-investigating" },
] as const satisfies readonly { readonly from: ClaimForm; readonly to: ClaimForm; readonly kind: CardMoveKind; readonly descriptor: string }[];
export const CARD_REVISION = { kind: "edit", descriptor: "revised-a-claim-after-new-evidence", after: ["run-completed", "attached"] } as const;
export type CardMoveDescriptor = (typeof CARD_FORM_MOVES)[number]["descriptor"] | typeof CARD_REVISION.descriptor;

// Plan 019, unit F1: a sentence starter by id: a variable id, an outcome and a direction of the simulation's
// starterVocabulary. Not `ThinkingFrame`, whose ids are wildfire's and are in the engine snapshot schema (section 8,
// "Widening ThinkingFrame to string ids": rejected).
export interface ThinkingStarter {
  readonly variable: string;
  readonly outcome: string;
  readonly direction: string;
}

// A question put to the student and the answer given (REQ §4.4 "elicit
// first"). The record is append-only, so one question is up to TWO entries
// sharing `questionId`: the first, with `response: null`, when it is asked;
// the second, with the response, when it is answered. A question never
// answered has only the first (and the asking support's `uptake` says
// `timed-out`). `supportSeq` is the `support` entry that asked. `assistance`
// describes the response and is `prompted-neutral` for a question that names
// no content; on the asking entry it is the same value and is evidence of
// nothing. Supplied by whoever appends; the record does not stamp it.
export interface ElicitationEntry extends EntryBase, AssistanceStamp {
  readonly kind: "elicitation";
  readonly questionId: string;
  readonly format: ElicitationFormat;
  // The words shown, frozen as asked.
  readonly question: string;
  readonly response: ElicitationResponse | null;
}

// An intent realised at one ladder rung on one target (REQ §5). A climb is
// several of these, one per rung tried. NOTE: `rung` (EntryBase) is the
// simulation rung — the page; the ladder's rung is `ladderRung`.
export interface SupportEntry extends EntryBase {
  readonly kind: "support";
  readonly intent: IntentName;
  // Plan 007 amendment 15: a support may be about an idea (unit T5 poses a
  // statement as the ask rung's support; the target is the statement's id).
  // Only the type widens; no existing entry's bytes change.
  // Plan 014, D-F: a flood statement posed by the flood chooser (a recorded
  // proposal's pick of pose:flood-card) is the ask rung's support too, its
  // target the flood statement's id. Again only the type widens.
  // Plan 018, unit L2: a rung of the flood ladder (behind flood-ladder=1) is a
  // support on a flood ladder target (FLOOD_LADDER_TARGET_IDS). Type only.
  // Plan 016, unit L8: a rung of the Lab's ladder (LAB_LADDER_TARGET_IDS; PROPOSED, no page mounts it yet). Type only.
  readonly target: EngineTargetId | IdeaTargetId | FloodIdeaTargetId | FloodLadderTargetId | LabLadderTargetId;
  readonly ladderRung: LadderRung;
  // Who chose it: `rules` is the engine's policy, `model` an external proposer.
  readonly source: Source;
  // Who the student saw giving it (LADDER_RUNGS[rung].presenter), written at
  // the time. Absent on supports written before 2026-11-23; readers then fall
  // back to the same table. `sibling` (plan 008, amendment 5; finding 10): a
  // sibling posed it (written by plan 007, unit T6, on the ask-rung support
  // of a statement a sibling poses; nothing else writes it).
  readonly presenter?: "hazbot" | "activity" | "sibling";
  // The sentence the PAGE showed in its card for a worded rung (6 ask, 7 tell;
  // plan amendment 46: the activity asks, not Hazbot). Present only when the
  // ladder put words in the card; such words pass through no dispatcher
  // action, so this is their only place in the record.
  readonly words?: string;
  // The policy decision that started the episode, "<row>:<triggerSeq>" (plan
  // amendment 50): what the engine reads after a reload to know the decision
  // was already acted on. Absent on supports written before the amendment and
  // on supports no policy row chose.
  readonly decisionKey?: string;
}

// How a support ended (REQ §5 rule 2).
export interface UptakeEntry extends EntryBase {
  readonly kind: "uptake";
  readonly supportSeq: number;
  readonly outcome: UptakeOutcome;
}

// An intent the engine chose and could not start (plan amendment 33): the
// ladder refused the start (`reason` is then a LadderStartRefusal — budget,
// quiet-interval, run-in-progress, episode-open, invalid-request), or the
// engine's own budget check refused a question. One entry per refusal.
export interface IntentRefusedEntry extends EntryBase {
  readonly kind: "intent-refused";
  readonly intent: IntentName;
  readonly target: EngineTargetId;
  readonly reason: string;
}

// A student's pick of a sibling's sign (plan 008, unit A3; amendment 7). Its
// own kind, not a `student-event`, so no run tracker, uptake rule or
// LearnerState derivation that filters on `student-event` sees it. The pick
// is changeable: each pick is a further entry and none is withdrawn.
// `shownSeq` is the `action-dispatched` entry that put the picked sign up
// (`showSigns`, `changeSign` or `familyDeliberate`) and `idea` the idea it
// gave that sign; both are null for a sign no action put up (the debug
// handle's `__hazbot.family.showSigns`). `slot` is the sibling's place in the
// page's family, from 0. The assistance stamp is the record's (its `assist`
// hook) when the pick is appended, as for a `student-event`.
export interface SignPickEntry extends EntryBase, AssistanceStamp {
  readonly kind: "sign-pick";
  readonly actor: "student";
  readonly sibling: SiblingId;
  readonly slot: number;
  readonly idea: IdeaId | null;
  readonly text: string;
  readonly shownSeq: number | null;
}

// A short statement put to the student, and each answer given (plan 007, unit
// T2; modelled on ElicitationEntry). The record is append-only, so one posing
// is one entry with `response: null`, and every answer to it is a further
// entry with the same `statementId` and `posedSeq` = the posing entry's seq.
// `posedSeq` is what ties an answer to its posing: the same statement may be
// posed again (another page, another visit), and one posing may be answered
// more than once (wonder, then after a run disagree). The latest answer for a
// posing is the one with the highest seq; earlier ones are not withdrawn.
//
// No field here, or anywhere on these entries, is a score, a verdict, a
// correctness flag or a rating: a response is what the student said.
//
// The posing. `words` are the words shown, frozen as posed (as
// ElicitationEntry.question). `supportSeq` is the `support` entry that posed
// it, null when none did. It carries no assistance stamp: a posing is
// evidence of nothing the student did.
//
// Plan 007, unit T6: a sibling may pose it, holding a sign with the words.
// That posing has `presenter: "sibling"` and two more fields, present ONLY
// then: `sibling`, who held the sign, and `shownSeq`, the `action-dispatched`
// entry that put the sign up (as a `sign-pick`'s `shownSeq` names it). A
// posing by the page has neither, so records written before T6 are read and
// written byte for byte as they were.
interface StatementPosedBase extends EntryBase {
  readonly kind: "statement";
  readonly statementId: string;
  readonly words: string;
  readonly response: null;
  readonly supportSeq: number | null;
}
export interface StatementPosedByPageEntry extends StatementPosedBase {
  readonly presenter: Exclude<Presenter, "sibling">;
}
export interface StatementPosedBySiblingEntry extends StatementPosedBase {
  readonly presenter: "sibling";
  readonly sibling: SiblingId;
  readonly shownSeq: number;
}
export type StatementPosedEntry = StatementPosedByPageEntry | StatementPosedBySiblingEntry;
interface StatementAnswerBase extends EntryBase {
  readonly kind: "statement";
  readonly statementId: string;
  readonly posedSeq: number;
  // Plan 010, unit C10 (its own amendment, an orchestrator's draft for the
  // owner): how sure the student said they were, asked with this answer. The
  // ONE optional field: present only when the page switch `certainty=1` was on
  // AND the student chose an option; absent when not asked or skipped, so
  // every record written without it reads and writes byte for byte as before.
  // Written last, after `supportSeq`. The student's report, never compared
  // with an outcome.
  readonly certainty?: Certainty;
}
// Agree or disagree must cite at least one piece of evidence (in this pass,
// a completed run: EvidenceRef `run`), and carries no prediction. Plan 010,
// unit C10: the card lets the student cite one or two completed runs, in the
// order chosen.
export interface StatementCitedEntry extends StatementAnswerBase, AssistanceStamp {
  readonly response: Extract<StatementResponse, "agree" | "disagree">;
  readonly evidence: readonly [EvidenceRef, ...EvidenceRef[]];
  readonly prediction: null;
}
// Wonder must carry a prediction (written before the run that tests it); it
// may cite evidence, and usually cites none.
// Plan 031 unit H (H1; docs/completion/031-H.md, the owner, 2026-12-15: "no matter whether I click agree, disagree or
// wonder, it should next present me with a "Test this Claim" button"): a Wonder given on a card in the notebook's card
// flow carries `prediction: null` (the card asks for no prediction: the claim is tested from the notebook). Only a
// wonder with an empty `evidence` list may carry null; every wonder written before H1 has a prediction and reads and
// writes byte for byte as before.
export interface StatementWonderEntry extends StatementAnswerBase, AssistanceStamp {
  readonly response: Extract<StatementResponse, "wonder">;
  readonly evidence: readonly EvidenceRef[];
  readonly prediction: StatementPrediction | null;
}
// Plan 012, unit G15: "Can't test -- this statement is an opinion." It cites
// no run and carries no prediction, so it has NEITHER field: no `evidence`
// list and no `prediction` (the record holds the answer with no evidence
// list). Offered only for a statement whose table row lists `opinion`. The
// card does not ask the certainty question with it (the optional `certainty`
// of the base is never written by the card for it). No verdict either way.
export interface StatementOpinionEntry extends StatementAnswerBase, AssistanceStamp {
  readonly response: Extract<StatementResponse, "opinion">;
}
// Plan 018, unit I1 (technical decision TD2; the owner's answer D1 of 2026-12-05, g2-no-run-stance: Approve): an
// Agree or Disagree saved with no run behind it, the student having answered the approved evidence request ("Which
// run is your evidence?") with "None of these" or "I haven't seen it yet" (or, for a claim no run can show,
// `cannot-show`, which plan 018 D6 keeps off the card today). The same shape as a cited answer, with an empty
// `evidence` list and the reason in `noEvidence`, written after `evidence`. A cited answer never has `noEvidence`, so
// every answer written before I1 reads and writes byte for byte as before. No verdict: the reason is the student's.
// Plan 031 unit H (H1; docs/completion/031-H.md): `attach-later`, an Agree or Disagree given on a card in the notebook's
// card flow, which asks for no run: the student tests the pinned claim and attaches runs to it from the notebook (an
// `attachment` entry), not on the answer. Appended last, so the earlier three keep their order.
export const NO_EVIDENCE_REASONS = ["not-seen-yet", "none-of-these", "cannot-show", "attach-later"] as const;
export type NoEvidenceReason = (typeof NO_EVIDENCE_REASONS)[number];
export interface StatementUncitedEntry extends StatementAnswerBase, AssistanceStamp {
  readonly response: Extract<StatementResponse, "agree" | "disagree">;
  readonly evidence: readonly [];
  readonly noEvidence: NoEvidenceReason;
  readonly prediction: null;
}
// An answer's `assistance` is supplied by whoever appends it, as for
// ElicitationEntry; the record does not stamp it.
export type StatementAnsweredEntry = StatementCitedEntry | StatementUncitedEntry | StatementWonderEntry | StatementOpinionEntry;
export type StatementEntry = StatementPosedEntry | StatementAnsweredEntry;

// The pre-simulation opening (plan 010, unit C11; opening.ts), its own kind
// (the owner's Q6). Only written with the page switch `opening=modal|beside`
// on, so a record made without it holds none. Three phases, each one entry:
//  - `shown`: the opening was put up, in which form. Evidence of nothing the
//    student did (no assistance stamp), as a statement posing is not.
//  - `answer`: one saved version of the student's answer to one of the
//    questions, written when the student leaves the field or presses "Start
//    Exploring", and only when the text (trimmed) is not empty and differs
//    from that question's latest version. Versions count from 1 per opening
//    and question; `previousSeq` is the entry holding the version before, null
//    for version 1. `question` is the words shown, frozen as asked. The text is
//    the student's own, unredacted, kept only in the local record (the
//    owner's point 4) and never interpreted, except that an answer to the
//    system-view question (`questionId` connect, plan 012 G16) may be read
//    into claims by a reader (packages/reporting/src/claim-reading.ts), which
//    sends it only after plan 010's guards and writes nothing back. `shownSeq` is the `shown` entry
//    it answers. The stamp is supplied by the page: `prompted-neutral` (a
//    question the activity asked that names no content; no support entry
//    asked it, so `supportSeq` is null).
//  - `dismissed`: the student pressed "Start Exploring" (or closed the modal
//    with Escape), or left the page with the opening still up.
// No field here is a score, a verdict or a rating.
interface OpeningBase extends EntryBase {
  readonly kind: "opening";
  readonly openingId: OpeningId;
}
export interface OpeningShownEntry extends OpeningBase {
  readonly phase: "shown";
  readonly form: OpeningForm;
}
export interface OpeningAnswerEntry extends OpeningBase, AssistanceStamp {
  readonly phase: "answer";
  readonly shownSeq: number;
  readonly questionId: OpeningQuestionId;
  readonly question: string;
  readonly text: string;
  readonly version: number;
  readonly previousSeq: number | null;
}
export interface OpeningDismissedEntry extends OpeningBase {
  readonly phase: "dismissed";
  readonly shownSeq: number;
}
export type OpeningEntry = OpeningShownEntry | OpeningAnswerEntry | OpeningDismissedEntry;

// Plan 020, unit CX1: an activity's context slides (contracts context.ts; apps/activity/src/features/context.ts), its own
// kind, modelled on OpeningEntry. Only written with the page switch `context=1`, so a record made without it holds none
// (and the replay fixtures hold none). Two phases, each one entry:
//  - `shown`: the deck `deckId` was put up, in which form (the opening's forms), and why: `entry` (on entering its page,
//    once per deck per record) or `reopen` (the student pressed the re-open control). Evidence of nothing the student
//    did beyond the press.
//  - `dismissed`: the student pressed "Start Exploring" (or closed the modal with Escape), or left the page with it up.
//    `reached` is the highest slide number the student saw (1-based) of `of` slides shown, so a skip is readable
//    (reached 1) from a read-through (reached = of). No field here is a score, a verdict or a rating.
interface ContextBase extends EntryBase {
  readonly kind: "context";
  readonly deckId: string;
}
export interface ContextShownEntry extends ContextBase {
  readonly phase: "shown";
  readonly form: OpeningForm;
  readonly trigger: ContextTrigger;
}
export interface ContextDismissedEntry extends ContextBase {
  readonly phase: "dismissed";
  readonly shownSeq: number;
  readonly reached: number;
  readonly of: number;
}
export type ContextEntry = ContextShownEntry | ContextDismissedEntry;

// ---- "Change my mind" turns (plan 024, unit CM1; CM-D8) ---------------------
//
// One turn of a "Change my mind" session (apps/activity/src/features/change-my-mind.ts, only with the page switch
// `cmm=1`): a family sibling holds a counterclaim at its table and the student argues back in a conversation panel.
// `posedSeq` names the session's posing: the counterclaim's statement posing (response null) whose support carries the
// decision key "R-prove:<seq>:<claim>" (PW1's mark, unchanged; apps/activity/src/evidence/prove.ts). `statementId` is
// that posing's statement.
//  - A STUDENT turn (`who: "student"`): `text` the student's own words, trimmed, at most CMM_TEXT_MAX_CHARS
//    characters, or null; `cited` the saved runs attached to the turn, in order, at most CMM_MAX_CITED (a run of the
//    page's simulation by its number `{kind: "run", run}`, a companion's saved run as `{kind: "item", item}`, as PW1
//    cites them); `move` null, or "close" when the student closed the session. A turn says something: text, a cited
//    run, or the close.
//  - A SIBLING turn (`who`: the sibling at the table): `move` one of CMM_MOVES, chosen by a responder from the closed
//    menu (CM-D5); `text` null and `cited` empty. When the responder gave only the move, the sibling's words are not
//    recorded: they are the move's approved word row, looked up by the move.
//    Plan 024, unit CM2 (the owner's round-4 answer CM-Q3: a model may write the sibling's chat words, "fully without
//    review - standards will be policed separately; no gating in our code"): when the responder gave words of its own
//    with the move, they are kept verbatim in the optional `said`, after `cited`, so replay and reporting read what the
//    student saw. Only its type is checked (a string, on a sibling turn); its content is never filtered or cut. A
//    turn without words of its own has no `said` key at all (its bytes are CM1's).
// No assistance stamp; no field is a score, a verdict or a rating. The student's text is kept and never judged.
// Written only under `cmm=1`: a record made without it holds none, and reads (and replays) exactly as before.
export const CMM_MOVES = ["ask-for-run", "ask-which", "not-yet", "reconsider", "concede", "close"] as const;
export type CmmMove = (typeof CMM_MOVES)[number];
export const CMM_TEXT_MAX_CHARS = 500;
export const CMM_MAX_CITED = 2;
export interface CmmTurnEntry extends EntryBase {
  readonly kind: "cmm-turn";
  readonly posedSeq: number;
  readonly statementId: string;
  readonly who: "student" | SiblingId;
  readonly move: CmmMove | null;
  readonly text: string | null;
  readonly cited: readonly EvidenceRef[];
  // Plan 024, CM2: a sibling turn's own words, verbatim, when the responder wrote them (see above). Absent otherwise.
  readonly said?: string;
}

// ---- Words a page tour showed beside a control (plan 031, unit Q) -----------
//
// Plan 031 iteration 6, Q1 (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Unit Q"): every
// control a page tour rings has words the FIRST time this record's tour rings it. "First" is read from the record, so it
// survives a reload and, with users on, follows the user: one entry is written each time a tour's caption box SHOWS
// words beside a control it rang (apps/activity/src/features/tour-words.ts), and a control with such an entry counts as
// encountered. `anchor` is the control's anchor as the tour rang it; `from` says where the words came from: `caption`
// (the page's own approved caption row, shown on every visit), `gloss` (the control's approved first-use gloss wording,
// shown at a first encounter only) or `draft` (a proposed draft, shown only with drafts=1); `rows` are the wording rows
// shown, in order. Nothing the student did: no assistance stamp; no field is a score, a verdict or a rating. Written
// only while a page tour plays (tour=1): a record made without it holds none, and reads exactly as before.
export const TOUR_WORDS_FROM = ["caption", "gloss", "draft"] as const;
export type TourWordsFrom = (typeof TOUR_WORDS_FROM)[number];
export interface TourWordsEntry extends EntryBase {
  readonly kind: "tour-words";
  readonly anchor: string;
  readonly from: TourWordsFrom;
  readonly rows: readonly string[];
}

// ---- The owl (docs/completion/034-OWL.md) -----------------------------------
//
// The student's response to a question the owl held (features/owl.ts; only with the page switch `owl=1`). The posing is
// the `owlAsk` action's own `action-dispatched` entry (its `action.text` is the question as shown), so there is no
// separate posing entry: `askedSeq` names that entry, and `question` repeats its words, frozen as shown, so a reader
// of this entry alone has both halves. `text` is the student's words as sent, trimmed, never empty, at most
// OWL_RESPONSE_MAX_CHARS characters. One question takes one response (the card closes when it is sent); the same
// question asked again is a new `owlAsk` with its own seq.
// No assistance stamp; no field is a score, a verdict or a rating. The text is kept and never judged here.
// Written only under `owl=1`: a record made without it holds none, and reads (and replays) exactly as before.
export interface OwlResponseEntry extends EntryBase {
  readonly kind: "owl-response";
  readonly actor: "student";
  readonly askedSeq: number;
  readonly question: string;
  readonly text: string;
}

// ---- The storyboard (plan 025, unit SB-R; round 5, SB-record) ---------------
//
// The owner (verbatim): "Edits, storyboard content, and logging of storyboard creation should be saved in the logs and
// the evidence record." One entry per edit op of the storyboard (apps/activity/src/storyboard/journal.ts, only with
// the page switch `storyboard=1`), so the record rebuilds the document: `create` gives the document the record first
// saw, and every later op of the same `curriculum` applies to it in seq order (journal.ts `foldStoryboard`). The
// working copy stays in localStorage (`storyboard:<curriculum>`); at load the record wins. Ids are the storyboard's own
// (pages, blocks, shapes); `item`/`ref` name saved items and claims as the storyboard does (storyboard/types.ts).
// No assistance stamp; nothing here is a score, a verdict or a rating. Not rated. Written only under `storyboard=1`:
// a record made without it holds none and reads (and replays) exactly as before. One entry's JSON (stamps excluded) is
// at most STORYBOARD_ENTRY_MAX_CHARS characters; a larger change is refused by the storyboard with a visible message.
// Full design: docs/completion/025-SBR.md.
// These shapes mirror apps/activity/src/storyboard/types.ts (journal.ts checks the two agree at compile time).
// 128 KiB: a drawing of about 3,200 pen points as the annotator stores them (each coordinate a full float, about 40
// characters a point): some 12 strokes across the whole view after thinning (THIN_MIN 0.004), far more short marks. Measured in
// apps/activity/src/storyboard/journal.test.ts ("size").
export const STORYBOARD_ENTRY_MAX_CHARS = 131072;
export const STORYBOARD_SHAPE_TOOLS = ["pen", "highlight", "rect", "ellipse", "arrow", "callout"] as const;
export interface StoryboardShapeData {
  readonly id: string;
  readonly tool: (typeof STORYBOARD_SHAPE_TOOLS)[number];
  readonly points: readonly (readonly [number, number])[];
  readonly color: string;
  readonly text?: string;
}
export type StoryboardBlockData =
  | { readonly id: string; readonly kind: "text"; readonly text: string }
  | { readonly id: string; readonly kind: "claim"; readonly claim: string; readonly expanded: boolean; readonly runs: readonly string[] }
  | { readonly id: string; readonly kind: "run"; readonly item: string }
  | {
      readonly id: string;
      readonly kind: "artifact";
      readonly item: string;
      readonly views: readonly [string] | readonly [string, string];
      readonly flipped: boolean;
      readonly annotations: readonly (readonly StoryboardShapeData[])[];
      readonly drawings?: Readonly<Record<string, readonly StoryboardShapeData[]>>;
      readonly moment?: number | null;
    };
// Plan 031 unit N (N2; docs/completion/031-N.md "Record additions"): a drawer item may be a question (an activity's
// central question or a sub-question, put in the drawer by My Questions), carrying its words as `text`, exactly the words
// My Questions shows (the curriculum's approved question, or the student's own). `text` only on a question; a run or
// claim item is exactly as before, so every storyboard entry written before plan 031 reads as before.
export interface StoryboardDrawerItemData { readonly kind: "run" | "claim" | "question"; readonly ref: string; readonly text?: string }
export interface StoryboardPageData { readonly id: string; readonly title: string; readonly blocks: readonly StoryboardBlockData[] }
export interface StoryboardDocData {
  readonly version: 1;
  readonly pages: readonly StoryboardPageData[];
  readonly active: string;
  readonly drawer: readonly StoryboardDrawerItemData[];
}
// How a block came to be inserted, read from the block (journal.ts `viaOf`): "typing" a text block; "moment" a card
// from a replay's moment; "run-card" Create Card on a run card; "claim" a claim's checked run; "drawer" a card from the
// drawer; null a block that was on another page.
export const STORYBOARD_VIAS = ["typing", "drawer", "run-card", "moment", "claim"] as const;
export type StoryboardVia = (typeof STORYBOARD_VIAS)[number];
export type StoryboardOp =
  | { readonly op: "create"; readonly doc: StoryboardDocData }
  | { readonly op: "page-add"; readonly page: string; readonly title: string; readonly index: number }
  | { readonly op: "page-rename"; readonly page: string; readonly title: string }
  | { readonly op: "page-delete"; readonly page: string }
  | { readonly op: "page-select"; readonly page: string }
  | { readonly op: "page-order"; readonly pages: readonly string[] }
  | { readonly op: "block-insert"; readonly page: string; readonly index: number; readonly block: StoryboardBlockData; readonly via: StoryboardVia | null }
  | { readonly op: "block-move"; readonly block: string; readonly index: number }
  | { readonly op: "block-remove"; readonly block: string }
  | { readonly op: "text"; readonly block: string; readonly text: string }
  | { readonly op: "drawing"; readonly block: string; readonly view: string; readonly shapes: readonly StoryboardShapeData[] }
  | {
      readonly op: "artifact";
      readonly block: string;
      readonly views: readonly [string] | readonly [string, string];
      readonly flipped: boolean;
      readonly annotations: readonly (readonly StoryboardShapeData[])[];
      readonly moment?: number | null;
    }
  | { readonly op: "claim"; readonly block: string; readonly expanded: boolean; readonly runs: readonly string[] }
  | { readonly op: "block-update"; readonly block: StoryboardBlockData }
  | { readonly op: "drawer-add"; readonly item: StoryboardDrawerItemData; readonly index: number }
  | { readonly op: "drawer-remove"; readonly item: StoryboardDrawerItemData }
  | { readonly op: "replace"; readonly doc: StoryboardDocData };
export type StoryboardOpName = StoryboardOp["op"];
export const STORYBOARD_OPS: readonly StoryboardOpName[] = [
  "create", "page-add", "page-rename", "page-delete", "page-select", "page-order", "block-insert", "block-move", "block-remove",
  "text", "drawing", "artifact", "claim", "block-update", "drawer-add", "drawer-remove", "replace",
];
export type StoryboardEntry = EntryBase & { readonly kind: "storyboard"; readonly curriculum: string } & StoryboardOp;

// Plan 018, unit I1 (technical decision TD3; the owner's answers e2 and D12): the student's reply to the interface's
// "Why?", its own kind, modelled on OpeningAnswerEntry. Written only when the student writes something: a skipped
// "Why?" writes nothing. `stanceSeq` is the entry it follows: a statement answer (any response, a brought-back claim's
// new answer included), or an opening answer (the shape allows it; by the owner's answer D16 the opening asks no
// "Why?", so nothing writes one today). `question` is the words shown, frozen as asked. Versions count from 1 per
// stance; `previousSeq` is the version before, null for version 1. The stamp is always `prompted-neutral` with
// `supportSeq: null`: a question the activity asked that names no content, with no support entry (as the opening's).
// The text is the student's own, kept only in the local record and never judged, scored or read (plan 018, "Doors
// kept open for plan 017"). No field here is a score, a verdict or a rating.
export interface RationaleEntry extends EntryBase, AssistanceStamp {
  readonly kind: "rationale";
  readonly stanceSeq: number;
  readonly question: string;
  readonly text: string;
  readonly version: number;
  readonly previousSeq: number | null;
}

// A finished run's time course (plan 011, unit F7; decisions D6, D8, D10),
// read from the simulation's OWN datasets by our page at the moment it handles
// the simulation's `SimulationEnded` message with reason `ByItself` (measured
// in unit F6, docs/completion/011-F6.md). Written only on a flood page with the
// page switch `facts=1` on; at most one per run, tied to the run's end entry by
// `endedSeq`. When the read is unavailable or a guard fails, nothing is written.
//
// It is the activity's bookkeeping (`actor: "activity"`): no student text, no
// assistance stamp, not a `student-event`, so no run tracker, uptake rule,
// LearnerState or wildfire fold sees it. No field is a score, a level or a
// verdict: the numbers are a seq, counts, unit factors and the series.
//
// The series: `area[h]` and `gauges[g][h]` are the values at simulated hour h
// (h = 0..points-1; the dataset's `x` is h / 24 days and is not stored), each
// rounded to `decimals` places, null where the dataset had a hole (`holes`
// counts them, all series together) or a value that was not a finite number
// (`nonFinite`). Units and factors are those of the datasets
// (FLOOD_TIME_COURSE_FORMAT in sims/flood-time-course.ts): acres = the
// simulation's flooded area in square metres times `areaFactor`
// (0.00024709661477637757, the dataset's own; the end outcome's floodAreaAcres
// uses 0.000247105), and feet = river depth in metres times `gaugeFactor`
// (3.281). Every key is always present, in this order.
//
// Plan 018, unit F2 (the plan's "Amendment 2026-12-05 (M0 and F2)"): with the
// page switch `tiers=1` (beside `facts=1`) the page also writes a series that is
// NOT a finished run's, marked by the optional last key `readAt`:
//  - `readAt: "pause"`: read at a pause (in the handler of `SimulationStopped`
//    while a run is open) by the same reader, whole (M0 measured it exact);
//    `endedSeq` names that `SimulationStopped` entry;
//  - `readAt: "cut"`: the series the page KEPT while the run was running (a
//    read-only incremental read once a second; M0 measured the simulation
//    empties its series before the cut's message arrives), written at the
//    entry that abandoned the run (`SimulationEnded` with another reason, or
//    Restart / Reload); `endedSeq` names that entry. It may lag the cut by up
//    to one interval of simulated time; it is never mixed with the cut's
//    recorded outcome.
// Absent means a natural end, so every entry written before F2 keeps its bytes.
// (The plan called the field `at`; every entry already has an `at`, the time it
// was appended, so the field is `readAt`.)
export const TIME_COURSE_READ_POINTS = ["pause", "cut"] as const;
export type TimeCourseReadPoint = (typeof TIME_COURSE_READ_POINTS)[number];

export interface TimeCourseEntry extends EntryBase {
  readonly kind: "time-course";
  readonly sim: "flooding-model";
  readonly actor: "activity";
  // The `student-event` entry of the run's SimulationEnded (reason ByItself);
  // with `readAt`, the pause or cut entry (above).
  readonly endedSeq: number;
  // Points per series (hours 0..points-1; 337 for a 14-day run).
  readonly points: number;
  readonly holes: number;
  readonly nonFinite: number;
  readonly areaUnit: "acres";
  readonly areaFactor: number;
  readonly gaugeUnit: "feet";
  readonly gaugeFactor: number;
  readonly decimals: number;
  readonly area: readonly (number | null)[];
  readonly gauges: readonly (readonly (number | null)[])[];
  // Plan 018, F2: absent for a natural end (above).
  readonly readAt?: TimeCourseReadPoint;
}

// Plan 016, unit L4 (section 6b.3): the Lab water model's variant of the `time-course` entry, `sim: "lab"`, with its
// own keys (sims/lab-facts.ts, LAB_TIME_COURSE_FORMAT and `LabStateRead`): ONE read of the model's state, not a series.
// Written by the activity (`actor: "activity"`, the page's `facts=1` mount, features/lab-facts.ts) at a Stop
// (`readAt: "pause"`), at a Reset (`"cut"`) and at the first read at which a seen-enough condition holds (`"moment"`);
// `endedSeq` names the student-event the read is tied to (sims/lab-facts.ts, LAB_READ_POINTS). `readAt` is always
// present. Flood's entry (`TimeCourseEntry` above) and its checks are unchanged: every flood entry keeps its bytes.
// Every key is always present, in this order. Flood's series keys are declared absent (`?: never`) so that code which
// narrows a `time-course` entry by its kind alone still type-checks (it reads `undefined` on a Lab entry); the runtime
// check (apps/activity/src/evidence/time-course.ts) refuses a Lab entry that carries any of them.
export interface LabTimeCourseEntry extends EntryBase, LabStateRead, FloodSeriesKeysAbsent {
  readonly kind: "time-course";
  readonly sim: "lab";
  readonly actor: "activity";
  readonly endedSeq: number;
  readonly readAt: LabReadPoint;
}
type FloodSeriesKeysAbsent = {
  readonly [K in "points" | "holes" | "nonFinite" | "areaUnit" | "areaFactor" | "gaugeUnit" | "gaugeFactor" | "decimals" | "area" | "gauges"]?: never;
};

// ---- Saved runs (plan 005, unit V1; K1–K4) ----------------------------------
//
// An ITEM is something the student saved: a whole RUN, or a MOMENT (a paused
// point within a run). The record holds who saved what, when, and from which
// page; the CONTENT (a picture, the end state) is held beside the record, in
// the browser's IndexedDB, keyed by item id and piece name
// (apps/activity/src/evidence/content.ts). Folds never read content.
//
// Identity (K2): a run item's id is `run:<sessionId>:<startedSeq>`; a moment's
// is `moment:<sessionId>:<startedSeq>:<pausedSeq>`. `sessionId` is the session
// in force when the run started (the latest `session` entry before
// `startedSeq`); `startedSeq` is the `student-event` that opened the run (the
// record's own run tracker decides which); `pausedSeq` is the
// `SimulationStopped` entry that began the pause. Seqs are record-wide, so ids
// continue across pages; the session id keeps two records (for example before
// and after "Start over") from sharing an id.
//
// All three kinds are the student's and carry the assistance stamp, filled by
// the record's `assist` hook as for a `sign-pick`. No ladder target shows any
// of them, so the stamp is unaided (R19, R21). Nothing in the engine reads
// them (amendment 73; owner's answer B4), and they never become plan 007's
// `ideas` items (reading B6), except, only with intro=1, a `saved` entry in
// plan 030's two uses (docs/plans/2026-12-10-030-intro-triads-investigation.md,
// "Owner's answers", B9 Q11): the flood situations drop the intro save point at
// it and raise the intro triad chosen by it (apps/activity/src/evidence/
// intro-sequence.ts). Runtime checks: apps/activity/src/evidence/saved.ts.

// Kinds of item.
export const SAVED_ITEM_KINDS = ["run", "moment"] as const;
export type SavedItemKind = (typeof SAVED_ITEM_KINDS)[number];

// Content pieces (K1). V1 knew `picture` and `state`; V7 adds `replay`, the
// run's record a replay needs (K9, K12), written with it by a save.
export const CONTENT_PIECES = ["picture", "state", "replay"] as const;
export type ContentPiece = (typeof CONTENT_PIECES)[number];

// The stance of an attached item toward the idea (K4). Not plan 007's
// `supports`/`refutes`: these are a separate mechanism with separate words.
export const ATTACHMENT_STANCES = ["supports", "against"] as const;
export type AttachmentStance = (typeof ATTACHMENT_STANCES)[number];

// attach: tie the item, with a stance, to a wording of the idea; detach: untie
// it; keep: tie an item already attached to the earlier wording to a new
// wording (amendment 76, the student's "keep" answer).
export const ATTACHMENT_OPS = ["attach", "detach", "keep"] as const;
export type AttachmentOp = (typeof ATTACHMENT_OPS)[number];

// The student saved an item. `page` is the page the RUN happened on (its
// start entry's `rung`), not the page showing at the save. `pieces` are the
// content pieces written, and confirmed, before this entry was appended; a
// piece written later (the `state` of a run saved while it was running,
// written when it ends; K8) is found by reading the content, not here.
// `reproducible` is true only when a `replay` piece was written with every
// part K12 names (plan 005, V7); otherwise `reason` says the first part that
// was missing. Every item saved before V7 is "saved before replay existed"
// (K12), permanently.
export interface SavedEntry extends EntryBase, AssistanceStamp {
  readonly kind: "saved";
  readonly item: string;
  readonly itemKind: SavedItemKind;
  readonly sessionId: string;
  readonly startedSeq: number;
  // The moment's pause; null for a run.
  readonly pausedSeq: number | null;
  readonly page: string | null;
  readonly pieces: readonly ContentPiece[];
  readonly reproducible: boolean;
  // Why it is not reproducible; null when it is.
  readonly reason: string | null;
  // Plan 016, unit L3: the companion simulation the item came from; absent
  // for the page's own (and on every entry written before L3). Written after
  // `reason`, only when given.
  readonly frame?: string;
}

// The student removed an item from the shelf. Its content is kept: an idea
// may still have it attached.
export interface UnsavedEntry extends EntryBase, AssistanceStamp {
  readonly kind: "unsaved";
  readonly item: string;
}

// An attachment (K4; amendments 73, 76): its own entry, tied to a wording of
// the idea, never a new thinking version. `thinkingSeq` is the `thinking`
// entry (box `think`) whose wording it is tied to. The idea's attachments are
// a fold (apps/activity/src/evidence/saved.ts): those tied to the wording,
// minus detaches; a version made by "I still think this" (`kept: true`) has
// the same wording and inherits them.
export interface AttachmentEntry extends EntryBase, AssistanceStamp {
  readonly kind: "attachment";
  readonly op: AttachmentOp;
  readonly item: string;
  readonly stance: AttachmentStance;
  readonly thinkingSeq: number;
}

export type SavedRunEntry = SavedEntry | UnsavedEntry | AttachmentEntry;

// ---- Notes on saved items (plan 019, unit N1; the owner, 2026-12-06) --------
//
// The student's brief text note on a saved item (a card on the shelf): one
// entry per change. `text` is the note as it now stands, trimmed, one line, at
// most NOTE_MAX_CHARS characters; null when the student emptied it (the note
// removed). The item's note is the `text` of its latest `note` entry
// (apps/activity/src/evidence/note.ts, `noteOf`). An entry is written only
// when the note changes: a skipped prompt, or an edit that leaves the words as
// they were, writes nothing.
//
// The student's own record, nothing more: no assistance stamp (no support
// prompts it; the ladder never sees it), not a `student-event`, so no run
// tracker, policy, ladder, situation, family member or engine fact reads it.
// The text is never judged, scored or read by the page. No field is a score,
// a verdict or a rating.
export const NOTE_MAX_CHARS = 140;
// Plan 031 iteration 3 (I3-N7; docs/completion/031-N.md "Iteration 3", "Record additions"): with `field: "title"` the
// entry is not the item's note but the TITLE the student gave the saved item (the same rules: one trimmed line of at
// most NOTE_MAX_CHARS, null going back to the generated title; written only when it changes). Absent on every note, so
// every record written before reads exactly as before; readers of notes leave title entries out.
export interface NoteEntry extends EntryBase {
  readonly kind: "note";
  readonly item: string;
  readonly text: string | null;
  readonly field?: "title";
}

// ---- The central question (plan 020, unit CQ1) ------------------------------
//
// The question in force on a page: one entry each time it is set. `source`:
//  - "activity": the page's activity question, recorded when an activity page
//    shows it (at page entry; a reload of the same page that already has it
//    writes nothing). `activity` names it (a<n>); `text` is null (the approved
//    words are the curriculum's, as a statement's are never copied).
//  - "chosen": the student chose one of the activity questions on a page with
//    no fixed question (the open page). `activity` names it; `text` null.
//  - "written": the student wrote their own (the open page's default; the
//    owner, 2026-12-08). `activity` null; `text` the question as typed, one
//    line, trimmed, at most QUESTION_MAX_CHARS characters (as a note is kept).
// The page is the entry's `rung`. Each change appends; nothing is rewritten.
// The question in force on a page is its latest `question-set` entry
// (apps/activity/src/evidence/question.ts, `questionOf`). No assistance stamp:
// nothing prompts it but the page's own control. Never judged or scored.
export const QUESTION_SOURCES = ["activity", "chosen", "written"] as const;
export type QuestionSource = (typeof QUESTION_SOURCES)[number];
export const QUESTION_MAX_CHARS = 140;
// Plan 021, unit OX3 (OX-D4 (b)): an optional `variables` on a "written"
// entry only: the variable ids the student confirmed in the chips under the
// question (ids of the simulation's starter vocabulary, unique, at most
// QUESTION_MAX_VARIABLES). Present only after the student confirms; an entry
// without it reads exactly as before. A confirmation appends a new entry with
// the same `source` and `text` and the field (nothing is rewritten).
export const QUESTION_MAX_VARIABLES = 16;
export interface QuestionSetEntry extends EntryBase {
  readonly kind: "question-set";
  readonly source: QuestionSource;
  readonly activity: string | null;
  readonly text: string | null;
  readonly variables?: readonly string[];
}

// ---- Claims attached to the question; sub-questions (plan 020, unit CL1) ---
//
// `claim-attached`: the student attached the "I claim" statement `claim` to the
// page's central question (`target: "question"`) or to one of their own
// sub-questions (`target: "subq-<n>"`). `thinkingSeq` is the statement's version
// at that moment, and `runs` / `items` its evidence then: the runs its run slot
// names (that version's `evidence` refs of kind run) and the saved items attached
// to it (with their stance). Only a statement in the claim form with at least
// one piece of evidence can be attached (evidence/claims.ts checks it).
// `claim-detached`: the same fields; the student took it off that target.
// What is attached now is a fold (evidence/claims.ts `attachedTargets`).
//
// `sub-question`: a sub-question the student wrote under the activity's
// question (the owner: students "can add sub-questions as well as claims").
// `subQuestion` is its id (`subq-<n>`, unique in the record); `text` one line,
// trimmed, at most QUESTION_MAX_CHARS characters. The page is the entry's
// `rung`. No assistance stamp on any of the three (as `question-set`).
interface ClaimAttachBase extends EntryBase {
  readonly claim: string;
  readonly target: string;
  readonly thinkingSeq: number;
  readonly runs: readonly number[];
  readonly items: readonly { readonly item: string; readonly stance: AttachmentStance }[];
}
export interface ClaimAttachedEntry extends ClaimAttachBase {
  readonly kind: "claim-attached";
}
export interface ClaimDetachedEntry extends ClaimAttachBase {
  readonly kind: "claim-detached";
}
export type ClaimAttachEntry = ClaimAttachedEntry | ClaimDetachedEntry;
export interface SubQuestionEntry extends EntryBase {
  readonly kind: "sub-question";
  readonly subQuestion: string;
  readonly text: string;
}

// ---- Replay (plan 005, unit V8; K11, K13, amendment 75) ---------------------
//
// The record gets ONLY these from a replay (K13; R14): that the student opened
// the viewer on an item, settled a seek, and closed it, and that the page
// checked the replay's digest at the item's last tick. Nothing the replay
// instance does is a `student-event` (it runs in a second frame that is not
// wired to the record), so a replay is never read as a run.
//
// `item` is the saved item's id. `tick` is the tick the viewer shows: for
// `opened`, where it opens (0 for a run; the moment's last tick for a moment,
// R12); for `sought`, the tick the seek settled on; for `checked`, the item's
// last tick; for `closed`, the tick shown when it closed, or null when the
// replay had not loaded yet.
//
// `checked` carries the result and the browser engine it was checked on
// (K11): `exact` when the digest at the item's last tick equals the item's,
// `differs` otherwise. It is appended only when the engine is the save's
// (family and major version); on another engine nothing is compared, the
// viewer says "not checked on this browser", and nothing is appended.
//
// Amendment 75: the interval between an `opened` entry and the next `closed`
// entry (or the next `session` entry: a page load ends the viewer) is the time
// the viewer was open. The engine's waits do not count it
// (apps/activity/src/features/replay.ts, `viewerIntervals`).
//
// None carries an assistance stamp (decided by V8; docs/completion/V8.md):
// no descriptor reads a replay (owner's answer B4), and `checked` is the
// page's act, not the student's.
export const REPLAY_OPS = ["opened", "sought", "checked", "closed"] as const;
export type ReplayOp = (typeof REPLAY_OPS)[number];
export const REPLAY_RESULTS = ["exact", "differs"] as const;
export type ReplayResult = (typeof REPLAY_RESULTS)[number];

interface ReplayEntryBase extends EntryBase {
  readonly kind: "replay";
  readonly item: string;
}
export interface ReplayMoveEntry extends ReplayEntryBase {
  readonly op: "opened" | "sought";
  readonly tick: number;
}
export interface ReplayClosedEntry extends ReplayEntryBase {
  readonly op: "closed";
  readonly tick: number | null;
}
export interface ReplayCheckedEntry extends ReplayEntryBase {
  readonly op: "checked";
  readonly tick: number;
  readonly result: ReplayResult;
  // The replay's digest at `tick` (K11).
  readonly digest: string;
  readonly engine: { readonly family: string; readonly major: number };
}
export type ReplayEntry = ReplayMoveEntry | ReplayClosedEntry | ReplayCheckedEntry;

export type EvidenceEntry =
  | SessionEntry
  | StudentEventEntry
  | ActionDispatchedEntry
  | ActionRejectedEntry
  | ActionExpiredEntry
  | HoldReleasedEntry
  | HoldExpiredEntry
  | RungEntry
  | AbandonedEntry
  | ThinkingEntry
  | ElicitationEntry
  | SupportEntry
  | UptakeEntry
  | IntentRefusedEntry
  | SignPickEntry
  | StatementEntry
  | TimeCourseEntry
  // Plan 016, unit L4: the Lab's variant of `time-course` (above).
  | LabTimeCourseEntry
  | OpeningEntry
  | SavedEntry
  | UnsavedEntry
  | AttachmentEntry
  // Plan 025, unit SB-R.
  | StoryboardEntry
  | ReplayEntry
  | QuestionSetEntry
  | ClaimAttachedEntry
  | ClaimDetachedEntry
  | SubQuestionEntry
  // Plan 024, unit CM1.
  | CmmTurnEntry
  // Plan 031, unit Q.
  | TourWordsEntry
  // The owl (docs/completion/034-OWL.md).
  | OwlResponseEntry
  | NoteEntry
  | ContextEntry
  | RationaleEntry;

// The fields the record fills in when a draft leaves them out: who caused a
// stream event (default student / null), and the assistance stamp of a
// `student-event`, `thinking`, `sign-pick`, `saved`, `unsaved` or
// `attachment` entry (from the record's `assist` hook; default unaided /
// null), and a thinking entry's `kept` (default false). A value given in the
// draft is kept as given.
type RecordFilled<E> = E extends StudentEventEntry
  ? "actor" | "causeSeq" | "assistance" | "supportSeq"
  : E extends ThinkingEntry
    ? "assistance" | "supportSeq" | "kept"
    : E extends SignPickEntry | SavedEntry | UnsavedEntry | AttachmentEntry
      ? "assistance" | "supportSeq"
      : never;

// An entry before the record stamps it.
export type EvidenceDraft = EvidenceEntry extends infer E
  ? E extends EvidenceEntry
    ? Omit<E, "seq" | "at" | "rung" | RecordFilled<E>> & Partial<Pick<E, RecordFilled<E> & keyof E>>
    : never
  : never;

// One record per completed WILDFIRE run, derived from the entries (the
// stand-in for a notebook of experimental runs, origin D4). Its generic core
// (plan 004, K5) is `SimRunCore` (sim.ts): ordinal (`run`, 1-based, in order
// of completion), page id (`rung`), start and end seqs, and `supports`. The
// rest is wildfire's; its serialiser is `sims/wildfire-model/run-data.ts`,
// which keeps the key order of `fixtures/wildfire-model/evidence-two-runs.runs.json`.
export interface RunRecord extends SimRunCore {
  readonly setup: {
    readonly zones: readonly { readonly vegetation: unknown; readonly terrainType: unknown; readonly droughtLevel: unknown }[];
    readonly wind: { readonly speed: number; readonly direction: number };
    readonly sparks: readonly { readonly x: number; readonly y: number }[];
  };
  // Model time, from the simulation's own outcome.
  readonly durationMinutes: number;
  readonly burned: readonly {
    readonly zoneIndex: number;
    readonly burnPercentage: number;
    readonly burnedAcres: number;
  }[];
}
