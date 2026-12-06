// Plan 005, unit V6: seeds that do not change a live run (patch
// 0004-seeded-draws, plan K9). The simulation's random draws come from two
// seeds that are config keys: `islandSeed` (which unburnt islands are active,
// drawn each time the cells are built) and `runSeed` (every draw a run makes,
// drawn at load and at Restart). A seed given in the URL is used as given.
//
// Test 1, the simulation on its own (its own index.html, no page of ours):
//  - the same two seeds in the URL and the same setup, on two page loads,
//    give the same active islands; another island seed gives other islands;
//  - seeds given in the URL survive Restart, a Setup OK and Clear All.
// Test 2, on our page (A2P3, no engine), through the simulation's own
// controls, reading the record our page keeps:
//  - with no seeds in the URL, the run seed in each run's first
//    SimulationStarted differs across two runs separated by Restart, and
//    equals the seed the simulation's config holds during that run;
//  - a resume after a pause logs the same run seed as the run's first start;
//  - Restart alone does not change the island seed; a Setup OK does;
//  - two Setup OKs in quick succession (the model's `updateZones`, which is
//    what OK calls, twice in one task, so both builds are pending at once):
//    the island seed the config records is the one the cells were built from,
//    shown by loading the simulation alone with that seed and the same setup
//    and getting the same islands.
// The out-of-order finish of overlapping builds, and the generator's own
// "one cell's draw does not change when another cell's draw is made first",
// are tested inside the patch (`simulation-seeds.test.ts`,
// `keyed-random.test.ts`, `fire-engine.test.ts`).
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

interface Point { x: number; y: number }
const SIM = '[data-testid="sim-frame"]';
const SIM_PATH = "/sim/wildfire-model/index.html";
const SPARKS: Point[] = [{ x: 60, y: 80 }, { x: 180, y: 80 }]; // one per zone (m2.spec.ts)
// Plains-plains, the terrain of our pages, has no unburnt islands at all (its islands
// image, src/public/data/plains-plains-islands.png, has no pixel darker than white), so
// islands are compared on terrains that have them: mountains and plains (9 islands) in
// test 1, foothills and foothills (16) in test 2.
// Two island seeds whose islands differ on mountains and plains: of its nine islands
// (shades 10, 20, 30, 40, 50, 60, 70, 150, 160) seed 1234567 makes 011100011 active and
// seed 2 makes 001001000 (computed from the generator offline; checked by test 1 itself).
// The first choice of other seed, 7654321, happened to give the same nine draws below 0.5
// (a 1 in 512 coincidence; its draws themselves differ), so it was replaced.
const SEEDS = { island: 1234567, otherIsland: 2, run: 424242 };
const notes: Record<string, unknown> = {};

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const started = async (page: Page): Promise<any[]> =>
  (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStarted");
const simFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(SIM_PATH));
  if (!f) throw new Error("simulation frame not found");
  return f;
};

// What the model holds, read in the simulation's own document (a frame of our
// page, or the simulation loaded alone).
interface ModelSeeds { islandSeed: unknown; runSeed: unknown; running: boolean; started: boolean; dataReady: boolean }
const seedsIn = (f: Frame): Promise<ModelSeeds> =>
  f.evaluate(() => {
    const s = (window as any).sim;
    return { islandSeed: s.config.islandSeed, runSeed: s.config.runSeed, running: !!s.simulationRunning, started: !!s.simulationStarted, dataReady: !!s.dataReady };
  });
// The active islands: the cells marked as unburnt islands, leaving out the two
// cells along each edge that the model marks non-burnable for every build.
const islandsIn = (f: Frame): Promise<{ count: number; cells: string }> =>
  f.evaluate(() => {
    const s = (window as any).sim;
    const w = s.gridWidth;
    const hgt = s.gridHeight;
    const on: number[] = [];
    (s.cells as { x: number; y: number; isUnburntIsland: boolean }[]).forEach((c, i) => {
      if (c.x <= 1 || c.x >= w - 2 || c.y <= 1 || c.y >= hgt - 2) return;
      if (c.isUnburntIsland) on.push(i);
    });
    return { count: on.length, cells: on.join(",") };
  });

// The simulation alone, at `url`; resolves once its cells are built.
async function loadAlone(page: Page, url: string): Promise<Frame> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => (window as any).sim?.dataReady === true && (window as any).sim.cells.length === (window as any).sim.gridWidth * (window as any).sim.gridHeight, undefined, { timeout: 600_000 });
  return page.mainFrame();
}

// One spark per zone, through the simulation's own Spark button (m2.spec.ts).
async function placeSparks(page: Page, sim: FrameLocator): Promise<void> {
  for (const spark of SPARKS) {
    const has = async (): Promise<boolean> =>
      ((await h<any>(page, "bridge.readCellState"))?.sparks ?? []).some((s: Point) => Math.abs(s.x - spark.x) <= 1 && Math.abs(s.y - spark.y) <= 1);
    if (await has()) continue;
    await sim.locator('[data-testid="spark-button"]').click();
    await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
    const at = await h<Point>(page, "bridge.projectCell", spark);
    await clickAsStudent(page, at.x, at.y);
    await expect.poll(has, { timeout: 60_000 }).toBe(true);
  }
}
// Presses Start (a start or a resume) and returns the SimulationStarted it logged.
async function pressStart(page: Page, sim: FrameLocator): Promise<any> {
  const before = (await started(page)).length;
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await started(page)).length, { timeout: 60_000 }).toBe(before + 1);
  await expect.poll(async () => (await seedsIn(simFrame(page))).running, { timeout: 60_000 }).toBe(true);
  return (await started(page)).at(-1);
}
async function pressPause(page: Page, sim: FrameLocator): Promise<void> {
  const count = async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStopped").length;
  const before = await count();
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780);
  await expect.poll(count, { timeout: 60_000 }).toBe(before + 1);
  expect((await seedsIn(simFrame(page))).running).toBe(false);
}
async function pressRestart(page: Page, sim: FrameLocator): Promise<void> {
  const count = async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationRestarted").length;
  const before = await count();
  await sim.locator('[data-testid="restart-button"]').click();
  await page.mouse.move(640, 780);
  await expect.poll(count, { timeout: 60_000 }).toBe(before + 1);
  expect((await seedsIn(simFrame(page))).started).toBe(false);
}
// Setup, as a student: zone 2 to Medium Drought, then OK (saved-runs.spec.ts's steps).
async function setupOk(page: Page, sim: FrameLocator): Promise<void> {
  await sim.locator('[data-testid="terrain-button"]').click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(1);
  await sim.locator('[data-testid="zone-option"]').nth(1).locator("xpath=..").click();
  await expect(sim.locator('[data-testid="zone-option"]').nth(1)).toBeChecked();
  await sim.locator('[data-testid="terrain-panel-container"]').getByText("Medium Drought", { exact: true }).click();
  await sim.locator('[data-testid="terrain-next"]').click();
  await expect(sim.locator('[data-testid="terrain-wind"]')).toHaveCount(1);
  await sim.locator('[data-testid="terrain-panel-container"]').getByText("OK!", { exact: true }).click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(0);
  await expect.poll(async () => (await seedsIn(simFrame(page))).dataReady, { timeout: 60_000 }).toBe(true);
}

test.afterAll(() => {
  console.log(`V6-NOTES ${JSON.stringify(notes)}`);
});

test("the same seeds in the URL give the same islands on two loads, and are never redrawn", async ({ page }) => {
  test.setTimeout(1_500_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const url = (island: number) => `${SIM_PATH}?preset=mountainsandplainsTwoZone&islandSeed=${island}&runSeed=${SEEDS.run}`;

  let f = await loadAlone(page, url(SEEDS.island));
  expect(await seedsIn(f), "load 1: the seeds are the URL's").toMatchObject({ islandSeed: SEEDS.island, runSeed: SEEDS.run });
  const first = await islandsIn(f);

  f = await loadAlone(page, url(SEEDS.island));
  expect(await seedsIn(f), "load 2: the seeds are the URL's").toMatchObject({ islandSeed: SEEDS.island, runSeed: SEEDS.run });
  const second = await islandsIn(f);
  notes.islandsSameSeed = { first: first.count, second: second.count };
  expect(first.count, "some islands are active").toBeGreaterThan(0);
  expect(second.cells, "load 2 has load 1's active islands").toBe(first.cells);

  // Given seeds are never redrawn: not by Restart, a rebuild of the cells (what
  // Setup's OK calls) or Clear All (reload); and the rebuilt cells have the same islands.
  const after = await f.evaluate(async () => {
    const s = (window as any).sim;
    s.restart();
    const afterRestart = { islandSeed: s.config.islandSeed, runSeed: s.config.runSeed };
    s.updateZones(s.zones);
    await s.dataReadyPromise;
    const afterSetup = { islandSeed: s.config.islandSeed, runSeed: s.config.runSeed };
    s.reload();
    await s.dataReadyPromise;
    const afterReload = { islandSeed: s.config.islandSeed, runSeed: s.config.runSeed };
    return { afterRestart, afterSetup, afterReload };
  });
  const given = { islandSeed: SEEDS.island, runSeed: SEEDS.run };
  expect(after).toEqual({ afterRestart: given, afterSetup: given, afterReload: given });
  expect((await islandsIn(f)).cells, "rebuilt with the given seed: the same islands").toBe(first.cells);

  // Another island seed, the same setup: other islands (the comparison above can fail).
  f = await loadAlone(page, url(SEEDS.otherIsland));
  const other = await islandsIn(f);
  notes.islandsOtherSeed = other.count;
  expect(other.cells, "another island seed gives other islands").not.toBe(first.cells);
  expect(errors).toEqual([]);
});

test("on our page: run seeds per run, kept through a resume; island seeds per build of the cells", async ({ page, context }) => {
  test.setTimeout(1_500_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?page=a2p3", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.bridge, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  const src = (await page.locator(SIM).getAttribute("src"))!;
  expect(src, "no seed in our page's simulation URL").not.toMatch(/islandSeed|runSeed/);
  await expect.poll(async () => (await seedsIn(simFrame(page))).dataReady, { timeout: 120_000 }).toBe(true);

  const atLoad = await seedsIn(simFrame(page));
  expect(Number.isInteger(atLoad.islandSeed), "an island seed was drawn at load").toBe(true);
  expect(Number.isInteger(atLoad.runSeed), "a run seed was drawn at load").toBe(true);

  // ---- run 1: Start, pause, resume
  await placeSparks(page, sim);
  const run1 = await pressStart(page, sim);
  const during1 = await seedsIn(simFrame(page));
  expect(run1.data.runSeed, "run 1's SimulationStarted carries the seed drawn at load").toBe(atLoad.runSeed);
  expect(run1.data.runSeed, "run 1's seed is the one the config holds during the run").toBe(during1.runSeed);
  expect(run1.data.islandSeed, "run 1's SimulationStarted carries the cells' island seed").toBe(atLoad.islandSeed);
  await pressPause(page, sim);
  const resume = await pressStart(page, sim);
  expect(resume.seq).toBeGreaterThan(run1.seq);
  expect(resume.data.runSeed, "a resume logs the run's first seed").toBe(run1.data.runSeed);
  expect((await seedsIn(simFrame(page))).runSeed, "the config keeps it through the resume").toBe(run1.data.runSeed);
  await pressPause(page, sim);

  // ---- Restart: a new run seed; the island seed stays
  await pressRestart(page, sim);
  const afterRestart = await seedsIn(simFrame(page));
  expect(afterRestart.islandSeed, "Restart alone does not change the island seed").toBe(atLoad.islandSeed);
  expect(afterRestart.runSeed, "Restart draws a new run seed").not.toBe(run1.data.runSeed);

  // ---- run 2
  await placeSparks(page, sim);
  const run2 = await pressStart(page, sim);
  const during2 = await seedsIn(simFrame(page));
  expect(run2.data.runSeed, "run 2's seed differs from run 1's").not.toBe(run1.data.runSeed);
  expect(run2.data.runSeed, "run 2's seed is the one the config holds during the run").toBe(during2.runSeed);
  expect(run2.data.runSeed).toBe(afterRestart.runSeed);
  await pressRestart(page, sim);
  notes.runSeeds = { run1: run1.data.runSeed, resume: resume.data.runSeed, run2: run2.data.runSeed };

  // ---- a Setup OK rebuilds the cells: a new island seed
  await setupOk(page, sim);
  const afterSetup = await seedsIn(simFrame(page));
  expect(afterSetup.islandSeed, "a Setup OK changes the island seed").not.toBe(atLoad.islandSeed);
  expect(Number.isInteger(afterSetup.islandSeed)).toBe(true);

  // ---- two Setup OKs in quick succession: both builds pending at once. The
  // zones are made Foothills (what a Setup OK with that terrain passes), so the
  // cells have islands to compare.
  const quick = await simFrame(page).evaluate(async () => {
    const s = (window as any).sim;
    s.zones.forEach((z: any) => { z.terrainType = 1; });
    s.updateZones(s.zones);
    const firstBuild = s.dataReadyPromise;
    s.updateZones(s.zones);
    const secondBuild = s.dataReadyPromise;
    const pendingAtOnce = firstBuild !== secondBuild && s.dataReady === false;
    await Promise.all([firstBuild, secondBuild]);
    return { pendingAtOnce, islandSeed: s.config.islandSeed, zones: s.zones.map((z: any) => [z.terrainType, z.vegetation, z.droughtLevel]) };
  });
  expect(quick.pendingAtOnce, "the two builds overlapped").toBe(true);
  expect(Number.isInteger(quick.islandSeed)).toBe(true);
  expect(quick.islandSeed).not.toBe(afterSetup.islandSeed);
  const live = await islandsIn(simFrame(page));
  expect(live.count, "the foothills cells have active islands").toBeGreaterThan(0);
  notes.quick = { islandSeed: quick.islandSeed, islands: live.count, zones: quick.zones };

  // The simulation alone, the same setup, that seed in the URL: the same islands,
  // so the recorded seed is the one these cells were built from.
  const alone = await context.newPage();
  const f = await loadAlone(alone, `${src}&islandSeed=${quick.islandSeed}`);
  await f.evaluate(async (zones: number[][]) => {
    const s = (window as any).sim;
    s.zones.forEach((z: any, i: number) => {
      [z.terrainType, z.vegetation, z.droughtLevel] = zones[i]!;
    });
    s.updateZones(s.zones);
    await s.dataReadyPromise;
  }, quick.zones);
  expect(await seedsIn(f)).toMatchObject({ islandSeed: quick.islandSeed });
  expect((await islandsIn(f)).cells, "the recorded island seed rebuilds the live cells' islands").toBe(live.cells);
  await alone.close();
  expect(errors).toEqual([]);
});
