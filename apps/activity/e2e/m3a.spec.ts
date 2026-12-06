// Plan 004, unit S10: milestone M3a end to end. One browser session (one page,
// one localStorage) loads wildfire, then flood. Per key it asserts a recorded
// student event and the run count after one run (1 and 1), each read from that
// simulation's own store. Then flood's export loads back through the inspector
// on the flood page with the same entry count and the same run list, and is
// refused on a wildfire page.
//
// The two scenarios of the plan share one test because each needs a completed
// flood run, which took 766-930 s on this machine (docs/completion/S3.md,
// measurement 6; docs/completion/S6.md, orchestrator verification): the export
// scenario uses the run the first scenario made.
//
// The test acts as the student in both simulations. Hazbot presses nothing in
// flood (plan 004, Boundaries). The network guard (tools/e2e/fixtures) fails
// the test on any request beyond localhost and Google Fonts.
import { readFileSync } from "node:fs";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

interface Point { x: number; y: number }
interface Entry {
  readonly seq: number;
  readonly kind: string;
  readonly name?: string;
  readonly actor?: string;
  readonly sim?: string;
  readonly data?: { reason?: string };
}

const SIM = '[data-testid="sim-frame"]';
const FLOOD_FRAME_PATH = "/sim/flooding-model/index.html";
// The storage prefixes of apps/activity/src/evidence/store.ts (`evidencePrefix`).
const WILDFIRE_PREFIX = "hazbot.evidence.v1.";
const FLOOD_PREFIX = "hazbot.evidence.flooding-model.v1.";
// One spark per zone, as m2.spec.ts places them.
const SPARKS: Point[] = [{ x: 60, y: 80 }, { x: 180, y: 80 }];
const LOAD_MS = 900_000;
const WILDFIRE_RUN_MS = 40 * 60_000;
const FLOOD_RUN_MS = 2 * 930_000;

const record = (page: Page): Promise<Entry[]> => page.evaluate(() => (window as any).__hazbot.record());
const studentEvents = async (page: Page, name: string): Promise<Entry[]> =>
  (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);

// Every entry stored under a prefix in this browser's localStorage, by seq.
const stored = (page: Page, prefix: string): Promise<Entry[]> =>
  page.evaluate((p) => {
    const out: any[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)!;
      if (key.startsWith(p)) out.push(JSON.parse(localStorage.getItem(key)!));
    }
    return out.sort((a, b) => a.seq - b.seq);
  }, prefix);
const names = (entries: Entry[]): string[] => entries.filter((e) => e.kind === "student-event").map((e) => e.name!);

const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FLOOD_FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};

// As the student: the slider's mark label's x, on the slider's rail (S3).
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel", { hasText: label }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
}

// The Runs tab's cards, as text, in order.
async function runCards(page: Page): Promise<string[]> {
  await page.getByTestId("inspector-tab-runs").click();
  const cards = page.getByTestId("inspector-run");
  const out: string[] = [];
  for (let i = 0; i < (await cards.count()); i++) out.push((await cards.nth(i).innerText()).replace(/\s+/g, " ").trim());
  return out;
}

test.use({ viewport: { width: 1440, height: 900 } });

test("M3a: one session loads wildfire then flood; each records a student event and one run in its own store; flood's export loads back on flood and is refused on wildfire", async ({ page }) => {
  test.setTimeout(100 * 60_000);

  // ---- wildfire, by no key: the default simulation ------------------------------
  await page.goto("/?engine=causal&inspect=1", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  let sim = page.frameLocator(SIM);
  expect(await page.locator(SIM).getAttribute("src")).toContain("/sim/wildfire-model/");
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await page.evaluate(() => (window as any).__hazbot.hazbotReady());
  expect(await page.evaluate(() => localStorage.length)).toBeGreaterThan(0);
  expect(await stored(page, FLOOD_PREFIX), "no flood record before flood is loaded").toHaveLength(0);

  for (const spark of SPARKS) {
    const has = async (): Promise<boolean> =>
      ((await page.evaluate(() => (window as any).__hazbot.bridge.readCellState()))?.sparks ?? []).some(
        (s: Point) => Math.abs(s.x - spark.x) <= 1 && Math.abs(s.y - spark.y) <= 1,
      );
    await sim.locator('[data-testid="spark-button"]').click();
    await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
    const at = await page.evaluate((s) => (window as any).__hazbot.bridge.projectCell(s), spark);
    // The pointer rests on the cell first, as a student's does (tools/e2e/pointer.ts):
    // natively a click straight after spark mode placed no spark (3d5c92d; this spec
    // failed so on 2026-12-05, run gfc1b; docs/completion/E2E-GATE-2026-12-05.md).
    await clickAsStudent(page, at.x, at.y);
    await expect.poll(has, { timeout: 60_000 }).toBe(true);
  }
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780); // parked on the page margin, off every control
  await expect.poll(async () => (await studentEvents(page, "SimulationStarted")).length, { timeout: 60_000 }).toBe(1);
  await expect
    .poll(async () => (await studentEvents(page, "SimulationEnded")).some((e) => e.data?.reason === "ByItself"), {
      timeout: WILDFIRE_RUN_MS,
      intervals: [2000],
    })
    .toBe(true);

  const wildfireRuns = await runCards(page);
  console.log("M3A wildfire runs", JSON.stringify(wildfireRuns));
  expect(wildfireRuns, "wildfire: one run after one run").toHaveLength(1);
  const wildfireLive = await record(page);
  for (const e of wildfireLive.filter((x) => x.kind === "student-event")) expect(e.actor).toBe("student");
  expect(names(await stored(page, WILDFIRE_PREFIX)), "wildfire's store holds its student events").toContain("SimulationStarted");
  expect(await stored(page, FLOOD_PREFIX), "wildfire wrote nothing under flood's prefix").toHaveLength(0);

  // ---- flood, by key, in the same page and the same localStorage --------------------
  await page.goto("/?sim=flooding-model&page=a2p1&inspect=1");
  await expect(page.getByTestId("inspector")).toBeVisible({ timeout: LOAD_MS });
  sim = page.frameLocator(SIM);
  expect(await page.locator(SIM).getAttribute("src")).toContain("/sim/flooding-model/");
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect
    .poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] })
    .toBe(true);
  await expect(start).toBeEnabled({ timeout: 300_000 });
  // Wildfire's record as it stands once its page is gone; flood must not touch it.
  const wildfireStored = await stored(page, WILDFIRE_PREFIX);
  expect(wildfireStored.length).toBeGreaterThanOrEqual(wildfireLive.length);
  // Flood's live record starts empty of wildfire's entries: its own store.
  expect(names(await record(page)), "flood's record holds no wildfire event").not.toContain("SparkPlaced");
  expect(await runCards(page), "flood: no run before a run, though wildfire's store holds one").toHaveLength(0);

  await slideTo(page, sim, "rain-intensity", "Heavy");
  await expect.poll(async () => (await studentEvents(page, "RainIntensityUpdated")).length, { timeout: 60_000 }).toBe(1);
  await sim.locator('[data-testid="rain-duration-select"]').click();
  await sim.getByRole("option", { name: "Long", exact: true }).click();
  await expect.poll(async () => (await studentEvents(page, "StormDurationUpdated")).length, { timeout: 60_000 }).toBe(1);
  await start.click();
  await expect.poll(async () => (await studentEvents(page, "SimulationStarted")).length, { timeout: 60_000 }).toBe(1);
  await expect
    .poll(async () => (await studentEvents(page, "SimulationEnded")).some((e) => e.data?.reason === "ByItself"), {
      timeout: FLOOD_RUN_MS,
      intervals: [5000],
    })
    .toBe(true);

  const floodRuns = await runCards(page);
  console.log("M3A flood runs", JSON.stringify(floodRuns));
  expect(floodRuns, "flood: one run after one run").toHaveLength(1);
  expect(floodRuns[0]).toContain("a2p1");
  const floodLive = await record(page);
  for (const e of floodLive.filter((x) => x.kind === "student-event")) expect(e.actor).toBe("student");

  // Each from its own store: flood's entries are under flood's prefix and name
  // flood's events; wildfire's prefix holds exactly what it held before flood ran.
  const floodStored = await stored(page, FLOOD_PREFIX);
  // (The live record may have grown by a mouse event since it was read.)
  expect(floodStored.slice(0, floodLive.length).map((e) => e.seq)).toEqual(floodLive.map((e) => e.seq));
  expect(names(floodStored)).toContain("RainIntensityUpdated");
  expect(names(floodStored)).not.toContain("SparkPlaced");
  const wildfireAfter = await stored(page, WILDFIRE_PREFIX);
  expect(wildfireAfter).toEqual(wildfireStored);
  expect(names(wildfireAfter)).not.toContain("RainIntensityUpdated");
  expect(names(wildfireAfter).filter((n) => n === "SimulationStarted")).toHaveLength(1);
  expect(names(floodStored).filter((n) => n === "SimulationStarted")).toHaveLength(1);

  // ---- flood's export loads back on the flood page ---------------------------------
  let lines = -1;
  let file = "";
  for (let attempt = 0; attempt < 5 && lines < 0; attempt++) {
    const before = (await record(page)).length;
    const download = page.waitForEvent("download");
    await page.getByTestId("inspector-export").click();
    file = await (await download).path();
    const after = (await record(page)).length;
    if (before !== after) continue; // the record moved under the click: try again
    const text = readFileSync(file, "utf8");
    expect(text.endsWith("\n")).toBe(true);
    lines = text.split("\n").filter((l) => l !== "").length;
    expect(lines, "one exported line per record entry").toBe(before);
  }
  expect(lines).toBeGreaterThan(0);
  await page.getByTestId("inspector-load-input").setInputFiles(file);
  const banner = page.getByTestId("inspector-loaded-banner");
  await expect(banner).toBeVisible();
  await expect(banner).toContainText(`${lines} entries`);
  expect(await page.evaluate(() => (window as any).__hazbot.inspector())).toMatchObject({ mode: "loaded", entries: lines });
  expect(await runCards(page), "the loaded file's run list is the live one").toEqual(floodRuns);
  await page.getByTestId("inspector-back-live").click();
  await expect(banner).toBeHidden();

  // ---- and is refused on a wildfire page ---------------------------------------------
  await page.goto("/?engine=causal&inspect=1", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  await expect(page.getByTestId("inspector")).toBeVisible({ timeout: LOAD_MS });
  await page.getByTestId("inspector-load-input").setInputFiles(file);
  const msg = page.getByTestId("inspector-msg");
  await expect(msg).toContainText('the file is a record of the simulation "flooding-model", and this page shows "wildfire-model"');
  await expect(msg).toHaveAttribute("data-error", "true");
  await expect(page.getByTestId("inspector-loaded-banner")).toBeHidden();
  await expect(page.getByTestId("inspector-source")).toContainText("Live session");
  // Back on wildfire, its one run is still there, read from its own store.
  expect(await runCards(page), "wildfire's run, from its own store, after flood's session").toHaveLength(1);
});
