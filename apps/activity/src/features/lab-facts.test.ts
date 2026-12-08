// @vitest-environment jsdom
// Plan 016, unit L4: the facts=1 mount for a facts member that reads its state in the frame (the Lab's). A fake LARA
// host delivers the shell's stream as main.ts wires it (the record hears each event first), a fake read returns the
// model's state as the test sets it, and the timer is driven by hand. Asserted: nothing without facts=1, nothing on a
// simulation whose facts member is flood's; the periodic read runs only while a span runs; a pause writes a "pause"
// read tied to the Stop; the first read at which a seen-enough condition holds writes ONE "moment" read tied to the
// Start that set the span running; a Reset writes the kept read as a "cut"; flood's mount steps aside on the Lab.
import type { LabStateRead, StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";
import { mountFloodFacts } from "./flood-facts";
import { LAB_READ_INTERVAL_MS, mountLabFacts } from "./lab-facts";

const ev = (name: string, data: unknown = { rainProbability: 0.5 }): StreamEvent => ({ name, data, at: 0 });
const PERM = "state/low-res/permeability.json";
const perm = (ticks: number, farm: number, pavement: number): LabStateRead => ({
  ticks,
  template: PERM,
  bankColumns: null,
  saturatedBankColumns: null,
  standingBankColumns: null,
  riverTopY: null,
  farmStanding: farm,
  pavementStanding: pavement,
  // Unit G4 (owner, 2026-12-08, P2 (a); docs/completion/019-G4.md): + bankRainInRiver.
  bankRainInRiver: null,
});

function setup(search = "?sim=lab&page=a3p2&facts=1", key = "lab") {
  const listeners: ((e: StreamEvent) => void)[] = [];
  const host = {
    subscribe(l: (e: StreamEvent) => void) {
      listeners.push(l);
      return () => void listeners.splice(listeners.indexOf(l), 1);
    },
    emit(e: StreamEvent) {
      for (const l of [...listeners]) l(e);
    },
  };
  let t = 1000;
  const record: EvidenceRecord = createRecord({ store: createMemoryStore([], "lab"), now: () => ++t, sessionId: "l4-mount", runLifecycle: labRunLifecycle });
  record.setRung("a3p2");
  host.subscribe((e) => void record.appendStreamEvent(e));
  let state: LabStateRead = perm(0, 0, 0);
  const running = new Set<() => void>();
  const every = (fn: () => void, ms: number) => {
    expect(ms).toBe(LAB_READ_INTERVAL_MS);
    running.add(fn);
    return () => void running.delete(fn);
  };
  const debug: Record<string, unknown> = {};
  const ctx = { sim: { key } as never, debug: debug as never, host: host as never };
  const handle = mountLabFacts(ctx, record, "a3p2", search, { read: () => ({ ok: true, read: state }), every });
  return {
    host,
    record,
    handle,
    debug,
    set: (s: LabStateRead) => void (state = s),
    tick: () => [...running].forEach((f) => f()),
    get running() {
      return running.size;
    },
  };
}
const kinds = (r: EvidenceRecord) => r.entries().map((e) => (e.kind === "student-event" ? e.name : e.kind === "time-course" ? `time-course/${e.readAt ?? ""}` : e.kind));

describe("the Lab's facts mount (plan 016, unit L4)", () => {
  it("without facts=1, or on a simulation whose facts member is not a state reader, nothing exists", () => {
    expect(setup("?sim=lab&page=a3p2").handle).toBeNull();
    expect(setup("?facts=1", "flooding-model").handle).toBeNull();
    expect(setup("?facts=1", "connected-bio-spaces").handle).toBeNull();
  });

  it("reads only while running; pause, moment and cut entries, each tied to its student-event; the moment once a span", () => {
    const s = setup();
    expect(s.debug.labFacts).toBe(s.handle);
    s.host.emit(ev("StartedModel"));
    expect(s.running).toBe(1);
    s.set(perm(120, 40, 30));
    s.tick();
    s.host.emit(ev("StoppedModel"));
    expect(s.running).toBe(0);
    s.host.emit(ev("StartedModel"));
    s.set(perm(295, 33, 170));
    s.tick();
    s.set(perm(300, 30, 180));
    s.tick(); // the condition still holds: no second moment in this span
    s.host.emit(ev("ReloadedModel"));
    expect(s.running).toBe(0);
    expect(kinds(s.record)).toEqual(["session", "rung", "StartedModel", "StoppedModel", "time-course/pause", "StartedModel", "time-course/moment", "ReloadedModel", "time-course/cut"]);
    const es = s.record.entries();
    const tc = es.flatMap((e) => (e.kind === "time-course" && e.sim === "lab" ? [e] : []));
    expect(tc.map((e) => [e.readAt, e.endedSeq, e.ticks])).toEqual([
      ["pause", es[3]!.seq, 120],
      ["moment", es[5]!.seq, 295],
      ["cut", es[7]!.seq, 300],
    ]);
    expect(s.handle!.readLog().map((l) => ("written" in l ? l.at : l.notWritten))).toEqual(["pause", "moment", "cut"]);
    const facts = s.handle!.facts() as { moments: { claim: string; at: number }[] };
    expect(facts.moments.map((m) => [m.claim, m.at])).toEqual([["ST-F-035", 295]]);
    // A new span may have its own moment.
    s.host.emit(ev("StartedModel"));
    s.tick();
    expect(kinds(s.record).at(-1)).toBe("time-course/moment");
  });

  it("a Reset with no read kept writes nothing and says why; flood's mount steps aside on the Lab", () => {
    const s = setup();
    s.host.emit(ev("StartedModel"));
    s.host.emit(ev("ReloadedModel"));
    expect(kinds(s.record)).toEqual(["session", "rung", "StartedModel", "ReloadedModel"]);
    expect(s.handle!.readLog()).toEqual([{ at: "cut", eventSeq: 4, notWritten: "no read was kept for the span" }]);
    const debug: Record<string, unknown> = {};
    expect(mountFloodFacts({ sim: { key: "lab" } as never, debug: debug as never }, s.record, "a3p2", "?facts=1")).toBeNull();
    expect(debug).toEqual({});
  });
});
