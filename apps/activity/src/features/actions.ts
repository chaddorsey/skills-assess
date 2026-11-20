// Wires the single gate (plan Unit 9) to the real surface: the evidence record,
// the simulation's event stream, and the ports the realisers act through — the
// character on the stage, the prompt area, and where a target is on screen
// right now (through the bridge). Nothing here realises an action itself.
import type { Bridge } from "@hazbot/sim-host";
import { ANCHOR_IDS, type AnyAnchorId, type EvidenceEntry, type Point, type Rect, type Target } from "@hazbot/contracts";
import {
  createDispatcher,
  type CharacterPort,
  type Dispatcher,
  type DispatchOutcome,
  type RealiserPorts,
  type SurfacePort,
} from "../actions/dispatcher";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { openStore } from "../evidence/store";
import type { FeatureContext } from "../main";
import type { Hazbot } from "./hazbot";

// How far Hazbot stands from what it attends to, so it is never on top of it
// (plan "Interaction defaults": keep-out).
const STAND_OFF = 64;
const PULSE_MS = 1600;

export interface Actions {
  readonly record: EvidenceRecord;
  readonly dispatcher: Dispatcher;
  // Resolves once Hazbot is on the stage (or has failed to load).
  readonly hazbotReady: Promise<boolean>;
}

const centre = (r: Rect): Point => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
const inside = (p: Point, r: Rect): boolean =>
  p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function mountActions(
  ctx: FeatureContext,
  bridge: Bridge,
  hazbotLoading: Promise<Hazbot>,
  rungId: string,
): Actions {
  const { surface, host } = ctx;

  // The record hears the stream BEFORE the dispatcher does, so a hold's
  // release is written after the event that caused it (docs/completion/U9.md).
  const record = createRecord({ store: openStore() });
  record.setRung(rungId);
  host.subscribe((event) => void record.appendStreamEvent(event));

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

  // The projected box of the burned or burning region a point falls in, if any.
  const regionBoxAt = (point: Point): Rect | null => {
    for (const region of bridge.regions()) {
      if (region.name !== "burned" && region.name !== "burning") continue;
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

  // The control a point falls on, if any.
  const controlAt = (point: Point): Rect | null => {
    for (const id of ANCHOR_IDS) {
      const found = bridge.anchorRect(id);
      if (found.found && inside(point, found.rect)) return found.rect;
    }
    return null;
  };

  // Where Hazbot's feet go to attend to `point`: beside it, never on it. For a
  // control, just above the simulation's bar and to the control's left, so no
  // control is covered; for a point inside a burn, beside the whole burn.
  const standingSpot = (point: Point): Point => {
    const sim = surface.rectOf("sim");
    if (!inside(point, sim)) return point;
    const control = controlAt(point);
    if (control) return { x: clamp(control.x - 40, sim.x + 40, sim.x + sim.width - 40), y: control.y - 6 };
    const box = regionBoxAt(point);
    const left = (box ? box.x : point.x) - STAND_OFF;
    const y = box ? box.y + box.height * 0.75 : point.y + 12;
    return { x: clamp(left, 40, window.innerWidth - 40), y: clamp(y, 120, window.innerHeight - 8) };
  };

  const go = async (point: Point, gait: "float" | "walk"): Promise<void> => {
    const h = onStage();
    h.character.release();
    const spot = standingSpot(point);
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
    async goHome() {
      const h = onStage();
      h.character.release();
      h.character.clearGaze();
      await h.character.goHome({ gait: "float" });
    },
    say(text) {
      if (!onStage().speech.say({ presenter: "hazbot", text })) throw new Error("the line was not shown");
    },
  };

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
    // simulation's bar, never on the terrain.
    pulse(anchor: AnyAnchorId) {
      const found = bridge.anchorRect(anchor);
      if (!found.found) throw new Error(`control ${anchor} is not on screen`);
      const ring = document.createElement("div");
      ring.className = "pulse-ring";
      ring.setAttribute("aria-hidden", "true");
      const r = found.rect;
      Object.assign(ring.style, {
        left: `${r.x - 4}px`,
        top: `${r.y - 4}px`,
        width: `${r.width + 8}px`,
        height: `${r.height + 8}px`,
      });
      document.body.appendChild(ring);
      return new Promise<void>((resolve) => {
        window.setTimeout(() => {
          ring.remove();
          resolve();
        }, PULSE_MS);
      });
    },
  };

  const resolveTarget = (target: Target): Point | null => {
    switch (target.kind) {
      case "anchor": {
        const found = bridge.anchorRect(target.id);
        return found.found ? centre(found.rect) : null;
      }
      case "surface":
        return target.id === "home" && hazbot ? hazbot.homePoint() : centre(surface.rectOf(target.id));
      case "region": {
        const region = bridge.region(target.region);
        if (!region) return null;
        const p = bridge.projectCell(region.centroid);
        return p && p.visible ? { x: p.x, y: p.y } : null;
      }
      case "graph":
        // A line on the simulation's graph. Unit E1 resolves it to a page
        // point from the chart's own geometry (patch 0003); until then it
        // "does not currently exist", and an action aimed at it is refused.
        return null;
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
  const unit10: RealiserPorts = {
    findRegion: (ref) => bridge.region(ref),
    simHighlight: {
      set: (request) => bridge.highlight.setHighlight(request),
      clear: () => bridge.highlight.clearHighlight(),
    },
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

  const ports: RealiserPorts = { character, surface: surfacePort, resolveTarget, ...unit10 };
  const dispatcher = createDispatcher({ record, stream: host, context: ports });

  // For tests: issue a request and read the record, as plain data.
  ctx.debug.dispatch = async (request: unknown): Promise<{ accepted: DispatchOutcome; completed: DispatchOutcome }> => {
    const handle = dispatcher.dispatch(request);
    return { accepted: await handle.accepted, completed: await handle.completed };
  };
  ctx.debug.record = (): readonly EvidenceEntry[] => record.entries();
  ctx.debug.hazbot = () =>
    hazbot
      ? { ready: true, foot: hazbot.character.footPoint(), head: hazbot.character.headPoint(), ...hazbot.degraded() }
      : { ready: false };
  ctx.debug.hazbotReady = () => hazbotReady;

  return { record, dispatcher, hazbotReady };
}
