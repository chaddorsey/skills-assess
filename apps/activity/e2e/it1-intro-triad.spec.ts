// Plan 029, units U7 and U8 (docs/plans/2026-12-10-029-intro-triads-investigation.md B3, B4; docs/completion/029-U1-U8.md):
// the intro sequence on flood's first model page, a1p7, in a browser. WRITTEN, NOT RUN (no browser slot in round 1 or
// round 2; the jsdom twin, src/features/intro-sequence-walk.test.ts, passes). A later browser unit runs it and records
// the result; until then nothing here is verified, and the option label "Short" of the storm-length menu and the
// timings below are assumptions taken from cg2-route8.spec.ts.
//
// Plan 029 round 2 (docs/completion/029-R2.md), updated by reasoning, not run:
//  - IF-1, IF-2 and IF-3 are WITHDRAWN (not achievable, rule IT13; IF-2 and IF-3 also past the intro scope), and the
//    search found NO achievable row among the approved statements on a1p7 or a2p1, so flood's K18 member is empty and
//    intro=1 is REFUSED on flood. The first test pins that refusal (it can pass today).
//  - The walk is kept as test.fixme: it needs an approved, achievable a1p7 row, which needs an owner decision
//    (docs/completion/029-R2-rows.json: R2-Q1, lifting G3's short-storm hold on ST-F-009 and ST-F-032, would make the
//    near row ST-F-002 / ST-F-009 / ST-F-032 achievable at a1p7's own run; or new statements). ROW below is that near
//    row, as the walk would read it; under it, ONE run (a1p7's run: heavy, LONG storm, medium water) shows all three,
//    so the walk's two runs are both long storms. Replace ROW by the row the owner approves and remove .fixme.
//  - The scope: a page past the first two model pages (a2p6 here, flood's third) shows nothing of the sequence even
//    with intro=1 (pinned in jsdom by src/engine/external/flood-intro-r2.test.ts, "on page 3 and later ...").
// Pictures to docs/completion/029-IT1-shots/.
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 600_000;
const RUN_MS = 1_800_000;
// The near row (NOT authored; see the header): replace with the approved row.
const ROW = { id: "IF-4", signs: ["ST-F-002", "ST-F-009", "ST-F-032"], pick: 2 };
const SHOTS = new URL("../../../docs/completion/029-IT1-shots/", import.meta.url);

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target?.[p];
    const fnv = target?.[path.at(-1)!];
    return typeof fnv === "function" ? fnv(...(a as unknown[])) : null;
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const events = async (page: Page, name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const decisions = async (page: Page): Promise<string[]> => ((await h<any[]>(page, "floodChooser.decisions")) ?? []).map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const showSigns = async (page: Page): Promise<string[][]> =>
  (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").map((e) => e.action.signs.map((s: any) => s.idea));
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
// A whole run to its natural end; its start entry.
async function runToEnd(page: Page, sim: FrameLocator, storm: string): Promise<any> {
  const restart = sim.locator('[data-testid="restart-button"]');
  if ((await events(page, "SimulationStarted")).length > 0) await clickCentre(page, restart);
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(page, sim, storm);
  const before = (await events(page, "SimulationStarted")).length;
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(async () => (await events(page, "SimulationStarted")).length, { timeout: 60_000 }).toBe(before + 1);
  const start = (await events(page, "SimulationStarted")).at(-1)!;
  await expect.poll(async () => (await events(page, "SimulationEnded")).some((e) => e.seq > start.seq && e.data?.reason === "ByItself"), { timeout: RUN_MS, intervals: [2000] }).toBe(true);
  return start;
}

test.use({ viewport: { width: 1440, height: 900 } });

// Round 2: every flood intro row is withdrawn, so intro=1 is refused on flood, with its reason, on the first page and on
// a page past the scope alike; nothing of the sequence is mounted.
for (const p of ["a1p7", "a2p6"]) {
  test(`it1 ${p}: intro=1 is refused on flood (no intro triad is authored after round 2)`, async ({ page }) => {
    test.setTimeout(LOAD_MS + 60_000);
    await page.goto(`/?sim=flooding-model&page=${p}&defaults=on&intro=1&drafts=1`);
    await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
    expect(await page.evaluate(() => (window as any).__hazbot.introRefused ?? null)).toBe("intro=1 is refused: the curriculum has no intro triads (K18) or no page list (K12, K1)");
    expect(await page.evaluate(() => (window as any).__hazbot.intro ?? null)).toBeNull();
  });
}

test.fixme("it1 a1p7: runs, the save point, a save, then ONE intro triad chosen by the saved run (needs an approved achievable row: R2-Q1)", async ({ page }) => {
  test.setTimeout(LOAD_MS + 2 * RUN_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=flooding-model&page=a1p7&defaults=on&intro=1&drafts=1");
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  const deck = page.getByTestId("context");
  if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
    await page.getByTestId("context-start").click();
    await expect(deck).toHaveCount(0);
  }
  expect(await page.evaluate(() => (window as any).__hazbot.introRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.intro?.rows ?? null)).toEqual([ROW.id]);

  // 1. Run 1 (long storm): R-intro-runs is decided (delivered, or suppressed by the run's budget).
  await runToEnd(page, sim, "Long");
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-intro-runs:\d+ (delivered|suppressed)/.test(d)), { timeout: 120_000, intervals: [1000] }).toBe(true);

  // 2. Run 2 (a1p7's run again, a long storm; under R2-Q1 it shows ST-F-032, the row's true sign): R-intro-save raised,
  // pointing at page:save-run.
  const run2 = await runToEnd(page, sim, "Long");
  // 3. The student saves run 2 at once.
  const save = page.getByTestId("saved-runs-save-run");
  await expect(save).toBeEnabled({ timeout: 60_000 });
  await clickCentre(page, save);
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "saved" && e.startedSeq === run2.seq), { timeout: 60_000 }).toBe(true);
  const saved = (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === run2.seq)!;
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-intro-save:\d+ suppressed: did it unaided first \(a save\)$/.test(d)), { timeout: 60_000 }).toBe(true);

  // 4. The quiet moment: ONE showSigns with the row's ideas; its support names the saved item.
  await expect.poll(() => showSigns(page), { timeout: 120_000, intervals: [1000] }).toEqual([ROW.signs]);
  const support = (await record(page)).find((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))!;
  expect(support.decisionKey).toBe(`intro:${ROW.id}:${saved.item}`);
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: new URL("01-intro-signs.png", SHOTS).pathname });

  // The pick of the row's true sign (ST-F-032, sign 3) opens its card; nothing judges the reply (no verdict).
  await page.waitForFunction((i) => !!(window as any).__hazbot.family.hitAreas()?.[i], ROW.pick, { timeout: 120_000 });
  const centre = await page.evaluate((i) => {
    const r = (window as any).__hazbot.family.hitAreas()[i];
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }, ROW.pick);
  await page.mouse.click(centre.x, centre.y);
  await expect(page.getByTestId("statement-card")).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: new URL("02-intro-card.png", SHOTS).pathname });
  expect((await record(page)).filter((e) => e.kind === "statement" && e.response === null).at(-1)).toMatchObject({ statementId: "ST-F-032", supportSeq: support.seq });
  expect(errors).toEqual([]);
});
