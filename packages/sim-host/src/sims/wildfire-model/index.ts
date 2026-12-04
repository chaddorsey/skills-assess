// Wildfire's bridge readers (plan 004, unit S7): the graph reader, the region
// locator and the camera access its adapter carries
// (`apps/activity/src/sims/wildfire-model/adapter.ts`, `layout.ts`) and the
// bridge uses (`../../bridge/index.ts`, `createBridge`). Imported as
// `@hazbot/sim-host/sims/wildfire-model` (package.json `exports`, plan 004
// amendment 91(b)), so an adapter can load it without the package root, whose
// LARA host loads iframe-phone, which touches `window` on import.
//
// Nothing here touches `window` or the frame when it is loaded; at call time
// everything goes through `ReachIn` (../../bridge/reach-in.ts).

export { wildfireGraphRead, readGraph } from "./graph";
export { wildfireRegionLocator, deriveRegions, readCellState, regionsKey, FIRE_STATE } from "./regions";
export { wildfireCamera, WILDFIRE_CAMERA_LIMITS } from "./camera";
// Plan 005, V7: patch 0005's run hook (the adapter's `runCapture` member), and
// the packing of a record for storage.
export {
  wildfireRunHook, RUN_HOOK_FORMAT, toRunRecord, toRunRead, toModelState, packRun, unpackRun, packFloat64, unpackFloat64,
  packUint32, unpackUint32, replayQuery,
} from "./run-hook";
