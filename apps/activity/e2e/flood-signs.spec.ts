// Plan 018, unit FS1 (docs/completion/018-FS1.md; plan 018 "Amendment 2026-12-06", FS1): sibling signs on flood,
// behind `signs=1` with `family=1`, on A2P1 with the flood card (`statements=1`).
//
// `opening=beside` lets a statement be posed before any run (plan 007 amendment 19), so no model run is needed (as
// flood-ask.spec.ts). Test 1: ST-F-007 (an A2P1 statement with an approved sign wording, SW-F-007) is posed through
// the debug handle; the chick enters and holds it up on a sign in the sign wording, through the page's dispatcher
// (source `rules`); no card until the student picks the sign; the pick opens the card in the statement table's card
// wording; Wonder is answered with a prediction. The record holds, in order: familyEnter, showSigns, the posing with
// `presenter: "sibling"` naming the chick and the showSigns entry, the `sign-pick`, the answer tied to the posing.
// No action of tier `operate`, no `say`, no `setPrompt`, no `action-rejected`.
// Test 2: the same page without `signs=1`: the debug posing is the page's (presenter `activity`), the card opens at
// once, and the family does nothing.
//
// Pictures to docs/completion/018-FS1-shots/.
import type { Page } from "@playwright/test";
import { ACTION_SPECS, FLOOD_SIGN_WORDINGS, FLOOD_STATEMENTS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const SHOTS = new URL("../../../docs/completion/018-FS1-shots/", import.meta.url);
const ST = "ST-F-007";
const CARD_WORDS = FLOOD_STATEMENTS.find((r) => r.id === ST)!.words;
const SIGN_WORDS = FLOOD_SIGN_WORDINGS[ST]!;

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");

async function boot(page: Page, query: string) {
  await page.goto(`/?sim=flooding-model&page=a2p1&statements=1&opening=beside&family=1${query}`);
  await expect(page.frameLocator(SIM).locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await expect(page.getByTestId("surface")).toHaveAttribute("data-statements", "flood");
  await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: 600_000 });
  expect(await h<boolean[]>(page, "family.offstage")).toEqual([true, true, true]);
}

test.use({ viewport: { width: 1440, height: 900 } });

// Plan 020, unit PA2 (named edit): signs=1 is RETIRED (the owner's fix 5, "And do 5's suggestions."; docs/completion/020-PA2.md): the switch is an inert no-op, so this path cannot be reached from a page's URL. Skipped; its code is kept for a later removal.
test.skip("signs=1 with family=1 on A2P1: the chick holds ST-F-007 up on a sign; the pick opens the flood card; Wonder answered; the posing is the sibling's", async ({ page }) => {
  test.setTimeout(LOAD_MS + 240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "&signs=1");
  expect(SIGN_WORDS).not.toBe(CARD_WORDS);
  expect(await page.evaluate(() => typeof (window as any).__hazbot.statement.poseByFamily)).toBe("function");
  await expect(page.getByTestId("statement-card")).toHaveCount(0);

  // Posed through the debug handle: through the chick (a promise of the posing).
  const posed = await h<{ statementId: string; posedSeq: number; sibling: string; shownSeq: number }>(page, "statement.pose", ST);
  expect(posed).toMatchObject({ statementId: ST, sibling: "chick" });
  expect(await h<boolean[]>(page, "family.offstage")).toEqual([false, true, true]);
  // No card until the student picks the sign.
  await expect(page.getByTestId("statement-card")).toHaveCount(0);

  // The sign is up: pick it at its hit area's live centre (the boards bob; statement-family.spec.ts).
  await page.waitForFunction(() => {
    const a = (window as any).__hazbot.family.hitAreas();
    return !!a && !!a[0];
  }, undefined, { timeout: 120_000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: new URL("01-sign-up.png", SHOTS).pathname });
  await page.waitForTimeout(300);
  const centre = await page.evaluate(() => {
    const r = (window as any).__hazbot.family.hitAreas()[0];
    const x = r.x + r.w / 2;
    const y = r.y + r.h / 2;
    return { x, y, slot: (document.elementFromPoint(x, y) as HTMLElement | null)?.dataset.slot ?? null };
  });
  expect(centre.slot).toBe("0");
  await page.mouse.click(centre.x, centre.y);
  await page.waitForFunction(() => (window as any).__hazbot.family.picked() === 0, undefined, { timeout: 30_000 });
  await page.mouse.move(700, 880);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  // The card shows the statement table's card wording (plan 012 G13c); the sign showed the sign wording.
  await expect(page.getByTestId("statement-card-text")).toHaveText(CARD_WORDS);
  await page.screenshot({ path: new URL("02-card-open.png", SHOTS).pathname });

  // Wonder, with a prediction.
  await page.getByTestId("statement-wonder").click();
  for (const k of ["if", "then", "will", "because"]) await page.getByTestId(`statement-frame-${k}`).fill("an invented blank");
  await page.getByTestId("statement-save-prediction").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
  await page.screenshot({ path: new URL("03-answered.png", SHOTS).pathname });

  const rec = await record(page);
  const enter = rec.find((e) => e.kind === "action-dispatched" && e.action.type === "familyEnter");
  const show = rec.find((e) => e.kind === "action-dispatched" && e.action.type === "showSigns");
  expect(enter).toMatchObject({ source: "rules", action: { type: "familyEnter", siblings: ["chick"] } });
  expect(show).toMatchObject({ source: "rules", action: { type: "showSigns", presenter: "sibling", signs: [{ sibling: "chick", idea: ST, text: SIGN_WORDS }], layout: "stagger" } });
  const statements = rec.filter((e) => e.kind === "statement");
  expect(statements).toHaveLength(2);
  const [posing, answer] = statements;
  expect(posing).toEqual({ seq: posed.posedSeq, at: expect.any(Number), rung: "a2p1", kind: "statement", statementId: ST, presenter: "sibling", sibling: "chick", words: SIGN_WORDS, response: null, supportSeq: null, shownSeq: show.seq });
  const pick = rec.find((e) => e.kind === "sign-pick");
  expect(pick).toMatchObject({ actor: "student", sibling: "chick", slot: 0, idea: ST, text: SIGN_WORDS, shownSeq: show.seq });
  expect(answer).toMatchObject({ statementId: ST, posedSeq: posed.posedSeq, response: "wonder", assistance: "prompted-content", supportSeq: null });
  expect(enter.seq).toBeLessThan(show.seq);
  expect(show.seq).toBeLessThan(posing.seq);
  expect(posing.seq).toBeLessThan(pick.seq);
  expect(pick.seq).toBeLessThan(answer.seq);

  // Nothing operated the simulation; Hazbot said nothing; nothing was refused.
  const types = rec.filter((e) => e.kind === "action-dispatched").map((e) => e.action.type as ActionType);
  console.log(`FS1-NOTES dispatched ${JSON.stringify(types)}`);
  expect(types.map((t) => ACTION_SPECS[t].tier)).not.toContain("operate");
  expect(types).not.toContain("say");
  expect(types).not.toContain("setPrompt");
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(errors).toEqual([]);
});

test("without signs=1 (family=1 on the page): the debug posing is the page's card, as before; the family does nothing", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  await boot(page, "");
  expect(await page.evaluate(() => (window as any).__hazbot.statement.poseByFamily)).toBeUndefined();
  const posed = await h<{ statementId: string; posedSeq: number }>(page, "statement.pose", ST);
  expect(posed).toEqual({ statementId: ST, posedSeq: expect.any(Number) });
  await expect(page.getByTestId("statement-card")).toBeVisible();
  await expect(page.getByTestId("statement-card-text")).toHaveText(CARD_WORDS);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "statement")).toMatchObject([{ presenter: "activity", words: CARD_WORDS }]);
  expect(rec.filter((e) => e.kind === "action-dispatched")).toEqual([]);
  expect(await h<boolean[]>(page, "family.offstage")).toEqual([true, true, true]);
});
