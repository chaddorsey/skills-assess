// Plan 030 LB (docs/completion/030-LB.md): the arc on the Lab face's rows path, below the page: the real Lab situations
// reader (with its run closes), the common rows source with the `arc` option as features/engine.ts builds it for the Lab
// (the Lab's arc reader, `adaptAt` and `adaptOverBudget` from sims/intro-ports.ts, the Lab face's page list and stage
// boundaries, the Lab's "Test this" statements, ROWS_ARC_HOLDS), and a stand-in presenter that records what it is asked
// to carry. Synthetic Lab records (every value invented; the reads pass evidence/time-course.ts).
// Plan 030 LB2 (docs/completion/030-LB2.md; the owner's round-8 answers LB-bring-back = run-end and LB-budget = exempt):
// the Lab port's moment is now "run-close" (R-adapt when a run that shows again a statement answered before it ENDS:
// its span closes at Reset or the Starting Water Level menu), and R-adapt is outside the Lab's per-visit move budget.
// The walks below need no statement put up twice: the student answers the card R-lab-card poses, once. (Named edits:
// LB's walks answered twice, the second time after a stand-in posing; they are kept only for the "answer" option.)
import { LAB_TEMPLATE_HIGH, LAB_TEMPLATE_LOW, type EvidenceEntry, type LabStateRead, type StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { labFace } from "../../curricula/geo-flood-678/lab";
import { LAB_SITUATION_ROWS } from "../../curricula/geo-flood-678/situations";
import { introScopeListOf } from "../../curricula/index";
import { arcStagesOf, stageOf } from "../../evidence/arc-stages";
import { planTestClaim, testFromIdsOf, TEST_FROM_IDS } from "../../evidence/claims";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { labTimeCourseDraft } from "../../evidence/time-course";
import { INTRO_PORTS } from "../../sims/intro-ports";
import { labArcReading } from "../../sims/lab/facts/arc-reader";
import { labRunLifecycle } from "../../sims/lab/run-lifecycle";
import { ROWS_ARC_HOLDS } from "../../features/engine";
import { createLabSituationsReader } from "./lab-situations-reader";
import { createRowsSituationsSource } from "./rows-situations";

const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const wt = (ticks: number, standing: number, template: string, bankRainInRiver = 0): LabStateRead => ({ ticks, template, bankColumns: 253, saturatedBankColumns: standing + 3, standingBankColumns: standing, riverTopY: -21, farmStanding: null, pavementStanding: null, bankRainInRiver });
const PORT = INTRO_PORTS.lab!;

function world(page: string, opts: { arc?: boolean; adaptAt?: "run-close" | "answer"; overBudget?: boolean; initial?: readonly EvidenceEntry[]; at?: number } = {}) {
  let t = opts.at ?? 1_000_000;
  const timers: { at: number; fn: () => void; live: boolean }[] = [];
  // LB2: `initial`, the stored record a page LOAD reads (a reload: the record appends its session entry, which abandons
  // an open span, then the page's rung entry).
  const store = createMemoryStore(opts.initial ?? [], "lab");
  const r = createRecord({ store, now: () => t, sessionId: "lab-arc-rows", runLifecycle: labRunLifecycle });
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
  const pose = (id: string, supportSeq: number | null) => {
    carried.push(`card ${id}`);
    return { statementId: id, posedSeq: r.append({ kind: "statement", statementId: id, presenter: "activity", words: id, response: null, supportSeq } as never).seq };
  };
  const arc = opts.arc ?? true;
  const src = createRowsSituationsSource({
    record: r,
    reader: createLabSituationsReader(LAB_SITUATION_ROWS),
    defaults: labFace.situations!.defaults,
    poser: { whyNot: () => null, pose },
    dispatch: () => undefined,
    schedule,
    now: () => t,
    ...(arc
      ? { arc: { situations: { pageOrder: introScopeListOf(labFace)!, stages: arcStagesOf(labFace), testFromIds: testFromIdsOf(labFace.statements), reader: PORT.arcReader!, adaptAt: opts.adaptAt ?? PORT.arcAdaptAt }, holds: ROWS_ARC_HOLDS, holdMs: 10_000, adaptOverBudget: opts.overBudget ?? PORT.arcAdaptOverBudget === true, present } }
      : {}),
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
  const quiet = (ms = 30_000) => until(t + ms);
  // `menu`: the student used the Starting Water Level menu in the span (so R-lab-tour has nothing to show at its close).
  const span = (setup: { rainProbability: number; template: string }, moment: LabStateRead | null, pause: LabStateRead, menu = true) => {
    until(t + 1000);
    const start = r.appendStreamEvent(ev("StartedModel", setup))!;
    if (menu) r.appendStreamEvent(ev("PulldownChanged", { id: "templatePulldown", value: setup.template }));
    if (moment) r.append(labTimeCourseDraft(start.seq, moment, "moment"));
    until(t + 1000);
    const stop = r.appendStreamEvent(ev("StoppedModel", setup))!;
    r.append(labTimeCourseDraft(stop.seq, pause, "pause"));
    until(t + 1000);
    r.appendStreamEvent(ev("ReloadedModel", setup));
    return start.seq;
  };
  const answer = (id: string, run: number) => {
    until(t + 1000);
    const posed = [...r.entries()].reverse().find((e) => e.kind === "statement" && e.response === null && e.statementId === id)!;
    return r.append({ kind: "statement", statementId: id, posedSeq: posed.seq, response: "agree", evidence: [{ kind: "run", run }], prediction: null, assistance: "unaided", supportSeq: null } as never);
  };
  return { r, store, src, carried, quiet, span, answer, pose: (id: string) => pose(id, null), until, now: () => t };
}
const HIGH = { rainProbability: 0.5, template: LAB_TEMPLATE_HIGH };
const LOW = { rainProbability: 0.5, template: LAB_TEMPLATE_LOW };

describe("plan 030 LB: the Lab's place in the arc and its statements in \"Test this\"", () => {
  // Plan 030 LB2 (named edit; was "R-adapt at the answer" and PORT.arcAdaptAt "answer"): the owner's LB-bring-back =
  // run-end and LB-budget = exempt.
  it("both Lab pages are stage 2 (adapt), by the face's places; the Lab port has the arc only, R-adapt at a run's close, outside the budget", () => {
    const order = introScopeListOf(labFace)!;
    expect(["a2p5", "a3p2"].map((p) => stageOf(order, p, arcStagesOf(labFace)))).toEqual([2, 2]);
    expect(PORT.intro).toBeUndefined();
    expect(PORT.arcReader).toBe(labArcReading);
    expect(PORT.arcAdaptAt).toBe("run-close");
    expect(PORT.arcAdaptOverBudget).toBe(true);
    // Evolution Readiness and flood are unchanged: run-close by default, within the budget.
    expect(INTRO_PORTS["evolution-readiness"]!.arcAdaptAt).toBeUndefined();
    expect(INTRO_PORTS["evolution-readiness"]!.arcAdaptOverBudget).toBeUndefined();
    expect(INTRO_PORTS["flooding-model"]!.arcAdaptOverBudget).toBeUndefined();
  });

  it("\"Test this\" takes up every Lab statement (they are flood's, in TEST_FROM_IDS): the same set with intro on or off", () => {
    expect(testFromIdsOf(labFace.statements)).toBe(TEST_FROM_IDS);
    for (const id of ["ST-F-010", "ST-F-034", "ST-F-035", "ST-F-043", "ST-F-044"]) {
      expect(TEST_FROM_IDS.has(id)).toBe(true);
      expect(planTestClaim([], { text: "In my words.", from: id })).toMatchObject({ kind: "thinking", from: id, version: 1 });
    }
  });
});

describe("plan 030 LB2: R-adapt on a2p5 when a run that shows the answered statement again ENDS (the owner's LB-bring-back = run-end)", () => {
  // Run 1 (High, the student used the menu, so no tour): ST-F-034's water-table moment -> R-lab-card poses ST-F-034 (the
  // rules, not a stand-in); the student agrees citing run 1, ONCE. Run 2 (High) shows it again (or not); its Reset ends it.
  function walk(w: ReturnType<typeof world>, run2Shows: boolean) {
    w.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH));
    w.quiet();
    expect(w.carried).toEqual(["card ST-F-034"]);
    w.answer("ST-F-034", 1);
    w.quiet();
    const run2 = w.span(HIGH, run2Shows ? wt(1040, 2, LAB_TEMPLATE_HIGH) : null, run2Shows ? wt(1100, 4, LAB_TEMPLATE_HIGH) : wt(100, 0, LAB_TEMPLATE_HIGH));
    w.quiet();
    return run2;
  }
  const answers = (w: ReturnType<typeof world>) => w.r.entries().filter((e) => e.kind === "statement" && e.response !== null).length;
  it("run 2 shows ST-F-034 again -> one R-adapt naming ST-F-034, raised at run 2's Reset (its span's close), with ONE answer in the record", () => {
    const w = world("a2p5");
    const run2 = walk(w, true);
    expect(w.carried).toEqual(["card ST-F-034", "R-adapt page:test-this ST-F-034"]);
    expect(answers(w)).toBe(1);
    const d = w.src.decisions().find((x) => x.row === "R-adapt")!;
    expect(d.outcome).toBe("delivered");
    const trigger = w.r.entries().find((e) => e.seq === Number(d.decisionKey.split(":")[1]))! as EvidenceEntry;
    expect(trigger).toMatchObject({ kind: "student-event", name: "ReloadedModel" });
    // The close of run 2 (the span opened at run2), not run 1's.
    expect(trigger.seq).toBeGreaterThan(run2);
    // Once per statement per visit: a third run that shows it again raises no second point.
    w.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH));
    w.quiet();
    expect(w.carried.filter((c) => c.startsWith("R-adapt"))).toHaveLength(1);
  });
  it("the Starting Water Level menu ends a span too (it reloads the model): R-adapt at that close", () => {
    const w = world("a2p5");
    w.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH));
    w.quiet();
    w.answer("ST-F-034", 1);
    w.quiet();
    w.until(1000 + w.r.entries().at(-1)!.at);
    w.r.appendStreamEvent(ev("StartedModel", HIGH));
    const start = w.r.entries().at(-1)!.seq;
    w.r.append(labTimeCourseDraft(start, wt(1040, 2, LAB_TEMPLATE_HIGH), "moment"));
    // Still open: nothing yet ("never during a run").
    w.quiet();
    expect(w.carried.filter((c) => c.startsWith("R-adapt"))).toEqual([]);
    w.r.appendStreamEvent(ev("PulldownChanged", { id: "templatePulldown", value: LAB_TEMPLATE_LOW }));
    w.r.appendStreamEvent(ev("ReloadedModel", LOW));
    w.quiet();
    expect(w.carried.filter((c) => c.startsWith("R-adapt"))).toEqual(["R-adapt page:test-this ST-F-034"]);
  });
  it("a Pause is not a Lab run's end: paused after showing it again, no point until the span closes", () => {
    const w = world("a2p5");
    w.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH));
    w.quiet();
    w.answer("ST-F-034", 1);
    w.quiet();
    w.until(1000 + w.r.entries().at(-1)!.at);
    const start = w.r.appendStreamEvent(ev("StartedModel", HIGH))!.seq;
    w.r.append(labTimeCourseDraft(start, wt(1040, 2, LAB_TEMPLATE_HIGH), "moment"));
    const stop = w.r.appendStreamEvent(ev("StoppedModel", HIGH))!.seq;
    w.r.append(labTimeCourseDraft(stop, wt(1100, 4, LAB_TEMPLATE_HIGH), "pause"));
    w.quiet(60_000);
    expect(w.carried.filter((c) => c.startsWith("R-adapt"))).toEqual([]);
    w.r.appendStreamEvent(ev("ReloadedModel", HIGH));
    w.quiet();
    expect(w.carried.filter((c) => c.startsWith("R-adapt"))).toEqual(["R-adapt page:test-this ST-F-034"]);
  });
  it("a page LOAD while run 2 is open (it abandons the span: the Lab's lifecycle) raises the point at the load, and the load's page entry drops it: no ring after a reload", () => {
    const w = world("a2p5");
    w.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH));
    w.quiet();
    w.answer("ST-F-034", 1);
    w.quiet();
    w.until(1000 + w.r.entries().at(-1)!.at);
    const s2 = w.r.appendStreamEvent(ev("StartedModel", HIGH))!.seq;
    w.r.append(labTimeCourseDraft(s2, wt(1040, 2, LAB_TEMPLATE_HIGH), "moment"));
    expect(w.carried.filter((c) => c.startsWith("R-adapt"))).toEqual([]);
    w.src.dispose();
    // The reload: the same stored record, a new page (its session entry abandons run 2, then its rung entry).
    const v = world("a2p5", { initial: w.store.load(), at: w.now() + 5000 });
    v.quiet(120_000);
    const abandoned = v.r.entries().find((e) => e.kind === "abandoned");
    expect(abandoned).toMatchObject({ startedSeq: s2 });
    expect(v.carried.filter((c) => c.startsWith("R-adapt"))).toEqual([]);
    const d = v.src.decisions().filter((x) => x.row === "R-adapt");
    expect(d.map((x) => [x.claim, x.outcome, x.why])).toEqual([["ST-F-034", "suppressed", "no quiet moment before the student left"]]);
  });
  it("run 2 does not show it -> none; with the arc off -> none; never answered -> none; answered only AFTER run 2 started -> none", () => {
    const a = world("a2p5");
    walk(a, false);
    expect(a.carried.filter((c) => c.startsWith("R-"))).toEqual([]);
    const b = world("a2p5", { arc: false });
    walk(b, true);
    expect(b.carried.filter((c) => c.startsWith("R-"))).toEqual([]);
    const c = world("a2p5");
    c.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH));
    c.quiet();
    c.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH));
    c.quiet();
    expect(c.carried.filter((x) => x.startsWith("R-"))).toEqual([]);
    // Answered while run 2 is open (run 2 started before the answer): run 2 is no LATER run.
    const d = world("a2p5");
    d.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH));
    d.quiet();
    d.until(1000 + d.r.entries().at(-1)!.at);
    const s2 = d.r.appendStreamEvent(ev("StartedModel", HIGH))!.seq;
    d.r.append(labTimeCourseDraft(s2, wt(1040, 2, LAB_TEMPLATE_HIGH), "moment"));
    d.answer("ST-F-034", 1);
    d.r.appendStreamEvent(ev("ReloadedModel", HIGH));
    d.quiet();
    expect(d.carried.filter((x) => x.startsWith("R-"))).toEqual([]);
  });
  it("mutation of the moment: with adaptAt \"answer\" (LB's, flood's rule) the same walk raises nothing, since nothing on the Lab puts the statement up again", () => {
    const w = world("a2p5", { adaptAt: "answer" });
    walk(w, true);
    expect(w.carried.filter((c) => c.startsWith("R-"))).toEqual([]);
  });
  it("the \"answer\" option itself still works when a statement is put up again (stand-in posing; no port uses it since LB2)", () => {
    const w = world("a2p5", { adaptAt: "answer" });
    walk(w, true);
    w.pose("ST-F-034");
    w.answer("ST-F-034", 2);
    w.quiet();
    const d = w.src.decisions().find((x) => x.row === "R-adapt")!;
    const trigger = w.r.entries().find((e) => e.seq === Number(d.decisionKey.split(":")[1]))!;
    expect(trigger).toMatchObject({ kind: "statement", statementId: "ST-F-034", response: "agree", evidence: [{ kind: "run", run: 2 }] });
  });
  it("ST-F-010 by the pair reader: answered after a High run wet on a bank, then a Low run of the same rain dry at the same time or later ENDS -> R-adapt ST-F-010", () => {
    const w = world("a2p5");
    w.span(HIGH, null, wt(1040, 2, LAB_TEMPLATE_HIGH));
    w.quiet();
    // ST-F-010 is posed by no Lab row (030-LB.md item 4): a stand-in posing, only to have an answer before the Low run.
    w.pose("ST-F-010");
    w.answer("ST-F-010", 1);
    w.quiet();
    w.span(LOW, null, wt(1100, 0, LAB_TEMPLATE_LOW));
    w.quiet();
    expect(w.carried.filter((c) => c.startsWith("R-adapt"))).toEqual(["R-adapt page:test-this ST-F-010"]);
  });
});

describe("plan 030 LB2: the adapt point is outside the Lab's per-visit move budget (the owner's LB-budget = exempt)", () => {
  // The Lab's D4 per VISIT: two moves, one card. No menu in run 1: at run 1's close R-lab-card ST-F-034 (the visit's
  // card) and R-lab-tour (ST-F-010's tour) take the visit's two moves; R-lab-card ST-F-044 is suppressed by the one card.
  function spent(w: ReturnType<typeof world>) {
    w.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH), false);
    w.quiet();
    w.answer("ST-F-034", 1);
    w.quiet();
    w.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH));
    w.quiet();
    return w.src.decisions().map((d) => `${d.row} ${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  }
  it("NOT HELD BACK: the visit's two moves spent by a card and the tour, R-adapt is still delivered at run 2's close", () => {
    expect(spent(world("a2p5"))).toEqual(["R-lab-card ST-F-034 delivered", "R-lab-card ST-F-044 suppressed: budget: one card already this visit", "R-lab-tour ST-F-010 delivered", "R-adapt ST-F-034 delivered"]);
  });
  it("mutation: the same walk with the option off (LB's rule, the owner's C-point) suppresses it", () => {
    expect(spent(world("a2p5", { overBudget: false }))).toEqual(["R-lab-card ST-F-034 delivered", "R-lab-card ST-F-044 suppressed: budget: one card already this visit", "R-lab-tour ST-F-010 delivered", "R-adapt ST-F-034 suppressed: budget: two moves already this visit"]);
  });
  it("NOT COUNTED: tour (move 1), then R-adapt, then the visit's card (move 2) still comes; with the option off the card is suppressed", () => {
    // Run 1 Low with no moment and no menu: the tour at its close. ST-F-034 answered after run 1 (a stand-in posing: no
    // Lab row poses it before its moment; this walk is about the budget, not the posing). Run 2 High shows ST-F-034 and
    // ST-F-044's moment (R-lab-card ST-F-044, which waits while the point is pending or held); its close raises R-adapt.
    const go = (overBudget: boolean) => {
      const w = world("a2p5", { overBudget });
      w.span(LOW, null, wt(300, 0, LAB_TEMPLATE_LOW), false);
      w.quiet();
      w.pose("ST-F-034");
      w.answer("ST-F-034", 1);
      w.quiet();
      w.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH));
      // Past the point's 10 s hold and the quiet interval after it (the waiting card falls due then).
      w.quiet(60_000);
      return w.src.decisions().map((d) => `${d.row} ${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
    };
    expect(go(true)).toEqual(["R-lab-tour ST-F-010 delivered", "R-adapt ST-F-034 delivered", "R-lab-card ST-F-044 delivered"]);
    expect(go(false)).toEqual(["R-lab-tour ST-F-010 delivered", "R-adapt ST-F-034 delivered", "R-lab-card ST-F-044 suppressed: budget: two moves already this visit"]);
  });
});

describe("plan 030 LB: R-author on a Lab page only by the early trigger (the owner's C-author-trigger both, C-early-stage1 pages-3-4)", () => {
  it("two unprompted adaptations on a2p5, then on a3p2 (placed as page 4) a run that shows none of the held statements -> the point at the words box; without the adaptations, none", () => {
    const PERM = "state/low-res/permeability.json";
    const perm = (ticks: number, farm: number, pavement: number): LabStateRead => ({ ticks, template: PERM, bankColumns: null, saturatedBankColumns: null, standingBankColumns: null, riverTopY: null, farmStanding: farm, pavementStanding: pavement, bankRainInRiver: null });
    const setup = { rainProbability: 0.5, template: null as unknown as string };
    const go = (adapt: boolean) => {
      const w = world("a2p5");
      w.span(LOW, wt(183, 0, LAB_TEMPLATE_LOW, 1), wt(200, 0, LAB_TEMPLATE_LOW, 2));
      w.quiet();
      for (const id of ["ST-F-043", "ST-F-044"]) {
        w.pose(id);
        w.answer(id, 1);
        if (adapt) w.r.append(planTestClaim(w.r.entries(), { text: `In my words: ${id}.`, from: id })!);
      }
      w.quiet();
      w.r.setRung("a3p2");
      w.span(setup, null, perm(20, 1, 1), false);
      w.quiet();
      return w.carried.filter((c) => c.startsWith("R-"));
    };
    expect(go(true)).toEqual(["R-author page:words"]);
    expect(go(false)).toEqual([]);
  });
});
