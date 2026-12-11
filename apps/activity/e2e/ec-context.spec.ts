// Plan 028 (unit BR, docs/completion/028-BR.md): the context slide decks (plan 020 CX1, `context=1`) on Evolution
// Readiness, which has no opening member: features/opening.ts `mountOpening` takes `mountWithContext` with no opening
// content, so the deck goes up alone (the deck modal, `withClip: false`). The decks are the curriculum's K17 member
// (curricula/evolution-readiness/context.ts, generated; every word a draft, so drafts=1).
//
//  1. For each deck's page (plan 028 SQ, docs/completion/028-SQ.md: ten decks er-a1 … er-a10, one per real activity, on
//     its first model page; was er-i1 … er-i4 and er-open), a fresh record: the deck is
//     up on slide 1 with the deck's slide count in dots; the student presses Next to the last slide and Start Exploring;
//     the deck is gone and the record holds one `context` shown and one dismissed entry (reached = of = slide count).
//     The deck's question card is not among the slides: each activity's question is PROPOSED (features/context.ts
//     shows only an approved one; 023-EC9.md BG39). Plan 028, unit AP: every question is approved, so each deck ends
//     on its question card (one step more).
//  2. a1p4 (er-a1 re-opens there, no deck of its own): no deck at load; the student presses "Read the start again" and
//     the er-a1 deck is up (trigger "reopen"), then Start Exploring closes it.
//  3. Without drafts=1 on a1p3: no deck, and `__hazbot.contextRefused` says why.
// Pictures to docs/completion/028-BR-shots/ (ec-context-*.png).
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const SHOTS = new URL("../../../docs/completion/028-BR-shots/", import.meta.url);
const DECKS = [
  { page: "a1p3", deck: "er-a1", kind: "activity", slides: 3 },
  { page: "a2p2", deck: "er-a2", kind: "activity", slides: 3 },
  { page: "a3p2", deck: "er-a3", kind: "activity", slides: 3 },
  { page: "a4p2", deck: "er-a4", kind: "activity", slides: 3 },
  { page: "a5p2", deck: "er-a5", kind: "activity", slides: 3 },
  { page: "a6p2", deck: "er-a6", kind: "activity", slides: 3 },
  { page: "a7p3", deck: "er-a7", kind: "activity", slides: 4 },
  { page: "a8p4", deck: "er-a8", kind: "activity", slides: 3 },
  { page: "a9p4", deck: "er-a9", kind: "activity", slides: 3 },
  { page: "a10p5", deck: "er-a10", kind: "activity", slides: 4 },
] as const;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const contextEntries = async (page: Page) => (await record(page)).filter((e) => e.kind === "context");
async function boot(page: Page, url: string) {
  await page.goto(url);
  await expect(page.frameLocator(SIM).locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
}

test.use({ viewport: { width: 1440, height: 900 } });

for (const d of DECKS) {
  test(`${d.page}: the ${d.deck} deck goes up alone, steps through ${d.slides} slides, and Start Exploring dismisses it`, async ({ page, networkGuard }) => {
    test.setTimeout(LOAD_MS + 60_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await boot(page, `/?sim=evolution-readiness&page=${d.page}&drafts=1&context=1`);
    const deck = page.getByTestId("context");
    await expect(deck).toBeVisible({ timeout: 30_000 });
    // Plan 028, unit AP (named edit; was d.slides steps and no question card): every activity's question is approved,
    // so each deck ends on its question card, one step and one dot more (flood's decks do the same, cx1-context.spec.ts).
    // NOT RUN (no browser in unit AP); edited by reasoning from features/context.ts and members.test.ts.
    const steps = d.slides + 1;
    await expect(page.getByTestId("context-dot")).toHaveCount(steps);
    expect(await page.evaluate(() => (window as any).__hazbot.context.status())).toMatchObject({ deckId: d.deck, kind: d.kind, withClip: false, busy: true, step: 0, steps });
    expect(await page.getByTestId("context-question").count()).toBe(1);
    await page.mouse.move(2, 2);
    await page.screenshot({ path: new URL(`ec-context-${d.page}-1.png`, SHOTS).pathname });
    for (let i = 1; i < steps; i++) await page.getByTestId("context-next").click();
    await expect(page.getByTestId("context-next")).toBeHidden();
    await expect(page.getByTestId("context-question")).toBeVisible();
    expect(await page.evaluate(() => (window as any).__hazbot.context.status())).toMatchObject({ step: steps - 1, reached: steps });
    await page.getByTestId("context-start").click();
    await expect(deck).toHaveCount(0);
    const entries = await contextEntries(page);
    expect(entries).toEqual([
      expect.objectContaining({ deckId: d.deck, phase: "shown", form: "modal", trigger: "entry" }),
      expect.objectContaining({ deckId: d.deck, phase: "dismissed", reached: steps, of: steps }),
    ]);
    expect(entries[1].shownSeq).toBe(entries[0].seq);
    await expect(page.getByTestId("context-reopen")).toBeVisible();
    expect(errors).toEqual([]);
    expect(networkGuard.violations).toEqual([]);
  });
}

test("a1p4: no deck of its own; Read the start again puts er-a1 up, and Start Exploring closes it", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "/?sim=evolution-readiness&page=a1p4&drafts=1&context=1");
  await expect(page.getByTestId("context-reopen")).toBeVisible({ timeout: 30_000 });
  expect(await page.getByTestId("context").count()).toBe(0);
  expect(await page.evaluate(() => (window as any).__hazbot.contextRefused)).toBe('context=1: no context deck on page "a1p4" of "evolution-readiness"');
  await page.getByTestId("context-reopen").click();
  await expect(page.getByTestId("context")).toBeVisible();
  await expect(page.getByTestId("context-dot")).toHaveCount(4); // plan 028 AP (was 3): + the approved question card
  await page.mouse.move(2, 2);
  await page.screenshot({ path: new URL("ec-context-a1p4-reopen.png", SHOTS).pathname });
  await page.getByTestId("context-start").click();
  await expect(page.getByTestId("context")).toHaveCount(0);
  expect(await contextEntries(page)).toEqual([
    expect.objectContaining({ deckId: "er-a1", phase: "shown", trigger: "reopen" }),
    expect.objectContaining({ deckId: "er-a1", phase: "dismissed", reached: 1, of: 4 }),
  ]);
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});

// Plan 028, unit AP2 (named edit; was "a1p3 without drafts=1: no deck, and the refusal says why", `contextRefused` "no
// slide of er-a1 may be shown here (its words are drafts ...)" and no deck): the owner approved the ten decks in round
// 2, so without drafts=1 the deck goes up with every slide and its question, nothing marked draft, nothing refused.
test("a1p3 without drafts=1: the deck goes up with all its slides and its question, nothing marked draft", async ({ page }) => {
  test.setTimeout(LOAD_MS + 30_000);
  await boot(page, "/?sim=evolution-readiness&page=a1p3&context=1");
  await expect(page.getByTestId("context")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("context-dot")).toHaveCount(4);
  expect(await page.evaluate(() => (window as any).__hazbot.contextRefused ?? null)).toBeNull();
  expect(await page.getByTestId("context").innerText()).not.toContain("[draft]");
});

// Plan 028, unit SQ: the photo on an introduction slide (a1-1, the greenhouse) is the figure's only image, source "open".
test("a1p3: slide 1 shows the greenhouse photo alone (source open), slide 2 a still of the model", async ({ page }) => {
  test.setTimeout(LOAD_MS + 30_000);
  await boot(page, "/?sim=evolution-readiness&page=a1p3&drafts=1&context=1");
  await expect(page.getByTestId("context")).toBeVisible({ timeout: 30_000 });
  const fig = (slide: string) => page.locator(`[data-slide="${slide}"] figure.context-picture`);
  await expect(fig("a1-1")).toHaveAttribute("data-source", "open");
  await expect(fig("a1-1").locator("img")).toHaveCount(1);
  await expect(fig("a1-1").locator("img")).toHaveAttribute("src", "/context/evolution-readiness/i1-1-photo.jpg");
  await expect(fig("a1-2")).toHaveAttribute("data-source", "model");
  expect(await page.locator('[data-slide="a1-1"] [data-testid="context-credit"]').count()).toBe(0);
});
