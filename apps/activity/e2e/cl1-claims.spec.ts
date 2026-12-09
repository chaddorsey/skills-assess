// Plan 020, unit CL1, "claims as cards" (docs/completion/020-CL1.md): the notebook's "My claims" tab with notebook=1 and
// question=1 on flood A2P1, in a browser. The spec plays the student only (it types, presses Save, the card's controls,
// Start and the shelf's Save, the attach control's picker); it reads the record through __hazbot.record() and appends
// nothing. Synthetic runs only.
//
//  1. Write a statement and press Save: it becomes a card ("I claim") under the box, and the box clears. Picture 01.
//  2. Still investigating: the card becomes "I think", pinned at the top of the tab (a drawn pin, a rotation). Picture 02.
//  3. A run (started, paused, saved on the shelf); the card's attach control attaches it; "Make this a Claim" appears,
//     the statement stays "I think" until it is pressed; pressed, it is "I claim" with the run as a chip. Picture 03.
//  4. Attach to the question: the claim is listed under the central question at the top of the screen. Picture 04.
//  5. Activity 3 (a3p4): the a2 statement sits in the collapsed "Past activities"; nothing under Activity 3's question.
//     Picture 05 (the section opened).
// Each picture at 1440x900 and again at 1280x800 (the -1280 files), into docs/completion/020-CL1-shots/.
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const STEP_MS = 60_000;
const SHOTS = new URL("../../../docs/completion/020-CL1-shots/", import.meta.url);
const SWITCHES = "&statements=1&facts=1&attach=1&drafts=1&notebook=1&question=1";
const URL_OF = (page: string) => `/?sim=flooding-model&page=${page}${SWITCHES}`;
const TEXT = "Heavier rain makes a bigger flood.";

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const claims = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.claims.status());

async function liveFrame(page: Page): Promise<Frame> {
  const f = await (await page.locator(SIM).elementHandle())!.contentFrame();
  if (!f) throw new Error("live flood frame not found");
  return f;
}
async function press(page: Page, sim: FrameLocator, name: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator('[data-testid="start-stop-button"]').click();
  await page.mouse.move(0, 0);
  await expect.poll(async () => (await events(page, name)).length, { timeout: STEP_MS }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}
async function bootFlood(page: Page, url: string): Promise<FrameLocator> {
  await page.goto(url, { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(async () => (await liveFrame(page)).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.claims && !!(window as any).__hazbot?.question, undefined, { timeout: LOAD_MS });
  await page.waitForTimeout(1_500);
  return sim;
}
// A picture at 1440x900, then the same moment at 1280x800, then back.
async function shoot(page: Page, name: string): Promise<void> {
  await page.mouse.move(0, 0);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: new URL(`${name}-1280.png`, SHOTS).pathname });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(800);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("CL1: a statement becomes a card, is pinned as I think, gets a run, becomes a claim, is attached to the question, and is a past activity's in Activity 3", async ({ page }) => {
  test.setTimeout(LOAD_MS * 2 + 600_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await bootFlood(page, URL_OF("a2p1"));
  await expect(page.getByTestId("notebook")).toBeVisible();
  await expect(page.getByTestId("cq-text")).toHaveText("What causes floods to be different sizes?");

  // 1. Write and save: a card; the box clears.
  await page.getByTestId("flood-words-text").fill(TEXT);
  await page.getByTestId("flood-words-save").click();
  const card = page.locator('[data-testid="claim-card"][data-claim="claim-1"]');
  await expect(card).toBeVisible();
  await expect(page.getByTestId("flood-words-text")).toHaveValue("");
  await expect(card.getByTestId("claim-form")).toHaveText("I claim");
  await expect(card.getByTestId("claim-text")).toHaveText(TEXT);
  await expect(page.locator('[data-testid="claim-list"] > [data-testid="claim-card"]')).toHaveCount(1);
  const first = (await record(page)).filter((e) => e.kind === "thinking");
  expect(first).toEqual([expect.objectContaining({ claim: "claim-1", form: "claim", version: 1, previousSeq: null, text: TEXT, rung: "a2p1" })]);
  await shoot(page, "01-a2p1-card");

  // 2. Still investigating: pinned at the top as I think, with a pin, tilted.
  await expect(card.getByTestId("claim-still")).toHaveText("Still investigating");
  await card.getByTestId("claim-still").click();
  await expect(page.locator('[data-testid="claim-pinned"] > [data-testid="claim-card"][data-claim="claim-1"]')).toBeVisible();
  await expect(card).toHaveAttribute("data-form", "think");
  await expect(card.getByTestId("claim-form")).toHaveText("I think");
  const look = await card.evaluate((li) => {
    const pin = li.querySelector(".claim-pin") as HTMLElement;
    const box = li.getBoundingClientRect();
    const words = li.parentElement!.nextElementSibling as HTMLElement;
    return { transform: getComputedStyle(li).transform, pin: getComputedStyle(pin).display, pinBox: pin.getBoundingClientRect().height, above: box.bottom <= words.getBoundingClientRect().top + 1, wordsId: words.dataset.testid };
  });
  console.log("CL1-PINNED", JSON.stringify(look));
  expect(look.transform).toMatch(/^matrix\(/);
  expect(look.transform).not.toBe("matrix(1, 0, 0, 1, 0, 0)");
  expect(look.pin).toBe("block");
  expect(look.pinBox).toBeGreaterThan(0);
  expect(look).toMatchObject({ above: true, wordsId: "flood-words" });
  await expect(card.getByTestId("claim-make")).toBeHidden();
  await shoot(page, "02-a2p1-pinned-i-think");

  // 3. A run: started, paused, saved on the shelf; attached to the card; Make this a Claim.
  const started = await press(page, sim, "SimulationStarted");
  await page.waitForTimeout(2_000);
  await press(page, sim, "SimulationStopped");
  await page.getByTestId("saved-runs-save-run").click();
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === started.seq) ?? null, { timeout: STEP_MS }).not.toBeNull();
  await page.keyboard.press("Escape");
  const saved = (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === started.seq);
  await page.getByTestId("notebook-tab-claims").click();
  await card.getByTestId("claim-1-attach-open").click();
  await expect(card.getByTestId("claim-1-picker")).toBeVisible();
  await card.locator(`[data-testid="claim-1-picker-check"][data-item="${saved.item}"]`).check();
  await card.locator(`[data-testid="claim-1-picker-stance"][data-item="${saved.item}"]`).selectOption("supports");
  await card.getByTestId("claim-1-picker-attach").click();
  await expect(card.locator(`[data-testid="claim-chip"][data-item="${saved.item}"]`)).toBeVisible();
  // Attached, but still "I think": only the button converts it.
  await expect(card).toHaveAttribute("data-form", "think");
  await expect(card.getByTestId("claim-make")).toBeVisible();
  await expect(card.getByTestId("claim-make")).toHaveText("Make this a Claim");
  await card.getByTestId("claim-make").click();
  await expect(card).toHaveAttribute("data-form", "claim");
  await expect(page.locator('[data-testid="claim-list"] > [data-testid="claim-card"][data-claim="claim-1"]')).toBeVisible();
  await expect(card.getByTestId("claim-form")).toHaveText("I claim");
  const versions = (await record(page)).filter((e) => e.kind === "thinking");
  expect(versions.map((e) => [e.claim, e.form, e.version])).toEqual([
    ["claim-1", "claim", 1],
    ["claim-1", "think", 2],
    ["claim-1", "claim", 3],
  ]);
  await shoot(page, "03-a2p1-made-a-claim");

  // 4. Attach to the question: listed under it.
  await expect(card.getByTestId("claim-attach-question")).toBeEnabled();
  await card.getByTestId("claim-attach-question").click();
  const under = page.locator('[data-testid="cq-attached"] [data-testid="cq-claim"][data-claim="claim-1"]');
  await expect(under).toBeVisible();
  await expect(under).toHaveText(`I claim ${TEXT}`);
  const attached = (await record(page)).filter((e) => e.kind === "claim-attached");
  expect(attached).toEqual([expect.objectContaining({ claim: "claim-1", target: "question", thinkingSeq: versions[2].seq, runs: [], items: [{ item: saved.item, stance: "supports" }], rung: "a2p1" })]);
  const bands = await page.evaluate(() => {
    const b = document.querySelector('[data-testid="central-question"]')!.getBoundingClientRect();
    const f = document.querySelector('[data-testid="sim-frame"]')!.getBoundingClientRect();
    return { band: { y: b.y, h: b.height }, frameTop: f.y };
  });
  console.log("CL1-BAND", JSON.stringify(bands));
  await expect(card.getByTestId("claim-mark")).toHaveAttribute("data-target", "question");
  await shoot(page, "04-a2p1-under-the-question");
  expect(await claims(page)).toMatchObject({ claims: ["claim-1"], pinned: [], underQuestion: ["claim-1"] });

  // 5. Activity 3: the a2 statement is in Past activities, collapsed; nothing under Activity 3's question.
  await bootFlood(page, URL_OF("a3p4"));
  await expect(page.getByTestId("cq-text")).toHaveText("What makes floods change as a town grows into a city?");
  const past = page.getByTestId("claim-past");
  await expect(past).toBeVisible();
  expect(await past.evaluate((d) => (d as HTMLDetailsElement).open)).toBe(false);
  // Named edit (the owner, 2026-12-09: "I approve 1-3 so you can continue."): W-CL-past approved; was "Past activities [draft]".
  await expect(page.getByTestId("claim-past-summary")).toHaveText("Past activities");
  await expect(page.locator('[data-testid="claim-list"] > *')).toHaveCount(0);
  await expect(page.locator('[data-testid="cq-attached"] > *')).toHaveCount(0);
  expect(await claims(page)).toMatchObject({ claims: [], pinned: [], past: ["claim-1"], underQuestion: [] });
  await page.getByTestId("claim-past-summary").click();
  await expect(page.locator('[data-testid="claim-past-card"][data-claim="claim-1"]')).toBeVisible();
  await shoot(page, "05-a3p4-past-activities");
  expect(errors).toEqual([]);
});
