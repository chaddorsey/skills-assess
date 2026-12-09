// Plan 009, unit M2: the wordless tour on the page (features/tour.ts has the
// rules). Mounted from main.ts; does nothing and creates nothing unless the
// URL carries `tour=1` and the page's simulation has at least one `tour-…`
// script. This file holds the page's side only: the switch, "ready" (Hazbot on
// the stage, the bridge ready, the next page not still loading, and then the
// tour's targets settled on screen inside the simulation frame, with limits:
// features/tour-ready.ts, polled), and the debug handle
// `window.__hazbot.tour.status()` (with `readiness`: how each visit's wait
// ended).
//
// Plan 010, unit C11: `after`, when given, is the pre-simulation opening's
// dismissal (features/opening.ts). A tour's wait begins only once it has
// resolved, so the opening comes first and the tour after it (the owner's Q7).
// Without it (the opening's switch off) the wait is exactly as before.
import type { Bridge } from "@hazbot/sim-host";
import type { SimVocabulary, Target } from "@hazbot/contracts";
import type { FeatureContext } from "../main";
import { parseScript } from "../sources/script/language";
import type { Actions } from "./actions";
import { createTour, tourOn, type Tour } from "./tour";
import { checkReady, placed, READY_POLL_MS, startReady, tourTargets, type ReadyVerdict } from "./tour-ready";
import { pageSearch } from "../defaults";
import { curriculumFor } from "../curricula/index";
import { captionedTours, createCaptionBox } from "./tour-captions";

export function mountTour(
  ctx: FeatureContext,
  actions: Pick<Actions, "record" | "dispatcher" | "hazbotReady" | "locate" | "frameBox">,
  // Plan 020, unit FR2: `anchorRect`, when given (main.ts gives the page's bridge), places a tour caption
  // (features/tour-captions.ts); without it no caption is drawn. Was Pick<Bridge, "ready">.
  bridge: Pick<Bridge, "ready"> & Partial<Pick<Bridge, "anchorRect">>,
  loading: () => boolean,
  onIdle: () => void,
  search: string = pageSearch(),
  after?: Promise<void>,
  // Plan 021, unit OX5: the page's vocabulary as the dispatcher has it (with the page anchors, features/page-anchors.ts,
  // and a companion's anchors when there is one), so a tour may name our page's controls (`tour-open`). Absent: the
  // simulation's own, as before.
  pageVocabulary?: SimVocabulary,
): Tour | null {
  if (!tourOn(search)) return null;
  if (pageVocabulary) ctx = { ...ctx, sim: { ...ctx.sim, vocabulary: pageVocabulary } };
  const simScripts = ctx.sim.scripts ?? {};
  if (!Object.keys(simScripts).some((n) => n.startsWith("tour-"))) {
    ctx.debug.tourRefused = `tour=1 is refused: the simulation "${ctx.sim.key}" has no tour scripts`;
    return null;
  }
  // Plan 020, unit FR2 (the owner's G-2 B, round 3): the page tours with their approved captions, from the curriculum's
  // context member (`framing.tourCaptions`). A curriculum without one: the scripts exactly as before, and no caption.
  const member = curriculumFor(ctx.sim)?.context ?? null;
  const captioned = captionedTours(simScripts, member);
  const anchorRect = bridge.anchorRect?.bind(bridge);
  const captionBox = member?.framing !== undefined && anchorRect !== undefined ? createCaptionBox(ctx, { anchorRect }, member.wording) : null;
  // No box (no caption table, or no way to place one): the scripts exactly as the simulation has them.
  const scripts = captionBox ? captioned.scripts : simScripts;
  // How each wait ended (for the debug handle): the script, the verdict, and
  // how long it waited.
  const readiness: Readiness[] = [];
  const readyNow = readyFor(ctx, actions, bridge, loading, scripts, readiness);
  const ready = after ? (name: string): Promise<void> => after.then(() => readyNow(name)) : readyNow;
  const tour = createTour({
    record: actions.record,
    stream: ctx.host,
    scripts,
    vocabulary: ctx.sim.vocabulary,
    // Plan 019, unit M2: the simulation's own student acts (absent: tour.ts DEFAULT_STUDENT_ACTS, wildfire's).
    ...(ctx.sim.studentActs ? { studentActs: ctx.sim.studentActs } : {}),
    dispatch: (request) => actions.dispatcher.dispatch(request),
    cancelOwner: (owner) => actions.dispatcher.cancelOwner(owner),
    ready,
    onIdle,
    ...(captionBox ? { captions: { rows: captioned.rows, show: captionBox.show, clear: captionBox.clear } } : {}),
  });
  ctx.debug.tour = {
    status: () => JSON.parse(JSON.stringify({ ...tour.status(), readiness })) as unknown,
    // Plan 020, unit FR2: the captions shown, not shown (and why) and ended, and the one showing now.
    ...(captionBox ? { captions: () => captionBox.log(), captionShowing: () => captionBox.showing() } : {}),
  };
  return tour;
}

export interface Readiness {
  readonly script: string;
  readonly verdict: ReadyVerdict | "error";
  readonly waitedMs: number;
}

// "Ready" for a script of `scripts` (by name): Hazbot on the stage, the bridge
// ready, no page loading, then the script's targets settled inside the
// simulation frame (tour-ready.ts), with its limits. Each wait's end is pushed
// onto `readiness`. Plan 012 unit G14 reuses it for the affordance tour
// (features/affordance-tour.ts); the page tour's behaviour is unchanged.
export function readyFor(
  ctx: FeatureContext,
  actions: Pick<Actions, "hazbotReady" | "locate" | "frameBox">,
  bridge: Pick<Bridge, "ready">,
  loading: () => boolean,
  scripts: { readonly [name: string]: string },
  readiness: Readiness[],
): (scriptName: string) => Promise<void> {
  const targetsOf = (name: string): Target[] => {
    const text = Object.hasOwn(scripts, name) ? scripts[name] : undefined;
    const parsed = text === undefined ? null : parseScript(text, ctx.sim.vocabulary);
    return parsed && parsed.ok ? tourTargets(parsed.script) : [];
  };
  // Always resolves: on "settled", or at a limit (tour-ready.ts). The clock
  // starts now, not at Hazbot's arrival, so a Hazbot that never loads cannot
  // hold it either.
  const readyNow = (name: string): Promise<void> =>
    new Promise<void>((resolve) => {
      const targets = targetsOf(name);
      let state = startReady(Date.now());
      let hazbotIn = false;
      void actions.hazbotReady.then(
        () => (hazbotIn = true),
        () => (hazbotIn = true),
      );
      const check = () => {
        let verdict: ReadyVerdict | "error";
        try {
          const r = checkReady(state, Date.now(), hazbotIn && bridge.ready() && !loading(), () =>
            placed(targets, targets.map((t) => actions.locate(t)), actions.frameBox()),
          );
          state = r.state;
          verdict = r.verdict;
        } catch {
          // A check that throws must not leave the tour (and the engine) waiting for ever: start it.
          verdict = "error";
        }
        if (verdict === "wait") {
          setTimeout(check, READY_POLL_MS);
          return;
        }
        readiness.push({ script: name, verdict, waitedMs: Date.now() - state.since });
        resolve();
      };
      setTimeout(check, 0);
    });
  return readyNow;
}
