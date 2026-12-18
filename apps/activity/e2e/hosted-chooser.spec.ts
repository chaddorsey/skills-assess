// Plan 033, unit C1 (docs/completion/033-C1.md): the chooser slot on the BUILT site under the Pages runtime, with the
// SCRIPTED stand-in (no network beyond the page's own server, no model call). Runs only when asked for:
//   (in apps/activity)  npx vite build
//   npx wrangler d1 migrations apply skills-assess --local --persist-to ../../.wrangler/033-c1-state
//   npx wrangler pages dev ./dist --port 8793 --persist-to ../../.wrangler/033-c1-state \
//     --binding GUIDANCE_REVIEW_CODE=<code> --binding GUIDANCE_DELIVERY=true --binding CHOOSER_STANDIN=scripted
//   HAZBOT_HOSTED=1 HAZBOT_REUSE_SERVER=1 HAZBOT_PORT=8793 HAZBOT_PILOT_CODE=<code> npx playwright test e2e/hosted-chooser.spec.ts
// The run is posted from the simulation's frame exactly as the simulation logs it (as hosted-pilot.spec.ts does), so the
// page's own bridge, record, engine, ladder, coordinator and deliverer do the rest.
//  1. `guidance=chooser` on Wildfire a2p3 with the reviewer code: after a run that contrasts drought, the chooser is
//     sent { state, menu }; the scripted stand-in chooses the gesture toward the Graph tab; after the settle time
//     Hazbot goes to the tab and points (one support, rung 2); the journal's chooser rows have source `advisor`, the
//     chooser code `scripted` and a reason code, and no row has the source `partner`; the server holds the same rows.
//  2. Without a code the same page decides, asks nobody, and shows nothing.
import { readFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

const BASE = process.env.HAZBOT_HOSTED_URL ?? `http://localhost:${process.env.HAZBOT_PORT ?? 8793}`;
const CODE = process.env.HAZBOT_PILOT_CODE ?? "";
test.skip(process.env.HAZBOT_HOSTED !== "1" || CODE === "", "the built-site chooser check runs only with HAZBOT_HOSTED=1 and HAZBOT_PILOT_CODE");
test.describe.configure({ timeout: 300_000 });

const URL_CHOOSER = `${BASE}/?page=a2p3&defaults=off&engine=causal&guidance=chooser&guidance-goal=causal:drought&inspect=1`;
const SHOTS = "../../docs/completion/033-C1-shots";
const POLL = { intervals: [250], timeout: 60_000 };
const FIXTURE = readFileSync(new URL("../../../fixtures/wildfire-model/evidence-statement.jsonl", import.meta.url), "utf8").trim().split("\n").map((l) => JSON.parse(l) as Record<string, any>);
const recorded = (name: string): any => structuredClone(FIXTURE.find((x) => x.kind === "student-event" && x.name === name)!.data);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const status = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.guidance?.status() ?? null);
const journal = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.guidance.journal());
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
  await page.goto(URL_CHOOSER, { waitUntil: "commit" });
  await page.waitForFunction(() => typeof (window as any).__hazbot?.guidance?.status === "function" && (window as any).__hazbot.bridge?.ready(), undefined, { timeout: 180_000, polling: 500 });
  await expect(page.frameLocator('[data-testid="sim-frame"]').locator('[data-testid="start-button"]')).toBeVisible({ timeout: 180_000 });
}
const supports = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "support");
const decisions = async (page: Page): Promise<any[]> => (await journal(page)).filter((r) => r.payload.type === "decision").map((r) => r.payload);

test("the scripted stand-in's chosen gesture is staged through the ladder and journalled with source advisor", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const chooses: { status: number; body: any; sent: any }[] = [];
  page.on("response", (res) => {
    if (res.url().endsWith("/api/guidance/choose")) void res.json().then((body) => chooses.push({ status: res.status(), body, sent: JSON.parse(res.request().postData() ?? "{}") }));
  });
  const config = await (await request.get(`${BASE}/api/guidance/config`)).json();
  expect(config).toMatchObject({ delivery: true, chooser: { standin: "scripted", available: true, chooser: "scripted" } });
  await load(page, CODE);
  expect(await status(page)).toMatchObject({ mode: "chooser", delivery: true, server: { reached: true, reviewCode: "set", serverDelivery: true, why: null, journal: "kept", chooser: "scripted" } });
  expect((await record(page)).filter((e) => e.kind === "elicitation" || e.kind === "support")).toEqual([]);

  await droughtRun(page);
  // The chooser was asked once, with { learner, state, menu } and nothing else; it answered with one option of that menu.
  await expect.poll(() => chooses.length, POLL).toBe(1);
  expect(Object.keys(chooses[0]!.sent).sort()).toEqual(["learner", "menu", "state"]);
  expect(chooses[0]!.sent.state.version).toBe("investigation.state.v1");
  expect(chooses[0]!.sent.menu.options.map((o: any) => [o.move, o.form, o.presenter, o.target])).toEqual([["wait", "wait", "none", null], ["glance-graph-tab", "gesture", "hazbot", "graph-tab"]]);
  expect(chooses[0]!.status).toBe(200);
  expect(chooses[0]!.body).toMatchObject({ ok: true, chooser: "scripted", outcome: "choice", choice: chooses[0]!.sent.menu.options[1].id, reason: "direct-attention-to-evidence" });

  // After the settle time: one support, at the Graph tab, rung 2, started by guidance.
  await expect.poll(async () => (await supports(page)).length, POLL).toBe(1);
  const [support] = await supports(page);
  expect(support).toMatchObject({ target: "graph-tab", ladderRung: 2, presenter: "hazbot" });
  expect(String(support.decisionKey)).toMatch(/^guidance:/);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SHOTS}/c1-chosen-gesture.png` });

  // The journal: the chooser's rows have source `advisor`; the answer row names the stand-in and its reason; the
  // local selector's row beside them is passive; no row anywhere has the source `partner`.
  const d = await decisions(page);
  const advisor = d.filter((x) => x.source === "advisor" && x.code !== "wait:busy");
  expect(advisor.map((x) => x.code)).toEqual(["route:advisor", "pick:glance-graph-tab"]);
  expect(advisor[1]).toMatchObject({ passive: false, chooser: "scripted", reason: "direct-attention-to-evidence", nto: null });
  expect(d.filter((x) => x.source === "local").every((x) => x.passive === true)).toBe(true);
  expect(d.some((x) => x.source === "partner")).toBe(false);
  const rows = await journal(page);
  expect(rows.find((r) => r.payload.type === "ownership" && r.payload.owner === "advisor")).toBeTruthy();
  expect(rows.filter((r) => r.payload.type === "delivery").map((r) => [r.payload.realization, r.payload.presenter, r.payload.target])).toEqual([["glance-graph-tab", "hazbot", "graph-tab"]]);
  expect(JSON.stringify(rows)).not.toMatch(/partner|foreverlearning/i);
  expect(JSON.stringify(rows)).not.toContain(CODE);

  // The graph was never opened for the student, and nothing but the gesture was shown.
  const all = await record(page);
  const dispatched = all.filter((e) => e.kind === "action-dispatched").map((e) => e.action.type);
  for (const t of ["openGraph", "setGraphRange", "highlight", "say", "setPrompt", "hold", "owlAsk", "showSigns"]) expect(dispatched, t).not.toContain(t);
  expect(all.some((e) => e.kind === "student-event" && e.name === "ChartTabShown")).toBe(false);

  // The server holds the same journal, row for row.
  await expect.poll(async () => (await status(page)).journal, POLL).toMatchObject({ acked: (await journal(page)).length, failure: null });
  const now = await journal(page);
  const held = await (await request.get(`${BASE}/api/guidance/journal?generation=${now[0].generation}&visit=${now[0].visit}`, { headers: { "X-Guidance-Review-Code": CODE } })).json();
  expect(held.rows).toEqual(now);
  expect((await status(page)).chooser).toMatchObject({ asked: 1 });
  await page.screenshot({ path: `${SHOTS}/c1-panel-after.png` });
  expect(errors).toEqual([]);
});

test("without a reviewer code the same page decides, asks nobody and shows nothing", async ({ page }) => {
  let asked = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/guidance/choose")) asked++;
  });
  await load(page, null);
  expect(await status(page)).toMatchObject({ mode: "chooser", delivery: false, server: { reached: true, reviewCode: "missing", why: "no-reviewer-code" } });
  await droughtRun(page);
  await page.waitForTimeout(5000);
  expect(await supports(page)).toEqual([]);
  expect(asked).toBe(0);
  const d = await decisions(page);
  expect(d.filter((x) => x.source === "advisor" && x.code !== "wait:busy").map((x) => x.code)).toEqual(["route:advisor", "advisor:failed"]);
});
