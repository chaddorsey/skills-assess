// Plan 020, unit WF3 (docs/completion/020-WF3.md; plan 025 round 6, WF-claims: "Do it next"): wildfire's claim cards,
// live, on a2p4 with `engine=causal&notebook=1&storyboard=1`, at 1440x900. The spec plays the student (the simulation's
// buttons, the notebook's, the cards', the pointer); it reads the record through __hazbot.record() and the stored
// storyboard through __hazbot.storyboard.doc(), and never calls a handle to make anything happen.
//
//  1. Without notebook=1: wildfire's own thinking box, no cards (as before).
//  2. With it: two sparks, Start; the run ends by itself; Save this run.
//  3. My claims: write, Save: a card "I claim" (the box clears). Still investigating: "I think", pinned.
//  4. The card's attach control attaches the saved run; "Make this a Claim"; pressed, "I claim" with the run's chip.
//  5. Edit in place (the ask about the attached run: keep it): the same claim id, a new version.
//  6. Add to storyboard on the card; open; drag the claim's tile out; expand its runs; check the run: a run card follows.
// Pictures to docs/completion/020-WF3-shots/.
import { mkdirSync } from "node:fs";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 300_000;
const STEP_MS = 60_000;
const URL_OF = (search: string) => `/?page=a2p4&engine=causal${search}`;
const SHOTS = new URL("../../../docs/completion/020-WF3-shots/", import.meta.url);
const TEXT = "Wind makes the fire spread farther.";
const EDITED = "Wind makes the fire spread farther and faster.";

const shot = async (page: Page, name: string): Promise<void> => {
  mkdirSync(SHOTS, { recursive: true });
  await page.mouse.move(0, 0);
  await page.waitForTimeout(400);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const doc = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.storyboard.doc());
const thinking = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "thinking");

async function boot(page: Page, search: string): Promise<void> {
  await page.goto(URL_OF(search), { waitUntil: "commit", timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine && (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await page.waitForTimeout(1500);
}
async function drag(page: Page, from: Locator, x: number, y: number): Promise<void> {
  const b = (await from.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(b.x + b.width / 2 + ((x - b.x - b.width / 2) * i) / 8, b.y + b.height / 2 + ((y - b.y - b.height / 2) * i) / 8);
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.waitForTimeout(300);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("wildfire: claim cards in My claims (write, I think, a run as evidence, Make this a Claim, edit), added to the storyboard with its run", async ({ page }) => {
  test.setTimeout(LOAD_MS * 2 + 600_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  // 1. Without notebook=1: wildfire's own box.
  await boot(page, "");
  await expect(page.getByTestId("thinking-save-think")).toBeVisible();
  expect(await page.getByTestId("wildfire-words-save").count()).toBe(0);
  expect(await page.getByTestId("claim-list").count()).toBe(0);

  // 2. With it: a run, saved.
  await boot(page, "&notebook=1&storyboard=1");
  await expect(page.getByTestId("notebook")).toBeVisible();
  expect(await page.getByTestId("thinking-save-think").count()).toBe(0);
  await expect(page.getByTestId("notebook-claims").getByTestId("wildfire-words-save")).toBeVisible();
  const sim = page.frameLocator(SIM);
  for (const [x, y] of [[560, 450], [1000, 450]] as const) {
    await sim.locator('[data-testid="spark-button"]').click();
    await page.waitForTimeout(400);
    await page.mouse.click(x, y);
    await page.waitForTimeout(600);
  }
  await sim.locator('[data-testid="start-button"]').click();
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationEnded"), { timeout: 300_000, intervals: [2000] }).toBe(true);
  const save = page.locator('[data-testid="saved-runs-save-run"]').first();
  await expect(save).toBeVisible();
  await save.click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length).toBe(1);
  await page.keyboard.press("Escape");
  const item = (await record(page)).find((e) => e.kind === "saved").item as string;

  // 3. My claims: write and Save; Still investigating.
  await page.getByTestId("notebook-tab-claims").click();
  await page.getByTestId("wildfire-words-text").fill(TEXT);
  await page.getByTestId("wildfire-words-save").click();
  const card = page.locator('[data-testid="claim-card"][data-claim="claim-1"]');
  await expect(card).toBeVisible();
  await expect(page.getByTestId("wildfire-words-text")).toHaveValue("");
  await expect(card.getByTestId("claim-form")).toHaveText("I claim");
  await expect(card.getByTestId("claim-text")).toHaveText(TEXT);
  expect(await thinking(page)).toEqual([expect.objectContaining({ claim: "claim-1", form: "claim", version: 1, previousSeq: null, text: TEXT, frame: null, evidence: [], rung: "a2p4" })]);
  await shot(page, "01-card");
  await card.getByTestId("claim-still").click();
  await expect(page.locator('[data-testid="claim-pinned"] > [data-testid="claim-card"][data-claim="claim-1"]')).toBeVisible();
  await expect(card.getByTestId("claim-form")).toHaveText("I think");
  await shot(page, "02-pinned-i-think");

  // 4. Attach the saved run; Make this a Claim.
  await card.getByTestId("claim-1-attach-open").click();
  await card.locator(`[data-testid="claim-1-picker-check"][data-item="${item}"]`).check();
  await card.locator(`[data-testid="claim-1-picker-stance"][data-item="${item}"]`).selectOption("supports");
  await card.getByTestId("claim-1-picker-attach").click();
  await expect(card.getByTestId("claim-make")).toBeVisible();
  await expect(card.getByTestId("claim-form")).toHaveText("I think");
  await card.getByTestId("claim-make").click();
  await expect(page.locator('[data-testid="claim-list"] > [data-testid="claim-card"][data-claim="claim-1"]')).toBeVisible();
  await expect(card.getByTestId("claim-form")).toHaveText("I claim");
  await expect(card.locator(`[data-testid="claim-chip"][data-item="${item}"]`)).toBeVisible();
  await shot(page, "03-claim-with-run");

  // 5. Edit in place; the ask about the attached run: keep it with the new words.
  await card.getByTestId("claim-edit").click();
  expect(await card.getByTestId("claim-edit-run").count()).toBe(0);
  await card.getByTestId("claim-edit-text").fill(EDITED);
  await card.getByTestId("claim-edit-save").click();
  const keep = card.locator('[data-testid$="ask-keep"]');
  await expect(keep).toBeVisible();
  await keep.click();
  await expect(card.getByTestId("claim-text")).toHaveText(EDITED);
  const versions = (await thinking(page)).filter((e) => e.claim === "claim-1").map((e) => [e.version, e.form]);
  expect(versions).toEqual([[1, "claim"], [2, "think"], [3, "claim"], [4, "claim"]]);
  await expect(card.locator(`[data-testid="claim-chip"][data-item="${item}"]`)).toBeVisible();
  await shot(page, "04-edited");

  // 6. Add to storyboard; drag the claim out; expand its runs; check the run.
  const add = card.locator('[data-testid="story-add"][data-story-ref="claim-1"]');
  await expect(add).toBeVisible();
  await add.click();
  await expect.poll(async () => (await doc(page)).drawer).toEqual([{ kind: "claim", ref: "claim-1" }]);
  await page.getByTestId("storyboard-toggle").click();
  const panel = page.getByTestId("storyboard-panel");
  await expect(panel).toBeVisible();
  await expect.poll(async () => (await panel.boundingBox())?.x ?? 9999, { timeout: 10_000 }).toBeLessThan(120);
  await page.waitForTimeout(1200);
  const blocks = async (): Promise<any[]> => (await doc(page)).pages[0].blocks;
  const tile = page.getByTestId("storyboard-drawer-tile").first();
  for (let i = 0; i < 3 && (await blocks()).length === 0; i++) await drag(page, tile, 500, 260);
  await expect.poll(async () => (await blocks()).map((b) => b.kind)).toEqual(["claim"]);
  const sb = page.getByTestId("sbc-claim").first();
  await expect(sb.getByTestId("sbc-claim-text")).toHaveText(EDITED);
  await expect(sb.getByTestId("sbc-state")).toHaveText("I claim");
  await expect(sb.getByTestId("sbc-where")).toHaveText("Activity 2, page 4");
  await sb.locator('[data-action="expand"]').click();
  const box = sb.locator(`input[type="checkbox"][data-item="${item}"]`);
  await expect(box).toBeVisible();
  await box.check();
  await expect.poll(async () => (await blocks()).map((b) => b.kind)).toEqual(["claim", "run"]);
  await shot(page, "05-storyboard-claim-and-run");
  expect(errors).toEqual([]);
});
