// Plan 028, unit LO (docs/completion/028-LO.md): the reader of ST-E-021, "Plants last when the mountains rise slowly
// and die out when they rise fast." (./rise.ts). Every record is built the way the page builds it, as unit CR's tests
// build theirs (./shown.test.ts): each event appended through the app's own `appendStreamEvent`
// (curricula/evolution-readiness/streams.testkit.ts `erStreamRecord`), every event's data carrying the shell's `tick`
// and `phase` (plan 025 RP1, shell/log.js), the model's state in the data of ModelStarted / ModelStopped (RP8), and the
// model's messages verbatim from upstream mountain-sunlight-variation.coffee (lines 144, 154 and 174) as the shell
// logs them (MessageShown {text}). No browser-captured a4p3 record with ticks is on disk (fixtures/evolution-readiness/
// holds none), so the records are hand-built in that shape.
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { erStreamRecord } from "../../../curricula/evolution-readiness/streams.testkit";
import { erFacts } from "./index";
import { ER_RISE_CLAIM, ER_RISE_NOTE, deriveErRise, erRiseOnPage } from "./rise";

const BUILD = "er/867018e+5+022-ER2";
const MODEL = "mountain-sunlight-variation";
type Ev = [name: string, data?: Record<string, unknown>];

function record(page: string, model: string, events: readonly Ev[]): EvidenceEntry[] {
  const text = [["ModelLoaded", { model, seed: 7, build: BUILD, tick: 0, phase: "setup" }] as Ev, ...events]
    .map(([name, data = {}], i) => JSON.stringify({ name, data, at: i * 1000 } satisfies StreamEvent))
    .join("\n");
  return erStreamRecord(text + "\n", page);
}
const plants = (n: number) => ({ "varied plants": { total: n, by: { size: { 5: n } } } });
const state = (n: number, h: number) => ({ model: MODEL, date: 0, season: "fall", running: true, counts: plants(n), settings: Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`mountains${i}`, i === h])) });
const add: Ev = ["OrganismsAdded", { species: "varied plants", count: 8, button: "add-1", tick: 0, phase: "setup" }];
const start = (tick: number, n: number, h: number): Ev => ["ModelStarted", { tick, phase: tick === 0 ? "setup" : "paused", state: state(n, h) }];
const height = (h: number, tick: number, phase = "running"): Ev => ["ControlChanged", { id: `mountains${h}`, value: true, tick, phase }];
const say = (text: string, tick: number): Ev => ["MessageShown", { text, tick, phase: "running" }];
const modelStop = (tick: number, n: number, h: number): Ev => ["ModelStopped", { by: "model", tick, phase: "running", state: state(n, h) }];
const reset = (tick: number): Ev => ["ModelReset", { tick, phase: "paused" }];
const pause = (tick: number, n: number, h: number): Ev => ["ModelStopped", { by: "student", tick, phase: "running", state: state(n, h) }];
const LASTED = "Great job! The mountains grew slowly enough so that the plants could evolve.\nTake a Snapshot to help answer the question.";
const DIED = "Your plants went extinct. Click reset and try again.";
const DIED_AGAIN = "Your plants went extinct again. The environment changed too quickly.\nWait a few seasons before you change the mountain height.";

// A run that raises the mountains one level every `gap` steps from tick `from`, from height 1 to 5.
const climb = (from: number, gap: number): Ev[] => [2, 3, 4, 5].map((h, k) => height(h, from + k * gap));

describe("ST-E-021: a slow rise against a fast one", () => {
  it("shown: the run with the slower rise lasted and the run with the faster rise died out (no threshold; relative)", () => {
    const r = record("a4p3", MODEL, [
      // Run 1: fast. One level every 10 steps; the plants die out.
      add, start(0, 8, 1), ...climb(40, 10), say(DIED, 120), modelStop(120, 0, 5), reset(120),
      // Run 2: slow. One level every 170 steps (two years of 85); the plants last.
      add, start(0, 8, 1), ...climb(40, 170), say(LASTED, 900), modelStop(900, 60, 5),
    ]);
    const f = erRiseOnPage(r, "a4p3");
    expect(f.runs.map((x) => [x.run, x.startHeight, x.top, x.climbed, x.pace, x.outcome])).toEqual([
      [1, 1, 5, 4, 10, "died-out"],
      [2, 1, 5, 4, 170, "lasted"],
    ]);
    expect(f.shown).toHaveLength(1);
    expect(f.shown[0]).toMatchObject({ claim: ER_RISE_CLAIM, page: "a4p3", runs: [2, 1] });
    expect(f.shown[0]!.detail[0]).toMatch(/^run 2: the mountains rose from height 1 to 5 at 170 model steps per level \(#\d+ to #\d+\); the plants lasted \(the model's verdict survived-slow-change at #\d+\)$/);
    expect(f.shown[0]!.detail[1]).toMatch(/^run 1: the mountains rose from height 1 to 5 at 10 model steps per level .*the plants died out \(the model's verdict extinct at #\d+\)$/);
    expect(f.contrary).toEqual([]);
    // The seqs are the height changes and the two verdicts, ascending.
    expect([...f.shown[0]!.seqs]).toEqual([...f.shown[0]!.seqs].sort((a, b) => a - b));
    expect(f.shown[0]!.seqs).toHaveLength(10);
  });

  it("contrary, not shown: the plants lasted with the FASTER rise (the opposite pairing is returned apart)", () => {
    const r = record("a4p3", MODEL, [
      add, start(0, 8, 1), ...climb(40, 200), say(DIED, 1000), modelStop(1000, 0, 5), reset(1000),
      add, start(0, 8, 1), ...climb(40, 90), say(LASTED, 700), modelStop(700, 40, 5),
    ]);
    const f = erRiseOnPage(r, "a4p3");
    expect(f.shown).toEqual([]);
    expect(f.contrary.map((p) => p.runs)).toEqual([[2, 1]]);
  });

  it("one run alone, or two runs with the same outcome, show nothing; equal paces are neither shown nor contrary", () => {
    const one = record("a4p3", MODEL, [add, start(0, 8, 1), ...climb(40, 170), say(LASTED, 900), modelStop(900, 60, 5)]);
    expect(erRiseOnPage(one, "a4p3").shown).toEqual([]);
    const bothDied = record("a4p3", MODEL, [add, start(0, 8, 1), ...climb(40, 10), say(DIED, 120), modelStop(120, 0, 5), reset(120), add, start(0, 8, 1), ...climb(40, 30), say(DIED_AGAIN, 200), modelStop(200, 0, 5)]);
    expect(erRiseOnPage(bothDied, "a4p3").shown).toEqual([]);
    const equal = record("a4p3", MODEL, [add, start(0, 8, 1), ...climb(40, 50), say(DIED, 300), modelStop(300, 0, 5), reset(300), add, start(0, 8, 1), ...climb(40, 50), say(LASTED, 900), modelStop(900, 60, 5)]);
    const f = erRiseOnPage(equal, "a4p3");
    expect([f.shown, f.contrary]).toEqual([[], []]);
  });

  it("a jump of several levels in one press counts as fast (steps 0 for the extra levels); a raise made before Play is the run's", () => {
    const r = record("a4p3", MODEL, [
      add, height(5, 0, "setup"), start(0, 8, 5), say(DIED, 85), modelStop(85, 0, 5), reset(85),
      add, start(0, 8, 1), height(2, 40), height(3, 200), height(5, 360), say(LASTED, 900), modelStop(900, 50, 5),
    ]);
    const f = erRiseOnPage(r, "a4p3");
    expect(f.runs.map((x) => [x.run, x.climbed, x.pace, x.outcome])).toEqual([
      [1, 4, 0, "died-out"],
      [2, 4, (360 - 40) / 3, "lasted"],
    ]);
    expect(f.shown.map((p) => p.runs)).toEqual([[2, 1]]);
  });

  it("no pace when the run climbed fewer than two levels or a change carries no tick; no outcome before the model judged", () => {
    const r = record("a4p3", MODEL, [
      add, start(0, 8, 1), height(2, 100), pause(300, 20, 2), reset(300),
      add, start(0, 8, 1), ["ControlChanged", { id: "mountains2", value: true }], ["ControlChanged", { id: "mountains4", value: true }], pause(400, 10, 4), reset(400),
      add, start(0, 8, 1), ...climb(40, 100), pause(500, 30, 5),
    ]);
    const f = erRiseOnPage(r, "a4p3");
    expect(f.runs.map((x) => [x.run, x.pace, x.paceWhy, x.outcome])).toEqual([
      [1, null, "the mountains rose 1 level in the run; a pace needs two or more", null],
      [2, null, "a height change carries no tick (a record made before plan 025)", null],
      [3, 100, null, null],
    ]);
    expect(f.shown).toEqual([]);
  });

  it("no plant left at the closing reading is a die-out without a verdict; a run after the model's stop starts at the height left", () => {
    const r = record("a4p3", MODEL, [
      add, start(0, 8, 1), ...climb(40, 300), say(LASTED, 1300), modelStop(1300, 70, 5),
      // Played again with no reset: the mountains are still at 5; the student lowers them to 1 and raises them fast to 4
      // (the climb is read from the low point: 3 levels, (1330 - 1320) / 2 = 5 steps per level).
      start(1300, 70, 5), height(1, 1310), height(2, 1320), height(4, 1330), pause(1400, 0, 4),
    ]);
    const f = erRiseOnPage(r, "a4p3");
    expect(f.runs.map((x) => [x.run, x.startHeight, x.low, x.top, x.climbed, x.pace, x.outcome, x.outcomeDetail?.startsWith("no plant left")])).toEqual([
      [1, 1, 1, 5, 4, 300, "lasted", false],
      [2, 5, 1, 4, 3, 5, "died-out", true],
    ]);
    // Run 1 rose more slowly and lasted; run 2 rose faster and died out.
    expect(f.shown.map((p) => p.runs)).toEqual([[1, 2]]);
    expect(f.shown[0]!.detail[1]).toMatch(/^run 2: the mountains rose from height 1 to 4 at 5 model steps per level .*no plant left at the closing reading/);
  });

  it("read only on a page whose model has the mountains; the facts member carries it; the whole record's reading", () => {
    const other = record("a3p5", "field-one-plant-variation", [add, start(0, 8, 1), height(3, 10), height(5, 20), modelStop(30, 0, 5)]);
    expect(erRiseOnPage(other, "a3p5").runs).toEqual([]);
    expect(erFacts.rise.onPage).toBe(erRiseOnPage);
    expect(erFacts.rise.derive).toBe(deriveErRise);
    const r = record("a4p3", MODEL, [add, start(0, 8, 1), ...climb(40, 10), say(DIED, 120), modelStop(120, 0, 5), reset(120), add, start(0, 8, 1), ...climb(40, 170), say(LASTED, 900), modelStop(900, 60, 5)]);
    const all = deriveErRise(r);
    expect([all.claim, all.status, all.note, all.shown.length, all.runs.length]).toEqual(["ST-E-021", "computable", ER_RISE_NOTE, 1, 2]);
  });
});
