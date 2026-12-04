import {
  ASSISTANCE_STATES,
  OPENING_FORMS,
  OPENING_IDS,
  OPENING_QUESTION_IDS,
  type EvidenceDraft,
  type EvidenceEntry,
} from "@hazbot/contracts";

type OpeningDraft = Extract<EvidenceDraft, { kind: "opening" }>;

// The runtime check for `opening` entries (plan 010, unit C11), modelled on
// statement.ts: the types in packages/contracts/src/evidence.ts say what
// TypeScript can; this says the rest, for entries that arrive as data (a
// record file being read, parseJsonl) and a draft being appended (createRecord).
//
// What it requires (evidence.ts, OpeningEntry):
//  - every entry: `openingId` one of OPENING_IDS, `phase` one of shown, answer,
//    dismissed, and no field outside its phase's shape (so no score, verdict
//    or rating can ride along);
//  - `shown`: `form` modal or beside;
//  - `answer`: `shownSeq` a seq; `questionId` know, wonder or connect (plan 012
//    G16); `question` and
//    `text` not blank (an empty answer writes nothing); `version` a whole
//    number from 1; `previousSeq` null exactly for version 1, else a seq;
//    `assistance` one of the seven states; `supportSeq` null or a seq;
//  - `dismissed`: `shownSeq` a seq.
// Only `opening` entries are looked at; every other kind passes untouched.

const SHOWN_KEYS = ["kind", "openingId", "phase", "form"] as const;
const ANSWER_KEYS = ["kind", "openingId", "phase", "shownSeq", "questionId", "question", "text", "version", "previousSeq", "assistance", "supportSeq"] as const;
const DISMISSED_KEYS = ["kind", "openingId", "phase", "shownSeq"] as const;
const STAMPS = ["seq", "at", "rung"];

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const isSeq = (x: unknown): boolean => Number.isInteger(x) && (x as number) >= 1;
const isText = (x: unknown): boolean => typeof x === "string" && x.trim() !== "";
const oneOf = (values: readonly string[], x: unknown): boolean => typeof x === "string" && values.includes(x);

// Why `x` (an entry, or a draft without seq/at/rung) is not a well-formed
// `opening` entry; null when it is, or when it is not an opening entry at all.
export function openingProblem(x: unknown): string | null {
  if (!isRecord(x) || x.kind !== "opening") return null;
  if (!oneOf(OPENING_IDS, x.openingId)) return "openingId is not one of the openings";
  const allowed: readonly string[] | undefined =
    x.phase === "shown" ? SHOWN_KEYS : x.phase === "answer" ? ANSWER_KEYS : x.phase === "dismissed" ? DISMISSED_KEYS : undefined;
  if (allowed === undefined) return "phase is not shown, answer or dismissed";
  const extra = Object.keys(x).find((k) => !allowed.includes(k) && !STAMPS.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of an opening ${String(x.phase)} entry`;
  const missing = allowed.find((k) => !(k in x));
  if (missing !== undefined) return `field "${missing}" is missing`;
  if (x.phase === "shown") return oneOf(OPENING_FORMS, x.form) ? null : "form is not modal or beside";
  if (!isSeq(x.shownSeq)) return "shownSeq is not a seq";
  if (x.phase === "dismissed") return null;
  if (!oneOf(OPENING_QUESTION_IDS, x.questionId)) return "questionId is not one of the opening questions (know, wonder, connect)";
  if (!isText(x.question)) return "question is missing or empty";
  if (!isText(x.text)) return "text is missing or empty (an empty answer writes nothing)";
  if (!Number.isInteger(x.version) || (x.version as number) < 1) return "version is not a whole number from 1";
  if (x.version === 1 ? x.previousSeq !== null : !isSeq(x.previousSeq)) return "previousSeq is null exactly for version 1, else a seq";
  if (!oneOf(ASSISTANCE_STATES, x.assistance)) return "assistance is not an assistance state";
  if (x.supportSeq !== null && !isSeq(x.supportSeq)) return "supportSeq is neither null nor a seq";
  return null;
}

// Why an opening entry cannot follow `earlier` in a record: an answer or a
// dismissal must name an earlier `shown` entry of the same opening; an
// answer's `previousSeq` must be the previous version of the same question of
// the same opening. Null when it can (or for a `shown` entry, or another kind).
export function openingLinkProblem(x: unknown, earlier: readonly EvidenceEntry[]): string | null {
  if (!isRecord(x) || x.kind !== "opening" || x.phase === "shown") return null;
  const shown = earlier.find((e) => e.seq === x.shownSeq);
  if (shown === undefined || shown.kind !== "opening" || shown.phase !== "shown" || shown.openingId !== x.openingId) {
    return `shownSeq ${String(x.shownSeq)} is not a showing of ${String(x.openingId)} in the record`;
  }
  if (x.phase !== "answer" || x.previousSeq === null) return null;
  const prev = earlier.find((e) => e.seq === x.previousSeq);
  if (
    prev === undefined ||
    prev.kind !== "opening" ||
    prev.phase !== "answer" ||
    prev.openingId !== x.openingId ||
    prev.questionId !== x.questionId ||
    prev.version !== (x.version as number) - 1
  ) {
    return `previousSeq ${String(x.previousSeq)} is not version ${(x.version as number) - 1} of ${String(x.questionId)}`;
  }
  return null;
}

// A checked opening draft rebuilt in its fixed key order (evidence.ts), so the
// exported bytes do not depend on how the draft was built.
export function orderedOpening(x: OpeningDraft): object {
  if (x.phase === "shown") return { kind: x.kind, openingId: x.openingId, phase: x.phase, form: x.form };
  if (x.phase === "dismissed") return { kind: x.kind, openingId: x.openingId, phase: x.phase, shownSeq: x.shownSeq };
  return {
    kind: x.kind,
    openingId: x.openingId,
    phase: x.phase,
    shownSeq: x.shownSeq,
    questionId: x.questionId,
    question: x.question,
    text: x.text,
    version: x.version,
    previousSeq: x.previousSeq,
    assistance: x.assistance,
    supportSeq: x.supportSeq,
  };
}
