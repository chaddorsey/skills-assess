// @vitest-environment jsdom
// Plan 004, unit S8: the ring's behaviours, against a fake anchor lookup.
import type { AnchorLookup } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { placeRing, placeRingWhenPresent, RING_MOVED_PX, RING_STROKE } from "./ring";

type Radii = readonly [number, number, number, number];
let target: { x: number; y: number; width: number; height: number; radii: Radii } | null;
const lookup = (anchor: string): AnchorLookup =>
  target && target.width > 0 ? { found: true, testId: anchor, rect: { x: target.x, y: target.y, width: target.width, height: target.height }, radii: target.radii } : { found: false, testId: anchor };
const rings = () => document.querySelectorAll<HTMLElement>(".pulse-ring");

beforeEach(() => {
  vi.useFakeTimers();
  target = { x: 100, y: 200, width: 80, height: 30, radii: [8, 4, 2, 0] };
});
afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe("ring", () => {
  it("happy path: the ring's box is the target's box plus the stroke width, with the target's four corner radii", () => {
    placeRing({ anchor: "a", lookup });
    const s = rings()[0]!.style;
    const w = RING_STROKE;
    expect([s.left, s.top, s.width, s.height]).toEqual(["96px", "196px", "88px", "38px"]);
    expect([s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius]).toEqual([`${8 + w}px`, `${4 + w}px`, `${2 + w}px`, `${0 + w}px`]);
    expect(s.boxSizing).toBe("border-box");
  });

  it("the target grows 10 px: the ring follows", () => {
    placeRing({ anchor: "a", lookup });
    target!.width += 10;
    target!.height += 10;
    vi.advanceTimersByTime(100);
    expect(rings().length).toBe(1);
    expect([rings()[0]!.style.width, rings()[0]!.style.height]).toEqual(["98px", "48px"]);
  });

  it("the target moves 30 px: the ring ends", () => {
    placeRing({ anchor: "a", lookup });
    target!.x += RING_MOVED_PX + 6;
    vi.advanceTimersByTime(100);
    expect(rings().length).toBe(0);
  });

  it("a move within 24 px keeps the ring and the ring follows it", () => {
    placeRing({ anchor: "a", lookup });
    target!.x += 20;
    vi.advanceTimersByTime(100);
    expect(rings()[0]!.style.left).toBe("116px");
  });

  it("the target is removed or hidden (display: none): the ring ends", () => {
    placeRing({ anchor: "a", lookup });
    target = null; // removed: the lookup reports not-found
    vi.advanceTimersByTime(100);
    expect(rings().length).toBe(0);
    target = { x: 100, y: 200, width: 80, height: 30, radii: [0, 0, 0, 0] };
    placeRing({ anchor: "a", lookup });
    target.width = 0; // display: none gives a zero box
    vi.advanceTimersByTime(100);
    expect(rings().length).toBe(0);
  });

  it("the iframe reloads while a ring is up: the ring ends (the reloading frame has no target)", () => {
    placeRing({ anchor: "a", lookup });
    target = null; // during a reload the lookup finds nothing for seconds
    vi.advanceTimersByTime(100);
    expect(rings().length).toBe(0);
    target = { x: 100, y: 200, width: 80, height: 30, radii: [0, 0, 0, 0] };
    vi.advanceTimersByTime(1000);
    expect(rings().length).toBe(0); // and it does not come back
  });

  it("without the opt-in, a pulse on an absent control rejects at once with the existing message", async () => {
    target = null;
    await expect(placeRingWhenPresent({ anchor: "a", lookup })).rejects.toThrow("control a is not on screen");
    expect(() => placeRing({ anchor: "a", lookup })).toThrow("control a is not on screen");
    expect(rings().length).toBe(0);
  });

  it("with the opt-in, the ring appears when the target does, within the timeout", async () => {
    target = null;
    const p = placeRingWhenPresent({ anchor: "a", lookup, waitMs: 2000 });
    vi.advanceTimersByTime(500);
    expect(rings().length).toBe(0);
    target = { x: 10, y: 20, width: 40, height: 20, radii: [3, 3, 3, 3] };
    vi.advanceTimersByTime(100);
    await p;
    expect(rings().length).toBe(1);
  });

  it("with the opt-in, a target that never appears reports that it never appeared", async () => {
    target = null;
    const p = placeRingWhenPresent({ anchor: "a", lookup, waitMs: 1000 });
    const result = expect(p).rejects.toThrow("control a never appeared within 1000 ms");
    await vi.advanceTimersByTimeAsync(1200);
    await result;
    expect(rings().length).toBe(0);
  });
});
