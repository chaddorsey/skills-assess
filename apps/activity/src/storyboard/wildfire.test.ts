// @vitest-environment jsdom
// Plan 025, unit SB-W (docs/completion/025-SBW.md): the storyboard on wildfire. Wildfire has no run-card face, so its
// chips and stats come from its views provider (storyboard/views.ts `wildfireChips`, `wildfireStats`), through the
// provider's optional `chips` and `stats` (storyboard/sources.ts `StoryViewsProvider`). Then the mount as main.ts
// builds it on a wildfire page: with storyboard=1 the storyboard and the shelf's "Add to storyboard"; without it the
// page is byte-identical and nothing of the storyboard is loaded.
import type { EvidenceEntry, SavedEntry, SimPage } from "@hazbot/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryContent } from "../evidence/content";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import type { RunCardFace } from "../evidence/run-card-face";
import type { DebugHandle, FeatureContext } from "../main";
import { mountSavedRuns, type CapturePort } from "../features/saved-runs";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { mountLiveStoryboard } from "./live";
import { createStorySources, SOURCE_WORDS, type StoryCardFacts, type StoryViewsInput, type StoryViewsProvider } from "./sources";
import { loadStoryboard, storyboardOn } from "./switch";
import { WILDFIRE_PICTURE_CROP, WILDFIRE_STORY_DRAFT_WORDS, WILDFIRE_STORY_WORDS, stoppedGrowingHour, wildfireChips, wildfireStats, wildfireStoryViews } from "./views";
import { activePage, insertBlock } from "./store";
import { storyWord } from "./words";
import type { ArtifactBlock, DrawerItem } from "./types";

afterEach(() => {
  document.body.innerHTML = "";
  document.head.innerHTML = "";
  localStorage.clear();
});

const word = (id: string): string => SOURCE_WORDS[id] ?? id;
// As a2p4's run looked live (2026-12-10): two plains zones, no wind, two sparks; the end entry's outcome as logged.
const START = {
  zones: [
    { vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" },
    { vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" },
  ],
  wind: { speed: 0, direction: 0, scaleFactor: 0.2 },
  sparks: [
    { x: 0.24, y: 0.42, zoneIdx: 0 },
    { x: 0.78, y: 0.42, zoneIdx: 1 },
  ],
};
const END = {
  reason: "ByItself",
  outcome: {
    durationMinutes: 4029.8104,
    durationHours: 67.1635,
    zones: [
      { zoneIndex: 0, burnPercentage: 4.7366, burnedAcres: 5262.8558, burnRates: [0.0114, 0.2, 0.3757, 0.1], maxBurnRate: 0.3757, timeOfMaxBurnRate: 53 },
      { zoneIndex: 1, burnPercentage: 5.0105, burnedAcres: 5475.2066, burnRates: [0.0116, 0.4051, 0.2], maxBurnRate: 0.4051, timeOfMaxBurnRate: 51 },
    ],
    towns: [],
  },
};
const SETUP = ["Zone 1: Plains, Shrub, Mild Drought", "Zone 2: Plains, Shrub, Mild Drought", "Wind 0 mph"];
const card = (over: Partial<StoryCardFacts> = {}): StoryCardFacts => ({ setup: SETUP, outcome: "Burned 10,738 acres", status: "finished", startData: START, endData: END, ...over });

describe("SB-W wildfire chips and stats (pure)", () => {
  it("chips: the saved-run card's setup lines, then the number of sparks", () => {
    expect(wildfireChips(card(), word)).toEqual([
      { id: "zone-1", text: "Zone 1: Plains, Shrub, Mild Drought" },
      { id: "zone-2", text: "Zone 2: Plains, Shrub, Mild Drought" },
      { id: "wind", text: "Wind 0 mph" },
      { id: "sparks", text: "Sparks: 2" },
    ]);
    expect(wildfireChips(card({ startData: null }), word).map((c) => c.id)).toEqual(["zone-1", "zone-2", "wind"]);
  });

  // Plan 025, round 6, WF-peak (unit SB-H; named edit, was "fastest at hour 53" and "fastest at hour 51", the
  // `timeOfMaxBurnRate`): the hour each zone's fire stopped growing, from its `burnRates` ([.., 0.1] ends at hour 4;
  // [.., 0.2] at hour 3).
  it("stats: the settings, the card's outcome, per zone the acres and the hour it stopped growing, the run's length", () => {
    expect(wildfireStats(card(), null, word)).toEqual([
      { label: "Zone 1", value: "Plains, Shrub, Mild Drought" },
      { label: "Zone 2", value: "Plains, Shrub, Mild Drought" },
      { label: "Wind 0 mph", value: "" },
      { label: "Sparks", value: "2" },
      { label: "Burned 10,738 acres", value: "" },
      { label: "Zone 1", value: "Burned 5,263 acres, stopped growing at hour 4" },
      { label: "Zone 2", value: "Burned 5,475 acres, stopped growing at hour 3" },
      { label: "Length", value: "67 hours" },
    ]);
  });

  // SB-H (named edit; was "..., fastest at hour 53" and "..., fastest at hour 51"): a run stopped early and a moment
  // were cut, so their fire never stopped by itself: no "stopped growing" part.
  it("a run stopped early and a moment say so in the card's own outcome words; a running one has its settings only", () => {
    expect(wildfireStats(card({ status: "stopped-early" }), null, word).find((s) => s.label === "Zone 1" && s.value.startsWith("Burned"))!.value).toBe("Burned 5,263 acres before it stopped");
    expect(wildfireStats(card({ status: "moment" }), null, word).find((s) => s.label === "Zone 2" && s.value.startsWith("Burned"))!.value).toBe("Burned 5,475 acres by the pause");
    expect(wildfireStats(card({ status: "running", outcome: "", endData: null }), null, word).map((s) => s.label)).toEqual(["Zone 1", "Zone 2", "Wind 0 mph", "Sparks"]);
  });

  it("no stopped hour when nothing burned (SB-H; was: no fastest hour); the graph's last hour when the outcome has no duration", () => {
    const zones = [{ zoneIndex: 0, burnedAcres: 0, maxBurnRate: 0, timeOfMaxBurnRate: 0 }];
    const s = wildfireStats(card({ endData: { outcome: { zones } } }), { zones: [[[0, 0], [12, 0]]], endHour: 12 }, word);
    expect(s.slice(-2)).toEqual([
      { label: "Zone 1", value: "Burned 0 acres" },
      { label: "Length", value: "12 hours" },
    ]);
  });

  it("the draft words are defaults: a word function that knows them wins", () => {
    expect(Object.keys(WILDFIRE_STORY_WORDS).every((k) => k.startsWith("W-SB-wf-"))).toBe(true);
    const own = (id: string): string => (id === "W-SB-wf-sparks" ? "Fires started" : word(id));
    expect(wildfireChips(card(), own).at(-1)!.text).toBe("Fires started: 2");
  });

  // Unit SB-G after the merge (added): W-SB-wf-* were DRAFT rows of the wording store then; without drafts=1 the chip
  // and stats that need them were left out, and with drafts=1 they showed marked [draft].
  // Plan 025, round 6, unit SB-H (named edit; was: without drafts=1 no sparks chip, fastest hour or length; with it
  // "Sparks [draft]: 2" and "Length [draft]" | "67 hours [draft]"): the four are approved as drafted, so they show
  // unmarked with or without drafts=1.
  // SB-H: the four approved words show unmarked either way; the WF-peak part needs the DRAFT W-SB-wf-stopped, so it
  // is left out without drafts=1 and marked [draft] with it.
  // Plan 025, "Owner's answers after round 6", unit SB-I (named edit; was: without drafts=1 a zone's bare acres, with
  // it "..., stopped growing [draft] at hour 4"): W-SB-wf-stopped is approved, so the stopped hour shows unmarked
  // with or without drafts=1.
  it("with the store's words: the sparks chip, the length and the stopped hour show unmarked (after round 6)", () => {
    for (const search of ["?page=a2p4", "?page=a2p4&drafts=1"]) {
      const w = storyWord(search);
      expect(wildfireChips(card(), w).at(-1)!.text, search).toBe("Sparks: 2");
      expect(wildfireStats(card(), null, w).at(-1), search).toEqual({ label: "Length", value: "67 hours" });
    }
    for (const search of ["?page=a2p4", "?page=a2p4&drafts=1"]) {
      const s = wildfireStats(card(), null, storyWord(search));
      expect(s.filter((x) => x.label.startsWith("Zone") && x.value.startsWith("Burned")), search).toEqual([
        { label: "Zone 1", value: "Burned 5,263 acres, stopped growing at hour 4" },
        { label: "Zone 2", value: "Burned 5,475 acres, stopped growing at hour 3" },
      ]);
      for (const x of s) expect(`${x.label} ${x.value}`, search).not.toMatch(/W-SB|\{h\}|\[draft\]|fastest/);
    }
  });

  it("stoppedGrowingHour: the first hour after which the area does not increase again; only for a run that ended by itself", () => {
    expect(WILDFIRE_STORY_DRAFT_WORDS).toEqual({ "W-SB-wf-stopped": "stopped growing" });
    expect(stoppedGrowingHour([0.1, 0.2, 0.3], "finished")).toBe(3);
    expect(stoppedGrowingHour([0.1, 0.2, 0, 0, 0], "finished")).toBe(2);
    // It grew again after a pause in growth: the later stop counts.
    expect(stoppedGrowingHour([0.1, 0, 0, 0.2, 0, 0], "finished")).toBe(4);
    // Never grew, or no rates.
    expect(stoppedGrowingHour([0, 0, 0], "finished")).toBeNull();
    expect(stoppedGrowingHour([], "finished")).toBeNull();
    expect(stoppedGrowingHour(undefined, "finished")).toBeNull();
    // A run that never stopped by itself: cut (stopped early), a pause, still open.
    for (const status of ["stopped-early", "moment", "running"] as const) expect(stoppedGrowingHour([0.1, 0, 0], status), status).toBeNull();
  });

  it("the provider returns them with its views when given the card; none without; pictures cropped to the terrain", () => {
    const saved = { item: "run:s:3", itemKind: "run" } as SavedEntry;
    const input = (over: Partial<StoryViewsInput> = {}): StoryViewsInput => ({ saved, facts: null, pictures: { peak: null, end: "data:END", moments: [{ step: 4, src: "data:M4" }] }, finished: true, faceWord: null, word, ...over });
    const r = wildfireStoryViews(input({ card: card() }));
    expect(r.chips!.map((c) => c.id)).toEqual(["zone-1", "zone-2", "wind", "sparks"]);
    expect(r.stats!.length).toBe(8);
    const bare = wildfireStoryViews(input());
    expect(bare.chips).toBeUndefined();
    expect(bare.stats).toBeUndefined();
    for (const v of r.views) {
      const host = document.createElement("div");
      v.render(host);
      // jsdom shortens the inset ("6% 12% 6%" to "6% 12%"), as browsers do.
      expect(host.querySelector("img")!.style.getPropertyValue("object-view-box")).toBe(WILDFIRE_PICTURE_CROP.replace(" 12% 6%)", " 12%)"));
    }
  });
});

// ---- the sources over a wildfire record ---------------------------------------------------------------------------

const entry = (seq: number, e: Record<string, unknown>): EvidenceEntry => ({ seq, at: 1_000 + seq, rung: "a2p4", ...e }) as unknown as EvidenceEntry;
const RECORD: EvidenceEntry[] = [
  entry(1, { rung: null, kind: "session", sessionId: "s1", persisted: true }),
  entry(2, { kind: "rung", enteredRung: "a2p4" }),
  entry(3, { kind: "student-event", name: "SimulationStarted", data: START, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null }),
  entry(4, { kind: "student-event", name: "SimulationEnded", data: END, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null }),
  entry(5, { kind: "saved", item: "run:s1:3", itemKind: "run", sessionId: "s1", startedSeq: 3, pausedSeq: null, page: "a2p4", pieces: ["picture"], reproducible: false, reason: "test", assistance: "unaided", supportSeq: null }),
];
const sourcesOver = (views: StoryViewsProvider, sim: Parameters<typeof createStorySources>[0]["sim"] = wildfireAdapter as never) =>
  createStorySources({ record: { entries: () => RECORD, subscribe: () => () => undefined }, sim, page: "a2p4", search: "", views, word });

describe("SB-W the provider's chips and stats through the sources", () => {
  it("wildfire: the run's chips and stats come from its provider (no face)", () => {
    const run = sourcesOver(wildfireStoryViews).run("run:s1:3")!;
    expect(run.label).toMatch(/^Run 1/);
    expect(run.chips.map((c) => c.text)).toEqual([...SETUP, "Sparks: 2"]);
    // SB-H (named edit; was "..., fastest at hour 51"): WF-peak.
    expect(run.stats.map((s) => `${s.label}|${s.value}`)).toContain("Zone 2|Burned 5,475 acres, stopped growing at hour 3");
    expect(run.views.map((v) => v.id)).toEqual(["graph:burned"]);
    expect(run.timeline).toEqual({ steps: 4, unit: "Hour" });
  });

  it("the provider is handed the card's facts: its setup and outcome words, status, start and end data", () => {
    let seen: StoryCardFacts | undefined;
    sourcesOver((i) => ((seen = i.card), { views: [] })).run("run:s1:3");
    expect(seen).toEqual({ setup: SETUP, outcome: "Burned 10,738 acres", status: "finished", startData: START, endData: END });
  });

  it("a provider that gives none: no chips, no stats (as before SB-W)", () => {
    const run = sourcesOver(() => ({ views: [] })).run("run:s1:3")!;
    expect(run.chips).toEqual([]);
    expect(run.stats).toEqual([]);
  });

  it("with a run-card face, the face's chips and stats win over the provider's", () => {
    const face: RunCardFace = { wordIds: [], sorts: [], filters: [], facts: () => ({ graphs: [], chips: [{ id: "rain", text: "Rain: heavy" }], sort: {}, filter: {} }) };
    const sim = { ...wildfireAdapter, runRecord: { ...wildfireAdapter.runRecord!, card: { ...wildfireAdapter.runRecord!.card, face } } };
    const run = sourcesOver(() => ({ views: [], chips: [{ id: "x", text: "X" }], stats: [{ label: "X", value: "" }] }), sim as never).run("run:s1:3")!;
    expect(run.chips).toEqual([{ id: "rain", text: "Rain: heavy" }]);
    expect(run.stats).toEqual([{ label: "Rain", value: "heavy" }]);
  });
});

// ---- the mount on a wildfire page, as main.ts builds it -----------------------------------------------------------

const capture: CapturePort = { register: () => true, take: async () => ({ ok: true, picture: "data:image/jpeg;base64,SHOT", width: 480, height: 330, differing: 0.6 }) as never };

// main.ts: `storyAdd` (the shelf's "Add to storyboard", only with the switch), the shelf, then `loadStoryboard` with
// wildfire's views provider. `before`: the shelf as it was before plan 025 (no option at all).
async function wildfirePage(search: string, o: { before?: boolean } = {}) {
  document.head.innerHTML = '<meta charset="utf-8"><style id="page">.x{}</style>';
  document.body.innerHTML = '<main id="app" class="surface" data-testid="surface"><div class="surface-home" data-testid="hazbot-home"></div><div class="surface-sim" data-testid="sim-slot"><iframe data-testid="sim-frame"></iframe></div><div class="surface-thinking" data-testid="thinking-region"></div></main>';
  const root = document.querySelector<HTMLElement>("main")!;
  const thinking = document.querySelector<HTMLElement>(".surface-thinking")!;
  // The simulation said hello (the shelf's phase leaves its start-up state at a hello).
  const host = { subscribeState: () => () => undefined, subscribeHello: (fn: () => void) => (fn(), () => undefined) };
  const debug = { events: () => [], messages: () => [], state: () => null } as unknown as DebugHandle;
  const sim = { ...wildfireAdapter, pages: { list: wildfireAdapter.pages.list as readonly SimPage[], query: wildfireAdapter.pages.query } };
  const ctx = { sim, surface: { root, thinking, rectOf: () => null }, frame: document.createElement("iframe"), host, debug } as unknown as FeatureContext;
  // A store that persists (a save into a store that does not is refused).
  const record = createRecord({ store: { ...createMemoryStore([], "wildfire-model"), persisted: true }, now: () => 1_000, sessionId: "s1" });
  record.setRung("a2p4");
  const content = createMemoryContent("wildfire-model");
  const run = (): void => {
    record.appendStreamEvent({ name: "SimulationStarted", data: START, at: 1_000 });
    record.appendStreamEvent({ name: "SimulationEnded", data: END, at: 2_000 });
  };
  if (o.before) {
    mountSavedRuns(ctx, record, capture, { run: undefined, content, search });
    run();
    return { debug, record, loaded: false };
  }
  let mount: ReturnType<typeof mountLiveStoryboard> | null = null;
  const storyAdd = storyboardOn(search) ? { addToStoryboard: (item: DrawerItem) => mount?.addToDrawer(item) } : {};
  const shelf = mountSavedRuns(ctx, record, capture, { run: undefined, content, search, ...storyAdd });
  run();
  const loader = vi.fn(async () => ({ mountLiveStoryboard, wildfireStoryViews }));
  const loading = loadStoryboard(search, loader);
  if (loading) {
    const m = await loading;
    mount = m.mountLiveStoryboard({ search, curriculum: wildfireAdapter.curriculum!.id, record, sim, page: "a2p4", shelf: shelf?.story ?? null, views: m.wildfireStoryViews, debug: debug as never });
  }
  return { debug, record, loaded: loader.mock.calls.length > 0, mount };
}
const settle = async (): Promise<void> => {
  for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0));
};

describe("SB-W the storyboard on a wildfire page", () => {
  for (const search of ["?sim=wildfire-model&page=a2p4&engine=causal", "?page=a2p4&engine=causal&notebook=1&drafts=1", "?page=a2p4&storyboard=0", "?page=a2p4&storyboard=true"]) {
    it(`"${search}": nothing of the storyboard is loaded; the page is byte-identical`, async () => {
      const old = await wildfirePage(search, { before: true });
      const bytes = document.documentElement.outerHTML;
      const keys = Object.keys(old.debug).sort();
      const now = await wildfirePage(search);
      expect(now.loaded).toBe(false);
      expect(document.documentElement.outerHTML).toBe(bytes);
      expect(Object.keys(now.debug).sort()).toEqual(keys);
      expect(document.querySelector(".sb-toggle")).toBeNull();
      expect(document.querySelector('[data-testid="story-add"]')).toBeNull();
    });
  }

  it("with storyboard=1: the toggle, the shelf card's Add; the run in the drawer with wildfire's views, chips and stats", async () => {
    const page = await wildfirePage("?page=a2p4&engine=causal&storyboard=1");
    expect(page.loaded).toBe(true);
    expect(document.querySelector('[data-testid="storyboard-toggle"]')).not.toBeNull();
    expect((page.debug as unknown as Record<string, unknown>).storyboard).toBeTruthy();
    await settle();
    const save = document.querySelector<HTMLButtonElement>('[data-testid="saved-runs-save-run"]');
    save!.click();
    await settle();
    const add = document.querySelector<HTMLButtonElement>('[data-testid="story-add"]')!;
    expect(add.dataset.storyKind).toBe("run");
    add.click();
    expect(page.mount!.store.get().drawer).toEqual([{ kind: "run", ref: add.dataset.storyRef }]);
    const tile = document.querySelector<HTMLElement>('[data-testid="storyboard-drawer-tile"] [data-testid="sbc-tile"]')!;
    expect(tile.dataset.item).toBe(add.dataset.storyRef);
    expect(tile.querySelector('[data-testid="story-card-graph"]')).not.toBeNull();
    // On the page: a run card shows the chips; an artifact card flipped shows the stats.
    const item = add.dataset.storyRef!;
    const d = page.mount!.store.get();
    const p = activePage(d);
    const art: ArtifactBlock = { id: "art-1", kind: "artifact", item, views: ["graph:burned"], flipped: true, annotations: [[]], drawings: {} };
    page.mount!.store.set(insertBlock(insertBlock(d, p.id, 0, { id: "run-1", kind: "run", item }), p.id, 1, art));
    await settle();
    // Unit SB-G after the merge (named edit; was [...SETUP, "Sparks: 2"], "Burned 5,263 acres, fastest at hour 53" and
    // "67 hours"): the W-SB-wf words were DRAFT rows, so without drafts=1 the sparks chip, the fastest hour and the
    // length were left out.
    // Plan 025, round 6, unit SB-H (named edit; was [...SETUP], "Burned 5,263 acres" and no "hours" or "fastest"): the
    // W-SB-wf words are approved, so the sparks chip and the length show without drafts=1. WF-peak: the zone's hour is
    // the hour it stopped growing, whose word is a DRAFT, so without drafts=1 that part is left out (no "fastest").
    // Plan 025, "Owner's answers after round 6", unit SB-I (named edit; was "Burned 5,263 acres" and no "stopped
    // growing"): W-SB-wf-stopped is approved ("approve 1&2", item 1), so the zone's stopped hour shows unmarked.
    expect([...document.querySelectorAll('[data-testid="sbc-run"] .sbc-chip')].map((c) => c.textContent)).toEqual([...SETUP, "Sparks: 2"]);
    const stats = [...document.querySelectorAll('[data-testid="sbc-artifact"] [data-testid="sbc-stats"] > *')].map((c) => c.textContent);
    expect(stats).toContain("Burned 5,263 acres, stopped growing at hour 4");
    expect(stats.join(" ")).toMatch(/67 hours/);
    expect(stats.join(" ")).not.toMatch(/W-SB|\[draft\]|fastest/);
    page.mount!.destroy();
  });
});
