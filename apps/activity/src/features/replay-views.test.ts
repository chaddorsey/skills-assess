// @vitest-environment jsdom
// Plan 019, unit N3: the replay is the simulation, with its own tabs to flip.
// Here, in jsdom with fakes: the display state each simulation's member keeps
// with a saved run (equal to the page's own parameters, for one flood and one
// wildfire page); the shelf storing it on the `replay` piece at the save and
// keeping it when the piece is completed; the viewer's replay frame (replay
// mode on and usable with the member's replay view, inert without); and the
// viewer's dialog existing only while it is open. The patches' own Jest tests
// (wildfire `src/models/replay-view.test.ts`, flood the same and
// `src/components/replay-mode.test.tsx`) cover the replay instances; the
// browser run is e2e/replay-views.spec.ts.
import type { EvidenceEntry, ReplayRead, SavedEntry, SimPage } from "@hazbot/contracts";
import type { CaptureResult, DriveOptions, DriveResult, Replayer } from "@hazbot/sim-host";
import { FLOOD_CELL_VALUES, FLOOD_RUN_HOOK_FORMAT, type FloodRunRead } from "@hazbot/sim-host/sims/flooding-model";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMemoryContent } from "../evidence/content";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import type { EvidenceStore } from "../evidence/store";
import { RUNGS } from "../rungs/rungs";
import { REPLAY_FRAME_TESTID } from "../sim-frame";
import { FLOOD_PAGES, floodAdapter } from "../sims/flooding-model/adapter";
import { FLOOD_TABS, floodDisplay, floodReplayView } from "../sims/flooding-model/replay-view";
import { floodRunRecord } from "../sims/flooding-model/run-record";
import { wildfireDisplay, wildfireReplayView } from "../sims/wildfire-model/replay-view";
import { wildfireRunRecord } from "../sims/wildfire-model/run-record";
import type { FeatureContext } from "../main";
import { createReplayViewer, type RunPort as ViewerRunPort } from "./replay";
import { displayOf, mountSavedRuns, replayPieceOf, withDisplay, type CapturePort, type RunPort } from "./saved-runs";
import type { RunDisplayState } from "./run-record";

// A page's parameters as the simulation reads its URL (upstream `getUrlConfig`: "true"/"false" are booleans, "[a,b]"
// a list, a number a number, anything else the text).
const asSimReads = (params: { readonly [key: string]: string }): { [key: string]: unknown } => {
  const out: { [key: string]: unknown } = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === "true" || v === "") out[k] = true;
    else if (v === "false") out[k] = false;
    else if (/^\[.*\]$/.test(v)) out[k] = v === "[]" ? [] : v.slice(1, -1).split(",");
    else if (!Number.isNaN(Number(v))) out[k] = Number(v);
    else out[k] = v;
  }
  return out;
};

// ---- the display state equals the page's parameters ---------------------------------------------

describe("the display state a member keeps with a saved run (the owner: what was visible and not)", () => {
  it("flood: a page with tabs=[maps,graph] and no levees (A1P7): its tabs shown, the three gauges hidden, the open tab named", () => {
    const page = FLOOD_PAGES.find((p) => p.id === "a1p7")!;
    expect(page.params).toMatchObject({ tabs: "[maps,graph]", maxLevees: "0", extremeRain: "false", veryLongStorm: "false", activeTab: "graph" });
    const config = asSimReads(page.params);
    const d = floodReplayView.display({ config } as unknown as FloodRunRead, { tab: "graph" })!;
    expect(d).toEqual({
      format: 1,
      tabs: { shown: ["maps", "graph"], hidden: ["gauge1", "gauge2", "gauge3"] },
      controls: { shown: ["time-period-buttons"], unavailable: [], hidden: ["levees", "extreme-rain", "very-long-storm", "street-map", "topo-map", "permeability-map"] },
      open: "graph",
      settings: {
        tabs: ["maps", "graph"],
        activeTab: "graph",
        maxLevees: 0,
        extremeRain: false,
        veryLongStorm: false,
        timePeriodButtons: true,
        mapType: "topo",
        streetTexture: false,
        topoTexture: false,
        permeabilityTexture: false,
      },
    });
    // Every flood page: the tabs shown are exactly the page's `tabs`, in the simulation's order; the rest are hidden.
    for (const p of FLOOD_PAGES) {
      const tabs = (asSimReads(p.params).tabs as string[] | undefined) ?? [...FLOOD_TABS];
      const s = floodDisplay(asSimReads(p.params), null);
      expect(s.tabs.shown, p.id).toEqual(FLOOD_TABS.filter((t) => tabs.includes(t)));
      expect([...s.tabs.shown, ...s.tabs.hidden].sort(), p.id).toEqual([...FLOOD_TABS].sort());
      expect(s.open, p.id).toBeNull();
    }
  });

  it("wildfire: a page with fire lines and helitack off (A2P3): both unavailable, burn index and the setup choices hidden", () => {
    const rung = RUNGS.find((r) => r.id === "a2p3")!;
    expect(rung.params).toMatchObject({ helitackAvailable: "false", fireLineAvailable: "false", showBurnIndex: "false", severeDroughtAvailable: "false", forestWithSuppressionAvailable: "false" });
    const config = asSimReads(rung.params as { [key: string]: string });
    const d = wildfireReplayView.display({ config } as unknown as ReplayRead, { tab: "graph" })!;
    expect(d).toEqual({
      format: 1,
      tabs: { shown: ["graph"], hidden: [] },
      controls: { shown: ["drought-level"], unavailable: ["fireline", "helitack"], hidden: ["burn-index", "severe-drought", "forest-with-suppression"] },
      open: "graph",
      settings: {
        fireLineAvailable: false,
        helitackAvailable: false,
        showBurnIndex: false,
        severeDroughtAvailable: false,
        forestWithSuppressionAvailable: false,
        droughtIndexLocked: false,
        showVegetationKey: false,
      },
    });
    // Every wildfire page: each availability flag the page sets is the display state's.
    for (const r of RUNGS) {
      const c = asSimReads(r.params as { [key: string]: string });
      const s = wildfireDisplay(c, null);
      for (const [flag, id] of [["fireLineAvailable", "fireline"], ["helitackAvailable", "helitack"]] as const) {
        if (c[flag] === false) expect(s.controls.unavailable, `${r.id} ${flag}`).toContain(id);
        if (c[flag] === true || c[flag] === undefined) expect(s.controls.shown, `${r.id} ${flag}`).toContain(id);
      }
      expect(s.open).toBeNull();
    }
  });

  it("a member without a replay view, or a read without a run, keeps none", () => {
    const { replayView: _v, ...bare } = floodRunRecord;
    expect(displayOf(bare, { ok: true, run: { config: {} } as never }, null)).toBeNull();
    expect(displayOf(floodRunRecord, { ok: true, run: null }, null)).toBeNull();
    expect(displayOf(floodRunRecord, null, null)).toBeNull();
    expect(displayOf({ ...floodRunRecord, replayView: { ...floodReplayView, display: () => { throw new Error("x"); } } }, { ok: true, run: { config: {} } as never }, null)).toBeNull();
    const piece = { pieceFormat: 1, ticks: 3 } as never;
    expect(withDisplay(piece, null)).toBe(piece);
  });

  it("the members' lists: viewing controls and run-changing controls, by selector, none in both", () => {
    for (const v of [floodReplayView, wildfireReplayView]) {
      const ids = [...v.viewing, ...v.runChanging].map((c) => c.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const c of [...v.viewing, ...v.runChanging]) expect(() => document.querySelector(c.selector)).not.toThrow();
    }
    expect(floodReplayView.viewing.map((c) => c.id)).toEqual(["maps-tab", "graph-tab", "gauge-1-tab", "gauge-2-tab", "gauge-3-tab", "zoom-in", "zoom-out", "reset-camera"]);
    expect(wildfireReplayView.viewing.map((c) => c.id)).toEqual(["graph-tab", "vegetation-key"]);
    expect(floodReplayView.query("a=1")).toBe("a=1&replayMode=true");
    expect(wildfireReplayView.query("a=1&runSeed=2")).toBe("a=1&runSeed=2&replayMode=true");
  });
});

// ---- the shelf keeps it on the replay piece ------------------------------------------------------

const STARTED = { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] };
const PARAMS = "permeabilityValues=[0.001,0.002,0.0008]&maxLevees=0&tabs=[maps,graph]&preset=past";
const CONFIG = { gridWidth: 2, timeStep: 5, speedMult: 2, modelTimeToHours: 0.05, preset: "past", timePeriod: "past", ...asSimReads({ maxLevees: "0", tabs: "[maps,graph]" }) };
const BUILD = "index.70daa34128dc1bb8da68.js";
const floodRead = (ticks: number): FloodRunRead => ({
  format: FLOOD_RUN_HOOK_FORMAT,
  config: CONFIG,
  timePeriod: "past",
  rainIntensity: 2,
  rainDurationInDays: 3,
  initialRiverStage: 0.5,
  levees: [],
  started: STARTED,
  startTime: 0,
  startHash: "00112233445566ff",
  ticks,
  times: Array.from({ length: ticks }, (_, i) => (i + 1) * 10),
  water: Array.from({ length: ticks }, (_, i) => i * 0.5),
  inputs: [],
  endedByRestart: false,
  state: {
    format: FLOOD_RUN_HOOK_FORMAT,
    time: ticks * 10,
    gridWidth: 2,
    gridHeight: 2,
    cells: Float64Array.from({ length: 4 * FLOOD_CELL_VALUES }, (_, i) => i + ticks),
    waterSaturationIncrement: 0.0075,
    rainIntensity: 2,
    rainDurationInDays: 3,
    initialRiverStage: 0.5,
  },
});

let clock = 1_000;
let record: EvidenceRecord;
const ev = (name: string, data: unknown = {}) => record.appendStreamEvent({ name, data, at: clock })!;
const settle = async (): Promise<void> => {
  for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0));
};
const q = (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLElement;

describe("the shelf keeps the display state on the replay piece (flood)", () => {
  beforeEach(() => {
    document.body.replaceChildren();
    clock = 1_000;
    const store: EvidenceStore = { persisted: true, load: () => [], append: () => undefined };
    record = createRecord({ store, now: () => (clock += 1000), sessionId: "s1" });
    record.setRung("a2p1");
  });

  it("read at the save (the open tab then), kept when Restart completes the piece; the saved entry and its pieces are as before", async () => {
    let live = floodRead(4);
    let tab: string | null = "graph";
    const root = document.createElement("main");
    document.body.append(root);
    const frame = document.createElement("iframe");
    frame.setAttribute("src", `/sim/flooding-model/index.html?${PARAMS}`);
    const host = { subscribeState: () => () => undefined, subscribeHello: () => () => undefined };
    const capture: CapturePort = { register: () => true, take: async (): Promise<CaptureResult> => ({ ok: true, picture: "data:image/jpeg;base64,F", width: 480, height: 318, differing: 0.6 }) };
    const run: RunPort = { read: () => ({ ok: true, run: live }), modelState: () => null, build: () => BUILD, view: () => ({ tab }), replayer: () => null };
    const sim = { ...floodAdapter, pages: { list: FLOOD_PAGES as readonly SimPage[], query: floodAdapter.pages.query } };
    const ctx = { sim, surface: { root, thinking: root }, frame, host, debug: {} } as unknown as FeatureContext;
    const content = createMemoryContent("flooding-model");
    mountSavedRuns(ctx, record, capture, { content, run });
    const start = ev("SimulationStarted", STARTED);
    ev("SimulationStopped", { outcome: { floodAreaAcres: 12 } });
    await settle();
    q("saved-runs-save-run").click();
    await settle();
    const item = `run:s1:${start.seq}`;
    const saved = record.entries().find((e): e is SavedEntry => e.kind === "saved" && e.item === item)!;
    expect(saved).toMatchObject({ reproducible: true, reason: null, pieces: ["picture", "replay"] });
    expect(Object.keys(saved)).not.toContain("display");
    const expected = floodDisplay(CONFIG, { tab: "graph" });
    expect(expected.tabs).toEqual({ shown: ["maps", "graph"], hidden: ["gauge1", "gauge2", "gauge3"] });
    const piece = (await content.get(item, "replay"))!.value as { display: RunDisplayState };
    expect(piece.display).toEqual(expected);
    // The rest of the piece is the member's own, unchanged, with `display` last.
    const plain = (await replayPieceOf({ ok: true, run: floodRead(4) }, STARTED, PARAMS, BUILD, navigator.userAgent, floodRunRecord)).piece!;
    expect(piece).toEqual({ ...plain, display: expected });
    expect(Object.keys(piece).at(-1)).toBe("display");
    // Restart completes the piece; the display state stays the save's although the open tab changed since.
    tab = "maps";
    live = { ...floodRead(9), endedByRestart: true };
    ev("SimulationEnded", { reason: "SimulationRestarted" });
    ev("SimulationRestarted");
    await settle();
    const completed = (await content.get(item, "replay"))!.value as { ticks: number; display: RunDisplayState };
    expect(completed.ticks).toBe(9);
    expect(completed.display).toEqual(expected);
    // The display state is in no entry of the record.
    expect(JSON.stringify(record.entries())).not.toContain("display");
  });
});

// ---- the viewer: its frame and its dialog --------------------------------------------------------

const UA = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36";

function fakeRun(): { run: ViewerRunPort; frames: HTMLIFrameElement[] } {
  let ticks = 0;
  const frames: HTMLIFrameElement[] = [];
  const replayer: Replayer = {
    ready: () => true,
    load: async () => {
      ticks = 0;
      return null;
    },
    advanceTo: async (to: number, _o: DriveOptions = {}): Promise<DriveResult> => {
      ticks = to;
      return { ok: true, progress: { ticks, firstDifference: null }, reason: null, slices: 1, computeMs: 0, longestSliceMs: 0 };
    },
    modelState: () => null,
    read: () => null,
  };
  return {
    frames,
    run: {
      read: () => ({ ok: true as const, run: null }),
      modelState: () => null,
      build: () => BUILD,
      replayer: (frame: HTMLIFrameElement) => {
        frames.push(frame);
        return replayer;
      },
    },
  };
}

async function floodItem() {
  const { piece } = await replayPieceOf({ ok: true, run: floodRead(6) }, STARTED, PARAMS, BUILD, UA, floodRunRecord);
  const content = createMemoryContent("flooding-model");
  const item = "run:s:3";
  await content.put(item, "replay", piece!);
  const saved = { seq: 9, at: 0, rung: "a2p1", kind: "saved", item, itemKind: "run", sessionId: "s", startedSeq: 3, pausedSeq: null, page: "a2p1", pieces: ["replay"], reproducible: true, reason: null, assistance: "unaided", supportSeq: null } as SavedEntry;
  const entries: EvidenceEntry[] = [];
  const rec = {
    entries: () => entries,
    append: (d: unknown) => {
      const e = { seq: entries.length + 100, at: Date.now(), rung: "a2p1", ...(d as object) } as EvidenceEntry;
      entries.push(e);
      return e;
    },
  };
  return { saved, content, rec, entries };
}

describe("the viewer (N3)", () => {
  afterEach(() => document.body.replaceChildren());

  it("has no dialog in the page until it opens, and none once it closes (as the resource view)", async () => {
    const s = await floodItem();
    const f = fakeRun();
    const v = createReplayViewer({ record: s.rec, content: s.content, run: f.run, simKey: "flooding-model", member: floodRunRecord, userAgent: UA });
    expect(document.querySelectorAll("dialog")).toHaveLength(0);
    expect(await v.open(s.saved, "Run 1")).toBe(true);
    expect(document.querySelectorAll("dialog.replay-viewer")).toHaveLength(1);
    v.close();
    expect(document.querySelectorAll("dialog")).toHaveLength(0);
    // Opened again: one new dialog, its controls working.
    expect(await v.open(s.saved, "Run 1")).toBe(true);
    expect(document.querySelectorAll("dialog")).toHaveLength(1);
    v.dispose();
    expect(document.querySelectorAll("dialog")).toHaveLength(0);
    expect(s.entries.map((e) => (e as { op: string }).op)).toEqual(["opened", "closed", "opened", "closed"]);
  });

  it("with the member's replay view the frame loads in replay mode and takes the student's clicks; without one it is inert", async () => {
    const s = await floodItem();
    const f = fakeRun();
    const v = createReplayViewer({ record: s.rec, content: s.content, run: f.run, simKey: "flooding-model", member: floodRunRecord, userAgent: UA });
    expect(await v.open(s.saved, "Run 1")).toBe(true);
    const frame = document.querySelector<HTMLIFrameElement>(`[data-testid="${REPLAY_FRAME_TESTID}"]`)!;
    expect(frame.getAttribute("src")).toBe(`/sim/flooding-model/index.html?${PARAMS}&replayMode=true`);
    expect(frame.inert === true || frame.hasAttribute("inert")).toBe(false);
    expect(frame.hasAttribute("tabindex")).toBe(false);
    expect(frame.dataset.interactive).toBe("true");
    v.close();

    const { replayView: _v, ...bare } = floodRunRecord;
    const w = createReplayViewer({ record: s.rec, content: s.content, run: f.run, simKey: "flooding-model", member: bare, userAgent: UA });
    expect(await w.open(s.saved, "Run 1")).toBe(true);
    const inert = document.querySelector<HTMLIFrameElement>(`[data-testid="${REPLAY_FRAME_TESTID}"]`)!;
    expect(inert.getAttribute("src")).toBe(`/sim/flooding-model/index.html?${PARAMS}`);
    expect(inert.inert).toBe(true);
    expect(inert.tabIndex).toBe(-1);
    w.close();
    // Wildfire's member has one too.
    expect(wildfireRunRecord.replayView).toBe(wildfireReplayView);
    expect(floodRunRecord.replayView).toBe(floodReplayView);
  });
});
