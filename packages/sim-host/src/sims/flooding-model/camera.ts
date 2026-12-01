// Flood's camera access (plan 004, unit S9): a read-only shim over the two
// globals `patches/flooding-model/0001-expose-camera.patch` publishes —
// `window.hazbotCamera` (drei's PerspectiveCamera, the live three.js camera)
// and `window.hazbotCameraControls` (drei's `CameraControls`, from the
// `camera-controls` package, 2.4.1 at the pin) — shaped as the bridge's
// `LiveControls` (an OrbitControls shape: `target`, `update()`, limits).
//
// READ-ONLY (plan 004, amendment 94(d)): Hazbot does not move flood's camera
// in this plan. The member says so (`readOnly: true`), the page refuses `view`
// and `restoreView` for a simulation whose camera is read-only
// (apps/activity/src/features/actions.ts, `capabilityRefusals`), and the
// shim's `target.set` and `update` throw rather than write. Projection,
// snapshots and limits only read.
//
// Limits (upstream `src/components/view-3d/view-3d.tsx` and
// `src/config.ts` at 083868b): distance 1..4 (`minCameraDistance`,
// `maxCameraDistance`), polar 0..0.45π, azimuth ±0.4π. The bridge reports the
// controls' own values and uses these only where the controls give none.
//
// Reaches the frame only through `ReachIn.global()`. Importable in node.

import type { CameraLimits, SimCamera } from "../../bridge/camera";
import type { LiveCamera, LiveControls, Reach, ReachIn } from "../../bridge/reach-in";

export const FLOOD_CAMERA_LIMITS: CameraLimits = {
  minDistance: 1,
  maxDistance: 4,
  minPolarAngle: 0,
  maxPolarAngle: Math.PI * 0.45,
  minAzimuthAngle: -Math.PI * 0.4,
  maxAzimuthAngle: Math.PI * 0.4,
};

export const FLOOD_CAMERA_READ_ONLY_REASON = "Hazbot does not move flood's camera (plan 004, amendment 94(d))";

const refuse = (what: string) => (): never => {
  throw new Error(`${what}: the camera is read-only; ${FLOOD_CAMERA_READ_ONLY_REASON}`);
};

const num = (v: unknown): number => (typeof v === "number" ? v : Number(v));
const limit = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

// The `camera-controls` instance as an OrbitControls-shaped, read-only view:
// its current target (not the end of a transition) copied into plain numbers,
// and its limits.
export function floodControls(reach: ReachIn): Reach<LiveControls> {
  const found = reach.global<any>("hazbotCameraControls", "no-controls");
  if (!found.ok) return found;
  const cc = found.value;
  const position = cc?.camera?.position;
  if (typeof cc.getTarget !== "function" || !position || typeof position.clone !== "function") {
    return { ok: false, reason: "no-controls" };
  }
  // getTarget(out, receiveEndValue): false gives the target the camera is
  // drawn with now, mid-transition included.
  const t = cc.getTarget(position.clone(), false);
  const controls: LiveControls = {
    target: { x: num(t?.x), y: num(t?.y), z: num(t?.z), set: refuse("target.set") },
    update: refuse("update"),
    minDistance: limit(cc.minDistance),
    maxDistance: limit(cc.maxDistance),
    minPolarAngle: limit(cc.minPolarAngle),
    maxPolarAngle: limit(cc.maxPolarAngle),
    minAzimuthAngle: limit(cc.minAzimuthAngle),
    maxAzimuthAngle: limit(cc.maxAzimuthAngle),
  };
  return { ok: true, value: controls };
}

export interface FloodCamera extends SimCamera {
  // Plan 004, amendment 94(d): the page never writes this camera.
  readonly readOnly: true;
}

export const floodCamera: FloodCamera = {
  readOnly: true,
  camera: (reach) => reach.global<LiveCamera>("hazbotCamera", "no-camera"),
  controls: floodControls,
  limits: FLOOD_CAMERA_LIMITS,
};
