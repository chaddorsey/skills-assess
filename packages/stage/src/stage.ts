// Ported from Dot's web/src/stage.js (codap-spirit-animal). Behaviour kept:
// a full-viewport transparent WebGL overlay, an orthographic camera on +X
// looking at the character's front, screen right = world -Z, screen up =
// world +Y, `pixelsPerUnit` world scale, Dot's three lights.
//
// Generalised for Hazbot (plan Unit 4):
// - The stage creates and styles its own canvas when none is given:
//   `position:fixed`, viewport-sized, `pointer-events:none` — the canvas never
//   receives pointer events, so clicks reach the page underneath.
// - World origin is the viewport's TOP-LEFT (Dot used the centre). With that
//   origin a character's screen position does not move when the viewport is
//   resized, so the public API can stay in viewport pixels without re-placing
//   anything on resize. Mapping: world (0, -py/ppu, -px/ppu) <-> pixel (px, py).
// - The stage owns the frame loop (Dot's lived in codap-main.js) and ticks
//   registered updatables with `dt` clamped to 0.25 s, Dot's backgrounded-tab
//   guard. It is also the one clock the timeline runs on (`frames`).
// - Failure to create a WebGL context, and context loss, put the stage in a
//   `degraded` state reported through a callback. Nothing throws; updates keep
//   running so state stays current; rendering resumes on restoration.
import * as THREE from "three";
import type { FrameSource } from "./timeline";

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface Updatable {
  update(dt: number): void;
}

export type DegradedReason = "no-webgl" | "context-lost";
export type DegradedListener = (degraded: boolean, reason: DegradedReason | null) => void;

export interface StageOptions {
  // An existing canvas; otherwise the stage creates one and appends it to
  // `document.body`.
  canvas?: HTMLCanvasElement;
  pixelsPerUnit?: number;
  zIndex?: number;
  onDegraded?: DegradedListener;
}

const MAX_DT = 0.25;

export class Stage {
  readonly canvas: HTMLCanvasElement;
  readonly pixelsPerUnit: number;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(0, 1, 0, -1, 0.1, 100);
  renderer: THREE.WebGLRenderer | null = null;

  degraded = false;
  degradedReason: DegradedReason | null = null;

  // Viewport size in CSS pixels at the last resize.
  width = 0;
  height = 0;

  // Seconds of stage time: the sum of clamped frame dts. Not the wall clock.
  clock = 0;
  readonly frames: FrameSource;

  private readonly ownsCanvas: boolean;
  private readonly updatables = new Set<Updatable>();
  private readonly frameCallbacks: (() => void)[] = [];
  private readonly degradedListeners = new Set<DegradedListener>();
  private rafId: number | null = null;
  private lastFrameMs: number | null = null;
  private readonly onResize = () => this.resize();
  private readonly onLost = (e: Event) => {
    // preventDefault is what allows the browser to restore the context
    e.preventDefault();
    this.setDegraded(true, "context-lost");
  };
  private readonly onRestored = () => {
    this.resize();
    this.setDegraded(false, null);
  };

  constructor({ canvas, pixelsPerUnit = 40, zIndex = 1000, onDegraded }: StageOptions = {}) {
    this.ownsCanvas = !canvas;
    this.canvas = canvas ?? document.createElement("canvas");
    this.pixelsPerUnit = pixelsPerUnit;
    if (onDegraded) this.degradedListeners.add(onDegraded);

    const s = this.canvas.style;
    s.position = "fixed";
    s.left = "0";
    s.top = "0";
    s.pointerEvents = "none";
    s.zIndex = String(zIndex);
    this.canvas.setAttribute("aria-hidden", "true");
    if (this.ownsCanvas) document.body.appendChild(this.canvas);

    this.canvas.addEventListener("webglcontextlost", this.onLost);
    this.canvas.addEventListener("webglcontextrestored", this.onRestored);

    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true });
      this.renderer.setPixelRatio(window.devicePixelRatio);
    } catch {
      // three throws when getContext returns null; the stage carries on
      // without a renderer, and says so
      this.renderer = null;
      this.degraded = true;
      this.degradedReason = "no-webgl";
    }

    this.camera.position.set(20, 0, 0);
    this.camera.lookAt(0, 0, 0);

    this.scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(6, 4, 3);
    this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xcfe9ff, 0.7);
    fill.position.set(-4, 1, -3);
    this.scene.add(fill);

    this.frames = {
      now: () => this.clock,
      request: (cb) => {
        this.frameCallbacks.push(cb);
      },
    };

    window.addEventListener("resize", this.onResize);
    this.resize();
    if (this.degraded) queueMicrotask(() => this.emitDegraded());
  }

  onDegradedChange(listener: DegradedListener): () => void {
    this.degradedListeners.add(listener);
    return () => this.degradedListeners.delete(listener);
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.width = w;
    this.height = h;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    if (this.renderer) {
      try {
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.setSize(w, h, false);
      } catch {
        /* a lost context may refuse; restoration calls resize again */
      }
    }
    // camera-space x is world -Z, camera-space y is world +Y
    this.camera.left = 0;
    this.camera.right = w / this.pixelsPerUnit;
    this.camera.top = 0;
    this.camera.bottom = -h / this.pixelsPerUnit;
    this.camera.updateProjectionMatrix();
  }

  /** Viewport pixel -> world point on the x = 0 plane. */
  worldFromScreen(px: number, py: number): THREE.Vector3 {
    return new THREE.Vector3(0, -py / this.pixelsPerUnit, -px / this.pixelsPerUnit);
  }

  /** World point -> viewport pixel. */
  screenFromWorld(v: THREE.Vector3): ScreenPoint {
    return { x: -v.z * this.pixelsPerUnit, y: -v.y * this.pixelsPerUnit };
  }

  add(u: Updatable): void {
    this.updatables.add(u);
  }

  remove(u: Updatable): void {
    this.updatables.delete(u);
  }

  /** Advance stage time by `dt` seconds (clamped) and tick everything. */
  tick(dt: number): void {
    const step = Math.min(Math.max(dt, 0), MAX_DT);
    this.clock += step;
    for (const u of [...this.updatables]) u.update(step);
    const due = this.frameCallbacks.splice(0);
    for (const cb of due) cb();
  }

  render(): void {
    if (!this.renderer || this.degraded) return;
    try {
      this.renderer.render(this.scene, this.camera);
    } catch {
      /* never let a render failure escape the frame loop */
    }
  }

  /** Start the frame loop: tick, then render, once per animation frame. */
  start(): void {
    if (this.rafId !== null) return;
    const frame = (ms: number) => {
      const dt = this.lastFrameMs === null ? 0 : (ms - this.lastFrameMs) / 1000;
      this.lastFrameMs = ms;
      this.tick(dt);
      this.render();
      this.rafId = requestAnimationFrame(frame);
    };
    this.rafId = requestAnimationFrame(frame);
  }

  stop(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.lastFrameMs = null;
  }

  dispose(): void {
    this.stop();
    window.removeEventListener("resize", this.onResize);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    this.updatables.clear();
    this.renderer?.dispose();
    if (this.ownsCanvas) this.canvas.remove();
  }

  private setDegraded(degraded: boolean, reason: DegradedReason | null): void {
    if (this.degraded === degraded && this.degradedReason === reason) return;
    this.degraded = degraded;
    this.degradedReason = reason;
    this.emitDegraded();
  }

  private emitDegraded(): void {
    for (const l of [...this.degradedListeners]) {
      try {
        l(this.degraded, this.degradedReason);
      } catch {
        /* a listener's failure is not the stage's */
      }
    }
  }
}
