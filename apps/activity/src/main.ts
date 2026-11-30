// Entry point: the surface, the simulation's iframe, the LARA host, and the one
// place features are registered (plan Unit 3). The orchestrator owns this file.
import { createBridge, createLaraHost, type LaraHost, type RecordedMessage } from "@hazbot/sim-host";
import type { Rect, StreamEvent, SurfaceId } from "@hazbot/contracts";
import { createSurface, type Surface } from "./surface";
import { createSimFrame } from "./sim-frame";
import { RUNGS, rungQuery } from "./rungs/rungs";
import { mountHazbot } from "./features/hazbot";
import { mountActions } from "./features/actions";
import { mountScript } from "./features/script";
import { isCausalEngine, mountThinking } from "./features/thinking";
import { mountEngine } from "./features/engine";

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

// Features, registered here and nowhere else.
// Unit 8: the bridge into the simulation (window.__hazbot.bridge).
const bridge = createBridge(frame);
registerFeature((c) => {
  c.debug.bridge = bridge;
});
// Units 4, 5: Hazbot on the stage. Units 7, 9: the record and the single gate.
const hazbot = mountHazbot(surface);
export const actions = mountActions(ctx, bridge, hazbot, RUNGS[0]!.id);
// Unit 11: an authored script, when the URL asks for one (?script=fixture-cross).
const script = mountScript(actions.dispatcher, host);
debug.script = () => ({ name: script.name, running: script.run !== null, errors: script.errors });
// Unit E4: the thinking box, only when the URL carries engine=causal (plan KE1).
// Unit E7: the pedagogical engine, under the same switch. Without it nothing
// of the engine is created and the surface behaves exactly as at M1.
let engine: ReturnType<typeof mountEngine> | null = null;
if (isCausalEngine(window.location.search)) {
  mountThinking(ctx, actions.record);
  engine = mountEngine(ctx, actions);
}
// The family (task D1, plan 2026-11-20-002 "Family-ready pass"), only when the
// URL carries family= (family=1, or ids like family=chick,rabbit); loaded on
// demand, so without the switch none of it exists. Debug: __hazbot.family.
const familyParam = new URLSearchParams(window.location.search).get("family");
if (familyParam) {
  void import("./features/family").then((m) => m.mountFamily(ctx, hazbot, familyParam));
}
// The inspector (docs/completion/inspector.md), only when the URL carries
// inspect=1; loaded on demand, so without the switch none of it exists.
if (new URLSearchParams(window.location.search).get("inspect") === "1") {
  void import("./features/inspector/mount").then((m) => m.mountInspector({ record: actions.record, engine, debug }));
}
