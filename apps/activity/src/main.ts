// Entry point: the surface, the simulation's iframe, the LARA host, and the one
// place features are registered (plan Unit 3). The orchestrator owns this file.
import { createLaraHost, type LaraHost, type RecordedMessage } from "@hazbot/sim-host";
import type { Rect, StreamEvent, SurfaceId } from "@hazbot/contracts";
import { createSurface, type Surface } from "./surface";
import { createSimFrame } from "./sim-frame";

export interface FeatureContext {
  readonly surface: Surface;
  readonly frame: HTMLIFrameElement;
  readonly host: LaraHost;
}
// A feature wires itself up from the context, once, at start.
export type Feature = (ctx: FeatureContext) => void;

const surface = createSurface(document.getElementById("app")!);
const frame = createSimFrame(surface.simSlot);
// Same task as the iframe's creation, so the listener is in place before the
// simulation's first hello.
const host = createLaraHost({ iframe: frame });
const ctx: FeatureContext = { surface, frame, host };

export function registerFeature(feature: Feature): void {
  feature(ctx);
}

// Features: one registerFeature(...) line per unit, added at merge.

// Read-only debug handle for tests. Returns copies (plain data).
declare global {
  interface Window {
    __hazbot?: {
      events(): readonly StreamEvent[];
      messages(): readonly RecordedMessage[];
      state(): unknown;
      rectOf(id: SurfaceId): Rect;
    };
  }
}
window.__hazbot = Object.freeze({
  events: () => host.events(),
  messages: () => host.messages(),
  state: () => host.state(),
  rectOf: (id: SurfaceId) => surface.rectOf(id),
});
