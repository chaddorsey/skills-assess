// Plan 004, unit S6: engine construction goes through the adapter. The URL
// asks for an engine by name; the page's simulation says which it has. A
// simulation with none (flood) refuses `engine=causal`, constructs nothing,
// mounts no thinking box, and the open inspector states it has no engine.
import { createRequire } from "node:module";
import { describe, expect, it, vi } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { chooseEngine, engineName, startEngine } from "./engine";

describe("which engine the page constructs (chooseEngine)", () => {
  it("reads the engine's name from the adapter's engine member", () => {
    expect(engineName(wildfireAdapter)).toBe("causal");
    expect(engineName(floodAdapter)).toBeNull();
    expect(engineName({ engine: {} })).toBeNull();
    expect(engineName({ engine: { name: "" } })).toBeNull();
  });

  it("with no engine parameter, is off for every simulation", () => {
    expect(chooseEngine("", wildfireAdapter)).toEqual({ kind: "off" });
    expect(chooseEngine("?sim=flooding-model", floodAdapter)).toEqual({ kind: "off" });
  });

  it("wildfire with engine=causal: on, as before", () => {
    expect(chooseEngine("?engine=causal", wildfireAdapter)).toEqual({ kind: "on", name: "causal" });
  });

  it("an engine-less simulation refuses engine=causal, naming the simulation", () => {
    expect(chooseEngine("?sim=flooding-model&engine=causal", floodAdapter)).toEqual({
      kind: "refused",
      asked: "causal",
      reason: 'engine=causal is refused: the simulation "flooding-model" has no engine',
    });
  });

  it("an engine the simulation does not have is refused (wildfire: it was already off)", () => {
    const c = chooseEngine("?engine=other", wildfireAdapter);
    expect(c.kind).toBe("refused");
    if (c.kind === "refused") expect(c.reason).toContain('has the engine "causal" only');
  });
});

describe("startEngine: refused or off constructs nothing", () => {
  const mounts = () => ({ thinking: vi.fn(), engine: vi.fn(() => "the engine") });

  it("engine=causal with no engine: no thinking box, no engine, the reason on the debug handle", () => {
    const m = mounts();
    const debug: Record<string, unknown> = {};
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const engine = startEngine(chooseEngine("?engine=causal", floodAdapter), { debug: debug as never }, m);
      expect(engine).toBeNull();
      expect(m.thinking).not.toHaveBeenCalled();
      expect(m.engine).not.toHaveBeenCalled();
      expect(debug.engineRefused).toBe('engine=causal is refused: the simulation "flooding-model" has no engine');
      expect(warn).toHaveBeenCalledWith(debug.engineRefused);
    } finally {
      warn.mockRestore();
    }
  });

  it("off: nothing mounted, nothing said", () => {
    const m = mounts();
    const debug: Record<string, unknown> = {};
    expect(startEngine(chooseEngine("", wildfireAdapter), { debug: debug as never }, m)).toBeNull();
    expect(m.thinking).not.toHaveBeenCalled();
    expect(m.engine).not.toHaveBeenCalled();
    expect(debug).toEqual({});
  });

  it("on: the thinking box, then the engine", () => {
    const order: string[] = [];
    const engine = startEngine(chooseEngine("?engine=causal", wildfireAdapter), { debug: {} as never }, {
      thinking: () => void order.push("thinking"),
      engine: () => (order.push("engine"), "the engine"),
    });
    expect(engine).toBe("the engine");
    expect(order).toEqual(["thinking", "engine"]);
  });
});

// The open inspector shows the refusal: its header states that the page's
// simulation has no engine (S4's wording in features/inspector/mount.ts),
// and offers no engine tab.
describe("the inspector on an engine-less simulation", () => {
  it("states that the simulation has no engine, and offers no Learner, Policy or Ladder tab", async () => {
    // jsdom ships no types; only its window is used here.
    const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
      JSDOM: new (html: string, options: { url: string }) => { window: Window & typeof globalThis };
    };
    const { window } = new JSDOM("<!doctype html><head></head><body></body>", {
      url: "http://localhost/?sim=flooding-model&engine=causal&inspect=1",
    });
    const g = globalThis as Record<string, unknown>;
    const names = ["window", "document", "sessionStorage", "localStorage", "Event", "HTMLElement", "Node"] as const;
    const before = names.map((n) => [n, g[n]] as const);
    for (const n of names) g[n] = (window as unknown as Record<string, unknown>)[n];
    try {
      const { mountInspector } = await import("./inspector/mount");
      const entries: EvidenceEntry[] = [];
      const inspector = mountInspector({
        record: { entries: () => entries, subscribe: () => () => {}, sessionId: "test-session" },
        engine: null,
        sim: "flooding-model",
      });
      try {
        const text = window.document.body.textContent ?? "";
        expect(text).toContain("no engine for this simulation");
        const tab = (id: string) => window.document.querySelector<HTMLButtonElement>(`[data-testid='inspector-tab-${id}']`);
        for (const id of ["record", "runs"]) expect(tab(id)?.hidden, id).toBe(false);
        for (const id of ["learner", "policy", "ladder"]) expect(tab(id)?.hidden, id).toBe(true);
      } finally {
        inspector.dispose();
      }
    } finally {
      for (const [n, v] of before) g[n] = v;
    }
  });
});
