// Plan 020, unit CX1: the activity context slides (features/context.ts), behind `context=1` (in no profile), with
// drafts=1 (every slide word is a draft). Synthetic runs only: no student record is read.
// Named edit (plan 020 unit CX2): the owner's review of 2026-12-09 approved the slide words, so every URL here is
// context=1 WITHOUT drafts=1 (was `&drafts=1` throughout), nothing is marked "[draft]", the open deck has 2 slides
// (open-3's sentences are on open-2), and a2p1-4 shows the new map picture with an empty alt (its alt row is the one
// draft). Named edit (plan 020 unit AP2): that alt row is approved now (the owner's round 2), so a2p1-4's alt is its
// words.
//
// (a) flood a1p7 with context=1&opening=modal: the clip first; its Next leads to the slides (all clicked through:
//     slides 2, 3, 4; slide 1 is left out with the clip); then know/wonder; then the question card; Start Exploring;
//     the record holds the opening's and the deck's entries.
// (b) a2p1 with context=1: Activity 2's slides open on slide 1; Start Exploring at once (a skip); the page is usable
//     (no dialog open, the simulation frame is what is at the stage's centre); a reload does not show the deck again;
//     the re-open control shows it again from slide 1.
// (c) a2p6: the page card, once. Named edit (plan 020, unit FR2): it ends on Activity 2's question card (G-4 A).
// (d) the pictures for review: every deck's slides at 1440x900, and a1p7, a2p1 and a2p6 at 1280x800, into
//     docs/completion/020-CX1-shots/.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const LOAD_MS = 900_000;
const SIM = '[data-testid="sim-frame"]';
const SHOTS = join(process.cwd(), "../../docs/completion/020-CX1-shots");
const SIZES = { s1440: { width: 1440, height: 900 }, s1280: { width: 1280, height: 800 } } as const;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const contextOf = async (page: Page) => (await record(page)).filter((e) => e.kind === "context");

async function bootTo(page: Page, url: string): Promise<void> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.record, null, { timeout: LOAD_MS });
}
async function shot(page: Page, name: string): Promise<void> {
  mkdirSync(SHOTS, { recursive: true });
  // Every image of the step in view is loaded (complete, with a non-zero natural width) and decoded before the picture
  // is taken (020-CX1.md: the Elkader boxes once came out empty, a screenshot taken before the decode).
  await page.waitForFunction(
    () => [...document.querySelectorAll<HTMLImageElement>(".context-slide:not([hidden]) img")].every((i) => i.complete && i.naturalWidth > 0),
    null,
    { timeout: 30_000 },
  );
  await page.evaluate(() => Promise.all([...document.querySelectorAll<HTMLImageElement>(".context-slide:not([hidden]) img")].map((i) => i.decode().catch(() => {}))));
  await page.waitForTimeout(150);
  await page.screenshot({ path: join(SHOTS, `${name}.png`) });
}
const shownSlide = (page: Page) =>
  page.evaluate(() => {
    const steps = [...document.querySelectorAll<HTMLElement>(".context-steps > *")];
    const s = steps.find((x) => !x.hidden && x.offsetParent !== null);
    return s ? (s.dataset.slide ?? s.dataset.testid ?? "?") : null;
  });

test("(a) a1p7 with the opening: clip, then every slide, then know/wonder, then the question card", async ({ page }) => {
  test.setTimeout(LOAD_MS + 180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  for (const [size, vp] of Object.entries(SIZES)) {
    await page.setViewportSize(vp);
    await page.context().clearCookies();
    await page.goto("/?sim=flooding-model&page=a1p7", { waitUntil: "commit" });
    await page.evaluate(() => localStorage.clear());
    await bootTo(page, "/?sim=flooding-model&page=a1p7&opening=modal&context=1");
    const opening = page.getByTestId("opening");
    await expect(opening).toBeVisible({ timeout: LOAD_MS });
    await expect(opening).toHaveAttribute("data-context", "flood-a1");
    // The clip first, the slides not yet shown.
    await expect(page.getByTestId("opening-clip")).toBeVisible();
    await expect(page.getByTestId("context-deck")).toBeHidden();
    const start = page.getByRole("button", { name: "Start Exploring" });
    expect(await start.isEnabled()).toBe(true);
    await shot(page, `a1p7-0-clip-${size}`);
    await page.getByTestId("opening-to-questions").click();
    const order: (string | null)[] = [];
    for (let i = 0; i < 8; i++) {
      order.push(await shownSlide(page));
      expect(await start.isEnabled()).toBe(true);
      await shot(page, `a1p7-${i + 1}-${order.at(-1)}-${size}`);
      if (!(await page.getByTestId("context-next").isVisible())) break;
      await page.getByTestId("context-next").click();
    }
    expect(order).toEqual(["a1p7-2", "a1p7-3", "a1p7-4", "opening-questions", "flood-a1-question"]);
    // The first slide's picture is the openly licensed Landsat pair, with its CC BY credit and a draft alt text.
    await page.getByTestId("context-dot").first().click();
    await expect(page.locator('[data-slide="a1p7-2"] img')).toHaveAttribute("src", "/context/flood/missouri-2018-2019.jpg");
    // Named edit (CX2): was /Missouri River.*\[draft\]$/; the alt text is approved now.
    await expect(page.locator('[data-slide="a1p7-2"] img')).toHaveAttribute("alt", /Missouri River.*\.$/);
    expect(await page.locator('[data-wording="draft"]').count()).toBe(0);
    await expect(page.locator('[data-slide="a1p7-2"] [data-testid="context-credit"]')).toHaveText("Image: NASA Goddard Space Flight Center (Landsat 8), CC BY 2.0");
    await page.getByTestId("context-dot").last().click();
    await expect(page.getByTestId("context-question")).toContainText("Why do some places along a river flood while others stay dry?");
    await start.click();
    await expect(opening).toHaveCount(0);
    const kinds = (await record(page)).filter((e) => e.kind === "opening" || e.kind === "context").map((e) => `${e.kind}:${e.phase}`);
    expect(kinds).toEqual(["opening:shown", "context:shown", "opening:dismissed", "context:dismissed"]);
    expect((await contextOf(page)).at(-1)).toMatchObject({ deckId: "flood-a1", reached: 5, of: 5, rung: "a1p7" });
    if (size === "s1440") await shot(page, "a1p7-9-after-1440");
  }
  expect(errors).toEqual([]);
});

test("(b) a2p1: Activity 2's slides, a skip, the page usable; a reload does not show them again; the control re-opens them", async ({ page }) => {
  test.setTimeout(3 * LOAD_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewportSize(SIZES.s1440);
  const url = "/?sim=flooding-model&page=a2p1&context=1";
  await bootTo(page, url);
  const deck = page.getByTestId("context");
  await expect(deck).toBeVisible({ timeout: LOAD_MS });
  await expect(deck).toHaveAttribute("data-deck", "flood-a2");
  expect(await shownSlide(page)).toBe("a2p1-1");
  await expect(page.getByTestId("context-dot")).toHaveCount(5);
  // Skip at once.
  const start = page.getByTestId("context-start");
  expect(await start.isEnabled()).toBe(true);
  await start.click();
  await expect(deck).toHaveCount(0);
  expect((await contextOf(page)).map((e) => [e.phase, e.deckId, e.phase === "dismissed" ? e.reached : e.trigger])).toEqual([
    ["shown", "flood-a2", "entry"],
    ["dismissed", "flood-a2", 1],
  ]);
  // The page is usable: nothing open, the stage's centre is the simulation's frame.
  expect(await page.locator("dialog[open]").count()).toBe(0);
  const fb = (await page.locator(SIM).boundingBox())!;
  const centre = await page.evaluate(([x, y]) => (document.elementFromPoint(x!, y!) as HTMLElement | null)?.dataset?.testid ?? null, [fb.x + fb.width / 2, fb.y + fb.height / 2]);
  expect(centre).toBe("sim-frame");
  await page.waitForFunction(() => !!(window as any).__hazbot?.bridge, null, { timeout: LOAD_MS });
  await shot(page, "a2p1-after-skip-1440");

  // A reload: the record holds the dismissal, so the deck is not shown again.
  await bootTo(page, url);
  await page.waitForTimeout(3_000);
  expect(await page.getByTestId("context").count()).toBe(0);
  expect(await page.evaluate(() => (window as any).__hazbot.contextRefused)).toMatch(/already dismissed/);

  // The re-open control shows it again, from slide 1, then Next through it.
  const reopen = page.getByTestId("context-reopen");
  await expect(reopen).toBeVisible();
  await expect(reopen).toHaveText("Introduction");
  await shot(page, "a2p1-reopen-control-1440");
  await reopen.click();
  await expect(deck).toBeVisible();
  for (let i = 1; i <= 5; i++) {
    const at = await shownSlide(page);
    await shot(page, `a2p1-${i}-${at}-1440`);
    if (i < 5) await page.keyboard.press("ArrowRight");
  }
  expect(await shownSlide(page)).toBe("flood-a2-question");
  // CX2: a2p1-2 shows a2p1-1's picture; a2p1-4 the past map near the flood's peak. Named edit (AP2): was an empty alt
  // (a draft row); the row is approved now.
  await expect(page.locator('[data-slide="a2p1-2"] img')).toHaveAttribute("src", "/context/flood/model-past-topo.jpg");
  await expect(page.locator('[data-slide="a2p1-4"] img')).toHaveAttribute("src", "/context/flood/model-past-flood-peak.jpg");
  await expect(page.locator('[data-slide="a2p1-4"] img')).toHaveAttribute("alt", "The model's map of Silverton in a big flood, with blue flood water spread out beside the river near the farms and the town.");
  await page.getByTestId("context-start").click();
  await expect(deck).toHaveCount(0);
  expect((await contextOf(page)).slice(-2).map((e) => [e.phase, e.phase === "shown" ? e.trigger : e.reached])).toEqual([
    ["shown", "reopen"],
    ["dismissed", 5],
  ]);
  expect(errors).toEqual([]);
});

test("(c) a2p6: the page card, once", async ({ page }) => {
  test.setTimeout(2 * LOAD_MS);
  for (const [size, vp] of Object.entries(SIZES)) {
    await page.setViewportSize(vp);
    await page.goto("/?sim=flooding-model&page=a2p6", { waitUntil: "commit" });
    await page.evaluate(() => localStorage.clear());
    await bootTo(page, "/?sim=flooding-model&page=a2p6&context=1");
    const deck = page.getByTestId("context");
    await expect(deck).toBeVisible({ timeout: LOAD_MS });
    await expect(deck).toHaveAttribute("data-deck", "flood-a2p6-card");
    await expect(page.getByTestId("context-slide")).toContainText("Three gauges");
    await expect(page.getByTestId("context-slide")).not.toContainText("[draft]");
    // Named edit (plan 020, unit FR2, G-4 A, round 3): the page card now ends on Activity 2's question card, with a2p6's
    // frame line, so it has two steps and Next shows on the first. Was: expect(context-next).toBeHidden().
    await expect(page.getByTestId("context-dot")).toHaveCount(2);
    await expect(page.getByTestId("context-next")).toBeVisible();
    await shot(page, `a2p6-card-${size}`);
    await page.getByTestId("context-next").click();
    await expect(page.getByTestId("context-question")).toContainText("What causes floods to be different sizes?");
    await expect(page.getByTestId("context-frame")).toHaveText("Can the same storm make a small flood one time and a big flood another?");
    await page.getByTestId("context-start").click();
    await expect(deck).toHaveCount(0);
    await bootTo(page, "/?sim=flooding-model&page=a2p6&context=1");
    await page.waitForTimeout(3_000);
    expect(await page.getByTestId("context").count()).toBe(0);
  }
});

test("(d) the other decks' slides, for review (1440x900)", async ({ page }) => {
  test.setTimeout(6 * LOAD_MS);
  await page.setViewportSize(SIZES.s1440);
  for (const p of ["a3p4", "a4p5", "a5p2", "a5p4", "open"]) {
    await page.goto(`/?sim=flooding-model&page=${p}`, { waitUntil: "commit" });
    await page.evaluate(() => localStorage.clear());
    await bootTo(page, `/?sim=flooding-model&page=${p}${p === "open" ? "&open=1" : ""}&context=1`);
    await expect(page.getByTestId("context")).toBeVisible({ timeout: LOAD_MS });
    // CX2: the open deck has 2 slides (open-3's sentences follow open-2's own); it has no question card.
    if (p === "open") {
      await expect(page.getByTestId("context-dot")).toHaveCount(2);
      await expect(page.locator('[data-slide="open-2"]')).toContainText("This model shows where water goes.");
      await expect(page.locator('[data-slide="open-2"]')).toContainText("It does not show damage to homes, roads or people.");
    }
    for (let i = 1; i <= 6; i++) {
      await shot(page, `${p}-${i}-${await shownSlide(page)}-1440`);
      if (!(await page.getByTestId("context-next").isVisible())) break;
      await page.getByTestId("context-next").click();
    }
    await page.getByTestId("context-start").click();
    await expect(page.getByTestId("context")).toHaveCount(0);
  }
});

test("(e) with question=1, the re-open control sits beside the central question (a2p1)", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  for (const [size, vp] of Object.entries(SIZES)) {
    await page.setViewportSize(vp);
    await page.goto("/?sim=flooding-model&page=a2p1", { waitUntil: "commit" });
    await page.evaluate(() => localStorage.clear());
    await bootTo(page, "/?sim=flooding-model&page=a2p1&context=1&question=1");
    await expect(page.getByTestId("context")).toBeVisible({ timeout: LOAD_MS });
    await page.getByTestId("context-start").click();
    const band = page.getByTestId("central-question");
    await expect(band).toBeVisible();
    await expect(band.getByTestId("context-reopen")).toBeVisible();
    await expect(page.locator(`${SIM} ~ [data-testid="context-reopen"]`)).toHaveCount(0);
    await shot(page, `a2p1-reopen-beside-question-${size}`);
    await band.getByTestId("context-reopen").click();
    await expect(page.getByTestId("context")).toBeVisible();
    await page.getByTestId("context-start").click();
  }
});
