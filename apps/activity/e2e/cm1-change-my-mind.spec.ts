// Plan 024, unit CM1 (docs/completion/024-CM1.md): "Change my mind" on flood a2p1, behind `cmm=1` with `drafts=1` (every
// W-CM row is a draft) and what row R-prove needs (claims, statements, facts, tiers, situations, as the PW1 spec), and
// `family=1`.
//
// Test 1 (1440 x 900). The student (the test, clicking as a student's hand does) makes the PW1 spec's two runs, each to
// its natural end, and saves both: Heavy / Long, then Heavy / Short. The second run's end makes seen-enough moments
// for a2p1's counterclaims; R-prove fires 20 s after the end (never during the run). Then:
//  - the posing: PW1's mark (support "R-prove:<seq>:<claim>", then the page posing), then `changeMyMind` by the chick
//    (CM-D3: no table held yet) with the claim's approved sign words; the chick's table is set up with those words;
//  - no PW1 card exists (cmm=1 wins);
//  - the panel opens at the bottom right once the table is set, with the claim as the sign shows it and the chick's
//    opening move (ask-for-run);
//  - the table stands clear of flood's graph panel, and the panel and the table do not overlap; both inside the viewport;
//  - attaching a saved run that shows the counterpart (the page's own reading, `__hazbot.cmm.readings()`) and sending:
//    reconsider; a written reason: concede; the chick reacts, packs up the table and leaves; the panel goes;
//  - the record holds the turns (`cmm-turn`), the PW1-shaped disagree citing the run, the reason, the uptake, and the
//    siblingReact and familyLeave actions.
// Test 2 (1280 x 800): one run to its natural end; a session posed through the debug handle (`cmm.pose`); the table
// and the panel both fit, apart, and the table clears the graph panel.
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 600_000;
const RUN_MS = 2 * 930_000;
const URL_ON = "/?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1&family=1&cmm=1&drafts=1&prove=1";
const SHOTS = new URL("../../../docs/completion/024-CM1-shots/", import.meta.url);
const A2P1_COUNTERCLAIMS = ["ST-F-005", "ST-F-006", "ST-F-009"];
const W = {
  askForRun: "Show me a run that changes my mind.",
  reconsider: "Hmm. That run makes me think again.",
  concede: "OK, you changed my mind!",
};

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const tables = (page: Page): Promise<any[]> => h<any[]>(page, "family.tables");
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
type Box = { x: number; y: number; width: number; height: number };
const overlaps = (a: Box, b: Box) => !(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y);
const inside = (a: Box, w: number, hgt: number) => a.x >= 0 && a.y >= 0 && a.x + a.width <= w && a.y + a.height <= hgt;
// The union of a table set-up's drawn rectangles (table, cloth, sign).
const tableBox = (t: any): Box => {
  const rs = Object.values(t.rects).filter((r: any) => r !== null) as { x: number; y: number; w: number; h: number }[];
  const x = Math.min(...rs.map((r) => r.x));
  const y = Math.min(...rs.map((r) => r.y));
  return { x, y, width: Math.max(...rs.map((r) => r.x + r.w)) - x, height: Math.max(...rs.map((r) => r.y + r.h)) - y };
};

async function boot(page: Page, url: string) {
  await page.goto(url);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await expect(page.getByTestId("surface")).toHaveAttribute("data-statements", "flood");
  await page.waitForFunction(() => typeof (window as any).__hazbot?.family?.tables === "function" && typeof (window as any).__hazbot?.cmm?.status === "function", undefined, { timeout: 300_000, polling: 500 });
  return sim;
}
async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: 30_000 });
  const b = (await l.boundingBox())!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await clickAsStudent(page, mark.x + mark.width / 2, rail.y + rail.height / 2);
}
async function pickStorm(page: Page, sim: FrameLocator, word: string): Promise<void> {
  await clickCentre(page, sim.locator('[data-testid="rain-duration-select"]'));
  await sim.getByRole("option", { name: word, exact: true }).click({ timeout: 30_000 });
  await expect(sim.getByRole("option")).toHaveCount(0, { timeout: 10_000 });
  await expect(sim.locator(".MuiBackdrop-root, .MuiPopover-root, .MuiMenu-root")).toHaveCount(0, { timeout: 10_000 });
}
const count = async (page: Page, name: string, reason?: string): Promise<number> =>
  (await record(page)).filter((e) => e.kind === "student-event" && e.name === name && (reason === undefined || e.data?.reason === reason)).length;
async function runToEnd(page: Page, sim: FrameLocator, storm: string, days: number): Promise<void> {
  const ended = await count(page, "SimulationEnded", "ByItself");
  if (ended > 0) await clickCentre(page, sim.locator('[data-testid="restart-button"]')).catch(() => undefined);
  await pickStorm(page, sim, storm);
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays), { timeout: 60_000 }).toBe(days);
  const before = await count(page, "SimulationStarted");
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(() => count(page, "SimulationStarted"), { timeout: 60_000, intervals: [200] }).toBe(before + 1);
  await expect.poll(() => count(page, "SimulationEnded", "ByItself"), { timeout: RUN_MS, intervals: [1000] }).toBe(ended + 1);
  await expect(page.getByTestId("saved-runs-save-run")).toBeVisible({ timeout: 60_000 });
  const saved = (await record(page)).filter((e) => e.kind === "saved").length;
  await page.getByTestId("saved-runs-save-run").click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: 60_000 }).toBe(saved + 1);
}
// The layout checks: the table clear of the graph panel; the panel and the table apart; both inside the viewport.
async function fits(page: Page, sim: FrameLocator, w: number, hgt: number, label: string): Promise<void> {
  const graph = (await sim.locator('[class*="app--sideContainer--"]').first().boundingBox())!;
  const table = tableBox((await tables(page)).find((t) => t !== null));
  const panel = (await page.getByTestId("cmm-panel").boundingBox())!;
  console.log(`CM1-NOTES ${label} graph ${JSON.stringify(graph)} table ${JSON.stringify(table)} panel ${JSON.stringify(panel)}`);
  expect(overlaps(table, graph), "the table covers the graph panel").toBe(false);
  expect(overlaps(table, panel), "the table and the panel overlap").toBe(false);
  expect(inside(table, w, hgt), "the table is inside the viewport").toBe(true);
  expect(inside(panel, w, hgt), "the panel is inside the viewport").toBe(true);
}

test("cmm=1 on a2p1 (1440 x 900): after two runs a sibling sets up its table with the counterclaim's sign words; the panel opens; a run that shows the counterpart gets reconsider, a reason concede; the table packs up; the record holds the turns", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 900_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, URL_ON);
  expect(await h<string[]>(page, "cmm.counterable")).toEqual(A2P1_COUNTERCLAIMS);
  // cmm=1 wins over prove=1: no PW1 card, no handle, no style.
  expect(await page.evaluate(() => (window as any).__hazbot.prove ?? null)).toBeNull();
  expect(await page.evaluate(() => document.getElementById("hazbot-prove-style"))).toBeNull();

  await slideTo(page, sim, "rain-intensity", "Heavy");
  await runToEnd(page, sim, "Long", 3);
  await runToEnd(page, sim, "Short", 1);
  const endAt = Date.now();

  // The posing (within 60 s of the end): PW1's mark, then changeMyMind by the chick with the sign words.
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.action.type === "changeMyMind"), { timeout: 60_000, intervals: [500] }).toBe(true);
  const rec = await record(page);
  const support = rec.filter((e) => e.kind === "support" && String(e.decisionKey).startsWith("R-prove:")).at(-1);
  expect(String(support.decisionKey)).toMatch(/^R-prove:\d+:ST-F-00[569]$/);
  const posing = rec.find((e) => e.kind === "statement" && e.response === null && e.supportSeq === support.seq);
  expect(A2P1_COUNTERCLAIMS).toContain(posing.statementId);
  expect(posing.presenter).toBe("activity");
  const cmm = rec.find((e) => e.kind === "action-dispatched" && e.action.type === "changeMyMind");
  expect(cmm.seq).toBeGreaterThan(posing.seq);
  expect(cmm.source).toBe("rules");
  expect(cmm.action).toMatchObject({ presenter: "sibling", sibling: "chick", idea: posing.statementId, entrance: "walkOn" });
  console.log(`CM1-NOTES posed ${posing.statementId} ${Date.now() - endAt} ms after the end; sign "${cmm.action.text}"`);

  // The table set up with the sign words; the panel opens with the claim and the opening move.
  await expect.poll(async () => (await tables(page))[0]?.phase ?? null, { timeout: 60_000, intervals: [500] }).toBe("done");
  expect((await tables(page))[0]).toMatchObject({ idea: posing.statementId, text: cmm.action.text, overflow: false });
  const panel = page.getByTestId("cmm-panel");
  await expect(panel).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("cmm-heading")).toHaveText("Change my mind");
  await expect(page.getByTestId("cmm-claim")).toHaveText(cmm.action.text);
  await expect(page.getByTestId("cmm-turn")).toHaveCount(1);
  await expect(page.getByTestId("cmm-turn").first()).toHaveAttribute("data-who", "chick");
  await expect(page.getByTestId("cmm-turn").first().getByTestId("cmm-words")).toHaveText(W.askForRun);
  await expect(page.getByTestId("prove-card")).toHaveCount(0);
  await fits(page, sim, 1440, 900, "1440x900");
  await page.screenshot({ path: new URL("01-a2p1-1440-table-and-panel.png", SHOTS).pathname });

  // A saved run that shows the counterpart, by the page's own reading: attach it and send.
  const readings = await h<any[]>(page, "cmm.readings");
  console.log(`CM1-NOTES readings ${JSON.stringify(readings.map((x) => [x.item, x.run, x.moments, x.shows]))}`);
  const showing = readings.find((x) => x.shows === true);
  expect(showing, "a saved run that shows evidence against the claim").toBeTruthy();
  await page.getByTestId("cmm-attach-open").click();
  await page.locator(`[data-testid="cmm-picker-check"][data-item="${showing.item}"]`).check();
  await page.getByTestId("cmm-picker-attach").click();
  await expect(page.getByTestId("cmm-attached-item")).toHaveCount(1);
  await page.getByTestId("cmm-send").click();
  await expect(page.getByTestId("cmm-turn").last().getByTestId("cmm-words")).toHaveText(W.reconsider);
  await page.screenshot({ path: new URL("02-a2p1-1440-reconsider.png", SHOTS).pathname, clip: { x: 1440 - 360, y: 0, width: 360, height: 900 } });

  // A written reason: concede; the reaction, the pack-up, the leave.
  await page.getByTestId("cmm-reason").fill("In my short-storm run the water stayed after the rain stopped.");
  await page.getByTestId("cmm-send").click();
  await expect(page.getByTestId("cmm-turn").last().getByTestId("cmm-words")).toHaveText(W.concede);
  await page.screenshot({ path: new URL("03-a2p1-1440-concede.png", SHOTS).pathname });
  await expect.poll(async () => (await tables(page)).every((t) => t === null), { timeout: 60_000, intervals: [500] }).toBe(true);
  await expect(panel).toHaveCount(0, { timeout: 60_000 });
  expect(await h<any>(page, "cmm.status")).toBeNull();
  await page.screenshot({ path: new URL("04-a2p1-1440-packed-up.png", SHOTS).pathname });

  // The record: the turns, the stance in PW1's shape, the actions.
  const after = await record(page);
  const turns = after.filter((e) => e.kind === "cmm-turn");
  console.log(`CM1-NOTES turns ${JSON.stringify(turns.map((t) => [t.seq, t.who, t.move, t.text, t.cited]))}`);
  expect(turns.map((t) => [t.who, t.move])).toEqual([
    ["chick", "ask-for-run"],
    ["student", null],
    ["chick", "reconsider"],
    ["student", null],
    ["chick", "concede"],
  ]);
  expect(turns.every((t) => t.posedSeq === posing.seq && t.statementId === posing.statementId)).toBe(true);
  expect(turns[1].cited).toEqual([showing.ref]);
  expect(turns[3].text).toBe("In my short-storm run the water stayed after the rain stopped.");
  const answer = after.find((e) => e.kind === "statement" && e.posedSeq === posing.seq);
  expect(answer).toMatchObject({ response: "disagree", evidence: [showing.ref], assistance: "prompted-content", supportSeq: support.seq });
  expect(after.find((e) => e.kind === "rationale" && e.stanceSeq === answer.seq)).toMatchObject({ question: "Your reason", text: turns[3].text });
  expect(after.find((e) => e.kind === "uptake" && e.supportSeq === support.seq)).toMatchObject({ outcome: "taken" });
  const actions = after.filter((e) => e.kind === "action-dispatched" && e.seq > turns[4].seq).map((e) => e.action);
  expect(actions).toEqual([
    { type: "siblingReact", sibling: "chick", emote: "react-positive" },
    { type: "familyLeave", siblings: ["chick"] },
  ]);
  expect(after.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(errors).toEqual([]);
});

test("cmm=1 at 1280 x 800: a session posed by the debug handle after one run; the table and the panel fit, apart, and the table clears the graph panel", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS / 2 + 300_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  const sim = await boot(page, URL_ON);
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await runToEnd(page, sim, "Short", 1);
  expect(await h<string | null>(page, "cmm.whyNot", "ST-F-009")).toBeNull();
  expect(await h<number | null>(page, "cmm.pose", "ST-F-009")).not.toBeNull();
  await expect.poll(async () => (await tables(page))[0]?.phase ?? null, { timeout: 60_000, intervals: [500] }).toBe("done");
  await expect(page.getByTestId("cmm-panel")).toBeVisible({ timeout: 30_000 });
  await fits(page, sim, 1280, 800, "1280x800");
  await page.screenshot({ path: new URL("05-a2p1-1280-table-and-panel.png", SHOTS).pathname });
  // Close: the chick packs up and leaves.
  await page.getByTestId("cmm-close").click();
  await expect(page.getByTestId("cmm-panel")).toHaveCount(0);
  await expect.poll(async () => (await tables(page)).every((t) => t === null), { timeout: 60_000, intervals: [500] }).toBe(true);
  const turns = (await record(page)).filter((e) => e.kind === "cmm-turn");
  expect(turns.map((t) => [t.who, t.move])).toEqual([
    ["chick", "ask-for-run"],
    ["student", "close"],
  ]);
});
