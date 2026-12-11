// Plan 020, unit PA4 (docs/completion/020-PA4.md; the owner's answer of 2026-12-08, "1) agree", on the PA0 path
// audit's browser finding 1): in the real page as the owner opens it (`defaults=on`), a card posed at a pause past the
// peak (D8) lets the student cite THAT run. Before PA4 its citation step said "No run has finished yet, so there is no
// run to point to" (tools/audit/out/shots/flood-continuing-a1p7-a3p4-a1p7.png in the pa0 worktree).
//
// A real run on a1p7 at the page's own settings (heavy rain, long storm, medium water; PAGES.md 383), driven by the
// simulation's own controls as a student's hand (tools/e2e/pointer.ts), paused past the rain's stop hour + 18 h, then
// up to 90 s for the situations' card (20 s quiet interval). Then: the picker offers the paused run, labelled with the
// approved W15-stopped row, and citing it writes one answer whose evidence is that run's `runPoint`. Then Restart cuts
// the run, and an open card's entry reads W15-ended-early. Pictures go to docs/completion/020-PA4-shots/.
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FLOOD_FRAME = "/sim/flooding-model/index.html";
const LOAD_MS = 900_000;
const SHOTS = new URL("../../../docs/completion/020-PA4-shots/", import.meta.url);
const PAUSE_AT = 96 + 18; // a long storm's rain stops at hour 96

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const count = async (page: Page, name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;
const floodFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FLOOD_FRAME));
  if (!f) throw new Error("flood frame not found");
  return f;
};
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
  await clickCentre(page, sim.getByRole("option", { name: word, exact: true }));
  await expect(sim.getByRole("option")).toHaveCount(0);
  await expect(sim.locator(".MuiBackdrop-root, .MuiPopover-root, .MuiMenu-root")).toHaveCount(0, { timeout: 10_000 });
}
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(name, SHOTS).pathname });
};

test.use({ viewport: { width: 1440, height: 900 } });

test("pa4: a card posed at a pause past the peak lets the student cite that run", async ({ page }) => {
  test.setTimeout(2 * 3_600_000);
  page.setDefaultTimeout(180_000);
  // Plan 028, unit OG (named edit; was "...&page=a1p7&defaults=on"): `opening=0`, the explicit off value (since OG the
  // opening shows by default on a1p7, plan 028 section 10; this spec is about the picker).
  await page.goto("/?sim=flooding-model&page=a1p7&defaults=on&opening=0");
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  // Plan 024 unit AP4's sweep (named edit; not caused by AP4): context=1 has been in flood's profile since plan 020 CX2,
  // so a1p7's deck is up on entry for a fresh record and covers the bar. Dismissed with Start Exploring, as
  // pa2-pages.spec.ts does. With tour=1 (plan 024, round 4, FR-tour) the a1p7 tour then plays; the student's first act
  // below stops it, as any student act does. Was: no dismissal.
  {
    const deck = page.getByTestId("context");
    if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
      await page.getByTestId("context-start").click();
      await expect(deck).toHaveCount(0);
    }
  }

  // a1p7's run: heavy, long, medium (PAGES.md 383).
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(page, sim, "Long");
  await slideTo(page, sim, "starting-water-level", "Med");
  await clickCentre(page, start);
  await expect.poll(() => count(page, "SimulationStarted"), { timeout: 60_000, intervals: [250] }).toBe(1);
  const t0 = Date.now();
  for (;;) {
    const hour = await floodFrame(page).evaluate(() => (window as any).stores.simulation.timeInHours as number);
    if (hour >= PAUSE_AT) break;
    if (Date.now() - t0 > 1_800_000) throw new Error(`the run did not reach hour ${PAUSE_AT} in 30 min (hour ${hour})`);
    await page.waitForTimeout(Math.min(30_000, Math.max(250, ((PAUSE_AT - hour) / Math.max(hour, 1)) * (Date.now() - t0))));
  }
  await clickCentre(page, start);
  await expect.poll(() => count(page, "SimulationStopped"), { timeout: 30_000, intervals: [100] }).toBe(1);
  // The run is paused past the peak, not completed.
  expect(await count(page, "SimulationEnded")).toBe(0);

  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible({ timeout: 90_000 });
  const rec = await record(page);
  const startedSeq = rec.find((e) => e.kind === "student-event" && e.name === "SimulationStarted").seq;
  const stopSeq = rec.find((e) => e.kind === "student-event" && e.name === "SimulationStopped").seq;
  // Not the old dead end.
  await expect(page.getByTestId("statement-no-run")).toBeHidden();
  await expect(page.getByTestId("statement-agree")).toBeEnabled();
  await shot(page, "01-card-at-pause.png");

  await page.getByTestId("statement-agree").click();
  const picker = card.getByRole("combobox", { name: "Which run is your evidence?" });
  await expect(picker).toBeVisible();
  const opts = await picker.locator("option").evaluateAll((os) => os.map((o) => [(o as HTMLOptionElement).value, o.textContent ?? ""]));
  const point = opts.find(([v]) => v === `point:${startedSeq}`);
  expect(point, JSON.stringify(opts)).toBeDefined();
  expect(point![1]).toMatch(/^Run 1, stopped at day \d+(\.\d)? of 14: rain heavy, storm 3 days, starting water level medium, time period past, levees at start 0$/);
  await picker.selectOption(`point:${startedSeq}`);
  // PA4 follow-up (styling): the chosen run's whole label, wrapped, under the closed select.
  await expect(card.getByTestId("statement-run-chosen")).toHaveText(point![1]!);
  await shot(page, "02-picker-offers-the-paused-run.png");
  await page.getByTestId("statement-use-run").click();

  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response !== null).length, { timeout: 15_000 }).toBe(1);
  const answer = (await record(page)).find((e) => e.kind === "statement" && e.response !== null);
  expect(answer.response).toBe("agree");
  expect(answer.evidence).toEqual([{ kind: "runPoint", startedSeq, atSeq: stopSeq }]);

  // Restart cuts the run: the card's entry now reads "ended at day …".
  await clickCentre(page, sim.locator('[data-testid="restart-button"]'));
  await expect.poll(() => count(page, "SimulationRestarted"), { timeout: 30_000, intervals: [100] }).toBe(1);
  const view = await page.evaluate(() => (window as any).__hazbot.statement?.card?.() ?? null);
  if (view !== null && view.posedSeq === answer.posedSeq) {
    expect(view.points).toEqual([startedSeq]);
    const text = await page.locator(`[data-testid="statement-run"] option[value="point:${startedSeq}"]`).first().textContent();
    expect(text).toMatch(/^Run 1, ended at day \d+(\.\d)? of 14: /);
  }
  await shot(page, "03-after-restart.png");
});
