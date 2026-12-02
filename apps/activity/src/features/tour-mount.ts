// Plan 009, unit M2: the wordless tour on the page (features/tour.ts has the
// rules). Mounted from main.ts; does nothing and creates nothing unless the
// URL carries `tour=1` and the page's simulation has at least one `tour-…`
// script. This file holds the page's side only: the switch, "ready" (Hazbot on
// the stage, the bridge ready, the next page not still loading, polled), and
// the debug handle `window.__hazbot.tour.status()`.
import type { Bridge } from "@hazbot/sim-host";
import type { FeatureContext } from "../main";
import type { Actions } from "./actions";
import { createTour, tourOn, type Tour } from "./tour";

const READY_POLL_MS = 250;

export function mountTour(
  ctx: FeatureContext,
  actions: Pick<Actions, "record" | "dispatcher" | "hazbotReady">,
  bridge: Pick<Bridge, "ready">,
  loading: () => boolean,
  onIdle: () => void,
  search: string = window.location.search,
): Tour | null {
  if (!tourOn(search)) return null;
  const scripts = ctx.sim.scripts ?? {};
  if (!Object.keys(scripts).some((n) => n.startsWith("tour-"))) {
    ctx.debug.tourRefused = `tour=1 is refused: the simulation "${ctx.sim.key}" has no tour scripts`;
    return null;
  }
  const ready = (): Promise<void> =>
    new Promise<void>((resolve) => {
      const check = () => {
        if (bridge.ready() && !loading()) resolve();
        else window.setTimeout(check, READY_POLL_MS);
      };
      void actions.hazbotReady.then(() => window.setTimeout(check, 0));
    });
  const tour = createTour({
    record: actions.record,
    stream: ctx.host,
    scripts,
    vocabulary: ctx.sim.vocabulary,
    dispatch: (request) => actions.dispatcher.dispatch(request),
    cancelOwner: (owner) => actions.dispatcher.cancelOwner(owner),
    ready,
    onIdle,
  });
  ctx.debug.tour = { status: () => JSON.parse(JSON.stringify(tour.status())) as unknown };
  return tour;
}
