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
//
// PLAN 018, UNIT RC2 (docs/completion/018-RC2.md; the owner's answer 5 of 2026-12-06) changed this spec in the open:
//  - Hazbot WALKS to stand beside the tray before pointing: the actions are lookAt, moveTo, pointAt at `surface:
//    tray-card` (RC1: lookAt, pointAt); its foot is asserted at the standing spot the page resolves for the card,
//    left of the tray, and its hand short of the card's left edge; then it goes home (goHome) at the student's click.
//  - The larger view is a LARGE MODAL: at least 70% of the viewport's width and height at 1440x900 (RC1 asserted it
//    inside the simulation's slot, about 560 px wide). Its text is at a reading size from the top (the orchestrator's
//    RC2 review): the title about 32 px, the lines 22 to 24 px, a line at most about 70 characters wide.
//  - "A click outside" now clicks the page's top-left corner (RC1's point, the simulation's lower left, is inside the
//    large modal).
//  - Pictures go to docs/completion/018-RC2-shots/ (RC1's pictures in 018-RC1-shots/ are left as committed).
//
// PLAN 019, UNIT AM2 (named edit; plan 019, "The owner's answers on AM1 (2026-12-11, verbatim)": "Cards can shrink to
// their content."): the larger view is no longer the large modal: it is sized by its content (at most 600 px wide for
// words only, 880 with pictures; height by content up to a maximum). Test 1 asserts that in place of "at least 70%".
import type { Page } from "@playwright/test";
import { ACTION_SPECS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 300_000;
const STEP_MS = 60_000;
const SHOTS = new URL("../../../docs/completion/018-RC2-shots/", import.meta.url);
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

test("RC1, RC2: a card arrives in the tray, Hazbot walks beside the tray and points at it, the student opens the large modal and closes it", async ({ page }) => {
  test.setTimeout(LOAD_MS + 180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, BASE);

  // The tray: opposite our column, beside the simulation, not over it; the note in it from the start.
  await expect(page.getByTestId("surface")).toHaveAttribute("data-tray", "flood");
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W6-title B, approved, unmarked (was "About this model [draft]").
  await expect(page.getByTestId("resource-note")).toHaveText("What this model leaves out");
  const sim = await box(page, '[data-testid="sim-slot"]');
  const tray = await box(page, '[data-testid="resource-tray"]');
  const home = await box(page, '[data-testid="hazbot-home"]');
  console.log(`RC1 layout at 1440x900: sim ${JSON.stringify(sim)}, tray ${JSON.stringify(tray)}, home ${JSON.stringify(home)}`);
  expect(tray.x).toBeGreaterThanOrEqual(sim.x + sim.width);
  expect(home.x + home.width).toBeLessThanOrEqual(sim.x);
  expect(await page.locator("dialog").count()).toBe(0);
  await shot(page, "1-tray-at-load");

  // The first gauge tab: the card arrives; Hazbot looks at it, walks beside the tray (RC2) and points at it.
  await openGauge(page);
  const card = page.locator('[data-testid="resource-card"][data-card="water-table"]');
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): approved, unmarked (was "The water table [draft]").
  await expect(card).toHaveText("The water table", { timeout: STEP_MS });
  await expect.poll(async () => (await dispatched(page, "pointAt")).length, { timeout: STEP_MS }).toBe(1);
  expect((await dispatched(page, "lookAt")).map((e) => [e.source, e.action.target])).toEqual([["rules", TRAY_CARD]]);
  expect((await dispatched(page, "moveTo")).map((e) => [e.source, e.action.target])).toEqual([["rules", TRAY_CARD]]);
  expect((await dispatched(page, "pointAt")).map((e) => [e.source, e.action.target])).toEqual([["rules", TRAY_CARD]]);
  // RC2: Hazbot stands beside the tray, at the spot the page resolves for the card: left of the tray, the hand short
  // of the card's left edge (never on it).
  const stand = await page.evaluate(() => (window as any).__hazbot.resolveTarget({ kind: "surface", id: "tray-card" }).stand as { x: number; y: number });
  let at: any = null;
  await expect
    .poll(
      async () => {
        at = await h<any>(page, "hazbot");
        return Math.abs(at.foot.x - stand.x) <= 4 && Math.abs(at.foot.y - stand.y) <= 8;
      },
      { timeout: 15_000, intervals: [250] },
    )
    .toBe(true);
  const cardBox = await box(page, '[data-card="water-table"]');
  const hand = at.handR.x > at.handL.x ? at.handR : at.handL;
  console.log(`RC2 beside the tray: foot ${JSON.stringify(at.foot)}, stand ${JSON.stringify(stand)}, hand ${JSON.stringify(hand)}, card ${JSON.stringify(cardBox)}, tray ${JSON.stringify(tray)}, home ${JSON.stringify(await h<any>(page, "homeSpot"))}`);
  // The owner, 2026-12-06: "lower the standing spot." Hazbot's posed box (the page's own extent, hat included, padded)
  // must not meet the simulation's tab strip or its Share and About links.
  const ext = (await page.evaluate(() => (window as any).__hazbot.resolveTarget({ kind: "surface", id: "tray-card" }).extent)) as { left: number; right: number; up: number; down: number };
  const hb = { x: at.foot.x - ext.left, y: at.foot.y - ext.up, width: ext.left + ext.right, height: ext.up + ext.down };
  const frame = page.frameLocator(SIM);
  const avoid: { name: string; b: { x: number; y: number; width: number; height: number } }[] = [];
  const tabs = frame.getByRole("tab");
  for (let i = 0; i < (await tabs.count()); i++) avoid.push({ name: `tab ${i}`, b: (await tabs.nth(i).boundingBox())! });
  for (const name of ["Share", "About"]) {
    const l = frame.getByText(name, { exact: true }).first();
    expect(await l.count(), name).toBe(1);
    avoid.push({ name, b: (await l.boundingBox())! });
  }
  const meets = (a: typeof hb, b: typeof hb) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  console.log(`RC2 Hazbot's box beside the tray: ${JSON.stringify(hb)}; card middle ${cardBox.y + cardBox.height / 2}; avoided ${JSON.stringify(avoid)}`);
  expect(avoid.filter((a) => meets(hb, a.b)).map((a) => a.name)).toEqual([]);
  expect(at.foot.x).toBeLessThan(tray.x);
  expect(at.foot.x).toBeGreaterThan(sim.x + sim.width / 2);
  expect(hand.x).toBeLessThanOrEqual(cardBox.x + 4);
  expect(hb.y).toBeGreaterThanOrEqual(cardBox.y + cardBox.height / 2 - 1);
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
  await shot(page, "2-hazbot-beside-tray-points");
  // Nothing covers the simulation: no dialog, no element of ours over the simulation's slot.
  expect(await page.locator("dialog").count()).toBe(0);
  expect(await h<any>(page, "resources.tray")).toMatchObject({ view: null, scheduled: false });

  // The student's click: the large modal (RC2); Hazbot goes home.
  await card.click();
  const view = page.getByTestId("resource-view");
  await expect(view).toBeVisible();
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W5-water-table B, approved, unmarked (was "... You can see it in a river, but not underground. [draft]").
  await expect(view.locator('p[data-row="W5-water-table"]')).toHaveText("The water table is the top of the water in the ground. Below it, the ground is full of water.");
  const v = await box(page, '[data-testid="resource-view"]');
  const text = await page.evaluate(() => {
    const d = document.querySelector('[data-testid="resource-view"]') as HTMLDialogElement;
    const t = d.querySelector('[data-testid="resource-view-title"]') as HTMLElement;
    const p = d.querySelector("p") as HTMLElement;
    const px = (el: HTMLElement) => parseFloat(getComputedStyle(el).fontSize);
    // The characters on the line's first row, counted in the rendered text (a range per character).
    const node = p.firstChild as Text;
    const r = document.createRange();
    const topOf = (i: number) => {
      r.setStart(node, i);
      r.setEnd(node, i + 1);
      return r.getBoundingClientRect().top;
    };
    const top0 = topOf(0);
    let firstRow = 0;
    while (firstRow < node.length && Math.abs(topOf(firstRow) - top0) < 2) firstRow++;
    return { titlePx: px(t), linePx: px(p), firstRowChars: firstRow, titleTop: t.getBoundingClientRect().top - d.getBoundingClientRect().top };
  });
  console.log(`RC2 large modal: ${JSON.stringify(v)} (viewport 1440x900: ${((100 * v.width) / 1440).toFixed(1)}% x ${((100 * v.height) / 900).toFixed(1)}%), text ${JSON.stringify(text)}`);
  // Named edit (plan 019, "The owner's answers on AM1 (2026-12-11, verbatim)": "Cards can shrink to their content."; unit
  // AM2): the card's view is sized by its content, as the note's: at most 600 px wide here (words only: the Playwright
  // build has the profile, and so pictures=1, off), inside the window with 24 px clear. Was: v.width >= 0.7 * 1440 and
  // v.height >= 0.7 * 900 (RC2's large modal).
  expect(v.width).toBeLessThanOrEqual(600);
  expect(v.x).toBeGreaterThanOrEqual(24);
  expect(v.y).toBeGreaterThanOrEqual(24);
  expect(v.y + v.height).toBeLessThanOrEqual(900 - 24);
  expect(Math.abs(text.titlePx - 32)).toBeLessThanOrEqual(2);
  expect(text.linePx).toBeGreaterThanOrEqual(22);
  expect(text.linePx).toBeLessThanOrEqual(24);
  expect(text.firstRowChars).toBeLessThanOrEqual(78);
  expect(text.titleTop).toBeLessThanOrEqual(64);
  await expect.poll(async () => (await dispatched(page, "goHome")).length, { timeout: STEP_MS }).toBe(1);
  await page.waitForTimeout(800);
  await shot(page, "3-large-modal");

  // Closed by the student: the title, then Escape, then a click outside it.
  await page.getByTestId("resource-view-title").click();
  await expect(view).toHaveCount(0);
  await card.click();
  await expect(view).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(view).toHaveCount(0);
  await card.click();
  await expect(view).toBeVisible();
  await page.mouse.click(10, 10);
  await expect(view).toHaveCount(0);
  await expect(card).toBeFocused();

  // Wordless, through the gate, nothing operates the simulation; no target was missing.
  const rec = await record(page);
  const actions = rec.filter((e) => e.kind === "action-dispatched");
  expect(actions.map((e) => e.action.type)).toEqual(["lookAt", "moveTo", "pointAt", "goHome"]);
  expect(actions.every((e) => e.source === "rules")).toBe(true);
  // RC2: home again.
  const homeAt = await h<any>(page, "homeSpot");
  await expect.poll(async () => Math.abs((await h<any>(page, "hazbot")).foot.x - homeAt.stand.x) <= 4, { timeout: 15_000, intervals: [250] }).toBe(true);
  await shot(page, "4-home-again");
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
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): approved, unmarked (was "The water table [draft]").
  await expect(card).toHaveText("The water table", { timeout: 30_000 });
  const arrived = Date.now();
  const decisions = await h<any[]>(page, "floodChooser.decisions");
  const res = decisions.filter((d) => d.row === "R-resource");
  console.log(`RC1 scheduled: gauge at ${gauge.at}, arrival seen at ${arrived} (${arrived - gauge.at} ms); decisions ${JSON.stringify(decisions)}`);
  expect(res).toMatchObject([{ decisionKey: `R-resource:${gauge.seq}:water-table`, resource: "water-table", outcome: "delivered" }]);
  expect(res[0].at - gauge.at).toBeGreaterThanOrEqual(20_000);
  await expect.poll(async () => (await dispatched(page, "pointAt")).filter((e) => e.action.target?.id === "tray-card").length, { timeout: STEP_MS }).toBe(1);
  // RC2: the walk beside the tray before the point.
  expect((await dispatched(page, "moveTo")).map((e) => [e.source, e.action.target])).toEqual([["rules", TRAY_CARD]]);
  await page.waitForTimeout(800);
  await shot(page, "5-scheduled-arrival");
  expect(await page.locator("dialog").count()).toBe(0);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-dispatched" && ACTION_SPECS[e.action.type as ActionType].tier === "operate")).toEqual([]);
  expect(rec.filter((e) => e.kind === "action-dispatched" && (e.action.type === "say" || e.action.type === "setPrompt"))).toEqual([]);
  expect(errors).toEqual([]);
});
