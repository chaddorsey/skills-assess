// Unit NB2 (owner's report 2026-12-10, docs/completion/024-NB2.md): "Long sub-questions seem to expand past the sidebar
// drawer". Flood A5P5 with the defaults profile on (question=1 and notebook=1 in it), the "My claims" tab, in a browser.
// The spec plays the student only (it types, presses Save, the sub-question control, Start, the shelf's Save, the card's
// attach controls); it reads the record through __hazbot and appends nothing. Synthetic runs only.
//
//  1. The owner's case: the owner's sub-question, then a claim (normal words). Before NB2 the card's "Attach to" select,
//     which lists that sub-question, widened the thinking region to 470 px against a 288 px page.
//  2. The long cases: a sub-question that is one unbroken word, a claim with one, the claim given a run and attached to
//     that sub-question (so the claim's row under it and the card's "On:" row show the long word).
// After each, at 1440x900 and 1280x800, in the normal and the wide state: every descendant of .notebook-page (shown,
// with a box) has getBoundingClientRect().right <= .notebook's right + 1, and so does every text run in it (a
// Range over each text node; a word cut off at the page's edge would be wider). Pictures into
// docs/completion/024-NB2-shots/ (after-*.png).
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FLOOD_FRAME = "/sim/flooding-model/index.html";
const LOAD_MS = 900_000;
const STEP_MS = 60_000;
const SHOTS = new URL("../../../docs/completion/024-NB2-shots/", import.meta.url);
const URL_A5P5 = "/?sim=flooding-model&page=a5p5&defaults=on";
const OWNER_SUBQ = "If the land has more city on it in the future, what will happen?";
const OWNER_CLAIM = "Rain in the future won't soak in quickly because the land is less permeable.";
const LONG_WORD = `Whatabout${"a".repeat(140)}?`;
const LONG_CLAIM = `Soakingup${"a".repeat(140)} rain is slower when the city is bigger, and this is a long claim that goes on and on for several lines.`;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);

async function press(page: Page, name: string): Promise<any> {
  const before = (await events(page, name)).length;
  await page.frameLocator(SIM).locator('[data-testid="start-stop-button"]').click();
  await page.mouse.move(0, 0);
  await expect.poll(async () => (await events(page, name)).length, { timeout: STEP_MS }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}

// What sticks out past the notebook's right edge: elements, then text runs.
async function overflow(page: Page): Promise<{ notebook: number; page: number; elements: string[]; text: string[] }> {
  return page.evaluate(() => {
    const nb = document.querySelector<HTMLElement>('[data-testid="notebook"]')!.getBoundingClientRect();
    const pg = document.querySelector<HTMLElement>('[data-testid="notebook-claims"]')!;
    const elements = [...pg.querySelectorAll<HTMLElement>("*")]
      .filter((e) => e.getClientRects().length > 0 && e.getBoundingClientRect().right > nb.right + 1)
      .map((e) => `${e.tagName}.${[...e.classList].join(".")}[${e.dataset.testid ?? ""}] right=${e.getBoundingClientRect().right.toFixed(1)}`);
    const text: string[] = [];
    const walk = document.createTreeWalker(pg, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (!n.textContent!.trim()) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      const b = r.getBoundingClientRect();
      if (b.width > 0 && b.right > nb.right + 1) text.push(`${n.textContent!.slice(0, 30)} right=${b.right.toFixed(1)}`);
    }
    return { notebook: nb.right, page: pg.getBoundingClientRect().width, elements, text };
  });
}

async function checkBoth(page: Page, label: string, shot: string): Promise<void> {
  for (const [w, h] of [[1440, 900], [1280, 800]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(600);
    for (const wide of [false, true]) {
      const expand = page.getByTestId("notebook-expand");
      if ((await expand.getAttribute("aria-expanded")) !== String(wide)) await expand.click();
      await expect(expand).toHaveAttribute("aria-expanded", String(wide));
      await page.waitForTimeout(400);
      const o = await overflow(page);
      console.log(`NB2 ${label} ${w}x${h} ${wide ? "wide" : "normal"}`, JSON.stringify(o));
      expect(o.elements, `${label} ${w}x${h} ${wide ? "wide" : "normal"}: elements`).toEqual([]);
      expect(o.text, `${label} ${w}x${h} ${wide ? "wide" : "normal"}: text`).toEqual([]);
      if (!wide) {
        // The sub-questions in view, as the owner's picture had them.
        await page.evaluate(() => document.querySelector('[data-testid="claim-subqs"]')!.scrollIntoView({ block: "start" }));
        await page.mouse.move(0, 0);
        await page.screenshot({ path: new URL(`after-${shot}-${w}.png`, SHOTS).pathname });
      }
    }
    const expand = page.getByTestId("notebook-expand");
    if ((await expand.getAttribute("aria-expanded")) === "true") await expand.click();
  }
  await page.setViewportSize({ width: 1440, height: 900 });
}

async function addSubq(page: Page, text: string): Promise<void> {
  const before = (await page.evaluate(() => (window as any).__hazbot.claims.status().subQuestions.length)) as number;
  await page.getByTestId("claim-subq-add").click();
  await page.getByTestId("claim-subq-input").fill(text);
  await page.getByTestId("claim-subq-save").click();
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.claims.status().subQuestions.length)).toBe(before + 1);
}
async function addClaim(page: Page, text: string): Promise<void> {
  await page.getByTestId("flood-words-text").fill(text);
  await page.getByTestId("flood-words-save").click();
  await expect(page.getByTestId("flood-words-text")).toHaveValue("");
}

test.use({ viewport: { width: 1440, height: 900 } });

test("NB2: long sub-questions and claims stay inside the notebook's page, normal and wide, at 1440x900 and 1280x800", async ({ page }) => {
  test.setTimeout(LOAD_MS + 600_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL_A5P5, { waitUntil: "commit" });
  const start = page.frameLocator(SIM).locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect
    .poll(() => page.frames().find((f) => f.url().includes(FLOOD_FRAME))?.evaluate(() => !!(window as any).sim?.dataReady) ?? false, { timeout: LOAD_MS, intervals: [500] })
    .toBe(true);
  await page.waitForFunction(() => !!(window as any).__hazbot?.claims, undefined, { timeout: LOAD_MS });
  // The profile's context=1: the page's context deck is up on entry for a fresh record (as in defaults-on.spec.ts).
  const deck = page.getByTestId("context");
  await expect(deck).toBeVisible({ timeout: LOAD_MS });
  await page.getByTestId("context-start").click();
  await expect(deck).toHaveCount(0);
  await expect(page.getByTestId("notebook-tab-claims")).toHaveAttribute("aria-selected", "true");

  // 1. The owner's case.
  await addSubq(page, OWNER_SUBQ);
  await addClaim(page, OWNER_CLAIM);
  const target = page.locator('[data-testid="claim-card"][data-claim="claim-1"] [data-testid="claim-attach-target"]');
  await expect(target.locator("option")).toContainText([OWNER_SUBQ]);
  await checkBoth(page, "owner", "owner-case");

  // 2. The long cases: unbroken words, a run, the claim attached to the sub-question.
  await addSubq(page, LONG_WORD);
  await addClaim(page, LONG_CLAIM);
  const started = await press(page, "SimulationStarted");
  await page.waitForTimeout(2_000);
  await press(page, "SimulationStopped");
  await page.getByTestId("saved-runs-save-run").click();
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === started.seq) ?? null, { timeout: STEP_MS }).not.toBeNull();
  await page.keyboard.press("Escape");
  const saved = (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === started.seq);
  await page.getByTestId("notebook-tab-claims").click();
  const card = page.locator('[data-testid="claim-card"][data-claim="claim-2"]');
  await card.getByTestId("claim-2-attach-open").click();
  await card.locator(`[data-testid="claim-2-picker-check"][data-item="${saved.item}"]`).check();
  await card.locator(`[data-testid="claim-2-picker-stance"][data-item="${saved.item}"]`).selectOption("supports");
  await card.getByTestId("claim-2-picker-attach").click();
  await expect(card.locator(`[data-testid="claim-chip"][data-item="${saved.item}"]`)).toBeVisible();
  await card.getByTestId("claim-attach-target").selectOption("subq-2");
  await card.getByTestId("claim-attach").click();
  await expect(page.locator('[data-testid="claim-subq"][data-subq="subq-2"] [data-testid="claim-subq-claim"][data-claim="claim-2"]')).toBeVisible();
  await checkBoth(page, "long", "long-words");

  expect(errors).toEqual([]);
});
