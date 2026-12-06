// Plan 018, unit FT1 (docs/completion/018-FT1.md; plan 018 "Amendment 2026-12-06", FT1, with the owner's rulings of
// 2026-12-06): the triad poser, behind `triads=1` with `family=1`, invoked by the debug handle
// `window.__hazbot.triads.pose(id)`.
//
// Test 1 (flood, A2P1, `statements=1&opening=beside` so no model run is needed, as flood-ask.spec.ts): TR-F-03 (target
// ST-F-008, rivals ST-F-005 and ST-F-006) is posed; three siblings enter and hold three signs up in one showSigns;
// the student picks a rival (the crocodile's ST-F-005); the card opens for it; the other signs are lowered; Wonder is
// answered. The record names the triad: the pick's support has decisionKey "TR-F-03:<showSigns seq>", and the posing
// carries that support. Pictures (also the first sign-fit check of three flood signs): 01-flood-three-signs.png,
// 02-flood-card.png.
// Test 2 (wildfire, A2P5, `engine=causal`): TR-W-04 posed by the same handle with wildfire's table: three signs up
// (03-wildfire-three-signs.png), the pick of ST-W-012 opens wildfire's card.
//
// Pictures to docs/completion/018-FT1-shots/.
import type { Page } from "@playwright/test";
import { ACTION_SPECS, FLOOD_STATEMENTS, WILDFIRE_SIGN_WORDINGS, WILDFIRE_STATEMENTS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const SHOTS = new URL("../../../docs/completion/018-FT1-shots/", import.meta.url);
const fw = (id: string) => FLOOD_STATEMENTS.find((r) => r.id === id)!.words;
const ww = (id: string) => WILDFIRE_STATEMENTS.find((r) => r.id === id)!.words;

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");

// Click sign `slot`'s hit area at its live centre (the boards bob; statement-family.spec.ts).
async function pickSign(page: Page, slot: number) {
  await page.waitForFunction((s) => {
    const a = (window as any).__hazbot.family.hitAreas();
    return !!a && !!a[s];
  }, slot, { timeout: 120_000 });
  await page.waitForTimeout(300);
  const centre = await page.evaluate((s) => {
    const r = (window as any).__hazbot.family.hitAreas()[s];
    const x = r.x + r.w / 2;
    const y = r.y + r.h / 2;
    return { x, y, slot: (document.elementFromPoint(x, y) as HTMLElement | null)?.dataset.slot ?? null };
  }, slot);
  expect(centre.slot).toBe(String(slot));
  await page.mouse.click(centre.x, centre.y);
  await page.waitForFunction((s) => (window as any).__hazbot.family.picked() === s, slot, { timeout: 30_000 });
  await page.mouse.move(700, 880);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("flood A2P1: TR-F-03 posed by the handle; three signs up; a rival picked; its card answered; the record names the triad", async ({ page }) => {
  test.setTimeout(LOAD_MS + 240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=flooding-model&page=a2p1&statements=1&opening=beside&family=1&triads=1");
  await expect(page.frameLocator(SIM).locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family && !!(window as any).__hazbot?.triads, undefined, { timeout: 600_000 });
  expect(await h<boolean[]>(page, "family.offstage")).toEqual([true, true, true]);

  const res = await h<any>(page, "triads.pose", "TR-F-03");
  expect(res).toMatchObject({ ok: true, showing: { triad: "TR-F-03", signs: [{ sibling: "chick", statementId: "ST-F-008" }, { sibling: "crocodile", statementId: "ST-F-005" }, { sibling: "rabbit", statementId: "ST-F-006" }] } });
  expect(await h<boolean[]>(page, "family.offstage")).toEqual([false, false, false]);
  await expect(page.getByTestId("statement-card")).toHaveCount(0);
  await page.waitForFunction(() => {
    const a = (window as any).__hazbot.family.hitAreas();
    return !!a && !!a[0] && !!a[1] && !!a[2];
  }, undefined, { timeout: 120_000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: new URL("01-flood-three-signs.png", SHOTS).pathname });

  await pickSign(page, 1);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  await expect(page.getByTestId("statement-card-text")).toHaveText(fw("ST-F-005"));
  await page.waitForTimeout(600);
  await page.screenshot({ path: new URL("02-flood-card.png", SHOTS).pathname });
  await page.getByTestId("statement-wonder").click();
  for (const k of ["if", "then", "will", "because"]) await page.getByTestId(`statement-frame-${k}`).fill("an invented blank");
  await page.getByTestId("statement-save-prediction").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");

  const rec = await record(page);
  const show = rec.find((e) => e.kind === "action-dispatched" && e.action.type === "showSigns");
  expect(show).toMatchObject({
    source: "rules",
    action: { type: "showSigns", presenter: "sibling", layout: "stagger", signs: [{ sibling: "chick", idea: "ST-F-008", text: fw("ST-F-008") }, { sibling: "crocodile", idea: "ST-F-005", text: fw("ST-F-005") }, { sibling: "rabbit", idea: "ST-F-006", text: fw("ST-F-006") }] },
  });
  expect(show.seq).toBe(res.showing.shownSeq);
  const pick = rec.find((e) => e.kind === "sign-pick");
  expect(pick).toMatchObject({ actor: "student", sibling: "crocodile", slot: 1, idea: "ST-F-005", shownSeq: show.seq });
  const support = rec.find((e) => e.kind === "support");
  expect(support).toMatchObject({ intent: "rival", target: "ST-F-005", ladderRung: 6, source: "rules", presenter: "sibling", decisionKey: `TR-F-03:${show.seq}` });
  const [posing, answer] = rec.filter((e) => e.kind === "statement");
  expect(posing).toMatchObject({ statementId: "ST-F-005", presenter: "sibling", sibling: "crocodile", words: fw("ST-F-005"), response: null, supportSeq: support.seq, shownSeq: show.seq });
  expect(answer).toMatchObject({ statementId: "ST-F-005", posedSeq: posing.seq, response: "wonder", supportSeq: support.seq });
  expect(rec.find((e) => e.kind === "action-dispatched" && e.action.type === "lowerSigns")).toMatchObject({ source: "rules", action: { siblings: ["chick", "rabbit"] } });
  expect(pick.seq).toBeLessThan(support.seq);
  expect(support.seq).toBeLessThan(posing.seq);

  const types = rec.filter((e) => e.kind === "action-dispatched").map((e) => e.action.type as ActionType);
  console.log(`FT1-NOTES dispatched ${JSON.stringify(types)}`);
  expect(types.map((t) => ACTION_SPECS[t].tier)).not.toContain("operate");
  expect(types).not.toContain("say");
  expect(types).not.toContain("setPrompt");
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(errors).toEqual([]);
});

test("wildfire A2P5 (engine=causal): TR-W-04 posed by the same handle; three signs up; the pick of ST-W-012 opens wildfire's card", async ({ page }) => {
  test.setTimeout(LOAD_MS + 240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?page=a2p5&engine=causal&family=1&triads=1", { waitUntil: "commit" });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family && !!(window as any).__hazbot?.triads, undefined, { timeout: 600_000 });
  const res = await h<any>(page, "triads.pose", "TR-W-04");
  const sign = (id: string) => WILDFIRE_SIGN_WORDINGS[id] ?? ww(id);
  expect(res).toMatchObject({ ok: true, showing: { triad: "TR-W-04", signs: [{ statementId: "ST-W-011", text: sign("ST-W-011") }, { statementId: "ST-W-012", text: sign("ST-W-012") }, { statementId: "ST-W-013", text: sign("ST-W-013") }] } });
  await page.waitForFunction(() => {
    const a = (window as any).__hazbot.family.hitAreas();
    return !!a && !!a[0] && !!a[1] && !!a[2];
  }, undefined, { timeout: 120_000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: new URL("03-wildfire-three-signs.png", SHOTS).pathname });
  await pickSign(page, 1);
  await expect(page.getByTestId("statement-card")).toBeVisible();
  await expect(page.getByTestId("statement-card-text")).toHaveText(ww("ST-W-012"));
  const rec = await record(page);
  const show = rec.find((e) => e.kind === "action-dispatched" && e.action.type === "showSigns");
  expect(rec.find((e) => e.kind === "support" && e.decisionKey?.startsWith("TR-W-04:"))).toMatchObject({ target: "ST-W-012", presenter: "sibling", decisionKey: `TR-W-04:${show.seq}` });
  expect(rec.filter((e) => e.kind === "statement")).toMatchObject([{ statementId: "ST-W-012", presenter: "sibling", sibling: "crocodile", shownSeq: show.seq }]);
  expect(errors).toEqual([]);
});
