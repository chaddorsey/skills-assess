// The Lab water model's bridge readers (plan 016, unit L1): its region locator, which the Lab adapter carries as
// `regions` (`apps/activity/src/sims/lab/layout.ts`) and the bridge uses (`../../bridge/index.ts`, `createBridge`).
// Imported as `@hazbot/sim-host/sims/lab` (package.json `exports`).
//
// Nothing here touches `window` or the frame when it is loaded.

export { labRegionLocator, labRegions, placeRegion, patchToPage, templateOf, LAB_PLACES, type LabPlace, type LabTemplate, type LabWorld } from "./regions";
