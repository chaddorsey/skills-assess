import type { Page } from "@playwright/test";

// A click as a student's hand makes one: the pointer arrives over the point,
// rests, then presses. The wildfire simulation places a spark only when the
// pointer was over the cell before the press: a synthetic click whose move and
// press come in the same frame places nothing. Measured 2026-12-05 with Chrome
// running natively (docs/completion/E2E-SPEED-2026-12-05.md): a click straight
// after spark mode placed no spark on every fresh load tried; the pointer moved
// there 100 ms earlier placed it on every load. Under the translated Chrome the
// test's own slowness supplied that rest, which is why the plain click passed then.
export async function clickAsStudent(page: Page, x: number, y: number): Promise<void> {
  await page.mouse.move(x, y);
  await page.waitForTimeout(100);
  await page.mouse.click(x, y);
}
