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
// Plan 031 unit M (M2, named edits; the owner, 2026-12-15: "Retire the nudge"; docs/completion/031-M.md): R-adapt is
// retired, and with it the port's `arcAdaptAt` / `arcAdaptOverBudget`, the rows source's `holds` / `holdMs` /
// `adaptOverBudget` (ROWS_ARC_HOLDS) and the arc's `testFromIds` / `adaptAt`. Removed: the LB2 describe "R-adapt on a2p5
// when a run ... ENDS" (eight cases) and "the adapt point is outside the Lab's per-visit move budget" (three cases),
// replaced by ONE case (the same walk raises no point now). The port case now pins the port without those fields. The
// R-author case (the early trigger) is unchanged.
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
import { createLabSituationsReader } from "./lab-situations-reader";
import { createRowsSituationsSource } from "./rows-situations";

const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const wt = (ticks: number, standing: number, template: string, bankRainInRiver = 0): LabStateRead => ({ ticks, template, bankColumns: 253, saturatedBankColumns: standing + 3, standingBankColumns: standing, riverTopY: -21, farmStanding: null, pavementStanding: null, bankRainInRiver });
const PORT = INTRO_PORTS.lab!;

function world(page: string, opts: { arc?: boolean; initial?: readonly EvidenceEntry[]; at?: number } = {}) {
  let t = opts.at ?? 1_000_000;
  const timers: { at: number; fn: () => void; live: boolean }[] = [];
  // LB2: `initial`, the stored record a page LOAD reads (a reload: the record appends its session entry, which abandons
  // an open span, then the page's rung entry).
  const store = createMemoryStore(opts.initial ?? [], "lab");
  const r = createRecord({ store, now: () => t, sessionId: "lab-arc-rows", runLifecycle: labRunLifecycle });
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
      ? { arc: { situations: { pageOrder: introScopeListOf(labFace)!, stages: arcStagesOf(labFace), reader: PORT.arcReader! }, present } }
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
  it("both Lab pages are stage 2 (adapt), by the face's places; the Lab port has the arc reader only (plan 031 M2: no adapt moment or budget fields)", () => {
    const order = introScopeListOf(labFace)!;
    expect(["a2p5", "a3p2"].map((p) => stageOf(order, p, arcStagesOf(labFace)))).toEqual([2, 2]);
    expect(PORT).toEqual({ arcReader: labArcReading });
  });

  it("\"Test this\" takes up every Lab statement (they are flood's, in TEST_FROM_IDS): the same set with intro on or off", () => {
    expect(testFromIdsOf(labFace.statements)).toBe(TEST_FROM_IDS);
    for (const id of ["ST-F-010", "ST-F-034", "ST-F-035", "ST-F-043", "ST-F-044"]) {
      expect(TEST_FROM_IDS.has(id)).toBe(true);
      expect(planTestClaim([], { text: "In my words.", from: id })).toMatchObject({ kind: "thinking", from: id, version: 1 });
    }
  });
});

describe("plan 031 M2: R-adapt retired on the Lab (was plan 030 LB2, run-end)", () => {
  it("the walk that raised R-adapt (ST-F-034 answered once; run 2 shows it again and its Reset ends it) raises no point now", () => {
    const w = world("a2p5");
    w.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH));
    w.quiet();
    expect(w.carried).toEqual(["card ST-F-034"]);
    w.answer("ST-F-034", 1);
    w.quiet();
    w.span(HIGH, wt(1040, 2, LAB_TEMPLATE_HIGH), wt(1100, 4, LAB_TEMPLATE_HIGH));
    w.quiet();
    expect(w.carried).toEqual(["card ST-F-034"]);
    expect(w.src.decisions().filter((d) => d.row.startsWith("R-a"))).toEqual([]);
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
