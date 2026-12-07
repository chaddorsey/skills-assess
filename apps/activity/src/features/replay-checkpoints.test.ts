// @vitest-environment jsdom
// Plan 019, unit N2: the replay viewer's checkpoints (features/replay.ts,
// `createCheckpointStore` and the viewer's backward seek), with a fake
// replayer. That a restored checkpoint reproduces the model exactly is each
// simulation's own test (wildfire patch 0006 and flood patch 0003,
// `src/models/replay-checkpoint.test.ts` in each clone) and the browser spec
// e2e/replay-checkpoints.spec.ts; here: which checkpoints are kept, under the
// caps, which one a seek starts from, and the fallbacks.
import { afterEach, describe, expect, it } from "vitest";
import type { EvidenceEntry, ReplayRead, RunModelState, SavedEntry } from "@hazbot/contracts";
import type { DriveOptions, DriveResult, ReplayCheckpoint, Replayer } from "@hazbot/sim-host";
import { createMemoryContent } from "../evidence/content";
import { digestOf } from "../evidence/digest";
import { CHECKPOINT_EVERY, CHECKPOINT_MAX, CHECKPOINT_MAX_BYTES, createCheckpointStore, createReplayViewer, type RunPort } from "./replay";
import { replayPieceOf } from "./saved-runs";

const cp = (ticks: number, bytes = 1000): ReplayCheckpoint => ({ ticks, bytes, handle: { ticks } });

describe("N2, the checkpoint store (pure)", () => {
  it("keeps one at tick 0 and at every CHECKPOINT_EVERY-th tick, once each", () => {
    const s = createCheckpointStore();
    expect(s.every()).toBe(CHECKPOINT_EVERY);
    expect(s.nextDue(0)).toBe(10);
    expect(s.nextDue(9)).toBe(10);
    expect(s.nextDue(10)).toBe(20);
    expect(s.keep(cp(0))).toBe(true);
    expect(s.keep(cp(5))).toBe(false);
    expect(s.keep(cp(10))).toBe(true);
    expect(s.keep(cp(10))).toBe(false);
    expect(s.keep(cp(30))).toBe(true);
    expect(s.ticks()).toEqual([0, 10, 30]);
    expect(s.atOrBefore(29)?.ticks).toBe(10);
    expect(s.atOrBefore(30)?.ticks).toBe(30);
    expect(s.atOrBefore(1000)?.ticks).toBe(30);
    expect(createCheckpointStore().atOrBefore(5)).toBeNull();
    expect(s.bytes()).toBe(3000);
    s.clear();
    expect(s.ticks()).toEqual([]);
  });

  it("at the count cap it keeps every other one and doubles the interval", () => {
    const s = createCheckpointStore();
    for (let t = 0; t <= CHECKPOINT_EVERY * (CHECKPOINT_MAX - 1); t += CHECKPOINT_EVERY) expect(s.keep(cp(t))).toBe(true);
    expect(s.ticks().length).toBe(CHECKPOINT_MAX);
    // One more: 49 would be over the cap, so every 20th is kept, and this one (a multiple of 20).
    expect(s.keep(cp(CHECKPOINT_EVERY * CHECKPOINT_MAX))).toBe(true);
    expect(s.every()).toBe(2 * CHECKPOINT_EVERY);
    expect(s.ticks().every((t) => t % (2 * CHECKPOINT_EVERY) === 0)).toBe(true);
    expect(s.ticks().length).toBe(CHECKPOINT_MAX / 2 + 1);
    expect(s.nextDue(480)).toBe(500);
    expect(s.keep(cp(490))).toBe(false);
    // A long run: never more than the cap, spread over the whole run.
    for (let t = 500; t <= 10_000; t += 10) s.keep(cp(t));
    expect(s.ticks().length).toBeLessThanOrEqual(CHECKPOINT_MAX);
    expect(s.ticks()[0]).toBe(0);
    expect(s.ticks().at(-1)).toBeGreaterThan(9_000);
  });

  it("at the byte cap the same; one over the cap alone keeps none (the viewer then loads again, as before)", () => {
    const flood = 90_000 * 64; // a 300x300 flood grid, 64 bytes a cell
    const s = createCheckpointStore();
    for (let t = 0; t <= 2_000; t += 10) s.keep(cp(t, flood));
    expect(s.bytes()).toBeLessThanOrEqual(CHECKPOINT_MAX_BYTES);
    expect(s.ticks().length).toBeGreaterThan(CHECKPOINT_MAX_BYTES / flood / 2);
    const t = createCheckpointStore();
    expect(t.keep(cp(0, CHECKPOINT_MAX_BYTES + 1))).toBe(false);
    expect(t.every()).toBe(Number.POSITIVE_INFINITY);
    expect(t.keep(cp(10))).toBe(false);
    expect(t.nextDue(10)).toBe(Number.POSITIVE_INFINITY);
    t.clear();
    expect(t.every()).toBe(CHECKPOINT_EVERY);
  });
});

// ---- The viewer, in jsdom, with a fake replayer that has checkpoints --------------------------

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

// `checkpoints`: the instance has checkpoint() and restore(); `refuse`: restore refuses.
function fakeRun(o: { checkpoints?: boolean; refuse?: boolean } = {}) {
  let ticks = 0;
  let loads = 0;
  let advanced = 0;
  const restores: number[] = [];
  const replayer: Replayer = {
    ready: () => true,
    load: async () => {
      loads++;
      ticks = 0;
      return null;
    },
    advanceTo: async (to: number, opts: DriveOptions = {}): Promise<DriveResult> => {
      while (ticks < to) {
        ticks++;
        advanced++;
        if (opts.sliceMs !== undefined && ticks < to) await (opts.yieldTo ?? (() => Promise.resolve()))();
      }
      return { ok: true, progress: { ticks, firstDifference: null }, reason: null, slices: 1, computeMs: 0, longestSliceMs: 0 };
    },
    modelState: () => stateAt(ticks),
    read: () => null,
    ...(o.checkpoints
      ? {
          checkpoint: (): ReplayCheckpoint => ({ ticks, bytes: 100, handle: { ticks, load: loads } }),
          restore: (c: ReplayCheckpoint): string | null => {
            const h = c.handle as { ticks: number; load: number };
            if (o.refuse) return "refused";
            if (h.load !== loads) return "the checkpoint is not of the record loaded now";
            restores.push(h.ticks);
            ticks = h.ticks;
            return null;
          },
        }
      : {}),
  };
  const run = {
    read: () => ({ ok: true as const, run: null }),
    modelState: () => null,
    build: () => BUILD,
    replayer: () => replayer,
  } satisfies RunPort;
  return { run, loads: () => loads, advanced: () => advanced, restores };
}

async function savedRun(ticks: number) {
  const { piece } = await replayPieceOf({ ok: true, run: read(ticks) }, { islandSeed: 11, runSeed: 22 }, "preset=plainsTwoZone", BUILD, UA);
  const content = createMemoryContent("wildfire-model");
  const item = "run:s:3";
  await content.put(item, "replay", piece!);
  const saved = { seq: 9, at: 0, rung: "a2p3", kind: "saved", item, itemKind: "run", sessionId: "s", startedSeq: 3, pausedSeq: null, page: "a2p3", pieces: ["replay"], reproducible: true, reason: null, assistance: "unaided", supportSeq: null } as SavedEntry;
  const entries: EvidenceEntry[] = [];
  const record = {
    entries: () => entries,
    append: (d: unknown) => {
      const e = { seq: entries.length + 100, at: Date.now(), rung: "a2p3", ...(d as object) } as EvidenceEntry;
      entries.push(e);
      return e;
    },
  };
  return { saved, content, record, entries };
}

const until = async (cond: () => boolean, ms = 3_000) => {
  const end = Date.now() + ms;
  while (!cond()) {
    if (Date.now() > end) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 5));
  }
};

type Status = ReturnType<ReturnType<typeof createReplayViewer>["status"]> & {
  checkpoints: { every: number; ticks: number[]; bytes: number } | null;
  checkpointFailures: string[];
  seeks: { from: number | null; to: number; via: string; restoredAt: number | null; ms: number }[];
};

async function openAt(f: ReturnType<typeof fakeRun>, ticks: number) {
  const s = await savedRun(ticks);
  const v = createReplayViewer({ record: s.record, content: s.content, run: f.run, simKey: "wildfire-model", userAgent: UA });
  await v.open(s.saved, "Run 1");
  await until(() => v.status().phase === "ready");
  const scrub = document.querySelector('[data-testid="replay-scrubber"]') as HTMLInputElement;
  const seek = async (to: number) => {
    scrub.value = String(to);
    scrub.dispatchEvent(new Event("change"));
    await until(() => v.status().phase === "ready" && v.status().tick === to);
    return (v.status() as Status).seeks.at(-1)!;
  };
  return { v, s, seek, status: () => v.status() as Status };
}

describe("N2, the viewer's checkpoints (jsdom, a fake replayer)", () => {
  afterEach(() => document.body.replaceChildren());

  it("keeps checkpoints as the replay advances; a backward seek starts from the nearest one, without loading again", async () => {
    const f = fakeRun({ checkpoints: true });
    const { seek, status, s } = await openAt(f, 100);
    expect(status().seeks[0]).toMatchObject({ from: null, to: 0, via: "load" });
    expect(await seek(100)).toMatchObject({ from: 0, to: 100, via: "advance", restoredAt: null });
    expect(status().result).toBe("exact");
    expect(status().checkpoints).toEqual({ every: 10, ticks: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100], bytes: 1100 });
    const advanced = f.advanced();
    // End to middle: from the checkpoint at 50, five ticks on; the record is not loaded again.
    expect(await seek(55)).toMatchObject({ from: 100, to: 55, via: "checkpoint", restoredAt: 50 });
    expect(f.advanced() - advanced).toBe(5);
    expect(f.loads()).toBe(1);
    expect(status().result).toBeNull();
    // Back to a checkpoint's own tick: no tick at all.
    expect(await seek(30)).toMatchObject({ via: "checkpoint", restoredAt: 30 });
    expect(f.advanced() - advanced).toBe(5);
    // Forward past a checkpoint ahead of the replay: from it.
    expect(await seek(93)).toMatchObject({ from: 30, via: "checkpoint", restoredAt: 90 });
    expect(f.advanced() - advanced).toBe(8);
    // Forward with none ahead: on from where it is.
    expect(await seek(97)).toMatchObject({ from: 93, via: "advance" });
    // Back at the end: checked exact again, from the checkpoint at 100.
    expect(await seek(100)).toMatchObject({ via: "checkpoint", restoredAt: 100 });
    expect(status().result).toBe("exact");
    expect(f.restores).toEqual([50, 30, 90, 100]);
    expect(f.loads()).toBe(1);
    expect(s.entries.filter((e) => (e as { op?: string }).op === "checked")).toHaveLength(2);
    expect((s.entries.at(-1) as { digest?: string }).digest).toBe(await digestOf(stateAt(100)));
    expect(status().checkpointFailures).toEqual([]);
  });

  it("a backward seek before any checkpoint was kept beyond tick 0 starts from tick 0's", async () => {
    const f = fakeRun({ checkpoints: true });
    const { seek, status } = await openAt(f, 30);
    await seek(8);
    expect(await seek(3)).toMatchObject({ via: "checkpoint", restoredAt: 0 });
    expect(f.loads()).toBe(1);
    expect(status().checkpoints!.ticks).toEqual([0]);
  });

  it("a refused restore drops the checkpoints and loads the record again, as before", async () => {
    const f = fakeRun({ checkpoints: true, refuse: true });
    const { seek, status } = await openAt(f, 40);
    await seek(40);
    expect(await seek(25)).toMatchObject({ via: "load", restoredAt: null });
    expect(f.loads()).toBe(2);
    expect(status().checkpointFailures).toEqual(["refused"]);
    expect(status().checkpoints!.ticks).toEqual([0, 10, 20]);
  });

  it("without the members (a simulation or build without checkpoints): today's behaviour", async () => {
    const f = fakeRun();
    const { seek, status } = await openAt(f, 40);
    await seek(40);
    const advanced = f.advanced();
    expect(await seek(25)).toMatchObject({ from: 40, to: 25, via: "load", restoredAt: null });
    expect(f.advanced() - advanced).toBe(25);
    expect(f.loads()).toBe(2);
    expect(status().checkpoints).toEqual({ every: 10, ticks: [], bytes: 0 });
  });

  it("Play from a checkpoint's tick goes on tick by tick to the end and is checked exact", async () => {
    const f = fakeRun({ checkpoints: true });
    const { v, seek, status } = await openAt(f, 24);
    await seek(24);
    await seek(4);
    (document.querySelector('[data-testid="replay-play"]') as HTMLButtonElement).click();
    await until(() => v.status().phase === "ready" && v.status().tick === 24, 15_000);
    expect(status().result).toBe("exact");
    expect(f.loads()).toBe(1);
  });
});
