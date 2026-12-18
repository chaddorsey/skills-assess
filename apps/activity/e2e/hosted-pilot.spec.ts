// Plan 033, unit G5 (docs/completion/033-G5.md): the first delivery on the BUILT site under the Pages runtime, with a
// server that allows it. Runs only when asked for (HAZBOT_HOSTED=1 and HAZBOT_PILOT_CODE, the reviewer code the local
// server was started with):
//   npx wrangler pages dev <output>/dist --port 8791 --persist-to ../../.wrangler/033-state \
//     --binding GUIDANCE_REVIEW_CODE=<code> --binding GUIDANCE_DELIVERY=true --binding GUIDANCE_ARM=glance
//   HAZBOT_HOSTED=1 HAZBOT_REUSE_SERVER=1 HAZBOT_PORT=8791 HAZBOT_PILOT_CODE=<code> npx playwright test e2e/hosted-pilot.spec.ts
// The runs are posted from the simulation's frame exactly as the simulation logs them (the pattern of
// wf1-wildfire.spec.ts), so the page's own bridge, record, engine and ladder do the rest.
//  1. With the code kept in the tab: the server says deliver, the arm is glance; a run that contrasts drought ends;
//     after the settle time Hazbot glances at the graph tab ONCE (one support, rung 2: he goes to the tab and points); the graph stays closed; a
//     second such run delivers nothing; the journal is on the server; a reload restores it and still delivers nothing.
//  2. Without a code the same page decides and shows nothing.
import { readFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

const BASE = process.env.HAZBOT_HOSTED_URL ?? `http://localhost:${process.env.HAZBOT_PORT ?? 8791}`;
const CODE = process.env.HAZBOT_PILOT_CODE ?? "";
test.skip(process.env.HAZBOT_HOSTED !== "1" || CODE === "", "the built-site pilot check runs only with HAZBOT_HOSTED=1 and HAZBOT_PILOT_CODE");
test.describe.configure({ timeout: 300_000 });

const URL_PILOT = `${BASE}/?page=a2p3&defaults=off&engine=causal&guidance=pilot&guidance-goal=causal:drought&inspect=1`;
const SHOTS = "../../docs/completion/033-G5-shots";
const POLL = { intervals: [250], timeout: 60_000 };
const FIXTURE = readFileSync(new URL("../../../fixtures/wildfire-model/evidence-statement.jsonl", import.meta.url), "utf8").trim().split("\n").map((l) => JSON.parse(l) as Record<string, any>);
const recorded = (name: string): any => structuredClone(FIXTURE.find((x) => x.kind === "student-event" && x.name === name)!.data);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const status = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.guidance?.status() ?? null);
const journal = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.guidance.journal());
// (The Pages runtime serves the frame without `index.html` in its address.)
const liveFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model") && !x.url().includes("runSeed="));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
async function log(page: Page, action: string, data: unknown): Promise<void> {
  const before = (await record(page)).length;
  await liveFrame(page).evaluate(([a, d]) => window.parent.postMessage({ type: "log", content: { action: a, data: d } }, window.location.origin), [action, data] as const);
  await expect.poll(async () => (await record(page)).slice(before).some((e) => e.kind === "student-event" && e.name === action), POLL).toBe(true);
}
const PLAINS = { vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" };
const SPARKS = [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: [-3.25, -1.5, 0.75] }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: [2.5, 1.25, -0.5] }];
// One run whose two zones differ only in drought, posted as the simulation logs it.
async function droughtRun(page: Page): Promise<void> {
  const st = recorded("SimulationStarted");
  Object.assign(st, { preset: "plainsTwoZone", zones: [PLAINS, { ...PLAINS, droughtLevel: "Medium Drought" }], zonesCount: 2, sparks: SPARKS, windSpeed: 0, wind: { speed: 0, direction: 0, scaleFactor: 0.2 } });
  await log(page, "SimulationStarted", st);
  const end = recorded("SimulationEnded");
  end.outcome.zones = end.outcome.zones.map((z: any, i: number) => ({ ...z, burnedAcres: [6000, 16000][i], burnPercentage: ([6000, 16000][i]! / 111_111) * 100 }));
  await log(page, "SimulationEnded", end);
}
async function load(page: Page, code: string | null): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript((c) => {
    if (c === null) window.sessionStorage.removeItem("hazbot.guidance.reviewCode");
    else window.sessionStorage.setItem("hazbot.guidance.reviewCode", c);
  }, code);
  await page.goto(URL_PILOT, { waitUntil: "commit" });
  await page.waitForFunction(() => typeof (window as any).__hazbot?.guidance?.status === "function" && (window as any).__hazbot.bridge?.ready(), undefined, { timeout: 180_000, polling: 500 });
  await expect(page.frameLocator('[data-testid="sim-frame"]').locator('[data-testid="start-button"]')).toBeVisible({ timeout: 180_000 });
}
const supports = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "support");

test("the pilot delivers one wordless glance at the graph tab, once, and never opens the graph", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  expect((await (await request.get(`${BASE}/api/guidance/config`)).json()).delivery).toBe(true);
  await load(page, CODE);
  const s = await status(page);
  expect(s).toMatchObject({ delivery: true, server: { reached: true, reviewCode: "set", serverDelivery: true, arm: "glance", why: null, journal: "kept" } });
  await expect(page.locator('[data-guidance="server"]')).toContainText("this session DELIVERS");
  expect((await record(page)).filter((e) => e.kind === "elicitation" || e.kind === "support")).toEqual([]);

  await droughtRun(page);
  expect(await supports(page)).toEqual([]);
  await expect.poll(async () => (await supports(page)).length, POLL).toBe(1);
  const [support] = await supports(page);
  expect(support).toMatchObject({ target: "graph-tab", ladderRung: 2, presenter: "hazbot" });
  expect(String(support.decisionKey)).toMatch(/^guidance:/);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SHOTS}/g5-glance.png` });

  // The ladder's wait at rung 2 passes; nothing follows the gesture.
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "uptake").length, { intervals: [1000], timeout: 120_000 }).toBe(1);
  const all = await record(page);
  expect(all.filter((e) => e.kind === "support")).toHaveLength(1);
  const dispatched = all.filter((e) => e.kind === "action-dispatched").map((e) => e.action.type);
  for (const t of ["openGraph", "setGraphRange", "highlight", "say", "setPrompt", "hold"]) expect(dispatched, t).not.toContain(t);
  expect(all.some((e) => e.kind === "student-event" && e.name === "ChartTabShown")).toBe(false);
  expect(all.filter((e) => e.kind === "elicitation")).toEqual([]);

  // A second eligible run in the same visit: decided, nothing shown.
  await droughtRun(page);
  await page.waitForTimeout(4000);
  expect(await supports(page)).toHaveLength(1);
  expect(await status(page)).toMatchObject({ delivered: 1, reservations: 1 });
  await page.screenshot({ path: `${SHOTS}/g5-panel-after.png` });

  // The journal is on the server, row for row.
  const rows = await journal(page);
  await expect.poll(async () => (await status(page)).journal, POLL).toMatchObject({ acked: rows.length, failure: null });
  const held = await (await request.get(`${BASE}/api/guidance/journal?generation=${rows[0].generation}&visit=${rows[0].visit}`, { headers: { "X-Guidance-Review-Code": CODE } })).json();
  expect(held.rows).toEqual(rows);
  expect(JSON.stringify(rows)).not.toContain(CODE);

  // A reload restores the journal: the visit's one glance is still spent.
  await load(page, CODE);
  expect((await journal(page)).length).toBeGreaterThanOrEqual(rows.length);
  await droughtRun(page);
  await page.waitForTimeout(4000);
  expect((await supports(page)).filter((e: any) => String(e.decisionKey ?? "").startsWith("guidance:"))).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("without a reviewer code the same page decides and shows nothing", async ({ page }) => {
  await load(page, null);
  expect(await status(page)).toMatchObject({ delivery: false, server: { reached: true, reviewCode: "missing", why: "no-reviewer-code", arm: null } });
  await droughtRun(page);
  await page.waitForTimeout(5000);
  expect(await supports(page)).toEqual([]);
  expect((await journal(page)).some((r: any) => r.payload.type === "decision" && r.payload.code === "pick:glance-graph-tab")).toBe(true);
  await expect(page.locator('[data-guidance="server"]')).toContainText("does not deliver (no-reviewer-code)");
});

// ---- Plan 033, unit Q1 (docs/completion/033-Q1.md): a library question through the owl, on the built site ------------
const URL_QUESTIONS = `${BASE}/?page=a2p3&defaults=off&owl=1&guidance=local&guidance-goal=causal:drought&inspect=1`;
const Q1_SHOTS = "../../docs/completion/033-Q1-shots";
const FIRST_QUESTION = "What difference between zones can you point to in your evidence?";
const SECOND_QUESTION = "How could the moisture in the plants account for the difference you saw?";
const CANARY = "CANARY-LEARNER-TEXT-7f3a the drier zone burned faster";
async function loadQuestions(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript((c) => window.sessionStorage.setItem("hazbot.guidance.reviewCode", c), CODE);
  await page.goto(URL_QUESTIONS, { waitUntil: "commit" });
  await page.waitForFunction(() => typeof (window as any).__hazbot?.guidance?.status === "function" && typeof (window as any).__hazbot?.owl?.status === "function" && (window as any).__hazbot.bridge?.ready(), undefined, { timeout: 180_000, polling: 500 });
  await expect(page.frameLocator('[data-testid="sim-frame"]').locator('[data-testid="start-button"]')).toBeVisible({ timeout: 180_000 });
}
const owl = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.owl.status());

test("the reviewer experiment asks a library question through the owl; the answer is captured; the next one carries a picture and can be put away", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await loadQuestions(page);
  expect(await status(page)).toMatchObject({ delivery: true, server: { why: null, journal: "kept", arm: null } });
  expect((await owl(page)).question).toBeNull();

  // A run that contrasts drought, then the student looks at the graph: the first question's moment.
  await droughtRun(page);
  await log(page, "ChartTabShown", {});
  await expect.poll(async () => (await owl(page)).question, { intervals: [500], timeout: 60_000 }).toBe(FIRST_QUESTION);
  const card = page.locator('[data-testid="owl-card"]');
  await expect(card.locator('[data-testid="owl-not-now"]')).toHaveText("Not now");
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${Q1_SHOTS}/q1-question.png` });
  await card.locator('[data-testid="owl-response"]').fill(CANARY);
  await card.locator('[data-testid="owl-send"]').click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "owl-response").length, POLL).toBe(1);
  const response = (await record(page)).find((e) => e.kind === "owl-response");
  expect(response).toMatchObject({ actor: "student", question: FIRST_QUESTION, text: CANARY });
  // The journal knows a response arrived and where; it holds no word of it and no word of the question.
  await expect.poll(async () => (await journal(page)).some((r: any) => r.payload.type === "learner" && r.payload.what === "owl-response" && r.payload.seq === response.seq), POLL).toBe(true);
  const rows = await journal(page);
  expect(JSON.stringify(rows)).not.toContain("CANARY");
  expect(JSON.stringify(rows)).not.toContain("difference between zones");
  expect(rows.filter((r: any) => r.payload.type === "delivery").map((r: any) => r.payload.realization)).toEqual(["ask-owl-q-w-a2p3-difference"]);

  // Another such run, the graph looked at again (after the quiet interval): the second question, with its picture.
  await page.waitForTimeout(21_000);
  await droughtRun(page);
  await log(page, "ChartTabHidden", {});
  await log(page, "ChartTabShown", {});
  await expect.poll(async () => (await owl(page)).question, { intervals: [500], timeout: 60_000 }).toBe(SECOND_QUESTION);
  expect((await owl(page)).picture).toBe("wildfire-drought-and-normal");
  await expect.poll(() => card.locator('[data-testid="owl-picture"] img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), POLL).toBe(true);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${Q1_SHOTS}/q1-question-with-picture.png` });
  await card.locator('[data-testid="owl-not-now"]').click();
  await expect.poll(async () => (await owl(page)).question, POLL).toBeNull();
  await expect.poll(async () => (await journal(page)).filter((r: any) => r.payload.type === "closure").map((r: any) => r.payload.cause), POLL).toEqual(["student-acted", "declined"]);
  expect((await record(page)).filter((e) => e.kind === "owl-response")).toHaveLength(1);
  // The server's copy of the journal has no word of the answer either.
  const all = await journal(page);
  await expect.poll(async () => (await status(page)).journal, POLL).toMatchObject({ acked: all.length, failure: null });
  const held = await (await request.get(`${BASE}/api/guidance/journal?generation=${all[0].generation}&visit=${all[0].visit}`, { headers: { "X-Guidance-Review-Code": CODE } })).text();
  expect(held).not.toContain("CANARY");
  // A reload: the question that was put away does not come back.
  await loadQuestions(page);
  expect((await owl(page)).question).toBeNull();
  expect(errors).toEqual([]);
});
