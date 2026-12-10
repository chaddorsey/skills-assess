// Plan 020, unit CG2 (docs/completion/020-CG2.md; CG1's best guess CG-01 on
// docs/pedagogy/review/flood-claim-gaps-2026-12-09.md): ST-F-033 ("A flood can affect people whose buildings stay dry,
// by cutting off the roads they need.") is a mechanism claim record whose within-run reveal holds heavy rain, a long
// storm, a high starting water level, the present map and no levees (seenEnough B: past the peak, still flooded).
//
// The test plays a3p4's own path as the page's text gives it (PAGES.md 1217: "Set the Amount of Rain to heavy, the
// Storm Duration to long, and the Starting Water Level to high. Run the model"): the page boots as the owner sees it
// (`defaults=on`), on the present map; one run of heavy / long / high, paused past the rain's stop hour + 18 h, then
// 25 s idle (the scheduler's 20 s quiet interval). ST-F-033's card must be posed: a statement entry for ST-F-033 with
// no response, and the card on screen carrying its id and the statement table's words. Before CG2 this path posed
// nothing (tools/audit/paths-offline.audit.ts, fresh:a3p4:intended: ST-F-042 refused, not one of a3p4's statements).
//
// The spec plays the student only (tools/e2e/pointer.ts clickAsStudent). The picture goes to the test's own output
// directory, never to docs/.
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { FLOOD_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 600_000;
const LONG_STOP_HOUR = 96;
const WORDS = FLOOD_STATEMENTS.find((s) => s.id === "ST-F-033")!.words;

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target?.[p];
    const fnv = target?.[path.at(-1)!];
    return typeof fnv === "function" ? fnv(...(a as unknown[])) : null;
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const count = async (page: Page, name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;
const floodFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH));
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
const posedIds = async (page: Page): Promise<string[]> => (await record(page)).filter((e) => e.kind === "statement" && e.response === null).map((e) => e.statementId);
const decisions = async (page: Page): Promise<any[]> =>
  ((await h<any[]>(page, "floodChooser.decisions")) ?? []).map((d) => ({ row: d.row ?? d.candidate?.row, claim: d.claim ?? d.candidate?.claim ?? null, outcome: d.outcome ?? d.status ?? null, why: d.why ?? d.reason ?? null }));
const note = (type: string, value: unknown) => test.info().annotations.push({ type, description: JSON.stringify(value) });

test.use({ viewport: { width: 1440, height: 900 } });

test("cg2 a3p4: the page's own run (heavy / long / high, present) poses ST-F-033's card", async ({ page }) => {
  test.setTimeout(LOAD_MS + 1_800_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=flooding-model&page=a3p4&defaults=on");
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  // Plan 024 unit AP4's sweep (named edit; found in queue ap4, not caused by AP4): context=1 has been in flood's profile
  // since plan 020 CX2, so a3p4's deck is up on entry for a fresh record and intercepts the bar's clicks. Dismissed with
  // Start Exploring, as pa2-pages.spec.ts and pa0-path-audit.spec.ts do. Was: no dismissal.
  {
    const deck = page.getByTestId("context");
    if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
      await page.getByTestId("context-start").click();
      await expect(deck).toHaveCount(0);
    }
  }
  expect(await page.evaluate(() => (window as any).__hazbot.situationsRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.floodChooserRefused ?? null)).toBeNull();
  expect(await floodFrame(page).evaluate(() => (window as any).stores.simulation.config.timePeriod)).toBe("present");

  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(page, sim, "Long");
  await slideTo(page, sim, "starting-water-level", "High");
  const started = await count(page, "SimulationStarted");
  await clickCentre(page, start);
  await expect.poll(() => count(page, "SimulationStarted"), { timeout: 60_000, intervals: [250] }).toBe(started + 1);
  const run = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1)!.data;
  note("run started", run);
  expect(run).toMatchObject({ activeTimePeriod: "present", rainIntensity: "heavy", startingWaterLevel: "high", stormDuration: 3 });
  expect(run.levees ?? []).toEqual([]);
  // Nothing of ST-F-033 is posed while the run runs (a card is never posed mid-run).
  expect(await posedIds(page)).not.toContain("ST-F-033");

  await floodFrame(page).waitForFunction((hr) => (window as any).stores.simulation.timeInHours >= hr, LONG_STOP_HOUR + 18, { polling: 250, timeout: 1_500_000 });
  const stopped = await count(page, "SimulationStopped");
  await clickCentre(page, start);
  await expect.poll(() => count(page, "SimulationStopped"), { timeout: 30_000, intervals: [100] }).toBe(stopped + 1);
  await page.waitForTimeout(25_000);

  await expect.poll(() => posedIds(page), { timeout: 60_000, intervals: [1000] }).toContain("ST-F-033");
  const card = page.locator('[data-testid="statement-card"][data-statement="ST-F-033"]');
  await expect(card).toBeVisible({ timeout: 30_000 });
  await expect(card.getByTestId("statement-card-text")).toHaveText(WORDS);
  note("posed", await posedIds(page));
  note("decisions", await decisions(page));
  note("page errors", errors);
  await page.screenshot({ path: test.info().outputPath("cg2-a3p4-st-f-033-card.png") });
  expect((await decisions(page)).some((d) => d.claim === "ST-F-033" && d.row === "R-card" && /deliver/.test(String(d.outcome)))).toBe(true);
});
