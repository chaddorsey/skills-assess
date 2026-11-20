import { describe, expect, it } from "vitest";
import { CursorPath, arcPath, runPath, sampleAt, type FrameSource, type Point } from "./timeline";

const WAYPOINTS: Point[] = [
  { x: 40, y: 600 },
  { x: 320, y: 410 },
  { x: 700, y: 455 },
  { x: 1100, y: 120 },
];
const TIMES = [0, 0.05, 0.1, 0.25, 0.5, 0.9, 1.3, 1.7, 2.0, 2.5];

function sampleRun(): Point[] {
  // a fresh path each run: nothing carried over between runs
  const path = new CursorPath(WAYPOINTS);
  const arc = arcPath({ x: 100, y: 700 }, { x: 900, y: 200 });
  return [
    ...TIMES.map((t) => sampleAt(path, 2.0, t, "teaching")),
    ...TIMES.map((t) => sampleAt(path, 2.0, t, "brisk")),
    ...TIMES.map((t) => sampleAt(arc, 1.5, t, "linear")),
  ];
}

// A frame source that steps a fixed dt; no wall clock.
function fixedFrames(dt: number): FrameSource {
  let now = 0;
  const queue: (() => void)[] = [];
  return {
    now: () => now,
    request: (cb) => {
      queue.push(cb);
      queueMicrotask(() => {
        now += dt;
        queue.shift()?.();
      });
    },
  };
}

async function runOnce(): Promise<Point[]> {
  const out: Point[] = [];
  await runPath(new CursorPath(WAYPOINTS), 1.0, (pt) => out.push(pt), { frames: fixedFrames(1 / 60), profile: "teaching" });
  return out;
}

describe("timeline", () => {
  it("gives identical positions at fixed times on two runs", () => {
    const a = sampleRun();
    const b = sampleRun();
    expect(a.length).toBe(TIMES.length * 3);
    expect(b).toStrictEqual(a);
  });

  it("starts and ends exactly on the first and last waypoints", () => {
    const path = new CursorPath(WAYPOINTS);
    expect(sampleAt(path, 2, 0)).toStrictEqual(WAYPOINTS[0]);
    expect(sampleAt(path, 2, 2)).toStrictEqual(WAYPOINTS[3]);
    expect(sampleAt(path, 2, 99)).toStrictEqual(WAYPOINTS[3]);
  });

  it("runPath driven by a fixed-step frame source yields identical samples on two runs", async () => {
    const a = await runOnce();
    const b = await runOnce();
    expect(a.length).toBeGreaterThan(50);
    expect(b).toStrictEqual(a);
    expect(a[a.length - 1]).toStrictEqual(WAYPOINTS[3]);
  });

  it("runPath rejects when aborted", async () => {
    let frames = 0;
    const p = runPath(new CursorPath(WAYPOINTS), 1.0, () => frames++, {
      frames: fixedFrames(1 / 60),
      isAborted: () => frames >= 3,
    });
    await expect(p).rejects.toThrow("demo aborted");
    expect(frames).toBe(3);
  });

  it("needs at least two waypoints", () => {
    expect(() => new CursorPath([{ x: 0, y: 0 }])).toThrow("at least two waypoints");
  });
});
