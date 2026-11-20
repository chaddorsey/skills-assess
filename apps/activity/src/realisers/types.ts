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
  Emote,
  HoldAction,
  Point,
  Source,
  Target,
} from "@hazbot/contracts";

// A port method may finish at once (return nothing) or return a promise that
// settles when what it started — a walk, a spoken line — has finished.
export type PortResult = void | Promise<void>;

// The character on the stage (packages/stage). Points are viewport pixels.
export interface CharacterPort {
  moveTo(point: Point): PortResult;
  lookAt(point: Point): PortResult;
  pointAt(point: Point): PortResult;
  play(emote: Emote): PortResult;
  goHome(): PortResult;
  // A bubble at Hazbot's head. May throw or reject to refuse (e.g. quieted).
  say(text: string): PortResult;
}

// Our own page around the simulation.
export interface SurfacePort {
  setPrompt(text: string): void;
  clearPrompt(): void;
  // A nonverbal cue on a control (R24).
  pulse(anchor: AnchorId): PortResult;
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

// What the orchestrator wires. Every port is optional: a realiser whose port
// is absent refuses with a reason naming it, so a partly-wired surface still
// runs and the record says exactly what could not be shown.
// Unit 10 adds its own ports here (bridge highlight, camera) as it needs them.
export interface RealiserPorts {
  readonly character?: CharacterPort;
  readonly surface?: SurfacePort;
  // Where a target is right now, in viewport pixels; null when it does not
  // currently exist (no burned region yet, an anchor not on screen).
  readonly resolveTarget?: (target: Target) => Point | null;
}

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
