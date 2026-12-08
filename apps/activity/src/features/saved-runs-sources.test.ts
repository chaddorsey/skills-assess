// @vitest-environment jsdom
// Plan 016, unit L6c (docs/plans/2026-12-05-016-feat-lab-water-model-linked-to-flood-explorer-plan.md, 6b.3 L6,
// "Amended 2026-12-07 by the orchestrator after L6's bail-out"): on a page with a companion, the common shelf takes one
// source per frame (phase, run port, capture). The page's own is the first; features/companion.ts adds a companion
// frame's once the frame exists (`addSource`) and says which model is in view (`show`). Each source's phase reads only
// its own frame's stream events; "Save this run" offers the run of the model in view; a companion's save writes
// `frame` on the `saved` entry; each card is built by its frame's member; Replay goes through the item's frame's source.
import type { EvidenceEntry, SavedEntry, SimPage } from "@hazbot/contracts";
import type { CaptureResult } from "@hazbot/sim-host";
import { beforeEach, describe, expect, it } from "vitest";
import { createMemoryContent } from "../evidence/content";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import type { EvidenceStore } from "../evidence/store";
import { FLOOD_PAGES, floodAdapter } from "../sims/flooding-model/adapter";
import { labAdapter } from "../sims/lab/adapter";
import type { FeatureContext } from "../main";
import { SAVED_RUNS_WORDS, mountSavedRuns, type CapturePort, type FrameSource, type RunPort } from "./saved-runs";

const FLOOD_STARTED = { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] };
const LAB_STARTED = { rainProbability: 0.5, template: "state/low-res/water-table-low.json", seed: 7 };

function persistedStore(): EvidenceStore {
  const entries: EvidenceEntry[] = [];
  return { persisted: true, load: () => [], append: (e) => void entries.push(e) };
}
let clock = 1_000;
let record: EvidenceRecord;
const ev = (name: string, data: unknown = {}, frame?: string) => record.appendStreamEvent({ name, data, at: clock }, frame)!;
const settle = async (): Promise<void> => {
  for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0));
};
const q = (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLElement;
const SIM = { ...floodAdapter, pages: { list: FLOOD_PAGES as readonly SimPage[], query: floodAdapter.pages.query } };
const noHook: RunPort = { read: () => ({ ok: false, reason: "no-run-hook" }), modelState: () => null, build: () => null, replayer: () => null };
const capture = (picture: string): CapturePort => ({ register: () => true, take: async (): Promise<CaptureResult> => ({ ok: true, picture, width: 480, height: 318, differing: 0.6 }) });

beforeEach(() => {
  document.body.replaceChildren();
  window.history.replaceState(null, "", "/?sim=flooding-model&page=open&open=1&companion=lab:a2p5&drafts=1");
  clock = 1_000;
  record = createRecord({ store: persistedStore(), now: () => (clock += 1000), sessionId: "s1" });
  record.setRung("open");
});

function mount() {
  const root = document.createElement("main");
  document.body.append(root);
  const frame = document.createElement("iframe");
  frame.setAttribute("src", "/sim/flooding-model/index.html?preset=past");
  const host = { subscribeState: () => () => undefined, subscribeHello: () => () => undefined };
  const debug: Record<string, any> = {};
  const ctx = { sim: SIM, surface: { root, thinking: root }, frame, host, debug } as unknown as FeatureContext;
  const content = createMemoryContent("flooding-model");
  const feature = mountSavedRuns(ctx, record, capture("data:image/jpeg;base64,F"), { content, run: noHook })!;
  const labFrame = document.createElement("iframe");
  labFrame.setAttribute("src", "/sim/lab/index.html?interactive=water-table");
  const hellos: (() => void)[] = [];
  const lab: FrameSource = {
    id: "lab:a2p5",
    frame: "lab",
    sim: labAdapter,
    run: noHook,
    capture: capture("data:image/jpeg;base64,L"),
    liveFrame: labFrame,
    subscribeHello: (fn) => {
      hellos.push(fn);
      return () => undefined;
    },
  };
  return { feature, debug, lab, hellos };
}

const savedOf = (item: string) => record.entries().find((e): e is SavedEntry => e.kind === "saved" && e.item === item);

describe("L6c: one source per frame on a companion page", () => {
  it("a flood run and a Lab span are each saved from the model in view; the Lab's entry carries frame lab; each card by its frame's member", async () => {
    const m = mount();
    const flood = ev("SimulationStarted", FLOOD_STARTED);
    ev("SimulationStopped", {});
    await settle();
    q("saved-runs-save-run").click();
    await settle();
    await new Promise((r) => setTimeout(r, 0));
    const floodItem = `run:s1:${flood.seq}`;
    expect(savedOf(floodItem)).toBeDefined();
    expect("frame" in savedOf(floodItem)!).toBe(false);

    // The companion frame exists, and is shown: the flood run is no longer offered (it is the other model's).
    expect(m.feature.addSource(m.lab)).toBe(true);
    expect(m.feature.addSource(m.lab)).toBe(false);
    m.feature.show("lab:a2p5");
    await settle();
    expect(q("saved-runs-save").hidden).toBe(true);

    const lab = ev("StartedModel", LAB_STARTED, "lab");
    ev("StoppedModel", { rainProbability: 0.5 }, "lab");
    await settle();
    const sources = m.debug.savedRuns.sources();
    expect(sources.shown).toBe("lab:a2p5");
    expect(sources.sources.map((s: any) => [s.id, s.frame, s.sim, s.phase.phase])).toEqual([
      [null, null, "flooding-model", "paused"],
      ["lab:a2p5", "lab", "lab", "paused"],
    ]);
    // Each phase read only its own frame's events.
    expect(sources.sources[0].phase.startedSeq).toBe(flood.seq);
    expect(sources.sources[1].phase.startedSeq).toBe(lab.seq);
    expect(q("saved-runs-save-run").hidden).toBe(false);
    q("saved-runs-save-run").click();
    await settle();
    await new Promise((r) => setTimeout(r, 0));
    const labItem = `run:s1:${lab.seq}`;
    expect(savedOf(labItem)).toMatchObject({ item: labItem, startedSeq: lab.seq, page: "open", frame: "lab", reproducible: false, pieces: ["picture"] });

    // Both cards; the Lab's by the Lab member (its draft setup lines), the flood run's by flood's.
    const cards = m.debug.savedRuns.cards() as { item: string; setup: string[]; kindLabel: string }[];
    expect(cards.map((c) => c.item)).toEqual([labItem, floodItem]);
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: each line ending " [draft]"): approved, unmarked.
    expect(cards[0]!.setup).toEqual(["Starting Water Level: Low", "Rain amount: 0.5"]);
    expect(cards[0]!.kindLabel).toBe(SAVED_RUNS_WORDS.running);
    expect(cards[1]!.setup.some((l) => l.includes("Rain amount"))).toBe(false);
    expect([...document.querySelectorAll('[data-testid="saved-card"]')].map((li) => li.getAttribute("data-item"))).toEqual([labItem, floodItem]);

    // Back to the page's own model: its run is saved already, so only its paused moment is offered; nothing of the Lab's.
    m.feature.show(null);
    await settle();
    expect(m.debug.savedRuns.status().offer).toEqual({ run: null, moment: { startedSeq: flood.seq, pausedSeq: flood.seq + 1, item: `moment:s1:${flood.seq}:${flood.seq + 1}` } });
    expect([q("saved-runs-save-run").hidden, q("saved-runs-save-moment").hidden]).toEqual([true, false]);
  });

  it("a companion item has no Replay offer until its frame's source exists, then the offer comes from that source's member and run hook", async () => {
    const m = mount();
    m.feature.addSource(m.lab);
    m.feature.show("lab:a2p5");
    const lab = ev("StartedModel", LAB_STARTED, "lab");
    ev("StoppedModel", {}, "lab");
    await settle();
    q("saved-runs-save-run").click();
    await settle();
    await new Promise((r) => setTimeout(r, 0));
    const item = `run:s1:${lab.seq}`;
    // Saved with no run hook: not reproducible, so the Lab source says why (plan 005's words), as the page's own would.
    expect(m.debug.savedRuns.replayOffers()).toEqual([{ item, offer: { shown: false, why: expect.stringMatching(/^This can't be replayed: /) }, label: null }]);

    // A second page load's shelf, where the Lab frame has not been created: no source of frame lab, no offer, no words.
    document.body.replaceChildren();
    const again = mount();
    await settle();
    expect(again.debug.savedRuns.replayOffers()).toEqual([{ item, offer: { shown: false, why: null }, label: null }]);
    // A hello of the Lab frame registers its capture and hands the phase over (idle keeps the save window).
    again.feature.addSource(again.lab);
    expect(again.hellos).toHaveLength(1);
    again.hellos[0]!();
    await settle();
    expect(again.debug.savedRuns.sources().sources[1].phase.phase).not.toBe("running");
  });
});
