// Plan 021, unit OX5 (plan 021 section 4.1: "Lab runs: whether a Lab span counts as a 'run' for the per-run budget is
// not known ... Unit OX5 measures it and states it"; docs/completion/021-OX5.md, "The Lab-span measurement").
//
// MEASURED: a Lab span (the Lab companion's StartedModel ... ReloadedModel, entries with `frame: "lab"`) is NOT a run
// for flood's per-run budget (D4 `per: "run"`, plan 020 PA1). Flood's trigger reader (flood-triggers.ts) feeds every
// student-event, companion frames included, to FLOOD's run tracker (sims/flooding-model/run-lifecycle.ts), which knows
// only flood's event names; none of the Lab's six (contracts LAB_EVENTS) is one of them, so a Lab entry fires no
// `run-started`, `run-ended` or `run-cut`, and the scheduler (flood-scheduler.ts), whose budget restarts only at a fired
// `run-started`, keeps counting the flood run in progress. Two consequences, measured below on a4p7's PA1 path:
//  - the budget: the card that a flood run's end raised and the budget then suppressed stays suppressed with
//    "budget: one card already this run" when a Lab span follows (no new budget);
//  - "never during a run" (D8) does not cover a Lab span: a card due while a Lab span is open is delivered (a flood run
//    open at that moment holds it).
// And, read in code and measured here too: a Lab entry by the student is a flood "student act" (flood-situations.ts
// `isFloodStudentAct`: any student-event with actor "student"), so it moves the quiet interval (D4 quietMs) as a flood
// act does.
// These are statements of what the code does, not decisions (plan 021 4.1); docs/completion/021-OX5.md reports them.
import { describe, expect, it } from "vitest";
import { FLOOD_LEVEE_BANKS, LAB_EVENTS, type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { replayFloodScaffold } from "./flood-scheduler";
import { createFloodTriggerReader } from "./flood-triggers";
import { isFloodStudentAct } from "./flood-situations";
import { LiveRecord, curveSeries } from "./flood-situations.testkit";
import { createFloodRunTracker } from "../../sims/flooding-model/run-lifecycle";
import { labRunLifecycle } from "../../sims/lab/run-lifecycle";

type Clock = { t: number; course: (seq: number, s: unknown) => void };

// a4p7, PA1's path (flood-scheduler-per-run.test.ts "the scaffold"): run 1 heavy / long / medium, no levees; run 2 the
// same with levees on the Retirement Village bank, whose natural end raises four cards. With `lab`, a Lab span follows
// run 2's end: StartedModel 2 s after it, StoppedModel and ReloadedModel (Reset: the span completed) 60 s later.
function a4p7(lab: "none" | "span" | "flood-run"): { entries: EvidenceEntry[]; span: { from: number; to: number } | null } {
  // Plan 020, unit PA3 (named edit; was the record on a4p7): a4p7 is retired into a4p5, so its path is played there.
  const r = new LiveRecord("a4p5", lab === "none" ? "ox5-plain" : `ox5-${lab}`);
  r.record.addFrame("lab", labRunLifecycle);
  const clock = r as unknown as Clock;
  const labEv = (name: string): EvidenceEntry => r.record.appendStreamEvent({ name, data: {}, at: clock.t } as StreamEvent, "lab")!;
  const map = FLOOD_LEVEE_BANKS.find((m) => m.period === "present")!;
  const bank1 = map.segments.filter((x) => x.bank !== map.segments[0]!.bank).slice(0, 3).map((x) => ({ x: x.cellX / map.gridWidth, y: x.cellY / map.gridHeight, segmentIndex: x.segmentIndex }));
  const series = curveSeries({ from: 64, peakHour: 95, until: 162, peak: 1393 }, 337);
  const start = { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "present", activeTimePeriod: "present" };
  let span: { from: number; to: number } | null = null;
  for (const [i, levees] of [[], bank1].entries()) {
    r.ev("SimulationStarted", { ...start, levees });
    const e = r.ev("SimulationEnded", { reason: "ByItself", outcome: { presetName: "present", activeTimePeriod: "present", timeInDays: 14, timeInHours: 336, floodAreaAcres: series.area[336] ?? 0, baselineGaugeReadings: [], finalGaugeReadings: [], leveeWaterLevels: [] } });
    clock.course(e.seq, series);
    if (i === 1 && lab === "span") {
      clock.t += 1_000;
      const from = labEv("StartedModel").at;
      clock.t += 60_000;
      labEv("StoppedModel");
      const to = labEv("ReloadedModel").at;
      span = { from, to };
    }
    if (i === 1 && lab === "flood-run") {
      // The comparison: the same 60 s spent in a flood run instead (opened 2 s after the end, paused 60 s later).
      clock.t += 1_000;
      const from = r.ev("SimulationRestarted").at;
      r.ev("SimulationStarted", { ...start, levees });
      clock.t += 60_000;
      const to = r.ev("SimulationStopped", {}).at;
      span = { from, to };
    }
    clock.t += 25_000;
    r.ev("SimulationRestarted");
    clock.t += 25_000;
    r.tab("graph");
  }
  return { entries: r.entries(), span };
}

const run2Cards = (entries: readonly EvidenceEntry[]) => {
  const start2 = entries.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted" && e.frame === undefined)[1]!.seq;
  return replayFloodScaffold(entries).decisions.filter((d) => d.candidate.card && d.candidate.triggerSeq > start2);
};
const show = (ds: ReturnType<typeof run2Cards>) => ds.map((d) => `${d.candidate.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);

describe("plan 021 OX5: a Lab span is not a run for flood's per-run budget (measured)", () => {
  it("none of the Lab's six events is a name flood's run tracker reads: each changes no flood run", () => {
    const t = createFloodRunTracker();
    let seq = 0;
    for (const name of LAB_EVENTS) expect(t.observe(name, {}, ++seq), name).toEqual({ kind: "none" });
    // A flood Start, for contrast.
    expect(t.observe("SimulationStarted", {}, ++seq)).toMatchObject({ kind: "started" });
  });

  it("flood's scaffold trigger reader fires no run trigger at any Lab entry of the record; it fires run-started at each flood Start", () => {
    const { entries } = a4p7("span");
    const reader = createFloodTriggerReader({ scaffold: true });
    const fired = entries.map((e) => ({ e, fired: reader.readAll(e).map((f) => f.trigger) }));
    const lab = fired.filter((x) => x.e.kind === "student-event" && x.e.frame === "lab");
    expect(lab.map((x) => (x.e as { name: string }).name)).toEqual(["StartedModel", "StoppedModel", "ReloadedModel"]);
    for (const x of lab) expect(x.fired, (x.e as { name: string }).name).toEqual([]);
    expect(fired.filter((x) => x.fired.includes("run-started")).map((x) => (x.e as { name: string }).name)).toEqual(["SimulationStarted", "SimulationStarted"]);
  });

  it("the budget: run 2's four cards are decided exactly as without the Lab span: one delivered, three 'budget: one card already this run'", () => {
    const plain = show(run2Cards(a4p7("none").entries));
    // PA3 (named edit; was "ST-F-023 delivered" first, own on a4p7 before the repeats): on the combined a4p5 the four
    // are all the page's own, so they keep the order raised (flood-scheduler-per-run.test.ts, the same named edit).
    expect(plain).toEqual([
      "ST-F-019 delivered",
      "ST-F-020 suppressed: budget: one card already this run",
      "ST-F-023 suppressed: budget: one card already this run",
      "ST-F-030 suppressed: budget: one card already this run",
    ]);
    expect(show(run2Cards(a4p7("span").entries))).toEqual(plain);
  });

  it("'never during a run' does not cover a Lab span: the card is delivered while the span is open; a flood run open in its place holds it", () => {
    const withSpan = a4p7("span");
    const delivered = run2Cards(withSpan.entries).find((d) => d.outcome === "delivered")!;
    expect(delivered.at).toBeGreaterThan(withSpan.span!.from);
    expect(delivered.at).toBeLessThan(withSpan.span!.to);
    // Delivered at 20 s after the span's StartedModel (the quiet interval from that act), inside the 64 s span.
    expect(delivered.at - withSpan.span!.from).toBe(20_000);
    // The comparison: a flood run open over the same stretch holds all four until after it is paused (then the visit
    // cap, which the extra run's moves reach, suppresses them): none is decided, let alone delivered, during it.
    const withRun = a4p7("flood-run");
    const ds = run2Cards(withRun.entries);
    expect(ds).toHaveLength(4);
    for (const d of ds) {
      expect(d.at).toBeGreaterThan(withRun.span!.to);
      expect(d.outcome).toBe("suppressed");
    }
  });

  it("a Lab entry by the student is a flood student act (it moves the quiet interval as a flood act does)", () => {
    const { entries } = a4p7("span");
    const lab = entries.filter((e) => e.kind === "student-event" && e.frame === "lab");
    expect(lab.map((e) => [(e as { actor: string }).actor, isFloodStudentAct(e)])).toEqual([
      ["student", true],
      ["student", true],
      ["student", true],
    ]);
  });
});
