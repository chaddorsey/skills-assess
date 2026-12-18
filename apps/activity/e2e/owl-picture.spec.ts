// Plan 033, unit O2 (docs/completion/033-O2.md): a question with a picture, on the real page (wildfire, 1280 x 800).
// The picture is on the card above the question and has loaded; the card is whole and on screen; a press shows it
// large and Escape puts it away; an unknown picture is refused with the reason and no card appears; after a reload the
// question comes back with its picture. One picture for the owner in docs/completion/033-O2-shots/.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const QUESTION = "What do you notice in these two photos?";
const SHOTS = "../../docs/completion/033-O2-shots";
const POLL = { intervals: [500], timeout: 120_000 };
const status = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.owl?.status() ?? null);

async function load(page: Page, url: string): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => typeof (window as any).__hazbot?.owl?.askPicture === "function", undefined, { timeout: 300_000, polling: 500 });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
}

test("a pictured question: the picture on the card, large on a press, back after a reload; an unknown picture is refused", async ({ page }) => {
  await load(page, "/?owl=1");
  const refused = await page.evaluate(() => (window as any).__hazbot.owl.askPicture("What do you notice?", "no-such-picture"));
  expect(refused).toMatchObject({ ok: false, reason: 'owlAskPicture is refused: no picture "no-such-picture" in the allowlist' });
  expect(await page.locator('[data-testid="owl-card"]').count()).toBe(0);

  void page.evaluate((q) => (window as any).__hazbot.owl.askPicture(q, "wildfire-two-forests"), QUESTION);
  await expect.poll(async () => (await status(page))?.question, POLL).toBe(QUESTION);
  expect((await status(page)).picture).toBe("wildfire-two-forests");
  const card = page.locator('[data-testid="owl-card"]');
  const img = card.locator('[data-testid="owl-picture"] img');
  await expect(img).toHaveAttribute("alt", /Two photos of forests/);
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), POLL).toBe(true);
  const box = (await card.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(1280);
  expect(box.y + box.height).toBeLessThanOrEqual(800);
  await expect(card.locator('[data-testid="owl-question"]')).toBeVisible();
  await expect(card.locator('[data-testid="owl-response"]')).toBeVisible();
  await expect(card.locator('[data-testid="owl-send"]')).toBeVisible();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${SHOTS}/o2-pictured-question.png` });

  await card.locator('[data-testid="owl-picture"]').click();
  await expect(page.locator('[data-testid="owl-picture-large"]')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/o2-picture-large.png` });
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-testid="owl-picture-large"]')).toHaveCount(0);

  await load(page, "/?owl=1");
  await expect.poll(async () => (await status(page))?.picture, POLL).toBe("wildfire-two-forests");
  await expect(page.locator('[data-testid="owl-picture"] img')).toHaveAttribute("src", "/resource-media/wildfire/2typesofforest.jpg");

  await page.evaluate(() => (window as any).__hazbot.owl.respond("The one with suppression has a lot of dead wood on the ground."));
  await expect.poll(async () => (await page.evaluate(() => (window as any).__hazbot.record())).filter((e: any) => e.kind === "owl-response").length, POLL).toBe(1);
});
