// Hazbot's resting place follows its home's box (home-watch.ts).
import { describe, expect, it } from "vitest";
import { rehome, watchHome, type HomeFollower } from "./home-watch";

const follower = (home: { x: number; y: number }, foot: { x: number; y: number }) => {
  const c = {
    home,
    foot,
    setHome(x: number, y: number) {
      c.home = { x, y };
    },
    setPosition(x: number, y: number) {
      c.foot = { x, y };
    },
    footPoint: () => c.foot,
  };
  return c satisfies HomeFollower;
};

describe("rehome", () => {
  it("moves a character resting at its old home to the new one", () => {
    const c = follower({ x: 84, y: 690 }, { x: 84, y: 690 });
    rehome(c, { x: 60, y: 690 });
    expect(c.home).toEqual({ x: 60, y: 690 });
    expect(c.foot).toEqual({ x: 60, y: 690 });
  });
  it("leaves a character that is elsewhere where it is", () => {
    const c = follower({ x: 84, y: 690 }, { x: 600, y: 300 });
    rehome(c, { x: 60, y: 690 });
    expect(c.home).toEqual({ x: 60, y: 690 });
    expect(c.foot).toEqual({ x: 600, y: 300 });
  });
});

describe("watchHome", () => {
  it("observes the element, calls back on each change, and disconnects", () => {
    const log: string[] = [];
    let fire = (): void => undefined;
    class FakeObserver {
      constructor(cb: () => void) {
        fire = cb;
      }
      observe() {
        log.push("observe");
      }
      disconnect() {
        log.push("disconnect");
      }
    }
    let calls = 0;
    const stop = watchHome({} as Element, () => calls++, FakeObserver);
    fire();
    fire();
    expect(calls).toBe(2);
    stop();
    expect(log).toEqual(["observe", "disconnect"]);
  });
  it("does nothing where ResizeObserver is absent", () => {
    let calls = 0;
    const stop = watchHome({} as Element, () => calls++, null);
    stop();
    expect(calls).toBe(0);
  });
});
