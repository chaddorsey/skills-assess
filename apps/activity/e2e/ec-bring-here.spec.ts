// Plan 028, unit FX, fix 2 (the owner's D-fix-open-page = both, 2026-12-10; docs/completion/028-FX.md): Evolution
// Readiness's open pages a10p5 and a10p8 with notebook=1. Before the fix (docs/completion/028-BR.md, "OX6"), the words
// box's mount threw "scaffoldWords: no wording row W-CQ-bring-here" and nothing after it mounted: no notebook, no
// question band, no claim dock, no context re-open control.
//
// The student (one fresh record per page): on a1p3 writes a claim and presses Save; then opens the open page with every
// switch of the EC9 review plus notebook=1, attach=1 and context=1. On a10p5 the open deck er-open comes up (a fresh
// record has dismissed no activity deck); the student reads it through and presses Start Exploring (a10p8 has no deck of
// its own, only the re-open control). Then the notebook, the question
// band with the deck's re-open control and the claim dock are all on the page, and no page error. In "My claims", the
// student opens "Past activities": the a1p3 card offers "Bring here [draft]" (row W-CQ-bring-here, a draft); pressing it
// makes a new "I think" card on the open page with the past card's words, `from` naming it and no evidence.
// Waits are on conditions; the spec reads the record and debug handles and appends nothing.
// Pictures at 1440x900 and 1280x800 to docs/completion/028-FX-shots/ (ec-bring-here-*.png).
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const SHOTS = new URL("../../../docs/completion/028-FX-shots/", import.meta.url);
const SWITCHES = "&drafts=1&question=1&starters=1&glosses=1&claims=1&statements=1&facts=1&tiers=1&situations=1&notebook=1&attach=1";
const TEXT = "The plant in the brightest box grows the most flowers.";

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
async function boot(page: Page, url: string) {
  await page.goto(url);
  await expect(page.frameLocator(SIM).locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
}
async function shoot(page: Page, name: string) {
  await page.mouse.move(2, 2);
  await page.screenshot({ path: new URL(`ec-bring-here-${name}.png`, SHOTS).pathname });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: new URL(`ec-bring-here-${name}-1280.png`, SHOTS).pathname });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(800);
}

test.use({ viewport: { width: 1440, height: 900 } });

for (const open of ["a10p5", "a10p8"]) {
  test(`${open} with notebook=1: everything mounts, and Bring here brings an a1p3 claim onto the open page`, async ({ page, networkGuard }) => {
    test.setTimeout(2 * LOAD_MS + 120_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));

    // 1. a1p3: a claim, saved.
    await boot(page, `/?sim=evolution-readiness&page=a1p3${SWITCHES}`);
    await expect(page.getByTestId("notebook")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("flood-words-text").fill(TEXT);
    await page.getByTestId("flood-words-save").click();
    await expect(page.locator('[data-testid="claim-card"][data-claim="claim-1"]')).toBeVisible();
    // No Bring here on an activity page.
    await expect(page.getByTestId("claim-bring-here")).toHaveCount(0);

    // 2. The open page: the open deck, read through; then everything is mounted.
    await boot(page, `/?sim=evolution-readiness&page=${open}${SWITCHES}&context=1`);
    // er-open is the deck of a10p5 (its `page`); a10p8 only re-opens it (`reopenOn`), so no deck comes up there.
    if (open === "a10p5") {
      await expect(page.getByTestId("context")).toBeVisible({ timeout: 30_000 });
      for (let i = 1; i < 3; i++) await page.getByTestId("context-next").click();
      await page.getByTestId("context-start").click();
    }
    await expect(page.getByTestId("context")).toHaveCount(0);
    await expect(page.getByTestId("notebook")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("central-question")).toBeVisible();
    await expect(page.getByTestId("central-question").getByTestId("context-reopen")).toBeVisible();
    await expect(page.getByTestId("claim-dock")).toHaveCount(1);
    expect(await page.evaluate(() => (window as any).__hazbot.notebookRefused ?? null)).toBeNull();
    expect(await page.evaluate(() => (window as any).__hazbot.claimCardsRefused ?? null)).toBeNull();
    expect(errors).toEqual([]);

    // 3. Past activities: the a1p3 card, with Bring here (a draft, marked).
    await page.getByTestId("notebook-tab-claims").click();
    await expect(page.getByTestId("claim-past")).toBeVisible();
    await page.getByTestId("claim-past-summary").click();
    const pastCard = page.locator('[data-testid="claim-past-card"][data-claim="claim-1"]');
    await expect(pastCard).toBeVisible();
    const bring = pastCard.getByTestId("claim-bring-here");
    await expect(bring).toHaveText("Bring here [draft]");
    await shoot(page, `${open}-1-past-card`);

    // 4. Bring here: a new I think card on the open page, from claim-1, no evidence.
    const n = (await record(page)).length;
    await bring.click();
    const pinned = page.locator('[data-testid="claim-pinned"] > [data-testid="claim-card"][data-claim="claim-2"]');
    await expect(pinned).toBeVisible();
    expect((await record(page)).slice(n)).toEqual([expect.objectContaining({ kind: "thinking", rung: open, box: "think", version: 1, claim: "claim-2", form: "think", from: "claim-1", text: TEXT, evidence: [] })]);
    await expect(pinned.getByTestId("claim-text")).toHaveText(TEXT);
    await expect(page.getByTestId("claim-bring-here")).toHaveCount(0);
    await shoot(page, `${open}-2-brought`);

    expect(errors).toEqual([]);
    expect(networkGuard.violations).toEqual([]);
  });
}
