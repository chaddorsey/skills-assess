// Plan 004, unit S13: milestone M3b end to end.
//  1. One browser session (one page, one localStorage) loads all three keys:
//     wildfire, flood, Connected Bio. Per key it asserts a recorded student
//     event and the run count (wildfire 1, flood 1, Connected Bio 0), each
//     from that simulation's own store.
//  2. After ten minutes of a running Connected Bio population, a wildfire page
//     in the same browser profile still reports its record as persisted (its
//     `session` entry says `persisted: true`, and what it appends is found in
//     localStorage).
//
// The wildfire and flood steps of test 1 are m3a.spec.ts's, repeated here
// because the plan asks for all three in one session. The test acts as the
// student in every simulation; Hazbot presses nothing in flood or Connected
// Bio (plan 004, Boundaries). The network guard (tools/e2e/fixtures) fails a
// test on any request beyond localhost and Google Fonts.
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
  readonly persisted?: boolean;
  readonly data?: { reason?: string };
}

const SIM = '[data-testid="sim-frame"]';
const FLOOD_FRAME_PATH = "/sim/flooding-model/index.html";
// The storage prefixes of apps/activity/src/evidence/store.ts (`evidencePrefix`).
const WILDFIRE_PREFIX = "hazbot.evidence.v1.";
const FLOOD_PREFIX = "hazbot.evidence.flooding-model.v1.";
const CBIO_PREFIX = "hazbot.evidence.connected-bio-spaces.v1.";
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

test("M3b: one session loads wildfire, flood and Connected Bio; each records a student event in its own store; runs are 1, 1 and 0", async ({ page }) => {
  test.setTimeout(110 * 60_000);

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
  console.log("M3B wildfire runs", JSON.stringify(wildfireRuns));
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
  console.log("M3B flood runs", JSON.stringify(floodRuns));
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

  // ---- Connected Bio, by key, in the same page and the same localStorage ------------
  expect(await stored(page, CBIO_PREFIX), "no Connected Bio record before it is loaded").toHaveLength(0);
  await page.goto("/?sim=connected-bio-spaces&page=a2p1&inspect=1");
  expect(await page.locator(SIM).getAttribute("src")).toContain("/sim/connected-bio-spaces/");
  sim = page.frameLocator(SIM);
  const run = sim.locator('[data-test="run-button"]');
  await expect(run).toBeVisible({ timeout: LOAD_MS });
  await expect(page.getByTestId("inspector")).toBeVisible({ timeout: LOAD_MS });
  const floodFinal = await stored(page, FLOOD_PREFIX);
  // Run then Pause, as the student: two `populations.togglePlay`.
  await run.click();
  await expect.poll(async () => (await studentEvents(page, "populations.togglePlay")).length, { timeout: 300_000, intervals: [500] }).toBe(1);
  await run.click();
  await expect.poll(async () => (await studentEvents(page, "populations.togglePlay")).length, { timeout: 300_000, intervals: [500] }).toBe(2);
  const cbioLive = await record(page);
  for (const e of cbioLive.filter((x) => x.kind === "student-event")) expect(e.actor).toBe("student");
  expect(cbioLive.find((e) => e.kind === "session")?.sim).toBe("connected-bio-spaces");
  // Run count 0: Connected Bio has no run lifecycle, and the Runs tab says so.
  expect(await runCards(page), "Connected Bio: no run").toHaveLength(0);
  await expect(page.getByTestId("inspector-runs-empty")).toHaveText("This simulation has no run lifecycle, so no runs are derived.");

  // Each from its own store.
  const cbioStored = await stored(page, CBIO_PREFIX);
  expect(names(cbioStored)).toContain("populations.togglePlay");
  expect(names(cbioStored)).not.toContain("SparkPlaced");
  expect(names(cbioStored)).not.toContain("RainIntensityUpdated");
  expect(await stored(page, WILDFIRE_PREFIX)).toEqual(wildfireStored);
  expect(await stored(page, FLOOD_PREFIX)).toEqual(floodFinal);
  expect(names(floodFinal)).not.toContain("populations.togglePlay");
  expect(names(wildfireStored)).not.toContain("populations.togglePlay");
});

test("M3b: after ten minutes of a running Connected Bio population, a wildfire page in the same profile still reports its record as persisted", async ({ page }) => {
  test.setTimeout(60 * 60_000);
  await page.goto("/?sim=connected-bio-spaces&page=a2p1");
  const sim = page.frameLocator(SIM);
  const run = sim.locator('[data-test="run-button"]');
  await expect(run).toBeVisible({ timeout: LOAD_MS });
  await run.click();
  await expect.poll(async () => (await studentEvents(page, "populations.togglePlay")).length, { timeout: 300_000, intervals: [500] }).toBe(1);
  // The population really runs: populations.js's own step events, read-only.
  const frame = page.frames().find((f) => f.url().includes("/sim/connected-bio-spaces/index.html"))!;
  await frame.evaluate(() => {
    (window as any).__m3bSteps = 0;
    document.addEventListener("environment-step", () => (window as any).__m3bSteps++);
  });
  const before = (await record(page)).length;
  await page.waitForTimeout(10 * 60_000);
  const steps = await frame.evaluate(() => (window as any).__m3bSteps as number);
  const after = await record(page);
  const cbioStored = await stored(page, CBIO_PREFIX);
  const bytes = await page.evaluate(() => Object.entries(localStorage).reduce((n, [k, v]) => n + k.length + String(v).length, 0));
  console.log("M3B ten minutes", JSON.stringify({ steps, entriesBefore: before, entriesAfter: after.length, stored: cbioStored.length, localStorageChars: bytes }));
  expect(steps, "the population model stepped while it ran").toBeGreaterThan(0);
  // Still running: nothing paused it (one togglePlay only).
  expect((await studentEvents(page, "populations.togglePlay")).length).toBe(1);
  expect(after.find((e) => e.kind === "session")?.persisted, "Connected Bio's own record is persisted").toBe(true);

  // A wildfire page in the same profile.
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  expect(await page.locator(SIM).getAttribute("src")).toContain("/sim/wildfire-model/");
  const wildfire = await record(page);
  const session = wildfire.filter((e) => e.kind === "session").at(-1);
  expect(session, "wildfire's session entry").toBeDefined();
  expect(session!.persisted, "wildfire reports its record as persisted").toBe(true);
  expect(session!.sim, "wildfire's session entry carries no sim tag").toBeUndefined();
  // And it is: a student event made now is found under wildfire's prefix.
  await page.frameLocator(SIM).locator('[data-testid="spark-button"]').click();
  await expect.poll(async () => names(await stored(page, WILDFIRE_PREFIX)), { timeout: 60_000 }).toContain("SparkButtonClicked");
  expect((await stored(page, CBIO_PREFIX)).length, "Connected Bio's record is still there").toBeGreaterThanOrEqual(cbioStored.length);
});
