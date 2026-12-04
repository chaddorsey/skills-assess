// Plan 005, unit V8: the replay viewer's pure half (the record's own viewer
// intervals, the engine's paused ports, what a card offers, the check), and
// the engine waiting while the viewer is open (amendment 75: the 30 s / 60 s /
// 15 s scenario, with the REAL record, facts, policy and ladder under a fake
// clock). The viewer's DOM is replay-viewer.test.ts; the browser runs are
// e2e/replay.spec.ts.
import { describe, expect, it } from "vitest";
import { ENGINE_TIMING, type ActionRequest, type EvidenceEntry, type StudentEventEntry } from "@hazbot/contracts";
import { RESULTS, SPARK_A, SPARK_B, endPayload, startPayload } from "../../../../fixtures/wildfire-model/engine/generate";
import { createRecord, type AssistHook } from "../evidence/record";
import { isReplayPiece } from "../evidence/saved";
import { createMemoryStore } from "../evidence/store";
import { createEngine } from "../engine/index";
import type { LadderDispatchHandle, LadderDispatchOutcome } from "../engine/ladder/index";
import {
  REPLAY_WORDS,
  checkOutcome,
  engineTime,
  latestCheck,
  notReproducibleWords,
  openingTick,
  pauseForViewer,
  replayDraft,
  replayLabel,
  replayOffer,
  tickTimes,
  viewerIntervals,
  viewerOpen,
} from "./replay";

const flush = () => new Promise<void>((r) => setImmediate(r));

function fakeClock(start = 1_795_154_100_000) {
  let t = start;
  let nextId = 0;
  const timers: { id: number; at: number; fn: () => void }[] = [];
  return {
    now: () => t,
    pending: () => timers.length,
    schedule(fn: () => void, ms: number) {
      const id = nextId++;
      timers.push({ id, at: t + ms, fn });
      return () => {
        const i = timers.findIndex((x) => x.id === id);
        if (i >= 0) timers.splice(i, 1);
      };
    },
    async advance(ms: number) {
      const end = t + ms;
      await flush();
      for (;;) {
        timers.sort((a, b) => a.at - b.at || a.id - b.id);
        const next = timers[0];
        if (!next || next.at > end) break;
        timers.shift();
        t = next.at;
        next.fn();
        await flush();
      }
      t = end;
      await flush();
    },
  };
}

// Entries with just what the folds read.
let seq = 0;
const at = (kind: string, t: number, extra: object = {}): EvidenceEntry => ({ seq: ++seq, at: t, rung: "a2p3", kind, ...extra }) as unknown as EvidenceEntry;
const opened = (t: number) => at("replay", t, { item: "run:s:3", op: "opened", tick: 0 });
const closed = (t: number) => at("replay", t, { item: "run:s:3", op: "closed", tick: 5 });

describe("V8, pure: the viewer's open intervals are a fold over the record's own replay entries", () => {
  it("opened to closed, and opened to the next session entry (a page load ends the viewer)", () => {
    const entries = [at("session", 0), opened(1_000), closed(61_000), opened(100_000), at("session", 130_000), opened(200_000)];
    expect(viewerIntervals(entries)).toEqual([
      { openedAt: 1_000, closedAt: 61_000 },
      { openedAt: 100_000, closedAt: 130_000 },
      { openedAt: 200_000, closedAt: null },
    ]);
    expect(viewerOpen(entries)).toBe(true);
    expect(viewerOpen(entries.slice(0, 3))).toBe(false);
    expect(viewerOpen([])).toBe(false);
  });

  it("the engine's time leaves the open time out: it stands still while open, and elapsed time across an interval is less the interval", () => {
    const iv = viewerIntervals([opened(10_000), closed(70_000)]);
    expect(engineTime(iv, 5_000)).toBe(5_000);
    expect(engineTime(iv, 10_000)).toBe(10_000);
    expect(engineTime(iv, 40_000)).toBe(10_000);
    expect(engineTime(iv, 70_000)).toBe(10_000);
    expect(engineTime(iv, 85_000)).toBe(25_000);
    expect(engineTime(viewerIntervals([opened(10_000)]), 99_000)).toBe(10_000);
  });

  it("a second opened while open is not a new interval; a closed with none open closes nothing", () => {
    expect(viewerIntervals([closed(5), opened(10), opened(20), closed(30)])).toEqual([{ openedAt: 10, closedAt: 30 }]);
  });

  it("the drafts are in a fixed key order", () => {
    expect(Object.keys(replayDraft.opened("i", 0))).toEqual(["kind", "item", "op", "tick"]);
    expect(Object.keys(replayDraft.checked("i", 9, "exact", "d", { family: "chromium", major: 1 }))).toEqual(["kind", "item", "op", "tick", "result", "digest", "engine"]);
    expect(replayDraft.closed("i", null)).toEqual({ kind: "replay", item: "i", op: "closed", tick: null });
  });

  it("a run opens at its first tick, a moment at its own (R12); the scrubber's hours come from the steps", () => {
    expect(openingTick("run", 40)).toBe(0);
    expect(openingTick("moment", 40)).toBe(40);
    expect(tickTimes([1, 30, 30])).toEqual([0, 1, 31, 61]);
  });
});

describe("V8, pure: what a card offers (R11, R13, K12) and its label (K11)", () => {
  const piece = { pieceFormat: 1, steps: "", burned: "", ticks: 3, islandSeed: 1, runSeed: 2, inputs: [], inactiveIslands: [], params: "p", build: "index.a.js", digest: "d", engine: { family: "chromium", major: 158 } };
  const ok = { reproducible: true, reason: null };
  it("offered and enabled when reproducible, of this build, and the live run is not running", () => {
    expect(isReplayPiece(piece)).toBe(true);
    expect(replayOffer({ saved: ok, piece, build: "index.a.js", running: false })).toEqual({ shown: true, enabled: true, why: null });
  });
  it("disabled, with the reason, while the live run is running", () => {
    expect(replayOffer({ saved: ok, piece, build: "index.a.js", running: true })).toEqual({ shown: true, enabled: false, why: REPLAY_WORDS.whileRunning });
  });
  it("not offered, and says why, when not reproducible, saved on another build, or the piece is missing", () => {
    expect(replayOffer({ saved: { reproducible: false, reason: "saved before replay existed" }, piece: undefined, build: "x", running: false })).toEqual({
      shown: false,
      why: notReproducibleWords("saved before replay existed"),
    });
    expect(notReproducibleWords("saved before replay existed")).toBe("This can't be replayed: saved before replay existed.");
    expect(replayOffer({ saved: ok, piece, build: "index.b.js", running: false })).toEqual({ shown: false, why: REPLAY_WORDS.otherBuild });
    expect(replayOffer({ saved: ok, piece: null, build: "index.a.js", running: false })).toEqual({ shown: false, why: REPLAY_WORDS.noRecord });
  });
  it("nothing yet while the piece or the build is not read", () => {
    expect(replayOffer({ saved: ok, piece: undefined, build: "index.a.js", running: false })).toEqual({ shown: false, why: null });
    expect(replayOffer({ saved: ok, piece, build: null, running: false })).toEqual({ shown: false, why: null });
  });
  it("the label is 'differs' when the most recent recorded check differs", () => {
    const check = (item: string, result: string) => at("replay", 1, { item, op: "checked", tick: 3, result, digest: "x", engine: { family: "chromium", major: 158 } });
    expect(replayLabel([check("a", "differs")], "a")).toBe("differs");
    expect(replayLabel([check("a", "differs"), check("a", "exact")], "a")).toBeNull();
    expect(replayLabel([check("a", "exact"), check("a", "differs")], "a")).toBe("differs");
    expect(replayLabel([check("b", "differs")], "a")).toBeNull();
    expect(latestCheck([check("a", "exact")], "a")?.result).toBe("exact");
  });
  it("the check: exact or differs on the save's engine; not checked on another (nothing compared)", () => {
    const p = { digest: "abc", engine: { family: "chromium", major: 158 } };
    expect(checkOutcome("abc", p, { family: "chromium", major: 158 })).toEqual({ kind: "checked", result: "exact" });
    expect(checkOutcome("abd", p, { family: "chromium", major: 158 })).toEqual({ kind: "checked", result: "differs" });
    expect(checkOutcome("abd", p, { family: "chromium", major: 157 })).toEqual({ kind: "not-checked" });
    expect(checkOutcome("abc", p, { family: "gecko", major: 158 })).toEqual({ kind: "not-checked" });
  });
});

// ---- Amendment 75: the engine waits while the viewer is open ------------------------------------

const DEBOUNCE = ENGINE_TIMING.debounceMs;

// A page load as features/engine.ts makes it: the record, the engine created
// on `pauseForViewer`'s ports (or, for the control, on the record's own).
function world(paused: boolean) {
  const clock = fakeClock();
  let assist: AssistHook | null = null;
  const record = createRecord({ store: createMemoryStore(), now: clock.now, sessionId: "test", assist: (s) => assist?.(s) ?? { assistance: "unaided", supportSeq: null } });
  record.setRung("a2p3");
  const card: unknown[] = [];
  const dispatch = (request: ActionRequest): LadderDispatchHandle => {
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action });
    const p = Promise.resolve<LadderDispatchOutcome>({ ok: true, seq: e.seq });
    return { accepted: p, completed: p };
  };
  const ports = paused ? pauseForViewer({ record, now: clock.now, schedule: clock.schedule }) : null;
  const engine = createEngine({
    record: ports?.record ?? record,
    dispatch,
    now: ports?.now ?? clock.now,
    schedule: ports?.schedule ?? clock.schedule,
    ...(ports ? { busy: () => ports.open() } : {}),
    ui: {
      showQuestion: (q) => card.push({ question: q.text }),
      hideQuestion: () => card.push(null),
      showSentence: (sentence) => card.push({ sentence }),
      hideSentence: () => card.push(null),
    },
    places: { thinkingBox: { kind: "surface", id: "thinking" } },
  });
  assist = (s) => engine.assist(s);
  const ev = (name: string, data?: unknown) => record.appendStreamEvent({ name, data, at: clock.now() }) as StudentEventEntry;
  return { clock, record, engine, card, ev, ports };
}

// The defaults run on the drought page, then the engine's question (row 2).
async function questionOpen(w: ReturnType<typeof world>) {
  for (const s of [SPARK_A, SPARK_B]) {
    w.ev("SparkButtonClicked");
    w.ev("SparkPlaced", { x: s.x, y: s.y, elevation: 600 });
  }
  await w.clock.advance(1_000);
  w.ev("SimulationStarted", startPayload({ sparks: [SPARK_A, SPARK_B] }));
  await w.clock.advance(60_000);
  w.ev("SimulationEnded", endPayload([RESULTS.FLAT_1, RESULTS.FLAT_2]));
  await w.clock.advance(DEBOUNCE);
  const asked = w.record.entries().filter((e) => e.kind === "elicitation").at(-1)!;
  expect(w.engine.status().openQuestion).not.toBeNull();
  return asked;
}

describe("V8, amendment 75: while the viewer is open the engine neither starts nor advances a prompt, and the time does not count toward any wait", () => {
  it("a question with 30 s of its 45 s elapsed; the viewer open 60 s and closed: not lapsed; lapses 15 s later; no support entry in the interval", async () => {
    const w = world(true);
    const asked = await questionOpen(w);
    // 30 s of the wait elapsed.
    await w.clock.advance(asked.at + 30_000 - w.clock.now());
    expect(w.engine.status().openQuestion).not.toBeNull();
    const open = w.record.append(replayDraft.opened("run:test:5", 0));
    expect(w.ports!.open()).toBe(true);
    await w.clock.advance(60_000);
    const shut = w.record.append(replayDraft.closed("run:test:5", 0));
    expect(shut.at - open.at).toBe(60_000);
    // Not lapsed, and nothing at all was written while it was open.
    expect(w.engine.status().openQuestion).not.toBeNull();
    expect(w.record.entries().filter((e) => e.seq > open.seq && e.seq < shut.seq)).toEqual([]);
    // 15 s later (less a hair) it is still open; at 15 s it lapses.
    await w.clock.advance(15_000 - 1);
    expect(w.engine.status().openQuestion).not.toBeNull();
    expect(w.card.at(-1)).toMatchObject({ question: expect.any(String) });
    const supportsBefore = w.record.entries().filter((e) => e.kind === "support").length;
    await w.clock.advance(1 + DEBOUNCE);
    expect(w.engine.status().openQuestion).toBeNull();
    expect(w.card.at(-1)).toBeNull();
    // The lapse is then acted on as before (row 2 follows a lapsed question).
    expect(w.record.entries().filter((e) => e.kind === "support").length).toBeGreaterThanOrEqual(supportsBefore);
    expect(w.record.entries().filter((e) => e.kind === "support" && e.seq > open.seq && e.seq < shut.seq)).toEqual([]);
  });

  it("the control: on the record's own clock (no pause) the same question lapses beneath an open viewer", async () => {
    const w = world(false);
    const asked = await questionOpen(w);
    await w.clock.advance(asked.at + 30_000 - w.clock.now());
    const open = w.record.append(replayDraft.opened("run:test:5", 0));
    await w.clock.advance(60_000);
    expect(w.engine.status().openQuestion).toBeNull();
    expect(w.record.entries().some((e) => e.kind === "support" && e.seq > open.seq)).toBe(true);
  });

  it("while open the engine is busy: an external start is refused, and nothing is evaluated", async () => {
    const w = world(true);
    await questionOpen(w);
    w.record.append(replayDraft.opened("run:test:5", 0));
    const n = w.record.entries().length;
    expect(w.engine.startIntent({ name: "notice", target: "graph-tab", rung: 1 }, { source: "model" })).toMatchObject({ ok: false, reason: "episode-open" });
    w.engine.evaluate();
    await w.clock.advance(10 * 60_000);
    expect(w.record.entries().length).toBe(n);
  });

  it("with no replay entry the paused ports are the record's own: the same entries, the same clock", () => {
    const clock = fakeClock();
    const record = createRecord({ store: createMemoryStore(), now: clock.now, sessionId: "t" });
    record.setRung("a2p3");
    const p = pauseForViewer({ record, now: clock.now, schedule: clock.schedule });
    expect(p.record.entries()).toBe(record.entries());
    expect(p.now()).toBe(clock.now());
    const e = p.record.append({ kind: "rung", enteredRung: "a2p4" } as never);
    expect(e).toBe(record.entries().at(-1));
  });

  it("timers wait in the engine's time: one due during the open interval runs after it, with the time it had left", async () => {
    const clock = fakeClock();
    const record = createRecord({ store: createMemoryStore(), now: clock.now, sessionId: "t" });
    const p = pauseForViewer({ record, now: clock.now, schedule: clock.schedule });
    const ran: number[] = [];
    p.schedule(() => ran.push(clock.now()), 10_000);
    const t0 = clock.now();
    await clock.advance(4_000);
    record.append(replayDraft.opened("i", 0));
    await clock.advance(60_000);
    expect(ran).toEqual([]);
    record.append(replayDraft.closed("i", 0));
    await clock.advance(5_999);
    expect(ran).toEqual([]);
    await clock.advance(1);
    expect(ran).toEqual([t0 + 70_000]);
    // Entries seen through the ports are on the engine's clock.
    const opened = p.record.entries().find((e) => e.kind === "replay" && e.op === "opened")!;
    const closedEntry = p.record.entries().find((e) => e.kind === "replay" && e.op === "closed")!;
    expect(closedEntry.at).toBe(opened.at);
  });
});
