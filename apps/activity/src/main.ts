// Entry point: the surface, the simulation's iframe, the LARA host, and the one
// place features are registered (plan Unit 3). The orchestrator owns this file.
import { createBridge, createLaraHost, type LaraHost, type RecordedMessage } from "@hazbot/sim-host";
import type { Rect, StreamEvent, SurfaceId } from "@hazbot/contracts";
import { createSurface, type Surface } from "./surface";
import { createSimFrame } from "./sim-frame";
import { RUNGS, rungQuery } from "./rungs/rungs";

export interface FeatureContext {
  readonly surface: Surface;
  readonly frame: HTMLIFrameElement;
  readonly host: LaraHost;
  // The debug handle (`window.__hazbot`), for tests. A feature may add its own
  // read-only entries; everything reachable from it returns plain data.
  readonly debug: DebugHandle;
}
// A feature wires itself up from the context, once, at start.
export type Feature = (ctx: FeatureContext) => void;

const surface = createSurface(document.getElementById("app")!);
// The surface opens on rung 1 (Concord's Activity 2 page 3; plan K5, OD1).
const frame = createSimFrame(surface.simSlot, rungQuery(RUNGS[0]!));
// Same task as the iframe's creation, so the listener is in place before the
// simulation's first hello.
const host = createLaraHost({ iframe: frame });
// Debug handle for tests. Returns copies (plain data).
export interface DebugHandle {
  events(): readonly StreamEvent[];
  messages(): readonly RecordedMessage[];
  state(): unknown;
  rectOf(id: SurfaceId): Rect;
  [feature: string]: unknown;
}
declare global {
  interface Window {
    __hazbot?: DebugHandle;
  }
}
const debug: DebugHandle = {
  events: () => host.events(),
  messages: () => host.messages(),
  state: () => host.state(),
  rectOf: (id: SurfaceId) => surface.rectOf(id),
};
window.__hazbot = debug;
const ctx: FeatureContext = { surface, frame, host, debug };

export function registerFeature(feature: Feature): void {
  feature(ctx);
}

// Features: one registerFeature(...) line per unit, added at merge.
registerFeature((ctx) => { ctx.debug.bridge = createBridge(ctx.frame); }); // Unit 8: window.__hazbot.bridge
