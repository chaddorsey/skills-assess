// The simulation's camera as numbers (K2), and the one write the bridge makes
// to it: a pose (R29). Uses the two globals of patch 0001 — the live camera
// and its OrbitControls — fetched from `reach-in.ts` on every call.
//
// Upstream limits (`components/view-3d/view-3d.tsx`): distance 0.8..5 from
// the target, polar angle 0..0.4π from +Z, azimuth ±45°, panning off (writing
// the target directly still works). `controls.update()` clamps a written pose
// to them, so `writePose` returns the pose actually reached.
import type { CameraPose, CameraSnapshot, CellBounds, Vec3 } from "@hazbot/contracts";
import type { ReachIn } from "./reach-in";

export interface CameraLimits {
  readonly minDistance: number;
  readonly maxDistance: number;
  readonly minPolarAngle: number;
  readonly maxPolarAngle: number;
  readonly minAzimuthAngle: number;
  readonly maxAzimuthAngle: number;
}

// Upstream's values, used by `framePoseForBox` when the caller gives none.
export const UPSTREAM_MIN_DISTANCE = 0.8;
export const UPSTREAM_MAX_DISTANCE = 5;

// An axis-aligned box in the simulation's world (view) units.
export interface WorldBox {
  readonly min: Vec3;
  readonly max: Vec3;
}

const vec = (v: { x: number; y: number; z: number }): [number, number, number] => [Number(v.x), Number(v.y), Number(v.z)];
const finite3 = (v: readonly number[]): boolean => v.length === 3 && v.every((n) => Number.isFinite(n));

// Position, OrbitControls target, up and both matrices, as plain numbers, after
// `updateMatrixWorld(true)` (which also refreshes `matrixWorldInverse`). Null
// when the camera or its controls are not there yet.
export function snapshotCamera(reach: ReachIn): CameraSnapshot | null {
  const camera = reach.camera();
  const controls = reach.controls();
  if (!camera.ok || !controls.ok) return null;
  const c = camera.value;
  c.updateMatrixWorld(true);
  return {
    position: vec(c.position),
    target: vec(controls.value.target),
    up: vec(c.up),
    projectionMatrix: Array.from(c.projectionMatrix.elements, Number),
    matrixWorldInverse: Array.from(c.matrixWorldInverse.elements, Number),
  };
}

export function readPose(reach: ReachIn): CameraPose | null {
  const camera = reach.camera();
  const controls = reach.controls();
  if (!camera.ok || !controls.ok) return null;
  return { position: vec(camera.value.position), target: vec(controls.value.target), up: vec(camera.value.up) };
}

// Sets the camera position and the OrbitControls target, then
// `controls.update()`, which re-derives the controls' spherical state and
// clamps it to upstream's limits. Returns the pose reached, which differs from
// the pose asked for when the request was outside the limits. `pose.up` is not
// written: upstream fixes up at +Z. Null (and nothing written) when the camera
// is not ready or the pose is not finite numbers.
export function writePose(reach: ReachIn, pose: CameraPose): CameraPose | null {
  if (!finite3(pose.position) || !finite3(pose.target)) return null;
  const camera = reach.camera();
  const controls = reach.controls();
  if (!camera.ok || !controls.ok) return null;
  camera.value.position.set(pose.position[0], pose.position[1], pose.position[2]);
  controls.value.target.set(pose.target[0], pose.target[1], pose.target[2]);
  controls.value.update();
  return readPose(reach);
}

export function readLimits(reach: ReachIn): CameraLimits | null {
  const controls = reach.controls();
  if (!controls.ok) return null;
  const c = controls.value;
  // Infinite limits (OrbitControls' defaults) would not survive JSON; upstream
  // sets finite ones, and the fallbacks here are upstream's own values.
  const n = (v: unknown, fallback: number): number => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
  return {
    minDistance: n(c.minDistance, UPSTREAM_MIN_DISTANCE),
    maxDistance: n(c.maxDistance, UPSTREAM_MAX_DISTANCE),
    minPolarAngle: n(c.minPolarAngle, 0),
    maxPolarAngle: n(c.maxPolarAngle, Math.PI * 0.4),
    minAzimuthAngle: n(c.minAzimuthAngle, -Math.PI * 0.25),
    maxAzimuthAngle: n(c.maxAzimuthAngle, Math.PI * 0.25),
  };
}

const sub = (a: Vec3, b: Vec3): [number, number, number] => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): [number, number, number] => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (a: Vec3): [number, number, number] | null => {
  const len = Math.hypot(a[0], a[1], a[2]);
  return len > 1e-9 ? [a[0] / len, a[1] / len, a[2] / len] : null;
};

// Pure. A pose that looks at the centre of `box` from the direction the camera
// is looking from NOW (so the polar and azimuth angles, already inside
// upstream's limits, are kept), at the smallest distance from which the whole
// box fits the view with `margin` to spare, clamped to the distance limits.
// The view's half-angles are taken from the camera's own projection matrix
// (`1/m[5]` vertical, `1/m[0]` horizontal), never from `fov`.
export function framePoseForBox(
  box: WorldBox,
  camera: CameraSnapshot,
  options: { readonly margin?: number; readonly minDistance?: number; readonly maxDistance?: number } = {},
): CameraPose {
  const margin = options.margin ?? 1.25;
  const minDistance = options.minDistance ?? UPSTREAM_MIN_DISTANCE;
  const maxDistance = options.maxDistance ?? UPSTREAM_MAX_DISTANCE;
  const centre: Vec3 = [(box.min[0] + box.max[0]) / 2, (box.min[1] + box.max[1]) / 2, (box.min[2] + box.max[2]) / 2];
  // From the target toward the camera.
  const back = normalize(sub(camera.position, camera.target)) ?? [0, 0, 1];
  const forward: Vec3 = [-back[0], -back[1], -back[2]];
  // Straight down, forward is parallel to up: any horizontal axis will do.
  const right = normalize(cross(forward, camera.up)) ?? [1, 0, 0];
  const up = cross(right, forward);
  const tanHalfH = 1 / Math.abs(camera.projectionMatrix[0]!);
  const tanHalfV = 1 / Math.abs(camera.projectionMatrix[5]!);
  let distance = 0;
  for (const x of [box.min[0], box.max[0]]) {
    for (const y of [box.min[1], box.max[1]]) {
      for (const z of [box.min[2], box.max[2]]) {
        const off = sub([x, y, z], centre);
        // The corner sits `toward` nearer the camera than the centre does, so
        // the camera needs that much more distance to hold it in view.
        const toward = dot(off, back);
        distance = Math.max(
          distance,
          toward + (Math.abs(dot(off, right)) / tanHalfH) * margin,
          toward + (Math.abs(dot(off, up)) / tanHalfV) * margin,
        );
      }
    }
  }
  if (!Number.isFinite(distance)) distance = maxDistance;
  distance = Math.min(maxDistance, Math.max(minDistance, distance));
  return {
    position: [centre[0] + back[0] * distance, centre[1] + back[1] * distance, centre[2] + back[2] * distance],
    target: centre,
    up: [camera.up[0], camera.up[1], camera.up[2]],
  };
}

// A pose that frames the cells inside `bounds`, by `framePoseForBox` over the
// world box of those cells (their lowest and highest elevation included).
// Nothing is written; pass the result to `writePose`. Null when not ready.
export function framePose(reach: ReachIn, bounds: CellBounds): CameraPose | null {
  const state = reach.readCellState();
  const camera = snapshotCamera(reach);
  const limits = readLimits(reach);
  if (!state.ok || !camera || !limits) return null;
  const { grid, elevation } = state.value;
  const clampX = (x: number): number => Math.min(grid.gridWidth - 1, Math.max(0, Math.round(x)));
  const clampY = (y: number): number => Math.min(grid.gridHeight - 1, Math.max(0, Math.round(y)));
  const minX = clampX(Math.min(bounds.minX, bounds.maxX));
  const maxX = clampX(Math.max(bounds.minX, bounds.maxX));
  const minY = clampY(Math.min(bounds.minY, bounds.maxY));
  const maxY = clampY(Math.max(bounds.minY, bounds.maxY));
  let low = Infinity;
  let high = -Infinity;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const e = elevation[y * grid.gridWidth + x]!;
      if (e < low) low = e;
      if (e > high) high = e;
    }
  }
  const sx = grid.planeWidth / (grid.gridWidth - 1);
  const sy = grid.planeHeight / (grid.gridHeight - 1);
  const box: WorldBox = {
    min: [minX * sx, minY * sy, low * grid.ftToViewUnit],
    max: [maxX * sx, maxY * sy, high * grid.ftToViewUnit],
  };
  return framePoseForBox(box, camera, { minDistance: limits.minDistance, maxDistance: limits.maxDistance });
}
