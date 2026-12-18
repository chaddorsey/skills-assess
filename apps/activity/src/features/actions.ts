// Wires the single gate (plan Unit 9) to the real surface: the evidence record,
// the simulation's event stream, and the ports the realisers act through — the
// character on the stage, the prompt area, and where a target is on screen
// right now (through the bridge). Nothing here realises an action itself; the
// one exception is a refusal, for an action whose capability the page's
// simulation does not have (capabilityRefusals).
//
// Plan 004, unit S6: everything simulation-specific comes from the page's
// adapter (`ctx.sim`) — its layout (bar controls, the side panel), its
// vocabulary (anchors, region names, graph series), and which of the optional
// capabilities it has (K7). No wildfire control is named here.
import { takeArrival } from "./page-arrival";
import { drawnSeries, pointOnGraph, steepestStretch, type Bridge } from "@hazbot/sim-host";
import { posedVertices } from "@hazbot/stage";
import type {
  Action,
  ActionType,
  AnchorLookup,
  AnyAnchorId,
  EvidenceEntry,
  GraphRange,
  GraphSeries,
  HighlightRequest,
  Point,
  Rect,
  RegionRef,
  SimAdapter,
  SimLayout,
  SimPanel,
  SiblingId,
  SimVocabulary,
  Target,
} from "@hazbot/contracts";
import {
  createDispatcher,
  type CharacterPort,
  type Dispatcher,
  type DispatchOutcome,
  type FamilyOps,
  type OwlPort,
  type PageChangePort,
  type SignPick,
  type Realiser,
  type RealiserPorts,
  type RealiserTable,
  type SurfacePort,
} from "../actions/dispatcher";
import { createRecord, type AssistHook, type EvidenceRecord } from "../evidence/record";
import { recordSignPick } from "../evidence/sign-pick";
import { createFamilyPort } from "./family-port";
import { OWL_ABSENT } from "./owl-switch";
// Plan 029, unit DU1: the record store is the current user's (users/seam.ts); without users=1, openStore as before.
import { openRecordStore } from "../users/seam";
import type { FeatureContext } from "../main";
import type { Hazbot } from "./hazbot";
import { placeRingWhenPresent } from "./ring";
import { boxAt, placeAside, type Box, type Extent, type Placement } from "./stand-aside";
import { aboveBarSpot } from "./bar-spot";

// How far Hazbot stands from what it attends to, so it is never on top of it
// (plan "Interaction defaults": keep-out).
const STAND_OFF = 64;
// How far short of a pointed-at thing the hand stops (owner, 2026-11-23).
const HAND_GAP = 12;
// Unit E7 (plan amendment 42): for the thinking box Hazbot stands BELOW it, in
// the gutter above its resting place — feet this far under the box's lower
// edge, so that all of Hazbot (150 px tall) is under the box, not on it, and
// not on the simulation either.
const THINKING_STAND_BELOW = 170;
const PULSE_MS = 1600;
// Unit E1: how long `openGraph` waits for the panel to finish sliding in, and
// how often it looks.
const GRAPH_SETTLE_MAX_MS = 3000;
const GRAPH_SETTLE_POLL_MS = 100;

// ---- Plan 004, unit S6: the page surface's tables, from the adapter -----------

// The layout as the page surface reads it: contracts' `SimLayout`, plus an
// optional subset of the bar whose top edge is the bar's top (wildfire's
// `layout.ts` says why it has one). Absent, the whole bar counts.
interface SurfaceLayout extends SimLayout {
  readonly barTopControls?: readonly string[];
  // Plan 004 amendment 94(c): for a point on the simulation that is on no
  // control, panel or burn (flood: a gauge marker on the map), stand so the
  // pointing hand ends HAND_GAP short of the point, as beside the graph's
  // line, rather than STAND_OFF to its left. Absent (wildfire): unchanged.
  readonly reachPoints?: boolean;
  // Plan 004 amendment 95(b): beside a control, stand so the pointing hand
  // ends HAND_GAP short of the control's near edge at its mid-height, rather
  // than above its top-left corner (Connected Bio, whose controls are not in a
  // bottom bar). Absent (wildfire, flood): unchanged.
  readonly reachControls?: boolean;
  // Plan 012, unit FP (owner ruling 17 of 2026-12-04): for a control in the
  // layout's `barControls`, stand above the bar as on wildfire (bar-spot.ts),
  // so Hazbot's body covers no bar control and the hand ends above the
  // control, not at it. Takes precedence over `reachControls` for bar
  // controls only. Absent (wildfire, Connected Bio): unchanged.
  readonly standAboveBar?: boolean;
  // The owl (docs/completion/034-OWL.md): where the owl perches over the frame, as fractions of its width and height
  // (features/owl-switch.ts `owlPerchOf`). Absent: OWL_PERCH_DEFAULT (upper right).
  readonly owlPerch?: { readonly x: number; readonly y: number };
  // Plan 008 amendment 16: where the family's feet stand, as a fraction of the
  // frame's height (features/family.ts, `slotsOver`'s `ground`). Absent
  // (wildfire, flood): 0.82. Connected Bio: 0.77, clear of its toolbar.
  readonly familyGround?: number;
  // Plan 024, unit CM1 (CM-D9, the best guess for plan 021's Amendment 4 item 3): where a sibling's "Change my mind"
  // table stands (features/family.ts `changeMyMind`), as fractions of the frame's width: `centre`, the set-up's centre,
  // and `right`, the right-hand edge the whole set-up is kept left of (its `within`). Absent (wildfire, the Lab):
  // centred on the frame and kept inside it, as plan 021 built. Flood: left of its graph panel.
  readonly familyTable?: { readonly centre: number; readonly right: number };
}

export interface SurfaceTables {
  // Hazbot never stands over one of these (they are the simulation's bar).
  readonly barControls: readonly string[];
  // Hazbot's feet stay above the highest top edge among these.
  readonly barTopControls: readonly string[];
  readonly panel: SimPanel | null;
  // Every anchor that is a control Hazbot stands beside: the vocabulary's
  // anchors, in its order, without the side panel and its tab (those have
  // standing rules of their own). For wildfire: Concord's ten, then the
  // Vegetation Key switch.
  readonly controls: readonly string[];
  // Regions Hazbot stands beside as a whole (wildfire: a burn), from the
  // `regions` member's `standBeside`; none without it.
  readonly standBeside: readonly string[];
}

export type SurfaceCheck =
  | { readonly ok: true; readonly tables: SurfaceTables }
  | { readonly ok: false; readonly problems: readonly string[] };

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null;

// The registration check (K3): every anchor the layout names is in the
// simulation's own vocabulary, and every region name in its region names. A
// mismatch is a start-up error naming the id (main.ts shows it and starts
// nothing), never a silent skip.
export function surfaceTables(sim: SimAdapter): SurfaceCheck {
  const layout: SurfaceLayout = sim.layout;
  const problems: string[] = [];
  const anchor = (id: string, where: string): void => {
    if (!Object.hasOwn(sim.vocabulary.anchors, id)) {
      problems.push(`The simulation "${sim.key}" names the anchor "${id}" in its ${where}, and its vocabulary has no such anchor.`);
    }
  };
  for (const id of layout.barControls) anchor(id, "layout's bar controls");
  const barTopControls = layout.barTopControls ?? layout.barControls;
  for (const id of barTopControls) anchor(id, "layout's bar-top controls");
  const panel = layout.panel;
  if (panel) {
    anchor(panel.panelAnchor, "layout's panel");
    if (panel.tabAnchor !== null) anchor(panel.tabAnchor, "layout's panel tab");
  }
  const regions = sim.regions;
  const standBeside =
    isRecord(regions) && Array.isArray(regions.standBeside)
      ? regions.standBeside.filter((x): x is string => typeof x === "string")
      : [];
  for (const name of standBeside) {
    if (!sim.vocabulary.regions.includes(name)) {
      problems.push(`The simulation "${sim.key}" names the region "${name}" in its regions' standBeside, and its vocabulary has no such region.`);
    }
  }
  if (problems.length > 0) return { ok: false, problems };
  const panelIds = panel ? [panel.panelAnchor, panel.tabAnchor] : [];
  return {
    ok: true,
    tables: {
      barControls: layout.barControls,
      barTopControls,
      panel,
      controls: Object.keys(sim.vocabulary.anchors).filter((id) => !panelIds.includes(id)),
      standBeside,
    },
  };
}

// The optional capabilities (K7) the page's actions need, by action type. An
// action whose simulation lacks one is refused with a reason naming it, and
// its realiser never runs, so nothing is pressed or drawn. `view` needs a
// region to frame; its camera is S7's capability and is not checked here.
export type SurfaceCapability = "graphControl" | "regions" | "highlight" | "predicates" | "camera" | "graphRead";
export const CAPABILITY_NEEDS: { readonly [T in ActionType]?: readonly SurfaceCapability[] } = {
  openGraph: ["graphControl"],
  closeGraph: ["graphControl"],
  highlightGraph: ["graphControl"],
  clearGraphHighlight: ["graphControl"],
  setGraphRange: ["graphControl"],
  highlight: ["regions", "highlight"],
  clearHighlight: ["highlight"],
  // Plan 004 amendment 88(b): framing a region moves the simulation's camera.
  // `camera` is listed first so that the reason for a simulation with neither
  // still ends "… and no regions capability", as S6's tests expect.
  view: ["camera", "regions"],
  restoreView: ["camera"],
  // A hold always waits on a predicate (`until` is required).
  hold: ["predicates"],
};

const hasCapability = (sim: SimAdapter, capability: SurfaceCapability): boolean => sim[capability] !== undefined;

// Plan 004 amendment 94(d): a simulation whose camera member says
// `readOnly: true` (flood's) lends its camera for projecting only. Hazbot does
// not move it, so the actions that write a camera pose are refused.
const CAMERA_WRITES: readonly ActionType[] = ["view", "restoreView"];
export const hasReadOnlyCamera = (sim: SimAdapter): boolean => isRecord(sim.camera) && sim.camera.readOnly === true;

// Plan 028, unit GR: a simulation whose graphControl member has `refusals(page)` (Evolution Readiness's,
// sims/evolution-readiness/graph-control.ts) refuses some graph actions on some pages, saying why: the pages whose
// model draws no chart, and the range control it has none of. Absent (wildfire's patch descriptor): nothing.
export const graphRefusals = (sim: SimAdapter, page: string | undefined): { readonly [T in ActionType]?: string } => {
  if (page === undefined || !isRecord(sim.graphControl) || typeof sim.graphControl.refusals !== "function") return {};
  const out = (sim.graphControl.refusals as (page: string) => unknown)(page);
  return isRecord(out) ? (out as { readonly [T in ActionType]?: string }) : {};
};

// The refusing realisers for the page's simulation: one per action type whose
// capability it lacks; none for wildfire. Handed to the dispatcher as
// replacements of the default table's entries. Plan 028, unit GR: `page`
// (optional; mountActions gives it) adds the graph control's own refusals
// on that page (`graphRefusals`).
export function capabilityRefusals(sim: SimAdapter, page?: string): Partial<RealiserTable> {
  const table: Partial<Record<ActionType, Realiser>> = {};
  const byPage = graphRefusals(sim, page);
  for (const type of Object.keys(CAPABILITY_NEEDS) as ActionType[]) {
    const missing = (CAPABILITY_NEEDS[type] ?? []).filter((c) => !hasCapability(sim, c));
    if (missing.length === 0) {
      if (CAMERA_WRITES.includes(type) && hasReadOnlyCamera(sim)) {
        const reason = `${type} is refused: the simulation "${sim.key}" has a read-only camera, which Hazbot does not move`;
        table[type] = () => ({ ok: false, reason });
      }
      const why = byPage[type];
      if (typeof why === "string") {
        const reason = `${type} is refused: on the page "${page}" ${why}`;
        table[type] = () => ({ ok: false, reason });
      }
      continue;
    }
    const reason = `${type} is refused: the simulation "${sim.key}" has no ${missing.join(" and no ")} capability`;
    table[type] = () => ({ ok: false, reason });
  }
  return table as Partial<RealiserTable>;
}

// Plan 008, unit A2: the page's family, when the URL carries `family=`: the
// siblings it asked for (known at once) and the family being loaded
// (features/family.ts, mountFamily; loaded on demand by main.ts).
// Unit A4 (amendment 13): `bodies()` is each sibling's body box on screen,
// null while off stage; Hazbot's standing spot keeps clear of them. Amendment
// 18: `boards()`, each sibling's sign board on screen (null off stage or
// stowed), likewise. Both optional, so a family that cannot say (a test's
// fake) leaves Hazbot's spots as they were.
export interface PageFamily {
  readonly ids: readonly SiblingId[];
  readonly loading: Promise<
    FamilyOps & {
      onPick(listener: (pick: SignPick) => void): () => void;
      bodies?(): readonly (Box | null)[];
      boards?(): readonly (Box | null)[];
    }
  >;
}

// Plan 016, unit L2 (section 3.3): a page hosting a companion simulation (features/companion.ts, only with
// companion=). The page's vocabulary is the union of its own and each companion's with the companion's ids prefixed
// (`lab:rain-slider`); a prefixed anchor is located in the companion's frame; an action at the model that is not in
// view is refused. Absent (every page without the switch), the actions are exactly as before.
export interface CompanionTargets {
  readonly vocabulary: SimVocabulary;
  // A prefixed anchor, located in its companion's frame; null when the id is not a companion's.
  anchorRect(id: string): AnchorLookup | null;
  // The reason to refuse an action at a model not in view, or null.
  inView(action: Action): string | null;
}

// Plan 008, unit A4: Hazbot's box reaches this far past its posed body (it
// bobs while floating), and at least this far past its pointing hand.
const HAZBOT_BOX_PAD = 6;
const HAND_PAD = 10;

export interface Actions {
  readonly record: EvidenceRecord;
  readonly dispatcher: Dispatcher;
  // Resolves once Hazbot is on the stage (or has failed to load).
  readonly hazbotReady: Promise<boolean>;
  // Unit E7: gives the record its assistance hook (the ladder's `assist`),
  // late, because the ladder needs the record first (docs/completion/E6.md,
  // "Wiring"). Until it is called — always, without `engine=causal` — every
  // entry is stamped unaided, exactly as before.
  bindAssist(hook: AssistHook): void;
  // Plan 009, unit M5: gives the dispatcher the page change (the same change
  // the student's button makes), late, because the control is mounted after
  // the engine (main.ts). Until it is called — always, without
  // `engine=causal` on wildfire — `nextPage` is refused with PAGE_CHANGE_ABSENT.
  bindPageChange(port: PageChangePort): void;
  // The owl (docs/completion/034-OWL.md): gives the dispatcher the page's owl, late, because the owl is loaded on
  // demand after everything else (main.ts, only with `owl=1`). Until it is called (always, without the switch)
  // `owlAsk` and `owlLeave` are refused with OWL_ABSENT.
  bindOwl(port: OwlPort): void;
  // Plan 009, unit M2 (2026-12-02): where a target is on screen now, exactly
  // as lookAt/pointAt locate it (null when it does not currently exist, or
  // cannot be located at all), and the simulation frame's box, both in
  // viewport pixels. Read-only; the tour's readiness uses them.
  locate(target: Target): Point | null;
  frameBox(): Rect;
  // Plan 031, unit T (T3; docs/completion/031-T.md): while `provider` is set and gives rectangles, Hazbot's standing spot
  // for a move (moveTo, stepTo) keeps his box (his posed body and his pointing reach, `hazbotExtent`) off every one of
  // them, by the family's stand-aside rule (stand-aside.ts `placeAside`, the rectangles added to the siblings' boxes),
  // and inside the window with his head on screen. The page tour gives the ringed control with its ring, its gloss and
  // its caption (features/tour-mount.ts). null ends it. Never set (every page without tour=1): exactly as before.
  keepClear(provider: (() => readonly Rect[]) | null): void;
  // Plan 031, unit T: where an anchor is now, exactly as its ring finds it (a companion's or a page anchor included).
  anchorRect(id: string): AnchorLookup;
  // Plan 031, unit T (T3): Hazbot's box on screen now (his posed body and pointing reach about his feet, as the
  // stand-aside rule measures it), or null before he is on the stage. The tour's gloss and caption are placed clear of it.
  hazbotBox(): Rect | null;
}

export const PAGE_CHANGE_ABSENT = "this page has no page change (it needs engine=causal on a wildfire page)";

const centre = (r: Rect): Point => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
const inside = (p: Point, r: Rect): boolean =>
  p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

// The echo fence (docs/completion/E11.md, "Attribution race"). The simulation
// logs a press by posting a message to this window DURING the press. A message
// this window posts to itself afterwards joins the same posted-message queue
// of the same event loop (the simulation frame is same-origin, so in-process)
// behind it, and is delivered after it — however long the main thread is
// blocked in between. When the fence arrives, the press's echo has either
// been delivered already or will never come, so the expectation can end
// there instead of at a wall-clock limit (measured: delivery 6.4 s after the
// press, main-thread tasks up to 20.9 s long; no fixed window is safe).
let fenceId = 0;
const fenceWaiters = new Map<number, () => void>();
const FENCE = "hazbotEchoFence";
function echoFence(then: () => void): void {
  if (typeof window === "undefined" || typeof window.postMessage !== "function") return;
  if (fenceWaiters.size === 0) window.addEventListener("message", onFence);
  const id = ++fenceId;
  fenceWaiters.set(id, then);
  window.postMessage({ [FENCE]: id }, window.location.origin);
}
function onFence(event: MessageEvent): void {
  if (event.source !== window) return;
  const id = (event.data as Record<string, unknown> | null)?.[FENCE];
  if (typeof id !== "number") return;
  const then = fenceWaiters.get(id);
  fenceWaiters.delete(id);
  if (fenceWaiters.size === 0) window.removeEventListener("message", onFence);
  then?.();
}

export function mountActions(
  ctx: FeatureContext,
  bridge: Bridge,
  hazbotLoading: Promise<Hazbot>,
  rungId: string,
  // Plan 008, unit A2: absent without `family=`; every family action is then
  // refused, "this page has no family".
  family?: PageFamily,
  // Plan 016, unit L2: absent without companion= (CompanionTargets).
  companion?: CompanionTargets,
): Actions {
  const { surface, host } = ctx;
  const sim = ctx.sim;
  // main.ts checks the tables before anything is created; this is the same
  // check, for a caller that did not.
  const checked = surfaceTables(sim);
  if (!checked.ok) throw new Error(checked.problems.join(" "));
  const { barControls, barTopControls, panel, controls, standBeside } = checked.tables;
  const reachPoints = (sim.layout as SurfaceLayout).reachPoints === true;
  const reachControls = (sim.layout as SurfaceLayout).reachControls === true;
  const standAboveBar = (sim.layout as SurfaceLayout).standAboveBar === true;
  const hasRegions = hasCapability(sim, "regions");
  const hasHighlight = hasCapability(sim, "highlight");
  const hasGraphControl = hasCapability(sim, "graphControl");
  // The line a graph series is drawn as: its place in the vocabulary, from 1.
  const zoneOf = (series: GraphSeries): number => sim.vocabulary.graphSeries.indexOf(series) + 1;

  // The record hears the stream BEFORE the dispatcher does, so a hold's
  // release is written after the event that caused it (docs/completion/U9.md).
  let assistHook: AssistHook | null = null;
  const record = createRecord({
    store: openRecordStore(ctx.sim.key),
    assist: (subject) => assistHook?.(subject) ?? { assistance: "unaided", supportSeq: null },
    runLifecycle: ctx.sim.runLifecycle ?? null,
  });
  // Plan 019, unit F6b: a load reached by flood's "Next page" finds its `rung` entry already written by the change
  // (features/page-arrival.ts); every other load writes it here, as before.
  if (takeArrival(ctx.sim.key, rungId, record.entries()) === null) record.setRung(rungId);
  host.subscribe((event) => void record.appendStreamEvent(event));
  // Plan 031 iteration 3, I3-T1 (the owner: "after the simulation is started, he should face forward until needed
  // again"): when a run starts (the simulation's own run lifecycle), Hazbot goes back to his neutral pose facing forward
  // (a held point released). Nothing else changes; a simulation without a lifecycle is as before.
  {
    const tracker = ctx.sim.runLifecycle?.create() ?? null;
    if (tracker) {
      record.subscribe((e) => {
        if (e.kind === "session") tracker.observeSession?.(e.seq);
        else if (e.kind === "student-event" && tracker.observe(e.name, e.data, e.seq).kind === "started") hazbot?.character.faceForward();
      });
    }
  }

  let hazbot: Hazbot | null = null;
  const hazbotReady = hazbotLoading.then(
    (h) => {
      hazbot = h;
      return true;
    },
    (error) => {
      console.warn("Hazbot could not be put on the stage:", error);
      return false;
    },
  );
  const onStage = (): Hazbot => {
    if (!hazbot) throw new Error("Hazbot is not on the stage yet");
    return hazbot;
  };

  // The projected box of a region Hazbot stands beside as a whole (wildfire:
  // the burned or burning region) that a point falls in, if any.
  const regionBoxAt = (point: Point): Rect | null => {
    if (standBeside.length === 0) return null;
    for (const region of bridge.regions()) {
      if (!standBeside.includes(region.name)) continue;
      const b = region.bounds;
      const corners = bridge.projectCells([
        { x: b.minX, y: b.minY },
        { x: b.maxX, y: b.minY },
        { x: b.minX, y: b.maxY },
        { x: b.maxX, y: b.maxY },
      ]);
      if (!corners) continue;
      const xs = corners.map((c) => c.x);
      const ys = corners.map((c) => c.y);
      const box = { x: Math.min(...xs), y: Math.min(...ys), width: 0, height: 0 };
      box.width = Math.max(...xs) - box.x;
      box.height = Math.max(...ys) - box.y;
      if (inside(point, box)) return box;
    }
    return null;
  };

  // Plan 016, unit L2: a companion's prefixed anchor is located in its own frame; every other id in the page's frame.
  const anchorRectOf = (id: string): AnchorLookup => companion?.anchorRect(id) ?? bridge.anchorRect(id);

  // The simulation frame's box in viewport pixels.
  const frameBox = (): Rect => {
    const r = ctx.frame.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  };

  // The control a point falls on, if any, with its anchor id.
  const controlIdAt = (point: Point): { id: string; rect: Rect } | null => {
    for (const id of controls) {
      const found = bridge.anchorRect(id);
      if (found.found && inside(point, found.rect)) return { id, rect: found.rect };
    }
    return null;
  };

  // The top of the simulation's bottom bar: the highest bar control's top edge,
  // or null when none is found. Hazbot's feet stay above it beside the graph,
  // so Hazbot never stands over Restart or Start (owner report after M2).
  const barTop = (): number | null => {
    const tops = barTopControls.flatMap((id) => {
      const a = bridge.anchorRect(id);
      return a.found && a.rect.height > 0 ? [a.rect.y] : [];
    });
    return tops.length > 0 ? Math.min(...tops) : null;
  };

  // Whether any bar control lies between x0 and x1.
  const barOverlaps = (x0: number, x1: number): boolean =>
    barControls.some((id) => {
      const a = bridge.anchorRect(id);
      return a.found && a.rect.width > 0 && a.rect.x < x1 && a.rect.x + a.rect.width > x0;
    });

  // Hazbot's pointing reach in pixels, scaled from its current size on screen
  // (feet to head). Ratios measured 2026-11-23 at 1440x900 with the point
  // pose held: head 65 px above the feet; hand 63 px right / 47 px left of
  // the feet and 68 px above them; body about 45 px either side of the feet.
  const reach = (): { right: number; left: number; up: number; half: number } => {
    let body = 65;
    if (hazbot) {
      const d = hazbot.character.footPoint().y - hazbot.character.headPoint().y;
      if (d > 20 && d < 400) body = d;
    }
    return { right: body * 0.97, left: body * 0.72, up: body * 1.05, half: body * 0.7 };
  };

  // Unit E1: the graph panel and its tab, when a point falls on either: the
  // rectangle spanning both (the tab sticks out of the panel's left edge).
  //
  // Unit E11: that rectangle as it WILL be once the panel is fully open. The
  // panel slides in by its own width until its right edge meets the frame's
  // (upstream right-panel.scss: `right: -width` closed, `right: 0` open), and
  // the tab moves with it. So a Hazbot sent to the CLOSED tab stands where
  // the panel, opening later in the same episode, will not cover it — and so
  // never stands over the plot or the Show All Data control (docs/completion/
  // M2.md, "What the screenshots show": it stood over that control).
  //
  // Plan 004, unit S6: the panel and its tab are the layout's; a simulation
  // with no panel has no graph side, and a panel that does not slide is where
  // it is.
  const graphSideAt = (point: Point): Rect | null => {
    if (!panel) return null;
    const panelAt = bridge.anchorRect(panel.panelAnchor);
    const lookups = panel.tabAnchor === null ? [panelAt] : [panelAt, bridge.anchorRect(panel.tabAnchor)];
    const rects = lookups.flatMap((a) => (a.found ? [a.rect] : []));
    if (!rects.some((r) => inside(point, r))) return null;
    const frame = frameBox();
    const slide = panel.slides && panelAt.found ? Math.max(0, panelAt.rect.x + panelAt.rect.width - (frame.x + frame.width)) : 0;
    const x = Math.min(...rects.map((r) => r.x)) - slide;
    const y = Math.min(...rects.map((r) => r.y));
    return { x, y, width: Math.max(...rects.map((r) => r.x + r.width)) - slide - x, height: Math.max(...rects.map((r) => r.y + r.height)) - y };
  };

  // Where Hazbot's feet go to attend to `point`: beside it, never on it. For a
  // control, just above the simulation's bar and to the control's left, so no
  // control is covered; for a point on the graph panel or its tab (Unit E1),
  // left of the panel, feet a little below the point so Hazbot faces it and
  // nothing of Hazbot is over the graph — the panel as it is when open (Unit
  // E11), so not over its plot or its Show All Data control either; for a point inside a burn, beside the
  // whole burn.
  const standingSpot = (point: Point): Point => {
    const sim = surface.rectOf("sim");
    // The thinking box (Unit E7): below it, centred, never on it. The region
    // is empty (zero size) without `engine=causal`, so this never applies then.
    const box = surface.rectOf("thinking");
    if (box.width > 0 && box.height > 0 && inside(point, box)) {
      return {
        x: clamp(box.x + box.width / 2, 40, window.innerWidth - 40),
        y: clamp(box.y + box.height + THINKING_STAND_BELOW, 120, window.innerHeight - 8),
      };
    }
    // Plan 018, unit RC2 (the owner's answer 5 of 2026-12-06: "Hazbot walks to the tray when it ushers a card"): the
    // ushered tray card (RC1's `tray-card`). Beside the tray, never on it: to the card's left, pointing right, the
    // hand HAND_GAP short of its left edge at its mid-height (the `reachControls` rule below); to its right when the
    // page has no room on the left. The tray is the simulation's right-hand neighbour, so Hazbot's body stands over
    // the simulation's right edge. The rectangle is empty without a tray or an ushered item (no change then).
    // The owner, 2026-12-06, verbatim: "lower the standing spot." Hazbot's spot no longer puts its hand level with the
    // card (that left its body over the simulation's tabs and its Share/About links, docs/completion/018-RC2.md): the
    // top of its posed body (hazbotExtent's `up`, the hat included) stands level with the card's vertical middle, so
    // it points up at the card from beside and below it, clear of the strip above.
    const tray = surface.rectOf("tray-card");
    if (tray.width > 0 && tray.height > 0 && inside(point, tray)) {
      const r = reach();
      const mid = tray.y + tray.height / 2;
      const leftX = tray.x - HAND_GAP - r.right;
      const x = leftX - r.half >= 4 ? leftX : tray.x + tray.width + HAND_GAP + r.left;
      const up = hazbot ? hazbotExtent().up : r.up;
      return { x: clamp(x, 40, window.innerWidth - 40), y: clamp(Math.max(mid + r.up, mid + up), 120, window.innerHeight - 8) };
    }
    if (!inside(point, sim)) return point;
    // Owner, 2026-11-23 (plan amendment 60): pointing reaches the thing. The
    // point pose is a fixed clip, so the hand lands at a fixed offset from
    // the feet; Hazbot stands so the hand ends HAND_GAP short of the point.
    const r = reach();
    // A point on the graph's plot (the open graph's lines): beside the line.
    // Preferably to its lower right, pointing left — the lines rise to the
    // right, so that space is under the later line and Hazbot covers neither
    // the point nor the stretch before it; to the lower left when there is no
    // room on the right. Feet stay above the Show All Data control.
    const plot = bridge.graph.read()?.plot;
    if (plot && plot.width > 0 && inside(point, plot)) {
      const frame = frameBox();
      const roomRight = point.x + HAND_GAP + r.left + r.half <= Math.min(window.innerWidth, frame.x + frame.width) - 4;
      const x = roomRight ? point.x + HAND_GAP + r.left : point.x - HAND_GAP - r.right;
      let y = point.y + r.up;
      const control = bridge.graph.range()?.rect;
      if (control && x + r.half > control.x && x - r.half < control.x + control.width) y = Math.min(y, control.y - 6);
      return { x: clamp(x, 40, window.innerWidth - 40), y: clamp(y, 120, window.innerHeight - 8) };
    }
    // The graph tab while the panel is CLOSED: right beside the tab, hand just
    // short of its near edge. Once the panel opens the tab moves with it, and
    // the graph-side spot below applies (rung 4 steps back there after
    // opening).
    // Only a panel that slides is ever closed off the frame's edge.
    const tab = panel?.slides && panel.tabAnchor !== null ? bridge.anchorRect(panel.tabAnchor) : null;
    const panelAt = panel?.slides ? bridge.anchorRect(panel.panelAnchor) : null;
    const frameNow = frameBox();
    const panelClosed = !!panelAt?.found && panelAt.rect.x + panelAt.rect.width > frameNow.x + frameNow.width + 1;
    if (tab?.found && panelClosed && inside(point, tab.rect)) {
      const x = tab.rect.x - HAND_GAP - r.right;
      let y = point.y + r.up;
      const top = barTop();
      if (top !== null && barOverlaps(x - r.half, x + r.half)) y = Math.min(y, top - 6);
      return { x: clamp(x, 40, window.innerWidth - 40), y: clamp(y, 120, window.innerHeight - 8) };
    }
    const graphSide = graphSideAt(point);
    if (graphSide) {
      const top = barTop();
      const below = top === null ? window.innerHeight - 8 : top - 6;
      return {
        x: clamp(graphSide.x - STAND_OFF, 40, window.innerWidth - 40),
        y: clamp(point.y + 60, 120, Math.max(120, below)),
      };
    }
    const hit = controlIdAt(point);
    const control = hit?.rect ?? null;
    // Plan 012, unit FP (owner ruling 17): flood's bar controls. Above the bar,
    // clear of every bar control under Hazbot's box (bar-spot.ts has the rule).
    if (hit && standAboveBar && barControls.includes(hit.id)) {
      const bar = barControls.flatMap((id) => {
        const a = bridge.anchorRect(id);
        return a.found ? [a.rect] : [];
      });
      const side = r.right + HAND_PAD + HAZBOT_BOX_PAD;
      const extent = hazbot ? hazbotExtent() : { left: side, right: side };
      return aboveBarSpot(hit.rect, bar, extent, { min: sim.x + 40, max: sim.x + sim.width - 40 });
    }
    // Plan 004 amendment 95(b), Connected Bio, and amendment 97, flood's bar
    // (flood's bar controls now take the branch above, ruling 17; its other controls still this one)
    // (the layout's `reachControls`): measured in cbio-actions.spec.ts, the rule below left
    // the hand 71.6-73.1 px from a toolbar button and 25.5-30.3 px from a
    // left-panel anchor. Stand to the control's left, pointing right, the hand
    // HAND_GAP short of its left edge at its mid-height; to its right,
    // pointing left, when the page has no room on the left.
    if (control && reachControls) {
      const mid = control.y + control.height / 2;
      const leftX = control.x - HAND_GAP - r.right;
      const x = leftX - r.half >= 4 ? leftX : control.x + control.width + HAND_GAP + r.left;
      return { x: clamp(x, 40, window.innerWidth - 40), y: clamp(mid + r.up, 120, window.innerHeight - 8) };
    }
    if (control) return { x: clamp(control.x - 40, sim.x + 40, sim.x + sim.width - 40), y: control.y - 6 };
    const burn = regionBoxAt(point);
    // Plan 004 amendment 94(c), flood only (the layout's `reachPoints`):
    // measured in flood-actions.spec.ts, the rule below left the hand 64.5 px
    // (top-down) and 53.4 px (tilted) from a gauge marker. Stand to the
    // point's lower left, pointing right, the hand HAND_GAP short of it; to
    // its lower right, pointing left, when there is no room on the left.
    if (reachPoints && !burn) {
      const frame = frameBox();
      const roomLeft = point.x - HAND_GAP - r.right - r.half >= Math.max(0, frame.x) + 4;
      const x = roomLeft ? point.x - HAND_GAP - r.right : point.x + HAND_GAP + r.left;
      return { x: clamp(x, 40, window.innerWidth - 40), y: clamp(point.y + r.up, 120, window.innerHeight - 8) };
    }
    const left = (burn ? burn.x : point.x) - STAND_OFF;
    const y = burn ? burn.y + burn.height * 0.75 : point.y + 12;
    return { x: clamp(left, 40, window.innerWidth - 40), y: clamp(y, 120, window.innerHeight - 8) };
  };

  // ---- Plan 008, unit A4 (amendment 13): stand clear of the family -------------
  // The siblings on the stage, once the family has loaded (none before, and
  // none without `family=`): their bodies, and (amendment 18) their boards.
  let familyObstacles: () => readonly Box[] = () => [];
  let familyBodiesOnly: () => readonly Box[] = () => []; // for measuring only (debug.resolveTarget)
  if (family) {
    family.loading.then(
      (f) => {
        const present = (xs: readonly (Box | null)[] | undefined): Box[] => (xs ?? []).filter((b): b is Box => b !== null);
        if (f.bodies || f.boards) familyObstacles = () => [...present(f.bodies?.()), ...present(f.boards?.())];
        familyBodiesOnly = () => present(f.bodies?.());
      },
      () => {},
    );
  }
  let hazbotMaterials: string[] | null = null;
  // Hazbot's box relative to its foot point: its posed body now, padded for
  // the bob, and at least as wide as its pointing reach on either side.
  const hazbotExtent = (): Extent => {
    const h = onStage();
    const c = h.character;
    if (!hazbotMaterials) {
      const names = new Set<string>();
      c.model.traverse((o) => {
        const m = (o as unknown as { isMesh?: boolean; material?: { name?: string } | { name?: string }[] }).material;
        if (!(o as unknown as { isMesh?: boolean }).isMesh || !m) return;
        for (const x of Array.isArray(m) ? m : [m]) if (x.name) names.add(x.name);
      });
      hazbotMaterials = [...names];
    }
    const foot = c.footPoint();
    const pts = posedVertices(c.model, hazbotMaterials).map((v) => h.stage.screenFromWorld(v));
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const r = reach();
    const side = r.right + HAND_PAD;
    return {
      left: Math.max(foot.x - Math.min(...xs), side) + HAZBOT_BOX_PAD,
      right: Math.max(Math.max(...xs) - foot.x, side) + HAZBOT_BOX_PAD,
      up: Math.max(0, foot.y - Math.min(...ys)) + HAZBOT_BOX_PAD,
      down: Math.max(0, Math.max(...ys) - foot.y) + HAZBOT_BOX_PAD,
    };
  };
  // Where Hazbot's feet go instead of `spot` while siblings are on the stage
  // (stand-aside.ts has the rule); `spot` itself when nothing is in the way.
  const placedClear = (spot: Point, occupied: readonly Box[] = familyObstacles()): { spot: Point; how: Placement } => {
    if (occupied.length === 0 || !hazbot) return { spot, how: "kept" };
    return placeAside(spot, hazbotExtent(), occupied, { minX: 40, maxX: window.innerWidth - 40, minY: 120, maxY: window.innerHeight - 8 });
  };
  const clearOfFamily = (spot: Point): Point => placedClear(spot).spot;
  // Plan 031, unit T (T3): the page's keep-clear rectangles (Actions.keepClear), added to the family's obstacles for a
  // move; with any, the bounds keep Hazbot's head on screen (his extent's `up` below the window's top). None: as before.
  let keepClearOf: (() => readonly Rect[]) | null = null;
  const keepClearNow = (): readonly Box[] => {
    try {
      return keepClearOf?.() ?? [];
    } catch {
      return [];
    }
  };
  const placeFor = (point: Point): Point => {
    const spot = standingSpot(point);
    const keep = keepClearNow();
    if (keep.length === 0 || !hazbot) return clearOfFamily(spot);
    const extent = hazbotExtent();
    const occupied = [...familyObstacles(), ...keep];
    const bounds = { minX: 40, maxX: window.innerWidth - 40, minY: Math.max(120, Math.ceil(extent.up) + 4), maxY: window.innerHeight - 8 };
    return placeAside(spot, extent, occupied, bounds).spot;
  };

  const go = async (point: Point, gait: "float" | "walk"): Promise<void> => {
    const h = onStage();
    h.character.release();
    const spot = placeFor(point);
    await h.character.moveTo(spot.x, spot.y, { gait });
  };

  const character: CharacterPort = {
    // larger moves across the page float; stepTo keeps the limb-cycle walk
    moveTo: (point) => go(point, "float"),
    stepTo: (point) => go(point, "walk"),
    lookAt(point) {
      onStage().character.lookAt(point.x, point.y);
    },
    async pointAt(point) {
      await onStage().character.pointAt(point.x, point.y);
    },
    async play(emote) {
      await onStage().character.play(emote);
    },
    // Plan 031 iteration 3, I3-T1: the neutral pose (realisers' clearPulse, and a run started: below).
    faceForward() {
      hazbot?.character.faceForward();
    },
    async goHome() {
      const h = onStage();
      h.character.release();
      h.character.clearGaze();
      // Unit A4: home moves aside while a sibling stands on it; the siblings
      // never move for Hazbot (amendment 13).
      const home = h.homePoint();
      const spot = clearOfFamily(home);
      if (spot === home) await h.character.goHome({ gait: "float" });
      else await h.character.moveTo(spot.x, spot.y, { gait: "float", base: "go-home" });
    },
    say(text) {
      if (!onStage().speech.say({ presenter: "hazbot", text })) throw new Error("the line was not shown");
    },
  };

  // Live pulse rings by anchor: each entry ends its ring.
  const pulses = new Map<AnyAnchorId, () => void>();
  const surfacePort: SurfacePort = {
    setPrompt(text) {
      const p = document.createElement("p");
      p.className = "prompt";
      p.dataset.presenter = "activity";
      p.textContent = text;
      surface.promptArea.replaceChildren(p);
    },
    clearPrompt() {
      surface.promptArea.replaceChildren();
    },
    // A ring around a control, on our own surface. Controls sit in the
    // simulation's bar, never on the terrain. Owner, 2026-11-23: the ring
    // STAYS, pulsing, until `clearPulse` (the ladder's cleanup when the
    // episode ends), until its control leaves the screen, or until the
    // control moves to a new place (the graph tab slides when the panel opens). The action itself completes after PULSE_MS, so a rung's later
    // actions are not held up.
    //
    // `opts.waitMs` is opt-in per call (plan 004 S8): when set, an absent
    // control is waited for that long (the action rejects "never appeared"
    // after). Absent, an absent control rejects at once, as for wildfire.
    pulse(anchor: AnyAnchorId, opts?: { readonly waitMs?: number }) {
      const show = placeRingWhenPresent({
        anchor,
        lookup: (id) => anchorRectOf(id),
        waitMs: opts?.waitMs,
      });
      return show.then((ring) => {
        pulses.get(anchor)?.();
        const end = () => {
          ring.end();
          if (pulses.get(anchor) === end) pulses.delete(anchor);
        };
        pulses.set(anchor, end);
        return new Promise<void>((resolve) => window.setTimeout(resolve, PULSE_MS));
      });
    },
    clearPulse() {
      for (const end of [...pulses.values()]) end();
    },
  };

  const resolveTarget = (target: Target): Point | null => {
    switch (target.kind) {
      case "anchor": {
        const found = anchorRectOf(target.id);
        return found.found ? centre(found.rect) : null;
      }
      case "surface": {
        if (target.id === "home" && hazbot) return hazbot.homePoint();
        const r = surface.rectOf(target.id);
        // Plan 018, unit RC1: the ushered tray card exists only while the tray marks one (an empty rectangle).
        if (target.id === "tray-card" && (r.width <= 0 || r.height <= 0)) return null;
        return centre(r);
      }
      case "region": {
        // Without the capability this is not "does not currently exist" but
        // "cannot exist": the realiser records the reason (it throws through).
        if (!hasRegions) {
          throw new Error(`region targets cannot be located: the simulation "${sim.key}" has no regions capability`);
        }
        const region = bridge.region(target.region);
        if (!region) return null;
        const p = bridge.projectCell(region.centroid);
        if (!p || !p.visible) return null;
        // Plan 013 (the owner's answer m3): a place under the simulation's own
        // controls (flood's time display, its bottom bar) is refused like one
        // off the view; only for the regions the locator calls coverable.
        if (bridge.regionCovered(target.region, { x: p.x, y: p.y })) return null;
        return { x: p.x, y: p.y };
      }
      case "graph":
        // Plan 004 amendment 88(b): a graph target is read from the simulation's
        // own graph reader; without one it is refused with a reason, like a
        // region target without `regions`.
        if (!hasCapability(sim, "graphRead")) {
          throw new Error(`graph targets cannot be located: the simulation "${sim.key}" has no graphRead capability`);
        }
        // A line on the simulation's graph, from the chart's own geometry
        // (patch 0003): halfway along the line, or the middle of its steepest
        // drawn stretch. Only a point the chart draws now, inside its plot
        // area and inside the frame; otherwise it "does not currently exist"
        // (panel closed, no data yet, or the line hidden).
        return pointOnGraph(bridge.graph.read(), zoneOf(target.series), target.stretch, frameBox());
    }
  };

  // ---- Unit 10: highlight inside the simulation, and the view -----------------
  // Assistive text: a polite live region, visually hidden (plan "Interaction
  // defaults"). Empty at start.
  const liveRegion = document.createElement("div");
  liveRegion.className = "visually-hidden";
  liveRegion.dataset.testid = "assistive-text";
  liveRegion.setAttribute("role", "status");
  liveRegion.setAttribute("aria-live", "polite");
  document.body.appendChild(liveRegion);

  // "Back to my view": a real button on OUR surface, in the gutter below
  // Hazbot's home (left of the prompt band), never on the terrain (R29).
  let restoreButton: HTMLButtonElement | null = null;
  // Plan 004, unit S6: a port whose capability the simulation lacks is not
  // wired (and its actions are refused before a realiser runs:
  // capabilityRefusals), so nothing can reach the simulation through it.
  const unit10: RealiserPorts = {
    ...(hasRegions ? { findRegion: (ref: RegionRef) => bridge.region(ref) } : {}),
    ...(hasHighlight
      ? {
          simHighlight: {
            set: (request: HighlightRequest) => bridge.highlight.setHighlight(request),
            clear: () => bridge.highlight.clearHighlight(),
          },
        }
      : {}),
    simCamera: {
      readPose() {
        const c = bridge.camera.readCamera();
        return c ? { position: c.position, target: c.target, up: c.up } : null;
      },
      framePose: (bounds) => bridge.camera.framePose(bounds),
      writePose: (pose) => bridge.camera.writePose(pose),
    },
    simPointer: { isDown: () => bridge.pointer.isDown(), onDown: (listener) => bridge.pointer.onDown(listener) },
    simEvents: {
      subscribe: (listener) => host.subscribe(listener),
      onReload(listener) {
        const onLoad = (): void => listener();
        ctx.frame.addEventListener("load", onLoad);
        return () => ctx.frame.removeEventListener("load", onLoad);
      },
    },
    restoreButton: {
      show(onPress) {
        restoreButton?.remove();
        const button = document.createElement("button");
        button.type = "button";
        button.className = "restore-view";
        button.dataset.testid = "restore-view";
        button.textContent = "Back to my view";
        button.addEventListener("click", () => onPress());
        surface.root.appendChild(button);
        restoreButton = button;
      },
      hide() {
        restoreButton?.remove();
        restoreButton = null;
      },
      shown: () => restoreButton !== null,
    },
    announce(text) {
      liveRegion.textContent = text;
    },
    reducedMotion: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    exposeHighlight(hook) {
      // For tests: force a blink phase; read what the highlight is doing.
      ctx.debug.highlight = hook;
    },
  };

  // ---- Unit E1: the graph --------------------------------------------------------
  // The panel slides in; it has settled when its plot area is inside the
  // frame and has not moved since the last look.
  const graphSettled = async (): Promise<void> => {
    let last = "";
    for (let waited = 0; waited < GRAPH_SETTLE_MAX_MS; waited += GRAPH_SETTLE_POLL_MS) {
      const plot = bridge.graph.read()?.plot;
      const frame = frameBox();
      const key = plot ? `${plot.x},${plot.y},${plot.width},${plot.height}` : "";
      if (plot && key === last && plot.x >= frame.x && plot.x + plot.width <= frame.x + frame.width) return;
      last = key;
      await new Promise((resolve) => window.setTimeout(resolve, GRAPH_SETTLE_POLL_MS));
    }
  };
  // Unit E11: after the range control is pressed, the chart redraws with
  // more (or fewer) hours. Settled when the control says `range` and the drawn
  // lines have not moved since the last look.
  const graphRangeSettled = async (range: GraphRange): Promise<void> => {
    let last = "";
    for (let waited = 0; waited < GRAPH_SETTLE_MAX_MS; waited += GRAPH_SETTLE_POLL_MS) {
      const g = bridge.graph.read();
      const key = g ? JSON.stringify([g.hours, g.series.map((x) => [x.points.length, x.points[0], x.points.at(-1)])]) : "";
      if (bridge.graph.range()?.range === range && key !== "" && key === last) return;
      last = key;
      await new Promise((resolve) => window.setTimeout(resolve, GRAPH_SETTLE_POLL_MS));
    }
  };
  const simGraph: RealiserPorts["simGraph"] = {
    open: () => bridge.graph.open(),
    close: () => bridge.graph.close(),
    // Plan 028, unit GR: the simulation's own echo names, when its graph control gives them (null for Evolution Readiness).
    ...(bridge.graph.echoes !== undefined ? { echoes: bridge.graph.echoes } : {}),
    settled: graphSettled,
    // From the graph as drawn now: the whole line, or the hours of its
    // steepest drawn stretch (the same stretch `graph{steepest}` points at).
    spec(series, stretch) {
      const zone = zoneOf(series);
      const line = drawnSeries(bridge.graph.read(), zone);
      if (!line) return null;
      if (stretch === "whole") return { zone };
      const s = steepestStretch(line.points);
      return s ? { zone, fromHour: s.fromHour, toHour: s.toHour } : null;
    },
    highlight: (spec) => bridge.graph.highlight(spec),
    // Unit E11 (plan amendment 58): the graph's own range control.
    setRange: (range) => bridge.graph.setRange(range),
    rangeSettled: graphRangeSettled,
  };
  const unitE1: RealiserPorts = {
    ...(hasGraphControl ? { simGraph } : {}),
    pendEcho: (name, ttlMs) => {
      const ticket = record.pendEcho(name, ttlMs);
      return {
        bind(seq) {
          ticket.bind(seq);
          // Posted AFTER the press, so it is delivered after every message the
          // press made the simulation post (see echoFence).
          echoFence(() => ticket.close());
        },
        cancel: () => ticket.cancel(),
      };
    },
  };

  // ---- Plan 008, units A2 and A3: the page's family ------------------------------
  // The port the family realisers act through, and every pick of a sign into
  // the record. Without `family=` nothing of this exists.
  const unitA2: RealiserPorts = family ? { family: createFamilyPort(family.ids, family.loading) } : {};
  if (family) {
    family.loading.then(
      (f) => f.onPick((pick) => void recordSignPick(record, pick)),
      () => {
        // The port reports the failure (createFamilyPort).
      },
    );
  }

  // ---- Plan 009, unit M5: the page change, bound late (bindPageChange) -----------
  let pageChange: PageChangePort | null = null;
  const pageChangePort: PageChangePort = {
    blocked: () => (pageChange ? pageChange.blocked() : PAGE_CHANGE_ABSENT),
    change: () => pageChange?.change(),
  };

  // Plan 031 iteration 3, I3-T5: a control the lookup reports disabled is not pointed at or rung (realisers).
  const anchorDisabled = (id: string): boolean => {
    const a = anchorRectOf(id);
    return a.found && a.disabled === true;
  };
  // ---- The owl (docs/completion/034-OWL.md), bound late (bindOwl) -----------------
  let owl: OwlPort | null = null;
  const owlPort: OwlPort = {
    blocked: () => (owl ? owl.blocked() : OWL_ABSENT),
    ask: (text, origin, picture) => owl!.ask(text, origin, picture),
    leave: () => owl!.leave(),
  };

  const ports: RealiserPorts = { character, surface: surfacePort, resolveTarget, anchorDisabled, ...unit10, ...unitE1, ...unitA2, pageChange: pageChangePort, owl: owlPort };
  const dispatcher = createDispatcher({ record, stream: host, context: ports, realisers: capabilityRefusals(sim, rungId), vocabulary: companion?.vocabulary ?? sim.vocabulary, ...(companion ? { inView: (action: Action) => companion.inView(action) } : {}) });

  // For tests: issue a request and read the record, as plain data.
  ctx.debug.dispatch = async (request: unknown): Promise<{ accepted: DispatchOutcome; completed: DispatchOutcome }> => {
    const handle = dispatcher.dispatch(request);
    return { accepted: await handle.accepted, completed: await handle.completed };
  };
  ctx.debug.record = (): readonly EvidenceEntry[] => record.entries();
  // For tests (Unit E1): where a target is now, and where Hazbot would stand for it.
  // Plan 008 amendment 18, for measuring: `spot` is the standing spot before
  // stand-aside, `aside` which step of stand-aside.ts's rule placed `stand`.
  // `bodiesOnly` is where amendment 13's rule alone (bodies, no boards) would
  // have put it, and `extent` Hazbot's box about its feet now.
  ctx.debug.resolveTarget = (target: Target) => {
    const point = resolveTarget(target);
    if (!point) return { point, stand: null };
    const spot = standingSpot(point);
    const placed = placedClear(spot);
    const bodies = familyBodiesOnly();
    const bodiesOnly = placedClear(spot, bodies);
    return { point, stand: placed.spot, spot, aside: placed.how, bodiesOnly: { stand: bodiesOnly.spot, aside: bodiesOnly.how }, extent: hazbot ? hazbotExtent() : null };
  };
  // Plan 008 amendment 18, for measuring: where goHome would put Hazbot's feet now.
  ctx.debug.homeSpot = (): { home: Point; stand: Point; aside: Placement } | null => {
    if (!hazbot) return null;
    const home = hazbot.homePoint();
    const placed = placedClear(home);
    return { home, stand: placed.spot, aside: placed.how };
  };
  ctx.debug.hazbot = () =>
    hazbot
      ? { ready: true, foot: hazbot.character.footPoint(), head: hazbot.character.headPoint(), handL: hazbot.character.handPoint("L"), handR: hazbot.character.handPoint("R"), ...hazbot.degraded() }
      : { ready: false };
  ctx.debug.hazbotReady = () => hazbotReady;

  return {
    record,
    dispatcher,
    hazbotReady,
    locate(target) {
      try {
        return resolveTarget(target);
      } catch {
        return null; // "cannot exist" (a missing capability): not locatable
      }
    },
    frameBox,
    keepClear(provider) {
      keepClearOf = provider;
    },
    anchorRect: (id) => anchorRectOf(id),
    hazbotBox() {
      if (!hazbot) return null;
      try {
        return boxAt(hazbot.character.footPoint(), hazbotExtent());
      } catch {
        return null;
      }
    },
    bindAssist(hook) {
      assistHook = hook;
    },
    bindPageChange(port) {
      pageChange = port;
    },
    bindOwl(port) {
      owl = port;
    },
  };
}
