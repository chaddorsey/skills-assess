// The Lab water model's bridge readers (plan 016, unit L1): its region locator, which the Lab adapter carries as
// `regions` (`apps/activity/src/sims/lab/layout.ts`) and the bridge uses (`../../bridge/index.ts`, `createBridge`).
// Imported as `@hazbot/sim-host/sims/lab` (package.json `exports`).
//
// Nothing here touches `window` or the frame when it is loaded.

// Plan 016, unit L4: the state reader the Lab's facts member names as its in-frame `series` reader.
export { readLabState, readLabWorld, type LabStateReadResult, type LabWorldAgent, type LabWorldPatch, type LabWorldState } from "./read";
export { labRegionLocator, labRegions, placeRegion, patchToPage, templateOf, LAB_PLACES, type LabPlace, type LabTemplate, type LabWorld } from "./regions";
