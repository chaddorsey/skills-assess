// Plan 011, unit F8: a place for words on a flood page, behind `facts=1`.
// Switch on, on A2P1: a free-text box with NO sentence frame. The test, as the
// student, writes a thought and saves it, revises it and saves again, saves the
// same words again (nothing new), reloads (the latest version comes back and
// nothing is written), and the record holds the versions as `thinking` entries
// with a null frame, version counted from 1 and linked by `previousSeq`. The
// thinking fact (`__hazbot.floodWords.thinking()`) carries the latest
// version's seq. Nothing here touches the simulation: the test does not wait
// for it and presses nothing in it.
//
// Switch off: no box, no debug entry, no `thinking` entry; the wildfire box is
// not on the page either.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const PAGE = "a2p1";
const BASE = `/?sim=flooding-model&page=${PAGE}`;
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const thinkingEntries = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "thinking");

test.use({ viewport: { width: 1440, height: 900 } });

test("facts=1 on A2P1: write and revise a thought; the record holds the versions; the thinking fact carries the latest seq", async ({ page }) => {
  test.setTimeout(1_500_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${BASE}&facts=1`, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.floodWords, undefined, { timeout: 900_000 });
  const text = page.getByTestId("flood-words-text");
  await expect(text).toBeVisible();
  // No sentence frame, and none of wildfire's box.
  await expect(page.getByTestId("thinking-frame-variable")).toHaveCount(0);
  await expect(page.getByTestId("thinking-text")).toHaveCount(0);
  expect(await thinkingEntries(page)).toHaveLength(0);
  expect(await page.evaluate(() => (window as any).__hazbot.floodWords.thinking())).toEqual({ versionSeqs: [], latestSeq: null, latestVersion: null });

  // Write and save.
  await text.fill("More rain makes a bigger flood.");
  await page.getByTestId("flood-words-save").click();
  await expect(page.getByTestId("flood-words-status")).toHaveText("Saved.");
  let t = await thinkingEntries(page);
  expect(t).toHaveLength(1);
  expect(t[0]).toMatchObject({ box: "think", version: 1, previousSeq: null, text: "More rain makes a bigger flood.", frame: null, because: "", evidence: [], rung: PAGE });

  // Same words again: nothing new.
  await page.getByTestId("flood-words-save").click();
  await expect(page.getByTestId("flood-words-status")).toHaveText("Already saved.");
  expect(await thinkingEntries(page)).toHaveLength(1);

  // Revise and save.
  await text.fill("More rain makes a bigger flood, and so does a longer storm.");
  await page.getByTestId("flood-words-save").click();
  t = await thinkingEntries(page);
  expect(t.map((e) => [e.version, e.previousSeq, e.text, e.frame])).toEqual([
    [1, null, "More rain makes a bigger flood.", null],
    [2, t[0].seq, "More rain makes a bigger flood, and so does a longer storm.", null],
  ]);
  const fact = await page.evaluate(() => (window as any).__hazbot.floodWords.thinking());
  expect(fact).toEqual({ versionSeqs: [t[0].seq, t[1].seq], latestSeq: t[1].seq, latestVersion: 2 });

  // A revision saved by leaving the box (blur) is a third version.
  await text.fill("More rain, a longer storm and a higher river all make a bigger flood.");
  await page.getByTestId("flood-words-save").focus();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expect.poll(async () => (await thinkingEntries(page)).length).toBe(3);

  // Reload: the latest version comes back, and restoring writes nothing.
  await page.reload({ waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.floodWords, undefined, { timeout: 900_000 });
  await expect(page.getByTestId("flood-words-text")).toHaveValue("More rain, a longer storm and a higher river all make a bigger flood.");
  t = await thinkingEntries(page);
  expect(t.map((e) => [e.version, e.previousSeq])).toEqual([
    [1, null],
    [2, t[0].seq],
    [3, t[1].seq],
  ]);
  expect(await page.evaluate(() => (window as any).__hazbot.floodWords.thinking())).toEqual({ versionSeqs: t.map((e) => e.seq), latestSeq: t[2].seq, latestVersion: 3 });
  // No action of ours was dispatched, and the sim was never operated by us.
  expect((await record(page)).some((e) => e.kind === "action-dispatched")).toBe(false);
  expect(errors).toEqual([]);
});

test("without facts=1 a flood page has no box, no debug entry and no thinking entry", async ({ page }) => {
  test.setTimeout(1_500_000);
  await page.goto(BASE, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.record, undefined, { timeout: 900_000 });
  await expect(page.getByTestId("flood-words")).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__hazbot.floodWords)).toBeUndefined();
  expect(await page.evaluate(() => document.querySelector('[data-testid="thinking-region"], .surface-thinking')?.childElementCount ?? 0)).toBe(0);
  expect(await thinkingEntries(page)).toHaveLength(0);
});
