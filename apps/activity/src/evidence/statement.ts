import {
  ASSISTANCE_STATES,
  CERTAINTIES,
  EVIDENCE_REF_KINDS,
  FRAME_DIRECTIONS,
  FRAME_OUTCOMES,
  FRAME_VARIABLES,
  NO_EVIDENCE_REASONS,
  PRESENTERS,
  SIBLINGS,
  STATEMENT_RESPONSES,
  type EvidenceDraft,
  type EvidenceEntry,
  type SimRunLifecycle,
} from "@hazbot/contracts";
import { itemView } from "./frames";
import { deriveRunCores } from "./runs";
import { shelf } from "./saved";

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
//  - a posing by a sibling (plan 007, T6): presenter `sibling`, and then, and
//    only then, `sibling` (one of SIBLINGS) and `shownSeq` (a seq: the
//    `action-dispatched` entry that put the sign up, which must, in the
//    record, have put up a sign held by that sibling with the statement's id
//    as its idea and the posing's words as its text). A posing by the page
//    has neither field, exactly as before T6;
//  - an answer: `posedSeq` a seq; `response` agree, disagree or wonder;
//    `evidence` a list of evidence references; agree and disagree cite at
//    least one and carry `prediction: null`; wonder carries a prediction
//    whose `text` is not blank and whose `frame` is null or a fill-in frame
//    (plan 031 unit H, H1: or `prediction: null`, a card-flow Wonder, which then cites nothing);
//    `assistance` one of the seven states; `supportSeq` null or a seq;
//  - plan 012, unit G15: an `opinion` answer ("Can't test -- this statement
//    is an opinion.") has NO `evidence` and NO `prediction` field (it cites
//    no run and predicts nothing); otherwise as any answer;
//  - plan 010, unit C10: an answer MAY carry `certainty`, one of CERTAINTIES
//    (its own amendment; absent when the page did not ask or the student
//    skipped). It is the one optional key; a posing never carries it. Agree
//    and disagree may cite any number of runs here (the card offers one or
//    two); the record's reader does not cap the list.
//  - plan 018, unit I1 (TD2; the owner's answer D1): an agree or disagree MAY instead cite nothing, with an empty
//    `evidence` list and `noEvidence` one of NO_EVIDENCE_REASONS (written after `evidence`). `noEvidence` is allowed
//    on agree and disagree only, and only with an empty list; an agree or disagree without it still needs a run.
//  - plan 016, unit L6c (b) (the owner, 2026-12-07): an evidence reference may be `{kind: "item", item}`, naming a
//    SAVED item by its id (contracts EvidenceRef). Here: `item` is a non-empty string; it is rebuilt as `{kind, item}`.
//    Against the record (statementItemProblem, from statementLinkProblem): the item is on the shelf when the answer is
//    written, and it is of a kind that may be cited (CITABLE_ITEM_KINDS): a `run` whose run is COMPLETED in its
//    frame's view of the record (evidence/frames.ts `frameView`, through that frame's run lifecycle, as the picker
//    lists it). A `moment` is not citable yet (no picker offers one; plan 018 D2 keeps unfinished runs for
//    `runPoint`). A later item kind (an annotated snapshot, the owner's example) adds its own rule here. Completion
//    is checked only where the frames' lifecycles are known (the record's append, evidence/record.ts); a record file
//    being read (export.ts parseExport) checks the shelf and the item kind only.
//  - plan 020, unit PA4 (plan 018 D2; contracts engine.ts `runPoint`): an evidence reference may be
//    `{kind: "runPoint", startedSeq, atSeq}`, an UNFINISHED run of the page's own simulation (paused, or cut by Restart,
//    Reload or a load), which has no run number. Here: two seqs, `atSeq` not before `startedSeq`; rebuilt as
//    `{kind, startedSeq, atSeq}`. Against the record (statementRunPointProblem): both seqs name entries, the start a
//    student-event of the page's simulation; on the record's append (lifecycles known) that event opened a run that is
//    not completed. A completed run is still cited only as `run`.
// Only `statement` entries are looked at; every other kind passes untouched,
// so nothing about how an existing kind is written or read changes.

const POSED_KEYS = ["kind", "statementId", "presenter", "words", "response", "supportSeq"] as const;
// Plan 007, T6: a sibling's posing (evidence.ts, StatementPosedBySiblingEntry).
const SIBLING_POSED_KEYS = ["kind", "statementId", "presenter", "sibling", "words", "response", "supportSeq", "shownSeq"] as const;
// The actions that put words on a sign (plan 008, amendment 3).
const SIGN_WORD_ACTIONS = ["showSigns", "changeSign", "familyDeliberate"];
const ANSWER_KEYS = ["kind", "statementId", "posedSeq", "response", "evidence", "prediction", "assistance", "supportSeq"] as const;
// Plan 012, unit G15: an opinion answer has neither `evidence` nor `prediction`.
const OPINION_KEYS = ["kind", "statementId", "posedSeq", "response", "assistance", "supportSeq"] as const;
// Plan 018, unit I1: an uncited agree or disagree.
const UNCITED_KEYS = ["kind", "statementId", "posedSeq", "response", "evidence", "noEvidence", "prediction", "assistance", "supportSeq"] as const;
// Plan 010, unit C10: the one optional key of an answer.
const OPTIONAL_ANSWER_KEYS = ["certainty"] as const;
const STAMPS = ["seq", "at", "rung"];

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const isSeq = (x: unknown): boolean => Number.isInteger(x) && (x as number) >= 1;
const isText = (x: unknown): boolean => typeof x === "string" && x.trim() !== "";
const oneOf = (values: readonly string[], x: unknown): boolean => typeof x === "string" && values.includes(x);

function refProblem(ref: unknown, i: number): string | null {
  if (!isRecord(ref) || !oneOf(EVIDENCE_REF_KINDS, ref.kind)) return `evidence[${i}] is not an evidence reference`;
  if (ref.kind === "run" && !isSeq(ref.run)) return `evidence[${i}] is a run reference without a run number`;
  // Plan 016, unit L6c (b).
  if (ref.kind === "item" && !isText(ref.item)) return `evidence[${i}] is an item reference without an item id`;
  // Plan 020, unit PA4 (contracts engine.ts `runPoint`): an unfinished run, by the seq that opened it and the seq of
  // the point cited (a pause or the run's end), which cannot come before the start.
  if (ref.kind === "runPoint") {
    if (!isSeq(ref.startedSeq) || !isSeq(ref.atSeq)) return `evidence[${i}] is a run point without startedSeq and atSeq`;
    if ((ref.atSeq as number) < (ref.startedSeq as number)) return `evidence[${i}] is a run point whose atSeq comes before its startedSeq`;
  }
  return null;
}

// Plan 020, unit PA4: why the run points of `x` (a statement answer) cannot follow `earlier`; null when they can, or
// when it cites none. Each names entries in the record: `startedSeq` a student-event of the page's own simulation (no
// `frame`) and `atSeq` an entry at or after it. With `lifecycles` (the record's append), the run that opened at
// `startedSeq` must be a run of the page's simulation (its lifecycle opened one there) that is NOT completed before the
// answer: a completed run is cited by its number (`run`), so a run point is only ever an unfinished run.
export function statementRunPointProblem(x: Record<string, unknown>, earlier: readonly EvidenceEntry[], lifecycles?: FrameLifecycles): string | null {
  if (!Array.isArray(x.evidence)) return null;
  const refs = x.evidence as unknown[];
  if (!refs.some((r) => isRecord(r) && r.kind === "runPoint")) return null;
  const lifecycle = lifecycles?.(null);
  const own = earlier.filter((e) => !(e.kind === "student-event" && e.frame !== undefined));
  for (let i = 0; i < refs.length; i++) {
    const r = refs[i];
    if (!isRecord(r) || r.kind !== "runPoint") continue;
    const start = own.find((e) => e.seq === r.startedSeq);
    if (start === undefined || start.kind !== "student-event") return `evidence[${i}] names startedSeq ${String(r.startedSeq)}, which is no event of the page's simulation in the record`;
    if (!earlier.some((e) => e.seq === r.atSeq)) return `evidence[${i}] names atSeq ${String(r.atSeq)}, which is not in the record`;
    if (lifecycles === undefined) continue;
    if (!lifecycle) return `evidence[${i}] is a run point on a simulation with no run lifecycle`;
    const tracker = lifecycle.create();
    let opened = false;
    for (const e of own) {
      if (e.kind === "session") tracker.observeSession?.(e.seq);
      if (e.kind !== "student-event") continue;
      const t = tracker.observe(e.name, e.data, e.seq);
      if (t.kind === "started" && t.startedSeq === r.startedSeq) opened = true;
      if (t.kind === "completed" && t.startedSeq === r.startedSeq) return `evidence[${i}] is a run point on a completed run (cite it as a run)`;
    }
    if (!opened) return `evidence[${i}] names startedSeq ${String(r.startedSeq)}, which opened no run`;
  }
  return null;
}

// Plan 016, unit L6c (b): the saved item kinds an answer may cite, and why one may not be cited now (null: it may).
// `completed` says whether the run that started at a seq is completed in that frame's view; absent, not checked.
export const CITABLE_ITEM_KINDS: readonly string[] = ["run"];

// A frame's run lifecycle: `null` the page's own simulation, else a companion's key (the `frame` its entries carry).
export type FrameLifecycles = (frame: string | null) => SimRunLifecycle | null | undefined;

// Why the item references of `x` (a statement answer) cannot follow `earlier`; null when they can, or when it cites no
// item. `lifecycles`, when given, decides whether a cited run is completed.
export function statementItemProblem(x: Record<string, unknown>, earlier: readonly EvidenceEntry[], lifecycles?: FrameLifecycles): string | null {
  if (!Array.isArray(x.evidence)) return null;
  const refs = x.evidence as unknown[];
  if (!refs.some((r) => isRecord(r) && r.kind === "item")) return null;
  const onShelf = shelf(earlier);
  for (let i = 0; i < refs.length; i++) {
    const r = refs[i];
    if (!isRecord(r) || r.kind !== "item") continue;
    const saved = onShelf.find((e) => e.item === r.item);
    if (saved === undefined) return `evidence[${i}] names item ${String(r.item)}, which is not on the shelf`;
    if (!CITABLE_ITEM_KINDS.includes(saved.itemKind)) return `evidence[${i}] names a saved ${saved.itemKind}, which cannot be cited`;
    if (lifecycles === undefined) continue;
    const frame = saved.frame ?? null;
    const lifecycle = lifecycles(frame);
    // Plan 019, unit G2b: over the item's setup's view (two setups of one companion never share a span).
    const done = deriveRunCores(itemView(earlier, saved), lifecycle).some((c) => c.core.startedSeq === saved.startedSeq);
    if (!done) return `evidence[${i}] names item ${saved.item}, whose run is not completed`;
  }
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
  const bySibling = posed && x.presenter === "sibling";
  const uncited = !posed && "noEvidence" in x;
  const allowed: readonly string[] = bySibling ? SIBLING_POSED_KEYS : posed ? POSED_KEYS : x.response === "opinion" ? OPINION_KEYS : uncited ? UNCITED_KEYS : ANSWER_KEYS;
  const optional: readonly string[] = posed ? [] : OPTIONAL_ANSWER_KEYS;
  const extra = Object.keys(x).find((k) => !allowed.includes(k) && !optional.includes(k) && !STAMPS.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of a statement ${posed ? "posing" : "answer"}`;
  const missing = allowed.find((k) => !(k in x));
  if (missing !== undefined) return `field "${missing}" is missing`;
  if (x.supportSeq !== null && !isSeq(x.supportSeq)) return "supportSeq is neither null nor a seq";
  if (posed) {
    if (!oneOf(PRESENTERS, x.presenter)) return "presenter is not one of the presenters";
    if (!isText(x.words)) return "words are missing or empty";
    if (bySibling) {
      if (!oneOf(SIBLINGS, x.sibling)) return "sibling is not one of the siblings";
      if (!isSeq(x.shownSeq)) return "shownSeq is not a seq";
    }
    return null;
  }
  if (!oneOf(STATEMENT_RESPONSES, x.response)) return "response is not agree, disagree or wonder (or opinion)";
  if (!isSeq(x.posedSeq)) return "posedSeq is not a seq";
  if (!oneOf(ASSISTANCE_STATES, x.assistance)) return "assistance is not an assistance state";
  if ("certainty" in x && !oneOf(CERTAINTIES, x.certainty)) return "certainty is not one of the certainties";
  // Plan 012, G15: no evidence list and no prediction (the keys check above).
  if (x.response === "opinion") return null;
  if (!Array.isArray(x.evidence)) return "evidence is not a list";
  for (let i = 0; i < x.evidence.length; i++) {
    const p = refProblem(x.evidence[i], i);
    if (p !== null) return p;
  }
  if (uncited) {
    if (x.response !== "agree" && x.response !== "disagree") return "only an agree or disagree may cite no evidence";
    if (!oneOf(NO_EVIDENCE_REASONS, x.noEvidence)) return "noEvidence is not one of the reasons";
    if (x.evidence.length !== 0) return `an ${x.response} with noEvidence cites nothing`;
    if (x.prediction !== null) return `${x.response} carries no prediction`;
    return null;
  }
  if (x.response === "wonder") {
    const p = x.prediction;
    // Plan 031 unit H (H1): a card-flow Wonder carries no prediction, and then cites nothing.
    if (p === null) return x.evidence.length === 0 ? null : "a wonder with no prediction cites nothing";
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
//
// Plan 007, T6: a sibling's posing must follow the `action-dispatched` entry
// (`shownSeq`) that put up a sign held by that sibling, with the statement's
// id as its idea and the posing's words as its text.
// Plan 016, unit L6c (b): and its item references, if any (statementItemProblem; `lifecycles` as there).
export function statementLinkProblem(x: unknown, earlier: readonly EvidenceEntry[], lifecycles?: FrameLifecycles): string | null {
  if (!isRecord(x) || x.kind !== "statement") return null;
  if (x.response === null) return x.presenter === "sibling" ? signLinkProblem(x, earlier) : null;
  const posing = earlier.find((e) => e.seq === x.posedSeq);
  if (posing === undefined || posing.kind !== "statement" || posing.response !== null) {
    return `posedSeq ${String(x.posedSeq)} is not a statement posing in the record`;
  }
  if (posing.statementId !== x.statementId) {
    return `posedSeq ${String(x.posedSeq)} poses ${posing.statementId}, not ${String(x.statementId)}`;
  }
  return statementItemProblem(x, earlier, lifecycles) ?? statementRunPointProblem(x, earlier, lifecycles);
}

function signLinkProblem(x: Record<string, unknown>, earlier: readonly EvidenceEntry[]): string | null {
  const shown = earlier.find((e) => e.seq === x.shownSeq);
  const action = shown?.kind === "action-dispatched" ? (shown.action as { type: string; signs?: unknown; sibling?: unknown; idea?: unknown; text?: unknown }) : null;
  if (!action || !SIGN_WORD_ACTIONS.includes(action.type)) {
    return `shownSeq ${String(x.shownSeq)} is not an action in the record that put up a sign`;
  }
  const signs = Array.isArray(action.signs) ? (action.signs as Record<string, unknown>[]) : [action as Record<string, unknown>];
  const held = signs.find((s) => isRecord(s) && s.sibling === x.sibling);
  if (!held) return `shownSeq ${String(x.shownSeq)} put up no sign held by ${String(x.sibling)}`;
  if (held.idea !== x.statementId) return `the sign ${String(x.sibling)} held has the idea ${String(held.idea)}, not ${String(x.statementId)}`;
  if (held.text !== x.words) return `the sign ${String(x.sibling)} held does not carry the posing's words`;
  return null;
}

// A checked statement draft rebuilt in its fixed key order (evidence.ts), so
// the exported bytes do not depend on how the draft was built. Arrays and the
// prediction are copied, keys in a fixed order too, so the record does not
// hold the caller's objects.
export function orderedStatement(x: StatementDraft): object {
  if (x.response === null) {
    if (x.presenter === "sibling") {
      return { kind: x.kind, statementId: x.statementId, presenter: x.presenter, sibling: x.sibling, words: x.words, response: null, supportSeq: x.supportSeq, shownSeq: x.shownSeq };
    }
    return { kind: x.kind, statementId: x.statementId, presenter: x.presenter, words: x.words, response: null, supportSeq: x.supportSeq };
  }
  // Plan 012, unit G15: no evidence list, no prediction.
  if (x.response === "opinion") {
    return {
      kind: x.kind,
      statementId: x.statementId,
      posedSeq: x.posedSeq,
      response: x.response,
      assistance: x.assistance,
      supportSeq: x.supportSeq,
      ...(x.certainty !== undefined ? { certainty: x.certainty } : {}),
    };
  }
  return {
    kind: x.kind,
    statementId: x.statementId,
    posedSeq: x.posedSeq,
    response: x.response,
    // Plan 016, unit L6c (b): an item reference keeps its id; every other kind is written exactly as before.
    // Plan 020, unit PA4: a run point keeps its two seqs.
    evidence: x.evidence.map((r) =>
      r.kind === "run" ? { kind: r.kind, run: r.run } : r.kind === "item" ? { kind: r.kind, item: r.item } : r.kind === "runPoint" ? { kind: r.kind, startedSeq: r.startedSeq, atSeq: r.atSeq } : { kind: r.kind },
    ),
    // Plan 018, unit I1: only on an uncited answer, so every other answer keeps its bytes.
    ...("noEvidence" in x ? { noEvidence: x.noEvidence } : {}),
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
    // Plan 010, unit C10: last, and only when present (so an answer without
    // it is written byte for byte as before).
    ...(x.certainty !== undefined ? { certainty: x.certainty } : {}),
  };
}
