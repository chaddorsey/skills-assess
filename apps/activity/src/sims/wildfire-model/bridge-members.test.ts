// @vitest-environment jsdom
// Plan 004, unit S7 (amendment 85: the presence assertions for the members S7
// attaches). Wildfire's adapter carries the bridge readers the page makes its
// bridge from: graphRead, camera, and the region locator on `regions`; its
// vocabulary is the contracts' object. jsdom only because `@hazbot/sim-host`'s
// root loads iframe-phone, which touches `window` when imported.
import { describe, expect, it } from "vitest";
import { WILDFIRE_VOCABULARY } from "@hazbot/contracts";
import { bridgeParts } from "@hazbot/sim-host";
import { wildfireCamera, wildfireGraphRead, wildfireRegionLocator } from "@hazbot/sim-host/sims/wildfire-model";
import { floodAdapter } from "../flooding-model/adapter";
import { wildfireAdapter } from "./adapter";
import { wildfireSurface } from "./layout";

describe("wildfire's adapter carries the members S7 attaches", () => {
  it("graphRead and camera are wildfire's sim-host readers", () => {
    expect(wildfireAdapter.graphRead).toBe(wildfireGraphRead);
    expect(wildfireAdapter.camera).toBe(wildfireCamera);
  });

  it("regions is still S6's object, now carrying the region locator beside standBeside", () => {
    expect(wildfireAdapter.regions).toBe(wildfireSurface.regions);
    expect(wildfireAdapter.regions?.standBeside).toEqual(["burned", "burning"]);
    expect(wildfireAdapter.regions?.key).toBe(wildfireRegionLocator.key);
    expect(wildfireAdapter.regions?.locate).toBe(wildfireRegionLocator.locate);
    expect(wildfireAdapter.regions?.cellState).toBe(wildfireRegionLocator.cellState);
  });

  it("the vocabulary is the contracts' object, and the interactive name is wildfire's", () => {
    expect(wildfireAdapter.vocabulary).toBe(WILDFIRE_VOCABULARY);
    expect(wildfireAdapter.interactiveName).toBe("Wildfire");
  });

  it("the bridge accepts wildfire's adapter as it is, and flood's with no readers", () => {
    const wildfire = bridgeParts(wildfireAdapter);
    expect(wildfire.anchors).toBe(WILDFIRE_VOCABULARY.anchors);
    expect(wildfire.graphRead).toBe(wildfireGraphRead);
    expect(wildfire.regions).toBe(wildfireSurface.regions);
    expect(wildfire.camera).toBe(wildfireCamera);
    // Plan 004 amendment 94(b): flood as S3 and S5 left it (no readers); S9
    // gives flood's own adapter readers and asserts them in
    // apps/activity/src/sims/flooding-model/surface.test.ts.
    const { graphRead: _g, regions: _r, camera: _c, scripts: _s, ...floodBeforeS9 } = floodAdapter;
    const flood = bridgeParts(floodBeforeS9);
    expect(flood).toMatchObject({ graphRead: null, regions: null, camera: null });
    expect(flood.anchors).toBe(floodBeforeS9.vocabulary.anchors);
  });
});
