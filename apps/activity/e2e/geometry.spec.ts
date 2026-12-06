// Unit 8 end-to-end geometry, through the bridge on the debug handle
// (`window.__hazbot.bridge`), on the real surface at rung 1. One page load.
//
// The projection check is the walking skeleton's probe 3: press the
// simulation's Spark button, click the page pixel a cell projects to, read
// back the cell the spark landed on (through the bridge). It is made for
// cells (60,40), (20,20) and (100,70) BEFORE and AFTER the camera is orbited.
// Rung 1 allows two sparks, so each placement is undone with the simulation's
// own Clear All button instead of a page reload (a load costs about a minute).
//
// Also here: an anchor rectangle against Playwright's own; camera pose write
// and restore; `inert` blocking that survives the element being replaced.
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const CELLS = [{ x: 60, y: 40 }, { x: 20, y: 20 }, { x: 100, y: 70 }] as const;
const TOLERANCE_CELLS = 2;

interface Cell { x: number; y: number }
interface Projected { x: number; y: number; visible: boolean }
interface Pose { position: number[]; target: number[]; up: number[] }

const simFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes("/sim/wildfire-model/index.html"));
  if (!frame) throw new Error("simulation frame not found");
  return frame;
};

// Calls window.__hazbot.bridge.<path>(...args) on the host page.
const bridge = <T>(page: Page, path: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(
    ([p, a]) => {
      let owner: any = (window as any).__hazbot;
      let fn: any = owner.bridge;
      for (const key of (p as string).split(".")) {
        owner = fn;
        fn = fn[key];
      }
      return fn.apply(owner, a as unknown[]);
    },
    [path, args] as const,
  ) as Promise<T>;

const frames = (page: Page, count: number): Promise<void> =>
  simFrame(page).evaluate(
    (n) =>
      new Promise<void>((resolve) => {
        const step = (left: number): void => {
          if (left <= 0) resolve();
          else requestAnimationFrame(() => step(left - 1));
        };
        step(n);
      }),
    count,
  );

const maxAbsDiff = (a: readonly number[], b: readonly number[]): number =>
  Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));
const poseError = (a: Pose, b: Pose): number => Math.max(maxAbsDiff(a.position, b.position), maxAbsDiff(a.target, b.target));

// The camera fitter settles over the first frames after load: wait until a
// projection stops moving before trusting it.
async function projectionSettled(page: Page): Promise<void> {
  let last = "";
  await expect
    .poll(
      async () => {
        const p = await bridge<Projected | null>(page, "projectCell", CELLS[0]);
        const now = p ? `${p.x.toFixed(2)},${p.y.toFixed(2)}` : "not ready";
        const stable = p !== null && now === last;
        last = now;
        return stable;
      },
      { timeout: 30_000, intervals: [500], message: "projection of (60,40) stops moving" },
    )
    .toBe(true);
}

const sparkCells = async (page: Page): Promise<Cell[]> => (await bridge<{ sparks: Cell[] } | null>(page, "readCellState"))?.sparks ?? [];

// Probe 3 for one cell: Spark, click the projected pixel, read the spark back.
// Leaves the simulation with no sparks (Clear All).
async function sparkCheck(page: Page, cell: Cell, label: string) {
  const sim = page.frameLocator(SIM);
  expect(await sparkCells(page), `${label}: no sparks before placing`).toEqual([]);
  const pixel = (await bridge<Projected | null>(page, "projectCell", cell))!;
  expect(pixel, `${label}: cell (${cell.x},${cell.y}) projects`).not.toBeNull();
  expect(pixel.visible, `${label}: cell (${cell.x},${cell.y}) is visible on the canvas`).toBe(true);
  // The pixel must be bare terrain: the canvas, not a label or the bottom bar.
  const frameBox = (await page.locator(SIM).boundingBox())!;
  const hit = await simFrame(page).evaluate(
    ([x, y]) => document.elementFromPoint(x!, y!)?.tagName ?? null,
    [pixel.x - frameBox.x, pixel.y - frameBox.y],
  );
  expect(hit, `${label}: the simulation's canvas is what sits at the projected pixel`).toBe("CANVAS");

  await sim.locator('[data-testid="spark-button"]').click();
  // Spark-placement mode is on once the simulation disables its own Spark
  // button (upstream bottom-bar.tsx: disabled while `ui.interaction` is
  // PlaceSpark). Clicking the terrain before that render lands places nothing.
  await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
  await clickAsStudent(page, pixel.x, pixel.y);
  await expect.poll(async () => (await sparkCells(page)).length, { timeout: 10_000, message: `${label}: a spark is placed` }).toBe(1);
  const spark = (await sparkCells(page))[0]!;
  const error = { dx: spark.x - cell.x, dy: spark.y - cell.y };

  // Undo with the simulation's own Clear All; wait for its data to be ready again.
  await sim.locator('[data-testid="clear-all-button"]').click();
  await expect
    .poll(async () => ((await bridge<boolean>(page, "ready")) ? (await sparkCells(page)).length : -1), { timeout: 30_000, message: `${label}: Clear All removes the spark` })
    .toBe(0);
  return { cell, pixel: { x: +pixel.x.toFixed(2), y: +pixel.y.toFixed(2) }, spark, error };
}

test("bridge geometry: anchors, projection before and after an orbit, pose restore, blocking", async ({ page }) => {
  await page.goto("/");
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 120_000 });
  await expect.poll(() => bridge<boolean>(page, "ready"), { timeout: 60_000, message: "bridge.ready()" }).toBe(true);
  await projectionSettled(page);
  const evidence: Record<string, unknown> = {};

  // ---- anchorRect against Playwright's own rectangle ----
  const ours = await bridge<{ found: boolean; testId: string; rect: { x: number; y: number; width: number; height: number } }>(page, "anchorRect", "start-button");
  const theirs = (await sim.locator('[data-testid="start-button"]').boundingBox())!;
  expect(ours.found).toBe(true);
  expect(ours.testId).toBe("start-button");
  for (const key of ["x", "y", "width", "height"] as const) {
    expect(Math.abs(ours.rect[key] - theirs[key]), `start-button ${key}: bridge ${ours.rect[key]} vs Playwright ${theirs[key]}`).toBeLessThanOrEqual(1);
  }
  expect(await bridge(page, "anchorRect", "no-such-control")).toEqual({ found: false, testId: "no-such-control" });
  evidence.anchor = { bridge: ours.rect, playwright: theirs };

  // ---- projection, before the orbit ----
  const original = (await bridge<Pose | null>(page, "camera.readCamera"))!;
  expect(original).not.toBeNull();
  const before = [];
  for (const cell of CELLS) before.push(await sparkCheck(page, cell, "before orbit"));
  for (const row of before) {
    expect(Math.abs(row.error.dx), `before orbit: cell (${row.cell.x},${row.cell.y}) x error ${row.error.dx}`).toBeLessThanOrEqual(TOLERANCE_CELLS);
    expect(Math.abs(row.error.dy), `before orbit: cell (${row.cell.x},${row.cell.y}) y error ${row.error.dy}`).toBeLessThanOrEqual(TOLERANCE_CELLS);
  }
  evidence.beforeOrbit = before;
  // Clear All did not move the camera.
  expect(poseError((await bridge<Pose>(page, "camera.readCamera")), original), "pose unchanged by Clear All").toBeLessThanOrEqual(1e-9);

  // ---- orbit: a clearly different pose, written through the bridge ----
  // Same target and distance; azimuth 30° round +Z and a polar angle of 50°
  // from +Z (the default is about 28°). Inside upstream's limits (±45°, 72°).
  const offset = original.position.map((v, i) => v - original.target[i]!);
  const distance = Math.hypot(offset[0]!, offset[1]!, offset[2]!);
  const polar = (50 * Math.PI) / 180;
  const azimuth = (30 * Math.PI) / 180;
  const orbit: Pose = {
    position: [
      original.target[0]! + distance * Math.sin(polar) * Math.sin(azimuth),
      original.target[1]! - distance * Math.sin(polar) * Math.cos(azimuth),
      original.target[2]! + distance * Math.cos(polar),
    ],
    target: [...original.target],
    up: [...original.up],
  };
  const reached = (await bridge<Pose | null>(page, "camera.writePose", orbit))!;
  expect(reached, "writePose returns the pose reached").not.toBeNull();
  // Not clamped: the pose asked for is inside the limits, so it is the pose reached.
  expect(poseError(reached, orbit), "orbit pose reached as asked").toBeLessThanOrEqual(1e-6);
  expect(maxAbsDiff(reached.position, original.position), "the orbit pose is clearly different").toBeGreaterThan(0.2);
  await frames(page, 5);
  // It holds: nothing in the simulation pulls the camera back.
  expect(poseError((await bridge<Pose>(page, "camera.readCamera")), orbit), "orbit pose holds over frames").toBeLessThanOrEqual(1e-6);

  // ---- projection, after the orbit ----
  const after = [];
  for (const cell of CELLS) after.push(await sparkCheck(page, cell, "after orbit"));
  for (const [i, row] of after.entries()) {
    expect(Math.abs(row.error.dx), `after orbit: cell (${row.cell.x},${row.cell.y}) x error ${row.error.dx}`).toBeLessThanOrEqual(TOLERANCE_CELLS);
    expect(Math.abs(row.error.dy), `after orbit: cell (${row.cell.x},${row.cell.y}) y error ${row.error.dy}`).toBeLessThanOrEqual(TOLERANCE_CELLS);
    // The orbit really moved where the cell is on the page.
    const moved = Math.hypot(row.pixel.x - before[i]!.pixel.x, row.pixel.y - before[i]!.pixel.y);
    expect(moved, `cell (${row.cell.x},${row.cell.y}) moved on the page by ${moved.toFixed(1)} px`).toBeGreaterThan(20);
  }
  evidence.afterOrbit = after;
  evidence.orbit = { asked: orbit, reached };
  expect(poseError((await bridge<Pose>(page, "camera.readCamera")), orbit), "still the orbit pose after the checks").toBeLessThanOrEqual(1e-6);
  await page.screenshot({ path: test.info().outputPath("orbited.png") });

  // ---- restore: write the original pose back ----
  const restored = (await bridge<Pose | null>(page, "camera.writePose", { position: original.position, target: original.target, up: original.up }))!;
  const restoreError = poseError(restored, original);
  expect(restoreError, "pose restored within 1e-3 per component").toBeLessThanOrEqual(1e-3);
  await frames(page, 5);
  const restoredLater = (await bridge<Pose>(page, "camera.readCamera"));
  const restoreErrorLater = poseError(restoredLater, original);
  expect(restoreErrorLater, "pose still restored after 5 frames").toBeLessThanOrEqual(1e-3);
  // And so is the projection.
  const back = (await bridge<Projected>(page, "projectCell", CELLS[0]));
  expect(Math.hypot(back.x - before[0]!.pixel.x, back.y - before[0]!.pixel.y), "projection of (60,40) back where it was").toBeLessThanOrEqual(0.05);
  evidence.restore = { original: { position: original.position, target: original.target }, restored, restoreError, restoreErrorLater };

  // ---- a pose outside the limits is clamped, and reported as reached ----
  const tooFar = (await bridge<Pose>(page, "camera.writePose", {
    position: original.position.map((v, i) => original.target[i]! + (v - original.target[i]!) * 20), target: original.target, up: original.up,
  }));
  const tooFarDistance = Math.hypot(...tooFar.position.map((v, i) => v - tooFar.target[i]!));
  expect(tooFarDistance, "distance clamped to upstream's maximum (5)").toBeCloseTo(5, 6);
  evidence.clamped = { askedDistance: distance * 20, reachedDistance: tooFarDistance };
  expect(poseError((await bridge<Pose>(page, "camera.writePose", original)), original)).toBeLessThanOrEqual(1e-3);

  // ---- framePose: frames a block of cells, inside the limits ----
  const framed = (await bridge<Pose | null>(page, "camera.framePose", { minX: 40, maxX: 80, minY: 25, maxY: 55 }))!;
  expect(framed).not.toBeNull();
  const framedDistance = Math.hypot(...framed.position.map((v, i) => v - framed.target[i]!));
  expect(framedDistance).toBeGreaterThanOrEqual(0.8 - 1e-9);
  expect(framedDistance).toBeLessThanOrEqual(5 + 1e-9);
  const framedReached = (await bridge<Pose>(page, "camera.writePose", framed));
  expect(poseError(framedReached, framed), "the framing pose is reachable as given").toBeLessThanOrEqual(1e-6);
  const corners = (await bridge<Projected[]>(page, "projectCells", [{ x: 40, y: 25 }, { x: 80, y: 25 }, { x: 40, y: 55 }, { x: 80, y: 55 }]));
  expect(corners.map((c) => c.visible), "all four corners of the framed block are on the canvas").toEqual([true, true, true, true]);
  evidence.framePose = { pose: framed, distance: framedDistance, corners };
  expect(poseError((await bridge<Pose>(page, "camera.writePose", original)), original)).toBeLessThanOrEqual(1e-3);

  // ---- blocking: inert on Start, across a replaced element ----
  const startState = (): Promise<{ count: number; inert: boolean; inertProp: boolean; marker: string | null }> =>
    simFrame(page).evaluate(() => {
      const all = document.querySelectorAll('[data-testid="start-button"]');
      const el = all[0] as HTMLElement | undefined;
      return { count: all.length, inert: !!el?.hasAttribute("inert"), inertProp: !!el?.inert, marker: el?.getAttribute("data-u8") ?? null };
    });
  expect(await startState()).toEqual({ count: 1, inert: false, inertProp: false, marker: null });
  expect(await bridge(page, "watching")).toBe(false);
  // `block` returns a function, which cannot cross `evaluate`: keep it on the page.
  await page.evaluate(() => {
    (window as any).__u8release = (window as any).__hazbot.bridge.block("start-button");
  });
  expect(await startState()).toEqual({ count: 1, inert: true, inertProp: true, marker: null });
  expect(await bridge(page, "blocked")).toEqual([{ testId: "start-button", count: 1 }]);
  expect(await bridge(page, "watching")).toBe(true);
  // Inert means focus cannot land on it (skeleton probe 4 measured the rest).
  expect(
    await simFrame(page).evaluate(() => {
      (document.querySelector('[data-testid="start-button"]') as HTMLElement).focus();
      return document.activeElement?.getAttribute("data-testid") ?? null;
    }),
    "focus() does not land on the blocked Start button",
  ).not.toBe("start-button");

  // Force a replacement: swap the element for a copy WITHOUT inert, as a
  // re-render that recreated the node would. The original is parked so it can
  // be put back for React afterwards.
  await simFrame(page).evaluate(() => {
    const el = document.querySelector('[data-testid="start-button"]')!;
    const copy = el.cloneNode(true) as HTMLElement;
    copy.removeAttribute("inert");
    copy.setAttribute("data-u8", "replacement");
    (window as any).__u8original = el;
    el.replaceWith(copy);
  });
  await expect.poll(startState, { timeout: 5_000, message: "inert re-applied to the replacement element" })
    .toEqual({ count: 1, inert: true, inertProp: true, marker: "replacement" });
  // Stripping the attribute is undone too.
  await simFrame(page).evaluate(() => document.querySelector('[data-testid="start-button"]')!.removeAttribute("inert"));
  await expect.poll(startState, { timeout: 5_000, message: "inert re-applied after being stripped" })
    .toEqual({ count: 1, inert: true, inertProp: true, marker: "replacement" });
  // Put React's own element back, also without inert: blocked again.
  await simFrame(page).evaluate(() => {
    const original = (window as any).__u8original as HTMLElement;
    original.removeAttribute("inert");
    document.querySelector('[data-testid="start-button"]')!.replaceWith(original);
    delete (window as any).__u8original;
  });
  await expect.poll(startState, { timeout: 5_000, message: "inert re-applied to the restored element" })
    .toEqual({ count: 1, inert: true, inertProp: true, marker: null });

  // A second block on the same anchor: one release is not enough.
  await page.evaluate(() => {
    (window as any).__u8release2 = (window as any).__hazbot.bridge.block("start-button");
  });
  expect(await bridge(page, "blocked")).toEqual([{ testId: "start-button", count: 2 }]);
  await page.evaluate(() => (window as any).__u8release2());
  expect(await startState()).toEqual({ count: 1, inert: true, inertProp: true, marker: null });

  // release() undoes it, and nothing is left watching.
  await page.evaluate(() => (window as any).__u8release());
  expect(await startState()).toEqual({ count: 1, inert: false, inertProp: false, marker: null });
  expect(await bridge(page, "blocked")).toEqual([]);
  expect(await bridge(page, "watching")).toBe(false);
  // After release a replacement is left alone.
  await simFrame(page).evaluate(() => {
    const el = document.querySelector('[data-testid="start-button"]')!;
    const copy = el.cloneNode(true) as HTMLElement;
    (window as any).__u8original = el;
    el.replaceWith(copy);
  });
  await frames(page, 3);
  expect((await startState()).inert, "no inert on a replacement after release").toBe(false);
  await simFrame(page).evaluate(() => {
    document.querySelector('[data-testid="start-button"]')!.replaceWith((window as any).__u8original);
    delete (window as any).__u8original;
  });

  // ---- the simulation still works, and the model was never written ----
  // Place a spark and start a run through the simulation's own controls: the
  // Start button put back above is React's own and is no longer inert.
  const pixel = (await bridge<Projected>(page, "projectCell", CELLS[0]));
  await sim.locator('[data-testid="spark-button"]').click();
  // Spark-placement mode is on once the simulation disables its own Spark
  // button (upstream bottom-bar.tsx: disabled while `ui.interaction` is
  // PlaceSpark). Clicking the terrain before that render lands places nothing.
  await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
  await clickAsStudent(page, pixel.x, pixel.y);
  await expect.poll(async () => (await sparkCells(page)).length, { timeout: 10_000 }).toBe(1);
  expect(await bridge<{ name: string; index: number; centroid: Cell } | null>(page, "region", { name: "spark" })).toMatchObject({ name: "spark", index: 0 });
  await sim.locator('[data-testid="start-button"]').click();
  await expect
    .poll(async () => (await bridge<{ sim: { simulationStarted: boolean } }>(page, "status")).sim.simulationStarted, { timeout: 30_000, message: "Start works after release" })
    .toBe(true);

  console.log("evidence", JSON.stringify(evidence));
});
