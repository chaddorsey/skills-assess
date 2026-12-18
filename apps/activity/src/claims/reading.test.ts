// Plan 012, unit G16: the system-view question and the reading of its answer
// into claims, with recorded (canned) replies only. Every "Done when" clause of
// the unit is asserted here (docs/completion/012-G16.md maps each test to its
// clause):
//  - an answer that relates two factors yields "stated" evidence under two
//    claims, and under the interaction claim only if the reply names it;
//  - a reply naming a claim id not in the map is refused;
//  - the request holds no session id and nothing but the answer's text and the
//    claim list;
//  - no network request is made (the reader takes no transport; every network
//    entry point throws and is counted during every test of this file);
//  - nothing is posed or nudged by rule (the fold writes nothing, imports
//    nothing that poses, and no move is offered for the question).
// The replies are fixtures/claims-reading/*.json, written by hand: no model
// has read any answer.
import http from "node:http";
import https from "node:https";
import { readFileSync } from "node:fs";
import {
  CLAIM_READING_ASK,
  CLAIM_READING_REQUEST_SCHEMA,
  EVIDENCE_KINDS,
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  MOVES,
  MOVES_NOT_BUILT,
  OPENING_QUESTION_IDS,
  OPENINGS,
  SYSTEM_VIEW_QUESTIONS,
  WILDFIRE_CLAIM_MAP,
  type ClaimOpenAnswerPiece,
  type ClaimReadingRequest,
  type ClaimStatedPiece,
  type EvidenceEntry,
} from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { openingLinkProblem, openingProblem } from "../evidence/opening";
import { SyntheticStream } from "../sims/flooding-model/facts-fixtures.testkit";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { deriveExperiences } from "./experiences";
import { ROOT, loadedFixtures } from "./load.testkit";
import { deriveTransitionMenu } from "./menu";
import { deriveClaimsWithinReach } from "./reach";
import {
  buildClaimReadingRequest,
  claimListOf,
  claimReadingReplyProblem,
  createRecordedClaimReader,
  openAnswerPieces,
  readSystemViewAnswers,
  systemViewAnswers,
  withOpenAnswerReadings,
  type ClaimReader,
  type ClaimReading,
  type RecordedClaimReading,
} from "@hazbot/reporting";
import { deriveClaimStates } from "./state";

const SESSION = "sess-g16-PRIVATE-4b1d";
const DECOY = "DECOY-KNOW-ANSWER-91c2";
const FLOOD_ANSWER =
  "Lots of rain makes the river rise and spill onto the low land next to it. If the water table is already high, even a smaller storm floods it.";

const READINGS_DIR = new URL("fixtures/claims-reading/", ROOT);
const recorded = (name: string): RecordedClaimReading[] =>
  (JSON.parse(readFileSync(new URL(`${name}.json`, READINGS_DIR), "utf8")) as { readings: RecordedClaimReading[] }).readings;

// ---- The network is made to throw during every test in this file --------------
const calls: string[] = [];
const saved: Record<string, unknown> = {};
beforeEach(() => {
  const g = globalThis as Record<string, unknown>;
  for (const k of ["fetch", "XMLHttpRequest", "WebSocket"]) {
    saved[k] = g[k];
    g[k] = () => {
      calls.push(k);
      throw new Error(`${k} was called`);
    };
  }
  for (const [name, mod] of [["http", http], ["https", https]] as const) {
    for (const fn of ["request", "get"] as const) {
      saved[`${name}.${fn}`] = mod[fn];
      (mod as unknown as Record<string, unknown>)[fn] = () => {
        calls.push(`${name}.${fn}`);
        throw new Error(`${name}.${fn} was called`);
      };
    }
  }
});
afterEach(() => {
  const g = globalThis as Record<string, unknown>;
  for (const k of ["fetch", "XMLHttpRequest", "WebSocket"]) g[k] = saved[k];
  for (const [name, mod] of [["http", http], ["https", https]] as const) {
    for (const fn of ["request", "get"] as const) (mod as unknown as Record<string, unknown>)[fn] = saved[`${name}.${fn}`];
  }
  expect(calls).toEqual([]);
});

// ---- Records ----------------------------------------------------------------------

type Rec = ReturnType<typeof createRecord>;

function floodRecord(sessionId = SESSION): Rec {
  let t = 1796084130000;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId, runLifecycle: floodRunLifecycle });
  r.setRung("a1p7");
  return r;
}

function wildfireRecord(sessionId = SESSION): Rec {
  let t = 1795154100000;
  const r = createRecord({ store: createMemoryStore(), now: () => ++t, sessionId });
  r.setRung("a2p3");
  return r;
}

// One showing of the simulation's opening with the system-view question
// answered (and, when given, a `know` answer first). Returns the answer entry.
function askSystemView(r: Rec, sim: "flooding-model" | "wildfire-model", text: string, know?: string): EvidenceEntry {
  const q = SYSTEM_VIEW_QUESTIONS[sim]!;
  const shown = r.append({ kind: "opening", openingId: q.openingId, phase: "shown", form: "beside" });
  if (know !== undefined) {
    r.append({ kind: "opening", openingId: q.openingId, phase: "answer", shownSeq: shown.seq, questionId: "know", question: "Q?", text: know, version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null });
  }
  const a = r.append({ kind: "opening", openingId: q.openingId, phase: "answer", shownSeq: shown.seq, questionId: q.questionId, question: q.text, text, version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null });
  r.append({ kind: "opening", openingId: q.openingId, phase: "dismissed", shownSeq: shown.seq });
  return a;
}

const play = (r: Rec, s: SyntheticStream) => {
  for (const e of s.events) r.appendStreamEvent(e);
};

function deepFreeze<T>(x: T): T {
  if (x !== null && typeof x === "object" && !Object.isFrozen(x)) {
    Object.freeze(x);
    for (const v of Object.values(x as object)) deepFreeze(v);
  }
  return x;
}

const openPieces = (pieces: readonly ClaimStatedPiece[]): ClaimOpenAnswerPiece[] =>
  pieces.filter((p): p is ClaimOpenAnswerPiece => "source" in p && p.source === "open-question");

// A reader that records what it was sent, answering from canned replies.
function capturing(inner: ClaimReader): { reader: ClaimReader; sent: ClaimReadingRequest[] } {
  const sent: ClaimReadingRequest[] = [];
  return { sent, reader: { id: inner.id, read: (req) => (sent.push(req), inner.read(req)) } };
}

// ---- The question and its record entry ----------------------------------------------

describe("the system-view question and its record entry", () => {
  it("is authored for both simulations, approved by the owner (ruling 18, wording unchanged), and names the simulation's opening", () => {
    for (const sim of ["flooding-model", "wildfire-model"] as const) {
      const q = SYSTEM_VIEW_QUESTIONS[sim]!;
      expect(q.sim).toBe(sim);
      expect(q.status).toBe("approved");
      expect(q.approval).toEqual({ by: "owner", date: "2026-12-04", ruling: "docs/completion/OWNER-RULINGS-2026-12-04.md row 18", words: "5) Those are good." });
      expect(q.questionId).toBe("connect");
      expect(q.openingId).toBe(OPENINGS[sim]!.id);
      expect(q.text.trim()).not.toBe("");
    }
    // The approved wording, exactly as put to the owner (ruling 18).
    expect(SYSTEM_VIEW_QUESTIONS["flooding-model"]!.text).toBe("How do you think the things that cause floods are connected to one another?");
    expect(SYSTEM_VIEW_QUESTIONS["wildfire-model"]!.text).toBe("How do you think the things that affect how a wildfire spreads are connected to one another?");
  });

  it("is recorded as an `opening` answer with questionId `connect`; no evidence kind is added", () => {
    expect(OPENING_QUESTION_IDS).toEqual(["know", "wonder", "connect"]);
    // 22 kinds, `opening` eighteenth, since the merge of saved-runs (docs/completion/MERGE-005-012.md); G16 added none.
    // Plan 018 unit I1 (2026-12-05): 22 -> 23, + `rationale` (a reply to "Why?", TD3), appended last; G16 still adds none.
    // Plan 019 unit N1 (2026-12-06): 23 -> 24, + `note` (a note on a saved item), before `rationale`; G16 still adds none.
    // Plan 020, the merge of units CQ1, CX1 and CL1 (2026-12-08; one named edit): 24 -> 29, + `question-set` (CQ1),
    // + `claim-attached`, `claim-detached`, `sub-question` (CL1) and + `context` (CX1), all before `note`; G16 still
    // adds none, and `opening` stays eighteenth. Was 26 on flood-engine (CQ1 + CX1) and 28 on cl1 (CQ1 + CL1).
    // Plan 024, unit CM1 (CM-D8; a named edit): 29 -> 30, + `cmm-turn` (a "Change my mind" turn), after `replay`; G16
    // still adds none, and `opening` stays eighteenth. Was: `expect(EVIDENCE_KINDS.length).toBe(29);`.
    // Plan 025, round 5, SB-record (unit SB-R; a named edit): 30 -> 31, + `storyboard` (one edit op of the storyboard),
    // after `attachment`; G16 still adds none, and `opening` stays eighteenth. Was: `expect(EVIDENCE_KINDS.length).toBe(30);`.
    // Plan 031, unit Q (a named edit): 31 -> 32, + `tour-words` (words a page tour showed), right after `opening`; G16
    // still adds none, and `opening` stays eighteenth. Was: `expect(EVIDENCE_KINDS.length).toBe(31);`.
    // The owl (docs/completion/034-OWL.md, ported in 033-O1; a named edit): 32 -> 33, + `owl-response`, right after
    // `tour-words`; G16 still adds none, and `opening` stays eighteenth. Was: `expect(EVIDENCE_KINDS.length).toBe(32);`.
    expect(EVIDENCE_KINDS.length).toBe(33);
    expect(EVIDENCE_KINDS.indexOf("opening")).toBe(17);
    const r = floodRecord();
    const a = askSystemView(r, "flooding-model", FLOOD_ANSWER);
    expect(openingProblem(a)).toBeNull();
    expect(openingLinkProblem(a, r.entries().filter((e) => e.seq < a.seq))).toBeNull();
    expect(a).toMatchObject({ kind: "opening", phase: "answer", questionId: "connect", question: SYSTEM_VIEW_QUESTIONS["flooding-model"]!.text, text: FLOOD_ANSWER, assistance: "prompted-neutral", rung: "a1p7" });
    // An unknown question id is still refused.
    expect(openingProblem({ ...a, questionId: "why" })).toMatch(/questionId/);
  });

  it("only the latest saved version of each showing's answer is read", () => {
    const r = floodRecord();
    const q = SYSTEM_VIEW_QUESTIONS["flooding-model"]!;
    const shown = r.append({ kind: "opening", openingId: q.openingId, phase: "shown", form: "modal" });
    const v1 = r.append({ kind: "opening", openingId: q.openingId, phase: "answer", shownSeq: shown.seq, questionId: "connect", question: q.text, text: "Rain.", version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null });
    const v2 = r.append({ kind: "opening", openingId: q.openingId, phase: "answer", shownSeq: shown.seq, questionId: "connect", question: q.text, text: FLOOD_ANSWER, version: 2, previousSeq: v1.seq, assistance: "prompted-neutral", supportSeq: null });
    expect(systemViewAnswers(r.entries()).map((e) => e.seq)).toEqual([v2.seq]);
  });
});

// ---- The request ----------------------------------------------------------------------

describe("the request holds no session id and nothing but the answer's text and the claim list", () => {
  it("its keys are the schema tag, the answer, the claim list and the fixed instruction; nothing of the record but the answer's text", async () => {
    const r = floodRecord();
    askSystemView(r, "flooding-model", FLOOD_ANSWER, DECOY);
    play(r, new SyntheticStream().run({ rain: "heavy", storm: 3, water: "high", period: "present" }));
    const { reader, sent } = capturing(createRecordedClaimReader(recorded("flood-two-factors")));
    await readSystemViewAnswers(r.entries(), FLOOD_CLAIM_MAP, reader);
    expect(sent.length).toBe(1);
    const req = sent[0]!;
    expect(Object.keys(req).sort()).toEqual(["answer", "ask", "claims", "schema"]);
    expect(req.schema).toBe(CLAIM_READING_REQUEST_SCHEMA);
    expect(req.ask).toBe(CLAIM_READING_ASK);
    expect(req.answer).toBe(FLOOD_ANSWER);
    expect(req.claims).toEqual(claimListOf(FLOOD_CLAIM_MAP));
    for (const c of req.claims) expect(Object.keys(c).sort()).toEqual(["id", "kind", "words"]);
    const bytes = JSON.stringify(req);
    expect(bytes).not.toContain(SESSION);
    expect(bytes).not.toContain(DECOY);
    expect(bytes).not.toMatch(/sessionId|"seq"|shownSeq|learner|rung|a1p7|SimulationStarted/);
  });

  it("the claim list is the map's, the same for every record; only the answer differs between requests", () => {
    const a = buildClaimReadingRequest("Rain floods low land.", FLOOD_CLAIM_MAP).request!;
    const b = buildClaimReadingRequest(FLOOD_ANSWER, FLOOD_CLAIM_MAP).request!;
    expect({ ...a, answer: "" }).toEqual({ ...b, answer: "" });
    expect(a.claims.map((c) => c.id)).toEqual(FLOOD_CLAIM_MAP.claims.map((c) => c.id));
    expect(claimListOf(WILDFIRE_CLAIM_MAP).map((c) => c.id)).toEqual(WILDFIRE_CLAIM_MAP.claims.map((c) => c.id));
    expect(a.claims.find((c) => c.id === "ST-F-004")).toEqual({ id: "ST-F-004", words: "Where the flood goes depends on the rain and on how the land lies together.", kind: "interaction" });
  });

  it("C14's name redactor is applied to what is sent; the record keeps the student's words", async () => {
    const raw = "My friend Maria says that when it is dry and windy the fire spreads much faster.";
    const r = wildfireRecord();
    const a = askSystemView(r, "wildfire-model", raw);
    const built = buildClaimReadingRequest(raw, WILDFIRE_CLAIM_MAP);
    expect(built.nameSpans).toBeGreaterThan(0);
    expect(built.request!.answer).toBe("[name withheld] says that when it is dry and windy the fire spreads much faster.");
    expect(built.request!.answer).not.toContain("Maria");
    const { reader, sent } = capturing(createRecordedClaimReader(recorded("wildfire-name-withheld")));
    const readings = await readSystemViewAnswers(r.entries(), WILDFIRE_CLAIM_MAP, reader);
    expect(JSON.stringify(sent)).not.toContain("Maria");
    expect(r.entries().find((e) => e.seq === a.seq)).toMatchObject({ text: raw });
    const states = withOpenAnswerReadings(deriveClaimStates(r.entries(), WILDFIRE_CLAIM_MAP)!, r.entries(), WILDFIRE_CLAIM_MAP, readings);
    const st = (id: string) => states.claims.find((c) => c.id === id)!.stated;
    for (const id of ["ST-W-001", "ST-W-006"]) {
      const s = st(id);
      expect(s.derivable && openPieces(s.pieces).length).toBe(1);
    }
    const s24 = st("ST-W-024");
    expect(s24.derivable && openPieces(s24.pieces).length).toBe(0);
  });

  it("an answer that C6's patterns withhold is not sent at all and gets no reading", async () => {
    const r = floodRecord();
    askSystemView(r, "flooding-model", "Rain and land. Write to me at someone@example.com");
    expect(buildClaimReadingRequest("Write to me at someone@example.com", FLOOD_CLAIM_MAP)).toMatchObject({ request: null, withheld: ["email-address"] });
    const { reader, sent } = capturing(createRecordedClaimReader([]));
    expect(await readSystemViewAnswers(r.entries(), FLOOD_CLAIM_MAP, reader)).toEqual([]);
    expect(sent).toEqual([]);
  });

  it("a long answer is cut as the scorer cuts an excerpt", () => {
    const long = "rain ".repeat(200);
    const req = buildClaimReadingRequest(long, FLOOD_CLAIM_MAP);
    expect(req.cut).toBe(true);
    expect(req.request!.answer.endsWith("[cut]")).toBe(true);
    expect(Array.from(req.request!.answer).length).toBe(600 + "[cut]".length);
  });
});

// ---- The fold ------------------------------------------------------------------------

describe("an answer that relates two factors yields stated evidence under two claims, and under the interaction claim only if the reply names it", () => {
  async function stateWith(fixture: string) {
    const r = floodRecord();
    const a = askSystemView(r, "flooding-model", FLOOD_ANSWER);
    const entries = r.entries();
    const readings = await readSystemViewAnswers(entries, FLOOD_CLAIM_MAP, createRecordedClaimReader(recorded(fixture)));
    const base = deriveClaimStates(entries, FLOOD_CLAIM_MAP)!;
    const states = withOpenAnswerReadings(base, entries, FLOOD_CLAIM_MAP, readings);
    const stated = (id: string) => {
      const h = states.claims.find((c) => c.id === id)!.stated;
      if (!h.derivable) throw new Error("not derivable");
      return openPieces(h.pieces);
    };
    return { a, base, states, stated };
  }

  it("a reply naming two single-factor claims: one piece under each, none under the interaction claim", async () => {
    const { a, base, states, stated } = await stateWith("flood-two-factors");
    expect(stated("ST-F-001").length).toBe(1);
    expect(stated("ST-F-011").length).toBe(1);
    expect(stated("ST-F-004")).toEqual([]);
    expect(stated("ST-F-008")).toEqual([]);
    expect(stated("ST-F-028")).toEqual([]);
    expect(stated("ST-F-001")[0]).toEqual({
      source: "open-question",
      openingId: "flood-opening",
      questionId: "connect",
      page: "a1p7",
      seq: a.seq,
      shownSeq: a.seq - 1,
      beforeAnyRun: true,
      quotes: ["spill onto the low land next to it"],
      readBy: "recorded",
      assistance: "prompted-neutral",
      supportSeq: null,
    });
    // Every other claim, and every other heading, is exactly G6's.
    states.claims.forEach((c, i) => {
      const b = base.claims[i]!;
      expect(c.predicted).toBe(b.predicted);
      expect(c.produced).toBe(b.produced);
      expect(c.consulted).toBe(b.consulted);
      if (c.id !== "ST-F-001" && c.id !== "ST-F-011") expect(c).toBe(b);
    });
  });

  it("the same answer, with a reply that also names the interaction claim: a piece under it too", async () => {
    const { stated } = await stateWith("flood-two-factors-with-interaction");
    expect(stated("ST-F-001").length).toBe(1);
    expect(stated("ST-F-011").length).toBe(1);
    expect(stated("ST-F-004").length).toBe(1);
    expect(stated("ST-F-004")[0]!.quotes).toEqual(["Lots of rain makes the river rise and spill onto the low land next to it."]);
  });

  it("an answer given after a run is marked so (beforeAnyRun false)", async () => {
    const r = floodRecord();
    play(r, new SyntheticStream().run({ rain: "heavy", storm: 3, water: "high", period: "present" }));
    askSystemView(r, "flooding-model", FLOOD_ANSWER);
    const readings = await readSystemViewAnswers(r.entries(), FLOOD_CLAIM_MAP, createRecordedClaimReader(recorded("flood-two-factors")));
    const pieces = openAnswerPieces(r.entries(), FLOOD_CLAIM_MAP, readings);
    expect(pieces.get("ST-F-001")!.map((p) => p.beforeAnyRun)).toEqual([false]);
  });

  it("with no readings the states come back unchanged, for every fixture of both simulations", () => {
    for (const f of loadedFixtures()) {
      const entries = deepFreeze(f.entries()) as readonly EvidenceEntry[];
      const map = f.sim === "wildfire-model" ? WILDFIRE_CLAIM_MAP : FLOOD_CLAIM_MAP;
      const states = deriveClaimStates(entries, map)!;
      expect(withOpenAnswerReadings(states, entries, map, [])).toBe(states);
      expect(systemViewAnswers(entries)).toEqual([]);
    }
  });
});

// ---- Refusals ------------------------------------------------------------------------------

describe("a reply naming a claim id not in the map is refused", () => {
  it("the recorded reader refuses such a fixture when it is built", () => {
    expect(() => createRecordedClaimReader(recorded("refused-claim-not-in-map"))).toThrow(/ST-F-099.*is not a claim of the map/);
  });

  it("the fold refuses such a reply when it is handed one directly", () => {
    const r = floodRecord();
    const a = askSystemView(r, "flooding-model", FLOOD_ANSWER);
    const request = buildClaimReadingRequest(FLOOD_ANSWER, FLOOD_CLAIM_MAP).request!;
    const reply = recorded("refused-claim-not-in-map")[0]!.reply as ClaimReading["reply"];
    expect(claimReadingReplyProblem(request, reply)).toMatch(/ST-F-099.*is not a claim of the map/);
    const reading: ClaimReading = { answerSeq: a.seq, readBy: "test", request, reply };
    expect(() => openAnswerPieces(r.entries(), FLOOD_CLAIM_MAP, [reading])).toThrow(/refused.*ST-F-099/);
    expect(() => withOpenAnswerReadings(deriveClaimStates(r.entries(), FLOOD_CLAIM_MAP)!, r.entries(), FLOOD_CLAIM_MAP, [reading])).toThrow(/ST-F-099/);
  });

  it("readSystemViewAnswers rejects when any reader returns one", async () => {
    const r = floodRecord();
    askSystemView(r, "flooding-model", FLOOD_ANSWER);
    const bad: ClaimReader = { id: "stub", read: async () => recorded("refused-claim-not-in-map")[0]!.reply as never };
    await expect(readSystemViewAnswers(r.entries(), FLOOD_CLAIM_MAP, bad)).rejects.toThrow(/ST-F-099/);
  });

  it("a claim of the other simulation's map is not a claim of this one", () => {
    const request = buildClaimReadingRequest(FLOOD_ANSWER, FLOOD_CLAIM_MAP).request!;
    expect(claimReadingReplyProblem(request, { schema: "hazbot-claim-reading-reply/1", claims: [{ id: "ST-W-001", quotes: ["Lots of rain"] }] })).toMatch(/ST-W-001.*not a claim of the map/);
  });

  it("other malformed replies are refused: a quote not in the answer, a blank or missing quote, an id twice, an extra key, a wrong schema", () => {
    const request = buildClaimReadingRequest(FLOOD_ANSWER, FLOOD_CLAIM_MAP).request!;
    expect(() => createRecordedClaimReader(recorded("refused-quote-not-in-answer"))).toThrow(/ST-F-008 quotes words that are not in the answer/);
    const S = "hazbot-claim-reading-reply/1";
    expect(claimReadingReplyProblem(request, { schema: S, claims: [{ id: "ST-F-001", quotes: [] }] })).toMatch(/no quoted words/);
    expect(claimReadingReplyProblem(request, { schema: S, claims: [{ id: "ST-F-001", quotes: ["  "] }] })).toMatch(/blank quote/);
    expect(claimReadingReplyProblem(request, { schema: S, claims: [{ id: "ST-F-001", quotes: ["Lots"] }, { id: "ST-F-001", quotes: ["rain"] }] })).toMatch(/named twice/);
    expect(claimReadingReplyProblem(request, { schema: S, claims: [{ id: "ST-F-001", quotes: ["Lots"], level: "high" }] })).toMatch(/exactly the keys id and quotes/);
    expect(claimReadingReplyProblem(request, { schema: S, claims: [], score: 3 })).toMatch(/exactly the keys schema and claims/);
    expect(claimReadingReplyProblem(request, { schema: "other", claims: [] })).toMatch(/schema/);
    // An empty list is a well-formed reply: the answer states no claim.
    expect(claimReadingReplyProblem(request, { schema: S, claims: [] })).toBeNull();
  });

  it("a reading cannot be moved to another answer, and the recorded reader refuses a request it has no reply for", async () => {
    const r = floodRecord();
    const a = askSystemView(r, "flooding-model", "Rain and the land work together.");
    const request = buildClaimReadingRequest(FLOOD_ANSWER, FLOOD_CLAIM_MAP).request!;
    const reply = recorded("flood-two-factors")[0]!.reply as ClaimReading["reply"];
    expect(() => openAnswerPieces(r.entries(), FLOOD_CLAIM_MAP, [{ answerSeq: a.seq, readBy: "recorded", request, reply }])).toThrow(/not of this answer/);
    expect(() => openAnswerPieces(r.entries(), FLOOD_CLAIM_MAP, [{ answerSeq: a.seq - 1, readBy: "recorded", request, reply }])).toThrow(/not an answer to the system-view question/);
    await expect(readSystemViewAnswers(r.entries(), FLOOD_CLAIM_MAP, createRecordedClaimReader(recorded("flood-two-factors")))).rejects.toThrow(/no recorded reply/);
  });
});

// ---- Reach and the menu start from what the student said ---------------------------------

describe("reach (G8) and the menu (G10) start from what the student said", () => {
  it("on a1p7 before any run: ST-F-004 needs ST-F-001 (DE-F-07); stating ST-F-001 opens it; stating ST-F-004 itself evidences it", async () => {
    const r = floodRecord();
    askSystemView(r, "flooding-model", FLOOD_ANSWER);
    const entries = r.entries();
    const base = deriveClaimStates(entries, FLOOD_CLAIM_MAP)!;
    const exp = deriveExperiences(entries, FLOOD_CLAIM_MAP)!;
    const reachOf = async (fixture: string | null) => {
      const readings = fixture === null ? [] : await readSystemViewAnswers(entries, FLOOD_CLAIM_MAP, createRecordedClaimReader(recorded(fixture)));
      return deriveClaimsWithinReach(FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, withOpenAnswerReadings(base, entries, FLOOD_CLAIM_MAP, readings), exp, "a1p7");
    };
    const f004 = (x: Awaited<ReturnType<typeof reachOf>>) => x.claims.find((c) => c.id === "ST-F-004")!;

    const before = await reachOf(null);
    expect(f004(before).requires.find((e) => e.edge === "DE-F-07")!.status).toBe("not-observed");
    expect(f004(before).inReach).toBe(false);
    expect(() => deriveTransitionMenu(FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, before, "ST-F-004")).toThrow(/not within reach/);

    const said = await reachOf("flood-two-factors");
    expect(said.claims.find((c) => c.id === "ST-F-001")!.outOfReachBecause).toContainEqual({ kind: "evidenced", headings: ["stated"] });
    expect(f004(said).requires.find((e) => e.edge === "DE-F-07")!.status).toBe("observed");
    expect(f004(said).inReach).toBe(true);
    const menu = deriveTransitionMenu(FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, said, "ST-F-004");
    // The menu now exists for ST-F-004; its triad TR-F-02 (on a1p7) still lists ST-F-004 as not yet observed.
    expect(menu.claim).toBe("ST-F-004");
    expect(menu.triads.find((t) => t.triad === "TR-F-02")).toMatchObject({ onPage: true, notYet: [{ statement: "ST-F-004", status: "not-observed" }] });

    const withInteraction = await reachOf("flood-two-factors-with-interaction");
    expect(f004(withInteraction).inReach).toBe(false);
    expect(f004(withInteraction).outOfReachBecause).toContainEqual({ kind: "evidenced", headings: ["stated"] });
  });
});

// ---- No network; nothing posed or nudged ----------------------------------------------------

describe("no network request is made", () => {
  it("the guards in this file are live: a call would throw and be counted", () => {
    expect(() => (globalThis as unknown as { fetch: () => void }).fetch()).toThrow(/fetch was called/);
    expect(() => (http as unknown as { request: () => void }).request()).toThrow(/http.request was called/);
    calls.length = 0;
  });

  it("the reader is given the request and nothing else: no fetch, no URL, no key", () => {
    const reader = createRecordedClaimReader(recorded("flood-two-factors"));
    expect(Object.keys(reader).sort()).toEqual(["id", "read"]);
    expect(reader.read.length).toBe(1);
  });

  it("the whole flow, request to fold, calls no network entry point (checked after every test)", async () => {
    const r = floodRecord();
    askSystemView(r, "flooding-model", FLOOD_ANSWER);
    const entries = r.entries();
    const readings = await readSystemViewAnswers(entries, FLOOD_CLAIM_MAP, createRecordedClaimReader(recorded("flood-two-factors")));
    withOpenAnswerReadings(deriveClaimStates(entries, FLOOD_CLAIM_MAP)!, entries, FLOOD_CLAIM_MAP, readings);
    expect(calls).toEqual([]);
  });

  it("neither source file imports a network module or calls fetch", () => {
    const files = [new URL("packages/reporting/src/claim-reading.ts", ROOT), new URL("packages/contracts/src/claims/claim-reading.ts", ROOT)];
    // Built from pieces so that this file's own text holds none of them.
    const banned = ["node:" + "http", "node:" + "https", "node:" + "net", "und" + "ici", "fet" + "ch(", "XMLHttp" + "Request", "Web" + "Socket", "send" + "Beacon"];
    for (const f of files) {
      const t = readFileSync(f, "utf8");
      expect(banned.filter((b) => t.includes(b)), String(f)).toEqual([]);
    }
  });
});

describe("nothing is posed or nudged by rule", () => {
  it("claim-reading.ts imports only the contracts, the redactor and the scorer's guards", () => {
    const t = readFileSync(new URL("packages/reporting/src/claim-reading.ts", ROOT), "utf8");
    const from = [...t.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
    expect(from.sort()).toEqual(["./name-redaction", "./scorer", "@hazbot/contracts"]);
  });

  it("the fold writes nothing: the record and its entries are unchanged by the whole flow", async () => {
    const r = floodRecord();
    askSystemView(r, "flooding-model", FLOOD_ANSWER);
    const entries = deepFreeze(r.entries()) as readonly EvidenceEntry[];
    const before = JSON.stringify(entries);
    const count = r.entries().length;
    const readings = await readSystemViewAnswers(entries, FLOOD_CLAIM_MAP, createRecordedClaimReader(recorded("flood-two-factors-with-interaction")));
    withOpenAnswerReadings(deriveClaimStates(entries, FLOOD_CLAIM_MAP)!, entries, FLOOD_CLAIM_MAP, readings);
    expect(JSON.stringify(entries)).toBe(before);
    expect(r.entries().length).toBe(count);
  });

  it("no move asks the question: it stays among the moves not built, and no move of the table names it", () => {
    expect(MOVES_NOT_BUILT.find((m) => m.id === "system-view-question")).toMatchObject({ unit: "G16" });
    expect(MOVES.filter((m) => /system-view|connect/.test(m.id))).toEqual([]);
  });
});
