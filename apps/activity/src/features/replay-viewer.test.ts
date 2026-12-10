// @vitest-environment jsdom
// Plan 005, unit V8: the replay viewer's DOM (features/replay.ts,
// `createReplayViewer`) in jsdom with a fake replayer: where it opens, the
// check at the last tick, settled seeks, closing mid-seek, another engine.
// The pure half and the engine's waiting are replay.test.ts; the browser
// runs are e2e/replay.spec.ts.
import { afterEach, describe, expect, it } from "vitest";
import type { EvidenceEntry, ReplayRead, RunModelState, SavedEntry } from "@hazbot/contracts";
import type { DriveOptions, DriveResult, Replayer } from "@hazbot/sim-host";
import { createMemoryContent } from "../evidence/content";
import { digestOf } from "../evidence/digest";
import type { ReplayPiece } from "../evidence/saved";
import { REPLAY_FRAME_TESTID } from "../sim-frame";
import { REPLAY_WORDS, createReplayViewer, replayLabel, viewerOpen, type RunPort } from "./replay";
import { replayPieceOf } from "./saved-runs";

// ---- The viewer, in jsdom, with a fake replayer ---------------------------------------------------

const STATE: RunModelState = { time: 0, gridWidth: 2, gridHeight: 2, fireState: [2, 1, 0, 0], survivors: [0], burnedCellsInZone: { 0: 2 }, wind: { speed: 4, direction: 90 } };
const stateAt = (ticks: number): RunModelState => ({ ...STATE, time: ticks * 10 });
const read = (ticks: number): ReplayRead => ({
  format: 1,
  islandSeed: 11,
  runSeed: 22,
  config: { gridWidth: 2 },
  zones: [{ vegetation: 0, terrainType: 0, droughtLevel: 1 }],
  zoneIndex: [[0]],
  wind: { speed: 4, direction: 90 },
  sparks: [[1500, 2500]],
  speedIndex: 1,
  builtIslands: 3,
  inactiveIslands: [2],
  ticks,
  steps: Array.from({ length: ticks }, () => 60),
  burned: Array.from({ length: ticks }, (_, i) => i + 1),
  inputs: [],
  endedByRestart: false,
  state: stateAt(ticks),
});
const UA = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36";
const BUILD = "index.e0db02a953c0d9b46d79.js";

// A replay instance that ticks one at a time, yielding between ticks when sliced.
function fakeRun(o: { readyAfter?: number } = {}) {
  let polls = 0;
  let ticks = 0;
  let loads = 0;
  const frames: HTMLIFrameElement[] = [];
  const replayer: Replayer = {
    ready: () => ++polls > (o.readyAfter ?? 0),
    load: async () => {
      loads++;
      ticks = 0;
      return null;
    },
    advanceTo: async (to: number, opts: DriveOptions = {}): Promise<DriveResult> => {
      let slices = 0;
      while (ticks < to) {
        ticks++;
        slices++;
        if (opts.sliceMs !== undefined && ticks < to) await (opts.yieldTo ?? (() => Promise.resolve()))();
      }
      return { ok: true, progress: { ticks, firstDifference: null }, reason: null, slices, computeMs: 0, longestSliceMs: 0 };
    },
    modelState: () => stateAt(ticks),
    read: () => null,
  };
  const run = {
    read: () => ({ ok: true as const, run: null }),
    modelState: () => null,
    build: () => BUILD,
    replayer: (frame: HTMLIFrameElement) => {
      frames.push(frame);
      return replayer;
    },
  } satisfies RunPort;
  return { run, frames, loads: () => loads, ticks: () => ticks };
}

async function savedItem(kind: "run" | "moment", ticks: number, alter: (p: ReplayPiece) => ReplayPiece = (p) => p) {
  const { piece } = await replayPieceOf({ ok: true, run: read(ticks) }, { islandSeed: 11, runSeed: 22 }, "preset=plainsTwoZone", BUILD, UA);
  const content = createMemoryContent("wildfire-model");
  const item = kind === "run" ? "run:s:3" : "moment:s:3:7";
  await content.put(item, "replay", alter(piece!));
  const saved = { seq: 9, at: 0, rung: "a2p3", kind: "saved", item, itemKind: kind, sessionId: "s", startedSeq: 3, pausedSeq: kind === "run" ? null : 7, page: "a2p3", pieces: ["replay"], reproducible: true, reason: null, assistance: "unaided", supportSeq: null } as SavedEntry;
  const entries: EvidenceEntry[] = [];
  const record = {
    entries: () => entries,
    append: (d: unknown) => {
      const e = { seq: entries.length + 100, at: Date.now(), rung: "a2p3", ...(d as object) } as EvidenceEntry;
      entries.push(e);
      return e;
    },
  };
  return { saved, content, record, entries, piece: piece! };
}

const until = async (cond: () => boolean, ms = 3_000) => {
  const end = Date.now() + ms;
  while (!cond()) {
    if (Date.now() > end) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 5));
  }
};

describe("V8, the viewer (jsdom, a fake replayer)", () => {
  afterEach(() => document.body.replaceChildren());

  it("a run opens at its first tick in a second frame; played to its last tick it is checked exact; closing removes the frame; the record gets only replay entries", async () => {
    const s = await savedItem("run", 6);
    const f = fakeRun();
    const v = createReplayViewer({ record: s.record, content: s.content, run: f.run, simKey: "wildfire-model", userAgent: UA });
    expect(await v.open(s.saved, "Run 1")).toBe(true);
    expect(document.querySelector(`[data-testid="${REPLAY_FRAME_TESTID}"]`)).not.toBeNull();
    expect(f.frames[0]!.getAttribute("src")).toContain("runSeed=22");
    await until(() => v.status().phase === "ready");
    expect(v.status()).toMatchObject({ tick: 0, lastTick: 6, result: null });
    (document.querySelector('[data-testid="replay-play"]') as HTMLButtonElement).click();
    await until(() => v.status().phase === "ready" && v.status().tick === 6);
    expect(v.status()).toMatchObject({ result: "exact", message: REPLAY_WORDS.exact });
    v.close();
    expect(document.querySelector(`[data-testid="${REPLAY_FRAME_TESTID}"]`)).toBeNull();
    expect(s.entries.map((e) => e.kind)).toEqual(["replay", "replay", "replay"]);
    expect(s.entries.map((e) => (e as { op: string }).op)).toEqual(["opened", "checked", "closed"]);
    expect(s.entries[1]).toMatchObject({ op: "checked", tick: 6, result: "exact", engine: { family: "chromium", major: 158 }, digest: await digestOf(stateAt(6)) });
    expect(s.entries[2]).toMatchObject({ op: "closed", tick: 6 });
  });

  it("a moment opens at its own tick and is checked there (R12)", async () => {
    const s = await savedItem("moment", 4);
    const f = fakeRun();
    const v = createReplayViewer({ record: s.record, content: s.content, run: f.run, simKey: "wildfire-model", userAgent: UA });
    await v.open(s.saved, "Moment in run 1");
    await until(() => v.status().phase === "ready");
    expect(v.status()).toMatchObject({ tick: 4, lastTick: 4, result: "exact" });
    expect(s.entries[0]).toMatchObject({ op: "opened", tick: 4 });
  });

  it("a settled seek is recorded once; seeking backward loads again; back at the end it is checked again", async () => {
    const s = await savedItem("run", 6);
    const f = fakeRun();
    const v = createReplayViewer({ record: s.record, content: s.content, run: f.run, simKey: "wildfire-model", userAgent: UA });
    await v.open(s.saved, "Run 1");
    await until(() => v.status().phase === "ready");
    const scrub = document.querySelector('[data-testid="replay-scrubber"]') as HTMLInputElement;
    const settle = (to: number) => {
      scrub.value = String(to);
      scrub.dispatchEvent(new Event("input"));
      scrub.dispatchEvent(new Event("input"));
      scrub.dispatchEvent(new Event("change"));
    };
    settle(6);
    await until(() => v.status().phase === "ready" && v.status().tick === 6);
    expect(v.status().result).toBe("exact");
    const loads = f.loads();
    settle(2);
    await until(() => v.status().phase === "ready" && v.status().tick === 2);
    expect(f.loads()).toBe(loads + 1);
    expect(v.status().result).toBeNull();
    settle(6);
    await until(() => v.status().phase === "ready" && v.status().tick === 6);
    const ops = s.entries.map((e) => (e as { op: string; tick: number }).op + ":" + (e as { tick: number }).tick);
    expect(ops).toEqual(["opened:0", "sought:6", "checked:6", "sought:2", "sought:6", "checked:6"]);
  });

  it("an altered step's digest differs: the check says differs and the label follows (on the save's engine)", async () => {
    const s = await savedItem("run", 3, (p) => ({ ...p, digest: "0".repeat(64) }));
    const v = createReplayViewer({ record: s.record, content: s.content, run: fakeRun().run, simKey: "wildfire-model", userAgent: UA });
    await v.open(s.saved, "Run 1");
    await until(() => v.status().phase === "ready");
    const scrub = document.querySelector('[data-testid="replay-scrubber"]') as HTMLInputElement;
    scrub.value = "3";
    scrub.dispatchEvent(new Event("change"));
    await until(() => v.status().tick === 3 && v.status().phase === "ready");
    expect(v.status()).toMatchObject({ result: "differs", message: REPLAY_WORDS.differs });
    v.close();
    expect(replayLabel(s.entries, s.saved.item)).toBe("differs");
  });

  it("on another engine than the save's: 'not checked on this browser', and nothing is recorded or labelled", async () => {
    const s = await savedItem("moment", 3, (p) => ({ ...p, engine: { family: "gecko", major: 140 } }));
    const v = createReplayViewer({ record: s.record, content: s.content, run: fakeRun().run, simKey: "wildfire-model", userAgent: UA });
    await v.open(s.saved, "Moment");
    await until(() => v.status().phase === "ready");
    expect(v.status()).toMatchObject({ result: "not-checked", message: REPLAY_WORDS.notChecked });
    v.close();
    expect(s.entries.map((e) => (e as { op: string }).op)).toEqual(["opened", "closed"]);
    expect(replayLabel(s.entries, s.saved.item)).toBeNull();
  });

  it("closing mid-seek leaves no frame and appends closed; the drive stops", async () => {
    const s = await savedItem("run", 400);
    const f = fakeRun();
    const v = createReplayViewer({ record: s.record, content: s.content, run: f.run, simKey: "wildfire-model", userAgent: UA });
    await v.open(s.saved, "Run 1");
    await until(() => v.status().phase === "ready");
    const scrub = document.querySelector('[data-testid="replay-scrubber"]') as HTMLInputElement;
    scrub.value = "400";
    scrub.dispatchEvent(new Event("change"));
    await until(() => f.ticks() > 5);
    expect(v.status().phase).toBe("seeking");
    v.close();
    const at = f.ticks();
    await new Promise((r) => setTimeout(r, 50));
    expect(f.ticks()).toBeLessThanOrEqual(at + 1);
    expect(document.querySelector(`[data-testid="${REPLAY_FRAME_TESTID}"]`)).toBeNull();
    expect(s.entries.at(-1)).toMatchObject({ kind: "replay", op: "closed" });
    expect(s.entries.some((e) => (e as { op: string }).op === "checked")).toBe(false);
    expect(viewerOpen(s.entries)).toBe(false);
  });

  it("does not open twice, nor on an item with no replay piece", async () => {
    const s = await savedItem("run", 3);
    const v = createReplayViewer({ record: s.record, content: s.content, run: fakeRun({ readyAfter: 1000 }).run, simKey: "wildfire-model", userAgent: UA });
    expect(await v.open({ ...s.saved, item: "run:none:1" }, "x")).toBe(false);
    expect(await v.open(s.saved, "Run 1")).toBe(true);
    expect(await v.open(s.saved, "Run 1")).toBe(false);
    expect(v.status()).toMatchObject({ open: true, phase: "loading", tick: null });
    v.close();
    expect(s.entries.map((e) => (e as { op: string; tick: unknown }).op + ":" + String((e as { tick: unknown }).tick))).toEqual(["opened:0", "closed:null"]);
  });
});

describe("SB-F: Create a card from this moment (the viewer)", () => {
  afterEach(() => document.body.replaceChildren());
  const momentButton = () => document.querySelector('[data-testid="replay-create-from-moment"]') as HTMLButtonElement | null;

  it("the notebook's replay (no extras) has no such button, and its dialog is the same with or without the option's code path", async () => {
    const s = await savedItem("run", 6);
    const f = fakeRun();
    const v = createReplayViewer({ record: s.record, content: s.content, run: f.run, simKey: "wildfire-model", userAgent: UA });
    await v.open(s.saved, "Run 1");
    await until(() => v.status().phase === "ready");
    expect(momentButton()).toBeNull();
    expect(document.querySelector(".replay-viewer-controls")!.children.length).toBe(3);
  });

  it("with the option: hidden while loading and playing, shown while paused; a press captures the replay frame and hands on the moment in hours, then closes", async () => {
    const s = await savedItem("run", 6);
    const f = fakeRun();
    const shots: HTMLIFrameElement[] = [];
    const v = createReplayViewer({ record: s.record, content: s.content, run: f.run, simKey: "wildfire-model", userAgent: UA, captureFrame: async (frame) => (shots.push(frame), "data:image/jpeg;base64,X") });
    const made: unknown[] = [];
    await v.open(s.saved, "Run 1", { moment: { label: "Create a card from this moment", failed: "nope", create: (m) => (made.push(m), true) } });
    expect(momentButton()!.hidden).toBe(true);
    await until(() => v.status().phase === "ready");
    expect(momentButton()!.hidden).toBe(false);
    expect(momentButton()!.textContent).toBe("Create a card from this moment");
    (document.querySelector('[data-testid="replay-play"]') as HTMLButtonElement).click();
    expect(v.status().phase).toBe("playing");
    expect(momentButton()!.hidden).toBe(true);
    (document.querySelector('[data-testid="replay-play"]') as HTMLButtonElement).click();
    await until(() => v.status().phase === "ready");
    const tick = v.status().tick!;
    momentButton()!.click();
    await until(() => made.length === 1);
    // The fake run's steps are 60 minutes each: tick n is hour n.
    expect(made[0]).toEqual({ item: s.saved.item, tick, step: tick, picture: "data:image/jpeg;base64,X" });
    expect(shots[0]).toBe(f.frames[0]);
    await until(() => !v.status().open);
  });

  it("a picture that cannot be taken shows the failure words and keeps the viewer open", async () => {
    const s = await savedItem("run", 6);
    const f = fakeRun();
    const v = createReplayViewer({ record: s.record, content: s.content, run: f.run, simKey: "wildfire-model", userAgent: UA, captureFrame: async () => null });
    const made: unknown[] = [];
    await v.open(s.saved, "Run 1", { moment: { label: "Create", failed: "The picture could not be taken.", create: (m) => (made.push(m), true) } });
    await until(() => v.status().phase === "ready");
    momentButton()!.click();
    await until(() => v.status().message === "The picture could not be taken.");
    expect(made).toEqual([]);
    expect(v.status().open).toBe(true);
  });
});
