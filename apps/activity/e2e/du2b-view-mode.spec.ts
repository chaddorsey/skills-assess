// Plan 029, unit DU2b (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D12;
// docs/completion/029-DU2b.md): a shared user opened from someone else's link opens in VIEW mode, and nothing is
// written. TWO browser contexts (two browsers' storage) against one dev server whose users are kept where
// HAZBOT_DEMO_USERS says (run it with a temporary folder; playwright.config.ts passes the environment to the server,
// and this spec reads the same folder). At 1440x900, flood, the defaults profile.
//
//  1. A makes a user (a run saved, a claim), and closes the page.
//  2. B opens A's link: view mode (the bar, the pill says viewing), A's work shown. B writes a claim, turns a page
//     ("Next page": the URL keeps user=), reloads with the bar's Reload. Then: the server's files for the user are
//     byte-identical, no request but GET went to /api/users/<id>, and B's browser holds no working copy and no queue.
//  3. A comes back and stays on the page. B views; A works on: no "changed elsewhere", A's work saves. B's Reload sees
//     it. B presses Continue as this user (asked first: B did something): live; B's claim saves; A's next write meets
//     DU2's conflict rule (DU-D8), as before.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { Browser, Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const ROOT = process.env.HAZBOT_DEMO_USERS;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const userId = (page: Page): Promise<string> => page.evaluate(() => (window as any).__hazbot.users.current());
const mode = (page: Page): Promise<string> => page.evaluate(() => (window as any).__hazbot.users.status().mode);
const sync = (page: Page): Promise<string | undefined> => page.evaluate(() => (document.querySelector(".hz-users") as HTMLElement | null)?.dataset.sync);
const thinkingTexts = async (page: Page): Promise<string[]> => (await record(page)).filter((e) => e.kind === "thinking").map((e) => e.text);

// Every file of the user on the server, with the sha1 of its bytes.
function serverFiles(id: string): Record<string, string> {
  const out: Record<string, string> = {};
  const base = path.join(ROOT!, id);
  const walk = (d: string): void => {
    for (const n of readdirSync(d).sort()) {
      const p = path.join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else out[path.relative(base, p)] = createHash("sha1").update(readFileSync(p)).digest("hex");
    }
  };
  walk(base);
  return out;
}

async function liveFrame(page: Page): Promise<Frame> {
  const f = await (await page.locator(SIM).elementHandle())!.contentFrame();
  if (!f) throw new Error("live flood frame not found");
  return f;
}
async function ready(page: Page): Promise<FrameLocator> {
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(async () => (await liveFrame(page)).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await page.waitForFunction(() => !!(window as any).__hazbot?.users && !!(window as any).__hazbot?.storyboard && (window as any).__hazbot.bridge.ready(), null, { timeout: LOAD_MS });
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
// The requests to /api/users/<id>... that are not GETs.
function writesTo(page: Page, id: string): string[] {
  const out: string[] = [];
  page.on("request", (r) => {
    const p = new URL(r.url()).pathname;
    if (p.startsWith(`/api/users/${id}`) && r.method() !== "GET") out.push(`${r.method()} ${p}`);
  });
  return out;
}

const pause = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

test.use({ viewport: { width: 1440, height: 900 } });

test("view mode: someone's link opens as a viewer; nothing is written; Continue makes it live", async ({ page, browser }) => {
  test.setTimeout(LOAD_MS + 1_200_000);
  expect(ROOT, "run with HAZBOT_DEMO_USERS set to a temporary folder").toBeTruthy();
  const a = page;

  // 1. A makes a user and works in it.
  await a.goto("/?sim=flooding-model&page=a2p6&defaults=on&users=1", { waitUntil: "commit" });
  const simA = await ready(a);
  const id = await userId(a);
  expect(await mode(a)).toBe("live");
  const btn = simA.locator('[data-testid="start-stop-button"]');
  await btn.click();
  await expect.poll(async () => (await liveFrame(a)).evaluate(() => (window as any).hazbotRun?.current()?.ticks ?? 0), { timeout: 600_000, intervals: [500] }).toBeGreaterThanOrEqual(150);
  await btn.click();
  await a.locator('[data-testid="saved-runs-save-run"]').first().click();
  await expect.poll(async () => (await record(a)).filter((e) => e.kind === "saved").length, { timeout: 60_000 }).toBe(1);
  await a.keyboard.press("Escape");
  await claim(a, "More rain makes a bigger flood.");
  await saved(a);
  await a.goto("about:blank");
  // A's leaving puts its place (pagehide, keepalive): let it land before the server's files are read.
  await pause(1500);
  const ctxA = a.context();

  // 2. B opens A's link: a view. Nothing B does is written.
  const b = await newPage(browser);
  const bWrites = writesTo(b, id);
  const before = serverFiles(id);
  await b.goto(`/?sim=flooding-model&defaults=on&user=${id}`, { waitUntil: "commit" });
  await ready(b);
  expect(new URL(b.url()).searchParams.get("page")).toBe("a2p6");
  expect(await mode(b)).toBe("view");
  await expect(b.locator('[data-users="view-bar"]')).toContainText(`You are viewing ${id}. Changes here are not saved.`);
  await expect(b.locator('[data-users="pill"]')).toContainText("viewing");
  expect(await thinkingTexts(b)).toEqual(["More rain makes a bigger flood."]);
  await b.getByTestId("notebook-tab-runs").click();
  const pic = b.locator('[data-testid="saved-card-picture"]').first();
  await expect(pic).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => pic.evaluate((x: HTMLImageElement) => x.complete && x.naturalWidth > 0), { timeout: 30_000 }).toBe(true);
  await b.keyboard.press("Escape");
  await claim(b, "Water flows to the lowest ground.");
  await expect.poll(async () => (await thinkingTexts(b)).length, { timeout: 30_000 }).toBe(2);
  // A page change works in view mode and keeps the user in the address.
  const next = b.getByRole("button", { name: /^Next page$/ });
  await expect(next).toBeVisible({ timeout: 30_000 });
  await Promise.all([b.waitForEvent("load", { timeout: 120_000 }), next.click()]);
  await ready(b);
  expect(new URL(b.url()).searchParams.get("user")).toBe(id);
  expect(new URL(b.url()).searchParams.get("page")).not.toBe("a2p6");
  expect(await mode(b)).toBe("view");
  await Promise.all([b.waitForEvent("load", { timeout: 120_000 }), b.locator('[data-users="view-reload"]').click()]);
  await ready(b);
  expect(await thinkingTexts(b)).toEqual(["More rain makes a bigger flood."]);
  // Named edit, plan 029 unit DU4 (DU-D13): the viewer opens both dashboards from the bar (new tabs); they are views
  // and write nothing either. Every page of B's context is watched from here on (writes collected in `bWrites`).
  b.context().on("page", (p) => p.on("request", (r) => {
    const pth = new URL(r.url()).pathname;
    if (pth.startsWith(`/api/users/${id}`) && r.method() !== "GET") bWrites.push(`${r.method()} ${pth}`);
  }));
  for (const to of ["to-summary", "to-dashboard"]) {
    const [tab] = await Promise.all([b.context().waitForEvent("page"), b.locator(`[data-users="view-bar"] [data-users="${to}"]`).click()]);
    await tab.waitForFunction(() => !!(window as any).__hazbot?.users, null, { timeout: 120_000 });
    expect(await mode(tab)).toBe("view");
    await expect(tab.locator('[data-users="view-bar"]')).toContainText(`Viewing ${id}. Not saved.`);
    await tab.waitForTimeout(1500);
    await tab.close();
  }
  await b.waitForTimeout(1500);
  expect(bWrites).toEqual([]);
  expect(serverFiles(id)).toEqual(before);
  const store = await b.evaluate((u) => ({ keys: Object.keys(localStorage).filter((k) => k.startsWith(`hazbot.shared.${u}`)), session: Object.keys(sessionStorage) }), id);
  expect(store).toEqual({ keys: [], session: [] });
  const dbs = await b.evaluate(async () => ((await indexedDB.databases?.()) ?? []).map((d) => d.name));
  expect(dbs.filter((n) => n?.startsWith(`hazbot.shared.${id}/`))).toEqual([]);

  // 3. A comes back and stays; A works on while B views: A is not disturbed.
  const a2 = await ctxA.newPage();
  await a2.goto(`/?sim=flooding-model&page=a2p6&defaults=on&user=${id}`, { waitUntil: "commit" });
  await ready(a2);
  expect(await mode(a2)).toBe("live");
  await saved(a2);
  await Promise.all([b.waitForEvent("load", { timeout: 120_000 }), b.locator('[data-users="view-reload"]').click()]);
  await ready(b);
  await claim(b, "A claim B makes while viewing.");
  await claim(a2, "Levees move the flood downstream.");
  await saved(a2);
  await a2.waitForTimeout(1500);
  expect(await sync(a2)).toBe("saved");
  await expect(a2.locator('[data-users="pill"]')).not.toContainText("changed elsewhere");
  expect(bWrites).toEqual([]);
  // B's Reload: A's newer work, B's claim gone.
  await Promise.all([b.waitForEvent("load", { timeout: 120_000 }), b.locator('[data-users="view-reload"]').click()]);
  await ready(b);
  expect(await thinkingTexts(b)).toEqual(["More rain makes a bigger flood.", "Levees move the flood downstream."]);

  // B continues: asked first (B did something), then live.
  await claim(b, "Something B wrote before continuing.");
  await expect.poll(async () => (await thinkingTexts(b)).length, { timeout: 30_000 }).toBe(3);
  await b.locator('[data-users="continue"]').click();
  await expect(b.locator('[data-users="continue-confirm"]')).toBeVisible();
  expect(bWrites).toEqual([]);
  await Promise.all([b.waitForEvent("load", { timeout: 120_000 }), b.locator('[data-users="continue-yes"]').click()]);
  await ready(b);
  expect(await mode(b)).toBe("live");
  await expect(b.locator('[data-users="view-bar"]')).toHaveCount(0);
  await saved(b);
  expect(await thinkingTexts(b)).toEqual(["More rain makes a bigger flood.", "Levees move the flood downstream."]);
  await claim(b, "Water flows to the lowest ground.");
  await expect.poll(async () => (await thinkingTexts(b)).length, { timeout: 30_000 }).toBe(3);
  await saved(b);
  expect(bWrites.length).toBeGreaterThan(0);
  // Both live now: DU2's rule, as before.
  await claim(a2, "A writes after B continued.");
  await expect.poll(() => sync(a2), { timeout: 30_000 }).toBe("conflict");
  expect(existsSync(path.join(ROOT!, id, "state.json"))).toBe(true);
  await b.context().close();
});
