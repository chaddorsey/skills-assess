// Plan 028, unit LO (docs/completion/028-LO.md; the owner's O-prompts = yes, plan 028 section 8h): the real Concord
// pages' prompts on Evolution Readiness question cards, as flood shows its framing lines (features/context.ts: one line
// under the central question of the deck shown on the page, `data-testid="context-frame"`, `data-row` its row), and as
// captions on the page tour (features/tour-captions.ts, `data-testid="tour-caption"`).
// Plan 028, unit LO2 (docs/completion/028-LO2.md; named edit of the whole spec; was three tests that expected every
// line to be a DRAFT, shown only with drafts=1 and marked "[draft]", the card being the question alone without it): the
// owner approved all 50 rows on the round-3 review page (2026-12-11), W-FR-E-a5p4-card with the real page's slip fixed
// (LO-typo-a5p4 = fix). So, with NO switch in the address (only the defaults profile, `defaults=on`, as
// ec-defaults.spec.ts; `opening=0` keeps the opening clip out of the way), no drafts=1:
//  1. a1p3: er-a1's question card at entry ends with "In which flower box does this Mystery Plant grow best?", row
//     W-FR-E-a1p3-card, unmarked; no "[draft]" anywhere.
//  2. a6p4: er-a6 re-opened by "Read the start again": "Your challenge: Keep your rabbit alive for 100 seconds.", unmarked.
//  3. a5p4: er-a5 re-opened: "Your challenge: Spend as little money as possible to get a field full of plants." (the
//     owner's fix; the real page reads "as little as money").
//  4. a1p4 (no deck at entry; the profile's tour=1 plays its page tour): the caption beside the first seed packet reads
//     "Hint: Try planting each type of seed in different flower boxes." (W-FR-E-a1p4-cap-seeds), then the one at Play.
// Pictures to docs/completion/028-LO2-shots/. Every test has a hard timeout under 5 minutes and bounded waits.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const SHOTS = new URL("../../../docs/completion/028-LO2-shots/", import.meta.url);
const NO_SWITCH = "defaults=on&opening=0";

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
const noDraft = async (page: Page) => {
  expect(await page.locator("body").innerText()).not.toContain("[draft]");
  expect(await page.locator('[data-wording="draft"]:visible').count()).toBe(0);
};
const shot = async (page: Page, name: string) => {
  await page.mouse.move(2, 2);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
async function cardLine(page: Page, row: string, text: string) {
  const frame = page.getByTestId("context-question").getByTestId("context-frame");
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute("data-row", row);
  await expect(frame).toHaveText(text);
  expect(await frame.getAttribute("data-wording")).toBeNull();
  await noDraft(page);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("a1p3 with no switch: the er-a1 card at entry carries the page's question, unmarked", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, `/?sim=evolution-readiness&page=a1p3&${NO_SWITCH}`);
  await toQuestion(page);
  await expect(page.getByTestId("context-question")).toContainText("What do plants need to live?");
  await cardLine(page, "W-FR-E-a1p3-card", "In which flower box does this Mystery Plant grow best?");
  await shot(page, "01-a1p3-card");
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});

test("a6p4 with no switch: the re-opened er-a6 card carries the page's own challenge, unmarked", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await boot(page, `/?sim=evolution-readiness&page=a6p4&${NO_SWITCH}`);
  await expect(page.getByTestId("context-reopen")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("context-reopen").click();
  await toQuestion(page);
  await cardLine(page, "W-FR-E-a6p4-card", "Your challenge: Keep your rabbit alive for 100 seconds.");
  await shot(page, "02-a6p4-card");
  expect(networkGuard.violations).toEqual([]);
});

test("a5p4 with no switch: the re-opened er-a5 card carries the challenge with the owner's fix, unmarked", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await boot(page, `/?sim=evolution-readiness&page=a5p4&${NO_SWITCH}`);
  await expect(page.getByTestId("context-reopen")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("context-reopen").click();
  await toQuestion(page);
  await cardLine(page, "W-FR-E-a5p4-card", "Your challenge: Spend as little money as possible to get a field full of plants.");
  await shot(page, "03-a5p4-card");
  expect(networkGuard.violations).toEqual([]);
});

test("a1p4 with no switch: the page tour captions the seed packet, then Play, with the real page's words", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 100_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, `/?sim=evolution-readiness&page=a1p4&${NO_SWITCH}`);
  const caption = page.getByTestId("tour-caption");
  await expect(caption).toBeVisible({ timeout: 60_000 });
  await expect(caption).toHaveAttribute("data-row", "W-FR-E-a1p4-cap-seeds");
  await expect(caption).toHaveAttribute("data-anchor", "add-seeds-1");
  await expect(caption).toHaveText("Hint: Try planting each type of seed in different flower boxes.");
  await noDraft(page);
  await shot(page, "04-a1p4-tour-caption-seeds");
  await expect(caption).toHaveAttribute("data-row", "W-FR-E-a1p4-cap-play", { timeout: 30_000 });
  await expect(caption).toHaveText("Click the Play button to start growing the plants. If no plants grow, click the Reset button and try again.");
  await shot(page, "05-a1p4-tour-caption-play");
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});
