// The Evolution Readiness replay view (plan 025, unit RP6; plan 019 N3's member, evidence/run-record.ts
// `SimReplayView`): the replay frame loads the shell with `replayMode=true` (unit RP3, `./shell/shell.js` and
// `./shell/replay.js`: the record's seed, no logging, the controls that would change the run disabled), so the
// viewer's frame may take the student's clicks.
//
// The two control lists, by the page's own `data-testid`s (contracts ER_ANCHORS; `./layout.ts` says which exist on each
// incarnation), as unit RP3's replayer (`./shell/replay.js`, its header) blocks them:
//  - viewing (usable in a replay, as in a live run; neither touches model state): "Show Graph" (`chart-visibility`)
//    and the fullscreen button.
//  - runChanging (blocked in a replay): every other anchor (the toolbar's play, pause, reset, add and remove buttons
//    and its two tools; the keypad and the hunger slider; the mountain and highlight radios; the rain and dam
//    controls; "Make graph", which sets `model.startData`), the speed slider (the replayer paces the model, not the
//    slider; plan 025 BG7), and the field itself (a press on it adds, carries, inspects or strikes).
//
// The display state kept with a saved run: Evolution Readiness has no tabs; its controls are the incarnation's anchors
// (`ER_ANCHORS_BY_MODEL`), all shown, read from the run's own record (its `model`).
import { ER_ANCHORS, type ErIncarnationId } from "@hazbot/contracts";
import type { ErRunRead } from "@hazbot/sim-host/sims/evolution-readiness";
import { RUN_DISPLAY_FORMAT, type ReplayControl, type RunDisplayState, type SimReplayView } from "../../evidence/run-record";
import { ER_ANCHORS_BY_MODEL } from "./layout";

export const ER_REPLAY_MODE = "replayMode=true";

const byTestId = (id: string): ReplayControl => ({ id, selector: `[data-testid="${id}"]` });

// The anchors usable in a replay (neither touches model state).
export const ER_VIEWING_ANCHORS = ["chart-visibility", "fullscreen-button"] as const;

export const ER_VIEWING: readonly ReplayControl[] = ER_VIEWING_ANCHORS.map(byTestId);

export const ER_RUN_CHANGING: readonly ReplayControl[] = [
  ...Object.keys(ER_ANCHORS)
    .filter((id) => !(ER_VIEWING_ANCHORS as readonly string[]).includes(id))
    .map(byTestId),
  { id: "speed-slider", selector: "#speed-slider" },
  { id: "field", selector: "#environment" },
];

export function erDisplay(model: string): RunDisplayState {
  const anchors = (ER_ANCHORS_BY_MODEL as { readonly [m: string]: readonly string[] | undefined })[model as ErIncarnationId] ?? [];
  return {
    format: RUN_DISPLAY_FORMAT,
    tabs: { shown: [], hidden: [] },
    controls: { shown: [...anchors], unavailable: [], hidden: [] },
    open: null,
    settings: { model },
  };
}

export const erReplayView: SimReplayView<ErRunRead> = {
  query: (q) => (q.length > 0 ? `${q}&${ER_REPLAY_MODE}` : ER_REPLAY_MODE),
  viewing: ER_VIEWING,
  runChanging: ER_RUN_CHANGING,
  display: (read) => erDisplay(read.model),
};
