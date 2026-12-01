// Wildfire's camera access (plan 004, unit S7; AUDIT §1.3 row `camera.ts`):
// the two globals patch 0001 publishes — the live camera and its
// OrbitControls — and upstream's limits. Importable in node.
//
// Limits: upstream `components/view-3d/view-3d.tsx` sets distance 0.8..5 from
// the target, polar angle 0..0.4π from +Z and azimuth ±45°. The bridge reports
// the controls' own values and uses these only for a limit the controls do not
// give as a finite number (upstream-contract.spec.ts checks the reported ones).

import type { CameraLimits, SimCamera } from "../../bridge/camera";

export const WILDFIRE_CAMERA_LIMITS: CameraLimits = {
  minDistance: 0.8,
  maxDistance: 5,
  minPolarAngle: 0,
  maxPolarAngle: Math.PI * 0.4,
  minAzimuthAngle: -Math.PI * 0.25,
  maxAzimuthAngle: Math.PI * 0.25,
};

// Patch 0001's globals (`patches/wildfire-model/0001-*.patch`), read through
// `ReachIn` per call.
export const wildfireCamera: SimCamera = {
  camera: (reach) => reach.camera(),
  controls: (reach) => reach.controls(),
  limits: WILDFIRE_CAMERA_LIMITS,
};
