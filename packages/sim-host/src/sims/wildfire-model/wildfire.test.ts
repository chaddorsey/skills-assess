// Plan 004, unit S7: wildfire's bridge readers. This file runs in node, with
// no `window`: the readers must load there, because the app's wildfire
// adapter imports them and node unit tests import the adapter.
import { describe, expect, it } from "vitest";
import type { GridInfo } from "@hazbot/contracts";
import type { LiveModel, Reach, ReachIn } from "../../bridge/reach-in";
import * as wildfire from "./index";
import { WILDFIRE_CAMERA_LIMITS, wildfireCamera, wildfireGraphRead, wildfireRegionLocator } from "./index";

// A ReachIn that answers only `model()`, from a small wildfire-shaped model.
function modelReach(model: Reach<LiveModel>): ReachIn {
  return { model: () => model } as unknown as ReachIn;
}

const grid: GridInfo = { gridWidth: 4, gridHeight: 3, planeWidth: 1, planeHeight: 0.75, ftToViewUnit: 1 / 4000 };
const cells = Array.from({ length: 12 }, (_, i) => ({ fireState: i === 5 || i === 6 ? 2 : 0, zoneIdx: i % 4 < 2 ? 0 : 1, elevation: i * 10 }));

describe("wildfire's readers load without a window", () => {
  it("are importable in node, and export the three adapter members", () => {
    expect(typeof globalThis.window).toBe("undefined");
    expect(Object.keys(wildfire).sort()).toEqual([
      "FIRE_STATE", "RUN_HOOK_FORMAT", "WILDFIRE_CAMERA_LIMITS", "deriveRegions", "packFloat64", "packRun", "packUint32",
      "readCellState", "readGraph", "regionsKey", "replayQuery", "toModelState", "toRunRead", "toRunRecord",
      "unpackFloat64", "unpackRun", "unpackUint32", "wildfireCamera", "wildfireGraphRead", "wildfireRegionLocator",
      "wildfireRunHook",
    ]);
    expect(typeof wildfireGraphRead.read).toBe("function");
    expect(typeof wildfireRegionLocator.key).toBe("function");
    expect(typeof wildfireRegionLocator.locate).toBe("function");
    expect(typeof wildfireCamera.camera).toBe("function");
  });

  it("the camera limits are upstream's (view-3d.tsx)", () => {
    expect(WILDFIRE_CAMERA_LIMITS).toStrictEqual({
      minDistance: 0.8, maxDistance: 5, minPolarAngle: 0, maxPolarAngle: Math.PI * 0.4,
      minAzimuthAngle: -Math.PI * 0.25, maxAzimuthAngle: Math.PI * 0.25,
    });
    expect(wildfireCamera.limits).toBe(WILDFIRE_CAMERA_LIMITS);
  });
});

describe("wildfire's region locator, through ReachIn.model()", () => {
  const sim = { cells, cellsStateFlag: 3, sparks: [{ x: 2500, y: 1500 }], townMarkers: [{ name: "Pinecrest", position: { x: 3999, y: 0 } }] };
  const reach = modelReach({ ok: true, value: { sim, grid, cellSize: 1000 } });

  it("reads the cell state as plain data, and derives the regions from it", () => {
    const state = wildfireRegionLocator.cellState!(reach)!;
    expect(state.fireState).toEqual([0, 0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 0]);
    expect(state.zoneIndex).toEqual([0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1]);
    expect(state.sparks).toEqual([{ x: 2, y: 1 }]);
    expect(state.towns).toEqual([{ name: "Pinecrest", x: 3, y: 0 }]);
    const regions = wildfireRegionLocator.locate(reach)!;
    expect(regions.map((r) => `${r.name}:${r.index}`)).toEqual(["burned:0", "zone:0", "zone:1", "spark:0", "town:0"]);
    expect(regions[0]!.cells).toEqual([{ x: 1, y: 1 }, { x: 2, y: 1 }]);
    expect(wildfireRegionLocator.key(reach)).toBe("3/4x3/2500,1500;|;3999,0");
  });

  it("not ready is null, never a throw", () => {
    const notReady = modelReach({ ok: false, reason: "data-not-ready" });
    expect(wildfireRegionLocator.key(notReady)).toBeNull();
    expect(wildfireRegionLocator.locate(notReady)).toBeNull();
    expect(wildfireRegionLocator.cellState!(notReady)).toBeNull();
  });
});
