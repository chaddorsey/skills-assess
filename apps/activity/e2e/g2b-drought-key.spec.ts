// Plan 019, unit G2b (docs/completion/019-G2b.md, fault 2): which key the current wildfire build
// (apps/activity/public/sim/wildfire-model) logs when the student changes a zone's drought. R2's "warming" card read
// `ZoneUpdated.droughtLevel`; F3 reported `moisture`. Measured here as the student: on a2p3, open Setup, pick zone 2,
// click "Medium Drought" (wildfire-glosses.spec.ts's steps). The record's new ZoneUpdated entries are read and their data
// keys recorded as an annotation. Also recorded: the drought labels Setup offers on a2p3 (severeDroughtAvailable=false
// in src/rungs/rungs.json, so "Severe Drought" is expected to be absent). Nothing of ours presses anything in the model.
// Every wait has its own timeout; the test is at most 5 minutes.
import type { FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 200_000;
const STEP_MS = 60_000;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const zoneUpdates = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ZoneUpdated");

test.use({ viewport: { width: 1440, height: 900 } });

test("G2b: a drought change on wildfire a2p3 is logged as ZoneUpdated {zone, moisture}, with no droughtLevel key", async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto("/?sim=wildfire-model&page=a2p3", { waitUntil: "commit" });
  const sim: FrameLocator = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS });

  await sim.locator('[data-testid="terrain-button"]').click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(1, { timeout: STEP_MS });
  await sim.locator('[data-testid="zone-option"]').nth(1).locator("xpath=..").click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="zone-option"]').nth(1)).toBeChecked({ timeout: STEP_MS });
  const panel = sim.locator('[data-testid="terrain-panel-container"]');
  const labels = await Promise.all(["No Drought", "Mild Drought", "Medium Drought", "Severe Drought"].map(async (l) => [l, await panel.getByText(l, { exact: true }).count()] as const));
  test.info().annotations.push({ type: "drought-labels-offered", description: JSON.stringify(labels) });

  const before = (await zoneUpdates(page)).length;
  await panel.getByText("Medium Drought", { exact: true }).click({ timeout: STEP_MS });
  await expect.poll(async () => (await zoneUpdates(page)).length, { timeout: STEP_MS, intervals: [100] }).toBeGreaterThan(before);
  const added = (await zoneUpdates(page)).slice(before);
  test.info().annotations.push({ type: "zone-updated-entries", description: JSON.stringify(added.map((e) => e.data)) });
  const drought = added.filter((e) => e.data && (Object.hasOwn(e.data, "moisture") || Object.hasOwn(e.data, "droughtLevel")));
  expect(drought.map((e) => Object.keys(e.data).sort())).toEqual([["moisture", "zone"]]);
  expect(drought[0].data.moisture).toBe("Medium Drought");
  expect(labels.find(([l]) => l === "Severe Drought")![1]).toBe(0);
});
