// Plan 019, unit F1: the optional sentence starter in flood's words box, behind `starters=1` (OD3, OD4).
// With facts=1, starters=1 and drafts=1 on A2P1: the starter shows, marked as a draft; the test, as the student,
// chooses a variable, an outcome and a direction, the text becomes the starter's sentence, and Save writes one
// `thinking` entry whose `starter` ids are in flood's declared vocabulary and whose text is that sentence. Then free
// text alone (a hand edit) saves a second version with no `starter`. With starters=1 but no drafts=1 the starter's
// rows (all draft: the owner's alone) are not shown, and the box is the free-text box.
// Plan 019, unit M2 (the owner's G2 mark 5=A, 2026-12-07): the starter rows are approved, so the starter is unmarked,
// and with starters=1 alone it is shown (the second test).
// Nothing here touches the simulation: the test presses nothing in it.
//
// Bounded (plan 019 F1 brief): each test at most 5 minutes; every wait has its own timeout.
// A picture to docs/completion/019-F1-shots/.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const PAGE = "a2p1";
const BASE = `/?sim=flooding-model&page=${PAGE}&facts=1`;
const TEST_MS = 300_000;
const LOAD_MS = 180_000;
const STEP_MS = 15_000;
const SHOTS = new URL("../../../docs/completion/019-F1-shots/", import.meta.url);

// Flood's declared starter vocabulary (sims/flooding-model/adapter.ts, plan 019 F1 Files).
const VARIABLES = ["rain-amount", "storm-length", "starting-water-level", "levees", "time-period"];
const OUTCOMES = ["flooded-area", "river-stage"];
const DIRECTIONS = ["increase", "decrease", "stay-the-same"];

const thinkingEntries = async (page: Page): Promise<any[]> =>
  (await page.evaluate(() => (window as any).__hazbot.record())).filter((e: any) => e.kind === "thinking");
const ready = (page: Page) => page.waitForFunction(() => !!(window as any).__hazbot?.floodWords, undefined, { timeout: LOAD_MS });

test.use({ viewport: { width: 1440, height: 900 } });

test("starters=1 and drafts=1 on A2P1: a chosen starter fills the sentence and is saved by id; free text saves without one", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${BASE}&starters=1&drafts=1`, { waitUntil: "commit", timeout: LOAD_MS });
  await ready(page);

  const starter = page.getByTestId("flood-words-starter");
  await expect(starter).toBeVisible({ timeout: STEP_MS });
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: data-wording "draft", legend "Or start from a sentence [draft]"): approved, unmarked.
  await expect(starter).not.toHaveAttribute("data-wording", /.*/, { timeout: STEP_MS });
  await expect(starter.locator("legend")).toHaveText("Or start from a sentence", { timeout: STEP_MS });
  // The lists offer exactly the declared ids (after the empty choice).
  for (const [slot, ids] of [["variable", VARIABLES], ["outcome", OUTCOMES], ["direction", DIRECTIONS]] as const) {
    const values = await page.getByTestId(`flood-words-starter-${slot}`).locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
    expect(values, slot).toEqual(["", ...ids]);
  }
  expect(await thinkingEntries(page)).toHaveLength(0);

  await page.getByTestId("flood-words-starter-variable").selectOption("rain-amount", { timeout: STEP_MS });
  await page.getByTestId("flood-words-starter-outcome").selectOption("flooded-area", { timeout: STEP_MS });
  await page.getByTestId("flood-words-starter-direction").selectOption("increase", { timeout: STEP_MS });
  const sentence = "If I increase the amount of rain, then the flooded area will increase.";
  await expect(page.getByTestId("flood-words-text")).toHaveValue(sentence, { timeout: STEP_MS });
  await page.screenshot({ path: new URL("flood-starter-a2p1.png", SHOTS).pathname, timeout: STEP_MS });

  await page.getByTestId("flood-words-save").click({ timeout: STEP_MS });
  await expect(page.getByTestId("flood-words-status")).toHaveText("Saved.", { timeout: STEP_MS });
  let t = await thinkingEntries(page);
  expect(t).toHaveLength(1);
  expect(t[0]).toMatchObject({ box: "think", version: 1, text: sentence, frame: null, rung: PAGE, starter: { variable: "rain-amount", outcome: "flooded-area", direction: "increase" } });
  expect(VARIABLES).toContain(t[0].starter.variable);
  expect(OUTCOMES).toContain(t[0].starter.outcome);
  expect(DIRECTIONS).toContain(t[0].starter.direction);

  // Free text alone: a hand edit drops the starter; the save carries none.
  await page.getByTestId("flood-words-text").fill("More rain floods more of the town.", { timeout: STEP_MS });
  await expect(page.getByTestId("flood-words-starter-variable")).toHaveValue("", { timeout: STEP_MS });
  await page.getByTestId("flood-words-save").click({ timeout: STEP_MS });
  await expect.poll(async () => (await thinkingEntries(page)).length, { timeout: STEP_MS }).toBe(2);
  t = await thinkingEntries(page);
  expect(t[1]).toMatchObject({ version: 2, previousSeq: t[0].seq, text: "More rain floods more of the town.", frame: null });
  expect("starter" in t[1]).toBe(false);
  expect((await page.evaluate(() => (window as any).__hazbot.record())).some((e: any) => e.kind === "action-dispatched")).toBe(false);
  expect(errors).toEqual([]);
});

// Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: "starters=1 without drafts=1: the draft rows are not shown, and the box is the free-text
// box", flood-words-starter count 0): the rows are approved, so the starter shows without drafts=1, unmarked.
test("starters=1 without drafts=1: the starter is shown, unmarked (its rows approved, unit M2)", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.goto(`${BASE}&starters=1`, { waitUntil: "commit", timeout: LOAD_MS });
  await ready(page);
  await expect(page.getByTestId("flood-words-text")).toBeVisible({ timeout: STEP_MS });
  await expect(page.getByTestId("flood-words-starter")).toHaveCount(1, { timeout: STEP_MS });
  await expect(page.getByTestId("flood-words-starter").locator("legend")).toHaveText("Or start from a sentence", { timeout: STEP_MS });
  await expect(page.getByTestId("flood-words")).not.toContainText("[draft]", { timeout: STEP_MS });
});
