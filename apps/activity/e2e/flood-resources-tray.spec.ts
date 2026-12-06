// Plan 018, unit RC1: resource cards presented by the interface in a tray opposite our column, ushered by Hazbot
// (the owner's option 3). Plan: docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md,
// "Amendment 2026-12-06 (resource cards: placement and budget; unit RC1)". Note: docs/completion/018-RC1.md.
// Feature: apps/activity/src/features/resources.ts. Pictures: docs/completion/018-RC1-shots/.
//
// The spec plays the student only (a gauge tab, clicks on our own page). Nothing of ours presses anything in the
// simulation.
//  1. P4's timing (no situations=1), on A2P6 with drafts=1: the tray holds the note from the start, beside the
//     simulation and not over it; the first gauge tab brings the water-table card into the tray and Hazbot looks and
//     points at it (`surface: tray-card`, source rules), its point inside the card; nothing covers the simulation; the
//     student's click opens the larger view over the simulation; its title closes it, and so do Escape and a click
//     outside it.
//  2. With situations=1 (and the switches it needs): the card arrives only when the scheduler delivers it, after the
//     20 s quiet interval, as an R-resource decision.
import type { Page } from "@playwright/test";
import { ACTION_SPECS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 300_000;
const STEP_MS = 60_000;
const SHOTS = new URL("../../../docs/completion/018-RC1-shots/", import.meta.url);
const BASE = "/?sim=flooding-model&page=a2p6&resources=1&drafts=1";
const SITUATIONS = `${BASE}&claims=1&statements=1&facts=1&tiers=1&situations=1`;
const TRAY_CARD = { kind: "surface", id: "tray-card" };

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const dispatched = async (page: Page, type: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === type);
const shot = (page: Page, name: string) => page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
const box = async (page: Page, sel: string) => {
  const b = await page.locator(sel).boundingBox();
  expect(b, sel).not.toBeNull();
  return { x: Math.round(b!.x), y: Math.round(b!.y), width: Math.round(b!.width), height: Math.round(b!.height) };
};

async function boot(page: Page, url: string): Promise<void> {
  await page.goto(url);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect
    .poll(() => page.frames().find((f) => f.url().includes(FRAME_PATH))?.evaluate(() => !!(window as any).sim?.dataReady) ?? false, { timeout: LOAD_MS, intervals: [500] })
    .toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
}

// As the student: the simulation's own gauge tab. Returns the tab change's record entry.
async function openGauge(page: Page): Promise<any> {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH))!;
  const tabs = await frame.evaluate(() => (window as any).stores.simulation.config.tabs as string[]);
  const i = tabs.indexOf("gauge1");
  expect(i, `a2p6's tabs ${JSON.stringify(tabs)}`).toBeGreaterThanOrEqual(0);
  await page.frameLocator(SIM).getByRole("tab").nth(i).click();
  let entry: any = null;
  await expect
    .poll(async () => {
      entry = (await record(page)).find((e) => e.kind === "student-event" && e.name === "SidePanelTabChanged" && e.data?.value === "gauge1") ?? null;
      return entry !== null;
    }, { timeout: STEP_MS })
    .toBe(true);
  return entry;
}

test.use({ viewport: { width: 1440, height: 900 } });

test("RC1: a card arrives in the tray, Hazbot points at it, the student opens the larger view and closes it", async ({ page }) => {
  test.setTimeout(LOAD_MS + 180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, BASE);

  // The tray: opposite our column, beside the simulation, not over it; the note in it from the start.
  await expect(page.getByTestId("surface")).toHaveAttribute("data-tray", "flood");
  await expect(page.getByTestId("resource-note")).toHaveText("About this model [draft]");
  const sim = await box(page, '[data-testid="sim-slot"]');
  const tray = await box(page, '[data-testid="resource-tray"]');
  const home = await box(page, '[data-testid="hazbot-home"]');
  console.log(`RC1 layout at 1440x900: sim ${JSON.stringify(sim)}, tray ${JSON.stringify(tray)}, home ${JSON.stringify(home)}`);
  expect(tray.x).toBeGreaterThanOrEqual(sim.x + sim.width);
  expect(home.x + home.width).toBeLessThanOrEqual(sim.x);
  expect(await page.locator("dialog").count()).toBe(0);
  await shot(page, "1-tray-at-load");

  // The first gauge tab: the card arrives; Hazbot looks and points at it.
  await openGauge(page);
  const card = page.locator('[data-testid="resource-card"][data-card="water-table"]');
  await expect(card).toHaveText("The water table [draft]", { timeout: STEP_MS });
  await expect.poll(async () => (await dispatched(page, "pointAt")).length, { timeout: STEP_MS }).toBe(1);
  expect((await dispatched(page, "lookAt")).map((e) => [e.source, e.action.target])).toEqual([["rules", TRAY_CARD]]);
  expect((await dispatched(page, "pointAt")).map((e) => [e.source, e.action.target])).toEqual([["rules", TRAY_CARD]]);
  const where = await page.evaluate(() => {
    const p = (window as any).__hazbot.resolveTarget({ kind: "surface", id: "tray-card" }).point as { x: number; y: number } | null;
    const b = (document.querySelector('[data-card="water-table"]') as HTMLElement).getBoundingClientRect();
    return { point: p && { x: Math.round(p.x), y: Math.round(p.y) }, card: { x: Math.round(b.left), y: Math.round(b.top), width: Math.round(b.width), height: Math.round(b.height) } };
  });
  console.log(`RC1 Hazbot's point: ${JSON.stringify(where)}`);
  expect(where.point).not.toBeNull();
  expect(where.point!.x).toBeGreaterThanOrEqual(where.card.x);
  expect(where.point!.x).toBeLessThanOrEqual(where.card.x + where.card.width);
  expect(where.point!.y).toBeGreaterThanOrEqual(where.card.y);
  expect(where.point!.y).toBeLessThanOrEqual(where.card.y + where.card.height);
  await page.waitForTimeout(800);
  await shot(page, "2-arrival-hazbot-points");
  // Nothing covers the simulation: no dialog, no element of ours over the simulation's slot.
  expect(await page.locator("dialog").count()).toBe(0);
  expect(await h<any>(page, "resources.tray")).toMatchObject({ view: null, scheduled: false });

  // The student's click: the larger view over the simulation.
  await card.click();
  const view = page.getByTestId("resource-view");
  await expect(view).toBeVisible();
  await expect(view.locator('p[data-row="W5-water-table"]')).toHaveText("The water table is the top of the water in the ground. You can see it in a river, but not underground. [draft]");
  const v = await box(page, '[data-testid="resource-view"]');
  console.log(`RC1 larger view: ${JSON.stringify(v)} over sim ${JSON.stringify(sim)}`);
  expect(v.x).toBeGreaterThanOrEqual(sim.x);
  expect(v.x + v.width).toBeLessThanOrEqual(sim.x + sim.width);
  expect(v.y).toBeGreaterThanOrEqual(sim.y);
  await shot(page, "3-larger-view");

  // Closed by the student: the title, then Escape, then a click outside it.
  await page.getByTestId("resource-view-title").click();
  await expect(view).toHaveCount(0);
  await shot(page, "4-closed-back-to-tray");
  await card.click();
  await expect(view).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(view).toHaveCount(0);
  await card.click();
  await expect(view).toBeVisible();
  await page.mouse.click(sim.x + 10, sim.y + sim.height - 10);
  await expect(view).toHaveCount(0);
  await expect(card).toBeFocused();

  // Wordless, through the gate, nothing operates the simulation; no target was missing.
  const rec = await record(page);
  const actions = rec.filter((e) => e.kind === "action-dispatched");
  expect(actions.map((e) => e.action.type)).toEqual(["lookAt", "pointAt"]);
  expect(actions.filter((e) => ACTION_SPECS[e.action.type as ActionType].tier === "operate")).toEqual([]);
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(errors).toEqual([]);
});

test("RC1 with situations=1: the card arrives when the scheduler delivers it, after the quiet interval", async ({ page }) => {
  test.setTimeout(LOAD_MS + 180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, SITUATIONS);
  expect(await h<any>(page, "resources.tray")).toMatchObject({ scheduled: true });
  const gauge = await openGauge(page);
  const card = page.locator('[data-testid="resource-card"][data-card="water-table"]');
  await page.waitForTimeout(12_000);
  expect(await card.count()).toBe(0);
  await expect(card).toHaveText("The water table [draft]", { timeout: 30_000 });
  const arrived = Date.now();
  const decisions = await h<any[]>(page, "floodChooser.decisions");
  const res = decisions.filter((d) => d.row === "R-resource");
  console.log(`RC1 scheduled: gauge at ${gauge.at}, arrival seen at ${arrived} (${arrived - gauge.at} ms); decisions ${JSON.stringify(decisions)}`);
  expect(res).toMatchObject([{ decisionKey: `R-resource:${gauge.seq}:water-table`, resource: "water-table", outcome: "delivered" }]);
  expect(res[0].at - gauge.at).toBeGreaterThanOrEqual(20_000);
  await expect.poll(async () => (await dispatched(page, "pointAt")).filter((e) => e.action.target?.id === "tray-card").length, { timeout: STEP_MS }).toBe(1);
  await page.waitForTimeout(800);
  await shot(page, "5-scheduled-arrival");
  expect(await page.locator("dialog").count()).toBe(0);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-dispatched" && ACTION_SPECS[e.action.type as ActionType].tier === "operate")).toEqual([]);
  expect(rec.filter((e) => e.kind === "action-dispatched" && (e.action.type === "say" || e.action.type === "setPrompt"))).toEqual([]);
  expect(errors).toEqual([]);
});
