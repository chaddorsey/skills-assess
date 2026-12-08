// @vitest-environment jsdom
// Plan 011, unit F4: the `facts=1` switch. Off: nothing is created, for a list
// of URLs. On another simulation: refused with a stated reason, nothing
// created. On flood: `__hazbot.flood.facts()` and `.snapshot()` read the record
// on demand, write nothing, create no element, and the adapter still has no
// engine.
import type { StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { deriveFloodFacts } from "../sims/flooding-model/facts/fold";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { FLOOD_FACTS_PARAM, floodFactsOn, mountFloodFacts } from "./flood-facts";

const PAGE = "a2p1";
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });

let t = 1_000;
const newRecord = (): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "f4-test", runLifecycle: floodRunLifecycle });
  r.setRung(PAGE);
  return r;
};

const OFF = [
  "",
  "?sim=flooding-model&page=a2p1",
  "?sim=flooding-model&page=a2p1&facts=0",
  "?sim=flooding-model&page=a2p1&facts=true",
  "?sim=flooding-model&page=a2p1&facts=",
  "?sim=flooding-model&page=a2p1&facts=yes",
  "?sim=flooding-model&page=a2p1&statements=1",
  "?sim=flooding-model&page=a2p1&inspect=1",
  "?sim=flooding-model&page=a2p1&engine=causal",
  "?sim=flooding-model&page=a2p1&Facts=1",
];

describe("the switch", () => {
  it("is on only for facts=1", () => {
    expect(FLOOD_FACTS_PARAM).toBe("facts");
    for (const url of OFF) expect(floodFactsOn(url), url).toBe(false);
    expect(floodFactsOn("?sim=flooding-model&page=a2p1&facts=1")).toBe(true);
  });
});

describe("mountFloodFacts", () => {
  let app: HTMLElement;
  beforeEach(() => {
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
  });
  const ctxFor = (key: string) => ({ sim: { key } as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never });

  it("switch off: nothing is created (no element, no debug entry, no record entry), for every URL in the list", () => {
    for (const url of OFF) {
      const ctx = ctxFor("flooding-model");
      const r = newRecord();
      const before = app.outerHTML;
      expect(mountFloodFacts(ctx, r, PAGE, url), url).toBeNull();
      expect(app.outerHTML, url).toBe(before);
      expect(Object.keys(ctx.debug), url).toEqual([]);
      expect(r.entries().map((e) => e.kind), url).toEqual(["session", "rung"]);
    }
  });

  it("on wildfire: refused with a stated reason, nothing created", () => {
    const ctx = ctxFor("wildfire-model");
    const r = newRecord();
    const before = app.outerHTML;
    expect(mountFloodFacts(ctx, r, "a2p5", "?facts=1")).toBeNull();
    // Plan 019, unit F2b (named in F2's amendment; was 'facts=1 is refused: it is flood\'s switch, and the simulation is
    // "wildfire-model"'): wildfire has a facts member now; it is refused by its curriculum's engine, not by having none.
    expect((ctx.debug as Record<string, unknown>).factsRefused).toBe(
      'facts=1 is refused: the simulation "wildfire-model" has a facts member, but the engine "causal" poses its curriculum\'s statements (the engine\'s own card, thinking box and chooser serve its pages)',
    );
    expect((ctx.debug as Record<string, unknown>).flood).toBeUndefined();
    expect(app.outerHTML).toBe(before);
    expect(r.entries()).toHaveLength(2);
  });

  it("on flood: facts() and snapshot() read the record on demand as plain JSON, and write nothing", () => {
    const ctx = ctxFor("flooding-model");
    const r = newRecord();
    const before = app.outerHTML;
    const handle = mountFloodFacts(ctx, r, PAGE, "?sim=flooding-model&page=a2p1&facts=1")!;
    const debug = (ctx.debug as Record<string, any>).flood;
    expect(debug).toBe(handle);
    expect(Object.keys(ctx.debug)).toEqual(["flood"]);
    expect(app.outerHTML).toBe(before);
    expect(debug.snapshot().facts.runs).toEqual([]);
    for (const e of [started, ended]) r.appendStreamEvent(e);
    const n = r.entries().length;
    expect(debug.facts()).toEqual(deriveFloodFacts(r.entries(), PAGE));
    expect(debug.snapshot()).toEqual(buildFloodSnapshot(r.entries(), PAGE));
    expect(debug.snapshot().facts.runs).toHaveLength(1);
    expect(JSON.parse(JSON.stringify(debug.snapshot()))).toEqual(debug.snapshot());
    expect(r.entries()).toHaveLength(n);
    expect(r.entries().some((e) => e.kind === "action-dispatched")).toBe(false);
  });

  it("the flood adapter still has no engine", () => {
    expect("engine" in floodAdapter).toBe(false);
  });
});
