// @vitest-environment jsdom
// Plan 005, unit V2: saving a run or a moment, the shelf and its cards. The
// pure parts (what is offered when, a card's words and graph, the page
// control's status line), then the mounted feature against a real record, the
// memory content store, wildfire's real run phase and lifecycle, a fake host
// (state reports and hellos) and a fake capture. The IndexedDB store, the
// real capture and the layout are exercised end to end by
// e2e/saved-runs.spec.ts.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { EvidenceEntry, ReplayRead, SavedEntry, SimPage, SimRunPhase } from "@hazbot/contracts";
import { unpackRun } from "@hazbot/sim-host/sims/wildfire-model";
import type { CaptureResult, StateReport } from "@hazbot/sim-host";
import { beforeEach, describe, expect, it } from "vitest";
import { createMemoryContent, type ContentStore } from "../evidence/content";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { NOT_REPRODUCIBLE, isReplayPiece, phaseFromRecord, replayStatus, reproducibleWords, shelf } from "../evidence/saved";
import { digestOf } from "../evidence/digest";
import type { EvidenceStore } from "../evidence/store";
import { RUNGS, rungQuery } from "../rungs/rungs";
import { wildfireRunLifecycle, wildfireRunPhases } from "../sims/wildfire-model/run-lifecycle";
import type { FeatureContext } from "../main";
import { PAGE_CHANGE_WORDS, createPageChange, pageChangeWhy } from "./page-change";
import {
  SAVED_RUNS_WORDS as W,
  cardModel,
  frameParams,
  replayPieceOf,
  graphFromOutcome,
  graphFromState,
  mountSavedRuns,
  offerOf,
  outcomeOf,
  runEndOf,
  unsavedEndedRun,
  type CardContext,
  type CapturePort,
  type RunPort,
  type SavedRuns,
} from "./saved-runs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const FIXTURE = readFileSync(path.join(ROOT, "fixtures/wildfire-model/evidence-statement.jsonl"), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as EvidenceEntry);
const payload = (name: string): unknown => {
  const e = FIXTURE.find((x) => x.kind === "student-event" && x.name === name);
  if (!e || e.kind !== "student-event") throw new Error(`no ${name} in the fixture`);
  return e.data;
};
const STARTED = payload("SimulationStarted");
const ENDED = payload("SimulationEnded");
const outcome = (hours: number, zones: { acres: number; rates: number[] }[]) => ({
  durationHours: hours,
  zones: zones.map((z, i) => ({ zoneIndex: i, burnPercentage: 1, burnedAcres: z.acres, burnRates: z.rates })),
});
const STOPPED = { outcome: outcome(3, [{ acres: 100, rates: [0.1, 0.2, 0.3] }, { acres: 50.4, rates: [0, 0.1, 0.1] }]) };
const RESTART_END = { reason: "SimulationRestarted", outcome: outcome(5, [{ acres: 300, rates: [0.1, 0.1, 0.1, 0.1, 0.1] }, { acres: 0, rates: [0, 0, 0, 0, 0] }]) };
const STATE = { version: 1, burnSamples: [[[0, 0], [1, 2], [2, 5.5]], [[0, 0], [1, 1], [2, 1]]], outcome: { zones: [] } };

// A store that says it is persisted (as the browser's does).
function persistedStore(): EvidenceStore {
  const entries: EvidenceEntry[] = [];
  return { persisted: true, load: () => [], append: (e) => void entries.push(e) };
}

let clock = 1_000;
let record: EvidenceRecord;
const ev = (name: string, data: unknown = {}) => record.appendStreamEvent({ name, data, at: clock })!;
const newRecord = (): EvidenceRecord => {
  record = createRecord({ store: persistedStore(), now: () => (clock += 1000), sessionId: "s1" });
  record.setRung("a2p3");
  return record;
};
const phaseNow = (): SimRunPhase => phaseFromRecord(record.entries(), wildfireRunPhases);
const CTX: CardContext = { loadSeq: 1, liveStartedSeq: null, pageLabel: (p) => `page ${p}`, timeOf: () => "10:42" };
const savedOf = (item: string): SavedEntry => record.entries().find((e): e is SavedEntry => e.kind === "saved" && e.item === item)!;
const appendSaved = (startedSeq: number, pausedSeq: number | null = null): SavedEntry =>
  record.append({
    kind: "saved",
    item: pausedSeq === null ? `run:s1:${startedSeq}` : `moment:s1:${startedSeq}:${pausedSeq}`,
    itemKind: pausedSeq === null ? "run" : "moment",
    sessionId: "s1",
    startedSeq,
    pausedSeq,
    page: "a2p3",
    pieces: [],
    reproducible: false,
    reason: "saved before replay existed",
  }) as SavedEntry;

beforeEach(() => {
  document.body.replaceChildren();
  clock = 1_000;
  newRecord();
});

describe("pure: what is offered, when (K6, amendment 74, B5)", () => {
  it("nothing while idle before any run; the run while running; run and moment while paused", () => {
    expect(offerOf(record.entries(), phaseNow())).toEqual({ run: null, moment: null });
    const start = ev("SimulationStarted", STARTED);
    expect(offerOf(record.entries(), phaseNow())).toEqual({ run: { startedSeq: start.seq, item: `run:s1:${start.seq}` }, moment: null });
    const stop = ev("SimulationStopped", STOPPED);
    expect(offerOf(record.entries(), phaseNow())).toEqual({
      run: { startedSeq: start.seq, item: `run:s1:${start.seq}` },
      moment: { startedSeq: start.seq, pausedSeq: stop.seq, item: `moment:s1:${start.seq}:${stop.seq}` },
    });
  });

  it("a finished run stays offered through Restart and Setup, not after the next Start, nor after a page change", () => {
    const first = ev("SimulationStarted", STARTED);
    ev("SimulationEnded", ENDED);
    expect(offerOf(record.entries(), phaseNow()).run?.startedSeq).toBe(first.seq);
    expect(unsavedEndedRun(record.entries(), phaseNow())).toBe(true);
    ev("SimulationEnded", { reason: "SimulationRestarted" });
    ev("SimulationRestarted");
    ev("TerrainSetupOpened");
    expect(offerOf(record.entries(), phaseNow()).run?.startedSeq).toBe(first.seq);
    const second = ev("SimulationStarted", STARTED);
    expect(offerOf(record.entries(), phaseNow()).run?.startedSeq).toBe(second.seq);
    expect(unsavedEndedRun(record.entries(), phaseNow())).toBe(false);
    // The record still holds the first run's events.
    expect(record.entries().some((e) => e.seq === first.seq)).toBe(true);

    newRecord();
    ev("SimulationStarted", STARTED);
    ev("SimulationEnded", ENDED);
    record.setRung("a2p4");
    expect(offerOf(record.entries(), phaseNow())).toEqual({ run: null, moment: null });
    expect(unsavedEndedRun(record.entries(), phaseNow())).toBe(false);
  });

  it("an item on the shelf is not offered again; once removed it is", () => {
    const start = ev("SimulationStarted", STARTED);
    ev("SimulationEnded", ENDED);
    appendSaved(start.seq);
    expect(offerOf(record.entries(), phaseNow()).run).toBeNull();
    expect(unsavedEndedRun(record.entries(), phaseNow())).toBe(false);
    record.append({ kind: "unsaved", item: `run:s1:${start.seq}` });
    expect(offerOf(record.entries(), phaseNow()).run?.startedSeq).toBe(start.seq);
  });
});

describe("pure: a card", () => {
  it("reads outcomes and builds graphs from a logged outcome (cumulative, hourly) or the end state (burnSamples)", () => {
    expect(outcomeOf(STOPPED)).toEqual({ burnedAcres: 150.4, hours: 3, rates: [[0.1, 0.2, 0.3], [0, 0.1, 0.1]] });
    expect(outcomeOf({ reason: "ByItself" })).toBeNull();
    expect(graphFromOutcome(outcomeOf(STOPPED))).toEqual({ zones: [[[0, 0], [1, 0.1], [2, 0.3], [3, 0.6]], [[0, 0], [1, 0], [2, 0.1], [3, 0.2]]], endHour: 3 });
    expect(graphFromOutcome(null)).toBeNull();
    expect(graphFromState(STATE)).toEqual({ zones: [[[0, 0], [1, 2], [2, 5.5]], [[0, 0], [1, 1], [2, 1]]], endHour: 2 });
    expect(graphFromState({})).toBeNull();
  });

  it("a finished run: its completed ordinal, the setup from its own start entry, the burned acres, the page", () => {
    const start = ev("SimulationStarted", STARTED);
    const end = ev("SimulationEnded", ENDED);
    expect(runEndOf(record.entries(), start.seq)).toMatchObject({ kind: "completed", endSeq: end.seq });
    const m = cardModel(record.entries(), appendSaved(start.seq), null, CTX);
    const o = outcomeOf(ENDED)!;
    expect(m).toMatchObject({ status: "finished", title: "Run 1", kindLabel: W.finished, page: "a2p3", pageLabel: "page a2p3", hasState: false });
    expect(m.burned).toBe(`Burned ${Math.round(o.burnedAcres).toLocaleString("en-US")} acres`);
    expect(m.setup).toEqual(["Zone 1: Plains, Shrub, Mild Drought", "Zone 2: Plains, Shrub, Mild Drought", "Wind 0 mph"]);
    expect(m.graph).toEqual(graphFromOutcome(o));
    // With the end state, the graph is the state's samples.
    expect(cardModel(record.entries(), savedOf(`run:s1:${start.seq}`), STATE, CTX)).toMatchObject({ hasState: true, graph: graphFromState(STATE) });
  });

  it("stopped early: by Restart (the burn so far), or left open by a page reload (no end state); still running while live", () => {
    const start = ev("SimulationStarted", STARTED);
    const saved = appendSaved(start.seq);
    // Live in this load: still running, no outcome yet.
    expect(cardModel(record.entries(), saved, null, { ...CTX, liveStartedSeq: start.seq })).toMatchObject({ status: "running", kindLabel: W.running, burned: "", graph: null });
    // The page reloaded (this load began after the start): stopped early, no end state.
    expect(cardModel(record.entries(), saved, null, { ...CTX, loadSeq: start.seq + 5, liveStartedSeq: null })).toMatchObject({
      status: "stopped-early",
      kindLabel: W.stoppedEarly,
      burned: W.noEndState,
      graph: null,
      // Plan 020, unit PA4 (named edit; the owner's "3) number every started"): was "Run started 10:42".
      title: "Run 1",
    });
    ev("SimulationEnded", RESTART_END);
    ev("SimulationRestarted");
    expect(runEndOf(record.entries(), start.seq)).toMatchObject({ kind: "abandoned" });
    expect(cardModel(record.entries(), saved, null, CTX)).toMatchObject({ status: "stopped-early", burned: "Burned 300 acres before it stopped", graph: { endHour: 5 } });
  });

  it("a moment: labelled a moment, its outcome and graph from its pause entry, ending at the pause", () => {
    const start = ev("SimulationStarted", STARTED);
    const stop = ev("SimulationStopped", STOPPED);
    const m = cardModel(record.entries(), appendSaved(start.seq, stop.seq), null, CTX);
    expect(m).toMatchObject({ itemKind: "moment", status: "moment", kindLabel: W.moment, title: "Moment in run 1" /* PA4 named edit: was "Moment in run started 10:42" */, burned: "Burned 150 acres by the pause", graph: { endHour: 3 } });
    ev("SimulationStarted", STARTED);
    ev("SimulationEnded", ENDED);
    expect(cardModel(record.entries(), savedOf(`moment:s1:${start.seq}:${stop.seq}`), null, CTX).title).toBe("Moment in run 1");
  });

  it("never uses the word 'test'", () => {
    for (const w of [...Object.values(W), PAGE_CHANGE_WORDS.unsavedRun]) expect(w.toLowerCase()).not.toContain("test");
  });
});

describe("pure: the page control's status line (B5)", () => {
  it("a refusal wins; else the unsaved-run line when a finished run is not saved; else nothing", () => {
    expect(pageChangeWhy("run-open", true)).toBe(PAGE_CHANGE_WORDS.runOpen);
    expect(pageChangeWhy("statement-open", true)).toBe(PAGE_CHANGE_WORDS.statementOpen);
    expect(pageChangeWhy("loading", true)).toBe(PAGE_CHANGE_WORDS.loading);
    expect(pageChangeWhy(null, true)).toBe(PAGE_CHANGE_WORDS.unsavedRun);
    expect(pageChangeWhy(null, false)).toBe("");
    expect(pageChangeWhy("no-next-page", true)).toBe("");
  });
});

// ---- the mounted feature -------------------------------------------------------------------

const SIM = {
  key: "wildfire-model",
  runPhase: wildfireRunPhases,
  runLifecycle: wildfireRunLifecycle,
  pages: { list: RUNGS as readonly SimPage[], query: (p: SimPage) => rungQuery(p as (typeof RUNGS)[number]) },
};
const settle = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
};
const q = <T extends HTMLElement>(id: string): T => document.querySelector<T>(`[data-testid="${id}"]`)!;
const qa = (id: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`)];

interface Mounted {
  feature: SavedRuns;
  content: ContentStore;
  takes: string[];
  registered: () => number;
  sendState(report: Omit<StateReport, "at">): void;
  hello(): void;
  debug: Record<string, any>;
}
// Plan 029, "Owner's answers (2026-12-11)", unit NB3 (named edit; was `mount(content)` only): `extra` options for the
// shelf (the viewing word); absent, exactly as before.
function mount(content: ContentStore = createMemoryContent(), extra: { readonly savedWord?: string } = {}): Mounted {
  const root = document.createElement("main");
  const region = document.createElement("div");
  root.append(region);
  document.body.append(root);
  const stateListeners: ((r: StateReport) => void)[] = [];
  const helloListeners: (() => void)[] = [];
  const host = {
    subscribeState: (l: (r: StateReport) => void) => (stateListeners.push(l), () => undefined),
    subscribeHello: (l: () => void) => (helloListeners.push(l), () => undefined),
  };
  const takes: string[] = [];
  let registered = 0;
  const capture: CapturePort = {
    register: () => (registered++, true),
    take: (): Promise<CaptureResult> => {
      const picture = `data:image/jpeg;base64,P${takes.length + 1}`;
      takes.push(picture);
      return Promise.resolve({ ok: true, picture, width: 480, height: 318, differing: 0.6 });
    },
  };
  const debug: Record<string, any> = {};
  const ctx = { sim: SIM, surface: { root, thinking: region }, frame: document.createElement("iframe"), host, debug } as unknown as FeatureContext;
  const feature = mountSavedRuns(ctx, record, capture, { content, ...extra })!;
  return {
    feature,
    content,
    takes,
    registered: () => registered,
    sendState: (r) => stateListeners.forEach((l) => l({ ...r, at: clock })),
    hello: () => helloListeners.forEach((l) => l()),
    debug,
  };
}

describe("mounted: save, the shelf, remove (against a real record)", () => {
  it("is absent for a simulation with no run phase", () => {
    const ctx = { sim: { ...SIM, runPhase: undefined }, surface: { root: document.body, thinking: document.body }, host: {}, debug: {} } as unknown as FeatureContext;
    expect(mountSavedRuns(ctx, record, { register: () => true, take: async () => ({ ok: false, reason: "no-frame" }) })).toBeNull();
    expect(qa("saved-runs")).toHaveLength(0);
  });

  // Plan 029, "Owner's answers (2026-12-11)" ("You can give those messages the same treatment, yes."), unit NB3: while
  // a demo user is only viewed main.ts passes `savedWord`; the status after a save says it in place of "Saved.".
  it("with savedWord (only while viewing) the status after a save says it in place of \"Saved.\"", async () => {
    const m = mount(createMemoryContent(), { savedWord: "Not saved: you are viewing" });
    await settle();
    m.hello();
    ev("SimulationStarted", STARTED);
    ev("SimulationStopped", STOPPED);
    await settle();
    q("saved-runs-save-moment").click();
    await settle();
    expect(record.entries().filter((e) => e.kind === "saved")).toHaveLength(1);
    expect(q("saved-runs-status").textContent).toBe("Not saved: you are viewing");
  });

  it("offers nothing while idle; saves a moment (picture at the pause) and a finished run after Restart (picture and state from its end)", async () => {
    const m = mount();
    await settle();
    expect(q("saved-runs-save").hidden).toBe(true);
    expect(q("saved-runs-empty").textContent).toBe(W.empty);
    expect(q("saved-runs-empty").hidden).toBe(false);
    m.hello();
    expect(m.registered()).toBe(1);
    // No text input anywhere in the panel.
    expect(document.querySelectorAll(".saved-runs input, .saved-runs textarea, .saved-runs [contenteditable]")).toHaveLength(0);

    const start = ev("SimulationStarted", STARTED);
    await settle();
    expect(q("saved-runs-save-run").hidden).toBe(false);
    expect(q("saved-runs-save-moment").hidden).toBe(true);

    const stop = ev("SimulationStopped", STOPPED);
    // The pause took a picture from the entry's task.
    expect(m.takes).toEqual(["data:image/jpeg;base64,P1"]);
    await settle();
    expect(q("saved-runs-save-moment").hidden).toBe(false);
    q("saved-runs-save-moment").click();
    await settle();
    const moment = savedOf(`moment:s1:${start.seq}:${stop.seq}`);
    expect(moment).toMatchObject({ itemKind: "moment", pausedSeq: stop.seq, page: "a2p3", pieces: ["picture"], assistance: "unaided" });
    expect((await m.content.get(moment.item, "picture"))?.value).toBe("data:image/jpeg;base64,P1");
    expect(q("saved-runs-status").textContent).toBe(W.saved);
    expect(q("saved-runs-save-moment").hidden).toBe(true);

    ev("SimulationStarted", STARTED);
    const end = ev("SimulationEnded", ENDED);
    // The end took a picture; the state report pairs with this run.
    expect(m.takes).toHaveLength(2);
    m.sendState({ state: STATE, ends: 1, endsAtHello: 0 });
    ev("SimulationEnded", { reason: "SimulationRestarted" });
    ev("SimulationRestarted");
    m.hello();
    await settle();
    expect(m.debug.savedRuns.status()).toMatchObject({ offer: { run: { startedSeq: start.seq } }, held: { startedSeq: start.seq, picture: true, state: true }, unsavedEndedRun: true });
    q("saved-runs-save-run").click();
    // A finished run's press takes no new picture: the screen no longer shows it.
    expect(m.takes).toHaveLength(2);
    await settle();
    const run = savedOf(`run:s1:${start.seq}`);
    expect(run).toMatchObject({ itemKind: "run", pieces: ["picture", "state"] });
    expect((await m.content.get(run.item, "picture"))?.value).toBe("data:image/jpeg;base64,P2");
    expect((await m.content.get(run.item, "state"))?.value).toEqual(STATE);
    expect(end.seq).toBeGreaterThan(stop.seq);
    await settle();
    // Two cards, newest first; the run's card is finished, with the state's graph.
    const cards = qa("saved-card");
    expect(cards.map((c) => c.dataset.item)).toEqual([run.item, moment.item]);
    expect(cards[0]!.dataset).toMatchObject({ status: "finished", hasState: "true", graphEnd: "2", page: "a2p3" });
    expect(cards[1]!.dataset).toMatchObject({ status: "moment", itemKind: "moment", graphEnd: "3" });
    expect(cards[0]!.querySelector<HTMLImageElement>('[data-testid="saved-card-picture"]')!.getAttribute("src")).toBe("data:image/jpeg;base64,P2");
    expect(cards[0]!.querySelector('[data-testid="saved-card-page"]')!.textContent).toBe("Activity 2, page 3");
    expect(q("saved-runs-empty").hidden).toBe(true);
    expect(m.feature.unsavedEndedRun()).toBe(false);

    // Remove the moment: off the shelf; saved then unsaved in the record; content kept.
    cards[1]!.querySelector<HTMLButtonElement>('[data-testid="saved-card-remove"]')!.click();
    await settle();
    expect(qa("saved-card").map((c) => c.dataset.item)).toEqual([run.item]);
    expect(record.entries().filter((e) => "item" in e && e.item === moment.item).map((e) => e.kind)).toEqual(["saved", "unsaved"]);
    expect(await m.content.get(moment.item, "picture")).not.toBeNull();
  });

  it("a run saved while running gets its end state when it ends; Restart makes it stopped early", async () => {
    const m = mount();
    m.hello();
    const start = ev("SimulationStarted", STARTED);
    await settle();
    q("saved-runs-save-run").click();
    // Taken at the press, from the click's task.
    expect(m.takes).toEqual(["data:image/jpeg;base64,P1"]);
    await settle();
    expect(savedOf(`run:s1:${start.seq}`)).toMatchObject({ pieces: ["picture"] });
    expect(qa("saved-card")[0]!.dataset.status).toBe("running");
    ev("SimulationEnded", RESTART_END);
    m.sendState({ state: STATE, ends: 1, endsAtHello: 0 });
    ev("SimulationRestarted");
    await settle();
    expect((await m.content.get(`run:s1:${start.seq}`, "state"))?.value).toEqual(STATE);
    await settle();
    expect(qa("saved-card")[0]!.dataset.status).toBe("stopped-early");
  });

  it("a failed content write tells the student and adds nothing to the record or the shelf", async () => {
    const backing = createMemoryContent();
    const failing: ContentStore = { ...backing, put: async () => Promise.reject(new DOMException("quota", "QuotaExceededError")) };
    const m = mount(failing);
    m.hello();
    ev("SimulationStarted", STARTED);
    await settle();
    const before = record.entries().length;
    q("saved-runs-save-run").click();
    await settle();
    expect(q("saved-runs-status").textContent).toBe(W.notSavedRun);
    expect(record.entries()).toHaveLength(before);
    expect(shelf(record.entries())).toEqual([]);
    expect(qa("saved-card")).toHaveLength(0);
    expect(await backing.list()).toEqual([]);
    expect(m.debug.savedRuns.status().failures).toEqual([expect.objectContaining({ reason: "content-write-failed" })]);
    // Still offered: the student may try again.
    expect(q("saved-runs-save-run").hidden).toBe(false);
  });

  it("the page control's status line says a finished, unsaved run cannot be saved after the change, without blocking it", async () => {
    const m = mount();
    const region = document.createElement("div");
    const host = document.createElement("div");
    const frame = document.createElement("iframe");
    document.body.append(region, host, frame);
    const control = createPageChange({ record, card: null, region, host, frame, sim: SIM, setAddress: () => undefined, unsavedRun: () => m.feature.unsavedEndedRun() });
    const why = () => q("page-change-why").textContent;
    await settle();
    expect(why()).toBe("");
    ev("SimulationStarted", STARTED);
    await settle();
    expect(why()).toBe(PAGE_CHANGE_WORDS.runOpen);
    ev("SimulationEnded", ENDED);
    await settle();
    expect(why()).toBe(PAGE_CHANGE_WORDS.unsavedRun);
    expect(control.status()).toMatchObject({ enabled: true, blocked: null });
    expect(q<HTMLButtonElement>("page-change-next").disabled).toBe(false);
    // The change goes ahead; the window closes with it (B5).
    expect(control.press()).toBe(true);
    await settle();
    expect(m.feature.unsavedEndedRun()).toBe(false);
    expect(q("saved-runs-save").hidden).toBe(true);
    control.dispose();
  });

  it("the line goes once the run is saved", async () => {
    const m = mount();
    m.hello();
    const region = document.createElement("div");
    const host = document.createElement("div");
    const frame = document.createElement("iframe");
    document.body.append(region, host, frame);
    createPageChange({ record, card: null, region, host, frame, sim: SIM, setAddress: () => undefined, unsavedRun: () => m.feature.unsavedEndedRun() });
    ev("SimulationStarted", STARTED);
    ev("SimulationEnded", ENDED);
    await settle();
    expect(q("page-change-why").textContent).toBe(PAGE_CHANGE_WORDS.unsavedRun);
    q("saved-runs-save-run").click();
    await settle();
    expect(q("page-change-why").textContent).toBe("");
  });
});

// ---- Plan 005, unit V7: the replay piece written by a save (K9, K11, K12) --------------------

const RUN_STATE = { time: 120.5, gridWidth: 2, gridHeight: 2, fireState: [2, 1, 0, 0], survivors: [0], burnedCellsInZone: { 0: 2 }, wind: { speed: 4, direction: 90 } };
const runRead = (ticks: number, seeds = { islandSeed: 11, runSeed: 22 }): ReplayRead => ({
  format: 1,
  ...seeds,
  config: { gridWidth: 2 },
  zones: [{ vegetation: 0, terrainType: 0, droughtLevel: 1 }],
  zoneIndex: [[0]],
  wind: { speed: 4, direction: 90 },
  sparks: [[1500, 2500]],
  speedIndex: 1,
  builtIslands: 3,
  inactiveIslands: [2],
  ticks,
  steps: Array.from({ length: ticks }, (_, i) => (i === 0 ? 1 : 16.6 + i / 3)),
  burned: Array.from({ length: ticks }, (_, i) => i + 1),
  inputs: ticks > 2 ? [{ kind: "helitack", tick: 2, x: 1, y: 2 }] : [],
  endedByRestart: false,
  state: { ...RUN_STATE, time: ticks * 10 },
});
const PARAMS = "preset=plainsTwoZone&helitackAvailable=false&showZoneLines";
const BUILD = "index.8ee9e8866f02e983b34d.js";
const UA = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36";
const SEEDED = { ...(STARTED as object), islandSeed: 11, runSeed: 22 };

describe("V7, pure: the replay piece and whether the item is reproducible", () => {
  it("frameParams is the frame's query exactly as written", () => {
    expect(frameParams(`/sim/wildfire-model/index.html?${PARAMS}`)).toBe(PARAMS);
    expect(frameParams("/sim/wildfire-model/index.html")).toBeNull();
    expect(frameParams(null)).toBeNull();
  });

  it("a full read gives a reproducible item whose piece holds the packed record, the parameters, the build, the digest and the engine", async () => {
    const run = runRead(4);
    const { piece, status } = await replayPieceOf({ ok: true, run }, SEEDED, PARAMS, BUILD, UA);
    expect(status).toEqual({ reproducible: true, reason: null });
    expect(piece).toMatchObject({ pieceFormat: 1, params: PARAMS, build: BUILD, engine: { family: "chromium", major: 131 }, ticks: 4, islandSeed: 11, runSeed: 22, inactiveIslands: [2] });
    expect(typeof piece!.steps).toBe("string");
    expect(unpackRun(piece!)!.steps).toEqual(run.steps);
    expect(piece!.digest).toBe(await digestOf(run.state));
    expect(isReplayPiece(piece)).toBe(true);
    expect("state" in piece!).toBe(false);
  });

  it("says the first reason K12 gives, and writes no piece", async () => {
    const reason = async (read: Parameters<typeof replayPieceOf>[0], started: unknown = SEEDED, params: string | null = PARAMS, build: string | null = BUILD) => {
      const r = await replayPieceOf(read, started, params, build, UA);
      expect(r.piece).toBeNull();
      return r.status.reason;
    };
    expect(await reason(null)).toBe(NOT_REPRODUCIBLE.noHook);
    expect(await reason({ ok: false, reason: "no-run-hook" })).toBe(NOT_REPRODUCIBLE.noHook);
    expect(await reason({ ok: false, reason: "unreachable" })).toBe(NOT_REPRODUCIBLE.noRecord);
    expect(await reason({ ok: true, run: null })).toBe(NOT_REPRODUCIBLE.noRecord);
    expect(await reason({ ok: true, run: runRead(4) }, { ...SEEDED, runSeed: 23 })).toBe(NOT_REPRODUCIBLE.otherRun);
    expect(await reason({ ok: true, run: runRead(4) }, STARTED)).toBe(NOT_REPRODUCIBLE.otherRun);
    expect(await reason({ ok: true, run: { ...runRead(4), steps: [1, 2, 3] } })).toBe(NOT_REPRODUCIBLE.steps);
    expect(await reason({ ok: true, run: { ...runRead(4), inputs: [{ kind: "helitack", tick: 5, x: 1, y: 1 }] } })).toBe(NOT_REPRODUCIBLE.inputs);
    expect(await reason({ ok: true, run: { ...runRead(4), inactiveIslands: [4] } })).toBe(NOT_REPRODUCIBLE.islands);
    expect(await reason({ ok: true, run: runRead(4) }, SEEDED, null)).toBe(NOT_REPRODUCIBLE.params);
    expect(await reason({ ok: true, run: runRead(4) }, SEEDED, PARAMS, null)).toBe(NOT_REPRODUCIBLE.build);
  });
});

describe("V7, mounted: a save writes the replay piece; a run saved while open is completed when it ends", () => {
  function mountWithRun(read: () => ReturnType<RunPort["read"]>) {
    const root = document.createElement("main");
    document.body.append(root);
    const frame = document.createElement("iframe");
    frame.setAttribute("src", `/sim/wildfire-model/index.html?${PARAMS}`);
    const host = { subscribeState: () => () => undefined, subscribeHello: () => () => undefined };
    const capture: CapturePort = { register: () => true, take: async () => ({ ok: true, picture: "data:image/jpeg;base64,P", width: 480, height: 318, differing: 0.6 }) };
    const debug: Record<string, any> = {};
    const reads: number[] = [];
    const run: RunPort = {
      read: () => (reads.push(1), read()),
      modelState: () => null,
      build: () => BUILD,
      replayer: () => null,
    };
    const ctx = { sim: SIM, surface: { root, thinking: root }, frame, host, debug } as unknown as FeatureContext;
    const content = createMemoryContent();
    mountSavedRuns(ctx, record, capture, { content, run });
    return { content, debug, reads };
  }

  it("saved while running: reproducible, the piece as far as the run had gone; completed to the end when it ends", async () => {
    let live = runRead(3);
    const m = mountWithRun(() => ({ ok: true, run: live }));
    const start = ev("SimulationStarted", SEEDED);
    await settle();
    q("saved-runs-save-run").click();
    await settle();
    const item = `run:s1:${start.seq}`;
    expect(savedOf(item)).toMatchObject({ reproducible: true, reason: null, pieces: ["picture", "replay"] });
    expect((await m.content.get(item, "replay"))!.value).toMatchObject({ ticks: 3 });
    // The run goes on and ends by itself: the piece is completed.
    live = runRead(9);
    ev("SimulationEnded", ENDED);
    await settle();
    const done = (await m.content.get(item, "replay"))!.value as { ticks: number; digest: string };
    expect(done.ticks).toBe(9);
    expect(done.digest).toBe(await digestOf(live.state));
    expect(m.debug.savedRuns.replayCompletions()).toEqual([{ item, from: 3, to: 9 }]);
  });

  it("a moment's piece is the run as it was at the pause; a record of another run is not reproducible", async () => {
    const m = mountWithRun(() => ({ ok: true, run: runRead(5) }));
    const start = ev("SimulationStarted", SEEDED);
    const stop = ev("SimulationStopped", STOPPED);
    await settle();
    q("saved-runs-save-moment").click();
    await settle();
    const moment = savedOf(`moment:s1:${start.seq}:${stop.seq}`);
    expect(moment).toMatchObject({ reproducible: true, pieces: ["picture", "replay"] });
    expect((await m.content.get(moment.item, "replay"))!.value).toMatchObject({ ticks: 5 });
    expect(m.reads.length).toBe(1);
  });

  it("when the simulation's record is of another run (its seeds are not the run's), the item is saved not reproducible, with no piece", async () => {
    const m = mountWithRun(() => ({ ok: true, run: runRead(5, { islandSeed: 11, runSeed: 99 }) }));
    const start = ev("SimulationStarted", SEEDED);
    await settle();
    q("saved-runs-save-run").click();
    await settle();
    const item = `run:s1:${start.seq}`;
    expect(savedOf(item)).toMatchObject({ reproducible: false, reason: NOT_REPRODUCIBLE.otherRun, pieces: ["picture"] });
    expect(await m.content.get(item, "replay")).toBeNull();
  });

  it("an item saved before V7 reads as not reproducible: saved before replay existed", () => {
    const start = ev("SimulationStarted", STARTED);
    const old = appendSaved(start.seq);
    expect(replayStatus(old, null)).toEqual({ reproducible: false, reason: "saved before replay existed" });
    expect(reproducibleWords(replayStatus(old, null))).toBe("not reproducible: saved before replay existed");
  });
});
