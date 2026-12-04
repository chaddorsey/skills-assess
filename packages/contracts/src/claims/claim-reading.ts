// Plan 012, unit G16: the system-first route by asking. At the start of open
// exploration the student is asked how the factors connect; a model reads the
// answer and returns which claims of the map it states, each with the words it
// rests on; those become "stated" evidence under each claim (unit G6), marked
// as given in answer to an open question. Types and const data only (the
// package exports no function, K4); the request builder, the reply check, the
// recorded reader and the fold are packages/reporting/src/claim-reading.ts.
//
// NO MODEL READS ANYTHING YET. Calling a real model waits on the owner's API
// (plan 010 K4) and its terms; until then only a recorded reader exists, which
// returns canned replies (fixtures/claims-reading/). Nothing here is posed or
// nudged by rule: the question is data, and no page, rule, script or proposal
// asks it (the open-exploration page is a later plan; MOVES_NOT_BUILT keeps
// `system-view-question`).
//
// The record entry is the existing `opening` kind (plan 010 C11): an answer
// entry whose `questionId` is `connect`, in a showing of the simulation's
// opening. No new evidence kind is added (EVIDENCE_KINDS keeps `opening` last).

import type { AssistanceState } from "../engine";
import type { OpeningId } from "../opening";
import type { ClaimMapSim } from "./claim-state";

// ---- The question (authored data) ------------------------------------------------------

// The question's wording is the owner's to approve. It was drafted in unit G16
// (docs/completion/012-G16.md) and marked `draft-awaiting-owner`; the owner
// approved both questions verbatim on 2026-12-04 ("5) Those are good.",
// docs/completion/OWNER-RULINGS-2026-12-04.md row 18), so both entries are now
// `approved` with that approval recorded. Their text was not changed. It is the teacher
// edition's flood question ("Have students explain their thinking about how
// the four main factors are connected to one another before they investigate
// each one individually", flood TE line 135, quoted in docs/completion/012-G4.md),
// put to the student, naming no factor, so that the answer's stamp is
// `prompted-neutral` (a question the activity asked that names no content), as
// the opening's own answers are.
export const SYSTEM_VIEW_QUESTION_ID = "connect" as const;

export type SystemViewQuestionStatus = "draft-awaiting-owner" | "approved";

// Who approved a question's wording, when, and where the approval is written.
export interface SystemViewQuestionApproval {
  readonly by: "owner";
  readonly date: string; // YYYY-MM-DD
  readonly ruling: string; // where the approval is recorded
  readonly words: string; // the owner's answer, verbatim
}

export interface SystemViewQuestion {
  readonly sim: ClaimMapSim;
  // The opening whose showing the answer entry names (`shownSeq`).
  readonly openingId: OpeningId;
  readonly questionId: typeof SYSTEM_VIEW_QUESTION_ID;
  readonly text: string;
  readonly status: SystemViewQuestionStatus;
  // Present exactly when `status` is `approved`.
  readonly approval?: SystemViewQuestionApproval;
}

const RULING_18: SystemViewQuestionApproval = {
  by: "owner",
  date: "2026-12-04",
  ruling: "docs/completion/OWNER-RULINGS-2026-12-04.md row 18",
  words: "5) Those are good.",
};

export const SYSTEM_VIEW_QUESTIONS: { readonly [sim: string]: SystemViewQuestion } = {
  "flooding-model": {
    sim: "flooding-model",
    openingId: "flood-opening",
    questionId: SYSTEM_VIEW_QUESTION_ID,
    text: "How do you think the things that cause floods are connected to one another?",
    status: "approved",
    approval: RULING_18,
  },
  "wildfire-model": {
    sim: "wildfire-model",
    openingId: "wildfire-opening",
    questionId: SYSTEM_VIEW_QUESTION_ID,
    text: "How do you think the things that affect how a wildfire spreads are connected to one another?",
    status: "approved",
    approval: RULING_18,
  },
};

// ---- The request a model would be sent -------------------------------------------------

export const CLAIM_READING_REQUEST_SCHEMA = "hazbot-claim-reading-request/1" as const;
export const CLAIM_READING_REPLY_SCHEMA = "hazbot-claim-reading-reply/1" as const;

// The fixed instruction, the same in every request. A DRAFT: unlike the
// question (approved 2026-12-04, ruling 18), it was not put to the owner
// (docs/completion/012-G16.md). It carries nothing of any record.
export const CLAIM_READING_ASK =
  "Read the student's answer. For each claim in the list that the answer states, in whole or in part, return the claim's id and the words of the answer " +
  "it rests on, each copied exactly as it appears in the answer. Name only ids from the list. Name a claim of kind 'interaction' or 'whole' only when " +
  "the answer itself says the factors act together; never infer it from two separate statements. One answer may state several claims. Return an empty " +
  "list when it states none. Where '[name withheld]' appears, a name was removed; quote it as it appears.";

// One claim of the map as the request lists it: the approved statement's id,
// its approved words and its claim kind (G1). Every claim of the map's
// simulation is listed, in the map's order, misconceptions included.
export interface ClaimReadingClaim {
  readonly id: string;
  readonly words: string;
  readonly kind: string;
}

// What a model would be sent. Nothing but the answer's text and the claim
// list, with a schema tag and the fixed instruction: no session id, no seq, no
// learner id, no page, no other entry of the record, no simulation data. The
// answer is the student's text after the guards of plan 010's scorer request
// (C6's patterns withhold the whole answer: then no request is built; C14's
// name redactor replaces each detected name with "[name withheld]"; the text
// is cut at 600 characters with "[cut]").
export interface ClaimReadingRequest {
  readonly schema: typeof CLAIM_READING_REQUEST_SCHEMA;
  readonly answer: string;
  readonly claims: readonly ClaimReadingClaim[];
  // Always CLAIM_READING_ASK.
  readonly ask: string;
}

// ---- The reply it must give ------------------------------------------------------------

// A closed list: every id one of the request's claims (the map's), no id twice,
// and at least one quote for each, every quote a non-blank span of the answer
// as sent, character for character. No other key. A reply that fails any of
// these is refused whole (reading.ts, claimReadingReplyProblem).
export interface ClaimReadingReplyClaim {
  readonly id: string;
  readonly quotes: readonly string[];
}

export interface ClaimReadingReply {
  readonly schema: typeof CLAIM_READING_REPLY_SCHEMA;
  readonly claims: readonly ClaimReadingReplyClaim[];
}

// ---- The piece it becomes ---------------------------------------------------------------

// A "stated" piece (G6) from a reading of an answer to an open question: the
// claim was named by a reader of the student's own words, not chosen by the
// student on a statement card. `source` marks it as such; `beforeAnyRun` says
// whether no run of the record (completed or abandoned) began before the
// answer's entry, as plan 010's opening items count it
// (packages/reporting/src/opening.ts). `quotes` are the words the reading
// rests on, as they were sent (names replaced). `readBy` is the reader's id
// ("recorded" for canned replies). No score, verdict or rating.
export interface ClaimOpenAnswerPiece {
  readonly source: "open-question";
  readonly openingId: OpeningId;
  readonly questionId: typeof SYSTEM_VIEW_QUESTION_ID;
  // The page the answer was given on (the entry's rung); null when the record had no page yet.
  readonly page: string | null;
  // The answer entry (one saved version) and the showing it answers.
  readonly seq: number;
  readonly shownSeq: number;
  readonly beforeAnyRun: boolean;
  readonly quotes: readonly string[];
  readonly readBy: string;
  readonly assistance: AssistanceState;
  readonly supportSeq: number | null;
}
