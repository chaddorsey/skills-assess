// Plan 008, units A2 and A3: the family through the dispatcher, and the
// student's picks in the record, on the real page (wildfire, 1280 x 800).
//  - With `?family=1`: `familyEnter` and `showSigns` are dispatched through the
//    page's dispatcher (`__hazbot.dispatch`) and recorded `action-dispatched`;
//    the student opens the pick, clicks one sign, then picks another by
//    keyboard; the record holds two `sign-pick` entries, in order, each with
//    its sibling, slot, idea, text and `shownSeq` = the showSigns entry's seq.
//    The `family:signpicked` window event is unchanged. A sign put up by the
//    debug handle, picked through `__hazbot.family.pick`, is recorded with
//    idea and shownSeq null (amendment 7).
//  - Without `?family=`: a dispatched `familyEnter` is recorded
//    `action-rejected`, reason "this page has no family" (amendment 9).
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const SIGNS = [
  { sibling: "chick", idea: "ST-W-001", text: "Fire spreads faster uphill." },
  { sibling: "crocodile", idea: "idea-2", text: "Dry grass burns faster than forest." },
  { sibling: "rabbit", idea: "idea-3", text: "Wind pushes the fire along." },
];
type Outcome = { ok: boolean; seq: number; code?: string; reason?: string };
const dispatch = (page: Page, action: unknown): Promise<{ accepted: Outcome; completed: Outcome }> =>
  page.evaluate((a) => (window as any).__hazbot.dispatch({ source: "script", action: a }), action);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const fam = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => (window as any).__hazbot.family[f as string](...(a as unknown[])), [fn, args] as const) as Promise<T>;

test("A2/A3: family actions through the dispatcher; two picks recorded as sign-pick, in order", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?family=1", { waitUntil: "commit" });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: 300_000 });
  await page.evaluate(() => {
    (window as any).__picks = [];
    window.addEventListener("family:signpicked", (e) => (window as any).__picks.push((e as CustomEvent).detail));
  });

  const enter = await dispatch(page, { type: "familyEnter", siblings: ["chick", "crocodile", "rabbit"] });
  expect(enter.accepted).toMatchObject({ ok: true });
  expect(enter.completed).toMatchObject({ ok: true });
  expect(await fam<boolean[]>(page, "offstage")).toEqual([false, false, false]);

  const show = await dispatch(page, { type: "showSigns", presenter: "sibling", signs: SIGNS, layout: "stagger" });
  expect(show.accepted).toMatchObject({ ok: true });
  expect(show.completed).toMatchObject({ ok: true });
  const shownSeq = show.accepted.seq;
  const shownEntry = (await record(page)).find((e) => e.seq === shownSeq);
  expect(shownEntry).toMatchObject({ kind: "action-dispatched", source: "script", action: { type: "showSigns", presenter: "sibling", signs: SIGNS } });
  expect(await fam<(string | null)[]>(page, "signStates")).not.toContain(null);

  expect(await fam<number>(page, "openPick")).toBe(3);
  await page.waitForTimeout(300);
  // Click the rabbit's board (slot 2) at the hit area's live centre (the boards bob,
  // so Playwright's "stable" check never passes; see family-c4.spec.ts).
  const centre = await page.evaluate(() => {
    const r = (window as any).__hazbot.family.hitAreas()[2];
    const x = r.x + r.w / 2;
    const y = r.y + r.h / 2;
    return { x, y, slot: (document.elementFromPoint(x, y) as HTMLElement | null)?.dataset.slot ?? null };
  });
  expect(centre.slot).toBe("2");
  await page.mouse.click(centre.x, centre.y);
  await page.waitForFunction(() => (window as any).__hazbot.family.picked() === 2, undefined, { timeout: 30_000 });
  // Then change the pick, by keyboard, to the chick's board (slot 0).
  await page.locator('[data-testid="family-pick"] button').nth(0).focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => (window as any).__hazbot.family.picked() === 0, undefined, { timeout: 30_000 });

  const picks = (await record(page)).filter((e) => e.kind === "sign-pick");
  expect(picks).toHaveLength(2);
  expect(picks[0].seq).toBeLessThan(picks[1].seq);
  expect(picks.map(({ actor, sibling, slot, idea, text, shownSeq: s }) => ({ actor, sibling, slot, idea, text, shownSeq: s }))).toEqual([
    { actor: "student", sibling: "rabbit", slot: 2, idea: "idea-3", text: SIGNS[2]!.text, shownSeq },
    { actor: "student", sibling: "chick", slot: 0, idea: "ST-W-001", text: SIGNS[0]!.text, shownSeq },
  ]);
  for (const p of picks) expect(p).toMatchObject({ assistance: "unaided", supportSeq: null });
  // Not a student-event: the stream's entries are untouched by a pick.
  expect((await record(page)).filter((e) => e.kind === "student-event" && /sign/i.test(e.name))).toEqual([]);
  // The window event is as it was (C4).
  expect(await page.evaluate(() => (window as any).__picks)).toEqual([
    { sibling: "rabbit", slot: 2, text: SIGNS[2]!.text },
    { sibling: "chick", slot: 0, text: SIGNS[0]!.text },
  ]);

  // A sign the debug handle put up has no idea and no shownSeq.
  await fam(page, "showSigns", ["Debug one.", "Debug two.", "Debug three."], "plain");
  expect(await fam<number>(page, "openPick")).toBe(3);
  await fam(page, "pick", 1);
  const last = (await record(page)).filter((e) => e.kind === "sign-pick").at(-1);
  expect(last).toMatchObject({ sibling: "crocodile", slot: 1, text: "Debug two.", idea: null, shownSeq: null });

  // The family leaves through the dispatcher too.
  await fam(page, "closePick");
  const leave = await dispatch(page, { type: "familyLeave", siblings: ["chick", "crocodile", "rabbit"] });
  expect(leave.completed).toMatchObject({ ok: true });
  expect(await fam<boolean[]>(page, "offstage")).toEqual([true, true, true]);
  expect(errors).toEqual([]);
});

test("A2: without ?family=, a dispatched familyEnter is recorded action-rejected: this page has no family", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/", { waitUntil: "commit" });
  await page.waitForFunction(() => typeof (window as any).__hazbot?.dispatch === "function", undefined, { timeout: 300_000 });
  const out = await dispatch(page, { type: "familyEnter", siblings: ["chick"] });
  expect(out.accepted).toMatchObject({ ok: false, code: "refused", reason: "this page has no family" });
  const entry = (await record(page)).find((e) => e.seq === out.accepted.seq);
  expect(entry).toMatchObject({
    kind: "action-rejected",
    source: "script",
    action: { type: "familyEnter", siblings: ["chick"] },
    code: "refused",
    reason: "this page has no family",
  });
  expect(await page.evaluate(() => (window as any).__hazbot.family)).toBeUndefined();
});
