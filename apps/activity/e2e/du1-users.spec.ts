// Plan 029, unit DU1 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md; docs/completion/
// 029-DU1.md): keyed local users, end to end, on flood A2P1 with the defaults profile and users=1, at 1440x900. The
// spec plays the tester through the page and the user control; it reads state through __hazbot (record, storyboard,
// users) and the browser's storage, and never calls a handle to make anything happen.
//
//  1. The first load makes a user: an id in the shape, in the address, current; every key it writes is under
//     `hazbot.user.<id>/`, and nothing un-keyed is written.
//  2. A run saved, a claim written, the claim and the run added to the storyboard (its drawer).
//  3. "New user": a new id; the record, the saved runs, the claims and the storyboard are empty.
//  4. "Switch user" back to the first id: everything as left, on the same page (a2p1).
//  5. dashboard.html?user=<first id> shows that user's record (its entry count); with the second id, the second's.
//  6. "Start this user over" (with its confirm): the same id, empty; the old record and content in backup 1.
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
// Plan 029, unit DU2 (named edit): `users=local` (was `users=1`). With DU2 `users=1` uses the shared backing when the
// dev server has the API; this spec is DU1's, of this browser's (local) backing, which `users=local` forces.
const URL_A2P1 = "/?sim=flooding-model&page=a2p1&defaults=on&users=local";
const ID_SHAPE = /^[a-z]{2,12}-[a-z]{2,12}-[a-z]{2,12}-[0-9]{2}$/;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const userId = (page: Page): Promise<string> => page.evaluate(() => (window as any).__hazbot.users.current());
const drawer = (page: Page): Promise<number> => page.evaluate(() => (window as any).__hazbot.storyboard.doc().drawer.length);
const storageKeys = (page: Page): Promise<string[]> => page.evaluate(() => Object.keys(localStorage).sort());
const contentDbs = (page: Page): Promise<string[]> =>
  page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name ?? "").filter((n) => n.includes("hazbot.content")).sort());

async function liveFrame(page: Page): Promise<Frame> {
  const f = await (await page.locator(SIM).elementHandle())!.contentFrame();
  if (!f) throw new Error("live flood frame not found");
  return f;
}
async function ready(page: Page): Promise<FrameLocator> {
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(async () => (await liveFrame(page)).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await page.waitForFunction(() => !!(window as any).__hazbot?.users && !!(window as any).__hazbot?.storyboard && (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  const startEx = page.getByRole("button", { name: /Start Exploring/i });
  if (await startEx.isVisible().catch(() => false)) await startEx.click();
  await page.waitForTimeout(800);
  return sim;
}
async function openControl(page: Page): Promise<void> {
  await page.locator('[data-users="pill"]').click();
  await expect(page.locator('[data-users="panel"]')).toBeVisible();
}
// What a tester would see as "their work": saved runs, claims, the storyboard's drawer, the shelf's run cards.
async function work(page: Page): Promise<{ saved: number; thinking: number; storyboard: number; drawer: number; runCards: number }> {
  const r = await record(page);
  return {
    saved: r.filter((e) => e.kind === "saved").length,
    thinking: r.filter((e) => e.kind === "thinking").length,
    storyboard: r.filter((e) => e.kind === "storyboard").length,
    drawer: await drawer(page),
    runCards: await page.locator('[data-testid="story-add"][data-story-kind="run"]').count(),
  };
}
async function dashboardEntries(page: Page, id: string): Promise<{ entries: number; user: string }> {
  const dash = await page.context().newPage();
  // Plan 029, unit DU2 (named edit): `&users=local` added, for the same reason as URL_A2P1.
  await dash.goto(`/dashboard.html?sim=flooding-model&user=${id}&users=local`);
  await dash.waitForFunction(() => (document.querySelector("#dashboard") as HTMLElement | null)?.dataset.entries !== undefined, undefined, { timeout: 60_000 });
  const out = await dash.evaluate(() => ({
    entries: Number((document.querySelector("#dashboard") as HTMLElement).dataset.entries),
    user: (window as any).__hazbot.users.current() as string,
  }));
  await dash.close();
  return out;
}

test.use({ viewport: { width: 1440, height: 900 } });

test("keyed local users: first load, work, new user, switch back, dashboard by id, start over", async ({ page }) => {
  test.setTimeout(LOAD_MS + 1_200_000);

  // 1. The first load makes a user.
  await page.goto(URL_A2P1, { waitUntil: "commit" });
  const sim = await ready(page);
  const first = await userId(page);
  expect(first).toMatch(ID_SHAPE);
  expect(new URL(page.url()).searchParams.get("user")).toBe(first);
  expect(await page.evaluate(() => (window as any).__hazbot.users.status())).toMatchObject({ backing: "local", id: first, made: true, refused: null });
  const keys1 = await storageKeys(page);
  expect(keys1.filter((k) => !k.startsWith(`hazbot.user.${first}/`))).toEqual(["hazbot.users.v1"]);
  expect(keys1.some((k) => k.startsWith(`hazbot.user.${first}/hazbot.evidence.flooding-model.v1.`))).toBe(true);
  await expect(page.locator('[data-users="pill"]')).toContainText(first);

  // 2. A run saved, a claim, both added to the storyboard.
  const btn = sim.locator('[data-testid="start-stop-button"]');
  await btn.click();
  await expect.poll(async () => (await liveFrame(page)).evaluate(() => (window as any).hazbotRun?.current()?.ticks ?? 0), { timeout: 600_000, intervals: [500] }).toBeGreaterThanOrEqual(150);
  await btn.click();
  const save = page.locator('[data-testid="saved-runs-save-run"]').first();
  await expect(save).toBeVisible({ timeout: 60_000 });
  await save.click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: 60_000 }).toBe(1);
  await page.keyboard.press("Escape");
  await page.getByTestId("notebook-tab-claims").click();
  await page.getByTestId("flood-words-text").fill("More rain makes a bigger flood.");
  await page.getByTestId("flood-words-save").click();
  const claimCard = page.locator('[data-testid="claim-card"]').first();
  await expect(claimCard).toBeVisible();
  await claimCard.locator('[data-testid="story-add"][data-story-kind="claim"]').click();
  await page.getByTestId("notebook-tab-runs").click();
  await page.locator('[data-testid="story-add"][data-story-kind="run"]').first().click();
  await expect.poll(() => drawer(page), { timeout: 30_000 }).toBe(2);
  // Let the storyboard's settling write reach the record.
  await expect.poll(async () => (await work(page)).storyboard, { timeout: 30_000 }).toBeGreaterThan(0);
  const before = await work(page);
  expect(before).toMatchObject({ saved: 1, thinking: 1, drawer: 2, runCards: 1 });
  const firstEntries = (await record(page)).length;
  expect(await contentDbs(page)).toEqual([`hazbot.user.${first}/hazbot.content.flooding-model.v1`]);

  // 3. New user: everything empty.
  await openControl(page);
  await Promise.all([page.waitForURL((u) => u.searchParams.get("user") !== first, { timeout: 120_000 }), page.locator('[data-users="new"]').click()]);
  await ready(page);
  const second = await userId(page);
  expect(second).toMatch(ID_SHAPE);
  expect(second).not.toBe(first);
  expect(new URL(page.url()).searchParams.get("page")).toBe("a2p1");
  expect(await work(page)).toEqual({ saved: 0, thinking: 0, storyboard: 0, drawer: 0, runCards: 0 });
  await expect(page.locator('[data-testid="claim-card"]')).toHaveCount(0);

  // 4. Switch back: everything as left, on the same page.
  await openControl(page);
  const known = page.locator(`[data-users="switch"][data-user="${first}"]`);
  await expect(known).toContainText("a2p1");
  await Promise.all([page.waitForURL((u) => u.searchParams.get("user") === first, { timeout: 120_000 }), known.click()]);
  await ready(page);
  expect(await userId(page)).toBe(first);
  expect(new URL(page.url()).searchParams.get("page")).toBe("a2p1");
  expect(await work(page)).toEqual(before);
  await page.getByTestId("notebook-tab-claims").click();
  await expect(page.locator('[data-testid="claim-card"]').first()).toContainText("More rain makes a bigger flood.");

  // 5. The dashboard by id shows that user's record.
  const n1 = (await record(page)).length;
  expect(n1).toBeGreaterThan(firstEntries);
  expect(await dashboardEntries(page, first)).toEqual({ entries: n1, user: first });
  const d2 = await dashboardEntries(page, second);
  expect(d2.user).toBe(second);
  expect(d2.entries).toBeLessThan(n1);

  // 6. Start this user over: the same id, empty; the old record and content in backup 1.
  await openControl(page);
  await page.locator('[data-users="reset"]').click();
  await expect(page.locator('[data-users="reset-confirm"]')).toBeVisible();
  const nReset = (await record(page)).length;
  await Promise.all([page.waitForEvent("load", { timeout: 120_000 }), page.locator('[data-users="reset-yes"]').click()]);
  await ready(page);
  expect(await userId(page)).toBe(first);
  expect(await work(page)).toEqual({ saved: 0, thinking: 0, storyboard: 0, drawer: 0, runCards: 0 });
  const keys2 = await storageKeys(page);
  expect(keys2.filter((k) => k.startsWith(`hazbot.user.${first}.1/hazbot.evidence.flooding-model.v1.`)).length).toBeGreaterThanOrEqual(nReset);
  expect(keys2).toContain(`hazbot.user.${first}.1/storyboard:geo-flood-678`);
  expect(await contentDbs(page)).toContain(`hazbot.user.${first}.1/hazbot.content.flooding-model.v1`);
  expect((await dashboardEntries(page, first)).entries).toBe((await record(page)).length);
});
