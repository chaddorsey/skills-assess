// Plan 023, unit EC7 (decision D6; section 8, EC7 "Done when"): the facts fold.
//  - On plan 022's three captured fixtures (read from fixtures/evolution-readiness/, unedited), each put into the app's
//    own evidence record on the incarnation's page: hawk-rabbit-evolution gives exactly 1 run, closed by the student;
//    five-sunlight-one-plant 1 run with 1 `varied plants` added by `add-1`; dam-plants-rabbits 0 runs and the setting
//    `build-button` changed once.
//  - Plan 022 K11's run rule on small streams; settings windows; verdicts; layer-2 states and the seen-enough moments,
//    on the curriculum's synthetic streams (curricula/evolution-readiness/streams/).
import { readFileSync } from "node:fs";
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { ROOT } from "../../../evidence/frames.testkit";
import { erStreamFiles, erStreamRecord } from "../../../curricula/evolution-readiness/streams.testkit";
import { erFacts } from "./index";
import { deriveErFacts, modelOfPage } from "./fold";
import { erRunOpen, erRunSpans } from "./runs";
import { erDamYear } from "./seen-enough";

const fixture = (name: string): string => readFileSync(new URL(`fixtures/evolution-readiness/${name}`, ROOT), "utf8");
const BUILD = "er/867018e+1+022-ER2";
const line = (name: string, data: unknown = {}, at = 0): string => JSON.stringify({ name, data, at } satisfies StreamEvent) + "\n";
const loaded = (model: string) => line("ModelLoaded", { model, seed: 7, build: BUILD });
const syn = (model: string, ...rest: string[]): string => loaded(model) + rest.join("");
const START = line("ModelStarted");
const STOP_S = line("ModelStopped", { by: "student" });
const STOP_M = line("ModelStopped", { by: "model" });
const RESET = line("ModelReset");
const runsOf = (text: string, page: string) => deriveErFacts(erStreamRecord(text, page), page).runs;

describe("the facts member (plan 023 D6, unit EC7)", () => {
  it("names the fold and its readers", () => {
    expect(erFacts.fold).toBe(deriveErFacts);
    expect(erFacts.runOpen).toBe(erRunOpen);
    expect("pausedPastPeak" in erFacts).toBe(false);
  });
});

describe("plan 022's three captured fixtures, unedited", () => {
  it("log-stream-hawk-rabbit-evolution.jsonl: exactly 1 run, closed by the student", () => {
    const f = deriveErFacts(erStreamRecord(fixture("log-stream-hawk-rabbit-evolution.jsonl"), "hawk-rabbit-evolution"), "hawk-rabbit-evolution");
    expect(f.model).toBe("hawk-rabbit-evolution");
    expect(f.runs).toHaveLength(1);
    expect(f.runs[0]).toMatchObject({ run: 1, closed: true, status: "paused", closedBy: "student", how: "stop" });
  });

  it("log-stream-five-sunlight-one-plant.jsonl: 1 run, with 1 `varied plants` added by `add-1`", () => {
    const f = deriveErFacts(erStreamRecord(fixture("log-stream-five-sunlight-one-plant.jsonl"), "five-sunlight-one-plant"), "five-sunlight-one-plant");
    expect(f.runs).toHaveLength(1);
    expect(f.runs[0]!.settings.added.map((a) => [a.species, a.count, a.button])).toEqual([["varied plants", 1, "add-1"]]);
    expect(f.runs[0]!.settings.values.plants).toBe(1);
    expect(f.runs[0]!.settings.values["seed-type"]).toBe("add-1");
  });

  it("log-stream-dam-plants-rabbits.jsonl: 0 runs, and the setting `build-button` changed once", () => {
    const f = deriveErFacts(erStreamRecord(fixture("log-stream-dam-plants-rabbits.jsonl"), "dam-plants-rabbits"), "dam-plants-rabbits");
    expect(f.runs).toHaveLength(0);
    expect(f.settings.controls.filter((c) => c.id === "build-button")).toHaveLength(1);
    expect(f.settings.values.dam).toBe("built");
  });
});

describe("plan 022 K11's run rule", () => {
  const M = "field-one-plant-variation";
  it("no ModelStarted: no run", () => expect(runsOf(syn(M, STOP_S, RESET), M)).toEqual([]));

  it("start, stop (student), start, reset: 1 run, resumed, completed by the reset", () => {
    const runs = runsOf(syn(M, START, STOP_S, START, RESET), M);
    expect(runs.map((r) => [r.run, r.status, r.closedBy, r.how, r.pauses])).toEqual([[1, "completed", "student", "reset", 1]]);
  });

  it("start, stop (model): completed by the model; a later start opens run 2", () => {
    const runs = runsOf(syn(M, START, STOP_M, START), M);
    expect(runs.map((r) => [r.run, r.status, r.closedBy, r.closed])).toEqual([
      [1, "completed", "model", true],
      [2, "running", null, false],
    ]);
  });

  it("a new load abandons a running run, and leaves a paused one closed", () => {
    expect(runsOf(syn(M, START, loaded(M)), M).map((r) => [r.status, r.how, r.closed])).toEqual([["abandoned", "load", false]]);
    expect(runsOf(syn(M, START, STOP_S, loaded(M)), M).map((r) => [r.status, r.closed])).toEqual([["paused", true]]);
  });

  it("runOpen is whether a run is running now", () => {
    expect(erRunOpen(erStreamRecord(syn(M, START), M))).toBe(true);
    expect(erRunOpen(erStreamRecord(syn(M, START, STOP_S), M))).toBe(false);
    expect(erRunOpen(erStreamRecord(syn(M), M))).toBe(false);
  });

  it("a run belongs to its page; runs are numbered per page", () => {
    const a = erStreamRecord(syn(M, START, STOP_S), "a3p2");
    const b = erStreamRecord(syn("dam-plants-rabbits", START, STOP_S), "a8p1").filter((e) => e.kind === "student-event");
    const entries: EvidenceEntry[] = [...a, ...b].map((e, i) => ({ ...e, seq: i + 1 }) as EvidenceEntry);
    expect(erRunSpans(entries).map((r) => [r.page, r.run])).toEqual([
      ["a3p2", 1],
      ["a8p1", 1],
    ]);
    expect(deriveErFacts(entries, "a3p2").runs).toHaveLength(1);
    expect(deriveErFacts(entries, "a8p1").model).toBe("dam-plants-rabbits");
  });
});

describe("settings, verdicts, states and moments on the curriculum's streams", () => {
  const byFile = new Map(erStreamFiles().map((f) => [f.file, f]));
  const factsOf = (file: string) => {
    const f = byFile.get(file)!;
    return deriveErFacts(erStreamRecord(f.text, f.page, f.states), f.page);
  };

  it("a page's model comes from its ModelLoaded, else from the page table", () => {
    expect(modelOfPage("a9p2")).toBe("hawk-rabbit-evolution");
    expect(modelOfPage("dam-plants")).toBe("dam-plants");
    expect(modelOfPage("nope")).toBeNull();
  });

  it("a7p1: each run has the rain chosen before it; a reset starts the next run's settings afresh", () => {
    const f = factsOf("a7p1-most-and-least-rain.jsonl");
    expect(f.runs.map((r) => [r.run, r.settings.values.rain, r.settings.values.plants])).toEqual([
      [1, "Most", 60],
      [2, "Least", 60],
    ]);
    expect(f.settings.values.plants).toBe(120);
  });

  it("a4p1: the mountain's last height per run, and the model's verdicts read", () => {
    const f = factsOf("a4p1-fast-then-slow.jsonl");
    expect(f.runs.map((r) => [r.status, r.closedBy, r.settings.values["mountain-height"]])).toEqual([
      ["completed", "model", 5],
      ["completed", "model", 5],
    ]);
    expect(f.verdicts.map((v) => [v.run, v.verdict, v.outcome])).toEqual([
      [1, "extinct-one-side", "plants-survive"],
      [2, "survived-slow-change", "plants-survive"],
    ]);
    expect(f.moments.find((m) => m.rule === "model-ended")).toMatchObject({ run: 1, layer: "events" });
  });

  it("a2p2: inspected leaf sizes and carried plants", () => {
    const f = factsOf("a2p2-six-young-two-wilted.jsonl");
    expect(f.settings.inspected.map((i) => i.properties.size)).toEqual([4, 6, 5]);
    expect(f.settings.values.place).toBe(2);
    expect(f.runs[0]!.settings.values.place).toBe(2);
    expect(f.verdicts.map((v) => v.verdict)).toEqual(["offspring-wilted", "all-healthy"]);
  });

  it("a10p2: organisms added by kind, and the kind removed during a pause of the same run (K11: a start resumes it)", () => {
    const f = factsOf("a10p2-add-then-remove-foxes.jsonl");
    expect(f.runs.map((r) => [r.run, r.status, r.pauses])).toEqual([[1, "paused", 2]]);
    expect(f.runs[0]!.settings.values).toMatchObject({ plants: 400, rabbits: 70, hawks: 6, foxes: 6, removed: "foxes" });
    expect(f.runs[0]!.settings.removed.map((r) => [r.species, r.kind])).toEqual([["foxes", "foxes"]]);
    expect(f.verdicts.map((v) => v.verdict)).toEqual(["none"]);
  });

  it("a9p2 (layer 1 and 2): the snow-gone moment; counts by colour at the start and at the pause", () => {
    const f = factsOf("a9p2-snow-melts.jsonl");
    expect(f.moments.find((m) => m.rule === "snow-gone")).toMatchObject({ run: 1, layer: "events" });
    expect(f.runs[0]!.states.map((s) => s.state.focus)).toEqual([
      { species: "rabbits", trait: "color", counts: { white: 26, brown: 4 } },
      { species: "rabbits", trait: "color", counts: { white: 3, brown: 19 } },
    ]);
    expect(f.runs[0]!.atEnd?.counts.rabbits?.total).toBe(22);
  });

  it("a8p1 (layer 2): the dam's year 10 is a seen-enough moment; counts by size", () => {
    expect(erDamYear(1834)).toBeLessThan(10);
    expect(erDamYear(1835)).toBeGreaterThanOrEqual(10);
    const f = factsOf("a8p1-build-dam.jsonl");
    expect(f.moments.find((m) => m.rule === "dam-year-10")).toMatchObject({ run: 1, layer: "state" });
    expect(f.runs[0]!.atEnd?.focus).toEqual({ species: "rabbits", trait: "size", counts: { 1: 2, 2: 7, 3: 26 } });
  });

  it("a2p1 (layer 2): a season passed in the run", () => {
    expect(factsOf("a2p1-winter-and-seeds.jsonl").moments.find((m) => m.rule === "season-passed")).toMatchObject({ run: 1, layer: "state" });
  });

  it("a state after a reset is tied to no run; a stream with no state has no layer-2 moment", () => {
    const M = "field-one-plant-variation";
    const text = syn(M, START, STOP_S, RESET, line("ModelReset"));
    const state = { model: M, date: 5, season: "spring", running: false, counts: {}, settings: {} };
    const f = deriveErFacts(erStreamRecord(text, M, { stream: "x", states: [{ after: 2, state }, { after: 3, state }] }), M);
    expect(f.states.map((s) => s.run)).toEqual([1, null]);
    expect(factsOf("a1p2-three-seed-packs.jsonl").moments.filter((m) => m.layer === "state")).toEqual([]);
  });
});
