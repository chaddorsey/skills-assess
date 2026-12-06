// Plan 018, unit I4 (docs/completion/018-I4.md): the link to what prompted a revision, `deriveRevisits` and
// `revisitBasis` (./stances.ts, whose header gives the rule). Checked on synthetic records built with unit F2's live
// record (sims/flooding-model/seen-enough.testkit.ts): a stance, a later seen-enough moment, the claim brought back,
// a new answer: the literal linked pair. Then the cases that give no link, a cut run (no run number), a pause, and
// that nothing in a link judges the reply.
import { FLOOD_CLAIM_MAP, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { HEAVY_LONG, HEAVY_MEDIUM, LiveRecord, curveSeries, prefixOf } from "../sims/flooding-model/seen-enough.testkit";
import { deriveStances, deriveRevisits, revisitBasis } from "./stances";

const W = "After the rain stops, the water already on the land takes time to drain away, so the flood goes on for a while.";

function helpers(r: LiveRecord) {
  const pose = (id = "ST-F-042") => r.record.append({ kind: "statement", statementId: id, presenter: "activity", words: W, response: null, supportSeq: null } as never).seq;
  const answer = (posedSeq: number, a: Record<string, unknown>, id = "ST-F-042") =>
    r.record.append({ kind: "statement", statementId: id, posedSeq, assistance: "prompted-content", supportSeq: null, ...a } as never).seq;
  const notSeen = { response: "agree", evidence: [], noEvidence: "not-seen-yet", prediction: null };
  const cites = (response: string, run: number) => ({ response, evidence: [{ kind: "run", run }], prediction: null });
  const why = (stanceSeq: number) => r.record.append({ kind: "rationale", stanceSeq, question: "Why?", text: "invented", version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null } as never).seq;
  return { pose, answer, notSeen, cites, why };
}

// a2p1 (seqs: session 1, page 2). ST-F-042 posed (3) before any run and agreed with "I haven't seen it yet" (4); run 1,
// Heavy and Medium, to its natural end (start 5, end 6, its series 7: ST-F-042's seen-enough moment, condition C, at
// the end, seq 6); the claim brought back (8); disagreed citing run 1 (9); its "Why?" (10).
function broughtBack(): EvidenceEntry[] {
  const r = new LiveRecord("a2p1", "fixture-i4-revisit");
  const h = helpers(r);
  h.answer(h.pose(), h.notSeen);
  r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337));
  h.why(h.answer(h.pose(), h.cites("disagree", 1)));
  return r.entries();
}

describe("bringing a claim back: the literal linked pair", () => {
  const e = broughtBack();

  it("the synthetic record is what the comment says", () => {
    expect(e.map((x) => [x.seq, x.kind === "student-event" ? x.name : x.kind])).toEqual([
      [1, "session"],
      [2, "rung"],
      [3, "statement"],
      [4, "statement"],
      [5, "SimulationStarted"],
      [6, "SimulationEnded"],
      [7, "time-course"],
      [8, "statement"],
      [9, "statement"],
      [10, "rationale"],
    ]);
  });

  it("deriveRevisits gives exactly one link: the earlier stance 4 and the reply 9, beside run 1", () => {
    expect(deriveRevisits(e, FLOOD_CLAIM_MAP)).toEqual([
      { claim: "ST-F-042", earlierSeq: 4, seq: 9, posedSeq: 8, startedSeq: 5, run: 1, momentSeq: 6, condition: "C", how: "natural end" },
    ]);
  });

  it("the stance history agrees: the reply revises the earlier stance and carries its Why?", () => {
    const s = deriveStances(e, FLOOD_CLAIM_MAP).find((c) => c.id === "ST-F-042")!.stances;
    expect(s.map((x) => [x.seq, x.response, x.citedRuns, x.noEvidence, x.revises, x.rationales])).toEqual([
      [4, "agree", [], "not-seen-yet", null, []],
      [9, "disagree", [1], null, 4, [{ seq: 10, version: 1 }]],
    ]);
  });

  it("revisitBasis at the posing names the same pair and run; before the run's series is in, none", () => {
    expect(revisitBasis(e, "ST-F-042", "a2p1", FLOOD_CLAIM_MAP, 8)).toEqual({
      claim: "ST-F-042",
      earlier: { seq: 4, response: "agree", citedRuns: [], noEvidence: "not-seen-yet" },
      moment: { startedSeq: 5, run: 1, seq: 6, courseSeq: 7, condition: "C", how: "natural end", page: "a2p1" },
    });
    expect(revisitBasis(e, "ST-F-042", "a2p1", FLOOD_CLAIM_MAP, 7)).toBeNull();
    // Now (after the reply), the latest stance is 9 and no moment came after it.
    expect(revisitBasis(e, "ST-F-042", "a2p1", FLOOD_CLAIM_MAP)).toBeNull();
    // Another page: the moment is a2p1's.
    expect(revisitBasis(e, "ST-F-042", "a5p2", FLOOD_CLAIM_MAP, 8)).toBeNull();
  });

  it("nothing in a link judges the reply (no verdict, score, change or match field)", () => {
    const [link] = deriveRevisits(e, FLOOD_CLAIM_MAP);
    expect(Object.keys(link!)).toEqual(["claim", "earlierSeq", "seq", "posedSeq", "startedSeq", "run", "momentSeq", "condition", "how"]);
    expect(JSON.stringify(link)).not.toMatch(/correct|right|wrong|score|level|changed|match|misconception|verdict/i);
  });
});

describe("no link", () => {
  it("no earlier stance: the first answer after a moment is not a revision", () => {
    const r = new LiveRecord("a2p1", "fixture-i4-none-1");
    const h = helpers(r);
    r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337));
    h.answer(h.pose(), h.cites("agree", 1));
    expect(deriveRevisits(r.entries(), FLOOD_CLAIM_MAP)).toEqual([]);
  });

  it("the moment came before the earlier stance, and none after it", () => {
    const r = new LiveRecord("a2p1", "fixture-i4-none-2");
    const h = helpers(r);
    r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337));
    h.answer(h.pose(), h.cites("agree", 1));
    h.answer(h.pose(), h.cites("agree", 1));
    expect(deriveRevisits(r.entries(), FLOOD_CLAIM_MAP)).toEqual([]);
  });

  it("a run after the stance that meets no condition for the claim (cut before the flood)", () => {
    const r = new LiveRecord("a2p1", "fixture-i4-none-3");
    const h = helpers(r);
    h.answer(h.pose(), h.notSeen);
    r.start({ storm: 3 }).cut("restart", 40, prefixOf(curveSeries(HEAVY_LONG, 337), 41));
    h.answer(h.pose(), h.notSeen);
    expect(deriveRevisits(r.entries(), FLOOD_CLAIM_MAP)).toEqual([]);
  });

  it("the moment is on another page than the posing", () => {
    const r = new LiveRecord("a2p1", "fixture-i4-none-4");
    const h = helpers(r);
    h.answer(h.pose(), h.notSeen);
    r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337));
    r.restart().rung("a5p2");
    h.answer(h.pose(), h.notSeen);
    expect(deriveRevisits(r.entries(), FLOOD_CLAIM_MAP)).toEqual([]);
  });

  it("only the first answer to a brought-back card is its reply; a further answer revises it as any stance does", () => {
    const r = new LiveRecord("a2p1", "fixture-i4-second");
    const h = helpers(r);
    const earlier = h.answer(h.pose(), h.notSeen);
    r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337));
    const p = h.pose();
    const reply = h.answer(p, h.cites("agree", 1));
    const further = h.answer(p, h.cites("disagree", 1));
    expect(deriveRevisits(r.entries(), FLOOD_CLAIM_MAP).map((l) => [l.earlierSeq, l.seq])).toEqual([[earlier, reply]]);
    expect(deriveStances(r.entries(), FLOOD_CLAIM_MAP).find((c) => c.id === "ST-F-042")!.stances.map((s) => [s.seq, s.revises])).toEqual([
      [earlier, null],
      [reply, earlier],
      [further, reply],
    ]);
  });
});

describe("a cut run and a pause", () => {
  it("a run cut past the peak: the link names its start and has no run number; agree after agree is linked like any reply", () => {
    const r = new LiveRecord("a2p1", "fixture-i4-cut");
    const h = helpers(r);
    const earlier = h.answer(h.pose(), h.notSeen);
    r.start({ storm: 3 });
    const startedSeq = r.entries().at(-1)!.seq;
    r.cut("restart", 120, prefixOf(curveSeries(HEAVY_LONG, 337), 116));
    const cutSeq = r.entries().find((x) => x.kind === "student-event" && x.name === "SimulationEnded")!.seq;
    const p = h.pose();
    const reply = h.answer(p, h.notSeen);
    expect(deriveRevisits(r.entries(), FLOOD_CLAIM_MAP)).toEqual([
      { claim: "ST-F-042", earlierSeq: earlier, seq: reply, posedSeq: p, startedSeq, run: null, momentSeq: cutSeq, condition: "C", how: "cut" },
    ]);
  });

  it("a pause past the peak in a run still open: the link's moment is the pause's", () => {
    const r = new LiveRecord("a2p1", "fixture-i4-pause");
    const h = helpers(r);
    const earlier = h.answer(h.pose(), h.notSeen);
    r.start({ storm: 3 }).pause(110, curveSeries(HEAVY_LONG, 337));
    const pauseSeq = r.entries().find((x) => x.kind === "student-event" && x.name === "SimulationStopped")!.seq;
    const p = h.pose();
    const reply = h.answer(p, h.notSeen);
    expect(deriveRevisits(r.entries(), FLOOD_CLAIM_MAP).map((l) => [l.claim, l.earlierSeq, l.seq, l.momentSeq, l.how, l.run])).toEqual([
      ["ST-F-042", earlier, reply, pauseSeq, "pause", null],
    ]);
  });
});
