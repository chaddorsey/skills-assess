import {
  ASSISTANCE_STATES,
  EVIDENCE_REF_KINDS,
  FRAME_DIRECTIONS,
  FRAME_OUTCOMES,
  FRAME_VARIABLES,
  PRESENTERS,
  STATEMENT_RESPONSES,
  type EvidenceDraft,
  type EvidenceEntry,
} from "@hazbot/contracts";

type StatementDraft = Extract<EvidenceDraft, { kind: "statement" }>;

// The runtime check for `statement` entries (plan 007, unit T2). The types in
// packages/contracts/src/evidence.ts say what TypeScript can; this says the
// rest, for entries that arrive as data: a record file being read (parseJsonl)
// and a draft being appended (createRecord's append). Contracts exports no
// function (K4), so the check lives here.
//
// What it requires (evidence.ts, StatementEntry):
//  - every entry: a non-empty `statementId`, and no field outside its shape
//    (so no score, verdict or rating can ride along);
//  - a posing (`response: null`): `presenter` one of PRESENTERS (hazbot,
//    activity and, since plan 008 reached `main`, sibling), non-empty
//    `words`, `supportSeq` null or a seq;
//  - an answer: `posedSeq` a seq; `response` agree, disagree or wonder;
//    `evidence` a list of evidence references; agree and disagree cite at
//    least one and carry `prediction: null`; wonder carries a prediction
//    whose `text` is not blank and whose `frame` is null or a fill-in frame;
//    `assistance` one of the seven states; `supportSeq` null or a seq.
// Only `statement` entries are looked at; every other kind passes untouched,
// so nothing about how an existing kind is written or read changes.

const POSED_KEYS = ["kind", "statementId", "presenter", "words", "response", "supportSeq"] as const;
const ANSWER_KEYS = ["kind", "statementId", "posedSeq", "response", "evidence", "prediction", "assistance", "supportSeq"] as const;
const STAMPS = ["seq", "at", "rung"];

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const isSeq = (x: unknown): boolean => Number.isInteger(x) && (x as number) >= 1;
const isText = (x: unknown): boolean => typeof x === "string" && x.trim() !== "";
const oneOf = (values: readonly string[], x: unknown): boolean => typeof x === "string" && values.includes(x);

function refProblem(ref: unknown, i: number): string | null {
  if (!isRecord(ref) || !oneOf(EVIDENCE_REF_KINDS, ref.kind)) return `evidence[${i}] is not an evidence reference`;
  if (ref.kind === "run" && !isSeq(ref.run)) return `evidence[${i}] is a run reference without a run number`;
  return null;
}

function frameProblem(frame: unknown): string | null {
  if (frame === null) return null;
  if (
    !isRecord(frame) ||
    !oneOf(FRAME_VARIABLES, frame.variable) ||
    !oneOf(FRAME_OUTCOMES, frame.outcome) ||
    !oneOf(FRAME_DIRECTIONS, frame.direction) ||
    Object.keys(frame).length !== 3
  ) {
    return "prediction.frame is neither null nor a fill-in frame";
  }
  return null;
}

// Why `x` (an entry, or a draft without seq/at/rung) is not a well-formed
// `statement` entry; null when it is, or when it is not a statement at all.
export function statementProblem(x: unknown): string | null {
  if (!isRecord(x) || x.kind !== "statement") return null;
  if (!isText(x.statementId)) return "statementId is missing or empty";
  const posed = x.response === null;
  const allowed: readonly string[] = posed ? POSED_KEYS : ANSWER_KEYS;
  const extra = Object.keys(x).find((k) => !allowed.includes(k) && !STAMPS.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of a statement ${posed ? "posing" : "answer"}`;
  const missing = allowed.find((k) => !(k in x));
  if (missing !== undefined) return `field "${missing}" is missing`;
  if (x.supportSeq !== null && !isSeq(x.supportSeq)) return "supportSeq is neither null nor a seq";
  if (posed) {
    if (!oneOf(PRESENTERS, x.presenter)) return "presenter is not one of the presenters";
    if (!isText(x.words)) return "words are missing or empty";
    return null;
  }
  if (!oneOf(STATEMENT_RESPONSES, x.response)) return "response is not agree, disagree or wonder";
  if (!isSeq(x.posedSeq)) return "posedSeq is not a seq";
  if (!oneOf(ASSISTANCE_STATES, x.assistance)) return "assistance is not an assistance state";
  if (!Array.isArray(x.evidence)) return "evidence is not a list";
  for (let i = 0; i < x.evidence.length; i++) {
    const p = refProblem(x.evidence[i], i);
    if (p !== null) return p;
  }
  if (x.response === "wonder") {
    const p = x.prediction;
    if (!isRecord(p)) return "wonder needs a prediction";
    if (!isText(p.text)) return "wonder needs a prediction with text";
    if (Object.keys(p).some((k) => k !== "text" && k !== "frame") || !("frame" in p)) return "prediction is not {text, frame}";
    return frameProblem(p.frame);
  }
  if (x.evidence.length === 0) return `${x.response} needs at least one piece of evidence`;
  if (x.prediction !== null) return `${x.response} carries no prediction`;
  return null;
}

// Why an answer cannot follow `earlier` in a record: its `posedSeq` must be
// an earlier posing of the same statement. Null when it can (or for a posing,
// or another kind).
export function statementLinkProblem(x: unknown, earlier: readonly EvidenceEntry[]): string | null {
  if (!isRecord(x) || x.kind !== "statement" || x.response === null) return null;
  const posing = earlier.find((e) => e.seq === x.posedSeq);
  if (posing === undefined || posing.kind !== "statement" || posing.response !== null) {
    return `posedSeq ${String(x.posedSeq)} is not a statement posing in the record`;
  }
  if (posing.statementId !== x.statementId) {
    return `posedSeq ${String(x.posedSeq)} poses ${posing.statementId}, not ${String(x.statementId)}`;
  }
  return null;
}

// A checked statement draft rebuilt in its fixed key order (evidence.ts), so
// the exported bytes do not depend on how the draft was built. Arrays and the
// prediction are copied, keys in a fixed order too, so the record does not
// hold the caller's objects.
export function orderedStatement(x: StatementDraft): object {
  if (x.response === null) {
    return { kind: x.kind, statementId: x.statementId, presenter: x.presenter, words: x.words, response: null, supportSeq: x.supportSeq };
  }
  return {
    kind: x.kind,
    statementId: x.statementId,
    posedSeq: x.posedSeq,
    response: x.response,
    evidence: x.evidence.map((r) => (r.kind === "run" ? { kind: r.kind, run: r.run } : { kind: r.kind })),
    prediction:
      x.prediction === null
        ? null
        : {
            text: x.prediction.text,
            frame:
              x.prediction.frame === null
                ? null
                : { variable: x.prediction.frame.variable, outcome: x.prediction.frame.outcome, direction: x.prediction.frame.direction },
          },
    assistance: x.assistance,
    supportSeq: x.supportSeq,
  };
}
