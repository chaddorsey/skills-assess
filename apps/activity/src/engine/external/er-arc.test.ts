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
  const present = (row: string, _key: string, anchor: string) => {
    carried.push(`${row} ${anchor}`);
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
    ...(arc ? { arc: { situations: { pageOrder: ER_PAGE_ORDER, stages: ARC_STAGES_DEFAULT, reader: erArcReading }, present } } : {}),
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
  // Plan 030 ER2: optionally with three-sunlight's per-box places (shell/run.js places()).
  const state = (sizes: Sizes, running: boolean, places?: readonly unknown[]) => ({ model, date: t, season: "summer", running, counts: { "varied plants": { total: Object.values(sizes).reduce((a, b) => a + b, 0), by: { size: sizes } } }, settings: {}, ...(places ? { places: { by: "sunlight", kind: "size", cells: places } } : {}) });
  const ev = (name: string, data: Record<string, unknown> = {}) => {
    until(t + 1000);
    r.appendStreamEvent({ name, data, at: t });
  };
  // One run: Start at `first`, Pause at `end`; then a Reset (the next run starts afresh).
  // Plan 030 ER2: `between`, student events before the Pause (the info tool's AgentInspected, AgentCarried); `places`, the
  // end reading's per-box places.
  const run = (first: Sizes, end: Sizes, between: readonly [string, Record<string, unknown>][] = [], places?: readonly unknown[]) => {
    ev("ModelStarted", { tick: 0, phase: "setup", state: state(first, true) });
    for (const [name, data] of between) ev(name, data);
    ev("ModelStopped", { by: "student", tick: 80, phase: "running", state: state(end, false, places) });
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
  const decisions = () => src.decisions().filter((d) => d.row === "R-author").map((d) => `${d.row} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  return { r, carried, run, reset, resume, answer, adapt, decisions, quiet: (ms = 60_000) => until(t + ms), entries: (): readonly EvidenceEntry[] => r.entries() };
}

describe("plan 030 EA: the stages of evo's pages (the default boundaries on ER_PAGE_ORDER)", () => {
  it("a1p3, a1p4 -> 1; a2p2, a2p7 -> 2; a3p2 -> 3", () => {
    expect(["a1p3", "a1p4", "a2p2", "a2p7", "a3p2"].map((p) => stageOf(ER_PAGE_ORDER, p, ARC_STAGES_DEFAULT))).toEqual([1, 1, 2, 2, 3]);
  });
});

// Plan 031 unit M (M2, named edit; the owner, 2026-12-15: "Retire the nudge"): R-adapt is retired. Was: six cases pinning
// R-adapt on a2p7 (the point at 'Test this' on ST-E-014's card; a card waiting for the point's hold; no point for a run
// that does not show it, an adapted statement, a statement with no reader; nothing without the arc option).
describe("plan 031 M2: R-adapt retired on evo (stage 2)", () => {
  it("a2p7: answered ST-E-014 citing a run; a later run shows it again -> no point (the record that raised R-adapt before M2)", () => {
    const w = world("a2p7");
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    w.answer("ST-E-014", "agree");
    w.reset();
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    expect(w.carried).toEqual([]);
    expect(w.decisions()).toEqual([]);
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

// Plan 030 ER2 (the owner's round-6 EA-E-places-three = fund, EA-E-inspect = fund): the new readers through the same rows
// path. three-sunlight's young after the size-4 young and one size-5 young are carried to the bright box (light 7).
describe("plan 030 ER2: the new readers on the arc", () => {
  const c = (place: number, kind: string, total: number, flowers: number, healthy: number) => ({ place, kind, total, flowers, mature: total, healthy });
  const MOVED = [c(7, "4", 1, 1, 1), c(7, "5", 1, 0, 0), c(6, "5", 3, 3, 3), c(6, "6", 1, 0, 0)];
  const look = (x: number, y: number, age: number): [string, Record<string, unknown>] => ["AgentInspected", { species: "varied plants", properties: { gen: 2, size: 4, "root size": 5, age, health: 1 }, at: { x, y } }];
  // Plan 031 M2 (named edit): three R-adapt cases removed (ST-E-019 shown again on a2p7 -> the point; size 4 staying in
  // the parent's box -> no point; ST-E-017 inspected twice -> the point). The readers themselves are pinned in
  // sims/evolution-readiness/facts (er2-readers.test.ts, young.test.ts); R-author's use of them stays below.
  it("a3p2: ST-E-019 held (was 'cannot tell', which stopped the point): a run that does not show it -> the point at the words box", () => {
    const w = world("a3p2");
    w.answer("ST-E-019", "agree");
    w.run({ "5": 1 }, { "5": 1 });
    w.quiet();
    expect(w.carried).toEqual(["R-author page:words"]);
  });
  it("a3p2: ST-E-017 held and the run shows it (one plant inspected twice) -> no point at the words box", () => {
    const w = world("a3p2");
    w.answer("ST-E-017", "agree");
    w.run({ "5": 1 }, { "5": 1 }, [look(200, 230, 45), look(200, 230, 52)]);
    w.quiet();
    expect(w.carried).toEqual([]);
  });
});
