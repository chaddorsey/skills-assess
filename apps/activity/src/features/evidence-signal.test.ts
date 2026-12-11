// @vitest-environment jsdom
// The evidence signal's page side (./evidence-signal.ts): the switch, the corner's link, and that a piece of evidence
// plays once at a time. jsdom has no Worker and no Web Animations, so the flight itself is not played here: the
// feature then takes its still path (the corner lifts and settles), which is also the "reduce motion" path.
import { afterEach, describe, expect, it, vi } from "vitest";
import { FLIGHT_MS, LIFT_MS, mountEvidenceSignal, signalOn } from "./evidence-signal";
import { evidencePrefix } from "../evidence/store";
import { useUser } from "../users/seam";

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

// Plan 029, unit DU1 (added by plan 025 unit SB-I): with demo users on, the signal reads the current user's record
// storage (users/seam.ts userRecordStorage), as reporting/summary/main.ts does; without a user, window.localStorage.
describe("the record the signal reads (plan 029 DU1)", () => {
  const posted: { sim: string; entries: { seq: number; note?: string }[] }[] = [];
  class FakeWorker {
    onmessage: ((e: MessageEvent) => void) | null = null;
    postMessage(m: (typeof posted)[number]): void {
      posted.push(m);
    }
    addEventListener(): void {}
    terminate(): void {}
  }
  const memoryStorage = (): Storage => {
    const m = new Map<string, string>();
    return {
      get length() {
        return m.size;
      },
      key: (i: number) => [...m.keys()][i] ?? null,
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, String(v)),
      removeItem: (k: string) => void m.delete(k),
      clear: () => m.clear(),
    };
  };
  const SIM = "flooding-model";
  afterEach(() => {
    useUser(null);
    vi.unstubAllGlobals();
    posted.length = 0;
    for (const k of Object.keys(localStorage)) if (k.startsWith(evidencePrefix(SIM))) localStorage.removeItem(k);
  });

  it("without a user: window.localStorage, as before; with one: that user's record storage", () => {
    vi.stubGlobal("Worker", FakeWorker);
    localStorage.setItem(`${evidencePrefix(SIM)}00000001`, JSON.stringify({ seq: 1, note: "browser" }));
    const off = mountEvidenceSignal(SIM);
    expect(posted.map((m) => m.entries.map((e) => e.note))).toEqual([["browser"]]);
    off.dispose();

    posted.length = 0;
    const mine = memoryStorage();
    mine.setItem(`${evidencePrefix(SIM)}00000001`, JSON.stringify({ seq: 1, note: "user" }));
    useUser({ id: "demo" as never, record: () => null as never, content: () => null as never, marks: () => null, tabMarks: () => null, recordStorage: () => mine });
    const on = mountEvidenceSignal(SIM);
    expect(posted.map((m) => m.entries.map((e) => e.note))).toEqual([["user"]]);
    on.dispose();
  });

  // Plan 029, unit DU4 (DU-D13; SB-I finding F3): a new test, no existing one edited.
  it("the corner opens the CURRENT user's summary (sim and user); without a user the address is as before", () => {
    vi.stubGlobal("Worker", FakeWorker);
    const href = (): string => document.querySelector('[data-testid="evidence-corner"]')!.getAttribute("href")!;
    const off = mountEvidenceSignal(SIM);
    expect(href()).toBe("./summary.html?sim=flooding-model");
    off.dispose();
    useUser({ id: "quiet-otter-lamp-42" as never, record: () => null as never, content: () => null as never, marks: () => null, tabMarks: () => null, recordStorage: () => memoryStorage() });
    const on = mountEvidenceSignal(SIM);
    expect(href()).toBe("./summary.html?sim=flooding-model&user=quiet-otter-lamp-42");
    const a = document.querySelector<HTMLAnchorElement>('[data-testid="evidence-corner"]')!;
    expect([a.target, a.rel]).toEqual(["_blank", "noopener"]);
    on.dispose();
  });

  it("a user whose backing gives no record storage (a shared backing): window.localStorage", () => {
    vi.stubGlobal("Worker", FakeWorker);
    localStorage.setItem(`${evidencePrefix(SIM)}00000001`, JSON.stringify({ seq: 1, note: "browser" }));
    useUser({ id: "demo" as never, record: () => null as never, content: () => null as never, marks: () => null, tabMarks: () => null, recordStorage: () => null });
    const s = mountEvidenceSignal(SIM);
    expect(posted.map((m) => m.entries.map((e) => e.note))).toEqual([["browser"]]);
    s.dispose();
  });
});
