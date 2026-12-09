// Plan 019, unit G6 (the owner's "yes, build the researcher dashboard; teachers and researchers only",
// docs/completion/REVIEW-GUIDE-2026-12-08.md; docs/completion/019-G6.md): the live researcher dashboard in a second tab.
//
// One browser context (so one origin's localStorage, as the owner's two tabs): tab 1 is the activity, flood's a1p7 with
// no switches; tab 2 is /dashboard.html?sim=flooding-model. The test plays the student in tab 1 only: Start, Pause
// (Start/Stop again), Start again, and the run left to end by itself. Tab 2 is only read:
//  - before the run: a1p7 among the pages, 0 completed runs, no run open;
//  - after the pause: the item `paused-a-run-midway` appears, naming the run's start and the pause by their seqs
//    (read from the activity's own record), and a run is open;
//  - after the natural end: 1 completed run, no run open.
// Then a wildfire page (a2p3 with engine=causal) is loaded in tab 3, and tab 2 is pointed at ?sim=wildfire-model: a2p3
// among the pages and the causal policy's eight rows.
// Every request each activity tab made is kept (Playwright's request event): none is for the dashboard or for any
// reporting module, and no link on either activity page names the dashboard. The dashboard writes no storage key.
// Pictures (the dashboard only, synthetic runs): docs/completion/019-G6-shots/.
import { mkdirSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FLOOD_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 900_000;
const RUN_MS = 2 * 930_000;
const STEP_MS = 60_000;
const SHOTS = new URL("../../../docs/completion/019-G6-shots/", import.meta.url).pathname;
const REPORTING_URL = /dashboard|\/reporting\/|reporting-replay|packages\/reporting|@hazbot\/reporting/;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const named = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FLOOD_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const nonEvidenceKeys = (page: Page): Promise<string[]> =>
  page.evaluate(() => Object.keys(localStorage).filter((k) => !k.startsWith("hazbot.evidence.")).sort());

function watchRequests(page: Page): string[] {
  const urls: string[] = [];
  page.on("request", (r) => urls.push(r.url()));
  return urls;
}

async function press(page: Page, name: string): Promise<any> {
  const before = (await named(page, name)).length;
  await page.frameLocator(SIM).locator('[data-testid="start-stop-button"]').click({ timeout: 30_000 });
  await page.mouse.move(0, 0);
  await expect.poll(async () => (await named(page, name)).length, { timeout: STEP_MS, intervals: [250] }).toBe(before + 1);
  return (await named(page, name)).at(-1);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("G6: the dashboard in a second tab follows the activity's record live; the activity page loads none of it", async ({ page, context }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 900_000);
  mkdirSync(SHOTS, { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`activity: ${String(e)}`));
  const floodRequests = watchRequests(page);

  // Tab 1: the activity, flood a1p7.
  await page.goto("/?sim=flooding-model&page=a1p7", { timeout: LOAD_MS });
  const start = page.frameLocator(SIM).locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });

  // Tab 2: the dashboard, same context.
  const dash = await context.newPage();
  dash.on("pageerror", (e) => errors.push(`dashboard: ${String(e)}`));
  const keysBefore = await nonEvidenceKeys(page);
  await dash.goto("/dashboard.html?sim=flooding-model");
  await expect(dash.getByTestId("dashboard-header")).toBeVisible({ timeout: STEP_MS });
  await expect(dash.getByTestId("dash-pages")).toContainText("a1p7");
  await expect(dash.getByTestId("dash-completed-runs")).toHaveText("0");
  await expect(dash.getByTestId("dash-run-open")).toHaveText("no");
  await expect(dash.getByTestId("dash-rules")).toHaveText("ct-rules version 3: reviewed rules (12 approved by the owner on 2026-12-09, the others not)");
  await expect(dash.getByTestId("dash-moves-note")).toContainText("held only in the activity tab's memory");

  // The student: Start, then Pause.
  const started = await press(page, "SimulationStarted");
  await page.waitForTimeout(1500);
  const paused = await press(page, "SimulationStopped");
  const item = dash.locator('[data-testid="dash-item"][data-descriptor="paused-a-run-midway"]').first();
  await expect(item).toHaveAttribute("data-seqs", `${started.seq},${paused.seq}`, { timeout: STEP_MS });
  await expect(item.locator(`li[data-seq="${paused.seq}"]`)).toContainText(`#${paused.seq}`);
  await expect(item.locator(`li[data-seq="${paused.seq}"]`)).toContainText("page a1p7");
  await expect(dash.getByTestId("dash-run-open")).toHaveText(`yes, started at #${started.seq}`, { timeout: STEP_MS });
  const seenAfterPause = await dash.locator('[data-testid="dash-indicator"][data-status="seen"]').count();
  console.log(`G6-PAUSE item seqs ${started.seq},${paused.seq}; indicators seen ${seenAfterPause}`);
  expect(seenAfterPause).toBeGreaterThan(0);

  // Resume, and the run ends by itself.
  await press(page, "SimulationStarted");
  await expect
    .poll(async () => (await named(page, "SimulationEnded")).some((e) => e.data?.reason === "ByItself"), { timeout: RUN_MS, intervals: [5000] })
    .toBe(true);
  await expect(dash.getByTestId("dash-completed-runs")).toHaveText("1", { timeout: STEP_MS });
  await expect(dash.getByTestId("dash-run-open")).toHaveText("no");
  const entries = await record(page);
  await expect(dash.locator("#dashboard")).toHaveAttribute("data-entries", String(entries.length), { timeout: STEP_MS });
  console.log(`G6-RUN completed; record ${entries.length} entries; renders ${await dash.locator("#dashboard").getAttribute("data-renders")}`);
  await dash.screenshot({ path: `${SHOTS}01-flood-a1p7-after-run.png` });
  await dash.screenshot({ path: `${SHOTS}02-flood-a1p7-after-run-full.png`, fullPage: true });

  // The activity page: no dashboard or reporting module requested, no link to the dashboard.
  const floodBad = floodRequests.filter((u) => REPORTING_URL.test(u));
  console.log(`G6-REQUESTS flood activity ${floodRequests.length}, matching ${floodBad.length}`);
  expect(floodRequests.length).toBeGreaterThan(50);
  expect(floodBad).toEqual([]);
  expect(await page.locator('a[href*="dashboard"]').count()).toBe(0);
  expect(await nonEvidenceKeys(page)).toEqual(keysBefore);

  // Tab 3: a wildfire page; the dashboard switched to wildfire.
  const wf = await context.newPage();
  wf.on("pageerror", (e) => errors.push(`wildfire: ${String(e)}`));
  const wfRequests = watchRequests(wf);
  await wf.goto("/?page=a2p3&engine=causal", { waitUntil: "commit" });
  await wf.waitForFunction(() => !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  await expect(wf.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await dash.goto("/dashboard.html?sim=wildfire-model");
  await expect(dash.getByTestId("dash-pages")).toContainText("a2p3", { timeout: STEP_MS });
  await expect(dash.getByTestId("dash-policy-row")).toHaveCount(8);
  await expect(dash.getByTestId("dash-completed-runs")).toHaveText("0");
  await dash.screenshot({ path: `${SHOTS}03-wildfire-a2p3-loaded.png` });
  const wfBad = wfRequests.filter((u) => REPORTING_URL.test(u));
  console.log(`G6-REQUESTS wildfire activity ${wfRequests.length}, matching ${wfBad.length}`);
  expect(wfRequests.length).toBeGreaterThan(50);
  expect(wfBad).toEqual([]);
  expect(await wf.locator('a[href*="dashboard"]').count()).toBe(0);

  expect(errors).toEqual([]);
});
