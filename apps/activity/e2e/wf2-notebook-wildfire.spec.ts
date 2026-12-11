// Plan 020, unit WF2 (docs/completion/020-WF2.md): the notebook on wildfire (the owner's answer 6, "Yes -- same
// component"), live, with `engine=causal&notebook=1` on the wind page (a2p4).
//
//  Test 1: without notebook=1 wildfire's page is as before (no notebook, no left column, the thinking region and the
//   shelf where they were, no notebook style); with it, the notebook holds the thinking region (Claims) and the shelf
//   (Runs), the save row in its footer; the drawer opens over the simulation, whose frame is the same document after.
//  Test 2: a synthetic run (the technique of wf1-wildfire.spec.ts: the simulation's own LARA `log` messages posted from
//   its frame) completes on the page while the Runs tab is open; the statement row poses ST-W-010 into the thinking
//   region, and the notebook switches back to Claims so the card is seen.
// Pictures to docs/completion/020-WF2-shots/ (synthetic runs only).
import { mkdirSync, readFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const STEP_MS = 60_000;
const SHOTS = new URL("../../../docs/completion/020-WF2-shots/", import.meta.url);
const shot = async (page: Page, name: string): Promise<void> => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};

const FIXTURE = readFileSync(new URL("../../../fixtures/wildfire-model/evidence-statement.jsonl", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as Record<string, any>);
const recorded = (name: string): any => structuredClone(FIXTURE.find((x) => x.kind === "student-event" && x.name === name)!.data);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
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
async function boot(page: Page, search: string): Promise<void> {
  await page.goto(`/?page=a2p4&engine=causal${search}`, { waitUntil: "commit", timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
}
const children = (page: Page): Promise<string[]> =>
  page.evaluate(() => [...document.querySelector('[data-testid="surface"], .surface')!.children].map((c) => (c as HTMLElement).dataset.testid ?? c.className));

const PLAINS = { vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" };
const SPARKS = [
  { x: 0.25, y: 0.5, zoneIdx: 0, tpi: [-3.25, -1.5, 0.75] },
  { x: 0.75, y: 0.5, zoneIdx: 1, tpi: [2.5, 1.25, -0.5] },
];

test.use({ viewport: { width: 1440, height: 900 } });

test("wildfire: without notebook=1 the page is as before; with it, the notebook holds the thinking region and the shelf; the drawer leaves the simulation's document in place", async ({ page }) => {
  test.setTimeout(400_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  await boot(page, "");
  expect(await page.getByTestId("notebook").count()).toBe(0);
  expect(await page.getByTestId("left-column").count()).toBe(0);
  expect(await page.locator("#notebook-style").count()).toBe(0);
  const off = await children(page);
  expect(off).toContain("thinking-region");
  expect(off).toContain("saved-runs");
  await shot(page, "01-off-a2p4");

  await boot(page, "&notebook=1");
  const on = await children(page);
  expect(on).toContain("left-column");
  expect(on).not.toContain("thinking-region");
  expect(on).not.toContain("saved-runs");
  await expect(page.getByTestId("notebook-tab-claims")).toHaveText("My claims");
  await expect(page.getByTestId("notebook-tab-runs")).toHaveText("My runs");
  expect(await page.getByTestId("notebook-claims").locator('[data-testid="thinking-region"]').count()).toBe(1);
  // Plan 025, round 6, WF-claims (unit WF3, named edit; docs/completion/020-WF3.md): with notebook=1 the claim cards'
  // words box takes the place of wildfire's own thinking box in My claims. Was: `thinking-save-think` count 1.
  expect(await page.getByTestId("notebook-claims").getByTestId("thinking-save-think").count()).toBe(0);
  expect(await page.getByTestId("notebook-claims").getByTestId("wildfire-words-save").count()).toBe(1);
  expect(await page.getByTestId("notebook-runs").getByTestId("saved-runs").count()).toBe(1);
  expect(await page.getByTestId("notebook-footer").getByTestId("saved-runs-save").count()).toBe(1);
  const side = (await page.getByTestId("notebook").boundingBox())!;
  const sim = (await page.locator(SIM).boundingBox())!;
  // At the side: left of the simulation, above Hazbot's home.
  expect(side.x + side.width).toBeLessThanOrEqual(sim.x + 1);
  await shot(page, "02-on-claims");
  await page.getByTestId("notebook-tab-runs").click();
  await expect(page.getByTestId("notebook-runs")).toBeVisible();
  await shot(page, "03-on-runs");

  // The drawer: over the simulation, to its right edge; the simulation's document is the same after.
  await liveFrame(page).evaluate(() => ((window as any).__wf2Mark = 1));
  await page.getByTestId("notebook-expand").click();
  const wide = (await page.getByTestId("notebook").boundingBox())!;
  expect(wide.x + wide.width).toBeGreaterThan(sim.x + sim.width - 4);
  await shot(page, "04-on-runs-wide");
  await page.getByTestId("notebook-expand").click();
  expect(await liveFrame(page).evaluate(() => (window as any).__wf2Mark)).toBe(1);
  expect(await page.evaluate(() => (window as any).__hazbot.notebook.status())).toEqual({ tab: "runs", wide: false });
  expect(errors).toEqual([]);
});

test("wildfire with notebook=1: a run completes while the Runs tab is open; the posed statement card shows in the dock beside the notebook", async ({ page }) => {
  test.setTimeout(400_000);
  page.setDefaultTimeout(STEP_MS);
  await boot(page, "&notebook=1");
  await page.getByTestId("notebook-tab-runs").click();
  const st = recorded("SimulationStarted");
  Object.assign(st, { preset: "plainsTwoZone", zones: [PLAINS, PLAINS], zonesCount: 2, sparks: SPARKS, windSpeed: 0, wind: { speed: 0, direction: 0, scaleFactor: 0.2 } });
  await logFromFrame(page, "SimulationStarted", st);
  const end = recorded("SimulationEnded");
  end.outcome.zones = end.outcome.zones.map((z: any) => ({ ...z, burnedAcres: 9000, burnPercentage: (9000 / 111_111) * 100 }));
  await logFromFrame(page, "SimulationEnded", end);
  await expect
    .poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response === null).map((e) => e.statementId), { timeout: STEP_MS })
    .toEqual(["ST-W-010"]);
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", "ST-W-010", { timeout: STEP_MS });
  // Plan 020, named edit after CC1 (found in the wave-3 queue): with the notebook mounted, the posed card goes to the
  // claim dock to the right of the notebook (owner, CC1: "the cards appear to the right of the notebook sidebar"), so it
  // is in view on either tab and the notebook keeps the student's tab.
  await expect(page.locator('[data-testid="claim-dock"] > [data-testid="statement-card"]')).toBeVisible();
  expect(await page.evaluate(() => (window as any).__hazbot.notebook.tab())).toBe("runs");
  await shot(page, "05-on-statement-card");
});
