// Plan 021, unit OX3 (docs/completion/021-OX3.md; plan 021 section 4.3 item 2 (b), OX-D4 (b)): the variable chips under
// a written question on the open flood page, in a browser. The spec plays the student (types, presses Enter, clicks a
// chip and Save) and reads the record through __hazbot.record().
//
//  1. The open page with drafts=1 (the chip rows are approved-reuse words whose place is not yet confirmed; the prompt
//     W-CQ-vars-prompt is approved with the owner's text, plan 020 round 3): writing "Do levees make floods worse
//     downstream?" shows the chips, "levees" pressed (the keyword table, APPROVED in plan 020 round 3); the student also presses "the amount of rain" and Save; the newest `question-set` entry is the
//     same question with `variables: ["rain-amount", "levees"]`, and the panel closes. Picture 01, 02.
//
// Pictures to docs/completion/021-OX3-shots/ (synthetic only).
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const SHOTS = new URL("../../../docs/completion/021-OX3-shots/", import.meta.url);
const OPEN = "/?sim=flooding-model&page=open&open=1&statements=1&facts=1&drafts=1&question=1";
const Q = "Do levees make floods worse downstream?";

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const sets = async (page: Page) => (await record(page)).filter((e) => e.kind === "question-set");

test.use({ viewport: { width: 1440, height: 900 } });

test("1. the open page: write a question, see the chips pre-selected, confirm; the entry holds variables", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  await page.goto(OPEN);
  await expect(page.frameLocator(SIM).locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  const input = page.getByTestId("cq-input");
  await expect(input).toBeVisible();
  await expect(page.getByTestId("cq-vars")).toBeHidden();
  await input.click();
  await page.keyboard.type(Q);
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("cq-text")).toHaveText(Q);

  const vars = page.getByTestId("cq-vars");
  await expect(vars).toBeVisible();
  // Named edit (plan 020, "Owner's decisions review, round 3 (2026-12-09, verbatim)", item W-CQ-vars-prompt: approved
  // with the owner's text): the owner's words, unmarked (was the draft "What will you change to find out? [draft]").
  await expect(page.getByTestId("cq-vars-prompt")).toHaveText("What will you do to investigate?");
  const chip = (v: string) => page.locator(`[data-testid="cq-var"][data-variable="${v}"]`);
  await expect(page.getByTestId("cq-var")).toHaveCount(5);
  for (const v of ["rain-amount", "storm-length", "starting-water-level", "time-period"]) await expect(chip(v)).toHaveAttribute("aria-pressed", "false");
  await expect(chip("levees")).toHaveAttribute("aria-pressed", "true");
  await expect(chip("levees")).toHaveText("levees [draft]");
  expect((await sets(page)).map((e) => e.variables)).toEqual([undefined]);
  await page.screenshot({ path: new URL("01-open-chips-1440x900.png", SHOTS).pathname });

  await chip("rain-amount").click();
  await expect(chip("rain-amount")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("cq-vars-save").click();
  await expect(vars).toBeHidden();
  const s = await sets(page);
  expect(s.map((e) => [e.source, e.text, e.variables])).toEqual([
    ["written", Q, undefined],
    ["written", Q, ["rain-amount", "levees"]],
  ]);
  await page.screenshot({ path: new URL("02-open-confirmed-1440x900.png", SHOTS).pathname });
});
