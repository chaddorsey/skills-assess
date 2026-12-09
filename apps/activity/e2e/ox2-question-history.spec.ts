// Plan 021, unit OX2, "the question in force" (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, section 8 OX2;
// docs/completion/021-OX2.md): on the open flood page, a claim attached to the first question stays with it after
// "Change question"; the band shows only the new question's claims; the first question, with its claim, is in the
// collapsed "Earlier questions" section of "My claims". The spec plays the student only (it types, presses Save, Start,
// the shelf's Save, the card's attach control and "Attach to the question", Change question and a listed question); it
// reads the record through __hazbot.record() and appends nothing. Synthetic runs only.
//
//  1. Write "Why does the city flood more?" in the question field and press Enter.
//  2. A run (started, paused, saved on the shelf). A claim, the saved run attached to it, attached to the question.
//     Picture 01.
//  3. Change question, choose Activity 3's question. The band is empty; "Earlier questions" shown, closed (AP2: approved, no [draft]); the
//     claim's mark names the first question. Picture 02.
//  4. A second claim, the same saved run attached, attached to the question: only it is in the band. Earlier questions
//     opened: the first question with claim-1. Picture 03. __hazbot.claims.status() as OX2's unit test states it.
//  5. A reload: the same.
// Each picture at 1440x900 and again at 1280x800 (the -1280 files), into docs/completion/021-OX2-shots/.
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const STEP_MS = 60_000;
const SHOTS = new URL("../../../docs/completion/021-OX2-shots/", import.meta.url);
const OPEN = "/?sim=flooding-model&page=open&open=1&statements=1&facts=1&attach=1&drafts=1&notebook=1&question=1";
const WRITTEN = "Why does the city flood more?";
const A3 = "What makes floods change as a town grows into a city?";
const ONE = "Heavier rain makes the city flood more.";
const TWO = "More pavement makes the city flood more.";

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const claims = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.claims.status());
const inBand = (page: Page): Promise<string[]> =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-testid="cq-attached"] [data-testid="cq-claim"]')].map((x) => x.dataset.claim ?? ""));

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
async function shoot(page: Page, name: string): Promise<void> {
  await page.mouse.move(0, 0);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: new URL(`${name}-1280.png`, SHOTS).pathname });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(800);
}
async function claimWithRun(page: Page, claim: string, text: string, item: string): Promise<void> {
  await page.getByTestId("notebook-tab-claims").click();
  await page.getByTestId("flood-words-text").fill(text);
  await page.getByTestId("flood-words-save").click();
  const card = page.locator(`[data-testid="claim-card"][data-claim="${claim}"]`);
  await expect(card).toBeVisible();
  await card.getByTestId(`${claim}-attach-open`).click();
  await expect(card.getByTestId(`${claim}-picker`)).toBeVisible();
  await card.locator(`[data-testid="${claim}-picker-check"][data-item="${item}"]`).check();
  await card.locator(`[data-testid="${claim}-picker-stance"][data-item="${item}"]`).selectOption("supports");
  await card.getByTestId(`${claim}-picker-attach`).click();
  await expect(card.locator(`[data-testid="claim-chip"][data-item="${item}"]`)).toBeVisible();
  await expect(card.getByTestId("claim-attach-question")).toBeEnabled();
  await card.getByTestId("claim-attach-question").click();
  await expect(card.getByTestId("claim-mark")).toHaveAttribute("data-target", "question");
}

test.use({ viewport: { width: 1440, height: 900 } });

test("OX2: a claim stays with the question it was attached under; Change question empties the band; the first question is in Earlier questions", async ({ page }) => {
  test.setTimeout(LOAD_MS * 2 + 600_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await bootFlood(page, OPEN);
  await expect(page.getByTestId("notebook")).toBeVisible();

  // 1. The written question.
  await page.getByTestId("cq-input").click();
  await page.keyboard.type(WRITTEN);
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("cq-text")).toHaveText(WRITTEN);

  // 2. A run saved on the shelf; claim-1 with it, attached to the question.
  const started = await press(page, sim, "SimulationStarted");
  await page.waitForTimeout(2_000);
  await press(page, sim, "SimulationStopped");
  await page.getByTestId("saved-runs-save-run").click();
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === started.seq) ?? null, { timeout: STEP_MS }).not.toBeNull();
  await page.keyboard.press("Escape");
  const saved = (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === started.seq);
  await claimWithRun(page, "claim-1", ONE, saved.item);
  expect(await inBand(page)).toEqual(["claim-1"]);
  await expect(page.getByTestId("claim-earlier")).toBeHidden();
  await shoot(page, "01-open-claim-under-written-question");

  // 3. Change question to Activity 3's: nothing in the band; the first question is earlier.
  await page.getByTestId("cq-change").click();
  await page.getByTestId("cq-choose-link").click();
  await page.getByTestId("cq-choice").filter({ hasText: A3 }).click();
  await expect(page.getByTestId("cq-text")).toHaveText(A3);
  await expect.poll(() => inBand(page)).toEqual([]);
  const earlier = page.getByTestId("claim-earlier");
  await expect(earlier).toBeVisible();
  expect(await earlier.evaluate((d) => (d as HTMLDetailsElement).open)).toBe(false);
  // Named edit (plan 020 unit AP2: W-CQ-earlier approved by the owner's round 2): was "Earlier questions [draft]".
  await expect(page.getByTestId("claim-earlier-summary")).toHaveText("Earlier questions");
  const card1 = page.locator('[data-testid="claim-card"][data-claim="claim-1"]');
  await expect(card1.getByTestId("claim-mark")).toContainText(`On: ${WRITTEN}`);
  await shoot(page, "02-open-changed-question");

  // 4. claim-2 under Activity 3's question; only it in the band; Earlier questions opened.
  await claimWithRun(page, "claim-2", TWO, saved.item);
  await expect.poll(() => inBand(page)).toEqual(["claim-2"]);
  const st = await claims(page);
  expect(st.underQuestion).toEqual(["claim-2"]);
  expect(st.earlierQuestions).toEqual([{ source: "written", text: WRITTEN, claims: ["claim-1"], subQuestions: [] }]);
  await page.getByTestId("claim-earlier-summary").click();
  await expect(page.getByTestId("claim-earlier-text")).toHaveText(WRITTEN);
  await expect(page.locator('[data-testid="claim-earlier-claim"][data-claim="claim-1"]')).toHaveText(`I claim ${ONE}`);
  await shoot(page, "03-open-earlier-questions");
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "question-set").map((e) => [e.source, e.activity, e.text])).toEqual([
    ["written", null, WRITTEN],
    ["chosen", "a3", null],
  ]);
  expect(rec.filter((e) => e.kind === "claim-attached").map((e) => [e.claim, e.target])).toEqual([
    ["claim-1", "question"],
    ["claim-2", "question"],
  ]);
  expect(rec.filter((e) => e.kind === "claim-detached")).toEqual([]);

  // 5. A reload reads the same.
  await bootFlood(page, OPEN);
  await expect(page.getByTestId("cq-text")).toHaveText(A3);
  await expect.poll(() => inBand(page)).toEqual(["claim-2"]);
  expect((await claims(page)).earlierQuestions).toEqual([{ source: "written", text: WRITTEN, claims: ["claim-1"], subQuestions: [] }]);
  expect(errors).toEqual([]);
});
