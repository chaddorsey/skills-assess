// Plan 024, unit CM1 (CM-D8; docs/completion/024-CM1.md): the `cmm-turn` entry's check (evidence/cmm.ts), on append
// (createRecord) and on import (parseExport), as the other kinds are checked; its fixed key order; a record with no
// `cmm-turn` reads exactly as before.
import { describe, expect, it } from "vitest";
import { CMM_MAX_CITED, CMM_TEXT_MAX_CHARS, EVIDENCE_KINDS, FLOOD_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { createRecord } from "./record";
import { createMemoryStore } from "./store";
import { parseJsonl } from "./export";
import { cmmTurnLinkProblem, cmmTurnProblem } from "./cmm";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";

const ST = "ST-F-009";
let t = 0;
function posed(key = "R-prove:3:ST-F-009") {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "cm1", runLifecycle: floodRunLifecycle });
  r.setRung("a2p1");
  const support = r.append({ kind: "support", intent: "rival", target: ST as never, ladderRung: 6, source: "rules", presenter: "activity", decisionKey: key });
  const words = FLOOD_STATEMENTS.find((s) => s.id === ST)!.words;
  const p = r.append({ kind: "statement", statementId: ST, presenter: "activity", words, response: null, supportSeq: support.seq });
  return { r, p };
}
const base = (posedSeq: number) => ({ kind: "cmm-turn" as const, posedSeq, statementId: ST });

describe("the cmm-turn entry", () => {
  it("is its own kind, after replay and before question-set", () => {
    expect(EVIDENCE_KINDS.indexOf("cmm-turn")).toBe(EVIDENCE_KINDS.indexOf("replay") + 1);
    expect(EVIDENCE_KINDS.indexOf("question-set")).toBe(EVIDENCE_KINDS.indexOf("cmm-turn") + 1);
    expect([CMM_TEXT_MAX_CHARS, CMM_MAX_CITED]).toEqual([500, 2]);
  });

  it("appended in its fixed key order; read back through the import's checks", () => {
    const { r, p } = posed();
    r.append({ cited: [{ kind: "run", run: 2 }], text: "It stayed wet.", move: null, who: "student", statementId: ST, posedSeq: p.seq, kind: "cmm-turn" } as never);
    r.append({ ...base(p.seq), who: "chick", move: "reconsider", text: null, cited: [] });
    const [a, b] = r.entries().filter((e) => e.kind === "cmm-turn");
    expect(Object.keys(a!)).toEqual(["seq", "at", "rung", "kind", "posedSeq", "statementId", "who", "move", "text", "cited"]);
    expect(b).toMatchObject({ who: "chick", move: "reconsider", text: null, cited: [] });
    expect(parseJsonl(r.entries().map((e) => JSON.stringify(e)).join("\n"))).toEqual(r.entries());
  });

  it("refused on append, malformed: each rule", () => {
    const { r, p } = posed();
    const bad: [Record<string, unknown>, RegExp][] = [
      [{ ...base(p.seq), who: "student", move: null, text: null, cited: [] }, /says nothing/],
      [{ ...base(p.seq), who: "student", move: "concede", text: "x", cited: [] }, /student turn's move is null or close/],
      [{ ...base(p.seq), who: "student", move: null, text: "  x ", cited: [] }, /kept trimmed/],
      [{ ...base(p.seq), who: "student", move: null, text: "x".repeat(CMM_TEXT_MAX_CHARS + 1), cited: [] }, /longer than 500/],
      [{ ...base(p.seq), who: "student", move: null, text: null, cited: [{ kind: "run", run: 1 }, { kind: "run", run: 2 }, { kind: "run", run: 3 }] }, /more than 2/],
      [{ ...base(p.seq), who: "student", move: null, text: null, cited: [{ kind: "run", run: 1 }, { kind: "run", run: 1 }] }, /cited twice/],
      [{ ...base(p.seq), who: "student", move: null, text: null, cited: [{ kind: "graph" }] }, /not a run or a saved item/],
      [{ ...base(p.seq), who: "chick", move: "ok then", text: null, cited: [] }, /not one of the menu's moves/],
      [{ ...base(p.seq), who: "chick", move: "concede", text: "You win!", cited: [] }, /records no text/],
      [{ ...base(p.seq), who: "chick", move: "not-yet", text: null, cited: [{ kind: "run", run: 1 }] }, /cites nothing/],
      [{ ...base(p.seq), who: "hazbot", move: "not-yet", text: null, cited: [] }, /who is not the student or one of the siblings/],
      [{ ...base(p.seq), who: "chick", move: "not-yet", text: null, cited: [], score: 1 }, /field "score" is not part of a cmm-turn/],
      [{ ...base(p.seq), who: "chick", move: "not-yet", text: null }, /field "cited" is missing/],
    ];
    for (const [draft, re] of bad) expect(() => r.append(draft as never), JSON.stringify(draft)).toThrow(re);
    expect(r.entries().filter((e) => e.kind === "cmm-turn")).toEqual([]);
  });

  it("refused when it names no counterclaim posing of its statement (on append and on import)", () => {
    const { r, p } = posed();
    expect(() => r.append({ ...base(p.seq + 5), who: "chick", move: "ask-for-run", text: null, cited: [] })).toThrow(/is not a counterclaim posing of ST-F-009/);
    expect(() => r.append({ ...base(p.seq), statementId: "ST-F-005", who: "chick", move: "ask-for-run", text: null, cited: [] })).toThrow(/is not a counterclaim posing/);
    // A posing whose support is not R-prove's is not a session's.
    const other = posed("R-card:3:ST-F-009");
    expect(() => other.r.append({ ...base(other.p.seq), who: "chick", move: "ask-for-run", text: null, cited: [] })).toThrow(/is not a counterclaim posing/);
    const line = JSON.stringify({ seq: 99, at: 1, rung: "a2p1", ...base(1), who: "chick", move: "ask-for-run", text: null, cited: [] });
    expect(() => parseJsonl([...r.entries().map((e) => JSON.stringify(e)), line].join("\n"))).toThrow(/cmm-turn entry refused: posedSeq 1 is not a counterclaim posing/);
  });

  it("every other kind passes untouched", () => {
    const { r } = posed();
    for (const e of r.entries() as EvidenceEntry[]) {
      expect(cmmTurnProblem(e)).toBeNull();
      expect(cmmTurnLinkProblem(e, r.entries())).toBeNull();
    }
  });
});

// Plan 024, unit CM2 (round 4, CM-Q3: "yes fully without review - standards will be policed separately; no gating in our
// code"): a sibling turn's own words, `said`, kept verbatim; only its type is checked.
describe("plan 024 CM2, round 4, CM-Q3: the optional said", () => {
  it("kept verbatim, last, on a sibling turn: any string (long, blank, untrimmed, any characters); absent keeps CM1's bytes", () => {
    const { r, p } = posed();
    const says = ["x".repeat(5000), "", "  spaced out  ", "Line one\nLine two — \"quoted\" <b>tag</b> 🌧️"];
    for (const said of says) r.append({ said, cited: [], text: null, move: "not-yet", who: "chick", statementId: ST, posedSeq: p.seq, kind: "cmm-turn" } as never);
    r.append({ ...base(p.seq), who: "rabbit", move: "ask-which", text: null, cited: [] });
    const turns = r.entries().filter((e) => e.kind === "cmm-turn");
    expect(turns.slice(0, 4).map((e) => (e as { said?: string }).said)).toEqual(says);
    expect(Object.keys(turns[0]!)).toEqual(["seq", "at", "rung", "kind", "posedSeq", "statementId", "who", "move", "text", "cited", "said"]);
    expect(Object.keys(turns[4]!)).toEqual(["seq", "at", "rung", "kind", "posedSeq", "statementId", "who", "move", "text", "cited"]);
    expect(parseJsonl(r.entries().map((e) => JSON.stringify(e)).join("\n"))).toEqual(r.entries());
  });

  it("refused: not a string; on a student turn (on append and on import)", () => {
    const { r, p } = posed();
    expect(() => r.append({ ...base(p.seq), who: "chick", move: "not-yet", text: null, cited: [], said: 7 } as never)).toThrow(/a sibling turn's said is a string when present/);
    expect(() => r.append({ ...base(p.seq), who: "chick", move: "not-yet", text: null, cited: [], said: null } as never)).toThrow(/said is a string/);
    expect(() => r.append({ ...base(p.seq), who: "student", move: null, text: "hi", cited: [], said: "hi" } as never)).toThrow(/a student turn has no said/);
    const line = JSON.stringify({ seq: 99, at: 1, rung: "a2p1", ...base(p.seq), who: "chick", move: "not-yet", text: null, cited: [], said: ["no"] });
    expect(() => parseJsonl([...r.entries().map((e) => JSON.stringify(e)), line].join("\n"))).toThrow(/cmm-turn entry refused: a sibling turn's said is a string/);
  });
});
