// @vitest-environment jsdom
// Plan 019, unit G2b (docs/completion/019-G2b.md, faults 4 and 5): two setups of one companion simulation on a page
// (`companion=lab:a2p5,lab:a3p2`) share the frame key `lab` in the record (plan 016 L3; the record stays per simulation
// key, OL12). The setup of each framed entry is derived from the page's `ModelShown` entries (evidence/frames.ts
// `setupsOf`), never stored, and used wherever a key must be unique: the record's run trackers, an item's runs, the
// picker's runs, a linked piece's pair. Every record here is SYNTHETIC, built through the app's own record.
import type { EvidenceDraft, EvidenceEntry, SavedEntry, StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "./record";
import { itemIdOf } from "./saved";
import { createMemoryStore, type EvidenceStore } from "./store";
import { deriveRunCores } from "./runs";
import { frameView, itemView, modelShownDraft, setupKey, setupPage, setupsOf, setupView } from "./frames";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { labAdapter } from "../sims/lab/adapter";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";
import { linkedPieces } from "../claims/linked";
import { FLOOD_LAB_LINKS } from "../curricula/geo-flood-678/lab";
import { companionItemChoices } from "../features/flood-statement";

const ev = (name: string, data: unknown = {}): StreamEvent => ({ name, data, at: 0 });
const floodStarted = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const floodEnded = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });

let t = 1_000;
function load(store: EvidenceStore, sessionId: string): EvidenceRecord {
  const r = createRecord({ store, now: () => ++t, sessionId, runLifecycle: floodRunLifecycle });
  r.addFrame("lab", labRunLifecycle);
  return r;
}
const show = (r: EvidenceRecord, from: string, to: string, frame: string | null): EvidenceEntry => r.append(modelShownDraft(from, to, frame));
const save = (r: EvidenceRecord, sessionId: string, startedSeq: number, frame?: string): SavedEntry =>
  r.append({ kind: "saved", item: itemIdOf({ sessionId, startedSeq, pausedSeq: null }), itemKind: "run", sessionId, startedSeq, pausedSeq: null, page: "open", pieces: [], reproducible: false, reason: "test", ...(frame ? { frame } : {}) } as EvidenceDraft) as SavedEntry;

// The story: on page `open`, the a2p5 setup's span is started then paused (open); the student switches to the a3p2
// setup (allowed: nothing runs, O2b) and starts, pauses and resets a span there. Before G2b one tracker per frame read
// a3p2's StartedModel as resuming a2p5's span, and a3p2's Reset as completing it.
function twoSetups() {
  const store = createMemoryStore([], "flooding-model");
  const r = load(store, "s1");
  r.setRung("open");
  show(r, "flooding-model", "lab:a2p5", "lab");
  const a = r.appendStreamEvent(ev("StartedModel"), "lab")!;
  r.appendStreamEvent(ev("StoppedModel"), "lab");
  show(r, "lab:a2p5", "lab:a3p2", "lab");
  const b = r.appendStreamEvent(ev("StartedModel"), "lab")!;
  r.appendStreamEvent(ev("StoppedModel"), "lab");
  const savedB = save(r, "s1", b.seq, "lab");
  const resetB = r.appendStreamEvent(ev("ReloadedModel"), "lab")!;
  return { store, r, a, b, savedB, resetB };
}

describe("G2b: the setup of a framed entry (evidence/frames.ts)", () => {
  it("setupsOf places each Lab entry on the tab last shown into its frame; the page's own entries have none", () => {
    const { r, a, b, savedB } = twoSetups();
    const setups = setupsOf(r.entries());
    expect(setups.get(a.seq)).toBe("lab:a2p5");
    expect(setups.get(b.seq)).toBe("lab:a3p2");
    expect(setups.get(savedB.seq)).toBe("lab:a3p2");
    expect(r.entries().filter((e) => e.kind === "rung" || e.kind === "session").every((e) => !setups.has(e.seq))).toBe(true);
    expect(setupPage("lab:a3p2", "lab")).toBe("a3p2");
    expect(setupPage("flooding-model", "lab")).toBeNull();
    expect(setupKey("lab", null)).toBe("lab");
    expect(setupKey("lab", "lab:a2p5")).not.toBe(setupKey("lab", "lab:a3p2"));
  });

  it("a record with no ModelShown into the frame: every Lab entry's setup is null and setupView is frameView", () => {
    const r = load(createMemoryStore([], "flooding-model"), "s");
    r.appendStreamEvent(ev("StartedModel"), "lab");
    r.appendStreamEvent(ev("ReloadedModel"), "lab");
    expect([...setupsOf(r.entries()).values()]).toEqual([null, null]);
    expect(setupView(r.entries(), "lab", null)).toEqual(frameView(r.entries(), "lab"));
  });

  it("each setup's view gives its own spans: a2p5 one open span, a3p2 one completed span (not one merged span)", () => {
    const { r, a, b, resetB, savedB } = twoSetups();
    const spans = (entries: readonly EvidenceEntry[]) => deriveRunCores(entries, labRunLifecycle).map((c) => [c.core.startedSeq, c.core.endedSeq]);
    // Over the frame as a whole, a3p2's start is read as resuming a2p5's span (the fault).
    expect(spans(frameView(r.entries(), "lab"))).toEqual([[a.seq, resetB.seq]]);
    expect(spans(setupView(r.entries(), "lab", "lab:a3p2"))).toEqual([[b.seq, resetB.seq]]);
    expect(spans(setupView(r.entries(), "lab", "lab:a2p5"))).toEqual([]);
    expect(spans(itemView(r.entries(), savedB))).toEqual([[b.seq, resetB.seq]]);
  });
});

describe("G2b: the record's run trackers are per setup (evidence/record.ts)", () => {
  it("a reload abandons a2p5's open span, and only it (one tracker per frame abandoned nothing: its span had been completed by a3p2's Reset)", () => {
    const { store, a } = twoSetups();
    const again = load(store, "s2");
    expect(again.entries().filter((e) => e.kind === "abandoned").map((e) => e.kind === "abandoned" && e.startedSeq)).toEqual([a.seq]);
    // A third load adds no abandonment again.
    const third = load(store, "s3");
    expect(third.entries().filter((e) => e.kind === "abandoned")).toHaveLength(1);
  });

  it("live: a3p2's StartedModel opens its own span while a2p5's is paused; a reload then abandons both", () => {
    const store = createMemoryStore([], "flooding-model");
    const r = load(store, "s1");
    show(r, "flooding-model", "lab:a2p5", "lab");
    const a = r.appendStreamEvent(ev("StartedModel"), "lab")!;
    r.appendStreamEvent(ev("StoppedModel"), "lab");
    show(r, "lab:a2p5", "lab:a3p2", "lab");
    const b = r.appendStreamEvent(ev("StartedModel"), "lab")!;
    r.appendStreamEvent(ev("StoppedModel"), "lab");
    const again = load(store, "s2");
    expect(again.entries().filter((e) => e.kind === "abandoned").map((e) => e.kind === "abandoned" && e.startedSeq)).toEqual([a.seq, b.seq]);
  });

  it("one setup only: the same abandoned entries as one tracker per frame", () => {
    const store = createMemoryStore([], "flooding-model");
    const r = load(store, "s1");
    show(r, "flooding-model", "lab:a2p5", "lab");
    const a = r.appendStreamEvent(ev("StartedModel"), "lab")!;
    r.appendStreamEvent(ev("StartedModel"), "lab");
    const again = load(store, "s2");
    expect(again.entries().filter((e) => e.kind === "abandoned").map((e) => e.kind === "abandoned" && e.startedSeq)).toEqual([a.seq]);
  });
});

describe("G2b: the picker's Lab choices are per setup (features/flood-statement.ts companionItemChoices)", () => {
  it("a saved, completed a3p2 span is offered as that setup's run 1; a2p5's open span offers nothing", () => {
    window.history.replaceState(null, "", "/?sim=flooding-model&page=open&companion=lab:a2p5,lab:a3p2&drafts=1");
    const { r, savedB } = twoSetups();
    const choices = companionItemChoices(r.entries(), [{ sim: "lab", adapter: labAdapter }]);
    expect(choices.map((c) => [c.run, c.item])).toEqual([[1, savedB.item]]);
  });
});

describe("G2b: the idea path of claims/linked.ts reads a Lab item saved on page open by its setup", () => {
  function idea(setup: "lab:a2p5" | "lab:a3p2") {
    const r = load(createMemoryStore([], "flooding-model"), "s1");
    r.setRung("open");
    const f = r.appendStreamEvent(floodStarted)!;
    r.appendStreamEvent(floodEnded);
    const flood = save(r, "s1", f.seq);
    show(r, "flooding-model", setup, "lab");
    const s = r.appendStreamEvent(ev("StartedModel"), "lab")!;
    r.appendStreamEvent(ev("StoppedModel"), "lab");
    const lab = save(r, "s1", s.seq, "lab");
    r.appendStreamEvent(ev("ReloadedModel"), "lab");
    show(r, setup, "flooding-model", null);
    const w = r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "an idea", because: "", frame: null, evidence: [], ideaSource: "student" } as EvidenceDraft);
    r.append({ kind: "attachment", op: "attach", item: lab.item, stance: "supports", thinkingSeq: w.seq } as EvidenceDraft);
    r.append({ kind: "attachment", op: "attach", item: flood.item, stance: "supports", thinkingSeq: w.seq } as EvidenceDraft);
    return { entries: r.entries(), lab, flood, w };
  }

  it("a Lab span saved on page open with the a2p5 setup shown pairs ST-F-034 with ST-F-011", () => {
    const { entries, lab, flood, w } = idea("lab:a2p5");
    expect(lab.page).toBe("open");
    const pieces = linkedPieces(entries, FLOOD_LAB_LINKS);
    expect(pieces.map((p) => [p.source, p.seq, p.pair.mechanism, p.pair.effect])).toEqual([["idea", w.seq, "ST-F-034", "ST-F-011"]]);
    expect(pieces[0]!.mechanismItems).toEqual([{ sim: "lab", frame: "lab", kind: "saved", ref: lab.item, page: "open" }]);
    expect(pieces[0]!.effectItems).toEqual([{ sim: "flooding-model", frame: null, kind: "saved", ref: flood.item, page: "open" }]);
  });

  it("the same with the a3p2 setup shown pairs ST-F-035 with ST-F-014", () => {
    const { entries, w } = idea("lab:a3p2");
    expect(linkedPieces(entries, FLOOD_LAB_LINKS).map((p) => [p.source, p.seq, p.pair.mechanism, p.pair.effect])).toEqual([["idea", w.seq, "ST-F-035", "ST-F-014"]]);
  });
});
