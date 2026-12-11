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
//     PLAN 018, UNIT W1 changed this (the owner's wording marks, docs/completion/018-W1-marks.md): the rows are
//     approved and the risk rows' places confirmed, so without drafts=1 the same acts draw the tray, the card and the
//     signs, unmarked; in test 1 the words are the approved ones, unmarked, and no "[draft]" dispute marker is drawn.
//
// The family's feet are not read (docs/completion/HANDOFF-2026-12-05.md: family.spec.ts's open fault).
//
// PLAN 018, UNIT RC1 replaced the family's part of this spec (docs/completion/018-RC1.md, "P4's spec, changed"): the
// note and cards are in the tray (data-tray, not data-resources), a card is a title button whose text opens in the
// larger view on a click, and Hazbot (not a sibling) looks and points at each arrival (`lookAt`/`pointAt`, target
// `surface: tray-card`); no sibling looks at anything. The disputes, the words and the log are P4's, unchanged.
// Where Hazbot's point lands is asserted inside the card (P4 measured the sibling's look outside it).
//
// PLAN 018, UNIT RC2 changed this spec in the open (docs/completion/018-RC2.md; the owner's answers 4 and 5 of
// 2026-12-06): the recurrence claims and the Elkader card were removed, so the answer on ST-F-013 raises no second
// dispute and brings no card (only Hazbot's usher of the note); Hazbot walks (moveTo, target `surface: tray-card`)
// between its look and its point, and goes home (goHome) at the student's next act. The test's title drops "and
// recurrence".
//
// UNIT FRX (docs/completion/FRX-flood-resources.md) follows plan 020 unit CG2 (fe1435e8): ST-F-013 is now a statement a
// run can bear on, so the answer that brings the note is an agree on ST-F-007 (posed after ST-F-013's signs), not on
// ST-F-013.
import type { Page } from "@playwright/test";
import { ACTION_SPECS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 300_000;
const STEP_MS = 60_000;
const BASE = "/?sim=flooding-model&page=a2p6&resources=1&statements=1&ask=1&opening=beside&family=1";
const FAMILY_TYPES = new Set(["familyEnter", "siblingLookAt", "showSigns"]);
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

// RC1: where Hazbot's point lands (the page's resolveTarget for `surface: tray-card`) against a card's rectangle.
async function pointAgainst(page: Page, card: string) {
  return page.evaluate((c) => {
    const p = (window as any).__hazbot.resolveTarget({ kind: "surface", id: "tray-card" }).point as { x: number; y: number } | null;
    const el = document.querySelector(`[data-testid="resource-card"][data-card="${c}"]`) as HTMLElement;
    const b = el.getBoundingClientRect();
    const r = { x: Math.round(b.left), y: Math.round(b.top), width: Math.round(b.width), height: Math.round(b.height) };
    return { point: p && { x: Math.round(p.x), y: Math.round(p.y) }, card: r, insideCard: p !== null && p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height };
  }, card);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("resources=1 with drafts=1 and a family: the note, the water-table card, the risk claims; Hazbot points at the arrivals, the family holds the signs", async ({ page }) => {
  test.setTimeout(LOAD_MS + 180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, `${BASE}&drafts=1`);

  // The note, openable, from the start (RC1: in the tray; its lines in the larger view); no card yet.
  const note = page.getByTestId("resource-note");
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W6-title B, approved, unmarked (was "About this model [draft]").
  await expect(note).toHaveText("What this model leaves out");
  await expect(page.getByTestId("surface")).toHaveAttribute("data-tray", "flood");
  await expect(page.getByTestId("resource-card")).toHaveCount(0);
  await note.click();
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): approved, unmarked (was "... people. [draft]").
  await expect(page.locator('[data-testid="resource-view"] p[data-row="W6-no-damage"]')).toHaveText("It does not show damage to homes, roads or people.");
  await page.getByTestId("resource-view-title").click();
  await expect(page.getByTestId("resource-view")).toHaveCount(0);

  // The first gauge tab: the water-table card arrives in the tray, and Hazbot looks and points at it (RC1).
  await openGauge(page);
  const card = page.locator('[data-testid="resource-card"][data-card="water-table"]');
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): approved, unmarked (was "The water table [draft]").
  await expect(card).toHaveText("The water table", { timeout: STEP_MS });
  await expect.poll(async () => (await dispatched(page, "pointAt")).length, { timeout: STEP_MS }).toBe(1);
  expect((await dispatched(page, "lookAt"))[0]).toMatchObject({ source: "rules", action: { type: "lookAt", target: TRAY_CARD } });
  // RC2: the walk beside the tray.
  expect((await dispatched(page, "moveTo"))[0]).toMatchObject({ source: "rules", action: { type: "moveTo", target: TRAY_CARD } });
  expect((await dispatched(page, "pointAt"))[0]).toMatchObject({ source: "rules", action: { type: "pointAt", target: TRAY_CARD } });
  const where1 = await pointAgainst(page, "water-table");
  console.log(`RC1 point at the water-table card: ${JSON.stringify(where1)}`);
  expect(where1.insideCard).toBe(true);
  await card.click();
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W5-water-table B, approved, unmarked (was: toContainText("[draft]")).
  await expect(page.locator('[data-testid="resource-view"] p[data-row="W5-water-table"]')).toHaveText("The water table is the top of the water in the ground. Below it, the ground is full of water.");
  // RC2: the student's click sends Hazbot home.
  await expect.poll(async () => (await dispatched(page, "goHome")).length, { timeout: STEP_MS }).toBe(1);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("resource-view")).toHaveCount(0);

  // A risk card posed: the family raises ST-F-013 against ST-F-012 (ST-F-016 is not a2p6's).
  const posed = await h<{ posedSeq: number }>(page, "statement.pose", "ST-F-013");
  expect(posed).not.toBeNull();
  await expect.poll(async () => (await dispatched(page, "showSigns")).length, { timeout: STEP_MS }).toBe(1);
  expect((await dispatched(page, "showSigns"))[0]).toMatchObject({
    source: "rules",
    action: { presenter: "sibling", layout: "stagger", signs: [{ sibling: "chick", idea: "ST-F-013" }, { sibling: "crocodile", idea: "ST-F-012" }] },
  });
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the risk rows' places are confirmed, so no sign is a draft and no "[draft]" dispute marker is drawn
  // (was: the marker with data-rows "W13-risk-013 W13-risk-012").
  await expect(page.locator('[data-testid="resource-dispute"][data-dispute="risk-claims"]')).toHaveCount(0);

  // Unit FRX (docs/completion/FRX-flood-resources.md), following plan 020 unit CG2 (fe1435e8; CG1's best guess CG-11,
  // under plan 020's standing instruction to proceed on best guesses; docs/completion/020-CG2.md; the owner approved CG-11
  // on 2026-12-11, "approve the five claim-gaps items", plan 020, "The owner's answers on the claim-gaps sheet and on
  // wildfire's notebook (2026-12-11, verbatim)"; recorded by unit CG3, so this flow is final): ST-F-013 is now a
  // claim record a run can bear on (claim-map.ts: reveal "conditions", within-run at the three gauges), so Agree opens
  // the evidence picker, not "Why?", and its agree no longer brings the note. As resources.test.ts did in CG2, the
  // agree is given on ST-F-007 (a2p6's, a statement no run can bear on: no picker; "Why?" skipped). Was: Agree and
  // Skip on the ST-F-013 card posed above ("ST-F-013: no run can bear on it, so no picker").
  await h(page, "statement.pose", "ST-F-007");
  await page.getByTestId("statement-agree").click();
  await page.getByTestId("statement-why-skip").click();
  // RC2: no recurrence claims and no Elkader card (removed by the owner); Hazbot walks to and points at the note
  // (FRX: ST-F-007, no run can bear on it; was ST-F-013); no sibling looks.
  await expect.poll(async () => (await dispatched(page, "pointAt")).length, { timeout: STEP_MS }).toBe(2);
  expect(await dispatched(page, "showSigns")).toHaveLength(1);
  expect(await page.locator('[data-testid="resource-card"][data-card="recurrence"]').count()).toBe(0);
  expect((await dispatched(page, "moveTo")).length).toBe(2);
  expect((await dispatched(page, "pointAt")).every((e) => e.source === "rules" && e.action.target.kind === "surface" && e.action.target.id === "tray-card")).toBe(true);
  expect(await dispatched(page, "siblingLookAt")).toEqual([]);
  expect(await page.locator('[data-testid="resource-note"][data-ushered]').count()).toBe(1);

  // Never Hazbot, never the simulation: every action from the resources is a family action from source rules; none
  // of any source is of tier operate; nothing speaks.
  const rec = await record(page);
  const actions = rec.filter((e) => e.kind === "action-dispatched");
  expect(actions.filter((e) => FAMILY_TYPES.has(e.action.type)).every((e) => e.source === "rules")).toBe(true);
  expect(actions.filter((e) => ACTION_SPECS[e.action.type as ActionType].tier === "operate")).toEqual([]);
  expect(actions.filter((e) => e.action.type === "say" || e.action.type === "setPrompt")).toEqual([]);
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(JSON.stringify(rec)).not.toContain("ST-F-040");
  expect(await page.locator("[data-testid=resource-tray] img").count()).toBe(0);
  const log = await h<any[]>(page, "resources.log");
  expect(log.filter((l) => l.shown).map((l) => l.offer)).toEqual(["water-table", "risk-claims", "about-model"]);
  console.log(`P4 log: ${JSON.stringify(log)}`);
  expect(errors).toEqual([]);
});

// Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the rows are approved and the risk rows' places confirmed, so
// without drafts=1 the same acts draw the tray, the water-table card and the risk signs, unmarked (was: "(every row a
// draft): the same acts draw nothing and the family does nothing": no resource element, no data-tray, no family action,
// no point at the tray, every log line not shown).
test("resources=1 without drafts=1 (the rows approved): the same acts draw the tray, the card and the signs, unmarked", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, BASE);
  await openGauge(page);
  const posed = await h<{ posedSeq: number }>(page, "statement.pose", "ST-F-013");
  expect(posed).not.toBeNull();
  await expect.poll(async () => (await h<any>(page, "resources.due")).due.map((d: any) => d.offer), { timeout: STEP_MS }).toEqual(["water-table", "risk-claims"]);
  await expect(page.getByTestId("surface")).toHaveAttribute("data-tray", "flood");
  await expect(page.locator('[data-testid="resource-card"][data-card="water-table"]')).toHaveText("The water table", { timeout: STEP_MS });
  await expect(page.getByTestId("resource-note")).toHaveText("What this model leaves out");
  await expect.poll(async () => (await dispatched(page, "showSigns")).length, { timeout: STEP_MS }).toBe(1);
  expect(await page.locator('[data-wording="draft"]').count()).toBe(0);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-dispatched" && FAMILY_TYPES.has(e.action.type)).every((e) => e.source === "rules")).toBe(true);
  expect((await h<any[]>(page, "resources.log")).filter((l) => l.shown).map((l) => l.offer)).toEqual(["water-table", "risk-claims"]);
  expect(errors).toEqual([]);
});
