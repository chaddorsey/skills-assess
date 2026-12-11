// Plan 028, unit LO (docs/completion/028-LO.md; the owner's O-prompts = yes, plan 028 section 8h): the real Concord
// pages' prompts on Evolution Readiness question cards, as flood shows its framing lines (features/context.ts: one line
// under the central question of the deck shown on the page, `data-testid="context-frame"`, `data-row` its row). Every
// evo framing row is a DRAFT, so a line shows only with drafts=1, marked "[draft]"; without drafts=1 the card is the
// question alone, exactly as before.
//  1. a6p4 with drafts=1 (er-a6 is mounted on a6p2, so it is re-opened here): the card shows activity 6's question,
//     then "Your challenge: Keep your rabbit alive for 100 seconds." marked draft, row W-FR-E-a6p4-card.
//  2. a6p4 without drafts=1: the re-opened card shows the question alone; nothing marked draft.
//  3. a1p3 with drafts=1 (er-a1 goes up at entry): the card shows "In which flower box does this Mystery Plant grow
//     best?" under the question.
// Pictures to docs/completion/028-LO-shots/. Every test has a hard timeout under 5 minutes and bounded waits.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const SHOTS = new URL("../../../docs/completion/028-LO-shots/", import.meta.url);

async function boot(page: Page, url: string) {
  await page.goto(url);
  await expect(page.frameLocator(SIM).locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
}
// Step the deck that is up to its last card (the question card).
async function toQuestion(page: Page) {
  await expect(page.getByTestId("context")).toBeVisible({ timeout: 30_000 });
  const dots = await page.getByTestId("context-dot").count();
  for (let i = 1; i < dots; i++) await page.getByTestId("context-next").click({ timeout: 10_000 });
  await expect(page.getByTestId("context-question")).toBeVisible({ timeout: 10_000 });
}

test.use({ viewport: { width: 1440, height: 900 } });

test("a6p4 with drafts=1: the re-opened er-a6 card carries the page's own challenge, marked draft", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "/?sim=evolution-readiness&page=a6p4&drafts=1&context=1");
  await expect(page.getByTestId("context-reopen")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("context-reopen").click();
  await toQuestion(page);
  const frame = page.getByTestId("context-question").getByTestId("context-frame");
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute("data-row", "W-FR-E-a6p4-card");
  await expect(frame).toHaveAttribute("data-wording", "draft");
  await expect(frame).toContainText("Your challenge: Keep your rabbit alive for 100 seconds.");
  await page.mouse.move(2, 2);
  await page.screenshot({ path: new URL("01-a6p4-card-drafts.png", SHOTS).pathname });
  await page.getByTestId("context-start").click();
  await expect(page.getByTestId("context")).toHaveCount(0, { timeout: 10_000 });
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});

test("a6p4 without drafts=1: the re-opened card is the question alone, nothing marked draft", async ({ page }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await boot(page, "/?sim=evolution-readiness&page=a6p4&context=1");
  await expect(page.getByTestId("context-reopen")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("context-reopen").click();
  await toQuestion(page);
  await expect(page.getByTestId("context-frame")).toHaveCount(0);
  expect(await page.getByTestId("context").innerText()).not.toContain("[draft]");
  await page.mouse.move(2, 2);
  await page.screenshot({ path: new URL("02-a6p4-card-no-drafts.png", SHOTS).pathname });
});

test("a1p3 with drafts=1: the er-a1 card at entry carries the page's question, marked draft", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await boot(page, "/?sim=evolution-readiness&page=a1p3&drafts=1&context=1");
  await toQuestion(page);
  const frame = page.getByTestId("context-question").getByTestId("context-frame");
  await expect(frame).toHaveAttribute("data-row", "W-FR-E-a1p3-card");
  await expect(frame).toContainText("In which flower box does this Mystery Plant grow best?");
  await page.mouse.move(2, 2);
  await page.screenshot({ path: new URL("03-a1p3-card-drafts.png", SHOTS).pathname });
  expect(networkGuard.violations).toEqual([]);
});
