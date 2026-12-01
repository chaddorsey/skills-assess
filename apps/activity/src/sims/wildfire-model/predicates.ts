// Wildfire's predicate table (plan 004, unit S6; AUDIT §1.1, `actions/predicates.ts`):
// which of the simulation's own events stand for each moment the predicates
// read. The matcher machinery is generic and stays in `actions/predicates.ts`,
// which builds wildfire's `PREDICATES` from this table; the adapter's
// `predicates` member is that object.
//
// The names and payloads are the simulation's own, from
// upstream/wildfire-model/LOGGED-EVENTS.md and the call sites at the pin
// (src/components/bottom-bar.tsx, terrain-panel.tsx,
// wind-circular-control.tsx), and from the captured stream in
// fixtures/wildfire-model/log-stream-rung1.jsonl. Why each one, and the known
// limits, are stated where the machinery reads them (actions/predicates.ts).
//
// A table only: no function, and nothing imported at run time (the type
// import below is erased), so `actions/predicates.ts` can import it without a
// cycle.

import type { PredicateEvents } from "../../actions/predicates";

export const WILDFIRE_PREDICATE_EVENTS: PredicateEvents = {
  // Start logs it for a first start and for a resume after a pause
  // (bottom-bar.tsx handleStart), so a resume counts.
  runStarted: [{ name: "SimulationStarted" }],
  // The fire burned out. The other reasons (SimulationRestarted,
  // SimulationReloaded, TopBarReloadButtonClicked) are a run thrown away.
  runEnded: [{ name: "SimulationEnded", field: "reason", equals: "ByItself" }],
  // The Restart button. Clear All logs SimulationReloaded and does not count.
  restarted: [{ name: "SimulationRestarted" }],
  // SparkButtonClicked only arms the tool.
  sparkPlaced: [{ name: "SparkPlaced" }],
  // The student changed a value in Terrain Setup.
  setupChanged: [{ name: "ZoneUpdated" }, { name: "WindUpdated" }, { name: "ZonesCountChanged" }],
  // Cancel in Terrain Setup throws the staged change away (terrain-panel.tsx
  // handleCancel).
  setupCancelled: [{ name: "TerrainPanelClosed", field: "reason", equals: "cancel" }],
  // After any of these no run is in progress: SimulationStopped is a pause
  // (or entering Fire Line mode); Start is needed again to go on.
  runHalted: [
    { name: "SimulationStopped" },
    { name: "SimulationEnded" },
    { name: "SimulationRestarted" },
    { name: "SimulationReloaded" },
  ],
};
