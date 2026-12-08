// Plan 019, unit G2d (docs/completion/019-G2d.md, task 3; docs/completion/019-F5.md, "The seeded posings of
// m-lab.spec.ts and companion-saved-runs.spec.ts"): a REAL posing of ST-F-034 and of ST-F-011 on the open flood page,
// through the product's page rule, with nothing seeded. Those two specs seed an unanswered posing into the stored
// record because, when they were written, `floodPoseProblem` refused every statement on page `open`. Since F5, with
// `open-statements=1`, a statement of a past page (both are statements of a2p6) may be posed once the student has
// switched the map to Past and completed a run there (src/features/open-statements.test.ts, "the card's page rule on
// the open page").
//
// URL: `page=open&open=1&statements=1&facts=1&open-statements=1` (the switches those two specs use, plus
// open-statements=1; no situations=1, so nothing poses by rule and the card is posed through the card's own handle,
// which asks the page rule first, `whyNot`). The student (this spec, pressing as a student's hand does,
// tools/e2e/pointer.ts): on the present map both statements are refused "not a statement of this page (open:present)";
// High water, Heavy rain, a Short storm, the Maps tab, Past; before a run, refused by amendment 11; Start; the run ends
// by itself; then ST-F-034 is posed and the card shows its approved words; the student agrees citing run 1 (the card's
// own picker); then ST-F-011 is posed and shown. The record keeps the rung `open` throughout.
//
// Every wait is bounded; the test's timeout is 5 minutes.
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { FLOOD_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const URL = "/?sim=flooding-model&page=open&open=1&statements=1&facts=1&open-statements=1";
const TEST_MS = 300_000;
const LOAD_MS = 120_000;
const RUN_MS = 150_000;
const STEP_MS = 30_000;
const wordsOf = (id: string): string => FLOOD_STATEMENTS.find((s) => s.id === id)!.words;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const whyNot = (page: Page, id: string): Promise<string | null> => page.evaluate((x) => (window as any).__hazbot.statement.whyNot(x), id);
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const sim = (page: Page) =>
  floodFrame(page).evaluate(() => {
    const s = (window as any).stores.simulation;
    return { timePeriod: s.config.timePeriod as string, started: !!s.simulationStarted, dataReady: !!s.dataReady, days: s.rainDurationInDays as number };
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

test("open page, open-statements=1: ST-F-034 and ST-F-011 posed for real after a completed run on the past map (no seed)", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL, { timeout: LOAD_MS });
  const frame = page.frameLocator(SIM);
  const start = frame.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => sim(page).then((s) => s.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await expect.poll(() => page.evaluate(() => typeof (window as any).__hazbot?.statement), { timeout: STEP_MS, intervals: [250] }).toBe("object");
  // Nothing seeded: no posing in the record, no card.
  expect((await record(page)).filter((e) => e.kind === "statement")).toEqual([]);
  expect(await page.evaluate(() => (window as any).__hazbot.openStatementsRefused ?? null)).toBeNull();

  // The page's own map (present): both are statements of a2p6, a past page.
  expect(await page.evaluate(() => (window as any).__hazbot.openStatements.page())).toBe("open:present");
  expect(await whyNot(page, "ST-F-034")).toBe("ST-F-034 is not a statement of this page (open:present)");
  expect(await whyNot(page, "ST-F-011")).toBe("ST-F-011 is not a statement of this page (open:present)");

  // The student: High water, Heavy rain, a Short storm (so the run ends by itself soon), the Maps tab, Past.
  await slideTo(page, frame, "starting-water-level", "High");
  await slideTo(page, frame, "rain-intensity", "Heavy");
  for (let i = 0; i < 3 && (await sim(page)).days !== 1; i++) {
    await pickStorm(page, frame, "Short");
    await page.waitForTimeout(500);
  }
  await expect.poll(() => sim(page).then((s) => s.days), { timeout: 10_000 }).toBe(1);
  const tabs = await floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs as string[]);
  await clickCentre(page, frame.getByRole("tab").nth(tabs.indexOf("maps")));
  await expect(frame.getByText(/^(Past|Present|Future)$/)).toHaveCount(3, { timeout: STEP_MS });
  await clickCentre(page, frame.getByText("Past", { exact: true }));
  await expect.poll(() => sim(page).then((s) => s.timePeriod === "past" && s.dataReady), { timeout: 60_000, intervals: [250] }).toBe(true);
  await expect.poll(async () => (await events(page, "TimePeriodChanged")).filter((e) => e.data?.value === "past").length, { timeout: STEP_MS }).toBe(1);
  expect(await page.evaluate(() => (window as any).__hazbot.openStatements.page())).toBe("open:past");
  // On the past map, before any run: amendment 11.
  expect(await whyNot(page, "ST-F-034")).toBe("no run has been completed yet (plan 007 amendment 11)");

  // Run 1 on the past map, to its own end.
  const started = (await events(page, "SimulationStarted")).length;
  await clickCentre(page, start);
  await expect.poll(async () => (await events(page, "SimulationStarted")).length, { timeout: 60_000, intervals: [250] }).toBe(started + 1);
  expect((await events(page, "SimulationStarted")).at(-1).data).toMatchObject({ activeTimePeriod: "past", startingWaterLevel: "high", rainIntensity: "heavy" });
  expect(await whyNot(page, "ST-F-034")).toBe("a run is in progress");
  await expect.poll(async () => (await events(page, "SimulationEnded")).filter((e) => e.data?.reason === "ByItself").length, { timeout: RUN_MS, intervals: [500] }).toBe(1);
  await expect.poll(() => whyNot(page, "ST-F-034"), { timeout: STEP_MS, intervals: [250] }).toBeNull();
  expect(await whyNot(page, "ST-F-011")).toBeNull();

  // ST-F-034: posed through the card's own handle (the page rule first), shown in its approved words.
  const posed34 = await page.evaluate(() => (window as any).__hazbot.statement.pose("ST-F-034"));
  expect(posed34).toMatchObject({ statementId: "ST-F-034" });
  const card = page.getByTestId("statement-card");
  await expect(card).toHaveAttribute("data-statement", "ST-F-034", { timeout: STEP_MS });
  await expect(card.getByText(wordsOf("ST-F-034"), { exact: true })).toBeVisible({ timeout: STEP_MS });
  await page.screenshot({ path: test.info().outputPath("open-posing-ST-F-034.png") });
  // The student agrees, citing run 1 (the card's picker lists the completed run).
  const runs = await page.evaluate(() => (window as any).__hazbot.statement.runs());
  expect(runs.map((r: any) => r.run)).toEqual([1]);
  await card.getByTestId("statement-agree").click({ timeout: STEP_MS });
  // The picker starts on "Choose a run"; the student picks run 1.
  await card.getByTestId("statement-run").selectOption({ index: 1 });
  await card.getByTestId("statement-use-run").click({ timeout: STEP_MS });
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response !== null).length, { timeout: STEP_MS }).toBe(1);
  const answer = (await record(page)).find((e) => e.kind === "statement" && e.response !== null);
  expect(answer).toMatchObject({ statementId: "ST-F-034", posedSeq: posed34.posedSeq, response: "agree", evidence: [{ kind: "run", run: 1 }], rung: "open" });

  // ST-F-011: posed and shown the same way.
  const posed11 = await page.evaluate(() => (window as any).__hazbot.statement.pose("ST-F-011"));
  expect(posed11).toMatchObject({ statementId: "ST-F-011" });
  await expect(card).toHaveAttribute("data-statement", "ST-F-011", { timeout: STEP_MS });
  await expect(card.getByText(wordsOf("ST-F-011"), { exact: true })).toBeVisible({ timeout: STEP_MS });
  await page.screenshot({ path: test.info().outputPath("open-posing-ST-F-011.png") });

  const rec = await record(page);
  const posings = rec.filter((e) => e.kind === "statement" && e.response === null);
  console.log("G2D-POSINGS", JSON.stringify(posings.map((e) => [e.seq, e.statementId, e.rung, e.supportSeq])));
  expect(posings.map((e) => [e.statementId, e.rung])).toEqual([
    ["ST-F-034", "open"],
    ["ST-F-011", "open"],
  ]);
  expect(rec.filter((e) => e.kind !== "session" && e.rung !== "open")).toEqual([]);
  expect(errors).toEqual([]);
});
