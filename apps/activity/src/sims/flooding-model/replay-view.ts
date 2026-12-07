// Flood's replay view (plan 019, unit N3; evidence/run-record.ts `SimReplayView`): the replay frame loads with
// `replayMode=true`, which patch 0004 reads: the side panel shows every tab (Maps, Graph and the three gauges; the
// owner, 2026-12-06: "all three gauges is fine for now"), the map layers, a gauge's marker, the zoom and camera stay
// usable, and every control that would change the run is disabled (rain, storm duration, starting water level, the
// levee button, Reload, Restart, Start, the Time slider, the time period buttons and the top bar's reload). The graphs
// fill as the replay advances and patch 0004's checkpoints carry their data.
//
// The display state kept with a saved run: the tabs the page's `tabs` setting showed, and the controls its settings
// decide (the levee button, the extreme rain and very long storm choices, the time period buttons, the three map
// layers). Defaults are upstream's (`src/config.ts` `getDefaultConfig`) for a setting the run's configuration does not
// hold. The open tab is the side panel's, by name (patch 0004's `hazbotRun.view()`).
import type { FloodRunRead } from "@hazbot/sim-host/sims/flooding-model";
import { RUN_DISPLAY_FORMAT, type RunDisplayState, type SimReplayView } from "../../evidence/run-record";

export const FLOOD_REPLAY_MODE = "replayMode=true";
export const FLOOD_TABS = ["maps", "graph", "gauge1", "gauge2", "gauge3"] as const;

const testId = (id: string, t: string = id) => ({ id, selector: `[data-testid="${t}"]` });
// The side panel's tabs (contracts sims/flooding-model.ts locates them the same way: by role, and a gauge by its border class).
const tab = (id: string, border: string) => ({ id, selector: `[role="tab"][class*="side-container--${border}Border--"]` });

export function floodDisplay(config: { readonly [key: string]: unknown } | null | undefined, view: unknown): RunDisplayState {
  const c = config ?? {};
  const tabsSetting = Array.isArray(c.tabs) ? (c.tabs as unknown[]).filter((t): t is string => typeof t === "string") : [...FLOOD_TABS];
  const shownTabs = FLOOD_TABS.filter((t) => tabsSetting.includes(t));
  const flag = (k: string, d: boolean): boolean => (typeof c[k] === "boolean" ? (c[k] as boolean) : d);
  const maxLevees = typeof c.maxLevees === "number" ? c.maxLevees : 10;
  const texture = (k: string): boolean => typeof c[k] === "string" && (c[k] as string).length > 0;
  const controls: { shown: string[]; unavailable: string[]; hidden: string[] } = { shown: [], unavailable: [], hidden: [] };
  const put = (id: string, shown: boolean) => controls[shown ? "shown" : "hidden"].push(id);
  put("levees", maxLevees > 0);
  put("extreme-rain", flag("extremeRain", true));
  put("very-long-storm", flag("veryLongStorm", true));
  put("time-period-buttons", flag("timePeriodButtons", true));
  put("street-map", texture("streetTexture"));
  put("topo-map", texture("topoTexture"));
  put("permeability-map", texture("permeabilityTexture"));
  const open = (view as { tab?: unknown } | null)?.tab;
  return {
    format: RUN_DISPLAY_FORMAT,
    tabs: { shown: shownTabs, hidden: FLOOD_TABS.filter((t) => !tabsSetting.includes(t)) },
    controls,
    open: typeof open === "string" && (FLOOD_TABS as readonly string[]).includes(open) ? open : null,
    settings: {
      tabs: tabsSetting,
      activeTab: typeof c.activeTab === "string" ? c.activeTab : "gauge1",
      maxLevees,
      extremeRain: flag("extremeRain", true),
      veryLongStorm: flag("veryLongStorm", true),
      timePeriodButtons: flag("timePeriodButtons", true),
      mapType: typeof c.mapType === "string" ? c.mapType : "street",
      streetTexture: texture("streetTexture"),
      topoTexture: texture("topoTexture"),
      permeabilityTexture: texture("permeabilityTexture"),
    },
  };
}

export const floodReplayView: SimReplayView<FloodRunRead> = {
  query: (q) => (q.length > 0 ? `${q}&${FLOOD_REPLAY_MODE}` : FLOOD_REPLAY_MODE),
  viewing: [
    tab("maps-tab", "maps"),
    tab("graph-tab", "graph"),
    tab("gauge-1-tab", "gauge1"),
    tab("gauge-2-tab", "gauge2"),
    tab("gauge-3-tab", "gauge3"),
    testId("zoom-in"),
    testId("zoom-out"),
    testId("reset-camera"),
  ],
  runChanging: [
    testId("rain-intensity"),
    testId("rain-duration", "rain-duration-select"),
    testId("starting-water-level"),
    testId("levees", "levees-button"),
    testId("reload-button"),
    testId("restart-button"),
    testId("start-stop", "start-stop-button"),
    testId("time-slider"),
    testId("time-period-present"),
    testId("time-period-past"),
    testId("time-period-future"),
    testId("reload"),
  ],
  display: (read, view) => floodDisplay(read.config, view),
};
