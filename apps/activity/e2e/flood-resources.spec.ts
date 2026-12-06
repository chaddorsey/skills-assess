// Plan 018, unit P4: resource cards, the "about this model" note, and the family's risk and recurrence claims
// (answers c3, c4, c7, d1, d5), behind resources=1, on A2P6. Plan:
// docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md, "P4". Note: docs/completion/018-P4.md.
// Feature: apps/activity/src/features/resources.ts.
//
// The spec plays the student only: it opens a gauge tab and a card, and answers the statement card. A statement is
// posed through the page's debug handle (`statement.pose`, as flood-ask.spec.ts does; `opening=beside` lets it be
// posed before any run). Nothing of ours presses anything in the simulation; the family only looks and holds signs.
//
//  1. With drafts=1 and family=1: the note is in the column from the start; the first gauge tab brings the water-table
//     card into the column and a sibling looks at the column (`siblingLookAt`, target `surface: thinking`); posing
//     ST-F-013 raises the risk claims (two siblings hold ST-F-013 and ST-F-012 on signs); an answer on ST-F-013 raises
//     the recurrence claims (ST-F-037 and ST-F-038) with the Elkader card, which the third sibling looks at, and the
//     family looks at the note (ST-F-013 is a statement no run can bear on). Every family action is from source
//     `rules`; nothing is of tier operate; no `say` or `setPrompt`. Where the look lands (the column's centre) is
//     measured against the card's rectangle and printed for the note; it is not asserted beyond "inside the column".
//  2. Without drafts=1 (every row a draft): the same acts draw nothing and the family does nothing.
//
// The family's feet are not read (docs/completion/HANDOFF-2026-12-05.md: family.spec.ts's open fault).
import type { Page } from "@playwright/test";
import { ACTION_SPECS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 300_000;
const STEP_MS = 60_000;
const BASE = "/?sim=flooding-model&page=a2p6&resources=1&statements=1&ask=1&opening=beside&family=1";
const FAMILY_TYPES = new Set(["familyEnter", "siblingLookAt", "showSigns"]);

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const dispatched = async (page: Page, type: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === type);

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

// As the student: the simulation's own gauge tab.
async function openGauge(page: Page): Promise<void> {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH))!;
  const tabs = await frame.evaluate(() => (window as any).stores.simulation.config.tabs as string[]);
  const i = tabs.indexOf("gauge1");
  expect(i, `a2p6's tabs ${JSON.stringify(tabs)}`).toBeGreaterThanOrEqual(0);
  await page.frameLocator(SIM).getByRole("tab").nth(i).click();
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SidePanelTabChanged" && e.data?.value === "gauge1"), { timeout: STEP_MS }).toBe(true);
}

// Where the column's look lands (the centre of `surface: thinking`, as the page's resolveTarget computes it) against
// a card's rectangle.
async function lookAgainst(page: Page, card: string) {
  return page.evaluate((c) => {
    const col = (window as any).__hazbot.rectOf("thinking");
    const el = document.querySelector(`[data-testid="resource-card"][data-card="${c}"]`) as HTMLElement;
    const b = el.getBoundingClientRect();
    const r = { x: Math.round(b.left), y: Math.round(b.top), width: Math.round(b.width), height: Math.round(b.height) };
    const p = { x: Math.round(col.x + col.width / 2), y: Math.round(col.y + col.height / 2) };
    return {
      point: p,
      column: { x: Math.round(col.x), y: Math.round(col.y), width: Math.round(col.width), height: Math.round(col.height) },
      card: r,
      insideColumn: p.x >= col.x && p.x <= col.x + col.width && p.y >= col.y && p.y <= col.y + col.height,
      insideCard: p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height,
    };
  }, card);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("resources=1 with drafts=1 and a family: the note, the water-table card, the risk and recurrence claims, the family looking at the column", async ({ page }) => {
  test.setTimeout(LOAD_MS + 180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, `${BASE}&drafts=1`);

  // The note, openable, from the start; no card yet.
  const note = page.getByTestId("resource-note");
  await expect(note.locator("summary")).toHaveText("About this model [draft]");
  await expect(page.getByTestId("surface")).toHaveAttribute("data-resources", "flood");
  await expect(page.getByTestId("resource-card")).toHaveCount(0);
  await note.locator("summary").click();
  await expect(note.locator('p[data-row="W6-no-damage"]')).toHaveText("It does not show damage to homes, roads or people. [draft]");

  // The first gauge tab: the water-table card, and a sibling looks at the column.
  await openGauge(page);
  const card = page.locator('[data-testid="resource-card"][data-card="water-table"]');
  await expect(card.locator("summary")).toHaveText("The water table [draft]", { timeout: STEP_MS });
  await expect.poll(async () => (await dispatched(page, "siblingLookAt")).length, { timeout: STEP_MS }).toBe(1);
  const look1 = (await dispatched(page, "siblingLookAt"))[0];
  expect(look1).toMatchObject({ source: "rules", action: { type: "siblingLookAt", sibling: "chick", target: { kind: "surface", id: "thinking" } } });
  const where1 = await lookAgainst(page, "water-table");
  expect(where1.insideColumn).toBe(true);
  console.log(`P4 look at the water-table card: ${JSON.stringify(where1)}`);
  await card.locator("summary").click();
  await expect(card.locator('p[data-row="W5-water-table"]')).toContainText("[draft]");

  // A risk card posed: the family raises ST-F-013 against ST-F-012 (ST-F-016 is not a2p6's).
  const posed = await h<{ posedSeq: number }>(page, "statement.pose", "ST-F-013");
  expect(posed).not.toBeNull();
  await expect.poll(async () => (await dispatched(page, "showSigns")).length, { timeout: STEP_MS }).toBe(1);
  expect((await dispatched(page, "showSigns"))[0]).toMatchObject({
    source: "rules",
    action: { presenter: "sibling", layout: "stagger", signs: [{ sibling: "chick", idea: "ST-F-013" }, { sibling: "crocodile", idea: "ST-F-012" }] },
  });
  await expect(page.locator('[data-testid="resource-dispute"][data-dispute="risk-claims"]')).toHaveAttribute("data-rows", "W13-risk-013 W13-risk-012");

  // The student answers the card (ST-F-013: no run can bear on it, so no picker; "Why?" skipped).
  await page.getByTestId("statement-agree").click();
  await page.getByTestId("statement-why-skip").click();
  await expect.poll(async () => (await dispatched(page, "showSigns")).length, { timeout: STEP_MS }).toBe(2);
  expect((await dispatched(page, "showSigns"))[1]!.action.signs.map((s: any) => [s.sibling, s.idea])).toEqual([
    ["chick", "ST-F-037"],
    ["crocodile", "ST-F-038"],
  ]);
  await expect(page.locator('[data-testid="resource-card"][data-card="recurrence"] summary')).toHaveText("Elkader, Iowa [draft]");
  await expect.poll(async () => (await dispatched(page, "siblingLookAt")).map((e) => e.action.sibling), { timeout: STEP_MS }).toEqual(["chick", "rabbit", "chick"]);
  const where2 = await lookAgainst(page, "recurrence");
  console.log(`P4 look at the recurrence card: ${JSON.stringify(where2)}`);
  expect(where2.insideColumn).toBe(true);

  // Never Hazbot, never the simulation: every action from the resources is a family action from source rules; none
  // of any source is of tier operate; nothing speaks.
  const rec = await record(page);
  const actions = rec.filter((e) => e.kind === "action-dispatched");
  expect(actions.filter((e) => FAMILY_TYPES.has(e.action.type)).every((e) => e.source === "rules")).toBe(true);
  expect(actions.filter((e) => ACTION_SPECS[e.action.type as ActionType].tier === "operate")).toEqual([]);
  expect(actions.filter((e) => e.action.type === "say" || e.action.type === "setPrompt")).toEqual([]);
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(JSON.stringify(rec)).not.toContain("ST-F-040");
  expect(await page.locator("[data-testid=resources] img").count()).toBe(0);
  const log = await h<any[]>(page, "resources.log");
  expect(log.filter((l) => l.shown).map((l) => l.offer)).toEqual(["water-table", "risk-claims", "recurrence-claims", "recurrence", "about-model"]);
  console.log(`P4 log: ${JSON.stringify(log)}`);
  expect(errors).toEqual([]);
});

test("resources=1 without drafts=1 (every row a draft): the same acts draw nothing and the family does nothing", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, BASE);
  await openGauge(page);
  const posed = await h<{ posedSeq: number }>(page, "statement.pose", "ST-F-013");
  expect(posed).not.toBeNull();
  await expect.poll(async () => (await h<any>(page, "resources.due")).due.map((d: any) => d.offer), { timeout: STEP_MS }).toEqual(["water-table", "risk-claims"]);
  await page.waitForTimeout(1_000);
  expect(await page.locator('[data-testid^="resource"]').count()).toBe(0);
  expect(await page.locator('[data-wording="draft"]').count()).toBe(0);
  await expect(page.getByTestId("surface")).not.toHaveAttribute("data-resources", "flood");
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-dispatched" && FAMILY_TYPES.has(e.action.type))).toEqual([]);
  expect((await h<any[]>(page, "resources.log")).every((l) => l.shown === false)).toBe(true);
  expect(errors).toEqual([]);
});
