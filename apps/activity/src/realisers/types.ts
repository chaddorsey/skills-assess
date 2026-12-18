// The realiser seam. A realiser turns one validated action into something the
// student sees, through narrow PORT interfaces the orchestrator wires to the
// real stage, surface, bridge and shield at integration.
//
// ONLY apps/activity/src/actions/dispatcher.ts may import anything under
// realisers/ (enforced by actions/import-graph.test.ts). Everything else —
// including the code that wires the ports — takes these types from
// dispatcher.ts, which re-exports them.
//
// Ports are plain data in, plain data out (K2): viewport pixels, strings,
// anchor ids. No DOM node, no three.js object and no iframe object crosses.

import type {
  ActionOf,
  ActionType,
  AnchorId,
  AnyAnchorId,
  CameraPose,
  CellBounds,
  Emote,
  GraphHighlightSpec,
  GraphRange,
  GraphSeries,
  GraphStretch,
  HighlightRequest,
  IdeaId,
  HighlightStyle,
  HoldAction,
  Point,
  Region,
  RaiseStyle,
  RegionRef,
  SiblingId,
  Sign,
  SignLayout,
  Source,
  StreamEvent,
  Target,
  TableEntrance,
} from "@hazbot/contracts";

// A port method may finish at once (return nothing) or return a promise that
// settles when what it started — a walk, a spoken line — has finished.
export type PortResult = void | Promise<void>;

// The character on the stage (packages/stage). Points are viewport pixels.
export interface CharacterPort {
  // Floats (no limb cycle) across the page.
  moveTo(point: Point): PortResult;
  // Walks (the travel clip): the arm-and-leg gait, kept for select actions.
  stepTo(point: Point): PortResult;
  lookAt(point: Point): PortResult;
  pointAt(point: Point): PortResult;
  play(emote: Emote): PortResult;
  goHome(): PortResult;
  // Plan 031 iteration 3, I3-T1: back to the neutral pose facing forward (a held point released). Optional: a port
  // without it leaves the pose as it was.
  faceForward?(): void;
  // A bubble at Hazbot's head. May throw or reject to refuse (e.g. quieted).
  say(text: string): PortResult;
}

// Our own page around the simulation.
export interface SurfacePort {
  setPrompt(text: string): void;
  clearPrompt(): void;
  // A nonverbal cue on a control (R24). Any anchor, the extras included.
  pulse(anchor: AnyAnchorId): PortResult;
  // End every pulse ring now.
  clearPulse(): void;
}

// Covers and holds. The dispatcher supplies this itself from its hold manager
// (actions/holds.ts), which drives the Shield; it is not wired by the orchestrator.
export type GateOutcome = { readonly ok: true } | { readonly ok: false; readonly reason: string };
export interface GatePort {
  cover(anchor: AnchorId): GateOutcome;
  uncover(anchor: AnchorId): GateOutcome;
  hold(
    action: HoldAction,
    owner: string | undefined,
  ):
    | {
        readonly ok: true;
        // Called with the `seq` of the hold's `action-dispatched` entry.
        bind(seq: number): void;
        // Settles when the hold ends (released, expired or cancelled).
        readonly ended: Promise<unknown>;
      }
    | { readonly ok: false; readonly reason: string };
}

// ---- Unit 10 ports ------------------------------------------------------------
// All plain data in and out (K2); wired in features/actions.ts from the bridge
// and our own surface.

// The simulation's own per-cell colour override (patch 0002, K12), through the
// bridge. `set` replaces any previous highlight; both are false when the hook
// is not there (simulation not loaded).
export interface SimHighlightPort {
  set(request: HighlightRequest): boolean;
  clear(): boolean;
}

// The simulation's camera, through the bridge. Poses are plain numbers.
export interface SimCameraPort {
  // The pose now, or null when the camera cannot be read.
  readPose(): CameraPose | null;
  // A pose framing the cells in `bounds`; writes nothing.
  framePose(bounds: CellBounds): CameraPose | null;
  // Returns the pose reached (upstream clamps), or null when not written.
  writePose(pose: CameraPose): CameraPose | null;
}

// A pointer on the simulation (the student acting on it).
export interface SimPointerPort {
  isDown(): boolean;
  onDown(listener: () => void): () => void;
}

// The simulation's event stream, and reloads of its frame.
export interface SimEventsPort {
  subscribe(listener: (event: StreamEvent) => void): () => void;
  onReload(listener: () => void): () => void;
}

// The "back to my view" button on OUR surface, outside the terrain (R29).
// `show` replaces any button already shown; pressing it calls `onPress`.
export interface RestoreButtonPort {
  show(onPress: () => void): void;
  hide(): void;
  shown(): boolean;
}

// Timers for blink; the dispatcher's `Timers` fits.
export interface RealiserTimers {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

// What a highlight is doing now, as plain data (for tests and the debug handle).
export interface HighlightStatus {
  readonly active: boolean;
  readonly requested: HighlightStyle | null;
  // `blink` under reduced motion is realised as `tint`.
  readonly realisedAs: HighlightStyle | null;
  readonly region: RegionRef | null;
  readonly cells: number;
  // Blink only: the phase showing now, the cycle (1..BLINK_CYCLES), and
  // whether the phase was forced by the test hook (timer stopped).
  readonly phase: "on" | "off" | null;
  readonly cycle: number;
  readonly forced: boolean;
  // Why the last highlight ended, e.g. "clearHighlight", "replaced",
  // "pointer-down", "event:SimulationRestarted", "frame-reload", "blink-done".
  readonly lastEnded: string | null;
}

// The test hook for highlight (plan Unit 10: "a test hook that forces the
// phase"). Forcing stops the blink timer and shows that phase until the
// highlight is cleared or replaced. False when no blink is active.
export interface HighlightHook {
  forceBlinkPhase(phase: "on" | "off"): boolean;
  status(): HighlightStatus;
}

// ---- Unit E1 ports ---------------------------------------------------------------
// The simulation's graph (patch 0003), through the bridge. Plain data (K2).

// What pressing the graph's own tab did: "pressed"; "already" when the panel
// was already in the wanted state (nothing pressed); null when it could not
// be pressed (simulation not loaded, no tab). Plan 028, unit GR: or
// `{refused}`, the simulation's own graph control saying why it will not
// (Evolution Readiness, sim-host `sims/evolution-readiness/graph-control.ts`);
// nothing pressed. Wildfire's never gives it.
export type GraphTabOutcome = "pressed" | "already" | { readonly refused: string } | null;

export interface SimGraphPort {
  open(): GraphTabOutcome;
  close(): GraphTabOutcome;
  // Plan 028, unit GR: the event the simulation logs after `open` / `close`
  // pressed, which the realiser expects as Hazbot's echo; null: the simulation
  // logs nothing for Hazbot's press, so no echo is expected (Evolution
  // Readiness). Absent: wildfire's ChartTabShown / ChartTabHidden.
  readonly echoes?: { readonly open: string; readonly close: string } | null;
  // Settles once the panel has finished sliding (its plot area is steady and
  // inside the frame), or after a bound. Absent: done at once.
  settled?(): Promise<void>;
  // What to mark for a series and stretch on the graph AS DRAWN NOW: the
  // whole line, or the hours of its steepest stretch. Null when the line is
  // not drawn now (panel closed, no data, hidden through the legend).
  spec(series: GraphSeries, stretch: GraphStretch): GraphHighlightSpec | null;
  // Marks the spec in the chart's own drawing; null clears. False when the
  // graph's hook is not there.
  highlight(spec: GraphHighlightSpec | null): boolean;
  // Unit E11 (plan amendment 58): presses the graph's own "Show All Data" /
  // "Show Recent Data" control, only when the panel is open and not already
  // showing that range. Absent: the realiser refuses, naming the port.
  setRange?(range: GraphRange): GraphRangeOutcome;
  // Settles once the graph shows `range` and has redrawn, or after a bound.
  // Absent: done at once.
  rangeSettled?(range: GraphRange): Promise<void>;
}

// What asking for a range did: "pressed"; "already" (nothing pressed);
// "closed" (the panel is closed, nothing pressed); null (no control).
export type GraphRangeOutcome = "pressed" | "already" | "closed" | null;

// ---- Plan 008, unit A2: the page's family ----------------------------------------
// The family is the PAGE's capability (amendment 9), not the simulation's: it
// exists only when the URL carries `family=`. Plain data in and out (K2):
// sibling ids, sign words, viewport pixels.

// Which action put a sign up: filled in by the sign-up realisers' `recorded`
// callback with the `seq` of their `action-dispatched` entry (null until
// then). The family keeps it with the sign, so a pick can name it
// (`sign-pick.shownSeq`, unit A3).
export interface SignOrigin {
  seq: number | null;
}

// The family once it is on the page (features/family.ts, `mountFamily`). A
// sibling is addressed by id; on a page whose family repeats an id as a
// stand-in (`family=chick,rabbit,chick`), the id names its FIRST slot.
// Promises settle when what was started has finished (the meanings of `done`
// in plan 008, amendment 6); none rejects to refuse — refusals are decided
// before a call, from `onStage` and `holdsSign`.
export interface FamilyOps {
  onStage(sibling: SiblingId): boolean;
  holdsSign(sibling: SiblingId): boolean;
  // Each named sibling that is off stage enters onto its slot.
  enterSiblings(siblings: readonly SiblingId[]): Promise<void>;
  // Cancels a deliberation in progress, then each named sibling leaves (its
  // sign goes with it).
  leaveSiblings(siblings: readonly SiblingId[]): Promise<void>;
  // The huddle (FR-16) for the whole family, ending with these signs up.
  deliberateSigns(signs: readonly Sign[], origin: SignOrigin): Promise<void>;
  cancelDeliberation(): void;
  // These signs up in this layout; any other sibling's sign is put away.
  showSigns(signs: readonly Sign[], layout: SignLayout, origin: SignOrigin): Promise<void>;
  // One sibling's sign shows this idea and text (produced afresh).
  changeSign(sign: Sign, origin: SignOrigin): Promise<void>;
  // Plan 008 amendment 18: the layout a changeSign would produce its board in
  // now (the last showSigns' or huddle's; "plain" when none was shown).
  // Optional, so a family that cannot say (a test's fake) is read as "plain".
  signLayout?(): SignLayout;
  lowerSigns(siblings: readonly SiblingId[]): Promise<void>;
  raiseSign(sibling: SiblingId, style: RaiseStyle): Promise<void>;
  react(sibling: SiblingId, emote: Emote): Promise<void>;
  // From the sibling's slot (amendment 13); siblings never walk to look or point.
  lookAt(sibling: SiblingId, point: Point): void;
  // Starts the point pose; the pose is held.
  pointAt(sibling: SiblingId, point: Point): void;
  // Plan 021, unit T2: the sibling walks on (from off stage, or from where it
  // stands; `walkOn`) or stays where it stands (`inPlace`, amendment 1), sets
  // up the "change my mind" table with this sign on it and perches behind it. `done` settles when the set-up is complete (true), or
  // false when it was cancelled or packed first; `cancel` ends it at once.
  // Optional, so a family that cannot set a table up (a test's fake) is
  // refused by the realiser, naming why.
  changeMyMind?(sign: Sign, origin: SignOrigin, entrance: TableEntrance): TableHandle;
}

// Plan 021, unit T2: a table set-up in progress (packages/stage TableSetup's
// `done` and `cancel`, as plain promises and calls).
export interface TableHandle {
  readonly done: Promise<boolean>;
  cancel(): void;
}

// The port the realisers see. `ids` is known at once, from the URL; the
// family itself loads later (`ready`).
export interface FamilyPort {
  // The siblings the page asked for, in slot order.
  readonly ids: readonly SiblingId[];
  // The family, once mounted; null while it loads or if it failed to.
  current(): FamilyOps | null;
  // Why the family could not be put on the page, once that is known; else null.
  failure(): string | null;
  // Settles with the family once mounted; rejects if it could not be.
  readonly ready: Promise<FamilyOps>;
}

// A sign a pick was made on, as the family reports it (unit A3). `idea` and
// `shownSeq` are null for a sign no action put up (the debug handle).
export interface SignPick {
  readonly sibling: SiblingId;
  readonly slot: number;
  readonly text: string;
  readonly idea: IdeaId | null;
  readonly shownSeq: number | null;
}

// ---- The owl (docs/completion/034-OWL.md) ----------------------------------------
// The family member that asks, as the page offers it (features/owl.ts, only with `owl=1`). Plain data in and out (K2).
// The owl is loaded on demand, so every call works while it is still loading: it acts once the owl is there.
export interface OwlPort {
  // Why the owl cannot act now (it could not be loaded), or null. Decided synchronously, before anything is recorded.
  blocked(): string | null;
  // The owl flies down (or, perched, stays) and holds this question, replacing any it held. `origin.seq` is filled in
  // with the `action-dispatched` seq, which the response then names. `done` settles true once the card is showing,
  // false when it was cancelled or replaced first; `cancel` withdraws the question at once.
  // `picture` (plan 033, unit O2): shown on the card above the question; the realiser has already checked its ID.
  ask(text: string, origin: SignOrigin, picture?: OwlPicture): OwlHandle;
  // The owl drops any question it holds and flies off. Settles when it is gone (at once when it was not there).
  leave(): Promise<void>;
}
// Plan 033, unit O2: a picture of the allowlist (pictures/allowlist.ts), as the card needs it.
export interface OwlPicture {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
}
export interface OwlHandle {
  readonly done: Promise<boolean>;
  cancel(): void;
}

// ---- Plan 009, unit M5: the page change ------------------------------------------
// The page's "next page" change (features/page-change.ts), the same change the
// student's button makes. `blocked` says, now, why the change is refused, or
// null; `change` makes it. The realiser asks `blocked` before the record is
// written and calls `change` from its `recorded` callback, so the
// `action-dispatched` entry comes before the change's `rung` entry.
export interface PageChangePort {
  blocked(): string | null;
  change(): void;
}

// What the orchestrator wires. Every port is optional: a realiser whose port
// is absent refuses with a reason naming it, so a partly-wired surface still
// runs and the record says exactly what could not be shown.
export interface RealiserPorts {
  readonly character?: CharacterPort;
  readonly surface?: SurfacePort;
  // Where a target is right now, in viewport pixels; null when it does not
  // currently exist (no burned region yet, an anchor not on screen).
  readonly resolveTarget?: (target: Target) => Point | null;
  // Plan 031 iteration 3, I3-T5: whether an anchor's control is disabled now. Absent: never.
  readonly anchorDisabled?: (anchor: string) => boolean;

  // Unit 10.
  // A named region now (cells, boundary, bounds), or null when it does not exist.
  readonly findRegion?: (ref: RegionRef) => Region | null;
  readonly simHighlight?: SimHighlightPort;
  readonly simCamera?: SimCameraPort;
  readonly simPointer?: SimPointerPort;
  readonly simEvents?: SimEventsPort;
  readonly restoreButton?: RestoreButtonPort;
  // Writes a text equivalent of a nonverbal action to a polite live region
  // (plan "Interaction defaults": assistive text).
  readonly announce?: (text: string) => void;
  // True under `prefers-reduced-motion: reduce`. Absent means false.
  readonly reducedMotion?: () => boolean;
  // Blink's timer; absent means setTimeout.
  readonly timers?: RealiserTimers;
  // Receives the highlight test hook once, when the realisers are created.
  readonly exposeHighlight?: (hook: HighlightHook) => void;

  // Unit E1.
  readonly simGraph?: SimGraphPort;
  // The record's `pendEcho` (plan KE4, amendment 2): a realiser that makes the
  // simulation log something as if the student did it calls this BEFORE it
  // presses, binds the ticket to the dispatch from its `recorded(seq)`
  // callback, and cancels it if nothing was pressed. The echo is then stamped
  // `actor: "hazbot"`, `causeSeq: seq` whichever of the two — the echo or the
  // bind — reaches the record first (record.ts, pendEcho).
  //
  // Before the E11 fix this was `expectEcho(name, seq, ttl)`, called only from
  // `recorded`; that relied on the echo arriving after the synchronous
  // `recorded` call (it does: the simulation's log comes by postMessage), and
  // is kept on the record for causes already written.
  readonly pendEcho?: (name: string, ttlMs: number) => EchoTicketPort;

  // Plan 008, unit A2: the page's family, only when the URL carries
  // `family=`. Absent: every family action is refused, "this page has no
  // family" (amendment 9).
  readonly family?: FamilyPort;

  // Plan 009, unit M5: the page change. Absent: `nextPage` is refused.
  readonly pageChange?: PageChangePort;

  // The owl (docs/completion/034-OWL.md): the page's owl, only when the URL carries `owl=1`. Absent: `owlAsk` and
  // `owlLeave` are refused, "this page has no owl".
  readonly owl?: OwlPort;
}

// What `pendEcho` returns (record.ts EchoTicket). Both calls are idempotent;
// the first wins.
export interface EchoTicketPort {
  bind(causeSeq: number): void;
  cancel(): void;
}
// (The record's ticket also has `close()`; the wiring in features/actions.ts
// calls it when its fence arrives after the bind. Realisers never close.)

export interface RealiserContext extends RealiserPorts {
  readonly gate?: GatePort;
}

// Who asked. `owner` groups requests (one script run) so its holds can be
// cancelled together.
export interface RealiserMeta {
  readonly source: Source;
  readonly owner: string | undefined;
}

export type RealiserResult =
  | {
      readonly ok: true;
      // Settles when the realisation has finished. Absent = finished already.
      readonly done?: Promise<unknown>;
      // Called by the dispatcher with the `seq` of the `action-dispatched`
      // entry, immediately after it is written.
      readonly recorded?: (seq: number) => void;
      // Plan 008, unit A2: stops what this realisation started, when a later
      // request supersedes it while it runs (`familyLeave` over a
      // `familyDeliberate` in progress). The dispatcher then treats it as
      // finished at once.
      readonly cancel?: () => void;
    }
  // Refused at realisation time; recorded as `action-rejected`, code `refused`.
  | { readonly ok: false; readonly reason: string };

// Synchronous by design: acceptance or refusal is known before the dispatcher
// writes the record. Work that takes time is reported through `done`.
export type Realiser<T extends ActionType = ActionType> = (
  action: ActionOf<T>,
  context: RealiserContext,
  meta: RealiserMeta,
) => RealiserResult;

export type RealiserTable = { readonly [T in ActionType]: Realiser<T> };
