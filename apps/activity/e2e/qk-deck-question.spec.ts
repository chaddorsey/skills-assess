// Plan 028, unit QK (docs/plans/2026-12-10-028-feat-evolution-readiness-parity-plan.md; the owner's DEC-bg39 yes,
// 2026-12-10; docs/completion/028-QK.md): Evolution Readiness's context deck er-a1 (was er-i1) on a1p3 and its question card.
//
// The deck's last card is the investigation's central question, looked up by the deck's `question` key ("i1") in the
// curriculum's questions member, and shown only when that row's status is "approved" (features/context.ts
// resolveDeck). Before QK the member's rows were keyed "a101" … "a104" (plan 023 BG39), so no deck found its row.
// Today every evo question is PROPOSED, and QK changes no status (that is unit AP's), so:
//  1. Live, a1p3 with context=1&drafts=1: the deck opens; stepped to its end, its last step is a slide and there
//     is no question card (the approved-only rule is kept); and the app's own questions member, read in the page,
//     has the row "CQ-E-i1" under the deck's key "i1".
//  2. Rendered with the app's own modules (the dev server's, the same instances the page runs), the same deck built
//     from a copy of the curriculum whose question rows say "approved" (what AP will make them) ends on the question
//     card "Why does a plant grow well in one place and not in another?". A picture of that card is written to
//     docs/completion/028-QK-shots/.
// Plan 028, unit SQ (docs/completion/028-SQ.md; was deck er-i1, key "i1", row CQ-E-i1, "Why does a plant grow well in
// one place and not in another?"): the decks and questions are the real activities'; deck er-a1 on a1p3, key "a1",
// row CQ-E-a1, its student form "What do plants need to live?". The test's intent is unchanged: a deck's question
// reaches the question card. NOT RUN by unit SQ (no browser); edited by reasoning.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const URL = "/?sim=evolution-readiness&page=a1p3&context=1&drafts=1";
const QUESTION = "What do plants need to live?";
const SHOTS = join(process.cwd(), "../../docs/completion/028-QK-shots");

async function boot(page: Page): Promise<void> {
  await page.goto(URL);
  await expect(page.frameLocator(SIM).locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
}

test.use({ viewport: { width: 1440, height: 900 } });

// Plan 028, unit AP (named edit; was "while its question is proposed it ends on a slide", status "proposed"): CQ-E-a1 is
// approved, so the live deck ends on its question card. NOT RUN (no browser in unit AP); edited by reasoning.
test("a1p3, drafts=1: deck er-a1 opens; its question approved, it ends on the question card; its key a1 names CQ-E-a1", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await boot(page);
  const deck = page.locator('[data-testid="context"][data-deck="er-a1"]');
  await expect(deck).toBeVisible({ timeout: 30_000 });
  const next = deck.getByTestId("context-next");
  for (let i = 0; i < 20 && (await next.isVisible()); i++) await next.click();
  await expect(next).toBeHidden();
  await expect(deck.locator(".context-steps > :not([hidden])")).toHaveAttribute("data-testid", "context-question");
  await expect(deck.getByTestId("context-question")).toContainText(QUESTION);
  const row = await page.evaluate(async () => {
    // The dev server's own module (a string, so that tsc does not resolve the browser path).
    const at = "/src/curricula/evolution-readiness/index.ts";
    const m = await import(/* @vite-ignore */ at);
    const deckQ = m.erCurriculum.context.decks.find((d: { id: string }) => d.id === "er-a1").question;
    const r = m.erCurriculum.questions?.rows.find((x: { activity: string }) => x.activity === deckQ);
    return { deckQ, id: r?.id ?? null, status: r?.status ?? null, text: r?.text ?? null };
  });
  expect(row).toEqual({ deckQ: "a1", id: "CQ-E-a1", status: "approved", text: QUESTION });
  expect(networkGuard.violations).toEqual([]);
});

test("deck er-a1 built from the app's modules with its question approved ends on the question card (picture)", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await boot(page);
  const live = page.locator('[data-testid="context"][data-deck="er-a1"]');
  await expect(live).toBeVisible({ timeout: 30_000 });
  await live.getByTestId("context-start").click();
  await expect(live).toHaveCount(0);
  await page.evaluate(async () => {
    const at = ["/src/curricula/evolution-readiness/index.ts", "/src/features/context.ts"];
    const m = await import(/* @vite-ignore */ at[0]!);
    const c = await import(/* @vite-ignore */ at[1]!);
    const cur = m.erCurriculum;
    const approved = { ...cur, questions: { ...cur.questions, rows: cur.questions.rows.map((r: object) => ({ ...r, status: "approved" })) } };
    const deck = cur.context.decks.find((d: { id: string }) => d.id === "er-a1");
    const search = window.location.search;
    const slides = c.resolveDeck(deck, cur.context, approved, search, false, "a1p3");
    const stepper = c.buildStepper(slides, c.stepperWords(cur.context, cur, search), true);
    const modal = c.buildDeckModal(stepper, "modal", "qk-er-a1", () => undefined);
    modal.root.dataset.testid = "qk-context";
    document.body.appendChild(modal.root);
    (modal.root as HTMLDialogElement).showModal();
    stepper.go(stepper.count() - 1);
  });
  const card = page.locator('[data-testid="qk-context"] [data-testid="context-question"]');
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute("data-slide", "er-a1-question");
  await expect(card).toContainText(QUESTION);
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: join(SHOTS, "er-a1-question-card-approved-copy-1440.png") });
  expect(networkGuard.violations).toEqual([]);
});
