// @vitest-environment jsdom
// Plan 011, unit F8: the free-text box on flood pages behind `facts=1`.
// Off (a list of URLs) or on another simulation: nothing is mounted, subscribed
// or written. On flood: each saved version is a `thinking` entry with a null
// frame; a revision is a new version; an unchanged save writes nothing; the
// words are restored per page; no action is dispatched.
import type { EvidenceEntry, StreamEvent, ThinkingEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { floodThinkingFact } from "../sims/flooding-model/facts/thinking";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { FLOOD_WORDS_UNREVIEWED, mountFloodWords } from "./flood-words";

const PAGE = "a2p1";
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });

let t = 1_000;
const newRecord = (page = PAGE): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "f8-test", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  return r;
};
const thinking = (r: EvidenceRecord): ThinkingEntry[] => r.entries().filter((e): e is ThinkingEntry => e.kind === "thinking");

const OFF = [
  "",
  "?sim=flooding-model&page=a2p1",
  "?sim=flooding-model&page=a2p1&facts=0",
  "?sim=flooding-model&page=a2p1&facts=true",
  "?sim=flooding-model&page=a2p1&statements=1",
  "?sim=flooding-model&page=a2p1&engine=causal",
  "?sim=flooding-model&page=a2p1&Facts=1",
];

describe("mountFloodWords", () => {
  let app: HTMLElement;
  beforeEach(() => {
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
  });
  const ctxFor = (key: string) => ({ sim: { key } as never, surface: createSurface(app), debug: {} as never });

  it("switch off: nothing mounted, subscribed or written, for every URL in the list", () => {
    for (const url of OFF) {
      const ctx = ctxFor("flooding-model");
      const r = newRecord();
      const subscribe = vi.spyOn(r, "subscribe");
      const append = vi.spyOn(r, "append");
      const before = app.outerHTML;
      expect(mountFloodWords(ctx, r, PAGE, url), url).toBeNull();
      expect(app.outerHTML, url).toBe(before);
      expect(Object.keys(ctx.debug), url).toEqual([]);
      expect(subscribe, url).not.toHaveBeenCalled();
      expect(append, url).not.toHaveBeenCalled();
      expect(r.entries().map((e) => e.kind), url).toEqual(["session", "rung"]);
    }
  });

  it("on wildfire, even with facts=1: nothing mounted, subscribed or written", () => {
    const ctx = ctxFor("wildfire-model");
    const r = newRecord("a2p5");
    const subscribe = vi.spyOn(r, "subscribe");
    const append = vi.spyOn(r, "append");
    const before = app.outerHTML;
    expect(mountFloodWords(ctx, r, "a2p5", "?sim=wildfire-model&page=a2p5&facts=1")).toBeNull();
    expect(app.outerHTML).toBe(before);
    expect(Object.keys(ctx.debug)).toEqual([]);
    expect(subscribe).not.toHaveBeenCalled();
    expect(append).not.toHaveBeenCalled();
    expect(ctx.surface.root.dataset.words).toBeUndefined();
  });

  it("on flood: writes and revises a thought; each version is a null-frame thinking entry; the fact carries the latest seq", () => {
    const ctx = ctxFor("flooding-model");
    const r = newRecord();
    const feature = mountFloodWords(ctx, r, PAGE, "?sim=flooding-model&page=a2p1&facts=1")!;
    const area = app.querySelector<HTMLTextAreaElement>('[data-testid="flood-words-text"]')!;
    const save = app.querySelector<HTMLButtonElement>('[data-testid="flood-words-save"]')!;
    const status = app.querySelector<HTMLElement>('[data-testid="flood-words-status"]')!;
    expect(app.querySelector('[data-testid="thinking-frame-variable"]')).toBeNull();
    expect(floodThinkingFact(r.entries(), PAGE)).toEqual({ versionSeqs: [], latestSeq: null, latestVersion: null });

    save.click();
    expect(status.textContent).toBe(FLOOD_WORDS_UNREVIEWED.nothingYet);
    expect(thinking(r)).toHaveLength(0);

    area.value = "More rain makes a bigger flood.";
    save.click();
    area.value = "More rain makes a bigger flood, and a longer storm too.";
    area.dispatchEvent(new Event("input", { bubbles: true }));
    save.click();
    save.click();
    expect(status.textContent).toBe(FLOOD_WORDS_UNREVIEWED.alreadySaved);

    const v = thinking(r);
    expect(v.map((e) => [e.version, e.previousSeq, e.text])).toEqual([
      [1, null, "More rain makes a bigger flood."],
      [2, v[0]!.seq, "More rain makes a bigger flood, and a longer storm too."],
    ]);
    for (const e of v) expect(e).toMatchObject({ box: "think", frame: null, because: "", evidence: [], ideaSource: "student", kept: false, rung: PAGE });
    const fact = feature.thinking();
    expect(fact).toEqual({ versionSeqs: [v[0]!.seq, v[1]!.seq], latestSeq: v[1]!.seq, latestVersion: 2 });
    expect((ctx.debug as any).floodWords.thinking()).toEqual(fact);
    expect(r.entries().some((e) => e.kind === "action-dispatched")).toBe(false);
  });

  it("cites a completed run, restores on reload, and a save on blur writes a version", () => {
    const ctx = ctxFor("flooding-model");
    const r = newRecord();
    for (const e of [started, ended]) r.appendStreamEvent(e);
    mountFloodWords(ctx, r, PAGE, "?facts=1");
    const area = app.querySelector<HTMLTextAreaElement>('[data-testid="flood-words-text"]')!;
    const sel = app.querySelector<HTMLSelectElement>('[data-testid="flood-words-run"]')!;
    expect(Array.from(sel.options).map((o) => o.value)).toEqual(["", "1"]);
    area.value = "Heavy rain floods the town.";
    sel.value = "1";
    area.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: null }));
    const [v1] = thinking(r);
    expect(v1).toMatchObject({ version: 1, text: "Heavy rain floods the town.", evidence: [{ kind: "run", run: 1 }], frame: null });

    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
    const ctx2 = ctxFor("flooding-model");
    const again = mountFloodWords(ctx2, r, PAGE, "?facts=1")!;
    expect(again.values()).toEqual({ text: "Heavy rain floods the town.", run: 1 });
    // another page of the record has none of it
    expect(floodThinkingFact(r.entries(), "a2p6")).toEqual({ versionSeqs: [], latestSeq: null, latestVersion: null });
  });
});

describe("the entries are ordinary record entries", () => {
  it("a thinking entry with a null frame is the shape the record already allows", () => {
    const r = newRecord();
    const e: EvidenceEntry = r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "x", because: "", frame: null, evidence: [], ideaSource: "student", kept: false });
    expect(e.kind).toBe("thinking");
  });
});
