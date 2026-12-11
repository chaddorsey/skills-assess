// Plan 028 (unit FS; closes plan 023 best guess BG27): the facts fold's state layer reads the state reading that plan
// 025 (BG3, unit RP8) puts in the data of the live `ModelStarted`, `ModelStopped` and `ModelReset` student events.
//
// The event shape is the shell's own (apps/activity/src/sims/evolution-readiness/shell/log.js `withState`, asserted in
// shell/log.test.ts: `ModelStopped` data `{by, tick, phase, state: {model, date, season, running, counts, settings}}`).
// The record is built the way the page builds it: each event appended to the app's own evidence record
// (evidence/record.ts `appendStreamEvent`, through curricula/evolution-readiness/streams.testkit.ts `erStreamRecord`),
// with NO synthetic `er-state` entry.
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { erStreamRecord } from "../../../curricula/evolution-readiness/streams.testkit";
import { deriveErFacts } from "./fold";
import { stateOfEntry } from "./state-read";

const BUILD = "er/867018e+5+022-ER2";
const line = (name: string, data: unknown = {}, at = 0): string => JSON.stringify({ name, data, at } satisfies StreamEvent) + "\n";

const DAM = "dam-plants-rabbits";
// A K10 reading as run.js `stateOf` makes it: settings are the controls' values (string or boolean), date the
// environment's step date.
const reading = (date: number, season: string | null, running: boolean, sizes: { 1: number; 2: number; 3: number }) => ({
  model: DAM,
  date,
  season,
  running,
  counts: {
    "fast plants": { total: 90, by: { roots: { 1: 10, 2: 30, 3: 50 } } },
    rabbits: { total: sizes[1] + sizes[2] + sizes[3], by: { size: sizes } },
  },
  settings: { "highlight-big": false },
});
const AT_START = reading(0, "spring", false, { 1: 10, 2: 10, 3: 10 });
const AT_PAUSE = reading(900, "summer", true, { 1: 6, 2: 9, 3: 14 });
// Year 10 of the dam is date >= 1835 (seen-enough.ts erDamYear: floor(date * 54.5 / 1000) / 10 >= 10).
const AT_STOP = reading(1900, "fall", true, { 1: 2, 2: 7, 3: 26 });
const AT_RESET = reading(1900, "fall", false, { 1: 2, 2: 7, 3: 26 });

const stream =
  line("ModelLoaded", { model: DAM, seed: 7, build: BUILD, tick: 0, phase: "setup" }) +
  line("ModelStarted", { tick: 0, phase: "setup", state: AT_START }) +
  line("ModelStopped", { by: "student", tick: 900, phase: "running", state: AT_PAUSE }) +
  line("ModelStarted", { tick: 900, phase: "paused", state: { ...AT_PAUSE, running: false } }) +
  line("ModelStopped", { by: "model", tick: 1900, phase: "running", state: AT_STOP }) +
  line("ModelReset", { tick: 1900, phase: "paused", state: AT_RESET }) +
  line("ModelStarted", { tick: 0, phase: "setup" });

const record = (): EvidenceEntry[] => erStreamRecord(stream, DAM);
const named = (entries: readonly EvidenceEntry[], name: string) => entries.filter((e) => e.kind === "student-event" && (e as { name?: string }).name === name);

describe("the state reading on live student events (plan 025 BG3; plan 023 BG27)", () => {
  it("the record holds the reading in a student event's `data.state` and no other entry carries a state", () => {
    const entries = record();
    expect(entries.some((e) => "state" in (e as object))).toBe(false);
    const stop = named(entries, "ModelStopped")[0] as unknown as { data: { state: unknown } };
    expect(stop.data.state).toEqual(AT_PAUSE);
  });

  it("stateOfEntry reads it from ModelStarted, ModelStopped and ModelReset", () => {
    const entries = record();
    expect(named(entries, "ModelStarted").map((e) => stateOfEntry(e)?.date ?? null)).toEqual([0, 900, null]);
    expect(named(entries, "ModelStopped").map((e) => stateOfEntry(e)?.date)).toEqual([900, 1900]);
    expect(stateOfEntry(named(entries, "ModelReset")[0]!)?.focus).toEqual({ species: "rabbits", trait: "size", counts: { 1: 2, 2: 7, 3: 26 } });
  });

  it("only those three events: another event carrying `data.state` is not a reading", () => {
    const e = { kind: "student-event", seq: 3, at: 0, rung: DAM, name: "ControlChanged", data: { id: "x", state: AT_STOP } } as unknown as EvidenceEntry;
    expect(stateOfEntry(e)).toBeNull();
  });

  it("the fold: every reading tied to its run, the start's included; atEnd is the closing event's reading", () => {
    const f = deriveErFacts(record(), DAM);
    expect(f.runs.map((r) => [r.run, r.status, r.closedBy, r.how])).toEqual([
      [1, "completed", "model", "stop"],
      [2, "running", null, null],
    ]);
    expect(f.states.map((s) => [s.state.date, s.run])).toEqual([
      [0, 1],
      [900, 1],
      [900, 1],
      [1900, 1],
      [1900, 1],
    ]);
    // The model's own stop closed run 1: its reading, not the later Reset's (equal here in counts, not in `running`).
    expect(f.runs[0]!.atEnd?.running).toBe(true);
    expect(f.runs[0]!.atEnd?.focus?.counts).toEqual({ 1: 2, 2: 7, 3: 26 });
    expect(f.runs[1]!.states).toEqual([]);
  });

  it("the state-layer seen-enough moments now hold on a live record", () => {
    const f = deriveErFacts(record(), DAM);
    const stopSeq = named(record(), "ModelStopped")[0]!.seq;
    expect(f.moments.find((m) => m.rule === "season-passed")).toEqual({ rule: "season-passed", layer: "state", run: 1, seq: stopSeq });
    expect(f.moments.find((m) => m.rule === "dam-year-10")).toMatchObject({ rule: "dam-year-10", layer: "state", run: 1 });
  });
});
