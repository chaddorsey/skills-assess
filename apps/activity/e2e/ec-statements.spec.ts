// Plan 023, unit EC9 (section 8 EC9; section 9 item 7; queue submission Q1): Evolution Readiness's statement card,
// raised by its situations row R-er-card (engine/external/er-situations-reader.ts; PROPOSED, so every URL carries
// drafts=1), on a1p1 (five-sunlight-one-plant), with the switches the common situations mount needs
// (claims, statements, facts, tiers, situations; features/engine.ts `floodSituationsMissing`).
//
// The student plants one seed in the top flower box (as er-boots.spec.ts does), presses Play, waits until the model's
// date passes 10 and presses Pause (the reader's run closes: best guess EC7-2). Then, within 60 s (the scheduler's
// 20 s quiet interval after the student's last act, and margin): exactly one `support` entry of source "rules" and
// intent compare or rival, then one posing `statement` whose statement is one of a1p1's (EVO_PROPOSED_STATEMENTS
// `pages`), and the card is on screen. Nothing before the Pause poses a statement.
//
// Plan 025, unit RP7 (K4: the evidence unit is the stop point). Was: Pause, THEN Reset, so the run COMPLETED by plan
// 022 ER3's lifecycle, which the live card required (plan 007 amendment 11; plan 023 BG43's workaround). The curriculum
// now sets `statementAcceptsStopPoint`, so the card is reached at the pause with the run still open, and its picker
// offers that run as far as the Stop (one `runPoint` choice, no completed run). The Reset press and its wait are
// removed; the card's choices are checked through `__hazbot.statement.card()` (`runs` empty, `points` the run's
// start).
import type { Frame, Page } from "@playwright/test";
import { EVO_PROPOSED_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/evolution-readiness/index.html";
const LOAD_MS = 180_000;
const URL_ON = "/?sim=evolution-readiness&page=a1p1&claims=1&statements=1&facts=1&tiers=1&situations=1&drafts=1";
const A1P1 = EVO_PROPOSED_STATEMENTS.filter((s) => (s.pages as readonly string[]).includes("a1p1")).map((s) => s.id);

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const erFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH));
  if (!f) throw new Error("Evolution Readiness frame not found");
  return f;
};
const eventSeq = async (page: Page, name: string): Promise<number | null> => (await record(page)).find((e) => e.kind === "student-event" && e.name === name)?.seq ?? null;

test.use({ viewport: { width: 1440, height: 900 } });

test("a1p1: a seed, Play, Pause: one rules support and one posing of an a1p1 statement within 60 s; none before the Pause", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL_ON);
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  const frame = erFrame(page);
  await frame.waitForFunction(() => Boolean((window as any).model?.env), null, { timeout: LOAD_MS });
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.floodChooser?.reader ?? null), { timeout: 30_000 }).toBe("evolution-readiness");

  // One seed in the top flower box (sunlight-flowerboxes leaves x 95..540, y 60..105 open), in the model's coordinates.
  await sim.locator('[data-testid="add-seeds"]').click();
  const canvas = sim.locator("#environment canvas").first();
  const box = (await canvas.boundingBox())!;
  const width = await frame.evaluate(() => (window as any).model.env.width as number);
  const s = box.width / width;
  await canvas.click({ position: { x: 320 * s, y: 82 * s } });
  await expect.poll(() => eventSeq(page, "OrganismsAdded"), { timeout: 30_000 }).not.toBeNull();

  await sim.locator('[data-testid="play"]').click();
  await expect.poll(() => eventSeq(page, "ModelStarted"), { timeout: 30_000 }).not.toBeNull();
  await expect.poll(() => frame.evaluate(() => (window as any).model.env.date as number), { timeout: 60_000 }).toBeGreaterThan(10);
  await sim.locator('[data-testid="pause"]').click();
  await expect.poll(() => eventSeq(page, "ModelStopped"), { timeout: 30_000 }).not.toBeNull();
  const pauseSeq = (await eventSeq(page, "ModelStopped"))!;
  // Plan 025, unit RP7: no Reset press (was: a click on [data-testid="reset"], then a poll until ModelReset was logged).

  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response === null).length, { timeout: 60_000, intervals: [500] }).toBe(1);
  const rec = await record(page);
  const supports = rec.filter((e) => e.kind === "support" && e.source === "rules");
  expect(supports).toHaveLength(1);
  expect(["compare", "rival"]).toContain(supports[0].intent);
  const posed = rec.filter((e) => e.kind === "statement" && e.response === null);
  expect(posed[0].seq).toBeGreaterThan(pauseSeq);
  expect(A1P1).toContain(posed[0].statementId);
  expect(posed[0].supportSeq).toBe(supports[0].seq);
  await expect(page.getByTestId("statement-card")).toBeVisible();
  // Plan 025, unit RP7: the run is open (no ModelReset), and the card's picker offers it as far as the Stop only.
  expect(rec.some((e) => e.kind === "student-event" && e.name === "ModelReset")).toBe(false);
  const startedSeq = (await eventSeq(page, "ModelStarted"))!;
  const shown = await page.evaluate(() => (window as any).__hazbot.statement.card());
  expect(shown.runs).toEqual([]);
  expect(shown.points).toEqual([startedSeq]);
  console.log("EC9-STATEMENTS", JSON.stringify({ statement: posed[0].statementId, decisions: await page.evaluate(() => (window as any).__hazbot.floodChooser.decisions()) }));
  expect(rec.filter((e) => e.kind === "student-event" && e.actor === "hazbot")).toEqual([]);
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});
