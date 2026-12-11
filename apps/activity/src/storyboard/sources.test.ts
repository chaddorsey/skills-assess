// @vitest-environment jsdom
// Plan 025, unit SB-D (docs/completion/025-SBD.md): the storyboard's sources (storyboard/sources.ts) over a flood record
// and the real shelf (features/saved-runs.ts), as features/run-cards.test.ts mounts it.
import type { EvidenceEntry, SavedEntry, SimPage, ThinkingEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryContent, type ContentStore } from "../evidence/content";
import { planNewClaim } from "../evidence/claims";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import type { EvidenceStore } from "../evidence/store";
import { timeCourseDraft } from "../evidence/time-course";
import { FLOOD_PAGES, floodAdapter } from "../sims/flooding-model/adapter";
import { floodRunRecord } from "../sims/flooding-model/run-record";
import { floodRunCardFace } from "../sims/flooding-model/run-card-face";
import type { FeatureContext } from "../main";
import { peakKey } from "../features/run-cards";
import { mountSavedRuns, type CapturePort, type ShelfStory } from "../features/saved-runs";
import { createStorySources, hourTicks, renderGraph, runStats, seriesPeak, SOURCE_WORDS, statValue } from "./sources";
import { momentKey, momentsIndexKey } from "./moments";
import type { ReplayOpenOptions } from "../features/replay";

let clock = 1_000;
let record: EvidenceRecord;
const store = (): EvidenceStore => ({ persisted: true, load: () => [], append: () => undefined });
const ev = (name: string, data: unknown = {}) => record.appendStreamEvent({ name, data, at: clock })!;
const settle = async (): Promise<void> => {
  for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0));
};
const STARTED = (rain: string) => ({ rainIntensity: rain, stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const series = (peak: number, n = 40) => ({
  points: n,
  holes: 0,
  nonFinite: 0,
  area: Array.from({ length: n }, (_, h) => Math.round(peak * Math.sin((Math.PI * h) / (n - 1)) * 1000) / 1000),
  gauges: [0, 1, 2].map((g) => Array.from({ length: n }, (_, h) => 5 + g + h / 10)),
});
const sim = { ...floodAdapter, runRecord: { ...floodRunRecord, card: { ...floodRunRecord.card, face: floodRunCardFace } }, pages: { list: FLOOD_PAGES as readonly SimPage[], query: floodAdapter.pages.query } };

beforeEach(() => {
  document.body.replaceChildren();
  clock = 1_000;
  record = createRecord({ store: store(), now: () => (clock += 1000), sessionId: "s1" });
  record.setRung("a2p6");
});

function mountShelf(search = "notebook=1"): { story: ShelfStory; content: ContentStore } {
  const root = document.createElement("main");
  document.body.append(root);
  const nb = document.createElement("section");
  nb.className = "notebook";
  root.append(nb);
  let shots = 0;
  const capture: CapturePort = { register: () => true, take: async () => ({ ok: true, picture: `data:image/jpeg;base64,SHOT${++shots}`, width: 480, height: 318, differing: 0.6 }) };
  const ctx = { sim, surface: { root, thinking: root }, frame: document.createElement("iframe"), host: { subscribeState: () => () => undefined, subscribeHello: () => () => undefined }, debug: {} } as unknown as FeatureContext;
  const content = createMemoryContent("flooding-model");
  const feature = mountSavedRuns(ctx, record, capture, { content, search, host: nb })!;
  return { story: feature.story, content };
}

async function pausedRun(rain: string, peak: number): Promise<string> {
  const start = ev("SimulationStarted", STARTED(rain));
  const stop = ev("SimulationStopped", {});
  record.append(timeCourseDraft(stop.seq, series(peak), "pause"));
  await settle();
  document.querySelector<HTMLButtonElement>('[data-testid="saved-runs-save-run"]')!.click();
  await settle();
  document.querySelector<HTMLInputElement>('[data-testid="saved-card-note-input"]')?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await settle();
  ev("SimulationEnded", { reason: "SimulationRestarted" });
  ev("SimulationRestarted");
  await settle();
  return `run:s1:${start.seq}`;
}

const newClaim = (text: string): ThinkingEntry => record.append(planNewClaim(record.entries(), { text, evidence: [] })!) as ThinkingEntry;

describe("SB-D pure", () => {
  it("the peak of a series and its hour; values in words", () => {
    expect(seriesPeak([null, 1, 5, 5, 2])).toEqual({ value: 5, hour: 2 });
    expect(seriesPeak([null, null])).toBeNull();
    expect(seriesPeak(null)).toBeNull();
    expect(statValue(1799.6)).toBe("1800");
    expect(statValue(13.64)).toBe("13.6");
    expect(statValue(15)).toBe("15");
  });
  it("stats: each chip as label/value, then each graph's highest value, unit and hour (approved words + W-SB-* defaults)", () => {
    const facts = {
      graphs: [{ id: "area", label: "Flood area", unit: "acres", yMax: 3400, yTicks: [0, 1700, 3400], xMaxHours: 336, series: [0, 900, 1800.2, 1000], stage: null }],
      chips: [{ id: "rain", text: "Rain: heavy" }],
      sort: {},
      filter: {},
    };
    const w = (id: string) => SOURCE_WORDS[id]!;
    expect(runStats(facts, w)).toEqual([
      { label: "Rain", value: "heavy" },
      { label: "Flood area", value: "Highest 1800 acres at hour 2" },
    ]);
  });
  it("a graph fills its host: a viewBox of the host's size, fixed axes, ticks, the line and the stage", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const svg = renderGraph(host, { id: "gauge1", label: "Gauge 1", unit: "feet", yMax: 34, yTicks: [0, 17, 34], xMaxHours: 336, series: [1, 2, 40], stage: { value: 13.6, color: "#FF9900" } });
    expect(host.firstElementChild).toBe(svg);
    expect(svg.getAttribute("viewBox")).toBe("0 0 320 200");
    expect(svg.style.width).toBe("100%");
    expect([...svg.querySelectorAll('[data-testid="story-graph-tick"]')].map((t) => t.textContent)).toEqual(["0", "17", "34"]);
    expect(svg.querySelector('[data-testid="story-graph-unit"]')!.textContent).toBe("feet");
    expect(svg.querySelector('[data-testid="story-graph-stage"]')!.getAttribute("stroke")).toBe("#FF9900");
    expect(svg.querySelectorAll('[data-testid="story-graph-line"]').length).toBe(1);
    expect(svg.querySelector('[data-testid="story-graph-moment"]')).toBeNull();
  });
  it("amendment 1: with `at`, a marker at that hour, a dot on the series and the value with its unit; null draws the whole run", () => {
    const host = document.createElement("div");
    const g = { id: "gauge1", label: "Gauge 1", unit: "feet", yMax: 34, yTicks: [0, 17, 34], xMaxHours: 336, series: [1, 2, 13.64], stage: null };
    const svg = renderGraph(host, g, document, 2);
    expect(svg.querySelector('[data-testid="story-graph-moment"]')!.getAttribute("data-at")).toBe("2");
    expect(svg.querySelector('[data-testid="story-graph-moment-dot"]')).not.toBeNull();
    expect(svg.querySelector('[data-testid="story-graph-moment-value"]')!.textContent).toBe("13.6 feet");
    expect(renderGraph(host, g, document, null).querySelector('[data-testid="story-graph-moment"]')).toBeNull();
  });
});

// Plan 025 round 5, SB-axis (unit SB-G): hour ticks along the bottom of a card graph, and the axis word "Hours".
describe("SB-axis: hour ticks and the axis word", () => {
  it("hourTicks: round steps from 0, at most 8; alternate ticks dropped while the graph is narrow", () => {
    expect(hourTicks(336, 600, 12)).toEqual([0, 50, 100, 150, 200, 250, 300]);
    expect(hourTicks(336, 200, 12)).toEqual([0, 100, 200, 300]);
    expect(hourTicks(336, 90, 12)).toEqual([0, 200]);
    expect(hourTicks(72, 400, 12)).toEqual([0, 20, 40, 60]);
    expect(hourTicks(5, 400, 12)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(hourTicks(0, 400, 12)).toEqual([0]);
    for (const w of [60, 120, 240, 480, 960]) {
      const t = hourTicks(336, w, 12);
      expect(t[0]).toBe(0);
      expect(t.length).toBeLessThanOrEqual(8);
      if (t.length > 1) expect(((t[1]! - t[0]!) / 336) * w).toBeGreaterThanOrEqual(12 * 0.62 * 3 + 12 * 0.8);
    }
  });
  it("renderGraph draws the hour tick labels, and the axis word when given", () => {
    const host = document.createElement("div");
    const g = { id: "area", label: "Flood area", unit: "acres", yMax: 2000, yTicks: [0, 1000, 2000], xMaxHours: 336, series: [1, 2, 3], stage: null };
    const svg = renderGraph(host, g, document, null, "Hours");
    expect([...svg.querySelectorAll('[data-testid="story-graph-hour-tick"]')].map((t) => t.textContent)).toEqual(hourTicks(336, 320 - 13 * 3.4 - 10, 13).map(String));
    expect(svg.querySelector('[data-testid="story-graph-axis-word"]')!.textContent).toBe("Hours");
    expect(renderGraph(host, g, document).querySelector('[data-testid="story-graph-axis-word"]')).toBeNull();
    // Its size is cut to fit left of the first tick (13 px font: box.x 44.2, (44.2 - 7) / 3 = 12).
    expect(svg.querySelector('[data-testid="story-graph-axis-word"]')!.getAttribute("font-size")).toBe("12");
  });
});

describe("SB-D sources over a flood record and the shelf", () => {
  it("runs: every saved item, its label, chips, stats, views in order (graphs, then the pictures), never replayable here without a reproducible save", async () => {
    const { story, content } = mountShelf();
    const heavy = await pausedRun("heavy", 1800);
    const light = await pausedRun("light", 120);
    await content.put(peakKey(heavy), "picture", "data:image/jpeg;base64,PEAK");
    const s = createStorySources({ record, sim, page: "a2p6", search: "notebook=1", shelf: story });
    const fired = vi.fn();
    s.subscribe(fired);
    expect(s.runs().map((r) => r.item)).toEqual([light, heavy]);
    await settle();
    expect(fired).toHaveBeenCalled();
    const r = s.run(heavy)!;
    expect(r.label).toBe("Run 1, Activity 2, page 6");
    expect(r.chips.map((c) => c.text)).toEqual(["Rain: heavy", "Storm: long", "Water: medium", "Map: past"]);
    expect(r.stats[0]).toEqual({ label: "Rain", value: "heavy" });
    expect(r.stats.find((x) => x.label === "Flood area")!.value).toBe("Highest 1799 acres at hour 19");
    expect(r.views.map((v) => v.id)).toEqual(["graph:area", "graph:gauge1", "graph:gauge2", "graph:gauge3", "picture:peak", "picture:end"]);
    expect(r.views.map((v) => v.label).slice(-2)).toEqual(["At the peak", "At the pause"]);
    expect(r.canReplay).toBe(false);
    // Amendment 1: the timeline in hours (40 points: hours 0..39), its unit a W-SB-* default.
    expect(r.timeline).toEqual({ steps: 39, unit: "Hour" });
    const host = document.createElement("div");
    r.views.at(-2)!.render(host);
    const img = host.querySelector("img")!;
    expect(img.getAttribute("src")).toBe("data:image/jpeg;base64,PEAK");
    expect(img.alt).toBe("At the peak");
    expect(img.style.objectFit).toBe("cover");
    // The light run has no picture at the peak: its views skip it.
    expect(s.run(light)!.views.map((v) => v.id)).not.toContain("picture:peak");
    expect(s.run("run:s1:999")).toBeNull();
  }, 15_000);

  it("claims: every statement of every page, latest version, its cited saved items, where in words; the record is never written", async () => {
    const { story } = mountShelf();
    const item = await pausedRun("heavy", 1800);
    record.setRung("a1p7");
    const old = newClaim("Rain matters");
    record.setRung("a2p6");
    const mine = newClaim("More rain, more flooding");
    record.append({ kind: "attachment", op: "attach", item, stance: "supports", thinkingSeq: mine.seq } as never);
    record.append(planNewClaim(record.entries(), { text: "   ", evidence: [] }) ?? ({ kind: "session" } as never));
    const n = record.entries().length;
    const s = createStorySources({ record, sim, page: "a2p6", search: "notebook=1", shelf: story });
    const cs = s.claims();
    expect(cs.map((c) => c.ref)).toEqual([mine.claim, old.claim]);
    expect(s.claim(mine.claim!)).toEqual({ ref: mine.claim, text: "More rain, more flooding", state: "claim", runs: [item], where: "Activity 2, page 6" });
    expect(s.claim(old.claim!)!.where).toBe("Activity 1, page 7");
    expect(s.claim("claim-99")).toBeNull();
    s.runs();
    await settle();
    expect(record.entries().length).toBe(n);
  }, 15_000);

  it("replay: only a run of this page that the shelf can replay; onBeforeReplay first, then the shelf's own replay", async () => {
    const { story } = mountShelf();
    const item = await pausedRun("heavy", 1800);
    const order: string[] = [];
    const shelf: ShelfStory = { content: story.content, canReplay: () => true, replay: (i) => (order.push(`replay ${i}`), true) };
    const here = createStorySources({ record, sim, page: "a2p6", search: "notebook=1", shelf, onBeforeReplay: () => order.push("slide out") });
    expect(here.run(item)!.canReplay).toBe(true);
    here.replay(item);
    expect(order).toEqual(["slide out", `replay ${item}`]);
    const elsewhere = createStorySources({ record, sim, page: "a2p1", search: "notebook=1", shelf, onBeforeReplay: () => order.push("slide out") });
    expect(elsewhere.run(item)!.canReplay).toBe(false);
    elsewhere.replay(item);
    expect(order.length).toBe(2);
  }, 15_000);

  // Plan 025 round 5, SB-replay-other (unit SB-G): the page a run was made on, when the student can go there.
  it("pageElsewhere: the run's page when it is another page and a page change is given; goToPage hands it on", async () => {
    const { story } = mountShelf();
    const item = await pausedRun("heavy", 1800);
    const gone: string[] = [];
    const goToPage = (p: string): boolean => (gone.push(p), true);
    expect(createStorySources({ record, sim, page: "a2p6", search: "notebook=1", shelf: story, goToPage }).pageElsewhere(item)).toBeNull();
    const elsewhere = createStorySources({ record, sim, page: "a2p1", search: "notebook=1", shelf: story, goToPage });
    expect(elsewhere.pageElsewhere(item)).toBe("a2p6");
    expect(elsewhere.pageElsewhere("no-such-item")).toBeNull();
    expect(elsewhere.goToPage("a2p6")).toBe(true);
    expect(gone).toEqual(["a2p6"]);
    const noNav = createStorySources({ record, sim, page: "a2p1", search: "notebook=1", shelf: story });
    expect(noNav.pageElsewhere(item)).toBeNull();
    expect(noNav.goToPage("a2p6")).toBe(false);
  }, 15_000);

  // Plan 025 round 6, SB-link-quiet (unit SB-H): the page change's own check and its updates, handed on.
  it("canGoToPage and onPageNavUpdate hand on the page change's check; without it, always allowed", () => {
    const fns: (() => void)[] = [];
    const pageNav = { canChangeTo: (p: string) => p === "a2p6", onUpdate: (fn: () => void) => (fns.push(fn), () => void fns.splice(fns.indexOf(fn), 1)) };
    const s = createStorySources({ record, sim, page: "a2p1", search: "", goToPage: () => true, pageNav });
    expect(s.canGoToPage("a2p6")).toBe(true);
    expect(s.canGoToPage("a1p7")).toBe(false);
    const told = vi.fn();
    const off = s.onPageNavUpdate(told);
    fns.forEach((f) => f());
    expect(told).toHaveBeenCalledTimes(1);
    off();
    expect(fns).toHaveLength(0);
    const bare = createStorySources({ record, sim, page: "a2p1", search: "" });
    expect(bare.canGoToPage("a1p7")).toBe(true);
    expect(typeof bare.onPageNavUpdate(() => undefined)).toBe("function");
  });

  it("subscribe: one call per burst of record changes; unsubscribed, none", async () => {
    mountShelf();
    const s = createStorySources({ record, sim, page: "a2p6", search: "notebook=1" });
    const fn = vi.fn();
    const off = s.subscribe(fn);
    newClaim("a");
    newClaim("b");
    await Promise.resolve();
    expect(fn).toHaveBeenCalledTimes(1);
    off();
    newClaim("c");
    await Promise.resolve();
    expect(fn).toHaveBeenCalledTimes(1);
    const entries: readonly EvidenceEntry[] = record.entries();
    expect(entries.filter((e) => (e as SavedEntry).kind === "saved").length).toBe(0);
  });
});

describe("SB-D amendment 1: the views seam", () => {
  it("a simulation's provider supplies the views and timeline; the sources use them as given", async () => {
    const { story } = mountShelf();
    const item = await pausedRun("heavy", 1800);
    const seen: string[] = [];
    const s = createStorySources({
      record,
      sim,
      page: "a2p6",
      search: "notebook=1",
      shelf: story,
      views: (input) => {
        seen.push(`${input.saved.item} ${input.facts?.graphs.length ?? 0}`);
        return { views: [{ id: "graph:x", label: "X", render: () => undefined }] };
      },
    });
    const r = s.run(item)!;
    expect(r.views.map((v) => v.id)).toEqual(["graph:x"]);
    expect(r.timeline).toBeUndefined();
    expect(seen).toEqual([`${item} 4`]);
  }, 15_000);
});

describe("SB-F: Create a card from this moment (the sources' side)", () => {
  it("a storyboard replay carries the moment option; a press stores the picture, adds the view and calls back with { item, moment, view }", async () => {
    const { story, content } = mountShelf();
    const item = await pausedRun("heavy", 1800);
    let given: ReplayOpenOptions | undefined;
    const shelf: ShelfStory = { content: story.content, canReplay: () => true, replay: (_i, extras) => ((given = extras), true) };
    const made: unknown[] = [];
    const s = createStorySources({ record, sim, page: "a2p6", search: "notebook=1", shelf, onCreateFromMoment: (c) => made.push(c) });
    s.run(item);
    await settle();
    s.replay(item);
    expect(given?.moment?.label).toBe("Create a card from this moment");
    expect(await given!.moment!.create({ item, tick: 12, step: 36, picture: "data:image/jpeg;base64,M36" })).toBe(true);
    expect(made).toEqual([{ item, moment: 36, view: "picture:moment:36" }]);
    // Stored beside the picture at the peak, with the index; the view is among the run's views at once.
    expect((await content.get(momentKey(item, 36), "picture"))?.value).toBe("data:image/jpeg;base64,M36");
    expect((await content.get(momentsIndexKey(item), "state"))?.value).toEqual({ moments: [36] });
    const v = s.run(item)!.views.find((x) => x.id === "picture:moment:36")!;
    expect(v.label).toBe("Hour 36");
    const host = document.createElement("div");
    v.render(host);
    expect(host.querySelector("img")!.getAttribute("src")).toBe("data:image/jpeg;base64,M36");
    // A fresh sources reads the moment back from the content store.
    const again = createStorySources({ record, sim, page: "a2p6", search: "notebook=1", shelf: story });
    again.run(item);
    await settle();
    expect(again.run(item)!.views.map((x) => x.id).at(-1)).toBe("picture:moment:36");
  }, 15_000);

  it("without onCreateFromMoment, the replay is the shelf's plain replay (no extras)", async () => {
    const { story } = mountShelf();
    const item = await pausedRun("heavy", 1800);
    const calls: unknown[][] = [];
    const shelf: ShelfStory = { content: story.content, canReplay: () => true, replay: (...a) => (calls.push(a), true) };
    createStorySources({ record, sim, page: "a2p6", search: "notebook=1", shelf }).replay(item);
    expect(calls).toEqual([[item]]);
  }, 15_000);
});
