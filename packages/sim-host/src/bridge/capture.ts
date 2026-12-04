// The simulation's picture (plan 005, unit V2; K7). The capture lives behind
// the bridge, the one place that reaches into the frame; this file reaches it
// only through `reach-in.ts` (`registerDocument`, `onNextFrame`).
//
// The method is V0's, exactly (docs/completion/V0.md, "What this means for V1
// and V2"; settled there with pictures, no patch):
//  1. The picture is copied inside ONE frame callback of the IFRAME's own
//     `requestAnimationFrame`, requested from a task of our page (a click, a
//     message handler), never from inside a frame callback and never from a
//     frame loop of ours. Wildfire draws with three.js and
//     `preserveDrawingBuffer: false`: the buffer is cleared once a frame is
//     presented, and a copy taken anywhere else is black (V0, scenario 5).
//  2. The whole copy is synchronous inside that callback: `drawImage` into a
//     2D canvas of OUR document, 480 px wide (height by aspect), then encoded
//     there as a JPEG at quality 0.8 (8.3 to 9.2 KB on the plains preset).
//  3. Registration is once per document, on every `hello`: `register()` marks
//     the frame's current window, and is idempotent (one or two hellos arrive
//     per load; none is counted). A document that has not said hello is not
//     captured (it may still be loading after a page change).
//  4. The canvas is looked up afresh in the callback (reach-in.ts); no canvas
//     or window is held across calls.
// A copy whose pixels are blank by V0's rule (fewer than 1% differ from the
// first pixel: a cleared buffer gives 0) is refused, not kept.
//
// Plain data (K2): `take()` resolves with plain data; the promise itself is
// the one non-plain value, as `block()` returns a function.
import type { NotReadyReason, ReachIn } from "./reach-in";

export const CAPTURE_WIDTH = 480;
export const CAPTURE_QUALITY = 0.8;
// V0's rule: blank when fewer than 1% of the pixels differ from the first.
export const BLANK_BELOW = 0.01;
// A registered, visible document draws every frame (`frameloop: "always"`);
// no callback in this long means the frame is not drawing (hidden, gone).
export const FRAME_TIMEOUT_MS = 3000;

export type CaptureFailure =
  // The current document has not said hello (or the frame cannot be read).
  | "not-registered"
  | NotReadyReason
  // No frame callback came in time.
  | "no-frame"
  // The callback found no canvas with a size.
  | "no-canvas"
  // The copy was blank by V0's rule: a cleared buffer.
  | "blank"
  // Our 2D canvas could not draw or encode it.
  | "encode-failed";

export type CaptureResult =
  | {
      readonly ok: true;
      // `data:image/jpeg;base64,…`
      readonly picture: string;
      readonly width: number;
      readonly height: number;
      // The fraction of pixels that differ from the first (V0's measure).
      readonly differing: number;
    }
  | { readonly ok: false; readonly reason: CaptureFailure };

export interface Capture {
  // On every `hello`: marks the frame's current document. True the first
  // time for that document.
  register(): boolean;
  // The picture now: one frame callback of the iframe's window, requested
  // from the calling task. Call it from a task, never from a frame callback.
  take(): Promise<CaptureResult>;
}

// ---- Pure ----------------------------------------------------------------------------

// The picture's size: `width` wide, the height by the source's aspect.
export function scaledSize(sourceWidth: number, sourceHeight: number, width: number = CAPTURE_WIDTH): { width: number; height: number } {
  if (!(sourceWidth > 0 && sourceHeight > 0)) return { width: 0, height: 0 };
  return { width, height: Math.max(1, Math.round((sourceHeight * width) / sourceWidth)) };
}

// V0's measure: the fraction of pixels (RGBA, 4 bytes each) whose R, G or B
// differs from the first pixel's.
export function differingFraction(rgba: ArrayLike<number>): number {
  const n = Math.floor(rgba.length / 4);
  if (n === 0) return 0;
  const r = rgba[0]!;
  const g = rgba[1]!;
  const b = rgba[2]!;
  let differ = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (rgba[o] !== r || rgba[o + 1] !== g || rgba[o + 2] !== b) differ++;
  }
  return differ / n;
}

export const isBlank = (differing: number): boolean => differing < BLANK_BELOW;

// ---- The capture ----------------------------------------------------------------------

// What the capture needs from our page; replaced in tests.
export interface CaptureEnv {
  // A fresh 2D canvas in OUR document.
  createCanvas(): HTMLCanvasElement;
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

const pageEnv = (): CaptureEnv => ({
  createCanvas: () => document.createElement("canvas"),
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
});

// The copy, synchronous, inside the frame callback.
function copy(canvas: HTMLCanvasElement | null, env: CaptureEnv): CaptureResult {
  if (!canvas) return { ok: false, reason: "no-canvas" };
  const size = scaledSize(canvas.width, canvas.height);
  if (size.width === 0) return { ok: false, reason: "no-canvas" };
  try {
    const out = env.createCanvas();
    out.width = size.width;
    out.height = size.height;
    const g = out.getContext("2d");
    if (!g) return { ok: false, reason: "encode-failed" };
    g.drawImage(canvas, 0, 0, size.width, size.height);
    const differing = differingFraction(g.getImageData(0, 0, size.width, size.height).data);
    if (isBlank(differing)) return { ok: false, reason: "blank" };
    const picture = out.toDataURL("image/jpeg", CAPTURE_QUALITY);
    if (!picture.startsWith("data:image/jpeg")) return { ok: false, reason: "encode-failed" };
    return { ok: true, picture, width: size.width, height: size.height, differing };
  } catch {
    return { ok: false, reason: "encode-failed" };
  }
}

export function createCapture(reach: Pick<ReachIn, "registerDocument" | "onNextFrame">, env: CaptureEnv = pageEnv()): Capture {
  return {
    register() {
      const r = reach.registerDocument();
      return r.ok && r.value;
    },
    take() {
      return new Promise<CaptureResult>((resolve) => {
        let settled = false;
        let timer: unknown = null;
        const settle = (result: CaptureResult): void => {
          if (settled) return;
          settled = true;
          if (timer !== null) env.clearTimeout(timer);
          resolve(result);
        };
        const requested = reach.onNextFrame((canvas) => settle(copy(canvas, env)));
        if (!requested.ok) return settle({ ok: false, reason: requested.reason });
        if (requested.value === null) return settle({ ok: false, reason: "not-registered" });
        const cancel = requested.value;
        if (settled) return;
        timer = env.setTimeout(() => {
          cancel();
          settle({ ok: false, reason: "no-frame" });
        }, FRAME_TIMEOUT_MS);
      });
    },
  };
}
