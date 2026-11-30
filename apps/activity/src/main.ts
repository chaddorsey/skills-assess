// Entry point: the surface, the simulation's iframe, the LARA host, and the one
// place features are registered (plan Unit 3). The orchestrator owns this file.
//
// Plan 004, unit S2 (K8): the URL's `sim` and `page` choose the simulation and
// its page. Everything is created inside `start`, which runs only when both
// resolve; an unknown value shows a stated error and creates no iframe, no
// LARA host and no feature (sim-frame.ts, bootSim).
import { createBridge, createLaraHost, type LaraHost, type RecordedMessage } from "@hazbot/sim-host";
import type { Rect, SimAdapter, StreamEvent, SurfaceId } from "@hazbot/contracts";
import { createSurface, type Surface } from "./surface";
import { bootSim, createSimFrame } from "./sim-frame";
import { simByKey } from "./sims/index";
import { mountHazbot } from "./features/hazbot";
import { mountActions } from "./features/actions";
import { mountScript } from "./features/script";
import { isCausalEngine, mountThinking } from "./features/thinking";
import { mountEngine } from "./features/engine";

export interface FeatureContext {
  // The page's simulation (plan 004, K8).
  readonly sim: SimAdapter;
  readonly surface: Surface;
  readonly frame: HTMLIFrameElement;
  readonly host: LaraHost;
  // The debug handle (`window.__hazbot`), for tests. A feature may add its own
  // read-only entries; everything reachable from it returns plain data.
  readonly debug: DebugHandle;
}
// A feature wires itself up from the context, once, at start.
export type Feature = (ctx: FeatureContext) => void;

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

const app = document.getElementById("app")!;
bootSim(app, window.location.search, simByKey, ({ key, adapter, page, params }) => {
  const surface = createSurface(app);
  // The surface opens on the URL's page, by default the adapter's first (for
  // wildfire, rung 1: Concord's Activity 2 page 3; plan K5, OD1).
  const frame = createSimFrame(surface.simSlot, params, key, adapter.title);
  // Same task as the iframe's creation, so the listener is in place before the
  // simulation's first hello.
  const host = createLaraHost({ iframe: frame });
  const debug: DebugHandle = {
    events: () => host.events(),
    messages: () => host.messages(),
    state: () => host.state(),
    rectOf: (id: SurfaceId) => surface.rectOf(id),
  };
  window.__hazbot = debug;
  const ctx: FeatureContext = { sim: adapter, surface, frame, host, debug };

  function registerFeature(feature: Feature): void {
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
  const actions = mountActions(ctx, bridge, hazbot, page.id);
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
  // The inspector (docs/completion/inspector.md), only when the URL carries
  // inspect=1; loaded on demand, so without the switch none of it exists.
  if (new URLSearchParams(window.location.search).get("inspect") === "1") {
    void import("./features/inspector/mount").then((m) => m.mountInspector({ record: actions.record, engine, debug, sim: key }));
  }
});
