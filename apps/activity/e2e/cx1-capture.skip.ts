// Plan 020, unit CX1: the ONE-OFF capture of the context slides' model pictures (docs/completion/020-CX1.md, "How the
// model pictures were captured"). NOT part of any run: the file name does not match `*.spec.ts`. Run once, from
// apps/activity, with a dev server on 5291 (`npx vite --port 5291 --strictPort`):
//   npx playwright test --config=cx1-capture.config.ts
// Each picture is the real Flood Explorer (public/sim/flooding-model, the build the app embeds), loaded on its own at
// one page's parameters from src/sims/flooding-model/pages.json (or open-page.json), in a 1280x800 window, and cut from
// the window as a JPEG (quality 80) into $CX1_OUT (default public/context/flood). Nothing of ours is on the page.
// A few pictures change one parameter (mapType) or press the simulation's own controls; each says which.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { test } from "../../../tools/e2e/fixtures";

const OUT = process.env.CX1_OUT ?? join(process.cwd(), "public/context/flood");
const PAGES = JSON.parse(readFileSync(join(process.cwd(), "src/sims/flooding-model/pages.json"), "utf8")) as { id: string; params: Record<string, string> }[];
const OPEN = JSON.parse(readFileSync(join(process.cwd(), "src/sims/flooding-model/open-page.json"), "utf8")) as { params: Record<string, string> };
const paramsOf = (id: string): Record<string, string> => (id === "open" ? OPEN.params : PAGES.find((p) => p.id === id)!.params);
const query = (p: Record<string, string>): string => Object.entries(p).map(([k, v]) => `${k}=${v}`).join("&");

// The regions of the 1280x800 window (measured in the simulation's own layout): its map canvas below the 22 px top
// bar, its right-hand panel (the tabs), and its bottom bar.
const MAP = { x: 0, y: 22, width: 640, height: 698 };
const WHOLE = { x: 0, y: 22, width: 1280, height: 698 };
const GRAPH = { x: 641, y: 70, width: 639, height: 650 };

async function load(page: Page, id: string, change: Record<string, string> = {}): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`/sim/flooding-model/index.html?${query({ ...paramsOf(id), ...change })}`);
  await page.waitForFunction(() => !!(window as unknown as { sim?: unknown }).sim, null, { timeout: 120_000 });
  // The terrain and its textures draw after the model exists.
  await page.waitForTimeout(12_000);
}
const shot = (page: Page, name: string, clip: { x: number; y: number; width: number; height: number }) =>
  page.screenshot({ path: join(OUT, name), clip, type: "jpeg", quality: 80 });

test.beforeAll(() => mkdirSync(OUT, { recursive: true }));

test("past map, topographic (a1p7 as it loads)", async ({ page }) => {
  await load(page, "a1p7");
  await shot(page, "model-past-topo.jpg", MAP);
});

test("past map, tilted 3D view (a1p7; one drag on the map, as a student tilts it)", async ({ page }) => {
  await load(page, "a1p7");
  await page.mouse.move(320, 420);
  await page.mouse.down();
  await page.mouse.move(320, 330, { steps: 15 });
  await page.mouse.up();
  await page.waitForTimeout(2_000);
  await shot(page, "model-past-3d.jpg", MAP);
});


// Plan 020, unit CX2 (the owner, 2026-12-09, on slide a2p1-4: "Maybe a screenshot of the model map at high flood
// stage?"): replaces CX1's graph picture (model-graph-after-run.jpg, deleted; its step is in git history at 9826b09).
// The past map at a2p1's parameters with startingWaterLevel=high; Amount of Rain set to Heavy and Storm Duration to
// Long by the simulation's own controls; Start; the flood area read from the simulation's own dataset
// (window.stores.floodAreaDataset.points, y in acres) every 200 ms, and the map cut the first time the area falls
// below its largest value so far: at the peak, within one reading. The areas are printed for SOURCES.md.
test("past map at high flood stage (a2p1 with startingWaterLevel=high; Heavy rain, Long storm, Start, cut at the peak)", async ({ page }) => {
  await load(page, "a2p1", { startingWaterLevel: "high" });
  await page.getByText("Heavy", { exact: true }).click();
  await page.locator('[class*="stormDurationSelect"] [class*="MuiInputBase-root"]').click();
  await page.getByRole("option", { name: "Long", exact: true }).click();
  await page.getByRole("button", { name: /Start/ }).click();
  await page.waitForFunction(() => {
    const w = window as unknown as { stores?: { floodAreaDataset?: { points?: ({ y: number } | null)[] } }; __peak?: { max: number; at: number } };
    const pts = (w.stores?.floodAreaDataset?.points ?? []).filter((p): p is { y: number } => p != null);
    if (!pts.length) return false;
    const now = pts[pts.length - 1]!.y;
    const peak = (w.__peak ??= { max: 0, at: 0 });
    if (now > peak.max) Object.assign(peak, { max: now, at: pts.length - 1 });
    return peak.max > 0 && now < peak.max;
  }, null, { timeout: 600_000, polling: 200 });
  await shot(page, "model-past-flood-peak.jpg", MAP);
  const read = await page.evaluate(() => {
    const w = window as unknown as { stores: { floodAreaDataset: { points: ({ y: number } | null)[] } }; sim: { timeInHours: number }; __peak: { max: number; at: number } };
    const pts = w.stores.floodAreaDataset.points.filter((p): p is { y: number } => p != null);
    return { peakAcres: w.__peak.max, atAcres: pts[pts.length - 1]!.y, timeInHours: w.sim.timeInHours, points: pts.length };
  });
  console.log(`model-past-flood-peak.jpg: ${JSON.stringify(read)}`);
});

test("past map with the three gauges' markers (a2p6 as it loads)", async ({ page }) => {
  await load(page, "a2p6");
  await shot(page, "model-gauges.jpg", MAP);
});

test("past map, street layer (a1p7 with mapType=street)", async ({ page }) => {
  await load(page, "a1p7", { mapType: "street" });
  await shot(page, "model-past-street.jpg", MAP);
});

test("present map, street layer (a4p5 as it loads)", async ({ page }) => {
  await load(page, "a4p5");
  await shot(page, "model-present-street.jpg", MAP);
});

test("present map, permeability layer with the simulation's own key (a3p4; the Maps tab pressed)", async ({ page }) => {
  await load(page, "a3p4");
  await page.getByRole("tab", { name: "Maps" }).click();
  await page.waitForTimeout(1_500);
  await shot(page, "model-present-permeability.jpg", WHOLE);
});


test("future map as it loads (a5p4, permeability layer)", async ({ page }) => {
  await load(page, "a5p4");
  await shot(page, "model-future-map.jpg", MAP);
});

test("future map, street layer (a5p5 as it loads)", async ({ page }) => {
  await load(page, "a5p5");
  await shot(page, "model-future-street.jpg", MAP);
});

// The small control pictures at twice the pixels, so they stay sharp on the slide.
test.describe("controls, at device scale 2", () => {
  test.use({ deviceScaleFactor: 2 });

  // Plan 020, unit AP2: the capture of model-rain-controls.jpg (a2p1, x282 y722 204x78) is removed with the picture (the
  // orchestrator's reading of the owner's round 2, 2026-12-09: Delete the "rain controls" picture; no slide had shown
  // it since CX2).

  test("the rain controls with Extreme and the Storm Duration list open, Very Long showing (a5p2)", async ({ page }) => {
    await load(page, "a5p2");
    await page.locator('[class*="stormDurationSelect"] [class*="MuiInputBase-root"]').click();
    await page.waitForTimeout(800);
    await shot(page, "model-extreme-controls.jpg", { x: 270, y: 560, width: 260, height: 240 });
  });

  test("the control panel (the open page as it loads)", async ({ page }) => {
    await load(page, "open");
    await shot(page, "model-controls.jpg", { x: 0, y: 722, width: 1280, height: 78 });
  });
});
