// @vitest-environment jsdom
// Plan 020, unit RN1 (docs/completion/020-RN1.md): the rich run card and the wide Runs tab's sort and filter
// (features/run-cards.ts; flood's face sims/flooding-model/run-card-face.ts; the shelf features/saved-runs.ts).
//  - the series-to-thumbnail scaling on FIXED axes;
//  - the picture at the peak (a new maximum replaces the old; mounted, with a fake live reader and capture);
//  - the flip order (flood area, then the page's gauges) and the flip's pointer and keys;
//  - sort and filter;
//  - switch-off identity: without notebook=1, or without drafts=1 while the words are drafts, the shelf is exactly
//    the shelf of a member with no face.
import type { EvidenceEntry, SavedEntry, ScaffoldWordRow, SimPage } from "@hazbot/contracts";
import { NOTEBOOK_WORDS } from "@hazbot/contracts";
import type { CaptureResult } from "@hazbot/sim-host";
import { beforeEach, describe, expect, it } from "vitest";
import { createMemoryContent } from "../evidence/content";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import type { EvidenceStore } from "../evidence/store";
import { timeCourseDraft } from "../evidence/time-course";
import type { RunCardFace, RunCardFaceFacts } from "../evidence/run-card-face";
import { FLOOD_PAGES, floodAdapter } from "../sims/flooding-model/adapter";
import { floodRunRecord } from "../sims/flooding-model/run-record";
import { FLOOD_AREA_Y_MAX, FLOOD_GAUGE_Y_MAX, floodFaceFacts, floodPageGauges, floodRunCardFace } from "../sims/flooding-model/run-card-face";
import type { FeatureContext } from "../main";
import { mountSavedRuns, type CapturePort } from "./saved-runs";
import {
  ARRANGE_START,
  PEAK_START,
  PLOT,
  RUN_CARD_WORD_IDS,
  arrangeCards,
  createRichCards,
  flipIndexAt,
  flipStep,
  itemsInClaims,
  peakKey,
  peakStep,
  runCardWords,
  seriesPaths,
  yOf,
  type ArrangeCard,
} from "./run-cards";

const WORDS = (id: string): string => NOTEBOOK_WORDS.find((r) => r.id === id)!.text!;
const saved = (o: Partial<SavedEntry> & { seq: number; startedSeq: number }): SavedEntry =>
  ({ kind: "saved", item: `run:s1:${o.startedSeq}`, itemKind: "run", sessionId: "s1", pausedSeq: null, page: "a2p1", pieces: [], reproducible: false, reason: "x", at: 0, rung: "a2p1", ...o }) as unknown as SavedEntry;

describe("RN1 pure: the thumbnail on fixed axes", () => {
  it("draws every series on the axis 0..yMax it is given, never its own range; clamps above the top; a null breaks the line", () => {
    const small = seriesPaths([0, 100, 200], 3400, 336, PLOT);
    const big = seriesPaths([0, 1700, 3400], 3400, 336, PLOT);
    const yOfPoint = (p: string, i: number) => Number(p.split(" ")[i]!.split(",")[1]);
    // Same axis: 200 acres sits low, 3400 at the top, 1700 half-way; 0 at the bottom in both.
    expect(yOfPoint(small.paths[0]!, 0)).toBeCloseTo(PLOT.y + PLOT.h);
    expect(yOfPoint(big.paths[0]!, 2)).toBeCloseTo(PLOT.y);
    expect(yOfPoint(big.paths[0]!, 1)).toBeCloseTo(PLOT.y + PLOT.h / 2);
    expect(yOfPoint(small.paths[0]!, 2)).toBeCloseTo(PLOT.y + PLOT.h - (200 / 3400) * PLOT.h);
    // x on the fixed 0..336-hour axis.
    expect(Number(small.paths[0]!.split(" ")[2]!.split(",")[0])).toBeCloseTo(PLOT.x + (2 / 336) * PLOT.w);
    const over = seriesPaths([4000, null, 10, 20], 3400, 336, PLOT);
    expect(over.clipped).toBe(1);
    expect(over.paths).toHaveLength(2);
    expect(yOfPoint(over.paths[0]!, 0)).toBeCloseTo(PLOT.y);
    expect(yOf(-5, 34, PLOT)).toBeCloseTo(PLOT.y + PLOT.h);
  });

  it("flood's axes are the simulation's own graphs' fixed ranges: 3400 acres; 34, 34, 40 feet; the same on every card", () => {
    expect(FLOOD_AREA_Y_MAX).toBe(3400);
    expect([...FLOOD_GAUGE_Y_MAX]).toEqual([34, 34, 40]);
    const entries: EvidenceEntry[] = [{ kind: "student-event", seq: 3, at: 0, rung: "a2p6", name: "SimulationStarted", data: { rainIntensity: "light" } } as unknown as EvidenceEntry];
    const a = floodFaceFacts({ entries, saved: saved({ seq: 9, startedSeq: 3, page: "a2p6" }), endSeq: null, pageParams: { tabs: "[maps,graph,gauge1,gauge2,gauge3]" }, word: WORDS });
    expect(a.graphs.map((g) => [g.id, g.yMax, g.yTicks])).toEqual([
      ["area", 3400, [0, 1700, 3400]],
      ["gauge1", 34, [0, 17, 34]],
      ["gauge2", 34, [0, 17, 34]],
      ["gauge3", 40, [0, 20, 40]],
    ]);
    expect(a.graphs.every((g) => g.xMaxHours === 336 && g.series === null)).toBe(true);
  });
});

describe("RN1 pure: the picture at the peak", () => {
  it("a new maximum (strictly above every earlier value, and above 0) replaces the old; an equal or lower one does not", () => {
    let s = PEAK_START;
    let r = peakStep(s, [0, 0, 0]);
    expect(r).toEqual({ state: { from: 3, best: 0 }, newMax: false });
    s = r.state;
    r = peakStep(s, [5, 12.5, null]);
    expect(r).toEqual({ state: { from: 6, best: 12.5 }, newMax: true });
    s = r.state;
    r = peakStep(s, [12.5, 3]);
    expect(r.newMax).toBe(false);
    r = peakStep(r.state, [900]);
    expect(r).toEqual({ state: { from: 9, best: 900 }, newMax: true });
    expect(peakKey("run:s1:3")).toBe("run:s1:3#peak");
  });
});

describe("RN1 pure: the flip", () => {
  it("flood area first, then the page's gauges (a2p6 has three; a2p1 none)", () => {
    const page = (id: string) => (FLOOD_PAGES as readonly SimPage[]).find((p) => p.id === id) as unknown as { params: Record<string, string> };
    expect(floodPageGauges(page("a2p6").params)).toEqual([0, 1, 2]);
    expect(floodPageGauges(page("a2p1").params)).toEqual([]);
    expect(floodPageGauges(null)).toEqual([0, 1, 2]);
    expect(floodPageGauges({ tabs: "[maps,graph,gauge2]" })).toEqual([1]);
    const f = floodFaceFacts({ entries: [], saved: saved({ seq: 2, startedSeq: 1, page: "a2p6" }), endSeq: null, pageParams: page("a2p6").params, word: WORDS });
    expect(f.graphs.map((g) => g.label)).toEqual(["Flood area", "Gauge 1", "Gauge 2", "Gauge 3"]);
  });

  it("the pointer across the card picks equal strips left to right; arrows step without wrapping", () => {
    expect([0, 24, 25, 50, 74, 75, 99, 100, -3].map((x) => flipIndexAt(x, 100, 4))).toEqual([0, 0, 1, 2, 2, 3, 3, 3, 0]);
    expect(flipIndexAt(80, 100, 1)).toBe(0);
    expect(flipStep(0, 4, "ArrowRight")).toBe(1);
    expect(flipStep(3, 4, "ArrowRight")).toBe(3);
    expect(flipStep(0, 4, "ArrowLeft")).toBe(0);
    expect(flipStep(2, 4, "End")).toBe(3);
    expect(flipStep(2, 4, "Home")).toBe(0);
    expect(flipStep(2, 4, "Enter")).toBeNull();
  });
});

describe("RN1 pure: sort and filter", () => {
  const facts = (peak: number | null, rain: string | null, days: number | null = 0): RunCardFaceFacts => ({ graphs: [], chips: [], sort: { peak, days, rain: rain === "heavy" ? 2 : rain === "light" ? 0 : null }, filter: { rain } });
  const cards: ArrangeCard[] = [
    { saved: saved({ seq: 10, startedSeq: 3 }), inClaim: false, facts: facts(1500, "heavy") },
    { saved: saved({ seq: 20, startedSeq: 12 }), inClaim: true, facts: facts(40, "light") },
    { saved: saved({ seq: 30, startedSeq: 22 }), inClaim: false, facts: facts(null, null) },
    { saved: saved({ seq: 40, startedSeq: 22, item: "moment:s1:22:25", itemKind: "moment", pausedSeq: 25 }), inClaim: false, facts: facts(900, "heavy") },
  ];
  const ids = (xs: ArrangeCard[]) => xs.map((c) => c.saved.seq);
  it("when run: newest first (a moment after its run's start sorts by its pause); reverse turns it round", () => {
    expect(ids(arrangeCards(cards, ARRANGE_START, floodRunCardFace))).toEqual([30, 40, 20, 10]);
    expect(ids(arrangeCards(cards, { ...ARRANGE_START, reverse: true }, floodRunCardFace))).toEqual([10, 20, 40, 30]);
  });
  it("by peak flood area: largest first, an unknown last whichever way; by rain: lightest first", () => {
    expect(ids(arrangeCards(cards, { ...ARRANGE_START, sort: "peak" }, floodRunCardFace))).toEqual([10, 40, 20, 30]);
    expect(ids(arrangeCards(cards, { ...ARRANGE_START, sort: "peak", reverse: true }, floodRunCardFace))).toEqual([20, 40, 10, 30]);
    expect(ids(arrangeCards(cards, { ...ARRANGE_START, sort: "rain" }, floodRunCardFace))).toEqual([20, 40, 10, 30]);
  });
  it("filters by a setting, by run or moment, and by whether a claim uses it; Any keeps all", () => {
    expect(ids(arrangeCards(cards, { ...ARRANGE_START, filters: { rain: "heavy" } }, floodRunCardFace))).toEqual([40, 10]);
    expect(ids(arrangeCards(cards, { ...ARRANGE_START, filters: { kind: "moment" } }, floodRunCardFace))).toEqual([40]);
    expect(ids(arrangeCards(cards, { ...ARRANGE_START, filters: { kind: "run", claim: "no" } }, floodRunCardFace))).toEqual([30, 10]);
    expect(ids(arrangeCards(cards, { ...ARRANGE_START, filters: { claim: "yes" } }, floodRunCardFace))).toEqual([20]);
    expect(ids(arrangeCards(cards, { ...ARRANGE_START, filters: { rain: "", claim: "" } }, floodRunCardFace))).toEqual([30, 40, 20, 10]);
  });
  it("a claim uses an item when an answer or words-box entry cites it (by item or run number) or its latest attachment is not a detach", () => {
    const shelfItems = [saved({ seq: 10, startedSeq: 3 }), saved({ seq: 20, startedSeq: 12 }), saved({ seq: 30, startedSeq: 22 }), saved({ seq: 31, startedSeq: 40 })];
    const entries = [
      { kind: "statement", seq: 50, evidence: [{ kind: "run", run: 2 }] },
      { kind: "thinking", seq: 51, evidence: [{ kind: "item", item: "run:s1:22" }] },
      { kind: "attachment", seq: 52, item: "run:s1:3", op: "attach" },
      { kind: "attachment", seq: 53, item: "run:s1:40", op: "attach" },
      { kind: "attachment", seq: 54, item: "run:s1:40", op: "detach" },
    ] as unknown as EvidenceEntry[];
    expect([...itemsInClaims(entries, new Map([[1, 3], [2, 12]]), shelfItems)].sort()).toEqual(["run:s1:12", "run:s1:22", "run:s1:3"]);
  });
  // Plan 020, unit CL1: an item attached to two claim cards and detached from one is still in a claim.
  it("CL1: a detach from one claim card leaves the item in a claim when another claim card still has it", () => {
    const shelfItems = [saved({ seq: 10, startedSeq: 3 })];
    const entries = [
      { kind: "thinking", seq: 60, claim: "claim-1", evidence: [] },
      { kind: "thinking", seq: 61, claim: "claim-2", evidence: [] },
      { kind: "attachment", seq: 62, item: "run:s1:3", op: "attach", thinkingSeq: 60 },
      { kind: "attachment", seq: 63, item: "run:s1:3", op: "attach", thinkingSeq: 61 },
      { kind: "attachment", seq: 64, item: "run:s1:3", op: "detach", thinkingSeq: 60 },
    ] as unknown as EvidenceEntry[];
    expect([...itemsInClaims(entries, new Map(), shelfItems)]).toEqual(["run:s1:3"]);
    const both = [...entries, { kind: "attachment", seq: 65, item: "run:s1:3", op: "detach", thinkingSeq: 61 }] as unknown as EvidenceEntry[];
    expect([...itemsInClaims(both, new Map(), shelfItems)]).toEqual([]);
  });
});

describe("RN1: when the rich cards are drawn", () => {
  it("only with notebook=1 and a face, and while the words are drafts only with drafts=1", () => {
    const ids = [...RUN_CARD_WORD_IDS, ...floodRunCardFace.wordIds];
    expect(NOTEBOOK_WORDS.filter((r) => r.id.startsWith("W-NB-rc-")).length).toBe(ids.length);
    // Named edit (the owner, 2026-12-09: "I approve 1-3 so you can continue."): the W-NB-rc rows are approved, so the rich cards draw with notebook=1 alone, unmarked.
    // Was: runCardWords("", ids) null, and createRichCards null for "notebook=1" (drafts only with drafts=1).
    expect(runCardWords("drafts=1", ids)).not.toBeNull();
    expect(runCardWords("", ids)).not.toBeNull();
    expect(createRichCards({ search: "notebook=1&drafts=1", face: floodRunCardFace })).not.toBeNull();
    expect(createRichCards({ search: "notebook=1", face: floodRunCardFace })).not.toBeNull();
    for (const search of ["", "drafts=1", "notebook=0&drafts=1", "notebook=true&drafts=1"]) expect(createRichCards({ search, face: floodRunCardFace }), search).toBeNull();
    expect(createRichCards({ search: "notebook=1&drafts=1", face: undefined })).toBeNull();
    // Approved rows: shown without drafts=1, and unmarked.
    const approved: ScaffoldWordRow[] = NOTEBOOK_WORDS.map((r) => ({ ...r, status: "approved" }));
    const w = runCardWords("", ids, approved);
    expect(w?.draft).toBe(false);
  });
});

// ---- mounted on flood ----------------------------------------------------------------------------------------------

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

beforeEach(() => {
  document.body.replaceChildren();
  document.getElementById("run-cards-style")?.remove();
  clock = 1_000;
  record = createRecord({ store: store(), now: () => (clock += 1000), sessionId: "s1" });
  record.setRung("a2p6");
});

// Plan 025, unit SB-D: `addToStoryboard` is passed through when given (absent in every earlier test).
function mountFlood(search: string, o: { face?: RunCardFace | null; live?: () => readonly number[]; capture?: CapturePort; addToStoryboard?: (item: { kind: "run" | "claim" | "question"; ref: string; text?: string }) => void } = {}) {
  const root = document.createElement("main");
  document.body.append(root);
  const left = document.createElement("div");
  left.className = "surface-left";
  const nb = document.createElement("section");
  nb.className = "notebook";
  const tools = document.createElement("div");
  tools.dataset.testid = "notebook-runs-tools";
  nb.append(tools);
  left.append(nb);
  root.append(left);
  const frame = document.createElement("iframe");
  const face = o.face === null ? undefined : (o.face ?? floodRunCardFace);
  const member = { ...floodRunRecord, card: face ? { ...floodRunRecord.card, face } : { setup: floodRunRecord.card.setup } };
  const sim = { ...floodAdapter, runRecord: member, pages: { list: FLOOD_PAGES as readonly SimPage[], query: floodAdapter.pages.query } };
  const host = { subscribeState: () => () => undefined, subscribeHello: () => () => undefined };
  let shots = 0;
  const capture: CapturePort = o.capture ?? { register: () => true, take: async (): Promise<CaptureResult> => ({ ok: true, picture: `data:image/jpeg;base64,SHOT${++shots}`, width: 480, height: 318, differing: 0.6 }) };
  const debug: Record<string, any> = {};
  const ctx = { sim, surface: { root, thinking: root }, frame, host, debug } as unknown as FeatureContext;
  const content = createMemoryContent("flooding-model");
  const feature = mountSavedRuns(ctx, record, capture, { content, search, host: nb, ...(o.addToStoryboard ? { addToStoryboard: o.addToStoryboard } : {}) });
  return { feature, content, debug, root, tools, left };
}

async function pausedRunWithSeries(rain: string, peak: number): Promise<string> {
  const start = ev("SimulationStarted", STARTED(rain));
  const stop = ev("SimulationStopped", {});
  record.append(timeCourseDraft(stop.seq, series(peak), "pause"));
  await settle();
  document.querySelector<HTMLButtonElement>('[data-testid="saved-runs-save-run"]')!.click();
  await settle();
  // Close the note field the save opens.
  document.querySelector<HTMLInputElement>('[data-testid="saved-card-note-input"]')?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await settle();
  return `run:s1:${start.seq}`;
}
async function restart(): Promise<void> {
  ev("SimulationEnded", { reason: "SimulationRestarted" });
  ev("SimulationRestarted");
  await settle();
}
const card = (item: string) => document.querySelector<HTMLElement>(`[data-testid="saved-card"][data-item="${item}"]`)!;

describe("RN1 mounted on flood (a2p6, notebook=1&drafts=1)", () => {
  it("the card's face: graph | map, chips; both cards on the same fixed y axis; the tools in the notebook's slot", async () => {
    const m = mountFlood("notebook=1&drafts=1");
    const heavy = await pausedRunWithSeries("heavy", 1800);
    await restart();
    const light = await pausedRunWithSeries("light", 120);
    for (const item of [heavy, light]) {
      const c = card(item);
      expect(c.dataset.face).toBe("rich");
      const svg = c.querySelector('[data-testid="run-card-svg"]')!;
      expect(svg.getAttribute("data-graph")).toBe("area");
      expect(svg.getAttribute("data-y-max")).toBe("3400");
      expect([...svg.querySelectorAll('[data-testid="run-card-tick"]')].map((t) => t.textContent)).toEqual(["0", "1700", "3400"]);
      expect(svg.getAttribute("data-points")).toBe("40");
      expect(c.querySelector('[data-testid="saved-card-picture"]')).not.toBeNull();
      expect(c.querySelector('[data-testid="run-card-map-caption"]')!.textContent).toBe("At the pause");
      // Named edit (the owner, 2026-12-09: "I approve 1-3 so you can continue."): the W-NB-rc rows are approved, so the rich cards draw with notebook=1 alone, unmarked.
      // Was: expect(c.querySelector('[data-testid="run-card-draft"]')!.textContent).toBe("[draft]").
      expect(c.querySelector('[data-testid="run-card-draft"]')).toBeNull();
      // The old test ids are kept.
      for (const id of ["saved-card-title", "saved-card-kind", "saved-card-page", "saved-card-remove", "saved-card-note"]) expect(c.querySelector(`[data-testid="${id}"]`), id).not.toBeNull();
    }
    expect([...card(heavy).querySelectorAll(".run-card-chip")].map((x) => x.textContent)).toEqual(["Rain: heavy", "Storm: long", "Water: medium", "Map: past"]);
    expect(m.tools.querySelector('[data-testid="run-cards-sort"]')).not.toBeNull();
    expect(document.getElementById("run-cards-style")).not.toBeNull();
    // At the side: the shelf's own order (newest first) whatever the sort.
    const order = () => [...document.querySelectorAll<HTMLElement>('[data-testid="saved-card"]')].map((x) => x.dataset.item);
    const sort = m.tools.querySelector<HTMLSelectElement>('[data-testid="run-cards-sort"]')!;
    sort.value = "rain";
    sort.dispatchEvent(new Event("change"));
    await settle();
    expect(order()).toEqual([light, heavy]);
    // Wide: the sort applies (rain, lightest first; then peak area, largest first); a filter that keeps none says so.
    m.left.dataset.notebook = "wide";
    await settle();
    expect(order()).toEqual([light, heavy]);
    sort.value = "peak";
    sort.dispatchEvent(new Event("change"));
    await settle();
    expect(order()).toEqual([heavy, light]);
    const kind = m.tools.querySelector<HTMLSelectElement>('[data-testid="run-cards-filter-kind"]')!;
    kind.value = "moment";
    kind.dispatchEvent(new Event("change"));
    await settle();
    expect(order()).toEqual([]);
    expect(document.querySelector<HTMLElement>('[data-testid="saved-runs-none"]')!.hidden).toBe(false);
    kind.value = "";
    kind.dispatchEvent(new Event("change"));
    await settle();
    expect(order()).toEqual([heavy, light]);
    expect(document.querySelector<HTMLElement>('[data-testid="saved-runs-none"]')!.hidden).toBe(true);
    // Selecting a card opens it (Replay's place); the pointer across it and the arrows flip through its graphs.
    const c = card(heavy);
    const details = c.querySelector("details")!;
    details.open = true;
    details.dispatchEvent(new Event("toggle"));
    details.getBoundingClientRect = () => ({ left: 0, width: 200, top: 0, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    const graphOf = () => c.querySelector('[data-testid="run-card-svg"]')!.getAttribute("data-graph");
    const yMaxOf = () => c.querySelector('[data-testid="run-card-svg"]')!.getAttribute("data-y-max");
    details.dispatchEvent(new MouseEvent("pointermove", { clientX: 60, bubbles: true }));
    expect([graphOf(), yMaxOf()]).toEqual(["gauge1", "34"]);
    details.dispatchEvent(new MouseEvent("pointermove", { clientX: 190, bubbles: true }));
    expect([graphOf(), yMaxOf()]).toEqual(["gauge3", "40"]);
    details.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    expect(graphOf()).toBe("gauge2");
    expect(c.querySelectorAll(".run-card-dot-on").length).toBe(1);
    expect(c.querySelector(".run-card-dot-on")!.getAttribute("data-graph")).toBe("gauge2");
    details.open = false;
    details.dispatchEvent(new Event("toggle"));
    expect(graphOf()).toBe("area");
    // Nothing of this is recorded.
    expect(record.entries().filter((e) => !["session", "student-event", "time-course", "saved", "rung", "abandoned"].includes(e.kind))).toEqual([]);
  });

  it("the picture at the peak: taken at each new maximum while running, the last kept, stored under its own key when the run is saved", async () => {
    const reads: number[][] = [[0, 0, 10], [40, 300], [250, 120], [], [310]];
    const face: RunCardFace = { ...floodRunCardFace, liveRead: () => () => ({ values: reads.shift() ?? [] }) };
    const m = mountFlood("notebook=1&drafts=1", { face });
    const start = ev("SimulationStarted", STARTED("heavy"));
    for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 1020));
    const status = m.debug.savedRuns.runCards();
    expect(status.peak).toMatchObject({ startedSeq: start.seq, best: 310, shotBest: 310, picture: true });
    expect(status.captures.map((c: { best: number }) => c.best)).toEqual([10, 300, 310]);
    const stop = ev("SimulationStopped", {});
    record.append(timeCourseDraft(stop.seq, series(310), "pause"));
    await settle();
    document.querySelector<HTMLButtonElement>('[data-testid="saved-runs-save-run"]')!.click();
    await settle();
    const item = `run:s1:${start.seq}`;
    expect((await m.content.get(peakKey(item), "picture"))!.value).toBe("data:image/jpeg;base64,SHOT3");
    await settle();
    const img = card(item).querySelector<HTMLImageElement>('[data-testid="saved-card-picture"]')!;
    expect(img.dataset.picture).toBe("peak");
    expect(img.getAttribute("src")).toBe("data:image/jpeg;base64,SHOT3");
    expect(card(item).querySelector('[data-testid="run-card-map-caption"]')!.textContent).toBe("At the peak");
    // The saved entry's pieces are as before (the picture at the peak is not one of them).
    const s = record.entries().find((e): e is SavedEntry => e.kind === "saved")!;
    expect(s.pieces).toEqual(["picture"]);
  }, 15_000);
});

describe("RN1 switch-off identity", () => {
  async function shelfHtml(search: string, face: RunCardFace | null): Promise<{ html: string; style: boolean; debugKeys: string[] }> {
    document.body.replaceChildren();
    document.getElementById("run-cards-style")?.remove();
    clock = 1_000;
    record = createRecord({ store: store(), now: () => (clock += 1000), sessionId: "s1" });
    record.setRung("a2p6");
    const m = mountFlood(search, { face });
    await pausedRunWithSeries("heavy", 1800);
    await restart();
    await pausedRunWithSeries("light", 100);
    return { html: document.body.innerHTML, style: document.getElementById("run-cards-style") !== null, debugKeys: Object.keys(m.debug.savedRuns).sort() };
  }
  it("without notebook=1 the shelf is byte-identical to a member with no face", async () => {
    // Named edit (the owner, 2026-12-09: "I approve 1-3 so you can continue."): the W-NB-rc rows are approved, so the rich cards draw with notebook=1 alone, unmarked.
    // Was: the searches also included "notebook=1" (refused while the words were drafts).
    for (const search of ["", "drafts=1", "notebook=0&drafts=1"]) {
      const withFace = await shelfHtml(search, floodRunCardFace);
      const noFace = await shelfHtml(search, null);
      expect(withFace.html, search).toBe(noFace.html);
      expect(withFace.style, search).toBe(false);
      expect(withFace.html).not.toMatch(/run-card|data-face|data-rich|saved-runs-none/);
      expect(withFace.debugKeys).toEqual(noFace.debugKeys);
      expect(m0(withFace.html)).toBeGreaterThan(0);
    }
  });
});
const m0 = (html: string): number => (html.match(/data-testid="saved-card"/g) ?? []).length;

// Plan 025, unit SB-D (SB-D7; docs/completion/025-SBD.md): the "Add to storyboard" button on a run card, only with the option.
describe("plan 025 SB-D: Add to storyboard", () => {
  async function shelf(search: string, add?: (item: { kind: "run" | "claim" | "question"; ref: string; text?: string }) => void): Promise<{ html: string; items: string[] }> {
    document.body.replaceChildren();
    document.getElementById("run-cards-style")?.remove();
    document.getElementById("story-add-style")?.remove();
    clock = 1_000;
    record = createRecord({ store: store(), now: () => (clock += 1000), sessionId: "s1" });
    record.setRung("a2p6");
    mountFlood(search, add ? { addToStoryboard: add } : {});
    const a = await pausedRunWithSeries("heavy", 1800);
    await restart();
    const b = await pausedRunWithSeries("light", 100);
    return { html: document.body.innerHTML, items: [b, a] };
  }
  it("absent: no button, and the shelf is byte-identical apart from the button and its card's mark (rich and plain cards)", async () => {
    for (const search of ["notebook=1", ""]) {
      const without = await shelf(search);
      expect(without.html, search).not.toMatch(/story-add/);
      const add = (): void => undefined;
      const withIt = await shelf(search, add);
      const buttons = [...document.querySelectorAll<HTMLElement>('[data-testid="story-add"]')];
      expect(buttons.map((x) => [x.dataset.storyKind, x.dataset.storyRef]), search).toEqual(withIt.items.map((i) => ["run", i]));
      for (const x of buttons) x.remove();
      for (const li of document.querySelectorAll("[data-story-add]")) li.removeAttribute("data-story-add");
      expect(document.body.innerHTML, search).toBe(without.html);
    }
  });
  it("a press hands the run to the storyboard, does not open the card, shows a check for about 1.2 s; nothing is recorded", async () => {
    const got: { kind: string; ref: string }[] = [];
    const { items } = await shelf("notebook=1", (i) => got.push(i));
    const n = record.entries().length;
    const c = card(items[0]!);
    const b = c.querySelector<HTMLButtonElement>('[data-testid="story-add"]')!;
    expect(b.getAttribute("aria-label")).toBe("Add to storyboard");
    b.click();
    expect(got).toEqual([{ kind: "run", ref: items[0] }]);
    expect(c.querySelector("details")!.open).toBe(false);
    expect(b.dataset.added).toBe("true");
    await new Promise((r) => setTimeout(r, 1300));
    expect(b.dataset.added).toBeUndefined();
    expect(record.entries().length).toBe(n);
  });
});
