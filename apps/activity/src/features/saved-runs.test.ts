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
import type { EvidenceEntry, SavedEntry, SimPage, SimRunPhase } from "@hazbot/contracts";
import type { CaptureResult, StateReport } from "@hazbot/sim-host";
import { beforeEach, describe, expect, it } from "vitest";
import { createMemoryContent, type ContentStore } from "../evidence/content";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { phaseFromRecord, shelf } from "../evidence/saved";
import type { EvidenceStore } from "../evidence/store";
import { RUNGS, rungQuery } from "../rungs/rungs";
import { wildfireRunLifecycle, wildfireRunPhases } from "../sims/wildfire-model/run-lifecycle";
import type { FeatureContext } from "../main";
import { PAGE_CHANGE_WORDS, createPageChange, pageChangeWhy } from "./page-change";
import {
  SAVED_RUNS_WORDS as W,
  cardModel,
  graphFromOutcome,
  graphFromState,
  mountSavedRuns,
  offerOf,
  outcomeOf,
  runEndOf,
  unsavedEndedRun,
  type CardContext,
  type CapturePort,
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
      title: "Run started 10:42",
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
    expect(m).toMatchObject({ itemKind: "moment", status: "moment", kindLabel: W.moment, title: "Moment in run started 10:42", burned: "Burned 150 acres by the pause", graph: { endHour: 3 } });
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
function mount(content: ContentStore = createMemoryContent()): Mounted {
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
  const feature = mountSavedRuns(ctx, record, capture, { content })!;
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
