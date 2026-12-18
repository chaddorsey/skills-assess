// Plan 033, unit L1 (docs/completion/033-L1.md): the LIVE path in a browser, on the built site under the Pages
// runtime with the live flag on. THIS SPEC SPENDS MONEY (one governed turn, US$0.05) and calls ForeverLearning, so
// it runs only when asked for by name: HAZBOT_HOSTED=1, HAZBOT_PILOT_CODE=<code> AND HAZBOT_LIVE=1.
// The reviewer experiment asks the first Wildfire question through the owl; a synthetic learner answers; the server
// makes one Learn turn; the tutor's reply appears in the tutor window, labelled live; nothing of it is in the record
// or the journal.
import { readFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

const BASE = process.env.HAZBOT_HOSTED_URL ?? `http://localhost:${process.env.HAZBOT_PORT ?? 8791}`;
const CODE = process.env.HAZBOT_PILOT_CODE ?? "";
test.skip(process.env.HAZBOT_HOSTED !== "1" || process.env.HAZBOT_LIVE !== "1" || CODE === "", "the live check spends money: it runs only with HAZBOT_HOSTED=1, HAZBOT_LIVE=1 and HAZBOT_PILOT_CODE");
test.describe.configure({ timeout: 300_000, retries: 0 });

const URL_LIVE = `${BASE}/?page=a2p3&defaults=off&owl=1&guidance=local&guidance-goal=causal:drought`;
const SHOTS = "../../docs/completion/033-L1-shots";
const ANSWER = "Zone 2 had medium drought and burned more area. Its line on the graph rose faster than zone 1's.";
const POLL = { intervals: [500], timeout: 60_000 };
const FIXTURE = readFileSync(new URL("../../../fixtures/wildfire-model/evidence-statement.jsonl", import.meta.url), "utf8").trim().split("\n").map((l) => JSON.parse(l) as Record<string, any>);
const recorded = (name: string): any => structuredClone(FIXTURE.find((x) => x.kind === "student-event" && x.name === name)!.data);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const status = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.guidance.status());
const liveFrame = (page: Page): Frame => page.frames().find((x) => x.url().includes("/sim/wildfire-model") && !x.url().includes("runSeed="))!;
async function log(page: Page, action: string, data: unknown): Promise<void> {
  const before = (await record(page)).length;
  await liveFrame(page).evaluate(([a, d]) => window.parent.postMessage({ type: "log", content: { action: a, data: d } }, window.location.origin), [action, data] as const);
  await expect.poll(async () => (await record(page)).slice(before).some((e) => e.kind === "student-event" && e.name === action), POLL).toBe(true);
}

test("LIVE: an answer to the owl's question gets one ForeverLearning Learn reply, shown in the tutor window", async ({ page, request }) => {
  const before = (await (await request.get(`${BASE}/api/guidance/config`)).json()) as any;
  expect(before.live.learn).toBe(true);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript((c) => window.sessionStorage.setItem("hazbot.guidance.reviewCode", c), CODE);
  await page.goto(URL_LIVE, { waitUntil: "commit" });
  await page.waitForFunction(() => typeof (window as any).__hazbot?.guidance?.status === "function" && typeof (window as any).__hazbot?.owl?.status === "function" && (window as any).__hazbot.bridge?.ready(), undefined, { timeout: 180_000, polling: 500 });
  expect(await status(page)).toMatchObject({ delivery: true, tutorRoute: "live", server: { why: null, live: true } });
  expect(await page.locator('[data-testid="tutor-surface"]').isVisible()).toBe(false);

  const PLAINS = { vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" };
  const st = recorded("SimulationStarted");
  Object.assign(st, { preset: "plainsTwoZone", zones: [PLAINS, { ...PLAINS, droughtLevel: "Medium Drought" }], zonesCount: 2, sparks: [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: [-3.25, -1.5, 0.75] }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: [2.5, 1.25, -0.5] }], windSpeed: 0, wind: { speed: 0, direction: 0, scaleFactor: 0.2 } });
  await log(page, "SimulationStarted", st);
  const end = recorded("SimulationEnded");
  end.outcome.zones = end.outcome.zones.map((z: any, i: number) => ({ ...z, burnedAcres: [6000, 16000][i], burnPercentage: ([6000, 16000][i]! / 111_111) * 100 }));
  await log(page, "SimulationEnded", end);
  await log(page, "ChartTabShown", {});
  const card = page.locator('[data-testid="owl-card"]');
  await expect(card).toBeVisible({ timeout: 60_000 });
  await card.locator('[data-testid="owl-response"]').fill(ANSWER);
  const sent = Date.now();
  await card.locator('[data-testid="owl-send"]').click();

  const tutor = page.locator('[data-testid="tutor-surface"]');
  await expect(tutor).toBeVisible({ timeout: 150_000 });
  const seconds = (Date.now() - sent) / 1000;
  await expect(tutor.locator('[data-testid="tutor-title"]')).toHaveText("ForeverLearning tutor");
  await expect(tutor.locator('[data-testid="tutor-source"]')).toHaveText("live");
  const reply = (await tutor.locator('[data-testid="tutor-text"]').textContent()) ?? "";
  expect(reply.trim().length).toBeGreaterThan(20);
  test.info().annotations.push({ type: "live-reply", description: JSON.stringify({ seconds, reply }) });
  console.log(`LIVE-REPLY ${JSON.stringify({ seconds, reply })}`);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SHOTS}/l1-live-reply.png` });

  // One turn was counted; the reply is in neither the native record nor the journal.
  const after = (await (await request.get(`${BASE}/api/guidance/config`)).json()) as any;
  expect(after.budget.spentMicroUsd - before.budget.spentMicroUsd).toBe(50_000);
  expect((await status(page)).turns).toBe(1);
  // The provider's request ID of the turn is kept by the page (and by the server's ledger).
  const ids = (await status(page)).turnRequestIds as string[];
  expect(ids).toHaveLength(1);
  expect(ids[0]).toMatch(/^req_[0-9a-f]{16,}$/);
  console.log(`LIVE-REQUEST-ID ${ids[0]}`);
  const probe = reply.trim().slice(0, 30);
  expect(JSON.stringify(await record(page))).not.toContain(probe);
  expect(JSON.stringify(await page.evaluate(() => (window as any).__hazbot.guidance.journal()))).not.toContain(probe);
});
