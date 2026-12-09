// Plan 021, unit T2: the authored script `change-my-mind-demo` drives the table set-up on wildfire
// (`/?family=1&script=change-my-mind-demo`, 1280 x 800). The script dispatches one `changeMyMind`
// (the chick, statement ST-W-026 in its approved sign words) through the single gate as source
// `script`; the chick walks on, sets up the table and perches (about seven seconds). The test waits
// for the set-up to be done (`__hazbot.family.tables()`), then asserts:
//  - the record holds `action-dispatched` for changeMyMind, presenter `sibling`, source `script`, and
//    nothing was rejected; the table's origin is that entry's seq;
//  - the script parsed with no errors;
//  - the table sign's rectangle is on screen (wholly inside the viewport), laid out without overflow;
//  - the debug handle's custom message (`changeMyMind(sibling, { text })`) replaces the table: a
//    second action-dispatched with a fresh `idea-<n>`, completed.
// Plan 021 amendment 1: a second test runs `change-my-mind-in-place` (`familyEnter` the rabbit, then
// `changeMyMind` with entrance `inPlace`): the set-up completes where the rabbit stands, the record holds
// both actions, and the debug handle's `inPlace` for a sibling off the stage is refused.
// One page load per test; waits on conditions, polled at 500 ms.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const WORDS = "A bigger fire is always a hotter fire.";
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const tables = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.family.tables());
const POLL = { intervals: [500], timeout: 120_000 };

test("T2: change-my-mind-demo sets up the chick's table through the gate, and the record holds it", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?family=1&script=change-my-mind-demo", { waitUntil: "commit" });
  await page.waitForFunction(() => typeof (window as any).__hazbot?.script === "function", undefined, { timeout: 300_000, polling: 500 });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => typeof (window as any).__hazbot?.family?.tables === "function", undefined, { timeout: 300_000, polling: 500 });

  // The script parsed and runs (`running` stays true once a script is mounted: features/script.ts keeps its run).
  expect(await page.evaluate(() => (window as any).__hazbot.script())).toEqual({ name: "change-my-mind-demo", running: true, errors: [] });
  // The set-up completes: the chick's table is done (perched).
  await expect.poll(async () => (await tables(page))[0]?.phase ?? null, POLL).toBe("done");

  const entries = await record(page);
  const dispatched = entries.filter((e) => e.kind === "action-dispatched");
  expect(dispatched.map((e) => [e.source, e.action])).toEqual([
    ["script", { type: "changeMyMind", presenter: "sibling", sibling: "chick", idea: "ST-W-026", text: WORDS, entrance: "walkOn" }],
  ]);
  expect(entries.filter((e) => e.kind === "action-rejected")).toEqual([]);

  const [chick, crocodile, rabbit] = await tables(page);
  expect(crocodile).toBeNull();
  expect(rabbit).toBeNull();
  expect(chick).toMatchObject({ phase: "done", idea: "ST-W-026", seq: dispatched[0].seq, text: WORDS, overflow: false });
  expect(chick.px).toBeGreaterThanOrEqual(14);
  // The table sign is on screen, wholly inside the 1280 x 800 viewport.
  const sign = chick.rects.sign;
  expect(sign).not.toBeNull();
  expect(sign.w).toBeGreaterThan(0);
  expect(sign.h).toBeGreaterThan(0);
  expect(sign.x).toBeGreaterThanOrEqual(0);
  expect(sign.y).toBeGreaterThanOrEqual(0);
  expect(sign.x + sign.w).toBeLessThanOrEqual(1280);
  expect(sign.y + sign.h).toBeLessThanOrEqual(800);
  // The chick is on stage, holding no sign of its own; its stand-aside entry is the table set-up.
  expect(await page.evaluate(() => (window as any).__hazbot.family.offstage())).toEqual([false, true, true]);
  console.log(`T2 table at 1280x800: ${JSON.stringify(chick)}`);

  // The debug handle: a custom message replaces the table (a fresh free idea), through the gate as source script.
  const custom = await page.evaluate(() => (window as any).__hazbot.family.changeMyMind("chick", { text: "Wind beats slope" }, { wait: true }));
  expect(custom).toMatchObject({ ok: true });
  await expect.poll(async () => (await tables(page))[0]?.phase ?? null, POLL).toBe("done");
  const after = (await record(page)).filter((e) => e.kind === "action-dispatched");
  expect(after).toHaveLength(2);
  expect(after[1]).toMatchObject({ source: "script", action: { type: "changeMyMind", presenter: "sibling", sibling: "chick", text: "Wind beats slope", entrance: "walkOn" } });
  expect(after[1].action.idea).toMatch(/^idea-\d+$/);
  expect((await tables(page))[0]).toMatchObject({ idea: after[1].action.idea, seq: after[1].seq, text: "Wind beats slope" });
  expect(errors).toEqual([]);
});

test("T2 (amendment 1): change-my-mind-in-place enters the rabbit, then sets its table up where it stands", async ({ page }) => {
  const IN_PLACE_WORDS = "Some kinds of vegetation cannot burn at all.";
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?family=1&script=change-my-mind-in-place", { waitUntil: "commit" });
  await page.waitForFunction(() => typeof (window as any).__hazbot?.script === "function", undefined, { timeout: 300_000, polling: 500 });
  expect(await page.evaluate(() => (window as any).__hazbot.script())).toEqual({ name: "change-my-mind-in-place", running: true, errors: [] });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => typeof (window as any).__hazbot?.family?.tables === "function", undefined, { timeout: 300_000, polling: 500 });

  await expect.poll(async () => (await tables(page))[2]?.phase ?? null, POLL).toBe("done");
  const entries = await record(page);
  const dispatched = entries.filter((e) => e.kind === "action-dispatched");
  expect(dispatched.map((e) => [e.source, e.action])).toEqual([
    ["script", { type: "familyEnter", siblings: ["rabbit"] }],
    ["script", { type: "changeMyMind", presenter: "sibling", sibling: "rabbit", idea: "ST-W-018", text: IN_PLACE_WORDS, entrance: "inPlace" }],
  ]);
  expect(entries.filter((e) => e.kind === "action-rejected")).toEqual([]);
  const rabbit = (await tables(page))[2];
  expect(rabbit).toMatchObject({ phase: "done", idea: "ST-W-018", seq: dispatched[1].seq, text: IN_PLACE_WORDS, overflow: false });
  const sign = rabbit.rects.sign;
  expect(sign).not.toBeNull();
  expect(sign.x).toBeGreaterThanOrEqual(0);
  expect(sign.y).toBeGreaterThanOrEqual(0);
  expect(sign.x + sign.w).toBeLessThanOrEqual(1280);
  expect(sign.y + sign.h).toBeLessThanOrEqual(800);
  expect(await page.evaluate(() => (window as any).__hazbot.family.offstage())).toEqual([true, true, false]);
  console.log(`T2 in-place table at 1280x800: ${JSON.stringify(rabbit)}`);

  // inPlace for a sibling off the stage is refused at the gate, and recorded so.
  const refused = await page.evaluate(() => (window as any).__hazbot.family.changeMyMind("crocodile", { text: "Slope wins", entrance: "inPlace" }));
  expect(refused).toMatchObject({ ok: false, code: "refused", reason: "crocodile is not on the stage" });
  const rejected = (await record(page)).filter((e) => e.kind === "action-rejected");
  expect(rejected).toHaveLength(1);
  expect(rejected[0]).toMatchObject({ source: "script", code: "refused", action: { type: "changeMyMind", sibling: "crocodile", entrance: "inPlace" } });
  expect(errors).toEqual([]);
});
