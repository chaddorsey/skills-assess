// Ported from Dot's web/src/demo/timeline.js — the one clock a demonstration
// runs on. A path never teleports and never travels in a straight machine
// line: it follows a Catmull-Rom spline through its waypoints, paced by a
// named profile. A driver samples it ONCE per frame and uses that single
// sample for everything that must stay together (cursor, body, injected
// input), which is why they cannot drift apart.
//
// Change from Dot, for determinism (plan Unit 4): this module reads no clock
// and uses no randomness. Dot's `runPath` read `performance.now()` and
// scheduled with `requestAnimationFrame`; here both come from a `FrameSource`
// the caller passes in — in the browser, `Stage.frames`, whose time is the sum
// of the stage's frame dts. `sampleAt` gives the position at a fixed time, so
// identical inputs give identical positions on every run.

export interface Point {
  x: number;
  y: number;
}

/** Time (seconds) and frame scheduling, supplied by the caller. */
export interface FrameSource {
  now(): number;
  request(cb: () => void): void;
}

/** Catmull-Rom through p0..p3 at local t (uniform parameterization). */
function catmull(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return { x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) };
}

export type ProfileName = "teaching" | "brisk" | "linear";

/** MOTION.md in one line: attack, cruise, sharp late brake. */
export const PROFILES: Record<ProfileName, (u: number) => number> = {
  // teaching: unhurried, clearly readable, a beat of hesitation at the end
  teaching: (u) =>
    u < 0.18 ? (u / 0.18) ** 2 * 0.18 : u > 0.82 ? 0.82 + (1 - ((1 - u) / 0.18) ** 1.6) * 0.18 : u,
  // brisk: already knows where it is going
  brisk: (u) => (u < 0.12 ? (u / 0.12) ** 2 * 0.12 : u > 0.9 ? 0.9 + (1 - ((1 - u) / 0.1) ** 2) * 0.1 : u),
  linear: (u) => u,
};

export class CursorPath {
  readonly pts: Point[];
  private readonly ctrl: Point[];
  private readonly seg: number[] = [];
  readonly length: number;

  /** @param waypoints at least two */
  constructor(waypoints: readonly Point[]) {
    if (!waypoints || waypoints.length < 2) {
      throw new Error("CursorPath needs at least two waypoints");
    }
    this.pts = waypoints.map((p) => ({ x: p.x, y: p.y }));
    const first = this.pts[0]!;
    const last = this.pts[this.pts.length - 1]!;
    // duplicate the ends so the spline starts and finishes exactly on them
    this.ctrl = [first, ...this.pts, last];
    // cumulative chord length for roughly constant-speed sampling
    let total = 0;
    for (let i = 0; i < this.pts.length - 1; i++) {
      const a = this.pts[i]!;
      const b = this.pts[i + 1]!;
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      this.seg.push(d);
      total += d;
    }
    this.length = total || 1;
  }

  /** Position at normalized arc position u in [0, 1]. */
  at(u: number): Point {
    const target = Math.max(0, Math.min(1, u)) * this.length;
    let acc = 0;
    for (let i = 0; i < this.seg.length; i++) {
      const s = this.seg[i]!;
      if (acc + s >= target || i === this.seg.length - 1) {
        const local = s ? (target - acc) / s : 0;
        return catmull(this.ctrl[i]!, this.ctrl[i + 1]!, this.ctrl[i + 2]!, this.ctrl[i + 3]!, Math.max(0, Math.min(1, local)));
      }
      acc += s;
    }
    return { ...this.pts[this.pts.length - 1]! };
  }
}

/** Position on `path` at `t` seconds into a traversal lasting `sec` seconds. */
export function sampleAt(path: CursorPath, sec: number, t: number, profile: ProfileName = "teaching"): Point {
  const ease = PROFILES[profile] ?? PROFILES.teaching;
  const u = sec > 0 ? Math.min(1, Math.max(0, t / sec)) : 1;
  return path.at(ease(u));
}

export interface RunPathOptions {
  profile?: ProfileName;
  isAborted?: () => boolean;
  frames: FrameSource;
}

/**
 * Run `path` over `sec` seconds, calling `onSample(pt, u)` once per frame of
 * `frames`. Resolves at the end; rejects if `isAborted()` goes true, so a
 * cancelled demonstration stops mid-travel instead of finishing politely.
 */
export function runPath(
  path: CursorPath,
  sec: number,
  onSample: (pt: Point, u: number) => void,
  { profile = "teaching", isAborted, frames }: RunPathOptions,
): Promise<Point> {
  const ease = PROFILES[profile] ?? PROFILES.teaching;
  return new Promise((resolve, reject) => {
    const t0 = frames.now();
    const frame = () => {
      if (isAborted?.()) return reject(new Error("demo aborted"));
      const u = sec > 0 ? Math.min(1, (frames.now() - t0) / sec) : 1;
      const pt = path.at(ease(u));
      onSample(pt, u);
      if (u >= 1) return resolve(pt);
      frames.request(frame);
    };
    frames.request(frame);
  });
}

/**
 * A gentle bowed two-point path — what `goto` and `tap` travel along. The bow
 * is perpendicular to the straight line, sized as a fraction of the distance
 * and capped, so short hops stay tidy and long crossings arc like a swim.
 */
export function arcPath(from: Point, to: Point, { bow = 0.18, maxBow = 90 } = {}): CursorPath {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const amt = Math.min(maxBow, len * bow);
  const mid = { x: (from.x + to.x) / 2 + (-dy / len) * amt, y: (from.y + to.y) / 2 + (dx / len) * amt };
  return new CursorPath([from, mid, to]);
}
