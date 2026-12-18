// Plan 033, unit T1 (docs/completion/033-T1.md): the tutor window on the real page (wildfire a2p3, 1280 x 800, the
// notebook drawer on: `engine=causal&notebook=1`. The whole defaults profile is not used here because its
// opening slides cover the simulation's controls until they are dismissed). A recorded partner exchange's message is shown in it, marked
// as a recording under a heading that names the ForeverLearning tutor. Its box touches neither the drawer nor the
// simulation's Start control; it folds and closes. Without a tutor route nothing of it exists.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const SHOTS = "../../docs/completion/033-T1-shots";
type Box = { x: number; y: number; width: number; height: number };
const apart = (a: Box, b: Box): boolean => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;

async function open(page: Page, url: string): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(url, { waitUntil: "commit" });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: 120_000 });
}

test.describe.configure({ timeout: 240_000 });

test("a recorded partner message in the tutor window, clear of the drawer and of Start; it folds and closes", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await open(page, "/?page=a2p3&engine=causal&notebook=1&guidance=partner&guidance-transport=recorded&guidance-exchange=message-and-highlight");
  const tutor = page.locator('[data-testid="tutor-surface"]');
  await expect(tutor).toBeVisible({ timeout: 120_000 });
  await expect(tutor.locator('[data-testid="tutor-title"]')).toHaveText("ForeverLearning tutor");
  await expect(tutor.locator('[data-testid="tutor-source"]')).toHaveText("recorded, not live");
  await expect(tutor.locator('[data-testid="tutor-text"]')).toContainText("SYNTHETIC TUTOR MESSAGE");
  expect(await page.evaluate(() => (window as any).__hazbot.guidance.status())).toMatchObject({ tutorRoute: "recorded", delivery: false, tutor: { messages: 1, folded: false, closed: false } });

  const box = (await tutor.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(1280);
  expect(box.y + box.height).toBeLessThanOrEqual(800);
  const drawer = page.locator('[data-testid="notebook"]');
  await expect(drawer).toBeVisible();
  expect(apart(box, (await drawer.boundingBox())!), "the tutor window and the drawer").toBe(true);
  const start = (await page.frameLocator(SIM).locator('[data-testid="start-button"]').boundingBox())!;
  expect(apart(box, start), "the tutor window and Start").toBe(true);
  // It is to the right of the drawer, in the upper left of the simulation's frame.
  const sim = (await page.locator(SIM).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(sim.x);
  expect(box.y).toBeLessThan(sim.y + 40);
  await page.screenshot({ path: `${SHOTS}/t1-tutor-window.png` });

  await tutor.locator('[data-testid="tutor-fold"]').click();
  await expect(tutor.locator('[data-testid="tutor-body"]')).toBeHidden();
  const folded = (await tutor.boundingBox())!;
  expect(folded.height).toBeLessThan(60);
  await page.screenshot({ path: `${SHOTS}/t1-tutor-folded.png` });
  await tutor.locator('[data-testid="tutor-fold"]').click();
  await expect(tutor.locator('[data-testid="tutor-body"]')).toBeVisible();
  await tutor.locator('[data-testid="tutor-close"]').click();
  await expect(tutor).toBeHidden();
  expect(errors).toEqual([]);
});

test("without a tutor route nothing of the tutor window exists", async ({ page }) => {
  for (const url of ["/?page=a2p3&guidance=local&guidance-exchange=message-and-highlight", "/?page=a2p3&guidance=shadow", "/?page=a2p3"]) {
    await open(page, url);
    await page.waitForTimeout(1500);
    expect(await page.locator('[data-testid="tutor-surface"]').count(), url).toBe(0);
    expect(await page.locator("#hazbot-tutor-style").count(), url).toBe(0);
  }
});
