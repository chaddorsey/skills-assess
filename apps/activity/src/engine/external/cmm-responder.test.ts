// Plan 024, unit CM1 (CM-D6, CM-D7; docs/completion/024-CM1.md): the port `CmmResponder`, the rule responder, the
// proposal check and the recorded stand-in, on SYNTHETIC records (flood-situations.testkit.ts). The runs' readings are
// the seen-enough facts R-prove reads: a run shows evidence against a claim when it has a moment for the claim or for
// its counterpart.
import { describe, expect, it } from "vitest";
import { CMM_MOVES, type CmmMove } from "@hazbot/contracts";
import { CMM_MAX_REPLY_MOVES, CMM_RULE_RESPONDER, cmmMoveProblem, cmmReplyParts, cmmRunReadings, cmmRunShows, recordedCmmResponder, type CmmRunReading, type CmmSnapshot, type CmmSnapshotTurn } from "./cmm-responder";
import { floodCounterclaimsAt } from "./flood-situations";
import { HEAVY_LONG, LiveRecord, curveSeries } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);

// a2p1: run 1 Heavy / 3-day, run 2 Heavy / 1-day, run 3 Light / 3-day, each to its natural end (the same synthetic
// curve, as flood-prove.test.ts uses it).
function threeRuns(): LiveRecord {
  const r = new LiveRecord("a2p1", "cm1");
  r.start({ rain: "heavy", storm: 3 }).end(LONG).restart();
  r.start({ rain: "heavy", storm: 1 }).end(LONG).restart();
  r.start({ rain: "light", storm: 3 }).end(LONG).restart();
  return r;
}

const RUN = (n: number): CmmRunReading => ({ ref: { kind: "run", run: n }, run: n, startedSeq: n * 10, page: "a2p1", setup: null, moments: n === 2 ? ["ST-F-005", "ST-F-009"] : ["ST-F-001"] });
const student = (text: string | null, runs: readonly CmmRunReading[] = []): CmmSnapshotTurn => ({ who: "student", move: null, text, runs });
const sibling = (move: CmmMove): CmmSnapshotTurn => ({ who: "sibling", move, text: null, runs: [] });
const snap = (...turns: CmmSnapshotTurn[]): CmmSnapshot => ({ claim: "ST-F-009", page: "a2p1", turns });
// Runs the rules as the page does: after each student turn, ask until the responder waits (at most two moves).
function play(claim: string, studentTurns: readonly CmmSnapshotTurn[]): (CmmMove | string)[] {
  const turns: CmmSnapshotTurn[] = [];
  const out: (CmmMove | string)[] = [];
  const ask = () => {
    for (let i = 0; i < CMM_MAX_REPLY_MOVES; i++) {
      const s = { claim, page: "a2p1", turns: [...turns] };
      const m = CMM_RULE_RESPONDER.respond(s);
      if (m === null) return;
      expect(cmmMoveProblem(s, m)).toBeNull();
      turns.push(sibling(m));
      out.push(m);
    }
  };
  ask();
  for (const t of studentTurns) {
    turns.push(t);
    out.push(`student${t.text !== null ? " words" : ""}${t.runs.length > 0 ? ` runs ${t.runs.map((r) => r.run).join(",")}` : ""}`);
    ask();
  }
  return out;
}

describe("the runs' readings (the reveal record, through the seen-enough facts)", () => {
  it("each cited run: its number, page, set-up as recorded, and the claims its moments name; a pair claim's moment counts for both runs", () => {
    const r = threeRuns();
    const got = cmmRunReadings(r.entries(), [{ kind: "run", run: 1 }, { kind: "run", run: 2 }, { kind: "run", run: 3 }, { kind: "run", run: 9 }]);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): runs 1 and 3 (3-day storms) gain
    // ST-F-009 and ST-F-032 (was without them): each floods after its rain stops, the same C moment as ST-F-042.
    expect(got.map((x) => [x.run, x.page, x.moments])).toEqual([
      [1, "a2p1", ["ST-F-001", "ST-F-002", "ST-F-004", "ST-F-005", "ST-F-006", "ST-F-008", "ST-F-009", "ST-F-032", "ST-F-042"]],
      [2, "a2p1", ["ST-F-005", "ST-F-008", "ST-F-009", "ST-F-032", "ST-F-042"]],
      [3, "a2p1", ["ST-F-004", "ST-F-006", "ST-F-008", "ST-F-009", "ST-F-032", "ST-F-042"]],
      [null, null, []],
    ]);
    expect(got[1]!.setup).toMatchObject({ rainIntensity: "heavy", stormDuration: 1 });
  });

  it("a run shows evidence against a claim exactly when it has a moment for the claim or its counterpart (R-prove's own reading)", () => {
    const [one, two, three] = cmmRunReadings(threeRuns().entries(), [1, 2, 3].map((run) => ({ kind: "run" as const, run })));
    // ST-F-005 (storm length): the 3-day and the 1-day heavy runs, the pair that compares storm lengths.
    expect([one, two, three].map((x) => cmmRunShows("ST-F-005", x!))).toEqual([true, true, false]);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was [false, true, false] ("only the short
    // storm"). ST-F-009 (floods stop with the rain): every run that floods after its rain stops, here all three.
    expect([one, two, three].map((x) => cmmRunShows("ST-F-009", x!))).toEqual([true, true, true]);
    // ST-F-006 (rain amount): the heavy and the light 3-day runs.
    expect([one, two, three].map((x) => cmmRunShows("ST-F-006", x!))).toEqual([true, false, true]);
    // ST-F-002 has no reveal of its own (see-counterpart): its counterpart ST-F-001's moment counts.
    expect(cmmRunShows("ST-F-002", { moments: ["ST-F-001"] })).toBe(true);
    // The same relation R-prove uses to decide a counterclaim is due at a moment for a claim.
    for (const m of one!.moments) for (const x of floodCounterclaimsAt(m, "a2p1")) expect(cmmRunShows(x, one!), `${m} -> ${x}`).toBe(true);
  });
});

describe("the rule responder (CM-D7)", () => {
  it("opens with ask-for-run, and waits after its own move unless the rules chain one", () => {
    expect(CMM_RULE_RESPONDER.id).toBe("rules");
    expect(CMM_RULE_RESPONDER.respond(snap())).toBe("ask-for-run");
    expect(CMM_RULE_RESPONDER.respond(snap(sibling("ask-for-run")))).toBeNull();
    expect(CMM_RULE_RESPONDER.respond(snap(sibling("ask-for-run"), student(null, [RUN(1)]), sibling("not-yet")))).toBe("ask-for-run");
  });

  it("a run that does not show: not-yet, plus ask-for-run; words alone: ask-for-run", () => {
    expect(play("ST-F-009", [student(null, [RUN(1)])])).toEqual(["ask-for-run", "student runs 1", "not-yet", "ask-for-run"]);
    expect(play("ST-F-009", [student("Floods keep going.")])).toEqual(["ask-for-run", "student words", "ask-for-run"]);
  });

  it("a run that shows: reconsider; then a reason: concede; a further run alone: ask-which", () => {
    expect(play("ST-F-009", [student(null, [RUN(2)]), student("The water stayed after the rain stopped.")])).toEqual(["ask-for-run", "student runs 2", "reconsider", "student words", "concede"]);
    expect(play("ST-F-009", [student(null, [RUN(2)]), student(null, [RUN(1)]), student("See the graph.")])).toEqual(["ask-for-run", "student runs 2", "reconsider", "student runs 1", "ask-which", "student words", "concede"]);
    // A run and a reason sent together: reconsider, then concede, in one reply.
    expect(play("ST-F-009", [student("Look at run 2.", [RUN(2)])])).toEqual(["ask-for-run", "student words runs 2", "reconsider", "concede"]);
    // A reason first, then a run that shows.
    expect(play("ST-F-009", [student("It keeps flooding."), student(null, [RUN(1), RUN(2)])])).toEqual(["ask-for-run", "student words", "ask-for-run", "student runs 1,2", "reconsider", "concede"]);
  });

  it("the student's words are never judged: any words count as a reason", () => {
    expect(play("ST-F-009", [student(null, [RUN(2)]), student("x")]).at(-1)).toBe("concede");
  });

  it("an ended session gets nothing", () => {
    expect(CMM_RULE_RESPONDER.respond(snap(sibling("ask-for-run"), student(null, [RUN(2)]), sibling("reconsider"), student("why"), sibling("concede")))).toBeNull();
    expect(CMM_RULE_RESPONDER.respond(snap(sibling("ask-for-run"), { who: "student", move: "close", text: null, runs: [] }))).toBeNull();
  });
});

describe("the proposal check (every responder's move, before it is recorded)", () => {
  it("a move of the menu, on a session that has not ended, at most two since the student's last turn; none is always allowed", () => {
    expect(CMM_MOVES).toEqual(["ask-for-run", "ask-which", "not-yet", "reconsider", "concede", "close"]);
    expect(cmmMoveProblem(snap(), "ask-for-run")).toBeNull();
    expect(cmmMoveProblem(snap(), null)).toBeNull();
    expect(cmmMoveProblem(snap(), "You are right!")).toBe('"You are right!" is not a move of the menu (ask-for-run, ask-which, not-yet, reconsider, concede, close)');
    expect(cmmMoveProblem(snap(), { say: "hi" })).toMatch(/is not a move of the menu/);
    expect(cmmMoveProblem(snap(sibling("concede")), "ask-for-run")).toBe("the session has ended");
    expect(cmmMoveProblem(snap(student("a"), sibling("not-yet"), sibling("ask-for-run")), "ask-which")).toBe("the sibling has already made 2 moves since the student's last turn");
  });
});

describe("the recorded stand-in (a model responder is tested through recordings)", () => {
  it("answers exactly the snapshots recorded, and throws on any other", () => {
    const s0 = snap();
    const s1 = snap(sibling("ask-for-run"), student("hi"));
    const rec = recordedCmmResponder([
      { snapshot: s0, move: "ask-for-run" },
      { snapshot: s1, move: "ask-which" },
    ], "model-recording-1");
    expect(rec.id).toBe("model-recording-1");
    expect(rec.respond(s0)).toBe("ask-for-run");
    expect(rec.respond(JSON.parse(JSON.stringify(s1)) as CmmSnapshot)).toBe("ask-which");
    expect(() => rec.respond(snap(student("other")))).toThrow("recorded responder model-recording-1: no recording for this snapshot");
  });

  it("a recording of the rules replays the rules' session move for move (the drop-in pattern)", () => {
    const turns: CmmSnapshotTurn[] = [];
    const recording: { snapshot: CmmSnapshot; move: CmmMove | null }[] = [];
    const studentTurns = [student(null, [RUN(1)]), student(null, [RUN(2)]), student("It stayed wet.")];
    const drive = (responder: { respond(s: CmmSnapshot): CmmMove | null }, record: boolean): CmmMove[] => {
      turns.length = 0;
      const moves: CmmMove[] = [];
      const ask = () => {
        for (let i = 0; i < CMM_MAX_REPLY_MOVES; i++) {
          const s = snap(...turns);
          const m = responder.respond(s);
          if (record) recording.push({ snapshot: s, move: m });
          if (m === null) return;
          turns.push(sibling(m));
          moves.push(m);
        }
      };
      ask();
      for (const t of studentTurns) {
        turns.push(t);
        ask();
      }
      return moves;
    };
    const byRules = drive(CMM_RULE_RESPONDER, true);
    expect(byRules).toEqual(["ask-for-run", "not-yet", "ask-for-run", "reconsider", "concede"]);
    expect(drive(recordedCmmResponder(recording), false)).toEqual(byRules);
  });
});

// Plan 024, unit CM2 (round 4, CM-Q3: a model may write the sibling's chat words; "no gating in our code"): the widened
// port. A reply is a move, or {move, text}; the move is checked, the text only for its type.
describe("plan 024 CM2, round 4, CM-Q3: a reply with the responder's own words", () => {
  it("cmmReplyParts: a bare move, {move}, {move, text}; text passed through untouched; only its type is checked", () => {
    expect(cmmReplyParts("not-yet")).toEqual({ move: "not-yet", text: null });
    expect(cmmReplyParts({ move: "not-yet" })).toEqual({ move: "not-yet", text: null });
    const odd = "  Any words at all,\nhowever long: " + "z".repeat(4000);
    expect(cmmReplyParts({ move: "concede", text: odd })).toEqual({ move: "concede", text: odd });
    expect(cmmReplyParts({ move: "concede", text: "" })).toEqual({ move: "concede", text: "" });
    expect(cmmReplyParts({ move: "concede", text: 3 })).toEqual({ problem: "a reply's text is a string when present" });
    expect(cmmReplyParts({ text: "hi" })).toEqual({ problem: "a reply is a move, or {move, text}" });
    // The move of a reply goes through the same proposal check; its words never reach it.
    expect(cmmMoveProblem(snap(), (cmmReplyParts({ move: "You are right!", text: "x" }) as { move: unknown }).move)).toMatch(/is not a move of the menu/);
    expect(cmmMoveProblem(snap(), (cmmReplyParts({ move: "ask-which", text: "Anything a model writes." }) as { move: unknown }).move)).toBeNull();
  });

  it("the rule responder never gives words: every reply in every rules session is a bare move or none", () => {
    const sessions = [
      [student(null, [RUN(1)])],
      [student("Floods keep going.")],
      [student(null, [RUN(2)]), student(null, [RUN(1)]), student("See the graph.")],
      [student("Look at run 2.", [RUN(2)])],
    ];
    for (const s of sessions) for (const m of play("ST-F-009", s)) expect(typeof m).toBe("string");
  });

  it("a recorded stand-in with words replays {move, text} exactly as recorded; without words, a bare move", () => {
    const s0 = snap();
    const s1 = snap({ who: "sibling", move: "ask-for-run", text: "Got a run?", runs: [] }, student("hi"));
    const rec = recordedCmmResponder([
      { snapshot: s0, move: "ask-for-run", text: "Got a run?" },
      { snapshot: s1, move: "ask-which" },
    ]);
    expect(rec.respond(s0)).toEqual({ move: "ask-for-run", text: "Got a run?" });
    expect(rec.respond(s1)).toBe("ask-which");
  });
});
