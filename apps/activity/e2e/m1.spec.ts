// Milestone M1 (plan Unit 10), end to end on the real surface, driven only by
// the authored script `fixture-cross.hazbot` (Unit 11) through the dispatcher:
// a run burns out; the 3D Hazbot crosses to the simulation, beside the burn;
// the burn lights up inside the simulation's own rendering while Hazbot points
// toward it; then the highlight clears and Hazbot goes home.
import type { Page } from "@playwright/test";
import { PNG } from "pngjs";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

type RGB = [number, number, number];
interface Point { x: number; y: number }
const SPARK = { x: 60, y: 40 };
const SHOTS = process.env.HAZBOT_SHOTS;

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;

function pixelIn(shot: Buffer, viewportWidth: number, at: Point): RGB {
  const png = PNG.sync.read(shot);
  const scale = png.width / viewportWidth;
  const i = (Math.round(at.y * scale) * png.width + Math.round(at.x * scale)) * 4;
  return [png.data[i]!, png.data[i + 1]!, png.data[i + 2]!];
}
const diff = (a: RGB, b: RGB): number => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
const dispatched = (record: any[]): string[] =>
  record.filter((e) => e.kind === "action-dispatched").map((e) => e.action.type as string);

test("M1: Hazbot crosses to the simulation, turns to the burn, and the burn lights up in the model itself", async ({ page }) => {
  test.setTimeout(20 * 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.goto("/?script=fixture-cross");
  const sim = page.frameLocator('[data-testid="sim-frame"]');
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 120_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 120_000 });
  expect(await h<boolean>(page, "hazbotReady")).toBe(true);
  expect(await h<any>(page, "script")).toMatchObject({ name: "fixture-cross", running: true, errors: [] });

  const home = (await h<any>(page, "hazbot")).foot as Point;
  const frame = await h<{ x: number; y: number; width: number; height: number }>(page, "rectOf", "sim");
  expect(home.x).toBeLessThan(frame.x); // resting off the simulation

  // The student's part, through the simulation's own controls: a spark, then Start.
  await sim.locator('[data-testid="spark-button"]').click();
  await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
  const sparkAt = await h<Point>(page, "bridge.projectCell", SPARK);
  await clickAsStudent(page, sparkAt.x, sparkAt.y);
  await expect.poll(async () => (await h<any>(page, "bridge.readCellState"))?.sparks ?? [], { timeout: 10_000 }).toContainEqual(SPARK);
  await sim.locator('[data-testid="start-button"]').click();

  // Before the run ends the script has done nothing, and no words are on screen.
  await page.mouse.move(40, 40); // the pointer leaves the simulation
  expect(dispatched(await h<any[]>(page, "record"))).toEqual([]);
  expect(await page.locator('[data-testid="prompt-area"] > *').count()).toBe(0);

  // The run burns out by itself.
  await expect
    .poll(async () => (await h<any[]>(page, "events")).some((e) => e.name === "SimulationEnded" && e.data?.reason === "ByItself"), {
      timeout: 12 * 60_000,
      intervals: [2000],
    })
    .toBe(true);

  // The burn lights up inside the simulation's own rendering. It stays lit for
  // a few seconds, so the screenshot is taken the moment the highlight is set,
  // and everything else is read afterwards.
  const width = page.viewportSize()!.width;
  await expect
    .poll(async () => (await h<any>(page, "bridge.highlight.getHighlight"))?.count ?? 0, { timeout: 60_000, intervals: [100] })
    .toBeGreaterThan(0);
  const litShot = await page.screenshot(SHOTS ? { path: `${SHOTS}/m1-lit.png` } : undefined);
  // Where Hazbot stands while the burn is lit.
  const at = (await h<any>(page, "hazbot")).foot as Point;
  const lit = await h<any>(page, "bridge.highlight.getHighlight");
  const burned = await h<any>(page, "bridge.region", { name: "burned" });
  expect(burned).not.toBeNull();
  expect(lit.count, "still lit after the screenshot was taken, over the whole burn").toBe(burned.cellCount);
  const centre = await h<Point>(page, "bridge.projectCell", burned.centroid);
  const litPixel = pixelIn(litShot, width, centre);
  await expect.poll(async () => dispatched(await h<any[]>(page, "record")).slice(0, 4), { timeout: 60_000 }).toEqual(["moveTo", "lookAt", "highlight", "pointAt"]);

  // Hazbot has crossed to the simulation and stands beside the burn, not on it.
  const corners = await h<Point[]>(page, "bridge.projectCells", [
    { x: burned.bounds.minX, y: burned.bounds.minY },
    { x: burned.bounds.maxX, y: burned.bounds.minY },
    { x: burned.bounds.minX, y: burned.bounds.maxY },
    { x: burned.bounds.maxX, y: burned.bounds.maxY },
  ]);
  const burnLeft = Math.min(...corners.map((c) => c.x));
  expect(at.x, "inside the simulation frame").toBeGreaterThan(frame.x);
  expect(at.x, "left of the burn, not on it").toBeLessThan(burnLeft);
  expect(Math.hypot(at.x - home.x, at.y - home.y), "it travelled").toBeGreaterThan(150);

  // Then the highlight clears and Hazbot goes home.
  await expect
    .poll(async () => dispatched(await h<any[]>(page, "record")), { timeout: 60_000 })
    .toEqual(["moveTo", "lookAt", "highlight", "pointAt", "clearHighlight", "goHome"]);
  await expect.poll(async () => (await h<any>(page, "bridge.highlight.getHighlight"))?.count ?? 0, { timeout: 30_000 }).toBe(0);
  await expect
    .poll(async () => {
      const foot = (await h<any>(page, "hazbot")).foot as Point;
      return Math.hypot(foot.x - home.x, foot.y - home.y);
    }, { timeout: 60_000 })
    .toBeLessThanOrEqual(3);
  const plainPixel = pixelIn(await page.screenshot(SHOTS ? { path: `${SHOTS}/m1-after.png` } : undefined), width, centre);
  // The same measure as Unit 10: the burn's pixel moved by at least 40 while lit.
  console.log("M1 evidence", JSON.stringify({ burnedCells: burned.cellCount, bounds: burned.bounds, hazbotAt: at, burnLeft, litPixel, plainPixel, change: diff(litPixel, plainPixel) }));
  expect(diff(litPixel, plainPixel)).toBeGreaterThanOrEqual(40);

  // Nothing was rejected, no words were shown, nothing on our canvas takes the pointer.
  const record = await h<any[]>(page, "record");
  expect(record.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(await page.locator('[data-testid="prompt-area"] > *').count()).toBe(0);
  expect(errors).toEqual([]);
});
