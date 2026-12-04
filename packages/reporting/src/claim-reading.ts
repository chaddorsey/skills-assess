// Plan 012, unit G16: reading an answer to the system-view question into claims.
// Types and the authored question are in packages/contracts/src/claims/claim-reading.ts.
// It lives in this package, beside plan 010's scorer whose pattern it follows
// and C14's name redactor it applies, because apps/activity's boundary (plan
// 010 C4, apps/activity/src/sims/reporting-boundary.test.ts) lets no app
// source outside a reporting/ folder import this package; everything here
// needs only the contracts.
//
//  - buildClaimReadingRequest(text, map): the request a model would be sent:
//    the answer's text (after plan 010's guards: C6's patterns withhold the
//    whole answer, C14's name redactor replaces detected names, the C6 cut)
//    and the map's claim list, with a schema tag and the fixed instruction.
//    Nothing else: no session id, no seq, no page, no other entry.
//  - claimReadingReplyProblem(request, reply): why a reply is refused, or null.
//  - ClaimReader: the interface a reader implements. It is given the request
//    and nothing else: no transport, no URL, no key. The only implementation here
//    is createRecordedClaimReader, which returns canned replies (fixtures) and
//    makes no request of any kind. The hosted reader waits on plan 010 K4.
//  - readSystemViewAnswers(entries, map, reader): asks the reader about the
//    latest saved version of each `connect` answer in the record, and checks
//    every reply.
//  - withOpenAnswerReadings(states, entries, map, readings): the fold. Each
//    claim a checked reply names gets one "stated" piece (unit G6's heading)
//    marked `source: "open-question"`, with `beforeAnyRun`. With no readings
//    the states are returned unchanged. Reach (G8, apps/activity/src/claims/reach.ts)
//    and the menu (G10) read "stated" as they always have, so they start from
//    what the student said.
//
// Pure apart from the reader's promise: no DOM, no clock, no network, no
// record writes. Nothing here poses, nudges or dispatches anything.
//
// The pattern is plan 010's recorded scorer (./scorer.ts). Two deliberate
// differences, each recorded in docs/completion/012-G16.md: the scorer checks
// no quote (its justification need only be non-blank), whereas a reading's
// quotes must each be a span of the answer as sent; and the scorer returns
// `not-enough-evidence` for a request it has no fixture for, whereas the
// recorded reader refuses (an empty list would say the answer states no claim,
// which is a reading nobody made).

import {
  CLAIM_READING_ASK,
  CLAIM_READING_REPLY_SCHEMA,
  CLAIM_READING_REQUEST_SCHEMA,
  FLOOD_CLAIM_MAP,
  FLOOD_STATEMENTS,
  SYSTEM_VIEW_QUESTION_ID,
  WILDFIRE_CLAIM_MAP,
  WILDFIRE_STATEMENTS,
  type ClaimEvidenceStates,
  type ClaimMap,
  type ClaimMapSim,
  type ClaimOpenAnswerPiece,
  type ClaimReadingClaim,
  type ClaimReadingReply,
  type ClaimReadingRequest,
  type ClaimStatedPiece,
  type EvidenceEntry,
  type OpeningAnswerEntry,
} from "@hazbot/contracts";
import { redactNames } from "./name-redaction";
import { CUT_MARKER, MAX_EXCERPT_CHARS, redactionHits } from "./scorer";

// The simulation a record is of: its session entry's `sim`, absent for wildfire
// (evidence.ts, SessionEntry), as apps/activity/src/claims/runs.ts reads it.
function recordSim(entries: readonly EvidenceEntry[]): string {
  const s = entries.find((e) => e.kind === "session");
  return s && s.kind === "session" ? (s.sim ?? "wildfire-model") : "wildfire-model";
}

// ---- The request ---------------------------------------------------------------------

const wordsOf = (sim: ClaimMapSim): ReadonlyMap<string, string> =>
  new Map(((sim === "wildfire-model" ? WILDFIRE_STATEMENTS : FLOOD_STATEMENTS) as readonly { readonly id: string; readonly words: string }[]).map((s) => [s.id, s.words]));

// Every claim of the map, in the map's order, with its approved words and kind.
export function claimListOf(map: ClaimMap): ClaimReadingClaim[] {
  const words = wordsOf(map.sim);
  return map.claims.map((c) => {
    const w = words.get(c.id);
    if (w === undefined) throw new Error(`claimListOf: ${c.id} has no approved words`);
    return { id: c.id, words: w, kind: c.claimKind };
  });
}

export interface BuiltClaimReadingRequest {
  // Null when a pattern withholds the whole answer: nothing is sent.
  readonly request: ClaimReadingRequest | null;
  // C6's pattern ids the answer matched (empty when none).
  readonly withheld: readonly string[];
  // How many name spans C14's redactor replaced.
  readonly nameSpans: number;
  readonly cut: boolean;
}

// Deterministic: the same text and map give the same bytes.
export function buildClaimReadingRequest(text: string, map: ClaimMap): BuiltClaimReadingRequest {
  const withheld = redactionHits(text);
  if (withheld.length > 0) return { request: null, withheld, nameSpans: 0, cut: false };
  // Names are replaced before the cut, as the scorer does, so a name is never half-cut.
  const red = redactNames(text);
  const points = Array.from(red.text);
  const cut = points.length > MAX_EXCERPT_CHARS;
  const answer = cut ? points.slice(0, MAX_EXCERPT_CHARS).join("") + CUT_MARKER : red.text;
  return {
    request: { schema: CLAIM_READING_REQUEST_SCHEMA, answer, claims: claimListOf(map), ask: CLAIM_READING_ASK },
    withheld: [],
    nameSpans: red.spanCount,
    cut,
  };
}

// ---- The reply -----------------------------------------------------------------------

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const sameKeys = (x: Record<string, unknown>, keys: readonly string[]): boolean => {
  const k = Object.keys(x);
  return k.length === keys.length && keys.every((y) => k.includes(y));
};

// Null when `reply` is a well-formed reply to `request`; else why it is refused.
// Refused: a schema tag other than the reply's or any key outside the shape; a claim id not in
// the request's list (which is the map's: claimListOf); an id twice; a claim
// with no quote; a quote that is blank or is not a span of the answer as sent.
export function claimReadingReplyProblem(request: ClaimReadingRequest, reply: unknown): string | null {
  if (!isRecord(reply) || !sameKeys(reply, ["schema", "claims"])) return "a reply has exactly the keys schema and claims";
  if (reply.schema !== CLAIM_READING_REPLY_SCHEMA) return `schema is not ${CLAIM_READING_REPLY_SCHEMA}`;
  if (!Array.isArray(reply.claims)) return "claims is not a list";
  const ids = new Set(request.claims.map((c) => c.id));
  const seen = new Set<string>();
  for (const c of reply.claims as unknown[]) {
    if (!isRecord(c) || !sameKeys(c, ["id", "quotes"])) return "each claim has exactly the keys id and quotes";
    if (typeof c.id !== "string" || !ids.has(c.id)) return `claim id ${JSON.stringify(String(c.id).slice(0, 40))} is not a claim of the map`;
    if (seen.has(c.id)) return `claim id ${c.id} is named twice`;
    seen.add(c.id);
    if (!Array.isArray(c.quotes) || c.quotes.length === 0) return `${c.id} has no quoted words`;
    for (const q of c.quotes as unknown[]) {
      if (typeof q !== "string" || q.trim() === "") return `${c.id} has a blank quote`;
      if (!request.answer.includes(q)) return `${c.id} quotes words that are not in the answer: ${JSON.stringify(q.slice(0, 40))}`;
    }
  }
  return null;
}

// ---- The reader ------------------------------------------------------------------------

// Given the request and nothing else. A hosted implementation (plan 010 K4)
// would hold its own transport; nothing here supplies one.
export interface ClaimReader {
  readonly id: string;
  read(request: ClaimReadingRequest): Promise<ClaimReadingReply>;
}

// One canned reply, as a fixture file holds it: the simulation whose map the
// request lists, the answer as sent (after the guards) and the reply.
export interface RecordedClaimReading {
  readonly sim: ClaimMapSim;
  readonly answer: string;
  readonly reply: unknown;
}

const MAPS: Readonly<Record<ClaimMapSim, ClaimMap>> = { "wildfire-model": WILDFIRE_CLAIM_MAP, "flooding-model": FLOOD_CLAIM_MAP };
const keyOf = (r: { readonly answer: string; readonly claims: readonly { readonly id: string }[] }): string => `${r.claims.map((c) => c.id).join(",")}\u0000${r.answer}`;

// Reads canned replies; calls no model and makes no request of any kind. Throws
// when a fixture's reply is refused by claimReadingReplyProblem against the
// request it answers, or when two fixtures share a key. `read` refuses a request
// it has no fixture for.
export function createRecordedClaimReader(fixtures: readonly RecordedClaimReading[]): ClaimReader {
  const byKey = new Map<string, ClaimReadingReply>();
  for (const fx of fixtures) {
    const map = MAPS[fx.sim];
    if (map === undefined) throw new Error(`recorded reading: no claim map for ${String(fx.sim)}`);
    const request: ClaimReadingRequest = { schema: CLAIM_READING_REQUEST_SCHEMA, answer: fx.answer, claims: claimListOf(map), ask: CLAIM_READING_ASK };
    const problem = claimReadingReplyProblem(request, fx.reply);
    if (problem !== null) throw new Error(`recorded reading (${fx.sim}, ${JSON.stringify(fx.answer.slice(0, 40))}): refused: ${problem}`);
    const key = keyOf(request);
    if (byKey.has(key)) throw new Error(`two recorded readings share the answer ${JSON.stringify(fx.answer.slice(0, 40))}`);
    byKey.set(key, fx.reply as ClaimReadingReply);
  }
  return {
    id: "recorded",
    async read(request) {
      const hit = byKey.get(keyOf(request));
      if (hit === undefined) throw new Error("recorded reader: no recorded reply for this request");
      return hit;
    },
  };
}

// ---- Asking about the record's answers --------------------------------------------------

// One checked reading of one answer entry.
export interface ClaimReading {
  readonly answerSeq: number;
  readonly readBy: string;
  readonly request: ClaimReadingRequest;
  readonly reply: ClaimReadingReply;
}

const isSystemViewAnswer = (e: EvidenceEntry): e is OpeningAnswerEntry => e.kind === "opening" && e.phase === "answer" && e.questionId === SYSTEM_VIEW_QUESTION_ID;

// The latest saved version of each showing's `connect` answer (earlier versions
// are the same answer before the student's last edit, as plan 010's opening
// items count them), in record order.
export function systemViewAnswers(entries: readonly EvidenceEntry[]): OpeningAnswerEntry[] {
  const latest = new Map<string, OpeningAnswerEntry>();
  for (const e of entries) {
    if (!isSystemViewAnswer(e)) continue;
    const key = `${e.openingId}\u0000${e.shownSeq}`;
    const cur = latest.get(key);
    if (cur === undefined || e.version > cur.version) latest.set(key, e);
  }
  return [...latest.values()].sort((a, b) => a.seq - b.seq);
}

// Asks `reader` about each answer (one at a time, in record order); an answer
// a pattern withholds is not sent and gets no reading. Rejects when a reply is
// refused.
export async function readSystemViewAnswers(entries: readonly EvidenceEntry[], map: ClaimMap, reader: ClaimReader): Promise<ClaimReading[]> {
  const out: ClaimReading[] = [];
  for (const a of systemViewAnswers(entries)) {
    const { request } = buildClaimReadingRequest(a.text, map);
    if (request === null) continue;
    const reply = await reader.read(request);
    const problem = claimReadingReplyProblem(request, reply);
    if (problem !== null) throw new Error(`reading of seq ${a.seq} by ${reader.id} refused: ${problem}`);
    out.push({ answerSeq: a.seq, readBy: reader.id, request, reply });
  }
  return out;
}

// ---- The fold ---------------------------------------------------------------------------

// True when no run of the record (completed or abandoned) began before `seq`:
// a run begins with the simulation's SimulationStarted event; an `abandoned`
// entry names its start too.
function beforeAnyRun(entries: readonly EvidenceEntry[], seq: number): boolean {
  return !entries.some(
    (e) => (e.kind === "student-event" && e.name === "SimulationStarted" && e.seq < seq) || (e.kind === "abandoned" && e.startedSeq < seq),
  );
}

// The open-question pieces for each claim, from checked readings. Throws when
// a reading does not name a `connect` answer of this record, when its request
// is not the one this answer and map build (so a reply cannot be moved to
// another answer), or when its reply is refused.
export function openAnswerPieces(entries: readonly EvidenceEntry[], map: ClaimMap, readings: readonly ClaimReading[]): Map<string, ClaimOpenAnswerPiece[]> {
  const out = new Map<string, ClaimOpenAnswerPiece[]>();
  for (const r of readings) {
    const a = entries.find((e) => e.seq === r.answerSeq);
    if (a === undefined || !isSystemViewAnswer(a)) throw new Error(`a reading names seq ${r.answerSeq}, which is not an answer to the system-view question in this record`);
    const built = buildClaimReadingRequest(a.text, map).request;
    if (built === null || JSON.stringify(built) !== JSON.stringify(r.request)) throw new Error(`the reading of seq ${r.answerSeq} is not of this answer and this map`);
    const problem = claimReadingReplyProblem(built, r.reply);
    if (problem !== null) throw new Error(`the reading of seq ${r.answerSeq} is refused: ${problem}`);
    for (const c of r.reply.claims) {
      const piece: ClaimOpenAnswerPiece = {
        source: "open-question",
        openingId: a.openingId,
        questionId: SYSTEM_VIEW_QUESTION_ID,
        page: a.rung,
        seq: a.seq,
        shownSeq: a.shownSeq,
        beforeAnyRun: beforeAnyRun(entries, a.seq),
        quotes: [...c.quotes],
        readBy: r.readBy,
        assistance: a.assistance,
        supportSeq: a.supportSeq,
      };
      out.set(c.id, [...(out.get(c.id) ?? []), piece]);
    }
  }
  return out;
}

// G6's states with each reading's pieces added under "stated", every heading's
// pieces in seq order. With no readings, `states` comes back as it was.
export function withOpenAnswerReadings(
  states: ClaimEvidenceStates,
  entries: readonly EvidenceEntry[],
  map: ClaimMap,
  readings: readonly ClaimReading[],
): ClaimEvidenceStates<ClaimStatedPiece> {
  if (states.sim !== map.sim) throw new Error(`withOpenAnswerReadings: the states are of ${states.sim}, the map of ${map.sim}`);
  const sim = recordSim(entries);
  if (sim !== map.sim) throw new Error(`withOpenAnswerReadings: the record is of ${sim}, the claim map of ${map.sim}`);
  if (readings.length === 0) return states;
  const pieces = openAnswerPieces(entries, map, readings);
  return {
    ...states,
    claims: states.claims.map((c) => {
      const add = pieces.get(c.id);
      if (add === undefined) return c;
      // G6 always derives "stated"; were it ever not derivable, a named claim's pieces must not vanish silently.
      if (!c.stated.derivable) throw new Error(`withOpenAnswerReadings: ${c.id}'s stated heading is not derivable`);
      const all: ClaimStatedPiece[] = [...c.stated.pieces, ...add].sort((x, y) => x.seq - y.seq);
      return { ...c, stated: { ...c.stated, pieces: all } };
    }),
  };
}
