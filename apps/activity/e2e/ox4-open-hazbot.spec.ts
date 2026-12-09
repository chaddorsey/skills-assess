// Plan 021, unit OX4 (docs/completion/021-OX4.md; plan 021 section 8, OX4's browser metric): a counterclaim posed on the
// open page's past map (`open:past`) after a completed run, by the situations table (row R-prove), in the "Prove me
// wrong" card. Before OX4 the card never fired on `page=open` (gap G9: it was mounted with the host page `open`, whose
// counterable set is empty).
//
// URL: the open page with what situations=1 needs (claims, statements, facts, tiers), open-statements=1 (each map its
// own view page) and prove=1. No question is set, so relevance is null and every counterclaim of the past map is in the
// pool (OX-D7 (b): the PW1 rule with no question). The student (this spec, pressing as a student's hand does): the Maps
// tab, Past; Heavy rain, a Long storm; Start; the run ends by itself; then nothing (no act), so the visit's one card comes
// a quiet interval after the end and the counterclaim a quiet interval after that card. Expected: a support whose
// decisionKey is `R-prove:<seq>:<claim>` with the claim one of the past map's counterclaims, and the card at the bottom
// right showing that claim's approved words; the record keeps the rung `open`.
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { FLOOD_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const OPEN_URL = "/?sim=flooding-model&page=open&open=1&claims=1&statements=1&facts=1&tiers=1&situations=1&open-statements=1&prove=1";
const LOAD_MS = 180_000;
const RUN_MS = 300_000;
const STEP_MS = 30_000;
const SHOTS = new URL("../../../docs/completion/021-OX4-shots/", import.meta.url);
const PAST = ["ST-F-002", "ST-F-005", "ST-F-006", "ST-F-009", "ST-F-010", "ST-F-012"];

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const sim = (page: Page) =>
  floodFrame(page).evaluate(() => {
    const s = (window as any).stores.simulation;
    return { timePeriod: s.config.timePeriod as string, dataReady: !!s.dataReady, days: s.rainDurationInDays as number };
  });
async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: STEP_MS });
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
  await frame.getByRole("option", { name: word, exact: true }).click({ timeout: STEP_MS });
  await expect(frame.getByRole("option")).toHaveCount(0, { timeout: 10_000 });
  await expect(frame.locator(".MuiBackdrop-root, .MuiPopover-root, .MuiMenu-root")).toHaveCount(0, { timeout: 10_000 });
}

test.use({ viewport: { width: 1440, height: 900 } });

test("open page, prove=1: a counterclaim of the past map comes up in the Prove me wrong card on open:past after a completed run", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(OPEN_URL, { timeout: LOAD_MS });
  const frame = page.frameLocator(SIM);
  const start = frame.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => sim(page).then((s) => s.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await expect.poll(() => page.evaluate(() => typeof (window as any).__hazbot?.prove), { timeout: STEP_MS, intervals: [250] }).toBe("object");
  expect(await page.evaluate(() => (window as any).__hazbot.proveRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.openStatements.page())).toBe("open:present");
  expect(await page.evaluate(() => (window as any).__hazbot.prove.counterable())).toEqual(["ST-F-009", "ST-F-015", "ST-F-016", "ST-F-017", "ST-F-020"]);

  // The Maps tab, Past.
  const tabs = await floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs as string[]);
  await clickCentre(page, frame.getByRole("tab").nth(tabs.indexOf("maps")));
  await expect(frame.getByText(/^(Past|Present|Future)$/)).toHaveCount(3, { timeout: STEP_MS });
  await clickCentre(page, frame.getByText("Past", { exact: true }));
  await expect.poll(() => sim(page).then((s) => s.timePeriod === "past" && s.dataReady), { timeout: 60_000, intervals: [250] }).toBe(true);
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.openStatements.page()), { timeout: STEP_MS }).toBe("open:past");
  expect(await page.evaluate(() => (window as any).__hazbot.prove.counterable())).toEqual(PAST);

  // Heavy rain, a Long storm, Start; the run to its natural end.
  await slideTo(page, frame, "rain-intensity", "Heavy");
  for (let i = 0; i < 3 && (await sim(page)).days !== 3; i++) {
    await pickStorm(page, frame, "Long");
    await page.waitForTimeout(500);
  }
  await expect.poll(() => sim(page).then((s) => s.days), { timeout: 10_000 }).toBe(3);
  const started = (await events(page, "SimulationStarted")).length;
  await clickCentre(page, start);
  await expect.poll(async () => (await events(page, "SimulationStarted")).length, { timeout: 60_000, intervals: [250] }).toBe(started + 1);
  expect((await events(page, "SimulationStarted")).at(-1).data).toMatchObject({ activeTimePeriod: "past", rainIntensity: "heavy" });
  await expect.poll(async () => (await events(page, "SimulationEnded")).filter((e) => e.data?.reason === "ByItself").length, { timeout: RUN_MS, intervals: [1000] }).toBe(1);
  const endedAt = Date.now();

  // Nothing done: the counterclaim within 90 s of the end (the card's quiet interval, then the counterclaim's).
  const card = page.getByTestId("prove-card");
  await expect(card).toBeVisible({ timeout: 90_000 }).catch(async (err) => {
    console.log(`OX4-DIAG decisions ${JSON.stringify(await page.evaluate(() => (window as any).__hazbot.floodChooser?.decisions?.() ?? null))}`);
    throw err;
  });
  const rec = await record(page);
  const support = rec.filter((e) => e.kind === "support" && String(e.decisionKey).startsWith("R-prove:")).at(-1);
  console.log(`OX4-NOTES card ${Date.now() - endedAt} ms after the end; supports ${JSON.stringify(rec.filter((e) => e.kind === "support").map((s) => s.decisionKey))}`);
  expect(support).toBeTruthy();
  const claim = String(support.decisionKey).split(":").at(-1)!;
  expect(PAST).toContain(claim);
  const posing = rec.find((e) => e.kind === "statement" && e.response === null && e.supportSeq === support.seq);
  expect(posing).toMatchObject({ statementId: claim, rung: "open", presenter: "activity" });
  await expect(page.getByTestId("prove-heading")).toHaveText("Prove me wrong:");
  await expect(card).toHaveAttribute("data-statement", claim);
  await expect(page.getByTestId("prove-claim")).toHaveText(FLOOD_STATEMENTS.find((s) => s.id === claim)!.words);
  await page.waitForTimeout(8_000);
  await page.screenshot({ path: new URL("01-open-past-counterclaim.png", SHOTS).pathname });
  expect(errors).toEqual([]);
});
