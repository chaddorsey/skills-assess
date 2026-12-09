// The Evolution Readiness bridge readers (plan 022, unit ER3): the state reader over the shell's hook (K10).
// Imported as `@hazbot/sim-host/sims/evolution-readiness` (package.json `exports`). ER4 adds the graph and the regions.
//
// Nothing here touches `window` or the frame when it is loaded.
export {
  ER_DIGEST_TICKS,
  ER_RUN_HOOK_FORMAT,
  readErState,
  toErDigests,
  toErModelState,
  toErRunCurrent,
  type ErDigests,
  type ErModelState,
  type ErRunCurrent,
  type ErSpeciesCount,
  type ErStateRead,
} from "./read";
