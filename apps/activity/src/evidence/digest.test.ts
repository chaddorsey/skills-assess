// Plan 005, unit V7 (K11): the digest of a run's model state.
import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import type { RunModelState } from "@hazbot/contracts";
import { toModelState } from "@hazbot/sim-host/sims/wildfire-model";
import { browserEngine, digestOf, modelStateBytes, sameEngine } from "./digest";

const state: RunModelState = {
  time: 2160.5,
  gridWidth: 3,
  gridHeight: 2,
  fireState: [0, 1, 2, 2, 0, 0],
  survivors: [3],
  burnedCellsInZone: { 0: 3 },
  wind: { speed: 4, direction: 90 },
};

describe("the digest (K11)", () => {
  it("is SHA-256 over the fixed encoding, as 64 hex digits", async () => {
    const d = await digestOf(state);
    expect(d).toMatch(/^[0-9a-f]{64}$/);
    expect(d).toBe(createHash("sha256").update(modelStateBytes(state)).digest("hex"));
    expect(await digestOf(state)).toBe(d);
  });

  it("encodes the burn map one byte per cell with survivors marked, and every number as the model's float", () => {
    const bytes = modelStateBytes(state);
    const tag = "hazbot-model-state/1".length;
    expect(new TextDecoder().decode(bytes.subarray(0, tag))).toBe("hazbot-model-state/1");
    const view = new DataView(bytes.buffer);
    expect(view.getFloat64(tag, true)).toBe(2160.5);
    expect([...bytes.subarray(tag + 16, tag + 22)]).toEqual([0, 1, 2, 2 + 4, 0, 0]);
  });

  it("changes with each part of the model state", async () => {
    const d = await digestOf(state);
    const changed: RunModelState[] = [
      { ...state, time: 2160.5000000000005 },
      { ...state, fireState: [0, 1, 2, 2, 1, 0] },
      { ...state, survivors: [] },
      { ...state, survivors: [2, 3] },
      { ...state, burnedCellsInZone: { 0: 4 } },
      { ...state, burnedCellsInZone: { 1: 3 } },
      { ...state, wind: { speed: 4.000000000000001, direction: 90 } },
      { ...state, wind: { speed: 4, direction: 91 } },
      { ...state, gridWidth: 2, gridHeight: 3 },
    ];
    for (const c of changed) expect(await digestOf(c), JSON.stringify(c)).not.toBe(d);
  });

  it("does not depend on the order of zones, or on a zone recorded with nothing burned", async () => {
    const a = { ...state, burnedCellsInZone: { 0: 3, 1: 2 } };
    const b = { ...state, burnedCellsInZone: { 1: 2, 0: 3, 2: 0 } };
    expect(await digestOf(b)).toBe(await digestOf(a));
  });

  it("is the same with the graph open and closed: view fields never reach it (sim-host's reader drops them)", async () => {
    const open = toModelState({ ...state, graphOpen: true, chartSamples: [[1, 3]], speedIndex: 0, showVegetationKey: true, endReason: "ByItself" })!;
    const closed = toModelState({ ...state, graphOpen: false, chartSamples: [], speedIndex: 2 })!;
    expect(await digestOf(open)).toBe(await digestOf(closed));
    expect(await digestOf(open)).toBe(await digestOf(state));
  });

  it("refuses a state that is not one", () => {
    expect(() => modelStateBytes({ ...state, fireState: [0, 1] })).toThrow(/burn map/);
    expect(() => modelStateBytes({ ...state, survivors: [6] })).toThrow(/survivor/);
    expect(() => modelStateBytes({ ...state, fireState: [0, 1, 2, 7, 0, 0] })).toThrow(/fire state/);
  });
});

describe("the browser engine (K11)", () => {
  it("names the family and major version", () => {
    const chrome = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.6778.33 Safari/537.36";
    expect(browserEngine(chrome)).toEqual({ family: "chromium", major: 131 });
    expect(browserEngine("Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0")).toEqual({ family: "gecko", major: 133 });
    expect(browserEngine("Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15")).toEqual({ family: "webkit", major: 18 });
    expect(browserEngine("curl/8")).toEqual({ family: "unknown", major: 0 });
  });

  it("two checks are on the same engine only when family and major agree and are known", () => {
    expect(sameEngine({ family: "chromium", major: 131 }, { family: "chromium", major: 131 })).toBe(true);
    expect(sameEngine({ family: "chromium", major: 131 }, { family: "chromium", major: 132 })).toBe(false);
    expect(sameEngine({ family: "unknown", major: 0 }, { family: "unknown", major: 0 })).toBe(false);
  });
});
