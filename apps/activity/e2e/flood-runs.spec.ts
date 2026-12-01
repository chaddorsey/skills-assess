// Plan 004, unit S5: one full flood run in the browser gives exactly one
// completed run in the inspector's Runs tab, formatted by flood's formatter
// (sims/flooding-model/run-data.ts). Flood has no engine, so the Runs tab is
// the generic view (K9).
//
// The test acts as the student: it sets heavy rain and the Long storm on A2P1
// (the inputs S3 found to flood) and presses Start. Hazbot presses nothing in
// flood (plan 004, Boundaries). The network guard (tools/e2e/fixtures) fails
// the test on any request beyond localhost and Google Fonts.
//
// Timeouts come from S3's measurements (docs/completion/S3.md, measurement 6):
// a page load took 75–261 s and one full run 821–930 s headless on a shared,
// loaded machine. The suite default (600 s) is shorter than one run. Budgets
// here: load 900 s, run 2 × 930 s, test 3,000 s in all.
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 900_000;
const RUN_MS = 2 * 930_000;

interface Entry {
  readonly seq: number;
  readonly kind: string;
  readonly name?: string;
  readonly actor?: string;
  readonly data?: { reason?: string };
}

const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const record = (page: Page): Promise<Entry[]> => page.evaluate(() => (window as any).__hazbot.record());
const studentEvents = async (page: Page, name: string) =>
  (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);

// As the student: the slider's mark label's x, on the slider's rail (S3).
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel", { hasText: label }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("one full flood run gives exactly one completed run in the inspector's Runs tab, in flood's format", async ({ page }) => {
  test.setTimeout(3_000_000);
  await page.goto("/?sim=flooding-model&page=a2p1&inspect=1");
  await expect(page.getByTestId("inspector")).toBeVisible({ timeout: LOAD_MS });
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect
    .poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] })
    .toBe(true);
  await expect(start).toBeEnabled({ timeout: 300_000 });

  // Flood has no engine: no Learner, Policy or Ladder tab; before any run the
  // Runs tab says no run is complete yet.
  for (const t of ["learner", "policy", "ladder"]) await expect(page.getByTestId(`inspector-tab-${t}`)).toBeHidden();
  await page.getByTestId("inspector-tab-runs").click();
  await expect(page.getByTestId("inspector-runs-empty")).toHaveText("No completed run yet.");

  // The student sets heavy rain and the Long storm, then presses Start.
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await expect.poll(async () => (await studentEvents(page, "RainIntensityUpdated")).length, { timeout: 60_000 }).toBe(1);
  await sim.locator('[data-testid="rain-duration-select"]').click();
  await sim.getByRole("option", { name: "Long", exact: true }).click();
  await expect.poll(async () => (await studentEvents(page, "StormDurationUpdated")).length, { timeout: 60_000 }).toBe(1);
  await start.click();
  await expect.poll(async () => (await studentEvents(page, "SimulationStarted")).length, { timeout: 60_000 }).toBe(1);
  const runStart = Date.now();

  // The natural end.
  await expect
    .poll(async () => (await studentEvents(page, "SimulationEnded")).some((e) => e.data?.reason === "ByItself"), {
      timeout: RUN_MS,
      intervals: [5000],
    })
    .toBe(true);
  console.log(`run took ${Math.round((Date.now() - runStart) / 1000)} s`);

  const entries = await record(page);
  expect(entries.filter((e) => e.kind === "abandoned")).toHaveLength(0);
  for (const e of entries.filter((x) => x.kind === "student-event")) expect(e.actor).toBe("student");

  // Exactly one completed run, as flood's formatter shows it.
  await page.getByTestId("inspector-tab-runs").click();
  const cards = page.getByTestId("inspector-run");
  await expect(cards).toHaveCount(1);
  const card = cards.first();
  await expect(card.getByRole("heading", { name: "Run 1" })).toBeVisible();
  await expect(page.getByTestId("inspector-runs-empty")).toHaveCount(0);
  const text = (await card.innerText()).replace(/\s+/g, " ");
  console.log(`run card: ${text}`);
  expect(text).toContain("a2p1");
  for (const s of ["rain heavy", "storm 3 days", "starting water level medium", "time period past", "levees at start 0", "ended day 14 of 14"]) {
    expect(text).toContain(s);
  }
  expect(text).toMatch(/flooded area at end [\d,]+ ac \(the log carries no peak\)/);
  expect(text).toMatch(/gauge 1 river depth [\d.]+ m at start, [\d.]+ m at end/);
});
