// @vitest-environment jsdom
// The evidence signal's page side (./evidence-signal.ts): the switch, the corner's link, and that a piece of evidence
// plays once at a time. jsdom has no Worker and no Web Animations, so the flight itself is not played here: the
// feature then takes its still path (the corner lifts and settles), which is also the "reduce motion" path.
import { afterEach, describe, expect, it, vi } from "vitest";
import { FLIGHT_MS, LIFT_MS, mountEvidenceSignal, signalOn } from "./evidence-signal";

afterEach(() => vi.useRealTimers());

describe("signalOn", () => {
  it("signal=1 and signal=0 decide; otherwise it follows the defaults profile", () => {
    expect(signalOn("?signal=1", false)).toBe(true);
    expect(signalOn("?signal=0", true)).toBe(false);
    expect(signalOn("?sim=flooding-model", true)).toBe(true);
    expect(signalOn("?sim=flooding-model", false)).toBe(false);
  });
});

describe("mountEvidenceSignal", () => {
  it("is just over a second, with a lift of about a fifth of a second", () => {
    expect(FLIGHT_MS).toBeGreaterThan(1000);
    expect(FLIGHT_MS).toBeLessThanOrEqual(1250);
    expect(LIFT_MS).toBe(200);
  });

  it("puts a corner on the page that opens the simulation's summary in a new tab", () => {
    const s = mountEvidenceSignal("evolution-readiness");
    const a = document.querySelector<HTMLAnchorElement>('[data-testid="evidence-corner"]')!;
    expect(a.getAttribute("href")).toBe("./summary.html?sim=evolution-readiness");
    expect(a.target).toBe("_blank");
    expect(a.rel).toBe("noopener");
    expect(a.getAttribute("aria-label")).toBe("Open the learning summary in a new tab");
    expect(a.textContent).toBe("");
    s.dispose();
    expect(document.querySelector('[data-testid="evidence-corner"]')).toBeNull();
  });

  it("plays one at a time, keeps at most one waiting, and lifts the corner", () => {
    vi.useFakeTimers();
    const s = mountEvidenceSignal("flooding-model");
    const a = document.querySelector<HTMLElement>('[data-testid="evidence-corner"]')!;
    expect(s.fire()).toBe(true);
    expect(a.classList.contains("swallow")).toBe(true);
    expect(s.fire()).toBe(true);
    expect(s.fire()).toBe(false);
    expect(s.state()).toMatchObject({ fired: 1, flying: true });
    vi.advanceTimersByTime(750);
    expect(s.state().fired).toBe(2);
    vi.advanceTimersByTime(1500);
    expect(s.state()).toMatchObject({ fired: 2, flying: false });
    expect(a.classList.contains("swallow")).toBe(false);
    s.dispose();
  });
});
