// The tripwire for a moved upstream pin (plan Unit 8). At rung 1's REAL URL on
// the real surface, everything the bridge relies on in the simulation must be
// there: the globals of our three patches, the model fields the bridge
// reads, all ten anchor test ids, and the three extra anchors (Unit E1). Each check names what it looked for, so
// a failure says what is missing. One page load.
//
// The three Setup-panel ids exist only while the Setup panel is open at the
// right sub-panel (upstream `src/hazbot/wildfire/anchor-testids.ts`,
// `src/components/terrain-panel.tsx`), so the panel is opened through the
// simulation's own Setup button, stepped with its own Next button, and closed
// with its own cancel button.
import type { Frame, Page } from "@playwright/test";
import { ANCHOR_IDS, EXTRA_ANCHOR_IDS, type AnchorId } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';

const simFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes("/sim/wildfire-model/index.html"));
  if (!frame) throw new Error("simulation frame not found");
  return frame;
};

const anchor = (page: Page, id: string): Promise<{ found: boolean; rect?: { x: number; y: number; width: number; height: number } }> =>
  page.evaluate((testId) => (window as any).__hazbot.bridge.anchorRect(testId), id);

// Where each anchor must exist. Rung 1 fixes the zone count, so Setup opens on
// its zone sub-panel (step 1) and Next leads to the wind sub-panel (step 2).
const BOTTOM_BAR: AnchorId[] = [
  "restart-button", "clear-all-button", "terrain-button", "spark-button", "start-button", "fireline-button", "helitack-button",
];
const SETUP_FIRST: AnchorId[] = ["terrain-panel-container", "terrain-next"];
const SETUP_WIND: AnchorId[] = ["terrain-panel-container", "terrain-wind"];

test("upstream contract: patch globals, model fields and all ten anchor test ids exist at rung 1's URL", async ({ page }) => {
  await page.goto("/");
  const sim = page.frameLocator(SIM);

  // Rung 1's real URL (no hazbotRules, K5).
  const src = (await page.locator(SIM).getAttribute("src"))!;
  expect(src, "iframe src is rung 1's URL").toMatch(/^\/sim\/wildfire-model\/index\.html\?preset=plainsTwoZone&/);
  expect(src, "iframe src carries no hazbotRules").not.toContain("hazbotRules");

  await expect(sim.locator('[data-testid="start-button"]'), "simulation booted (start-button visible)").toBeVisible({ timeout: 120_000 });
  await expect
    .poll(() => page.evaluate(() => (window as any).__hazbot.bridge.status()), { timeout: 60_000, message: "bridge.status() becomes ready" })
    .toMatchObject({ ready: true, reason: null });

  // ---- the globals and model fields, read directly in the frame ----
  const facts = await simFrame(page).evaluate(() => {
    const w = window as any;
    const type = (v: unknown): string => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);
    const cell = w.sim?.cells?.[0];
    return {
      "window.sim": type(w.sim),
      "window.hazbotCamera": type(w.hazbotCamera),
      "window.hazbotCamera.position.set": type(w.hazbotCamera?.position?.set),
      "window.hazbotCamera.up.z": type(w.hazbotCamera?.up?.z),
      "window.hazbotCamera.updateMatrixWorld": type(w.hazbotCamera?.updateMatrixWorld),
      "window.hazbotCamera.projectionMatrix.elements.length": w.hazbotCamera?.projectionMatrix?.elements?.length ?? null,
      "window.hazbotCamera.matrixWorldInverse.elements.length": w.hazbotCamera?.matrixWorldInverse?.elements?.length ?? null,
      "window.hazbotCameraControls": type(w.hazbotCameraControls),
      "window.hazbotCameraControls.target.set": type(w.hazbotCameraControls?.target?.set),
      "window.hazbotCameraControls.update": type(w.hazbotCameraControls?.update),
      "window.hazbotCameraControls.minDistance": type(w.hazbotCameraControls?.minDistance),
      "window.hazbotCameraControls.maxDistance": type(w.hazbotCameraControls?.maxDistance),
      "window.hazbotCameraControls.maxPolarAngle": type(w.hazbotCameraControls?.maxPolarAngle),
      "window.hazbotHighlight": type(w.hazbotHighlight),
      "window.hazbotHighlight.set": type(w.hazbotHighlight?.set),
      "window.hazbotHighlight.clear": type(w.hazbotHighlight?.clear),
      "window.hazbotHighlight.get": type(w.hazbotHighlight?.get),
      // Patch 0003 (plan Unit E1).
      "window.hazbotGraph": type(w.hazbotGraph),
      "window.hazbotGraph.get": type(w.hazbotGraph?.get),
      "window.hazbotGraph.highlight": type(w.hazbotGraph?.highlight),
      "window.debugCamera": type(w.debugCamera),
      "sim.dataReady": type(w.sim?.dataReady),
      "sim.simulationStarted": type(w.sim?.simulationStarted),
      "sim.simulationRunning": type(w.sim?.simulationRunning),
      "sim.simulationEnded": type(w.sim?.simulationEnded),
      "sim.cellsStateFlag": type(w.sim?.cellsStateFlag),
      "sim.gridWidth": type(w.sim?.gridWidth),
      "sim.gridHeight": type(w.sim?.gridHeight),
      "sim.config.modelWidth": type(w.sim?.config?.modelWidth),
      "sim.config.modelHeight": type(w.sim?.config?.modelHeight),
      "sim.config.cellSize": type(w.sim?.config?.cellSize),
      "sim.sparks": type(w.sim?.sparks),
      "sim.townMarkers": type(w.sim?.townMarkers),
      "sim.cells": type(w.sim?.cells),
      "sim.cells.length == gridWidth*gridHeight": w.sim?.cells?.length === w.sim?.gridWidth * w.sim?.gridHeight,
      "sim.cells[0].fireState": type(cell?.fireState),
      "sim.cells[0].zoneIdx": type(cell?.zoneIdx),
      "sim.cells[0].elevation": type(cell?.elevation),
      "sim.cells[0].x": type(cell?.x),
      "sim.cells[0].y": type(cell?.y),
      // The document holds other canvases too; the terrain's is the one three.js marks.
      "three.js canvas count (canvas[data-engine^=three.js])": document.querySelectorAll('canvas[data-engine^="three.js"]').length,
      "canvases (informational)": Array.from(document.querySelectorAll("canvas"), (c) =>
        `${c.getAttribute("data-engine") ?? "no data-engine"} ${c.width}x${c.height} in .${(c.parentElement?.className ?? "").toString().slice(0, 40)}`).join(" | "),
    };
  });
  const EXPECTED: Record<string, unknown> = {
    "window.sim": "object",
    "window.hazbotCamera": "object",
    "window.hazbotCamera.position.set": "function",
    "window.hazbotCamera.up.z": "number",
    "window.hazbotCamera.updateMatrixWorld": "function",
    "window.hazbotCamera.projectionMatrix.elements.length": 16,
    "window.hazbotCamera.matrixWorldInverse.elements.length": 16,
    "window.hazbotCameraControls": "object",
    "window.hazbotCameraControls.target.set": "function",
    "window.hazbotCameraControls.update": "function",
    "window.hazbotCameraControls.minDistance": "number",
    "window.hazbotCameraControls.maxDistance": "number",
    "window.hazbotCameraControls.maxPolarAngle": "number",
    "window.hazbotHighlight": "object",
    "window.hazbotHighlight.set": "function",
    "window.hazbotHighlight.clear": "function",
    "window.hazbotHighlight.get": "function",
    "window.hazbotGraph": "object",
    "window.hazbotGraph.get": "function",
    "window.hazbotGraph.highlight": "function",
    // The debug camera must NOT be on: it would mean `cameraSettings` (a debug panel, panning).
    "window.debugCamera": "undefined",
    "sim.dataReady": "boolean",
    "sim.simulationStarted": "boolean",
    "sim.simulationRunning": "boolean",
    "sim.simulationEnded": "boolean",
    "sim.cellsStateFlag": "number",
    "sim.gridWidth": "number",
    "sim.gridHeight": "number",
    "sim.config.modelWidth": "number",
    "sim.config.modelHeight": "number",
    "sim.config.cellSize": "number",
    "sim.sparks": "array",
    "sim.townMarkers": "array",
    "sim.cells": "array",
    "sim.cells.length == gridWidth*gridHeight": true,
    "sim.cells[0].fireState": "number",
    "sim.cells[0].zoneIdx": "number",
    "sim.cells[0].elevation": "number",
    "sim.cells[0].x": "number",
    "sim.cells[0].y": "number",
    "three.js canvas count (canvas[data-engine^=three.js])": 1,
  };
  console.log("canvases", facts["canvases (informational)"]);
  // One assertion per fact, so the failure message names the missing thing.
  for (const [name, expected] of Object.entries(EXPECTED)) {
    expect.soft(facts[name as keyof typeof facts], `upstream contract: ${name}`).toBe(expected);
  }

  // ---- the same things through the bridge ----
  const viaBridge = await page.evaluate(() => {
    const b = (window as any).__hazbot.bridge;
    const state = b.readCellState();
    return {
      status: b.status(),
      grid: state?.grid ?? null,
      cells: state ? { fireState: state.fireState.length, zoneIndex: state.zoneIndex.length, elevation: state.elevation.length } : null,
      cellsStateFlag: state?.cellsStateFlag ?? null,
      camera: b.camera.readCamera(),
      limits: b.camera.limits(),
      highlight: b.highlight.getHighlight(),
    };
  });
  expect.soft(viaBridge.status.sim, "bridge.status().sim").toMatchObject({
    dataReady: true, simulationStarted: false, simulationRunning: false, simulationEnded: false,
    hasCamera: true, hasControls: true, hasHighlight: true,
  });
  expect.soft(viaBridge.grid, "bridge grid for rung 1").toEqual({
    gridWidth: 240, gridHeight: 160, planeWidth: 1, planeHeight: 80000 / 120000, ftToViewUnit: 1 / 120000,
  });
  expect.soft(viaBridge.cells, "bridge cell arrays").toEqual({ fireState: 38400, zoneIndex: 38400, elevation: 38400 });
  expect.soft(typeof viaBridge.cellsStateFlag, "bridge cellsStateFlag type").toBe("number");
  expect.soft(viaBridge.camera?.projectionMatrix?.length, "bridge camera projectionMatrix length").toBe(16);
  expect.soft(viaBridge.camera?.matrixWorldInverse?.length, "bridge camera matrixWorldInverse length").toBe(16);
  expect.soft(viaBridge.camera?.up, "bridge camera up").toEqual([0, 0, 1]);
  // Upstream's OrbitControls limits (view-3d.tsx), which camera.ts documents.
  expect.soft(viaBridge.limits, "upstream camera limits").toEqual({
    minDistance: 0.8, maxDistance: 5, minPolarAngle: 0, maxPolarAngle: Math.PI * 0.4,
    minAzimuthAngle: -Math.PI * 0.25, maxAzimuthAngle: Math.PI * 0.25,
  });
  expect.soft(viaBridge.highlight, "bridge highlight state at start").toEqual({ count: 0, color: null });

  // ---- the ten anchor test ids ----
  const seen = new Set<string>();
  const expectAnchors = async (ids: readonly AnchorId[], where: string): Promise<void> => {
    for (const id of ids) {
      await expect.soft(sim.locator(`[data-testid="${id}"]`), `anchor test id "${id}" exists ${where}`).toHaveCount(1);
      const found = await anchor(page, id);
      expect.soft(found.found, `bridge.anchorRect("${id}") found ${where}`).toBe(true);
      if (found.found) {
        expect.soft(found.rect!.width, `bridge.anchorRect("${id}") width ${where}`).toBeGreaterThan(0);
        expect.soft(found.rect!.height, `bridge.anchorRect("${id}") height ${where}`).toBeGreaterThan(0);
      }
      seen.add(id);
    }
  };
  const expectAbsent = async (ids: readonly AnchorId[], where: string): Promise<void> => {
    for (const id of ids) {
      await expect.soft(sim.locator(`[data-testid="${id}"]`), `anchor test id "${id}" absent ${where}`).toHaveCount(0);
      expect.soft(await anchor(page, id), `bridge.anchorRect("${id}") ${where}`).toEqual({ found: false, testId: id });
    }
  };

  // Setup closed: the seven bottom-bar controls, and none of the Setup ids.
  await expectAnchors(BOTTOM_BAR, "with Setup closed");
  await expectAbsent(["terrain-panel-container", "terrain-next", "terrain-wind"], "with Setup closed");
  // Fire line and Helitack are rendered but disabled on rung 1.
  await expect.soft(sim.locator('[data-testid="fireline-button"]'), "fireline-button is disabled on rung 1").toBeDisabled();
  await expect.soft(sim.locator('[data-testid="helitack-button"]'), "helitack-button is disabled on rung 1").toBeDisabled();

  // Open Setup through the simulation's own button: the zone sub-panel.
  await sim.locator('[data-testid="terrain-button"]').click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]'), "Setup panel opens from terrain-button").toHaveCount(1);
  await expectAnchors(SETUP_FIRST, "on Setup's zone sub-panel");
  await expectAbsent(["terrain-wind"], "on Setup's zone sub-panel");

  // Its own Next button: the wind sub-panel.
  await sim.locator('[data-testid="terrain-next"]').click();
  await expect(sim.locator('[data-testid="terrain-wind"]'), "terrain-next leads to the wind sub-panel").toHaveCount(1);
  await expectAnchors(SETUP_WIND, "on Setup's wind sub-panel");

  // Close without applying, through the panel's own cancel button.
  await sim.locator('[data-testid="terrain-cancel"]').click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]'), "Setup panel closes from terrain-cancel").toHaveCount(0);

  // The extra anchors (plan KE3, Unit E1): the graph panel, its tab, and the
  // vegetation key's switch, with Setup closed.
  for (const id of EXTRA_ANCHOR_IDS) {
    await expect.soft(sim.locator(`[data-testid="${id}"]`), `extra anchor test id "${id}" exists`).toHaveCount(1);
    const found = await anchor(page, id);
    expect.soft(found.found, `bridge.anchorRect("${id}") found`).toBe(true);
    if (found.found) {
      expect.soft(found.rect!.width, `bridge.anchorRect("${id}") width`).toBeGreaterThan(0);
      expect.soft(found.rect!.height, `bridge.anchorRect("${id}") height`).toBeGreaterThan(0);
    }
  }
  expect([...EXTRA_ANCHOR_IDS].sort(), "the three extra anchors").toEqual(["right-panel", "right-panel-tab", "vegetation-key-switch"]);
  // The graph through the bridge: closed at start; reading it presses nothing.
  expect.soft(await page.evaluate(() => (window as any).__hazbot.bridge.graph.read()?.open), "bridge.graph.read().open at start").toBe(false);
  // Unit E11 (plan amendment 58): the graph's range control. Upstream gives it
  // no test id and no role (a bare div, src/charts/components/line-chart-controls.tsx);
  // the bridge finds it as the one element inside the graph panel, under
  // upstream's #line-chart-controls, whose whole text is "Show All Data" or
  // "Show Recent Data". At start it offers to show all (the recent view is on).
  await expect.soft(
    sim.locator('[data-testid="right-panel"] #line-chart-controls').getByText("Show All Data", { exact: true }),
    "the graph's Show All Data control exists inside the graph panel",
  ).toHaveCount(1);
  const rangeControl = await page.evaluate(() => (window as any).__hazbot.bridge.graph.range());
  expect.soft(rangeControl?.range, "bridge.graph.range().range at start").toBe("recent");
  expect.soft(rangeControl?.rect?.width ?? 0, "bridge.graph.range() has a box").toBeGreaterThan(0);

  // Every id in the contract was checked somewhere above.
  expect([...seen].sort(), "all ten ANCHOR_IDS were checked").toEqual([...ANCHOR_IDS].sort());
  expect(ANCHOR_IDS.length).toBe(10);

  // Nothing above changed the model.
  expect(await simFrame(page).evaluate(() => ({ started: (window as any).sim.simulationStarted, sparks: (window as any).sim.sparks.length })))
    .toEqual({ started: false, sparks: 0 });
});
