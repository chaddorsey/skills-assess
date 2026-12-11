// Plan 030 EA (the owner's round-4 BR4-E-adapt = after-intro, BR4-E-author = after-intro;
// docs/pedagogy/review/answers-2026-12-11-evo-round-4/responses.json): the arc's two points on Evolution Readiness's rows
// path. The real ER reader and the common rows source (createRowsSituationsSource with its `arc` option,
// ./arc-situations.ts), evo's real arc port (sims/evolution-readiness/facts/arc-reader.ts) and its page list; a
// stand-in presenter that records what it is asked to carry. Records are built as the page builds them: stream events
// through the app's record, the model's state (three-sunlight's leaf-size counts) in their data.
import { ER_PAGE_ORDER, ER_PAGE_TABLE, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { ER_SCAFFOLD_DEFAULTS, ER_SITUATION_ROWS } from "../../curricula/evolution-readiness/situations";
import { ARC_STAGES_DEFAULT, stageOf } from "../../evidence/arc-stages";
import { planTestClaim, STATEMENT_FROM_IDS } from "../../evidence/claims";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { erArcReading } from "../../sims/evolution-readiness/facts/arc-reader";
import { erRunLifecycle } from "../../sims/evolution-readiness/run-lifecycle";
import { createErSituationsReader } from "./er-situations-reader";
import { createRowsSituationsSource } from "./rows-situations";

const MODEL_OF = new Map<string, string>(ER_PAGE_TABLE.map((r) => [r.id, r.incarnation]));
type Sizes = Record<string, number>;
const SCRIPTED: Sizes = { "5": 5, "4": 1, "6": 1 };

function world(page: string, arc = true, cards = false) {
  let t = 1_000_000;
  const timers: { at: number; fn: () => void; live: boolean }[] = [];
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => t, sessionId: "er-arc", runLifecycle: erRunLifecycle });
  r.setRung(page);
  const carried: string[] = [];
  const present = (row: string, _key: string, anchor: string, statement: string | null) => {
    carried.push(`${row} ${anchor}${statement === null ? "" : ` ${statement}`}`);
    return true;
  };
  const schedule = (fn: () => void, ms: number) => {
    const x = { at: t + ms, fn, live: true };
    timers.push(x);
    return () => {
      x.live = false;
    };
  };
  const src = createRowsSituationsSource({
    record: r,
    reader: createErSituationsReader(ER_SITUATION_ROWS),
    defaults: ER_SCAFFOLD_DEFAULTS,
    // With `cards`, the ordinary card (R-er-card) is posed and recorded in `carried` as "card <id>".
    poser: cards
      ? { whyNot: () => null, pose: (id: string, supportSeq: number) => (carried.push(`card ${id}`), { statementId: id, posedSeq: r.append({ kind: "statement", statementId: id, presenter: "activity", words: id, response: null, supportSeq } as never).seq }) }
      : { whyNot: () => "no card in this test", pose: () => null },
    dispatch: () => undefined,
    schedule,
    now: () => t,
    ...(arc ? { arc: { situations: { pageOrder: ER_PAGE_ORDER, stages: ARC_STAGES_DEFAULT, testFromIds: STATEMENT_FROM_IDS, reader: erArcReading }, holds: new Set(["R-er-card", "R-er-revisit"]), holdMs: 10_000, present } } : {}),
  });
  const until = (to: number) => {
    for (;;) {
      const due = timers.filter((x) => x.live && x.at <= to).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      due.live = false;
      t = Math.max(t, due.at);
      due.fn();
    }
    t = Math.max(t, to);
  };
  const model = MODEL_OF.get(page)!;
  const state = (sizes: Sizes, running: boolean) => ({ model, date: t, season: "summer", running, counts: { "varied plants": { total: Object.values(sizes).reduce((a, b) => a + b, 0), by: { size: sizes } } }, settings: {} });
  const ev = (name: string, data: Record<string, unknown> = {}) => {
    until(t + 1000);
    r.appendStreamEvent({ name, data, at: t });
  };
  // One run: Start at `first`, Pause at `end`; then a Reset (the next run starts afresh).
  const run = (first: Sizes, end: Sizes) => {
    ev("ModelStarted", { tick: 0, phase: "setup", state: state(first, true) });
    ev("ModelStopped", { by: "student", tick: 80, phase: "running", state: state(end, false) });
  };
  const reset = () => ev("ModelReset", {});
  // Play again after a pause (a resume of the same run, by the fold) and Pause: another close of the run.
  const resume = (sizes: Sizes) => {
    ev("ModelStarted", { tick: 81, phase: "running", state: state(sizes, true) });
    ev("ModelStopped", { by: "student", tick: 90, phase: "running", state: state(sizes, false) });
  };
  // (An Agree or Disagree citing no run is refused by the record itself: evidence/record.ts statementProblem.)
  const answer = (id: string, response: "agree" | "disagree") => {
    until(t + 1000);
    const p = r.append({ kind: "statement", statementId: id, presenter: "activity", words: "w", response: null, supportSeq: null } as never);
    r.append({ kind: "statement", statementId: id, posedSeq: p.seq, response, evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "unaided", supportSeq: null } as never);
  };
  const adapt = (id: string) => {
    until(t + 1000);
    r.append(planTestClaim(r.entries(), { text: `My words about ${id}.`, from: id }, STATEMENT_FROM_IDS)!);
  };
  const decisions = () => src.decisions().filter((d) => d.row === "R-adapt" || d.row === "R-author").map((d) => `${d.row} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  return { r, carried, run, reset, resume, answer, adapt, decisions, quiet: (ms = 60_000) => until(t + ms), entries: (): readonly EvidenceEntry[] => r.entries() };
}

describe("plan 030 EA: the stages of evo's pages (the default boundaries on ER_PAGE_ORDER)", () => {
  it("a1p3, a1p4 -> 1; a2p2, a2p7 -> 2; a3p2 -> 3", () => {
    expect(["a1p3", "a1p4", "a2p2", "a2p7", "a3p2"].map((p) => stageOf(ER_PAGE_ORDER, p, ARC_STAGES_DEFAULT))).toEqual([1, 1, 2, 2, 3]);
  });
});

describe("plan 030 EA: R-adapt on evo (stage 2)", () => {
  it("a2p7: answered ST-E-014 citing a run; a later run shows it again -> the point at 'Test this' on ST-E-014's card", () => {
    const w = world("a2p7");
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    w.answer("ST-E-014", "agree");
    w.reset();
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    expect(w.carried).toContain("R-adapt page:test-this ST-E-014");
    expect(w.decisions()).toContain("R-adapt delivered");
  });
  it("an ordinary card raised at a later close of the same run waits until the point is made and held", () => {
    const w = world("a2p7", true, true);
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    w.answer("ST-E-014", "agree");
    w.reset();
    const before = w.carried.length;
    w.run({ "5": 1 }, SCRIPTED);
    w.resume(SCRIPTED);
    w.quiet(5_000);
    const now = w.carried.slice(before);
    w.quiet();
    const all = w.carried.slice(before);
    expect(all[0]).toBe("R-adapt page:test-this ST-E-014");
    // No card within the point's hold.
    expect(now.filter((c) => c.startsWith("card "))).toEqual([]);
  });

  it("a later run that does not show it: no point", () => {
    const w = world("a2p7");
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    w.answer("ST-E-014", "agree");
    w.reset();
    w.run({ "5": 1 }, { "5": 4 });
    w.quiet();
    expect(w.carried.filter((c) => c.startsWith("R-adapt"))).toEqual([]);
  });
  it("a statement already adapted: no point", () => {
    const w = world("a2p7");
    w.answer("ST-E-014", "disagree");
    w.adapt("ST-E-014");
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    expect(w.carried.filter((c) => c.startsWith("R-adapt"))).toEqual([]);
  });
  it("a2p7: a statement with no reader there (ST-E-013) never gets the point", () => {
    const w = world("a2p7");
    w.answer("ST-E-013", "agree");
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    expect(w.carried.filter((c) => c.startsWith("R-adapt"))).toEqual([]);
  });
  it("without the arc option nothing is raised (intro off)", () => {
    const w = world("a2p7", false);
    w.answer("ST-E-014", "agree");
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    expect(w.carried).toEqual([]);
    expect(w.decisions()).toEqual([]);
  });
});

describe("plan 030 EA: R-author on evo (stage 3)", () => {
  it("a3p2, nothing held, nothing written: at the run's close -> the point at the words box", () => {
    const w = world("a3p2");
    w.run({ "5": 1 }, { "5": 1 });
    w.quiet();
    expect(w.carried).toEqual(["R-author page:words"]);
  });
  it("a held statement with no reader on the page (ST-E-011 on a3p2): 'cannot tell' -> no point", () => {
    const w = world("a3p2");
    w.answer("ST-E-011", "agree");
    w.run({ "5": 1 }, { "5": 1 });
    w.quiet();
    expect(w.carried).toEqual([]);
  });
  it("a held statement the run showed (ST-E-014, the scripted young) -> no point; a run that did not show it -> the point", () => {
    const a = world("a3p2");
    a.answer("ST-E-014", "agree");
    a.run({ "5": 1 }, SCRIPTED);
    a.quiet();
    expect(a.carried).toEqual([]);
    const b = world("a3p2");
    b.answer("ST-E-014", "agree");
    b.run({ "5": 1 }, { "5": 3 });
    b.quiet();
    expect(b.carried).toEqual(["R-author page:words"]);
  });
  it("a held statement off the page's reveal pages (ST-E-001, a1) counts as not shown, by the reveal", () => {
    const w = world("a3p2");
    w.answer("ST-E-001", "agree");
    w.run({ "5": 1 }, { "5": 1 });
    w.quiet();
    expect(w.carried).toEqual(["R-author page:words"]);
  });
  it("written on the page first: no point", () => {
    const w = world("a3p2");
    w.answer("ST-E-014", "agree");
    w.adapt("ST-E-014");
    w.run({ "5": 1 }, { "5": 1 });
    w.quiet();
    expect(w.carried).toEqual([]);
  });
  it("stage 1 (a1p3) and intro off: nothing", () => {
    const a = world("a1p3");
    a.run({ "5": 1 }, { "5": 1 });
    a.quiet();
    expect(a.carried).toEqual([]);
    const b = world("a3p2", false);
    b.run({ "5": 1 }, { "5": 1 });
    b.quiet();
    expect(b.carried).toEqual([]);
  });
});
