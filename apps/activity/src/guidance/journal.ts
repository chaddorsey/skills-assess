// Plan 033, unit G1 (docs/completion/033-G1.md): the journal of pedagogical interactions. An append-only list of
// rows (contracts guidance.ts JournalRow) kept BESIDE the native evidence record and never written into it. Two
// sinks with one contract: the memory sink keeps and checks every row (replay, tests, the inspector); the no-op sink
// keeps nothing (a page that observes nothing). A row is checked before it takes an index:
//  - its index is the next one (out-of-order rows are refused), and `atSeq` never goes backwards;
//  - an identical resend of a stored `eventId` is a no-op; a different row with that `eventId` is refused;
//  - a decision needs an earlier boundary or detection of its opportunity (no orphan decisions);
//  - nothing it names lies beyond what it could know: basis seqs, a learner seq, a native seq and a cutoff's
//    `throughSeq` are at or before its `atSeq`, and a cutoff's journal index is before its own;
//  - an episode closes once; a closure needs a delivery of that episode; an opportunity's pending work is withdrawn once;
//  - every string in it is a CODE (letters, digits and `:_.#@/+=-`, at most 120 characters, no spaces), so a
//    sentence a learner wrote cannot be put in a row by mistake.
import {
  INTERACTION_EVENT_TYPES,
  INTERACTION_SCHEMA,
  type JournalDraft,
  type JournalHeader,
  type JournalRow,
  type JournalSink,
  NTO_RUBRIC,
} from "@hazbot/contracts";
import { isDecisionCode } from "./codes";

export const JOURNAL_CODE = /^[A-Za-z0-9:_.#@/+=-]{0,120}$/;

const isSeq = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;

// The first string anywhere in `x` that is not a code, or null.
export function nonCodeString(x: unknown): string | null {
  if (typeof x === "string") return JOURNAL_CODE.test(x) ? null : x;
  if (Array.isArray(x)) {
    for (const v of x) {
      const bad = nonCodeString(v);
      if (bad !== null) return bad;
    }
    return null;
  }
  if (x !== null && typeof x === "object") {
    for (const v of Object.values(x)) {
      const bad = nonCodeString(v);
      if (bad !== null) return bad;
    }
  }
  return null;
}

const canon = (row: Omit<JournalRow, "j">): string => JSON.stringify(row);

// Why `row` may not follow `earlier`, or null. `row.j` must already be set to the index it would take.
export function journalRowProblem(row: JournalRow, earlier: readonly JournalRow[]): string | null {
  if (row.schema !== INTERACTION_SCHEMA) return `unknown schema ${JSON.stringify(row.schema)}`;
  if (row.j !== earlier.length) return `journal index ${row.j} is out of order (the next index is ${earlier.length})`;
  if (!isSeq(row.atSeq)) return "atSeq is not a seq";
  const last = earlier.at(-1);
  if (last && row.atSeq < last.atSeq) return `atSeq ${row.atSeq} goes back before ${last.atSeq}`;
  if (last && (row.generation !== last.generation || row.visit !== last.visit)) return "the row belongs to another generation or visit";
  if (typeof row.eventId !== "string" || row.eventId === "") return "eventId is missing";
  if (typeof row.opportunityId !== "string" || row.opportunityId === "") return "opportunityId is missing";
  if (earlier.some((r) => r.eventId === row.eventId)) return `eventId ${row.eventId} is already used by a different row`;
  const p = row.payload;
  if (p === null || typeof p !== "object" || !(INTERACTION_EVENT_TYPES as readonly string[]).includes(p.type)) return "payload is not a known interaction event";
  const bad = nonCodeString(row);
  if (bad !== null) return `a string in the row is not a code (${bad.length} characters): rows never carry free text`;
  const mine = earlier.filter((r) => r.opportunityId === row.opportunityId);
  const beyond = (seq: number, what: string): string | null => (seq > row.atSeq ? `${what} ${seq} is beyond the row's cutoff (atSeq ${row.atSeq})` : null);
  switch (p.type) {
    case "boundary": {
      const b = beyond(p.cutoff.throughSeq, "the boundary's throughSeq");
      if (b) return b;
      if (p.cutoff.throughJournalIndex >= row.j) return "the boundary's journal cutoff is not before the row";
      return null;
    }
    case "detected": {
      for (const s of p.basis) {
        const b = beyond(s, "evidence reference");
        if (b) return b;
      }
      return null;
    }
    case "decision": {
      if (!isDecisionCode(p.code)) return `decision code ${JSON.stringify(p.code)} is not one of the closed codes`;
      if (typeof row.decisionId !== "string") return "a decision has no decisionId";
      if (!mine.some((r) => r.payload.type === "boundary" || r.payload.type === "detected")) return `orphan decision: opportunity ${row.opportunityId} has no boundary or detection before it`;
      const b = beyond(p.cutoff.throughSeq, "the decision's throughSeq");
      if (b) return b;
      if (p.cutoff.throughJournalIndex >= row.j) return "the decision's journal cutoff is not before the row";
      return null;
    }
    case "exchange":
      return typeof row.exchangeId === "string" ? null : "an exchange has no exchangeId";
    case "delivery": {
      if (typeof row.episodeId !== "string") return "a delivery has no episodeId";
      if (earlier.some((r) => r.episodeId === row.episodeId && r.payload.type === "closure")) return `episode ${row.episodeId} is already closed`;
      return p.nativeSeq === null ? null : beyond(p.nativeSeq, "the delivery's native seq");
    }
    case "closure": {
      if (typeof row.episodeId !== "string") return "a closure has no episodeId";
      const episode = earlier.filter((r) => r.episodeId === row.episodeId);
      if (episode.some((r) => r.payload.type === "closure")) return `a second terminal event for episode ${row.episodeId}`;
      if (!episode.some((r) => r.payload.type === "delivery")) return `episode ${row.episodeId} has no delivery to close`;
      return null;
    }
    case "withdrawal":
      if (!isDecisionCode(p.code)) return `withdrawal code ${JSON.stringify(p.code)} is not one of the closed codes`;
      return mine.some((r) => r.payload.type === "withdrawal") ? `opportunity ${row.opportunityId} is already withdrawn` : null;
    case "learner":
      return beyond(p.seq, "the learner action's seq");
    case "interpretation":
      // An observed-act reading (rubric nto.v1) names the episode it read and gives at least one code.
      if (p.rubric === NTO_RUBRIC) {
        if (row.episodeId === undefined) return "an observed-act interpretation names no episode";
        if (!Array.isArray(p.codes) || p.codes.length === 0) return "an observed-act interpretation carries no code";
        if (!earlier.some((r) => r.episodeId === row.episodeId && r.payload.type === "delivery")) return `episode ${row.episodeId} has no delivery to interpret`;
      }
      return beyond(p.effectiveCutoff.throughSeq, "the interpretation's throughSeq");
    default:
      return null;
  }
}

// A whole journal read from elsewhere (an export, a fixture): the first problem, or null.
export function journalProblem(rows: readonly JournalRow[]): string | null {
  for (let i = 0; i < rows.length; i++) {
    const problem = journalRowProblem(rows[i]!, rows.slice(0, i));
    if (problem !== null) return `row ${i}: ${problem}`;
  }
  return null;
}

function stamp(header: JournalHeader, j: number, d: JournalDraft): JournalRow {
  // A fixed key order, so a journal's bytes do not depend on how a draft was built.
  return {
    schema: INTERACTION_SCHEMA,
    generation: header.generation,
    visit: header.visit,
    j,
    atSeq: d.atSeq,
    elapsedMs: d.elapsedMs,
    eventId: d.eventId,
    opportunityId: d.opportunityId,
    ...(d.decisionId !== undefined ? { decisionId: d.decisionId } : {}),
    ...(d.episodeId !== undefined ? { episodeId: d.episodeId } : {}),
    ...(d.exchangeId !== undefined ? { exchangeId: d.exchangeId } : {}),
    ...(d.parentId !== undefined ? { parentId: d.parentId } : {}),
    payload: d.payload,
  };
}

// `restored`: rows kept from before (a reload, an import). They must be this journal's own: the same generation and
// visit as the header, and a valid journal. Another learner's or another visit's rows are refused, never mixed in.
export function createMemorySink(header: JournalHeader, restored: readonly JournalRow[] = []): JournalSink {
  for (const r of restored) {
    if (r.generation !== header.generation || r.visit !== header.visit) throw new Error("journal restore refused: the rows belong to another generation or visit");
  }
  const bad = journalProblem(restored);
  if (bad !== null) throw new Error(`journal restore refused: ${bad}`);
  const kept: JournalRow[] = restored.slice();
  return {
    header,
    keeps: true,
    append(draft) {
      const same = kept.find((r) => r.eventId === draft.eventId);
      if (same) {
        const { j: _j, ...stored } = same;
        const { j: _k, ...again } = stamp(header, same.j, draft);
        if (canon(stored) === canon(again)) return same;
        throw new Error(`journal row refused: eventId ${draft.eventId} is already used by a different row`);
      }
      const row = stamp(header, kept.length, draft);
      const problem = journalRowProblem(row, kept);
      if (problem !== null) throw new Error(`journal row refused: ${problem}`);
      kept.push(row);
      return row;
    },
    rows: () => kept.slice(),
  };
}

export function createNoopSink(header: JournalHeader): JournalSink {
  return { header, keeps: false, append: () => null, rows: () => [] };
}

export const journalJsonl = (rows: readonly JournalRow[]): string => rows.map((r) => JSON.stringify(r) + "\n").join("");
