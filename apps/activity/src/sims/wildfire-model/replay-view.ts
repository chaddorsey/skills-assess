// Wildfire's replay view (plan 019, unit N3; evidence/run-record.ts `SimReplayView`): the replay frame loads with
// `replayMode=true`, which patch 0007 reads to make the replay instance read-only (as upstream's report mode: Start,
// Restart, Clear All, Setup, Spark, Fireline, Helitack and the speed disabled, the top bar's reload not shown) while
// its Graph tab, the graph's own controls, the vegetation key and the camera stay usable, and its graph follows the
// replay tick by tick (patch 0007's chart store sampling, carried by its checkpoints).
//
// The display state kept with a saved run: wildfire's one tab (Graph) is always shown; the controls its settings
// decide are the fire line and helitack (an availability flag off leaves the button shown but never usable), the
// burn index colouring, the severe drought and forest-with-suppression choices in Setup, and the drought level
// (locked: shown, not usable). Defaults are upstream's (`src/config.ts` `getDefaultConfig`) for a setting the run's
// configuration does not hold. The open tab is Graph while its panel is open.
import type { ReplayRead } from "@hazbot/contracts";
import { RUN_DISPLAY_FORMAT, type RunDisplayState, type SimReplayView } from "../../evidence/run-record";

export const WILDFIRE_REPLAY_MODE = "replayMode=true";

// The settings read, with upstream's defaults.
export const WILDFIRE_DISPLAY_SETTINGS = {
  fireLineAvailable: true,
  helitackAvailable: true,
  showBurnIndex: true,
  severeDroughtAvailable: true,
  forestWithSuppressionAvailable: true,
  droughtIndexLocked: false,
  showVegetationKey: false,
} as const;
type Setting = keyof typeof WILDFIRE_DISPLAY_SETTINGS;

const testId = (id: string, t: string = id) => ({ id, selector: `[data-testid="${t}"]` });

export function wildfireDisplay(config: { readonly [key: string]: unknown } | null | undefined, view: unknown): RunDisplayState {
  const c = config ?? {};
  const read = (k: Setting): boolean => (typeof c[k] === "boolean" ? (c[k] as boolean) : WILDFIRE_DISPLAY_SETTINGS[k]);
  const controls: { shown: string[]; unavailable: string[]; hidden: string[] } = { shown: [], unavailable: [], hidden: [] };
  const put = (id: string, where: keyof typeof controls) => controls[where].push(id);
  put("fireline", read("fireLineAvailable") ? "shown" : "unavailable");
  put("helitack", read("helitackAvailable") ? "shown" : "unavailable");
  put("burn-index", read("showBurnIndex") ? "shown" : "hidden");
  put("severe-drought", read("severeDroughtAvailable") ? "shown" : "hidden");
  put("forest-with-suppression", read("forestWithSuppressionAvailable") ? "shown" : "hidden");
  put("drought-level", read("droughtIndexLocked") ? "unavailable" : "shown");
  const tab = (view as { tab?: unknown } | null)?.tab;
  const settings: { [key: string]: unknown } = {};
  for (const k of Object.keys(WILDFIRE_DISPLAY_SETTINGS) as Setting[]) settings[k] = read(k);
  return {
    format: RUN_DISPLAY_FORMAT,
    tabs: { shown: ["graph"], hidden: [] },
    controls,
    open: tab === "graph" ? "graph" : null,
    settings,
  };
}

export const wildfireReplayView: SimReplayView<ReplayRead> = {
  query: (q) => (q.length > 0 ? `${q}&${WILDFIRE_REPLAY_MODE}` : WILDFIRE_REPLAY_MODE),
  viewing: [testId("graph-tab", "right-panel-tab"), testId("vegetation-key", "vegetation-key-switch")],
  runChanging: [
    testId("start", "start-button"),
    testId("restart", "restart-button"),
    testId("clear-all", "clear-all-button"),
    testId("setup", "terrain-button"),
    testId("spark", "spark-button"),
    testId("fireline", "fireline-button"),
    testId("helitack", "helitack-button"),
    testId("speed", "speed-control"),
    testId("reload"),
  ],
  display: (read, view) => wildfireDisplay(read.config, view),
};
