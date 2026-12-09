// Plan 019, unit F5 (docs/completion/019-F5.md): the open flood page's statements, behind open-statements=1, with
// what the situations table needs (claims=1, statements=1, facts=1, tiers=1, situations=1; as flood-situations.spec.ts).
//
// The student (the test, clicking as a student's hand does: tools/e2e/pointer.ts clickAsStudent) opens the Maps tab,
// sets High water, Heavy rain and a Long (3-day) storm, switches the map to Past with the simulation's own Time Period
// button, presses Start, watches the run past hour 96 (the peak) and pauses it. Within 25 s of the pause the rules pose
// ONE card, and its statement's `pages` include a past page (a1p7, a2p1, a2p6). The student presses Restart, switches
// to Present, runs and pauses the same way: a card of a present page. Then Restart, Future, a run paused past the peak:
// a card whose statement's `pages` include a future page (a5p4, a5p5). The synthetic expectation, with the statements
// it names, is src/features/open-statements.test.ts ("past, then present, then future": ST-F-042, ST-F-014, ST-F-027;
// ST-F-027's moment reads the present run as its other arm). Every entry keeps the rung `open`; nothing of tier operate
// is dispatched. The card is never answered here: its being posed is what the unit asks.
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { ACTION_SPECS, FLOOD_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 120_000;
const RUN_MS = 120_000;
const URL_ON = "/?sim=flooding-model&page=open&open=1&claims=1&statements=1&facts=1&tiers=1&situations=1&open-statements=1";
// Plan 020, unit PA3 (named edit; was present with a4p7 and future with a5p4): the retired pages leave the lists.
const MAPS: Record<string, readonly string[]> = { past: ["a1p7", "a2p1", "a2p6"], present: ["a3p4", "a4p5", "a5p2"], future: ["a5p5"] };
const pagesOf = (id: string): readonly string[] => (FLOOD_STATEMENTS as readonly { id: string; pages: readonly string[] }[]).find((s) => s.id === id)?.pages ?? [];

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const sim = (page: Page) => floodFrame(page).evaluate(() => {
  const s = (window as any).stores.simulation;
  return { timePeriod: s.config.timePeriod as string, started: !!s.simulationStarted, running: !!s.simulationRunning, hour: s.timeInHours as number, dataReady: !!s.dataReady };
});

async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: 30_000 });
  const b = (await l.boundingBox())!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}
async function slideTo(page: Page, frame: FrameLocator, testId: string, label: string): Promise<void> {
  const root = frame.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await clickAsStudent(page, mark.x + mark.width / 2, rail.y + rail.height / 2);
}
async function pickStorm(page: Page, frame: FrameLocator, word: string): Promise<void> {
  await clickCentre(page, frame.locator('[data-testid="rain-duration-select"]'));
  // Playwright's own click on the option (a pointer click, as flood-open.spec.ts picks it): a press at the option's
  // box centre landed on "Very Long" on this page, whose menu offers four lengths.
  await frame.getByRole("option", { name: word, exact: true }).click({ timeout: 30_000 });
  await expect(frame.getByRole("option")).toHaveCount(0, { timeout: 10_000 });
  await expect(frame.locator(".MuiBackdrop-root, .MuiPopover-root, .MuiMenu-root")).toHaveCount(0, { timeout: 10_000 });
}

test.use({ viewport: { width: 1440, height: 900 } });

test("open-statements=1 on the open page: a run paused past the peak on each map poses one card by the rules, of a page that uses the map in view", async ({ page }) => {
  test.setTimeout(600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL_ON);
  const frame = page.frameLocator(SIM);
  const start = frame.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => sim(page).then((s) => s.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await expect(page.getByTestId("surface")).toHaveAttribute("data-statements", "flood");
  expect(await page.evaluate(() => (window as any).__hazbot.openStatements.page())).toBe("open:present");
  expect(await page.evaluate(() => (window as any).__hazbot.floodChooser.status())).toEqual({ source: "situations", delivered: 0, refused: 0, suppressed: 0, pending: 0 });

  // The student: the Maps tab (the Time Period buttons are on it), High water, Heavy rain, Long (3 days).
  await slideTo(page, frame, "starting-water-level", "High");
  await slideTo(page, frame, "rain-intensity", "Heavy");
  // The open page offers four storm lengths; a press can land on a neighbouring option while the menu settles (seen
  // once: Very Long). The student looks and picks again: at most three tries, each checked.
  const days = () => floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays as number);
  for (let i = 0; i < 3 && (await days()) !== 3; i++) {
    await pickStorm(page, frame, "Long");
    await page.waitForTimeout(500);
  }
  await expect.poll(days, { timeout: 10_000 }).toBe(3);
  const tabs = await floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs as string[]);
  await clickCentre(page, frame.getByRole("tab").nth(tabs.indexOf("maps")));
  await expect(frame.getByText(/^(Past|Present|Future)$/)).toHaveCount(3, { timeout: 30_000 });

  const posed: { map: string; statement: string; pages: readonly string[]; support: any }[] = [];
  async function onMap(map: "past" | "present" | "future", title: string): Promise<void> {
    // The map, switched with the simulation's own button (none for the page's own map, present).
    if ((await sim(page)).timePeriod !== map) {
      await clickCentre(page, frame.getByText(title, { exact: true }));
      await expect.poll(() => sim(page).then((s) => s.timePeriod === map && s.dataReady), { timeout: 60_000, intervals: [250] }).toBe(true);
      await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "TimePeriodChanged" && e.data?.value === map).length, { timeout: 30_000 }).toBe(1);
    }
    expect(await page.evaluate(() => (window as any).__hazbot.openStatements.page())).toBe(`open:${map}`);
    const supportsBefore = (await record(page)).filter((e) => e.kind === "support").length;
    const startedBefore = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").length;
    await clickCentre(page, start);
    await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").length, { timeout: 60_000, intervals: [250] }).toBe(startedBefore + 1);
    const run = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1);
    expect(run.data).toMatchObject({ rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "high", activeTimePeriod: map });
    // Watched past hour 96 (the peak), then paused.
    await floodFrame(page).waitForFunction(() => (window as any).stores.simulation.timeInHours >= 110, undefined, { polling: 100, timeout: RUN_MS });
    await clickCentre(page, start);
    await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStopped").length, { timeout: 30_000, intervals: [100] }).toBeGreaterThan(0);
    const stop = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStopped").at(-1);
    await expect.poll(async () => (await record(page)).some((e) => e.kind === "time-course" && e.readAt === "pause" && e.endedSeq === stop.seq), { timeout: 30_000 }).toBe(true);
    // Within 25 s of the pause: one more support from the rules, and the card shows its statement.
    await expect.poll(async () => (await record(page)).filter((e) => e.kind === "support").length, { timeout: 25_000, intervals: [250] }).toBe(supportsBefore + 1);
    const support = (await record(page)).filter((e) => e.kind === "support").at(-1);
    expect(support).toMatchObject({ source: "rules", presenter: "activity", rung: "open" });
    expect(support.decisionKey).toMatch(/^R-card:/);
    await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", support.target, { timeout: 10_000 });
    posed.push({ map, statement: support.target, pages: pagesOf(support.target), support });
    console.log(`F5 ${map}: posed ${support.target} [${pagesOf(support.target).join(",")}] ${support.decisionKey}, ${support.at - stop.at} ms after the pause at hour ${stop.data?.outcome?.timeInHours}`);
    expect(pagesOf(support.target).some((p) => MAPS[map]!.includes(p)), `${support.target}'s pages include a ${map} page`).toBe(true);
    // Restart (the next switch needs it).
    await clickCentre(page, frame.locator('[data-testid="restart-button"]'));
    await expect.poll(() => sim(page).then((s) => !s.started && s.hour === 0), { timeout: 30_000, intervals: [250] }).toBe(true);
  }

  await onMap("past", "Past");
  await onMap("present", "Present");
  await onMap("future", "Future");

  const rec = await record(page);
  console.log(`F5 decisions: ${JSON.stringify(await page.evaluate(() => (window as any).__hazbot.floodChooser.decisions().map((d: any) => `${d.decisionKey} ${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`)))}`);
  expect(posed.map((p) => p.map)).toEqual(["past", "present", "future"]);
  // The record keeps the rung `open` everywhere (the view is the readers' copy only).
  expect(rec.filter((e) => e.kind !== "session" && e.rung !== "open")).toEqual([]);
  const dispatched = rec.filter((e) => e.kind === "action-dispatched");
  expect(dispatched.filter((e) => (ACTION_SPECS as any)[e.action.type]?.tier === "operate")).toEqual([]);
  expect(errors).toEqual([]);
});
