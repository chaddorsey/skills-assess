// Plan 030 LB (docs/completion/030-LB.md): the arc on the Lab face's rows path, below the page: the real Lab situations
// reader (with its run closes), the common rows source with the `arc` option as features/engine.ts builds it for the Lab
// (the Lab's arc reader, `adaptAt: "answer"` from sims/intro-ports.ts, the Lab face's page list and stage boundaries, the
// Lab's "Test this" statements, ROWS_ARC_HOLDS), and a stand-in presenter that records what it is asked to carry.
// Synthetic Lab records (every value invented; the reads pass evidence/time-course.ts).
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

function world(page: string, opts: { arc?: boolean; adaptAt?: "run-close" | "answer" } = {}) {
  let t = 1_000_000;
  const timers: { at: number; fn: () => void; live: boolean }[] = [];
  const r = createRecord({ store: createMemoryStore([], "lab"), now: () => t, sessionId: "lab-arc-rows", runLifecycle: labRunLifecycle });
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
      ? { arc: { situations: { pageOrder: introScopeListOf(labFace)!, stages: arcStagesOf(labFace), testFromIds: testFromIdsOf(labFace.statements), reader: PORT.arcReader!, adaptAt: opts.adaptAt ?? PORT.arcAdaptAt }, holds: ROWS_ARC_HOLDS, holdMs: 10_000, present } }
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
  return { r, src, carried, quiet, span, answer, pose: (id: string) => pose(id, null), until };
}
const HIGH = { rainProbability: 0.5, template: LAB_TEMPLATE_HIGH };
const LOW = { rainProbability: 0.5, template: LAB_TEMPLATE_LOW };

describe("plan 030 LB: the Lab's place in the arc and its statements in \"Test this\"", () => {
  it("both Lab pages are stage 2 (adapt), by the face's places; the Lab port has the arc only, R-adapt at the answer", () => {
    const order = introScopeListOf(labFace)!;
    expect(["a2p5", "a3p2"].map((p) => stageOf(order, p, arcStagesOf(labFace)))).toEqual([2, 2]);
    expect(PORT.intro).toBeUndefined();
    expect(PORT.arcReader).toBe(labArcReading);
    expect(PORT.arcAdaptAt).toBe("answer");
    expect(INTRO_PORTS["evolution-readiness"]!.arcAdaptAt).toBeUndefined();
  });

  it("\"Test this\" takes up every Lab statement (they are flood's, in TEST_FROM_IDS): the same set with intro on or off", () => {
    expect(testFromIdsOf(labFace.statements)).toBe(TEST_FROM_IDS);
    for (const id of ["ST-F-010", "ST-F-034", "ST-F-035", "ST-F-043", "ST-F-044"]) {
      expect(TEST_FROM_IDS.has(id)).toBe(true);
      expect(planTestClaim([], { text: "In my words.", from: id })).toMatchObject({ kind: "thinking", from: id, version: 1 });
    }
  });
});

describe("plan 030 LB: R-adapt on a2p5 at the second answer (flood's rule)", () => {
  // Low run with no moment; ST-F-034 put up by hand (no row poses it before its moment) and answered citing run 1; then
  // High runs. ST-F-034's water-table moment comes on run 2; R-lab-card poses ST-F-044 there (unanswered, the same moment).
  function walk(w: ReturnType<typeof world>, run2Shows: boolean) {
    w.span(LOW, null, wt(300, 0, LAB_TEMPLATE_LOW));
    w.quiet();
    w.pose("ST-F-034");
    w.answer("ST-F-034", 1);
    w.quiet();
    w.span(HIGH, run2Shows ? wt(1040, 2, LAB_TEMPLATE_HIGH) : null, run2Shows ? wt(1100, 4, LAB_TEMPLATE_HIGH) : wt(100, 0, LAB_TEMPLATE_HIGH));
    w.quiet();
    w.pose("ST-F-034");
    w.answer("ST-F-034", 2);
    w.quiet();
  }
  it("run 2 shows ST-F-034 -> one R-adapt naming ST-F-034 at the second answer", () => {
    const w = world("a2p5");
    walk(w, true);
    expect(w.carried.filter((c) => c.startsWith("R-"))).toEqual(["R-adapt page:test-this ST-F-034"]);
    const d = w.src.decisions().find((x) => x.row === "R-adapt")!;
    const trigger = w.r.entries().find((e) => e.seq === Number(d.decisionKey.split(":")[1]))!;
    expect(trigger).toMatchObject({ kind: "statement", statementId: "ST-F-034", response: "agree", evidence: [{ kind: "run", run: 2 }] });
  });
  it("run 2 does not show it -> none; with the arc off -> none; one answer only -> none", () => {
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
  });
  it("the budget (the Lab's D4 per VISIT, two moves; the owner's C-point: within the move budget): when the tour and a card have taken the visit's two moves, R-adapt is suppressed (row LB-budget)", () => {
    const w = world("a2p5");
    w.span(LOW, null, wt(300, 0, LAB_TEMPLATE_LOW), false);
    w.quiet();
    w.pose("ST-F-034");
    w.answer("ST-F-034", 1);
    w.quiet();
    w.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH));
    w.quiet();
    w.pose("ST-F-034");
    w.answer("ST-F-034", 2);
    w.quiet();
    expect(w.src.decisions().map((d) => [d.row, d.claim, d.outcome, d.why])).toEqual([
      ["R-lab-tour", "ST-F-010", "delivered", null],
      ["R-lab-card", "ST-F-044", "delivered", null],
      ["R-adapt", "ST-F-034", "suppressed", "budget: two moves already this visit"],
    ]);
  });
  it("mutation of the moment: with adaptAt \"run-close\" (evo's) the same walk raises R-adapt at run 2's CLOSE instead, before any second answer", () => {
    const w = world("a2p5", { adaptAt: "run-close" });
    walk(w, true);
    const d = w.src.decisions().find((x) => x.row === "R-adapt")!;
    const trigger = w.r.entries().find((e) => e.seq === Number(d.decisionKey.split(":")[1]))! as EvidenceEntry;
    expect(trigger).toMatchObject({ kind: "student-event", name: "ReloadedModel" });
  });
  it("ST-F-010 by the pair reader: answered after a Low run, a High run of the same rain wet at the surface, answered again -> R-adapt ST-F-010", () => {
    const w = world("a2p5");
    w.span(HIGH, null, wt(1040, 2, LAB_TEMPLATE_HIGH));
    w.quiet();
    w.pose("ST-F-010");
    w.answer("ST-F-010", 1);
    w.quiet();
    w.span(LOW, null, wt(1100, 0, LAB_TEMPLATE_LOW));
    w.quiet();
    w.pose("ST-F-010");
    w.answer("ST-F-010", 2);
    w.quiet();
    expect(w.carried.filter((c) => c.startsWith("R-adapt"))).toEqual(["R-adapt page:test-this ST-F-010"]);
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
