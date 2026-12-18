// Plan 033, unit G4 (docs/completion/033-G4.md): guidance on the real page, on Wildfire and on Flood (1280 x 800).
//  - With `guidance=shadow&inspect=1` the read-only guidance panel exists, says the session cannot deliver, replays a
//    synthetic investigation in the browser with the same code the unit tests run, and the live coordinator is
//    attached. On Flood a real run is started: the journal gains rows, every decision in it is passive and a wait,
//    nothing is reserved, and nothing but the student's own events is in the native record.
//  - With no `guidance` parameter no element carries a `data-guidance` attribute and the debug handle has no
//    guidance entry.
// Pictures for the owner are written to docs/completion/033-G4-shots/.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const SHOTS = "../../docs/completion/033-G4-shots";
const LOAD_MS = 600_000;
const POLL = { intervals: [500], timeout: 120_000 };
const status = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.guidance?.status() ?? null);
const journal = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.guidance.journal());
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());

async function open(page: Page, url: string, control: string): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(url, { waitUntil: "commit" });
  await expect(page.frameLocator(SIM).locator(`[data-testid="${control}"]`)).toBeVisible({ timeout: LOAD_MS });
}
const guidanceReady = (page: Page) => page.waitForFunction(() => typeof (window as any).__hazbot?.guidance?.status === "function", undefined, { timeout: 300_000, polling: 500 });

test("Wildfire: the guidance panel in shadow; a synthetic A2P3 investigation replayed in the browser", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await open(page, "/?page=a2p3&guidance=shadow&inspect=1&guidance-goal=causal:drought&guidance-replay=wildfire-a2p3-base", "start-button");
  await guidanceReady(page);
  const panel = page.locator('[data-guidance="panel"]');
  await expect(panel).toHaveCount(1);
  await expect(panel).toContainText("delivery off (nothing is shown to the learner)");
  expect(await status(page)).toMatchObject({ mode: "shadow", delivery: false, coordinated: true, reservations: 0, problem: null });
  // The replay, run in the page by the application's own modules.
  const trace = page.locator('[data-guidance="replay-trace"]');
  await expect(trace).toBeVisible({ timeout: 60_000 });
  await expect(trace).toContainText("decision      pick:glance-graph-tab");
  await expect(trace).toContainText("ACTIONS DISPATCHED 0");
  await expect(trace).toContainText("reserved; planned only (this session cannot deliver)");
  await page.screenshot({ path: `${SHOTS}/wildfire-replay-base.png` });
  // Another variant, chosen in the panel: a reason to stay quiet.
  await page.locator('[data-guidance="replay-select"]').selectOption("wildfire-a2p3-goal-uncertain");
  await expect(trace).toContainText("decision      wait:goal-uncertain");
  await page.locator('[data-guidance="replay-select"]').selectOption("wildfire-a2p3-new-run");
  await expect(trace).toContainText("decision      cancel:new-run");
  await page.screenshot({ path: `${SHOTS}/wildfire-replay-new-run.png` });
  // Nothing of guidance is in the native record, and no action was dispatched by it.
  const entries = await record(page);
  expect(entries.filter((e) => e.kind === "action-dispatched" && e.source === "model")).toEqual([]);
  expect(JSON.stringify(entries)).not.toContain("interaction.v1");
  expect(errors).toEqual([]);
});

test("Flood: the guidance panel in shadow; a real run started; every live decision is a passive wait", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await open(page, "/?sim=flooding-model&page=a2p1&guidance=shadow&inspect=1&guidance-replay=flood-storyboard-synthesize", "start-stop-button");
  await guidanceReady(page);
  const panel = page.locator('[data-guidance="panel"]');
  await expect(panel).toHaveCount(1);
  expect(await status(page)).toMatchObject({ mode: "shadow", delivery: false, coordinated: true });
  const trace = page.locator('[data-guidance="replay-trace"]');
  await expect(trace).toContainText("decision      pick:invite-frame-comparison", { timeout: 60_000 });
  await page.locator('[data-guidance="replay-select"]').selectOption("flood-storyboard-drawer-only");
  await expect(trace).toContainText("decision      wait:drawer-only");
  await page.locator('[data-guidance="replay-select"]').selectOption("flood-storyboard-claim-revised");
  await expect(trace).toContainText("decision      cancel:claim-revised");
  // A real run: the student presses Start. The coordinator reads the record and, rightly, stays quiet.
  await page.frameLocator(SIM).locator('[data-testid="start-stop-button"]').click();
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationStarted"), POLL).toBe(true);
  await expect.poll(async () => (await journal(page)).filter((r) => r.payload.type === "decision").length, POLL).toBeGreaterThan(0);
  const rows = await journal(page);
  const decisions = rows.filter((r) => r.payload.type === "decision");
  for (const d of decisions) {
    expect(d.payload.passive).toBe(true);
    expect(d.payload.code).toMatch(/^wait:/);
  }
  expect(rows.filter((r) => r.payload.type === "reservation" || r.payload.type === "delivery" && String(r.opportunityId).startsWith("opp-"))).toEqual([]);
  expect((await status(page)).reservations).toBe(0);
  await expect(page.locator('[data-guidance="opportunity"]').first()).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/flood-live-silence.png` });
  expect(errors).toEqual([]);
});

test("without a guidance parameter nothing of guidance exists, on either simulation", async ({ page }) => {
  for (const [url, control] of [["/?page=a2p3&inspect=1", "start-button"], ["/?sim=flooding-model&page=a2p1", "start-stop-button"]] as const) {
    await open(page, url, control);
    await page.waitForFunction(() => typeof (window as any).__hazbot?.record === "function", undefined, { timeout: 300_000, polling: 500 });
    expect(await page.locator("[data-guidance]").count()).toBe(0);
    expect(await page.evaluate(() => (window as any).__hazbot.guidance === undefined && (window as any).__hazbot.guidanceRefused === undefined)).toBe(true);
  }
  // An unknown mode mounts nothing either, and says why.
  await open(page, "/?page=a2p3&guidance=live", "start-button");
  await page.waitForFunction(() => typeof (window as any).__hazbot?.record === "function", undefined, { timeout: 300_000, polling: 500 });
  expect(await page.locator("[data-guidance]").count()).toBe(0);
  expect(await page.evaluate(() => (window as any).__hazbot.guidanceRefused)).toContain("not a known mode");
});
