// @vitest-environment jsdom
// Plan 019, unit M2 (the owner's G2 mark 3c, 2026-12-07: "add flood's acts (a setting or tab change, the Time slider,
// placing a levee) to the tour stop list"): each simulation declares the events that are its student's acts (adapter
// member `studentActs`), and a tour (features/tour.ts) stops at the first of its own simulation's. Wildfire's list is
// the one list every simulation used before M2 (tour.ts ACT_EVENTS at e295e39), moved unchanged; flood's and the Lab's
// are their own. Pinned here: each list, that wildfire's equals the old one byte for byte, and that a tour given flood's
// or the Lab's list stops at a setting change while one given wildfire's (the default) does not.
import { FLOOD_STUDENT_ACTS, LAB_EVENTS, LAB_STUDENT_ACTS, WILDFIRE_STUDENT_ACTS, type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { cbioAdapter } from "../sims/connected-bio-spaces/adapter";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { labAdapter } from "../sims/lab/adapter";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { companionStudentActs } from "./companion";
import { DEFAULT_STUDENT_ACTS, createTour, isStudentAct } from "./tour";

// tour.ts ACT_EVENTS at e295e39 (the base of unit M2), verbatim, in its order.
const ACT_EVENTS_AT_BASE = [
  "SimulationStarted",
  "SimulationStopped",
  "SimulationRestarted",
  "SimulationReloaded",
  "SparkPlaced",
  "ZoneUpdated",
  "WindUpdated",
  "ZonesCountChanged",
  "TerrainPanelZoneChanged",
  "TerrainPanelSettingsSaved",
  "TerrainPanelClosed",
  "ChartTabShown",
  "ChartTabHidden",
  "GraphDataRangeToggled",
  "SpeedChanged",
  "FireLineAdded",
  "FireLineFirstEndPlaced",
  "FireLineUpdated",
  "FireLineCanceled",
  "Helitack",
  "VegetationKeyShown",
  "VegetationKeyHidden",
  "FullscreenEnabled",
  "FullscreenDisabled",
  "AboutDialogOpened",
  "ShareDialogOpened",
];

const FLOOD_PINNED = [
  "SimulationStarted",
  "SimulationStopped",
  "SimulationRestarted",
  "SimulationReloaded",
  "RainIntensityUpdated",
  "StormDurationUpdated",
  "StartingWaterLevelUpdated",
  "MapLayerChanged",
  "PlacesLayerShow",
  "PlacesLayerHidden",
  "POILayerShown",
  "POILayerHidden",
  "TimePeriodChanged",
  "SidePanelTabChanged",
  "TimeSliderChanged",
  "LeveeAdded",
  "LeveeRemoved",
  "AddRemoveLeveeModeEnabled",
  "AddRemoveLeveeModeDisabled",
  "FullscreenEnabled",
  "FullscreenDisabled",
  "ShareDialogOpened",
  "AboutDialogOpened",
];

describe("each simulation's student acts (unit M2)", () => {
  it("wildfire declares the list tour.ts held for every simulation before M2, unchanged, and it is the default", () => {
    expect([...WILDFIRE_STUDENT_ACTS]).toEqual(ACT_EVENTS_AT_BASE);
    expect(wildfireAdapter.studentActs).toBe(WILDFIRE_STUDENT_ACTS);
    expect(DEFAULT_STUDENT_ACTS).toBe(WILDFIRE_STUDENT_ACTS);
    for (const n of ACT_EVENTS_AT_BASE) expect(isStudentAct(n), n).toBe(true);
  });

  it("flood declares its own: what stopped a flood tour before, plus a setting or tab change, the Time slider and the levee tool (3c)", () => {
    expect([...FLOOD_STUDENT_ACTS]).toEqual(FLOOD_PINNED);
    expect(floodAdapter.studentActs).toBe(FLOOD_STUDENT_ACTS);
    for (const n of ["RainIntensityUpdated", "StormDurationUpdated", "StartingWaterLevelUpdated", "SidePanelTabChanged", "TimeSliderChanged", "LeveeAdded"]) {
      expect(isStudentAct(n, FLOOD_STUDENT_ACTS), n).toBe(true);
      expect(isStudentAct(n), `${n} is not in wildfire's list`).toBe(false);
    }
    for (const n of ["SimulationMouseEnter", "SimulationMouseLeave", "SimulationEnded"]) expect(isStudentAct(n, FLOOD_STUDENT_ACTS), n).toBe(false);
    for (const n of ["TopBarReloadButtonClicked", "SimulationClicked", "ZoomInClicked", "CameraResetClicked"]) expect(isStudentAct(n, FLOOD_STUDENT_ACTS), n).toBe(true);
    // No flood name entered wildfire's list.
    for (const n of FLOOD_PINNED.filter((x) => !ACT_EVENTS_AT_BASE.includes(x))) expect((WILDFIRE_STUDENT_ACTS as readonly string[]).includes(n), n).toBe(false);
  });

  it("the Lab declares its own: every Lab event (Start, Pause, Reset or the menu, the slider, the menu); its press by the suffix", () => {
    expect([...LAB_STUDENT_ACTS]).toEqual(["StartedModel", "StoppedModel", "ReloadedModel", "SliderChanged", "PulldownChanged"]);
    expect(labAdapter.studentActs).toBe(LAB_STUDENT_ACTS);
    for (const n of LAB_EVENTS) expect(isStudentAct(n, LAB_STUDENT_ACTS), n).toBe(true);
  });

  it("Connected Bio declares none (it has no tour scripts), so it keeps the default", () => {
    expect(cbioAdapter.studentActs).toBeUndefined();
  });
});

// A tour that waits forever once playing (its wait is never let run), on a fake record and stream.
function playingTour(studentActs?: readonly string[]) {
  const listeners = new Set<(e: StreamEvent) => void>();
  const rung = { kind: "rung", seq: 1, enteredRung: "p" } as unknown as EvidenceEntry;
  const tour = createTour({
    record: { entries: () => [rung], subscribe: () => () => {} },
    stream: { subscribe: (l) => (listeners.add(l), () => listeners.delete(l)) },
    scripts: { "tour-p": "wait 60s\ngoHome\n" },
    dispatch: () => ({ accepted: Promise.resolve({ ok: true, seq: 2 }), completed: Promise.resolve({ ok: true, seq: 2 }) }),
    cancelOwner: () => 0,
    ready: () => Promise.resolve(),
    timers: { set: () => () => {}, clear: () => {} },
    defer: (fn) => fn(),
    ...(studentActs ? { studentActs } : {}),
  });
  const emit = (name: string) => {
    for (const l of [...listeners]) l({ name, data: null, at: 0 });
  };
  return { tour, emit };
}
const flush = () => new Promise<void>((r) => setImmediate(r));

describe("a tour stops at its own simulation's acts", () => {
  for (const [sim, acts, act] of [
    ["flood", FLOOD_STUDENT_ACTS, "RainIntensityUpdated"],
    ["flood", FLOOD_STUDENT_ACTS, "SidePanelTabChanged"],
    ["flood", FLOOD_STUDENT_ACTS, "TimeSliderChanged"],
    ["flood", FLOOD_STUDENT_ACTS, "LeveeAdded"],
    ["lab", LAB_STUDENT_ACTS, "SliderChanged"],
    ["lab", LAB_STUDENT_ACTS, "StartedModel"],
  ] as const) {
    it(`${sim}: ${act} stops it; with no list given (wildfire's) it does not`, async () => {
      const own = playingTour(acts);
      await flush();
      expect(own.tour.status().state).toBe("playing");
      own.emit(act);
      expect(own.tour.status().visits[0]).toMatchObject({ end: "stopped", stoppedBy: act });

      const dflt = playingTour();
      await flush();
      dflt.emit(act);
      expect(dflt.tour.status().state).toBe("playing");
    });
  }

  it("with no list given, wildfire's acts stop it as before (SparkPlaced), and the pointer does not", async () => {
    const t = playingTour();
    await flush();
    t.emit("SimulationMouseEnter");
    expect(t.tour.status().state).toBe("playing");
    t.emit("SparkPlaced");
    expect(t.tour.status().visits[0]).toMatchObject({ end: "stopped", stoppedBy: "SparkPlaced" });
  });
});

// Unit M2 (the orchestrator's ruling, 2026-12-07): the model-tab tour on a companion page (features/companion.ts) stops at
// the host's and the companions' student acts combined; with none declared, the default.
describe("the model-tab tour's acts: host and companions combined", () => {
  it("flood hosting the Lab: flood's acts then the Lab's, each once; a tour given them stops at either model's act", async () => {
    const acts = companionStudentActs(floodAdapter, [{ adapter: labAdapter }])!;
    expect(acts).toEqual([...FLOOD_STUDENT_ACTS, ...LAB_STUDENT_ACTS]);
    expect(companionStudentActs(floodAdapter, [{ adapter: labAdapter }, { adapter: labAdapter }])).toEqual(acts);
    for (const act of ["SidePanelTabChanged", "SliderChanged"]) {
      const t = playingTour(acts);
      await flush();
      t.emit(act);
      expect(t.tour.status().visits[0], act).toMatchObject({ end: "stopped", stoppedBy: act });
    }
  });

  it("undefined when neither the host nor a companion declares any (the tour then takes the default)", () => {
    expect(companionStudentActs({}, [{ adapter: {} }])).toBeUndefined();
    expect(companionStudentActs({}, [])).toBeUndefined();
    expect(companionStudentActs({}, [{ adapter: labAdapter }])).toEqual([...LAB_STUDENT_ACTS]);
  });
});
