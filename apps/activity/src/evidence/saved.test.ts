// @vitest-environment jsdom
// jsdom only because iframe-phone (imported by @hazbot/sim-host's LARA host)
// touches `window` when imported. The host here has a fake endpoint.
import { describe, expect, it } from "vitest";
import { createLaraHost, type EndpointHandlers, type LaraEndpoint } from "@hazbot/sim-host";
import type { EvidenceDraft, EvidenceEntry, SavedEntry } from "@hazbot/contracts";
import { createRecord, type EvidenceRecord } from "./record";
import { createMemoryStore } from "./store";
import {
  attachmentsOf,
  currentAttachments,
  itemIdOf,
  itemOf,
  NOT_REPRODUCIBLE,
  NOT_REPRODUCIBLE_BEFORE_REPLAY,
  REPLAY_PIECE_FORMAT,
  replayStatus,
  reproducibleWords,
  pairState,
  savedRunProblem,
  sessionAt,
  shelf,
  wordingOf,
} from "./saved";
import { wildfireRunLifecycle } from "../sims/wildfire-model/run-lifecycle";
import { createLadder } from "../engine/ladder/index";

// Plan 005, unit V1 (K2–K4, K8; assessment A5, A9).

const ended = (reason: string) => ({ reason, outcome: {} });

function newRecord(sessionId = "s1", initial: readonly EvidenceEntry[] = []) {
  let clock = 0;
  const r = createRecord({ store: createMemoryStore(initial), now: () => (clock += 1000), sessionId });
  r.setRung("a2p3");
  return r;
}
const ev = (r: EvidenceRecord, name: string, data: unknown = {}) => r.appendStreamEvent({ name, data, at: 0 })!;

// The `saved` draft for a run or moment, from the record (as V2 will build it).
function savedDraft(r: EvidenceRecord, startedSeq: number, pausedSeq: number | null = null): Extract<EvidenceDraft, { kind: "saved" }> {
  const id = itemOf(r.entries(), startedSeq, pausedSeq)!;
  return { kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY };
}

function think(r: EvidenceRecord, text: string, previousSeq: number | null, version: number, kept = false) {
  return r.append({ kind: "thinking", box: "think", version, previousSeq, text, because: "", frame: null, evidence: [], ideaSource: "student", kept });
}

describe("identity (K2)", () => {
  it("two runs with the same ordinal in two sessions get different ids; two moments in one run get different ids", () => {
    // Two records (before and after "Start over"): the same seqs, the same ordinal 1.
    const ids: string[] = [];
    for (const session of ["s-a", "s-b"]) {
      const r = newRecord(session);
      const start = ev(r, "SimulationStarted");
      ev(r, "SimulationEnded", ended("ByItself"));
      ids.push(itemOf(r.entries(), start.seq)!.item);
    }
    expect(ids).toEqual(["run:s-a:3", "run:s-b:3"]);
    const r = newRecord();
    const start = ev(r, "SimulationStarted");
    const stop1 = ev(r, "SimulationStopped");
    ev(r, "SimulationStarted");
    const stop2 = ev(r, "SimulationStopped");
    const m1 = itemOf(r.entries(), start.seq, stop1.seq)!;
    const m2 = itemOf(r.entries(), start.seq, stop2.seq)!;
    expect([m1.item, m2.item]).toEqual(["moment:s1:3:4", "moment:s1:3:6"]);
    expect(m1.itemKind).toBe("moment");
    expect(itemOf(r.entries(), start.seq)!.item).toBe("run:s1:3");
  });

  it("the session is the one in force at the run's start, and the page is the run's", () => {
    const r = newRecord("first");
    const start = ev(r, "SimulationStarted");
    const next = createRecord({ store: createMemoryStore(r.entries()), sessionId: "second" });
    next.setRung("a2p4");
    expect(sessionAt(next.entries(), start.seq)).toBe("first");
    expect(itemOf(next.entries(), start.seq)).toMatchObject({ sessionId: "first", page: "a2p3", item: "run:first:3" });
    // Not a start, or a stop not after it: no item.
    expect(itemOf(r.entries(), 1)).toBeNull();
    expect(itemOf(r.entries(), start.seq, 2)).toBeNull();
    expect(itemIdOf({ sessionId: "x", startedSeq: 9, pausedSeq: null })).toBe("run:x:9");
  });
});

describe("the entries (K3) and the record", () => {
  it("are stamped by the assist hook and come out unaided through the ladder's hook (no target shows them)", () => {
    let clock = 0;
    const entries: EvidenceEntry[] = [];
    const r0 = createRecord({ store: createMemoryStore(entries), now: () => (clock += 1000), sessionId: "s1" });
    const ladder = createLadder({ dispatch: () => { throw new Error("no dispatch"); }, append: (d) => r0.append(d), now: () => clock, schedule: () => () => {} });
    const r = createRecord({ store: createMemoryStore(r0.entries()), now: () => (clock += 1000), sessionId: "s1", assist: (s) => ladder.assist(s) });
    r.setRung("a2p3");
    const start = ev(r, "SimulationStarted");
    ev(r, "SimulationEnded", ended("ByItself"));
    const saved = r.append(savedDraft(r, start.seq)) as SavedEntry;
    const v1 = think(r, "Drought makes fires spread faster", null, 1);
    const attach = r.append({ kind: "attachment", op: "attach", item: saved.item, stance: "supports", thinkingSeq: v1.seq });
    const unsaved = r.append({ kind: "unsaved", item: saved.item });
    for (const e of [saved, attach, unsaved]) expect([(e as SavedEntry).assistance, (e as SavedEntry).supportSeq]).toEqual(["unaided", null]);
    // Exact key order (the exported bytes).
    expect(Object.keys(saved)).toEqual(["seq", "at", "rung", "kind", "item", "itemKind", "sessionId", "startedSeq", "pausedSeq", "page", "pieces", "reproducible", "reason", "assistance", "supportSeq"]);
    expect(Object.keys(attach)).toEqual(["seq", "at", "rung", "kind", "op", "item", "stance", "thinkingSeq", "assistance", "supportSeq"]);
    expect(Object.keys(unsaved)).toEqual(["seq", "at", "rung", "kind", "item", "assistance", "supportSeq"]);
    // An attachment is its own entry: no new thinking version.
    expect(r.entries().filter((e) => e.kind === "thinking")).toHaveLength(1);
  });

  it("refuses a malformed or unlinked entry before it takes a seq", () => {
    const r = newRecord();
    const start = ev(r, "SimulationStarted");
    const n = r.entries().length;
    const good = savedDraft(r, start.seq);
    expect(() => r.append({ ...good, startedSeq: 2, item: "run:s1:2" })).toThrow(/saved entry refused: startedSeq 2 is not a run/);
    expect(() => r.append({ ...good, item: "run:s1:99" })).toThrow(/not the id of its session/);
    expect(() => r.append({ ...good, page: "a2p4" })).toThrow(/happened on page a2p3/);
    expect(() => r.append({ ...good, reproducible: false, reason: null })).toThrow(/needs a reason/);
    expect(() => r.append({ ...good, extra: 1 } as unknown as EvidenceDraft)).toThrow(/"extra" is not part of a saved entry/);
    expect(() => r.append({ kind: "unsaved", item: good.item })).toThrow(/was never saved/);
    r.append(good);
    expect(() => r.append({ kind: "attachment", op: "attach", item: good.item, stance: "supports", thinkingSeq: start.seq })).toThrow(/not a version of the think box/);
    expect(() => r.append({ kind: "attachment", op: "attach", item: good.item, stance: "refutes" as "supports", thinkingSeq: 1 })).toThrow(/stance/);
    expect(r.entries()).toHaveLength(n + 1);
    expect(savedRunProblem({ kind: "session" })).toBeNull();
  });
});

describe("the shelf", () => {
  it("saved then unsaved for one id gives an empty shelf; both entries remain", () => {
    const r = newRecord();
    const start = ev(r, "SimulationStarted");
    ev(r, "SimulationEnded", ended("ByItself"));
    const saved = r.append(savedDraft(r, start.seq)) as SavedEntry;
    expect(shelf(r.entries()).map((e) => e.item)).toEqual([saved.item]);
    r.append({ kind: "unsaved", item: saved.item });
    expect(shelf(r.entries())).toEqual([]);
    expect(r.entries().filter((e) => e.kind === "saved" || e.kind === "unsaved").map((e) => e.kind)).toEqual(["saved", "unsaved"]);
  });

  it("holds runs and moments in order of saving; saving an item again after removing it puts it back at the end", () => {
    const r = newRecord();
    const start = ev(r, "SimulationStarted");
    const stop = ev(r, "SimulationStopped");
    const run = r.append(savedDraft(r, start.seq)) as SavedEntry;
    const moment = r.append(savedDraft(r, start.seq, stop.seq)) as SavedEntry;
    r.append({ kind: "unsaved", item: run.item });
    r.append(savedDraft(r, start.seq));
    expect(shelf(r.entries()).map((e) => e.item)).toEqual([moment.item, run.item]);
  });
});

describe("the attachments of an idea (K4; A5: the think box)", () => {
  function setup() {
    const r = newRecord();
    const items: string[] = [];
    for (let i = 0; i < 3; i++) {
      const start = ev(r, "SimulationStarted");
      ev(r, "SimulationEnded", ended("ByItself"));
      items.push((r.append(savedDraft(r, start.seq)) as SavedEntry).item);
    }
    return { r, items };
  }
  const attach = (r: EvidenceRecord, op: "attach" | "detach" | "keep", item: string, stance: "supports" | "against", thinkingSeq: number) =>
    r.append({ kind: "attachment", op, item, stance, thinkingSeq });

  it("attach, attach, detach gives one attachment", () => {
    const { r, items } = setup();
    const v1 = think(r, "Drought makes fires spread faster", null, 1);
    attach(r, "attach", items[0]!, "supports", v1.seq);
    attach(r, "attach", items[1]!, "against", v1.seq);
    attach(r, "detach", items[0]!, "supports", v1.seq);
    expect(attachmentsOf(r.entries(), v1.seq).map((a) => [a.item, a.stance])).toEqual([[items[1], "against"]]);
  });

  it("a version made by 'I still think this' inherits", () => {
    const { r, items } = setup();
    const v1 = think(r, "Drought makes fires spread faster", null, 1);
    attach(r, "attach", items[0]!, "supports", v1.seq);
    const v2 = think(r, "Drought makes fires spread faster", v1.seq, 2, true);
    expect(wordingOf(r.entries(), v2.seq)).toBe(v1.seq);
    expect(currentAttachments(r.entries()).map((a) => a.item)).toEqual([items[0]]);
    // An attachment made on the kept version belongs to the same wording.
    attach(r, "attach", items[1]!, "against", v2.seq);
    expect(attachmentsOf(r.entries(), v1.seq).map((a) => a.item)).toEqual([items[0], items[1]]);
  });

  it("a keep entry ties an attachment to a new wording; without it the new wording has none and the earlier still shows its own", () => {
    const { r, items } = setup();
    const v1 = think(r, "Drought makes fires spread faster", null, 1);
    attach(r, "attach", items[0]!, "supports", v1.seq);
    attach(r, "attach", items[1]!, "against", v1.seq);
    // "Leave them": the new wording is saved and nothing else is appended.
    const v2 = think(r, "Dry grass makes fires spread faster", v1.seq, 2);
    expect(attachmentsOf(r.entries(), v2.seq)).toEqual([]);
    expect(attachmentsOf(r.entries(), v1.seq).map((a) => [a.item, a.stance])).toEqual([[items[0], "supports"], [items[1], "against"]]);
    // "Keep": one keep entry per attachment, tied to the new wording.
    const v3 = think(r, "Dry grass and wind make fires spread faster", v2.seq, 3);
    attach(r, "keep", items[0]!, "supports", v3.seq);
    expect(currentAttachments(r.entries()).map((a) => [a.item, a.stance])).toEqual([[items[0], "supports"]]);
    expect(attachmentsOf(r.entries(), v1.seq)).toHaveLength(2);
  });

  it("a stance change is a detach and an attach; an item removed from the shelf stays attached", () => {
    const { r, items } = setup();
    const v1 = think(r, "Wind matters", null, 1);
    attach(r, "attach", items[2]!, "supports", v1.seq);
    attach(r, "detach", items[2]!, "supports", v1.seq);
    attach(r, "attach", items[2]!, "against", v1.seq);
    r.append({ kind: "unsaved", item: items[2]! });
    expect(currentAttachments(r.entries()).map((a) => [a.item, a.stance])).toEqual([[items[2], "against"]]);
  });

  it("no idea yet: no attachments; the maybe box is not the idea", () => {
    const { r } = setup();
    expect(currentAttachments(r.entries())).toEqual([]);
    const maybe = r.append({ kind: "thinking", box: "maybe", version: 1, previousSeq: null, text: "maybe wind", because: "", frame: null, evidence: [], ideaSource: "student" });
    expect(wordingOf(r.entries(), maybe.seq)).toBeNull();
    expect(attachmentsOf(r.entries(), maybe.seq)).toEqual([]);
  });
});

// K8 with assessment A9: a state report is paired with the run whose end
// preceded it in its own document, through the real LARA host (fake phone).
describe("pairing a state with its run (K8, A9)", () => {
  function world() {
    let handlers: EndpointHandlers | null = null;
    const factory = (_: HTMLIFrameElement, h: EndpointHandlers): LaraEndpoint => ((handlers = h), { post: () => undefined, dispose: () => undefined });
    let clock = 0;
    const host = createLaraHost({ iframe: {} as HTMLIFrameElement, now: () => clock, endpointFactory: factory });
    const r = createRecord({ store: createMemoryStore(), now: () => (clock += 1000), sessionId: "s1" });
    const loadSeq = r.entries()[0]!.seq;
    r.setRung("a2p3");
    host.subscribe((e) => void r.appendStreamEvent(e));
    const sim = {
      hello: () => handlers!.onHello(),
      log: (action: string, data: unknown = {}) => handlers!.onMessage("log", { action, data }),
      state: (s: unknown) => handlers!.onMessage("interactiveState", s),
    };
    const pair = () => pairState(r.entries(), host.stateReport()!, loadSeq, wildfireRunLifecycle);
    const startSeqs = () => r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);
    return { host, r, sim, pair, startSeqs };
  }

  it("a state message arriving after the second end event is paired with the second run, not the first", () => {
    const { sim, pair, startSeqs } = world();
    sim.hello();
    sim.hello();
    sim.log("SimulationStarted");
    sim.log("SimulationEnded", ended("ByItself"));
    sim.state({ run: 1 });
    expect(pair()).toMatchObject({ kind: "run", startedSeq: startSeqs()[0] });
    sim.log("SimulationEnded", ended("SimulationRestarted")); // Restart after a burn-out: closes nothing, sends no state
    sim.log("SimulationRestarted");
    sim.log("SimulationStarted");
    sim.log("SimulationEnded", ended("ByItself"));
    sim.state({ run: 2 });
    expect(pair()).toMatchObject({ kind: "run", startedSeq: startSeqs()[1] });
  });

  it("a re-sent state (questions unlocked) after a Restart's end pairs with the run that sent it", () => {
    const { sim, pair, startSeqs } = world();
    sim.hello();
    sim.log("SimulationStarted");
    sim.log("SimulationEnded", ended("ByItself"));
    sim.state({ run: 1 });
    sim.log("SimulationEnded", ended("SimulationRestarted"));
    sim.log("SimulationRestarted");
    sim.state({ run: 1, questionsUnlocked: true });
    expect(pair()).toMatchObject({ kind: "run", startedSeq: startSeqs()[0] });
  });

  it("after a page change, the new document's first state is not paired with the previous run", () => {
    const { r, sim, pair, startSeqs } = world();
    sim.hello();
    sim.log("SimulationStarted");
    sim.log("SimulationEnded", ended("ByItself"));
    sim.state({ run: 1 });
    // The page change: a rung entry, then the same iframe loads the next page and says hello (once here).
    r.setRung("a2p4");
    sim.hello();
    sim.state({ questionsUnlocked: true });
    expect(pair()).toEqual({ kind: "none", reason: "no-end-in-this-document" });
    sim.log("SimulationStarted");
    sim.log("SimulationEnded", ended("ByItself"));
    sim.state({ run: 2 });
    expect(pair()).toMatchObject({ kind: "run", startedSeq: startSeqs()[1] });
    expect(r.entries().find((e) => e.seq === startSeqs()[1])!.rung).toBe("a2p4");
  });

  it("after the simulation's own Reload, the new document's first state is not paired with the previous run; the run cut short by it is", () => {
    const { sim, pair, startSeqs } = world();
    sim.hello();
    sim.log("SimulationStarted");
    // The top bar's refresh mid-run: the run is ended (abandoned), its state sent, then a new document.
    sim.log("SimulationEnded", ended("SimulationReloaded"));
    sim.state({ run: 1, endReason: "SimulationReloaded" });
    expect(pair()).toMatchObject({ kind: "run", startedSeq: startSeqs()[0] });
    sim.log("SimulationReloaded");
    sim.hello();
    sim.hello();
    sim.state({ fresh: true });
    expect(pair()).toEqual({ kind: "none", reason: "no-end-in-this-document" });
  });

  it("is idempotent under one or two hellos per document", () => {
    const results = [1, 2].map((hellos) => {
      const { sim, pair } = world();
      for (let i = 0; i < hellos; i++) sim.hello();
      sim.log("SimulationStarted");
      sim.log("SimulationEnded", ended("ByItself"));
      sim.state({ run: 1 });
      return pair();
    });
    expect(results[0]).toEqual(results[1]);
    expect(results[0]!.kind).toBe("run");
  });

  it("is pending while the record has not yet appended the end the report counts", () => {
    const { r } = world();
    const loadSeq = r.entries()[0]!.seq;
    expect(pairState(r.entries(), { ends: 1, endsAtHello: 0 }, loadSeq, wildfireRunLifecycle)).toEqual({ kind: "pending" });
    // Ends from before this page load are not this host's.
    const old = r.entries();
    const later = createRecord({ store: createMemoryStore(old), sessionId: "s2" });
    expect(pairState(later.entries(), { ends: 1, endsAtHello: 0 }, later.entries().at(-1)!.seq, wildfireRunLifecycle)).toEqual({ kind: "pending" });
  });
});

// Nothing reacts to a save or an attachment (R6, R21, amendment 73): appended
// to an engine fixture after a run and a revision, they leave the facts, the
// learner state, the policy's signals and its decision exactly equal. (V3
// characterises this again with its picker; this is V1's entries alone.)
describe("the engine does not read saved, unsaved or attachment entries", () => {
  it("leaves facts, learner state, signals and the policy's explanation equal", async () => {
    const { readFileSync } = await import("node:fs");
    const { fileURLToPath } = await import("node:url");
    const { resolve, dirname } = await import("node:path");
    const { derive, explainAt } = await import("../features/inspector/model");
    const { parseJsonl } = await import("./export");
    const text = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../../../../fixtures/wildfire-model/engine/revised-after-run.jsonl"), "utf8");
    const before = parseJsonl(text);
    const last = before.at(-1)!;
    const start = before.find((e) => e.kind === "student-event" && e.name === "SimulationStarted")!;
    const think = [...before].reverse().find((e) => e.kind === "thinking" && e.box === "think")!;
    const sessionId = sessionAt(before, start.seq)!;
    const item = itemIdOf({ sessionId, startedSeq: start.seq, pausedSeq: null });
    const stamp = { at: last.at, rung: last.rung, assistance: "unaided", supportSeq: null } as const;
    const added = [
      { ...stamp, seq: last.seq + 1, kind: "saved", item, itemKind: "run", sessionId, startedSeq: start.seq, pausedSeq: null, page: start.rung, pieces: ["picture", "state"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY },
      { ...stamp, seq: last.seq + 2, kind: "attachment", op: "attach", item, stance: "supports", thinkingSeq: think.seq },
      { ...stamp, seq: last.seq + 3, kind: "attachment", op: "detach", item, stance: "supports", thinkingSeq: think.seq },
      { ...stamp, seq: last.seq + 4, kind: "attachment", op: "attach", item, stance: "against", thinkingSeq: think.seq },
      { ...stamp, seq: last.seq + 5, kind: "unsaved", item },
    ] as EvidenceEntry[];
    const after = parseJsonl([...before, ...added].map((e) => JSON.stringify(e)).join("\n"));
    expect(after).toHaveLength(before.length + 5);
    const a = derive(before);
    const b = derive(after);
    expect(b.facts).toEqual(a.facts);
    expect(b.state).toEqual(a.state);
    expect(b.signals).toEqual(a.signals);
    const now = last.at + 60_000;
    expect(explainAt(after, now, null).explanation).toEqual(explainAt(before, now, null).explanation);
    expect(after.filter((e) => e.kind === "thinking")).toHaveLength(before.filter((e) => e.kind === "thinking").length);
  });
});

// Plan 005, unit V7 (K12): reading whether a saved item can be replayed.
describe("replayStatus (V7, K12)", () => {
  const base = { seq: 9, at: 1, rung: "a2p3", kind: "saved", item: "run:s1:3", itemKind: "run", sessionId: "s1", startedSeq: 3, pausedSeq: null, page: "a2p3", assistance: "unaided", supportSeq: null } as const;
  const piece = {
    pieceFormat: REPLAY_PIECE_FORMAT, format: 1, islandSeed: 1, runSeed: 2, config: {}, zones: [], zoneIndex: null, wind: { speed: 0, direction: 0 }, sparks: [],
    speedIndex: 1, builtIslands: 0, inactiveIslands: [], ticks: 1, steps: "AAAAAAAA8D8=", burned: "AQAAAA==", inputs: [], endedByRestart: false,
    params: "preset=plainsTwoZone", build: "index.0123abcd.js", digest: "0".repeat(64), engine: { family: "chromium", major: 131 },
  };

  it("an item saved before V7 is not reproducible: saved before replay existed, with or without content", () => {
    const old = { ...base, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY } as SavedEntry;
    expect(replayStatus(old, null)).toEqual({ reproducible: false, reason: "saved before replay existed" });
    expect(replayStatus(old, piece)).toEqual({ reproducible: false, reason: "saved before replay existed" });
    expect(reproducibleWords(replayStatus(old, null))).toBe("not reproducible: saved before replay existed");
  });

  it("a reproducible item needs its piece", () => {
    const now = { ...base, pieces: ["picture", "replay"], reproducible: true, reason: null } as SavedEntry;
    expect(replayStatus(now, piece)).toEqual({ reproducible: true, reason: null });
    expect(reproducibleWords(replayStatus(now, piece))).toBe("reproducible");
    expect(replayStatus(now, null)).toEqual({ reproducible: false, reason: NOT_REPRODUCIBLE.missing });
    expect(replayStatus(now, { ...piece, steps: 3 })).toEqual({ reproducible: false, reason: NOT_REPRODUCIBLE.missing });
  });

  it("a saved entry may now name the replay piece", () => {
    expect(savedRunProblem({ ...base, pieces: ["picture", "replay"], reproducible: true, reason: null })).toBeNull();
  });
});
