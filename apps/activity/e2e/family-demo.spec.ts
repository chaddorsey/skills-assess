// Plan 008, unit A5: the authored script `family-demo` drives the family on
// wildfire (`/?family=1&script=family-demo`, 1280 x 800). The script enters
// the three siblings and deliberates (they huddle and show three signs, and
// the pick opens: signs an action shows are the student's to answer); it
// waits for `family.signPicked`. The test picks a sign as the student would
// (a click on the board's pick button); the script goes on and the family
// leaves. The record holds, in order: the family actions `action-dispatched`
// with source `script`, then a `sign-pick`, then `familyLeave` dispatched after
// the pick's seq.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const fam = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => (window as any).__hazbot.family[f as string](...(a as unknown[])), [fn, args] as const) as Promise<T>;

test("A5: family-demo enters, deliberates, waits for the student's pick, then leaves", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?family=1&script=family-demo", { waitUntil: "commit" });
  await page.waitForFunction(() => typeof (window as any).__hazbot?.script === "function", undefined, { timeout: 300_000 });
  expect(await page.evaluate(() => (window as any).__hazbot.script())).toEqual({ name: "family-demo", running: true, errors: [] });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: 300_000 });

  // The deliberation ends with three signs up and the pick open.
  const buttons = page.locator('[data-testid="family-pick"] button:not([hidden])');
  await expect(buttons).toHaveCount(3, { timeout: 180_000 });
  expect(await fam<(string | null)[]>(page, "signStates")).not.toContain(null);
  // Nothing after the wait has been dispatched yet.
  const early = (await record(page)).filter((e) => e.kind === "action-dispatched").map((e) => e.action.type);
  expect(early).toEqual(["familyEnter", "familyDeliberate"]);
  await page.waitForTimeout(500);
  expect((await record(page)).filter((e) => e.kind === "action-dispatched").map((e) => e.action.type)).toEqual(early);

  // The student clicks the crocodile's board (slot 1) at its hit area's live
  // centre (the boards bob, so Playwright's "stable" check never passes; see
  // family-c4.spec.ts).
  const centre = await page.evaluate(() => {
    const r = (window as any).__hazbot.family.hitAreas()[1];
    const x = r.x + r.w / 2;
    const y = r.y + r.h / 2;
    return { x, y, slot: (document.elementFromPoint(x, y) as HTMLElement | null)?.dataset.slot ?? null };
  });
  expect(centre.slot).toBe("1");
  await page.mouse.click(centre.x, centre.y);

  // The script goes on: the family leaves.
  await page.waitForFunction(
    () => (window as any).__hazbot.record().some((e: any) => e.kind === "action-dispatched" && e.action.type === "familyLeave"),
    undefined,
    { timeout: 120_000 },
  );
  await expect.poll(() => fam<boolean[]>(page, "offstage"), { timeout: 120_000 }).toEqual([true, true, true]);

  const entries = await record(page);
  const dispatched = entries.filter((e) => e.kind === "action-dispatched");
  expect(dispatched.map((e) => [e.source, e.action.type])).toEqual([
    ["script", "familyEnter"],
    ["script", "familyDeliberate"],
    ["script", "siblingReact"],
    ["script", "familyLeave"],
  ]);
  expect(entries.filter((e) => e.kind === "action-rejected")).toEqual([]);
  const picks = entries.filter((e) => e.kind === "sign-pick");
  expect(picks).toHaveLength(1);
  const pick = picks[0];
  const deliberate = dispatched[1];
  expect(pick).toMatchObject({
    actor: "student",
    sibling: "crocodile",
    slot: 1,
    idea: "idea-2",
    text: "Wind matters more than slope",
    shownSeq: deliberate.seq,
  });
  expect(dispatched[0].seq).toBeLessThan(pick.seq);
  expect(deliberate.seq).toBeLessThan(pick.seq);
  expect(dispatched[2].seq).toBeGreaterThan(pick.seq);
  expect(dispatched[3].seq).toBeGreaterThan(pick.seq);
  expect(errors).toEqual([]);
});
