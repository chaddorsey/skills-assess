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
import type { Rect, SimVocabulary, Target } from "@hazbot/contracts";
import type { FeatureContext } from "../main";
import { parseScript } from "../sources/script/language";
import type { Actions } from "./actions";
import { createTour, tourOn, type Tour } from "./tour";
import { checkReady, placed, READY_POLL_MS, startReady, tourTargets, type ReadyVerdict } from "./tour-ready";
import { pageSearch } from "../defaults";
import { curriculumFor } from "../curricula/index";
import { approvedCaptions, captionedTours, createCaptionBox, withCaptions, type CaptionBox } from "./tour-captions";
import { holdLastStop, playControlOf, shapeTours } from "./tour-stops";
import { createTourGlossBox, type TourGlossBox } from "./tour-glosses";
import type { GlossSpec } from "./glosses";
import { firstWordsCaptions, firstWordsTours } from "./tour-words";

// Plan 031, unit K (K1; docs/completion/031-K.md): the gloss table a page tour's box is given: none. Tours show captions
// only; glosses are first-use notes (features/glosses.ts). Exported for its test (features/tour-glosses.test.ts).
export const NO_TOUR_GLOSSES: readonly GlossSpec[] = [];

export function mountTour(
  ctx: FeatureContext,
  // Plan 031, unit T: and `keepClear` when given (features/actions.ts; main.ts gives it): Hazbot stands clear of the
  // ringed control, its gloss and its caption. Absent (tests' fakes): he stands as before.
  actions: Pick<Actions, "record" | "dispatcher" | "hazbotReady" | "locate" | "frameBox"> & Partial<Pick<Actions, "keepClear" | "anchorRect" | "hazbotBox">>,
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
  const curriculum = curriculumFor(ctx.sim);
  const member = curriculum?.context ?? null;
  // Plan 031, unit T (T2, T3; features/tour-stops.ts): every page tour shaped on the page: it ends on the simulation's
  // Play/Start control (its layout's `playControl`; none: unchanged), and Hazbot moves to each anchor he points at, the
  // ring first. Before the captions are put in, so a caption follows the (moved) ring of its control.
  const shapedAll = shapeTours(simScripts, playControlOf(ctx.sim.layout));
  // Plan 031 iteration 3, I3-T1 (features/tour.ts `linger`): a tour that ends on Play keeps its Play ring and Hazbot's
  // point at it when it finishes, until the student acts (Start): its closing clearPulse and goHome are taken off.
  const lingering = new Set(Object.entries(shapedAll.endOnPlay).filter(([, how]) => how !== "no-play-control").map(([name]) => name));
  const shaped = { ...shapedAll, scripts: Object.fromEntries(Object.entries(shapedAll.scripts).map(([n, t]) => [n, lingering.has(n) ? holdLastStop(t) : t])) };
  // Plan 031, unit S (S4; contracts SimTourCue, features/tour.ts `cues`): the simulation's tour cues (wildfire a2p3: Start
  // after two sparks). A cue's script is written to end on its stop (no clearPulse, no goHome), and it lingers until the
  // student's next act; it gets its page's caption rows (asked by the cue's script name) and its first-encounter words.
  const cues = (ctx.sim.tourCues ?? []).filter((c) => Object.hasOwn(simScripts, c.script));
  for (const c of cues) lingering.add(c.script);
  const pageCaptioned = captionedTours(shaped.scripts, member);
  const cueRows = new Map<string, ReadonlySet<string>>();
  const cueScripts: Record<string, string> = {};
  for (const c of cues) {
    const caps = member?.framing !== undefined ? approvedCaptions(member, c.page) : [];
    cueScripts[c.script] = withCaptions(shaped.scripts[c.script]!, caps);
    cueRows.set(c.script, new Set(caps.map((x) => x.row)));
  }
  const captioned = { scripts: { ...pageCaptioned.scripts, ...cueScripts }, rows: (key: string): ReadonlySet<string> => cueRows.get(key) ?? pageCaptioned.rows(key) };
  // Plan 031, unit Q (Q1, Q2; features/tour-words.ts; docs/completion/031-Q.md): every rung control without a caption
  // row on its page gets its first-encounter words (its approved first-use gloss wording, else a proposed draft under
  // drafts=1), shown only the first time this record's tour rings it. Every family, the Lab included (no caption table).
  const glossTable = curriculum?.glosses as readonly GlossSpec[] | undefined;
  const firsts = firstWordsTours(captioned.scripts, ctx.sim.key, member, glossTable, search, cues);
  const anchorRect = bridge.anchorRect?.bind(bridge);
  // Plan 031, unit T (T1; features/tour-glosses.ts): the ringed control's approved gloss, shown with the tour (tour=1
  // alone, not glosses=1), from the curriculum's `glosses` member. The two boxes keep off each other.
  let glossBox: TourGlossBox | null = null;
  let captionBox: CaptionBox | null = null;
  // Plan 031, unit T (T3): Hazbot stands first (the stop's moveTo and pointAt come before its ring), then the gloss and
  // the caption are placed beside him, clear of his body and his pointing reach.
  const hazbotAt = (): Rect[] => {
    const b = actions.hazbotBox?.() ?? null;
    return b ? [b] : [];
  };
  const captionRect = () => {
    const c = captionBox?.showing();
    return c ? [c.rect] : [];
  };
  // Plan 031, unit K (K1; the owner, 2026-12-15, verbatim in the plan's "Iteration 4": "Are they intended to be first-use
  // notes? If so, let's return that functionality and not show them on tours."; docs/completion/031-K.md): TOURS SHOW
  // CAPTIONS ONLY. The box is given no gloss table, so it shows no gloss at any stop; it is kept for its ring tracking
  // (`keepClear`: Hazbot keeps off the ringed control and its ring, unit T's T3). Glosses are first-use notes again
  // (features/glosses.ts, glosses=1). Was: `curriculum?.glosses` here, a gloss beside each ringed control.
  // Plan 031, unit Q (Q3) narrows this: a tour still never shows a gloss BESIDE a caption, but a control's approved
  // gloss wording may now BE its caption at the first encounter (the caption box below, features/tour-words.ts).
  glossBox = anchorRect !== undefined ? createTourGlossBox(ctx, { anchorRect }, NO_TOUR_GLOSSES, { search, avoid: captionRect, placeAvoid: hazbotAt, ...(actions.anchorRect ? { ringRect: actions.anchorRect } : {}) }) : null;
  // Plan 031, unit Q: a box also where the curriculum has no caption table but its tours have first-encounter words (the
  // Lab). Was: only with a caption table.
  captionBox =
    (member?.framing !== undefined || firsts.byPage.size > 0) && anchorRect !== undefined
      ? createCaptionBox(ctx, { anchorRect }, member?.wording ?? [], {
          avoid: () => {
            const g = glossBox?.rect();
            return g ? [g] : [];
          },
          placeAvoid: hazbotAt,
          words: (anchor, row) => firsts.at(anchor, row)?.lines ?? null,
          ...(actions.anchorRect ? { ringRect: actions.anchorRect } : {}),
        })
      : null;
  // No caption box (no caption table and no first-encounter words, or no way to place one): the shaped scripts without
  // captions.
  const scripts = captionBox ? firsts.scripts : shaped.scripts;
  // Plan 031, unit Q (Q1, Q3; features/tour-words.ts `firstWordsCaptions`): what the tour's caption step does. A page's
  // caption row always shows; a control's first-encounter words show only when the record holds no words a tour showed
  // for that control; words placed on screen are written to the record (`tour-words`).
  const append = (actions.record as Partial<Pick<Actions["record"], "append">>).append?.bind(actions.record);
  const tourCaptions = captionBox
    ? firstWordsCaptions({ entries: () => actions.record.entries(), ...(append ? { append } : {}) }, captionBox, firsts, captioned.rows, glossTable)
    : null;
  // Plan 031, unit T (T3): and when a move comes while a ring, gloss or caption shows (a tour whose ring comes before the
  // move, such as flood's `tour`), Hazbot keeps off the ringed control and its ring, its gloss and its caption.
  actions.keepClear?.(() => [...(glossBox?.keepClear() ?? []), ...captionRect()]);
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
    ...(tourCaptions ? { captions: tourCaptions } : {}),
    ...(glossBox ? { rings: { ring: glossBox.ring, unring: glossBox.unring } } : {}),
    linger: (name) => lingering.has(name),
    ...(cues.length > 0 ? { cues } : {}),
    // Plan 031, unit V (V4): for a cue that counts run closes (wildfire's Setup cue).
    ...(ctx.sim.runLifecycle ? { lifecycle: ctx.sim.runLifecycle } : {}),
  });
  ctx.debug.tour = {
    status: () => JSON.parse(JSON.stringify({ ...tour.status(), readiness })) as unknown,
    // Plan 020, unit FR2: the captions shown, not shown (and why) and ended, and the one showing now.
    ...(captionBox ? { captions: () => captionBox!.log(), captionShowing: () => captionBox!.showing() } : {}),
    // Plan 031, unit Q: per page, every rung control and where its words come from; and the first-encounter stops rung
    // without words because the record already held words for the control.
    tourWords: () => JSON.parse(JSON.stringify(Object.fromEntries(firsts.stops))) as unknown,
    firstSkipped: () => tourCaptions?.skipped() ?? [],
    // Plan 031, unit Q (Q4, for measuring): each rung control's words per page (the first-encounter words, or the page's
    // caption rows' text), and where the simulation's anchors are now, with what the caption box keeps clear of.
    stopLines: () =>
      Object.fromEntries(
        [...firsts.stops].map(([page, list]) => [
          page,
          list.map((st) => ({
            anchor: st.anchor,
            from: st.from,
            lines: st.from === "caption" ? st.rows.map((r) => ({ row: r, text: member?.wording.find((w) => w.id === r)?.text ?? null, draft: false })) : st.from === "none" ? [] : (firsts.at(st.anchor, st.rows[0]!)?.lines ?? []),
          })),
        ]),
      ) as unknown,
    anchorBoxes: () => {
      const f = ctx.frame.getBoundingClientRect();
      const anchors: Record<string, unknown> = {};
      for (const id of Object.keys(ctx.sim.vocabulary.anchors)) {
        const a = anchorRect?.(id);
        anchors[id] = a && a.found ? a.rect : null;
      }
      return JSON.parse(JSON.stringify({ viewport: { width: window.innerWidth, height: window.innerHeight }, frame: { x: f.left, y: f.top, width: f.width, height: f.height }, barControls: ctx.sim.layout.barControls, panelAnchor: ctx.sim.layout.panel?.panelAnchor ?? null, anchors })) as unknown;
    },
    // Plan 031, unit T: the tour glosses shown, not shown (and why) and ended; the one showing now; how each page tour
    // came to end on Play (features/tour-stops.ts EndOnPlay).
    ...(glossBox ? { glosses: () => glossBox!.log(), glossShowing: () => glossBox!.showing() } : {}),
    endOnPlay: () => ({ ...shaped.endOnPlay }),
    // Plan 031, unit S (for measuring the Start cue in a browser): how many character actions wait behind the one in
    // progress on Hazbot's queue (actions/dispatcher.ts `queued`); null when the dispatcher does not say.
    queued: () => (typeof (actions.dispatcher as Partial<Pick<Actions["dispatcher"], "queued">>).queued === "function" ? actions.dispatcher.queued() : null),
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
