// Plan 029, unit DU2 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md; docs/completion/
// 029-DU2.md): shared users, end to end, with TWO browser contexts (two separate browsers' storage) against one dev
// server, whose users are kept where HAZBOT_DEMO_USERS says (run it with a temporary folder; playwright.config.ts
// passes the environment to the server it starts). At 1440x900, flood, the defaults profile.
//
//  0. Without users=1 / user=, the page makes no request to /api at all.
//  1. A, on a2p1 with users=1: the shared backing; a run saved, a claim written; then A moves to a2p6. Saved.
//  2. B opens `?sim=flooding-model&user=<A's id>` (no page): it lands on a2p6, with A's saved run and its picture, and
//     A's claim.
//  3. B adds a claim; A adds one without reloading: A's control says the user changed elsewhere and offers to reload.
//     A reloads: B's claim is there; A's unsent claim is kept in A's browser and listed.
import type { Browser, Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const ID_SHAPE = /^[a-z]{2,12}-[a-z]{2,12}-[a-z]{2,12}-[0-9]{2}$/;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const userId = (page: Page): Promise<string> => page.evaluate(() => (window as any).__hazbot.users.current());
const sync = (page: Page): Promise<string | undefined> => page.evaluate(() => (document.querySelector(".hz-users") as HTMLElement | null)?.dataset.sync);
const thinkingTexts = async (page: Page): Promise<string[]> => (await record(page)).filter((e) => e.kind === "thinking").map((e) => e.text);

async function liveFrame(page: Page): Promise<Frame> {
  const f = await (await page.locator(SIM).elementHandle())!.contentFrame();
  if (!f) throw new Error("live flood frame not found");
  return f;
}
async function ready(page: Page, users = true): Promise<FrameLocator> {
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(async () => (await liveFrame(page)).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await page.waitForFunction((u) => (!u || !!(window as any).__hazbot?.users) && !!(window as any).__hazbot?.storyboard && (window as any).__hazbot.bridge.ready(), users, { timeout: LOAD_MS });
  const startEx = page.getByRole("button", { name: /Start Exploring/i });
  if (await startEx.isVisible().catch(() => false)) await startEx.click();
  await page.waitForTimeout(800);
  return sim;
}
async function claim(page: Page, text: string): Promise<void> {
  await page.getByTestId("notebook-tab-claims").click();
  await page.getByTestId("flood-words-text").fill(text);
  await page.getByTestId("flood-words-save").click();
}
const saved = (page: Page) => expect.poll(() => sync(page), { timeout: 60_000 }).toBe("saved");
async function newPage(browser: Browser): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  return ctx.newPage();
}

test.use({ viewport: { width: 1440, height: 900 } });

test("without users=1 or user=, no request to /api", async ({ page }) => {
  test.setTimeout(LOAD_MS);
  const api: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/api")) api.push(r.url());
  });
  await page.goto("/?sim=flooding-model&page=a2p1&defaults=on", { waitUntil: "commit" });
  await ready(page, false);
  await page.waitForTimeout(2000);
  expect(api).toEqual([]);
  expect(await page.locator(".hz-users").count()).toBe(0);
});

test("shared users: A's user opened by B where A left it; a write behind B's is refused and A is told", async ({ page, browser }) => {
  test.setTimeout(LOAD_MS + 1_200_000);
  const a = page;

  // 1. A works on a2p1, then moves to a2p6.
  await a.goto("/?sim=flooding-model&page=a2p1&defaults=on&users=1", { waitUntil: "commit" });
  const simA = await ready(a);
  const id = await userId(a);
  expect(id).toMatch(ID_SHAPE);
  expect(await a.evaluate(() => (window as any).__hazbot.users.status())).toMatchObject({ backing: "shared", id, namespace: `hazbot.shared.${id}/` });
  const btn = simA.locator('[data-testid="start-stop-button"]');
  await btn.click();
  await expect.poll(async () => (await liveFrame(a)).evaluate(() => (window as any).hazbotRun?.current()?.ticks ?? 0), { timeout: 600_000, intervals: [500] }).toBeGreaterThanOrEqual(150);
  await btn.click();
  const save = a.locator('[data-testid="saved-runs-save-run"]').first();
  await expect(save).toBeVisible({ timeout: 60_000 });
  await save.click();
  await expect.poll(async () => (await record(a)).filter((e) => e.kind === "saved").length, { timeout: 60_000 }).toBe(1);
  await a.keyboard.press("Escape");
  await claim(a, "More rain makes a bigger flood.");
  await expect(a.locator('[data-testid="claim-card"]').first()).toBeVisible();
  await saved(a);
  await a.goto(`/?sim=flooding-model&page=a2p6&defaults=on&users=1&user=${id}`, { waitUntil: "commit" });
  await ready(a);
  await saved(a);

  // 2. B opens A's user with no page: a2p6, A's saved run with its picture, A's claim.
  const b = await newPage(browser);
  await b.goto(`/?sim=flooding-model&defaults=on&user=${id}`, { waitUntil: "commit" });
  await ready(b);
  expect(new URL(b.url()).searchParams.get("page")).toBe("a2p6");
  expect(await userId(b)).toBe(id);
  expect((await record(b)).filter((e) => e.kind === "saved").length).toBe(1);
  expect(await thinkingTexts(b)).toEqual(["More rain makes a bigger flood."]);
  await b.getByTestId("notebook-tab-runs").click();
  const pic = b.locator('[data-testid="saved-card-picture"]').first();
  await expect(pic).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => pic.evaluate((x: HTMLImageElement) => x.complete && x.naturalWidth > 0), { timeout: 30_000 }).toBe(true);

  // Plan 029, DU-D12 (unit DU2b): B opened A's link in VIEW mode, which writes nothing; to work in A's user B must
  // first press "Continue as this user" (it reloads live). Named edit forced by DU-D12; the rest is unchanged.
  expect(await b.evaluate(() => (window as any).__hazbot.users.status().mode)).toBe("view");
  await Promise.all([b.waitForEvent("load", { timeout: 120_000 }), b.locator('[data-users="continue"]').click()]);
  await ready(b);
  expect(await b.evaluate(() => (window as any).__hazbot.users.status().mode)).toBe("live");

  // 3. B adds a claim; A adds one without reloading: changed elsewhere.
  await claim(b, "Water flows to the lowest ground.");
  await expect.poll(async () => (await thinkingTexts(b)).length, { timeout: 30_000 }).toBe(2);
  await saved(b);
  await claim(a, "Levees move the flood downstream.");
  await expect.poll(() => sync(a), { timeout: 30_000 }).toBe("conflict");
  await expect(a.locator('[data-users="panel"]')).toBeVisible();
  await expect(a.locator('[data-users="pill"]')).toContainText("changed elsewhere");
  const reload = a.locator('[data-users="reload"]');
  await expect(reload).toBeVisible();
  await Promise.all([a.waitForEvent("load", { timeout: 120_000 }), reload.click()]);
  await ready(a);
  await saved(a);
  expect(await thinkingTexts(a)).toEqual(["More rain makes a bigger flood.", "Water flows to the lowest ground."]);
  const kept = await a.evaluate((u) => JSON.parse(localStorage.getItem(`hazbot.shared.${u}.kept`) ?? "[]"), id);
  expect(kept.flatMap((k: any) => k.entries).filter((e: any) => e.kind === "thinking").map((e: any) => e.text)).toEqual(["Levees move the flood downstream."]);
  await expect(a.locator('[data-users="kept"]')).toBeVisible();
  await expect(a.locator('[data-users="kept-lot"]')).toHaveCount(kept.length);
  await b.context().close();
});
