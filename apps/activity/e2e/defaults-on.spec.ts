// Plan 018, unit DF1 ("Amendment 2026-12-06 (unit DF1: defaults on)"): the defaults profile ON (`defaults=on`, since
// the Playwright configuration builds with it OFF), with no other switch in the URL.
//
// Test 1, flood A2P1: every flood switch of the profile together (family, triads, resources, situations, the flood
// ladder, drafts and the rest), a combination no earlier spec booted. The family is present (loaded once), the
// resource tray and our column render, no page error, no feature refused, no `action-rejected` at boot.
// Test 2, wildfire A2P5: `engine=causal` and `claims=1` (DF2) with the family and triads, also never booted together by a spec before
// FT2's own URL. The family, the thinking box in our column, no tray (resources are flood's), no error, no refusal,
// no `action-rejected` at boot.
// Test 3, the URL names a family (wildfire, `family=chick,rabbit`): the URL's family wins, the profile's `family=1`
// is not added, and the family is mounted once.
//
// Pictures to docs/completion/018-DF1-shots/.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FLOOD_FRAME = "/sim/flooding-model/index.html";
const LOAD_MS = 600_000;
// After the page is ready, how long boot-time moves are given to happen before the record is read.
const SETTLE_MS = 8_000;
const SHOTS = new URL("../../../docs/completion/018-DF1-shots/", import.meta.url);

const FLOOD_ADDED = [
  "claims=1", "statements=1", "facts=1", "tiers=1", "situations=1", "ask=1", "revisit=1", "glosses=1", "resources=1",
  "flood-ladder=1", "triads=1", "drafts=1", "open=1", "family=1",
];
const WILDFIRE_ADDED = ["engine=causal", "claims=1", "triads=1", "family=1"];

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");

// Every `<feature>Refused` the debug handle carries (engine, flood chooser, facts, statements, signs, triads, glosses,
// opening, tour, affordance tour): none is expected with the profile.
const refusals = (page: Page) =>
  page.evaluate(() => Object.fromEntries(Object.entries((window as any).__hazbot).filter(([k]) => /Refused$/.test(k))));
// mountFamily appends one `.family-pick` style per call: the number of family mounts.
const familyMounts = (page: Page) =>
  page.evaluate(() => [...document.head.querySelectorAll("style")].filter((s) => (s.textContent ?? "").includes(".family-pick {")).length);

function watch(page: Page) {
  const errors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text());
  });
  return { errors, consoleErrors };
}

async function column(page: Page) {
  const region = page.getByTestId("thinking-region");
  await expect(region).toBeVisible();
  const b = await region.boundingBox();
  expect(b, "our column").not.toBeNull();
  expect(b!.width).toBeGreaterThan(100);
  return { children: await region.evaluate((el) => el.childElementCount), width: Math.round(b!.width) };
}

async function bootWildfire(page: Page, url: string) {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family && !!(window as any).__hazbot?.triads, undefined, { timeout: LOAD_MS });
}

test.use({ viewport: { width: 1440, height: 900 } });

test("flood A2P1 with the profile on: family, tray, column; no error, no refusal, nothing rejected at boot", async ({ page }) => {
  test.setTimeout(LOAD_MS + 180_000);
  const seen = watch(page);
  await page.goto("/?sim=flooding-model&page=a2p1&defaults=on");
  const start = page.frameLocator(SIM).locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect
    .poll(() => page.frames().find((f) => f.url().includes(FLOOD_FRAME))?.evaluate(() => !!(window as any).sim?.dataReady) ?? false, { timeout: LOAD_MS, intervals: [500] })
    .toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(
    () => ["family", "triads", "floodChooser", "resources", "flood", "statement"].every((k) => !!(window as any).__hazbot?.[k]),
    undefined,
    { timeout: LOAD_MS },
  );
  await page.waitForTimeout(SETTLE_MS);

  const defaults = await page.evaluate(() => (window as any).__hazbot.defaults);
  expect(defaults).toMatchObject({ on: true, source: "url", added: FLOOD_ADDED });
  expect(await h<string[]>(page, "family.ids")).toEqual(["chick", "crocodile", "rabbit"]);
  expect(await familyMounts(page)).toBe(1);
  await expect(page.getByTestId("resource-tray")).toBeVisible();
  await expect(page.getByTestId("surface")).toHaveAttribute("data-tray", "flood");
  const col = await column(page);
  expect(col.children, "our column holds the flood features").toBeGreaterThan(0);

  const rec = await record(page);
  const rejected = rec.filter((e) => e.kind === "action-rejected");
  expect(rejected, JSON.stringify(rejected)).toEqual([]);
  expect(await refusals(page)).toEqual({});
  expect(seen.errors).toEqual([]);
  test.info().annotations.push({ type: "console-errors", description: JSON.stringify(seen.consoleErrors) });
  test.info().annotations.push({ type: "record-kinds", description: JSON.stringify(rec.map((e) => e.kind)) });
  await page.screenshot({ path: new URL("01-flood-a2p1-defaults-on.png", SHOTS).pathname });
});

test("wildfire A2P5 with the profile on: engine, family, triads; column, no tray; no error, no refusal, nothing rejected at boot", async ({ page }) => {
  test.setTimeout(LOAD_MS + 180_000);
  const seen = watch(page);
  await bootWildfire(page, "/?page=a2p5&defaults=on");
  await page.waitForTimeout(SETTLE_MS);

  const defaults = await page.evaluate(() => (window as any).__hazbot.defaults);
  expect(defaults).toMatchObject({ on: true, source: "url", added: WILDFIRE_ADDED });
  expect(await h<string[]>(page, "family.ids")).toEqual(["chick", "crocodile", "rabbit"]);
  expect(await familyMounts(page)).toBe(1);
  await expect(page.getByTestId("resource-tray")).toHaveCount(0);
  const col = await column(page);
  expect(col.children, "the thinking box in our column").toBeGreaterThan(0);

  const rec = await record(page);
  const rejected = rec.filter((e) => e.kind === "action-rejected");
  expect(rejected, JSON.stringify(rejected)).toEqual([]);
  expect(await refusals(page)).toEqual({});
  expect(seen.errors).toEqual([]);
  test.info().annotations.push({ type: "console-errors", description: JSON.stringify(seen.consoleErrors) });
  test.info().annotations.push({ type: "record-kinds", description: JSON.stringify(rec.map((e) => e.kind)) });
  await page.screenshot({ path: new URL("02-wildfire-a2p5-defaults-on.png", SHOTS).pathname });
});

test("the URL's family wins over the profile's, and the family is mounted once", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  const seen = watch(page);
  await bootWildfire(page, "/?page=a2p5&defaults=on&family=chick,rabbit");
  await page.waitForTimeout(SETTLE_MS);
  const defaults = await page.evaluate(() => (window as any).__hazbot.defaults);
  expect(defaults).toMatchObject({ on: true, source: "url", added: ["engine=causal", "claims=1", "triads=1"] });
  expect(new URLSearchParams(defaults.search).getAll("family")).toEqual(["chick,rabbit"]);
  expect(await h<string[]>(page, "family.ids")).toEqual(["chick", "rabbit"]);
  expect(await familyMounts(page)).toBe(1);
  expect(seen.errors).toEqual([]);
});
