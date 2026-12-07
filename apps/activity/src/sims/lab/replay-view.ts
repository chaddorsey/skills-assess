// The Lab water model's replay view (plan 016, unit L6a; plan 019 N3's member, evidence/run-record.ts
// `SimReplayView`): the replay frame loads the shell with `replayMode=true` (./shell/shell.js), which disables
// Start/Pause, Reset, the rain slider and the template pulldown (the run-changing controls) and keeps "Follow water
// droplet" usable (its droplet draws from patch 0002's separate generator, so following never changes the model).
//
// The display state kept with a saved run: the Lab has no tabs; its controls are shown per page (a3p2, the
// water-permeability interactive, has no template pulldown). Read from the run's own record (its interactive).
import type { LabRunRead } from "@hazbot/sim-host/sims/lab";
import { RUN_DISPLAY_FORMAT, type RunDisplayState, type SimReplayView } from "../../evidence/run-record";

export const LAB_REPLAY_MODE = "replayMode=true";

// The shell's controls, by its own selectors (contracts LAB_ANCHORS locate the same elements).
const PULLDOWN = { id: "template-pulldown", selector: "#templatePulldown select" };

export function labDisplay(interactive: string): RunDisplayState {
  const pulldown = interactive === "water-table";
  return {
    format: RUN_DISPLAY_FORMAT,
    tabs: { shown: [], hidden: [] },
    controls: {
      shown: [...(pulldown ? ["template-pulldown"] : []), "rain-slider", "reset", "start-pause", "follow-droplet"],
      unavailable: [],
      hidden: pulldown ? [] : ["template-pulldown"],
    },
    open: null,
    settings: { interactive },
  };
}

export const labReplayView: SimReplayView<LabRunRead> = {
  query: (q) => (q.length > 0 ? `${q}&${LAB_REPLAY_MODE}` : LAB_REPLAY_MODE),
  viewing: [{ id: "follow-droplet", selector: "#followRainButton button" }],
  runChanging: [
    { id: "start-pause", selector: "#playback .play-pause" },
    { id: "reset", selector: "#playback .reset" },
    { id: "rain-slider", selector: "#rainSlider input" },
    PULLDOWN,
  ],
  display: (read) => labDisplay(read.interactive),
};
