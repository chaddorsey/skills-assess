// Plan 020, unit WF7 (docs/completion/020-WF7.md; plan 020, "The owner approves building wildfire's starter (WE-4) on the
// best guesses (2026-12-11, verbatim)": "build it"): wildfire's sentence starter under the claim-card box, live, on the
// wind page a2p4 with the defaults profile (`defaults=on`: engine=causal, notebook=1, starters=1, cards=1, ...).
//
//  - Fit: at 1440x900 and 1280x800 the starter sits inside the notebook column; nothing in it is past the notebook's
//    right edge and the page does not scroll sideways (docs/completion/024-NB2.md on what widened the notebook before).
//  - The terrain card: "If I increase terrain steepness, then the fire's spread will increase." made with the starter,
//    then the wind test (0 mph, then 20 mph, the sparks in place) and the graph: Hazbot stays quiet (no row 5 episode;
//    the engine reads run 2 as not about the card).
//  - The wind-speed card, the same runs: row 5 acts (its notice episode on the thinking box starts).
//
// Runs are SYNTHETIC, by wf5-engine-cards.spec.ts's technique: SimulationStarted / SimulationEnded / ChartTabShown posted
// from the simulation frame as the simulation's own LARA `log` messages. The card is made by the student's own acts:
// the three lists and Save. Pictures to docs/completion/020-WF7-shots/.
import { mkdirSync, readFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 300_000;
const STEP_MS = 60_000;
const SEARCH = "?page=a2p4&defaults=on";
const SHOTS = new URL("../../../docs/completion/020-WF7-shots/", import.meta.url);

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
const run2 = async (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.engine.state()?.cards?.byRun.find((r: any) => r.run === 2) ?? null);
const row5Started = async (page: Page): Promise<boolean> => {
  const rec = await record(page);
  const end = rec.filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").at(-1)!.seq;
  return rec.some((e) => e.kind === "support" && e.decisionKey === `5:${end}`);
};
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
  const d = await page.evaluate(() => (window as any).__hazbot.defaults);
  expect(d.added).toEqual(expect.arrayContaining(["engine=causal", "starters=1", "notebook=1", "cards=1"]));
  expect((await page.evaluate(() => (window as any).__hazbot.engine.status())).active).toBe(true);
}
// The student makes a card with the starter: the three lists, then Save.
async function starterCard(page: Page, variable: string, outcome: string, sentence: string): Promise<void> {
  await page.getByTestId("notebook-tab-claims").click();
  await page.getByTestId("wildfire-words-starter-variable").selectOption(variable);
  await page.getByTestId("wildfire-words-starter-outcome").selectOption(outcome);
  await page.getByTestId("wildfire-words-starter-direction").selectOption("increase");
  await expect(page.getByTestId("wildfire-words-text")).toHaveValue(sentence);
  await page.getByTestId("wildfire-words-save").click();
  await expect(page.getByTestId("wildfire-words-text")).toHaveValue("");
  const card = (await record(page)).filter((e) => e.kind === "thinking").at(-1)!;
  expect(card).toMatchObject({ claim: "claim-1", text: sentence, frame: null, starter: { variable, outcome, direction: "increase" } });
}
async function windTest(page: Page): Promise<void> {
  await post(page, 0, [9000, 9000]);
  await page.waitForTimeout(1500);
  await post(page, 20, [22000, 22000]);
  await logFromFrame(page, "ChartTabShown", null);
  expect((await page.evaluate(() => (window as any).__hazbot.engine.facts())).runs[1].fairTest).toMatchObject({ target: "wind-speed", fair: true });
}
// Everything in the starter is inside the notebook column, and the page does not scroll sideways.
async function fits(page: Page): Promise<{ starter: number; notebookRight: number; past: string[]; pageWide: boolean; overflow: boolean }> {
  return page.evaluate(() => {
    const nb = document.querySelector(".notebook")!.getBoundingClientRect();
    const fs = document.querySelector<HTMLElement>('[data-testid="wildfire-words-starter"]')!;
    const past = [fs, ...fs.querySelectorAll<HTMLElement>("*")].filter((e) => e.getBoundingClientRect().right > nb.right + 0.5).map((e) => `${e.tagName}#${e.id}`);
    return { starter: fs.getBoundingClientRect().width, notebookRight: nb.right, past, pageWide: document.documentElement.scrollWidth > window.innerWidth, overflow: fs.scrollWidth > fs.clientWidth + 0.5 };
  });
}

for (const [w, h] of [[1440, 900], [1280, 800]] as const) {
  test(`the starter fits the notebook column at ${w}x${h}`, async ({ page }) => {
    test.setTimeout(LOAD_MS + 120_000);
    page.setDefaultTimeout(STEP_MS);
    await page.setViewportSize({ width: w, height: h });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await boot(page);
    await page.getByTestId("notebook-tab-claims").click();
    await expect(page.getByTestId("wildfire-words-starter")).toBeVisible();
    // The longest choices chosen: the sentence and the lists at their widest.
    await page.getByTestId("wildfire-words-starter-variable").selectOption("spark-position");
    await page.getByTestId("wildfire-words-starter-outcome").selectOption("spread");
    await page.getByTestId("wildfire-words-starter-direction").selectOption("stay-the-same");
    await expect(page.getByTestId("wildfire-words-text")).toHaveValue("If I increase the spark's position, then the fire's spread will stay the same.");
    const f = await fits(page);
    expect(f.past, JSON.stringify(f)).toEqual([]);
    expect(f.overflow).toBe(false);
    expect(f.pageWide).toBe(false);
    await page.getByTestId("wildfire-words-starter").scrollIntoViewIfNeeded();
    await shot(page, `01-starter-${w}x${h}`);
    expect(errors).toEqual([]);
  });
}

test.describe("the engine reads a starter-made card as the frame (1440x900)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the terrain card, then the wind test and the graph: Hazbot stays quiet", async ({ page }) => {
    test.setTimeout(LOAD_MS + 240_000);
    page.setDefaultTimeout(STEP_MS);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await boot(page);
    await starterCard(page, "terrain", "spread", "If I increase terrain steepness, then the fire's spread will increase.");
    await shot(page, "02-terrain-card");
    await windTest(page);
    await expect.poll(async () => (await run2(page))?.notAbout ?? null, { timeout: STEP_MS }).toEqual([{ claim: "claim-1", seq: expect.any(Number), variable: "terrain" }]);
    expect((await page.evaluate(() => (window as any).__hazbot.engine.decisions())).map((d: any) => d.row)).not.toContain(5);
    // Past the debounce and the quiet interval: no row 5 episode, no "Does this change what you think?".
    await page.waitForTimeout(45_000);
    expect(await row5Started(page)).toBe(false);
    expect(await page.getByText("Does this change what you think?").count()).toBe(0);
    await shot(page, "03-terrain-card-after-wind-test-quiet");
    expect(errors).toEqual([]);
  });

  test("the wind-speed card, then the wind test and the graph: row 5 acts", async ({ page }) => {
    test.setTimeout(LOAD_MS + 240_000);
    page.setDefaultTimeout(STEP_MS);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await boot(page);
    await starterCard(page, "wind-speed", "burned-area", "If I increase wind speed, then the area burned will increase.");
    await windTest(page);
    expect((await run2(page))?.notAbout).toBeUndefined();
    await expect.poll(() => row5Started(page), { timeout: 120_000, intervals: [1_000] }).toBe(true);
    await shot(page, "04-wind-card-row5-acts");
    expect(errors).toEqual([]);
  });
});
