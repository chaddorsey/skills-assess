// @vitest-environment jsdom
// Plan 018, unit SC1, G1-6 (the owner: "yes" to docs/completion/018-G1.md item 6: "let D8's strict reading (a paused
// run past the peak) lift it, behind situations=1 only"; docs/completion/018-SC1.md). Plan 007 amendment 11 refuses
// any card before the first completed run (lifted by amendment 19's opening switch). With situations=1, a card asked
// for with D8's allowance while the open run is paused past the peak is no longer refused by it; without
// situations=1, amendment 11 stands. SYNTHETIC records (unit F2's LiveRecord), the real flood card.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ActionRequest } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { HEAVY_LONG, LiveRecord, curveSeries } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { mountFloodChooser } from "./engine";
import { floodPoseProblem, mountFloodStatement } from "./flood-statement";
import type { StatementFamily } from "./statement";

const LONG = curveSeries(HEAVY_LONG, 337);
const PAGE = "a2p1";
const ST = "ST-F-042";
const BASE = "?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1";
const SITUATIONS = `${BASE}&situations=1`;
const A11 = "no run has been completed yet (plan 007 amendment 11)";

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const ctxFor = () => ({ sim: floodAdapter as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never });
function gate(record: EvidenceRecord) {
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  return { requests, dispatch, actions: { record, dispatcher: { dispatch } } as unknown as Pick<Actions, "record" | "dispatcher"> };
}
const pausedAt = (hour: number, name: string) => {
  const r = new LiveRecord(PAGE, name);
  r.tab("graph");
  r.start({ storm: 3 }).pause(hour, LONG);
  return r;
};
const of = (r: LiveRecord, kind: string) => r.entries().filter((e) => e.kind === kind) as any[];

describe("G1-6: the rules (floodPoseProblem)", () => {
  it("no completed run, paused past the peak: lifted only with pauseLiftsFirstRun AND pausedPastPeak", () => {
    const es = pausedAt(101, "g16-rules").entries();
    expect(floodPoseProblem(es, ST, PAGE, { beforeFirstRun: false, pausedPastPeak: true, pauseLiftsFirstRun: true })).toBeNull();
    expect(floodPoseProblem(es, ST, PAGE, { beforeFirstRun: false, pausedPastPeak: true })).toBe(A11);
    expect(floodPoseProblem(es, ST, PAGE, { beforeFirstRun: false, pauseLiftsFirstRun: true })).toBe("a run is in progress");
  });

  it("paused before the peak: still a run in progress (nothing to lift)", () => {
    const es = pausedAt(20, "g16-early").entries();
    expect(floodPoseProblem(es, ST, PAGE, { beforeFirstRun: false, pausedPastPeak: true, pauseLiftsFirstRun: true })).toBe("a run is in progress");
  });

  it("no run at all: amendment 11 stands even with both", () => {
    const r = new LiveRecord(PAGE, "g16-none");
    r.tab("graph");
    expect(floodPoseProblem(r.entries(), ST, PAGE, { beforeFirstRun: false, pausedPastPeak: true, pauseLiftsFirstRun: true })).toBe(A11);
  });
});

describe("G1-6: the page's card (mountFloodStatement)", () => {
  it("with situations=1: the situations' allowance lifts amendment 11 at a pause past the peak; the debug handle's whyNot (no allowance) still refuses", () => {
    const r = pausedAt(101, "g16-on");
    const card = mountFloodStatement(ctxFor(), r.record, PAGE, SITUATIONS)!;
    expect(card.whyNot(ST, { pausedPastPeak: true })).toBeNull();
    expect(card.whyNot(ST)).toBe("a run is in progress");
  });

  it("without situations=1: amendment 11 stands, with the allowance too", () => {
    const r = pausedAt(101, "g16-off");
    const card = mountFloodStatement(ctxFor(), r.record, PAGE, BASE)!;
    expect(card.whyNot(ST, { pausedPastPeak: true })).toBe(A11);
  });

  it("with situations=1 and triads=1: a triad at a pause past the peak is not refused by amendment 11", () => {
    const r = pausedAt(101, "g16-triad");
    const g = gate(r.record);
    const family = { siblings: ["chick", "crocodile", "rabbit"], dispatch: g.dispatch } as StatementFamily;
    const card = mountFloodStatement(ctxFor(), r.record, PAGE, `${SITUATIONS}&family=1&triads=1`, family)!;
    expect(card.triads!.whyNot("TR-F-03", { pausedPastPeak: true })).toBeNull();
    const off = pausedAt(101, "g16-triad-off");
    const g2 = gate(off.record);
    const card2 = mountFloodStatement(ctxFor(), off.record, PAGE, `${BASE}&family=1&triads=1`, { siblings: ["chick", "crocodile", "rabbit"], dispatch: g2.dispatch } as StatementFamily)!;
    expect(card2.triads!.whyNot("TR-F-03", { pausedPastPeak: true })).toEqual({ code: "statement-refused", reason: `TR-F-03: ${A11}` });
  });
});

describe("G1-6 on the page (mountFloodChooser with situations=1 and NO opening switch; timers faked)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  it("a first run paused past the peak: 20 s later one support R-card:<pause read> for ST-F-009; ST-F-001's card refused only as not of the page", () => {
    const r = new LiveRecord(PAGE, "g16-page");
    const to = (at: number) => (Date.now() < at ? vi.advanceTimersByTime(at - Date.now()) : undefined);
    const last = () => r.entries().at(-1)!.at;
    vi.setSystemTime(last());
    const ctx = ctxFor();
    const card = mountFloodStatement(ctx, r.record, PAGE, SITUATIONS);
    const chooser = mountFloodChooser(ctx, gate(r.record).actions, PAGE, SITUATIONS, card)!;
    r.start({ storm: 3 });
    to(last());
    r.pause(101, LONG);
    to(last());
    const stop = r.entries().find((e) => e.kind === "student-event" && e.name === "SimulationStopped")!;
    const read = r.entries().find((e) => e.kind === "time-course")!;
    to(stop.at + 20_000);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was [ST] (ST-F-042). This Long (3-day)
    // run is flooded at its rain-stop hour 96, so ST-F-009 now has ST-F-042's C moment (hour 96), sorts first and takes
    // the run's one card; amendment 11 is still lifted for it, which is what this case shows.
    expect(of(r, "support").map((s) => [s.target, s.source, s.decisionKey])).toEqual([["ST-F-009", "rules", `R-card:${read.seq}`]]);
    expect(of(r, "action-rejected").map((e) => [e.action.proposal.pick.claim, e.reason.replace(/:.*/, "")])).toEqual([["ST-F-001", "pick-not-available"]]);
    chooser.dispose();
  });
});
