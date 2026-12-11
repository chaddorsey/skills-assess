// Plan 020, unit WF5 (docs/completion/020-WF5.md): the wildfire engine's per-card reading of claim cards (`cards=1`,
// engine option `claimReading: "cards"`), live, on the wind page a2p4 with `engine=causal&notebook=1&cards=1` at
// 1440x900. The owner approved the review sheet's best guesses on 2026-12-11 ("Please do, yes."; plan 020's last
// section; docs/pedagogy/review/wildfire-engine-claim-cards-2026-12-11.md).
//
// Runs are SYNTHETIC, by the technique of wf1-wildfire.spec.ts: each run's SimulationStarted / SimulationEnded is posted
// from the simulation frame as the simulation's own LARA `log` messages (wind 0 mph, then 20 mph with the sparks in the
// same place: run 2 is the page's fair test), and so is ChartTabShown (the student opens the graph). Everything else is
// the student's own act on the page: writing a card, Edit, Still investigating, Save this run, the card's attach picker.
// The spec reads the record and the engine's decisions through __hazbot and never calls a handle to make anything happen.
//
//  WE-1: a wind card, the runs, then a second (vegetation) card: Hazbot does NOT affirm (row 5 still stands); editing
//        the wind card is the return, and Hazbot affirms with the approved row-7 words.
//  WE-2b: an "I claim" card, the runs, then Still investigating: no affirmation, the page not held, row 5 answered.
//  WE-5: an "I claim" card, the runs, run 2 saved and attached to the card "supports it": Hazbot affirms.
// Pictures to docs/completion/020-WF5-shots/.
import { mkdirSync, readFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 300_000;
const STEP_MS = 60_000;
const SEARCH = "?page=a2p4&engine=causal&notebook=1&cards=1";
const SHOTS = new URL("../../../docs/completion/020-WF5-shots/", import.meta.url);
// The approved row-7 words (engine/policy/words.ts WORDS.row7.affirm), unchanged by WF5.
const AFFIRM = "You changed one thing, checked the graph, and came back to your idea. That is how scientists work.";

const FIXTURE = readFileSync(new URL("../../../fixtures/wildfire-model/evidence-statement.jsonl", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as Record<string, any>);
const recorded = (name: string): any => structuredClone(FIXTURE.find((x) => x.kind === "student-event" && x.name === name)!.data);
const SPARKS = [
  { x: 0.25, y: 0.5, zoneIdx: 0, tpi: [-3.25, -1.5, 0.75] },
  { x: 0.75, y: 0.5, zoneIdx: 1, tpi: [2.5, 1.25, -0.5] },
];
const PLAINS = { vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" };

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
// The engine's per-card reading of run 2 (the fair test): CardReadingState.byRun (engine/state/cards.ts).
const run2 = async (page: Page): Promise<{ run: number; lookedAgain: number | null; returned: number | null } | null> =>
  page.evaluate(() => (window as any).__hazbot.engine.state()?.cards?.byRun.find((r: any) => r.run === 2) ?? null);
// Row 5's episode for run 2 (its support, keyed 5:<run 2's end>).
const row5Started = async (page: Page): Promise<boolean> => {
  const rec = await record(page);
  const end = rec.filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").at(-1)!.seq;
  return rec.some((e) => e.kind === "support" && e.intent === "notice" && e.target === "thinking-box" && e.decisionKey === `5:${end}`);
};
const affirmations = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "support" && e.intent === "affirm" && e.target === "thinking-box");
const pageHolds = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "support" && e.intent === "holdBack" && e.target === "thinking-box");
const shot = async (page: Page, name: string): Promise<void> => {
  mkdirSync(SHOTS, { recursive: true });
  await page.mouse.move(0, 0);
  await page.waitForTimeout(400);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
const liveFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html") && !x.url().includes("runSeed="));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
async function logFromFrame(page: Page, action: string, data: unknown): Promise<void> {
  const before = (await record(page)).length;
  await liveFrame(page).evaluate(([a, d]) => window.parent.postMessage({ type: "log", content: { action: a, data: d } }, window.location.origin), [action, data] as const);
  await expect.poll(async () => (await record(page)).slice(before).some((e) => e.kind === "student-event" && e.name === action), { timeout: STEP_MS }).toBe(true);
}
async function post(page: Page, mph: number, acres: readonly [number, number]): Promise<void> {
  const st = recorded("SimulationStarted");
  Object.assign(st, { preset: "plainsTwoZone", zones: [PLAINS, PLAINS], zonesCount: 2, sparks: SPARKS, windSpeed: mph * 0.2, wind: { speed: mph * 0.2, direction: 0, scaleFactor: 0.2 } });
  await logFromFrame(page, "SimulationStarted", st);
  const end = recorded("SimulationEnded");
  end.outcome.zones = end.outcome.zones.map((z: any, i: number) => ({ ...z, burnedAcres: acres[i], burnPercentage: (acres[i]! / 111_111) * 100 }));
  await logFromFrame(page, "SimulationEnded", end);
}
async function boot(page: Page): Promise<void> {
  await page.goto(`/${SEARCH}`, { waitUntil: "commit", timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine && (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForTimeout(1500);
  expect((await page.evaluate(() => (window as any).__hazbot.engine.status())).active).toBe(true);
}
async function write(page: Page, text: string): Promise<void> {
  await page.getByTestId("notebook-tab-claims").click();
  await page.getByTestId("wildfire-words-text").fill(text);
  await page.getByTestId("wildfire-words-save").click();
  await expect(page.getByTestId("wildfire-words-text")).toHaveValue("");
}
// The fair test: wind 0, then 20 mph, the sparks unchanged; the student opens the graph; row 5 then stands.
async function windTest(page: Page): Promise<void> {
  await post(page, 0, [9000, 9000]);
  await page.waitForTimeout(1500);
  await post(page, 20, [22000, 22000]);
  await logFromFrame(page, "ChartTabShown", null);
  expect((await page.evaluate(() => (window as any).__hazbot.engine.facts())).runs[1].fairTest).toMatchObject({ target: "wind-speed", fair: true });
  // Row 5 acts on the fair test (its notice episode on the thinking box starts).
  await expect.poll(() => row5Started(page), { timeout: 120_000, intervals: [1_000] }).toBe(true);
  expect(await run2(page)).toEqual({ run: 2, lookedAgain: null, returned: null });
}
const card = (page: Page, id: string) => page.locator(`[data-testid="claim-card"][data-claim="${id}"]`);

test.use({ viewport: { width: 1440, height: 900 } });

test("WE-1: a second card after the fair test is not a return; editing the first card is, and Hazbot affirms", async ({ page }) => {
  test.setTimeout(LOAD_MS + 420_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page);
  await write(page, "A stronger wind makes the fire spread faster.");
  await windTest(page);
  await write(page, "Grass burns faster than shrub.");
  await expect(card(page, "claim-2")).toBeVisible();
  // Past the debounce, the quiet interval and any open episode: no affirmation; the new card is no return for run 2.
  await page.waitForTimeout(30_000);
  expect(await run2(page)).toEqual({ run: 2, lookedAgain: null, returned: null });
  expect(await affirmations(page)).toEqual([]);
  await shot(page, "01-we1-second-card-no-affirmation");
  await card(page, "claim-1").getByTestId("claim-edit").click();
  await card(page, "claim-1").getByTestId("claim-edit-text").fill("A stronger wind makes the fire spread much faster.");
  await card(page, "claim-1").getByTestId("claim-edit-save").click();
  await expect.poll(async () => (await affirmations(page)).length, { timeout: 150_000, intervals: [1_000] }).toBe(1);
  await expect(page.getByTestId("engine-card-text")).toHaveText(AFFIRM, { timeout: STEP_MS });
  await shot(page, "02-we1-edit-affirmed");
  expect(errors).toEqual([]);
});

test("WE-2b: Still investigating after the fair test: no affirmation, the page is not held", async ({ page }) => {
  test.setTimeout(LOAD_MS + 300_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page);
  await write(page, "Wind makes the fire bigger.");
  await windTest(page);
  await card(page, "claim-1").getByTestId("claim-still").click();
  await expect(card(page, "claim-1").getByTestId("claim-form")).toHaveText("I think");
  // Row 5 is answered (looked at again), but there is no return for row 7.
  await expect.poll(async () => (await run2(page))?.lookedAgain ?? null, { timeout: STEP_MS }).not.toBeNull();
  expect((await run2(page))!.returned).toBeNull();
  await page.waitForTimeout(45_000);
  expect(await affirmations(page)).toEqual([]);
  expect(await pageHolds(page)).toEqual([]);
  expect(await page.getByText(AFFIRM).count()).toBe(0);
  await shot(page, "03-we2b-still-investigating-no-affirmation");
  expect(errors).toEqual([]);
});

test("WE-5: the fair run saved and attached to the card is a return, and Hazbot affirms", async ({ page }) => {
  test.setTimeout(LOAD_MS + 300_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page);
  await write(page, "A stronger wind makes the fire spread faster.");
  await windTest(page);
  const save = page.locator('[data-testid="saved-runs-save-run"]').first();
  await expect(save).toBeVisible();
  await save.click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length).toBe(1);
  await page.keyboard.press("Escape");
  const rec = await record(page);
  const saved = rec.find((e) => e.kind === "saved");
  const run2Start = rec.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1)!.seq;
  expect(saved.startedSeq).toBe(run2Start);
  await page.getByTestId("notebook-tab-claims").click();
  const c = card(page, "claim-1");
  await c.getByTestId("claim-1-attach-open").click();
  await c.locator(`[data-testid="claim-1-picker-check"][data-item="${saved.item}"]`).check();
  await c.locator(`[data-testid="claim-1-picker-stance"][data-item="${saved.item}"]`).selectOption("supports");
  await c.getByTestId("claim-1-picker-attach").click();
  await expect.poll(async () => (await affirmations(page)).length, { timeout: 150_000, intervals: [1_000] }).toBe(1);
  await expect(page.getByTestId("engine-card-text")).toHaveText(AFFIRM, { timeout: STEP_MS });
  await shot(page, "04-we5-attached-affirmed");
  expect(errors).toEqual([]);
});
