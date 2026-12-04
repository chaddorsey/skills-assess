// @vitest-environment jsdom
// Plan 005, unit V2: the capture's pure parts, and the capture against a fake
// reach (the real one is exercised end to end by apps/activity/e2e/saved-runs.spec.ts).
import { describe, expect, it } from "vitest";
import { BLANK_BELOW, FRAME_TIMEOUT_MS, createCapture, differingFraction, isBlank, scaledSize, type CaptureEnv } from "./capture";
import { createReachIn } from "./reach-in";

const rgba = (pixels: [number, number, number][]): Uint8ClampedArray => new Uint8ClampedArray(pixels.flatMap(([r, g, b]) => [r, g, b, 255]));

describe("pure parts", () => {
  it("scales to 480 px wide, height by aspect (V0: 960 x 636 gives 480 x 318)", () => {
    expect(scaledSize(960, 636)).toEqual({ width: 480, height: 318 });
    expect(scaledSize(1920, 1080)).toEqual({ width: 480, height: 270 });
    expect(scaledSize(0, 636)).toEqual({ width: 0, height: 0 });
  });

  it("measures the fraction of pixels that differ from the first, by R, G or B (alpha ignored)", () => {
    expect(differingFraction(rgba([[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]))).toBe(0);
    expect(differingFraction(rgba([[0, 0, 0], [0, 0, 1], [0, 2, 0], [3, 0, 0]]))).toBe(0.75);
    const alphaOnly = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 0]);
    expect(differingFraction(alphaOnly)).toBe(0);
    expect(differingFraction(new Uint8ClampedArray(0))).toBe(0);
  });

  it("is blank below 1%, V0's rule (a cleared buffer gives 0)", () => {
    expect(BLANK_BELOW).toBe(0.01);
    expect(isBlank(0)).toBe(true);
    expect(isBlank(0.0099)).toBe(true);
    expect(isBlank(0.01)).toBe(false);
    expect(isBlank(0.60214)).toBe(false);
  });
});

// ---- the capture, with a fake frame and a fake 2D canvas -----------------------------------

interface FakeWindow {
  document: Document;
  frames: (() => void)[];
  requestAnimationFrame(cb: () => void): number;
  cancelAnimationFrame(id: number): void;
}
function fakeWindow(canvas: { width: number; height: number } | null): FakeWindow {
  const doc = document.implementation.createHTMLDocument("sim");
  if (canvas) {
    const c = doc.createElement("canvas");
    c.setAttribute("data-engine", "three.js r153");
    Object.defineProperty(c, "width", { value: canvas.width });
    Object.defineProperty(c, "height", { value: canvas.height });
    doc.body.append(c);
  }
  const w: FakeWindow = {
    document: doc,
    frames: [],
    requestAnimationFrame(cb) {
      w.frames.push(cb);
      return w.frames.length;
    },
    cancelAnimationFrame(id) {
      w.frames[id - 1] = () => undefined;
    },
  };
  return w;
}
function fakeFrame(w: FakeWindow): { iframe: HTMLIFrameElement; setWindow(next: FakeWindow): void } {
  const iframe = document.createElement("iframe");
  let current = w;
  Object.defineProperty(iframe, "contentWindow", { get: () => current });
  return { iframe, setWindow: (next) => (current = next) };
}
// Our 2D canvas: `pixels` is what drawing the source gives.
function fakeEnv(pixels: Uint8ClampedArray): CaptureEnv & { drawn: unknown[]; timers: (() => void)[] } {
  const drawn: unknown[] = [];
  const timers: (() => void)[] = [];
  return {
    drawn,
    timers,
    createCanvas: () =>
      ({
        width: 0,
        height: 0,
        getContext: () => ({
          drawImage: (src: unknown, ...rest: number[]) => drawn.push([src, ...rest]),
          getImageData: () => ({ data: pixels }),
        }),
        toDataURL: (type: string, q: number) => `data:${type};base64,FAKE-${q}`,
      }) as unknown as HTMLCanvasElement,
    setTimeout: (fn) => timers.push(fn),
    clearTimeout: () => undefined,
  };
}
const DRAWN = rgba([[0, 0, 0], [10, 20, 30], [10, 20, 30], [40, 50, 60]]);
const CLEARED = rgba([[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]);

describe("the capture (fake frame)", () => {
  it("registers once per document, never counting hellos; a new document registers again", () => {
    const first = fakeWindow({ width: 960, height: 636 });
    const frame = fakeFrame(first);
    const capture = createCapture(createReachIn(frame.iframe), fakeEnv(DRAWN));
    expect(capture.register()).toBe(true);
    expect(capture.register()).toBe(false);
    frame.setWindow(fakeWindow({ width: 960, height: 636 }));
    expect(capture.register()).toBe(true);
    expect(capture.register()).toBe(false);
  });

  it("refuses a document that has not said hello, and requests nothing", async () => {
    const w = fakeWindow({ width: 960, height: 636 });
    const capture = createCapture(createReachIn(fakeFrame(w).iframe), fakeEnv(DRAWN));
    expect(await capture.take()).toEqual({ ok: false, reason: "not-registered" });
    expect(w.frames).toHaveLength(0);
  });

  it("copies inside one frame callback of the frame's window: 480 px wide JPEG at 0.8, from the terrain's canvas found then", async () => {
    const w = fakeWindow(null);
    const env = fakeEnv(DRAWN);
    const capture = createCapture(createReachIn(fakeFrame(w).iframe), env);
    capture.register();
    const taking = capture.take();
    // Requested once, from this task; nothing drawn until the callback runs.
    expect(w.frames).toHaveLength(1);
    expect(env.drawn).toHaveLength(0);
    // The canvas appears before the callback: it is looked up in the callback.
    const c = w.document.createElement("canvas");
    c.setAttribute("data-engine", "three.js r153");
    Object.defineProperty(c, "width", { value: 960 });
    Object.defineProperty(c, "height", { value: 636 });
    w.document.body.append(w.document.createElement("canvas"), c);
    w.frames[0]!();
    const result = await taking;
    expect(result).toEqual({ ok: true, picture: "data:image/jpeg;base64,FAKE-0.8", width: 480, height: 318, differing: 0.75 });
    expect(env.drawn).toEqual([[c, 0, 0, 480, 318]]);
  });

  it("refuses a blank copy (a cleared buffer)", async () => {
    const w = fakeWindow({ width: 960, height: 636 });
    const capture = createCapture(createReachIn(fakeFrame(w).iframe), fakeEnv(CLEARED));
    capture.register();
    const taking = capture.take();
    w.frames[0]!();
    expect(await taking).toEqual({ ok: false, reason: "blank" });
  });

  it("says no-canvas when the document has none, and no-frame when no callback comes in time (cancelling it)", async () => {
    const bare = fakeWindow(null);
    const env = fakeEnv(DRAWN);
    const capture = createCapture(createReachIn(fakeFrame(bare).iframe), env);
    capture.register();
    let taking = capture.take();
    bare.frames[0]!();
    expect(await taking).toEqual({ ok: false, reason: "no-canvas" });

    taking = capture.take();
    expect(FRAME_TIMEOUT_MS).toBe(3000);
    env.timers.at(-1)!();
    expect(await taking).toEqual({ ok: false, reason: "no-frame" });
    // The request was cancelled: running the slot now draws nothing.
    bare.frames[1]!();
    expect(env.drawn).toHaveLength(0);
  });
});
