// Plan 020, unit PA0 (the path audit; docs/completion/020-PA0-path-audit.md): a REPORT, not a test of the product. The
// spec plays a page's intended path in the real page as the owner experiences it (`defaults=on&question=1`), as a FRESH
// student (empty storage: a new browser context per test) and as a CONTINUING student (one context, pages in Concord's
// order, the record carried in localStorage), and writes what each step delivered to tools/audit/out/browser-<test>.json.
// It asserts only that the page booted and that the steps it drives happened; what fired is DATA for the report.
//
// Flood: real runs, driven by the simulation's own controls as a student's hand (tools/e2e/pointer.ts clickAsStudent),
// each run paused past the rain's stop hour + 18 h (D8: a pause past the peak lets a card through), 25 s idle (the
// scheduler's 20 s quiet interval), then Restart (the run is cut: anything blocked by the open run may come), 25 s idle.
// Wildfire: the synthetic-record technique of wildfire-situations.spec.ts: each run's SimulationStarted/SimulationEnded
// (and the sparks) posted from the simulation frame as the simulation's own LARA log messages, with the page's intended
// settings written into the recorded payloads (fixtures/wildfire-model/evidence-statement.jsonl), then 30 s idle.
//
// Select a test with EXTRA="--grep=<name>". Pictures go to the scratchpad-free folder tools/audit/out/shots/ (gitignored
// by tools/audit/out/.gitignore), never to docs/completion/.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { FLOOD_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FLOOD_FRAME = "/sim/flooding-model/index.html";
const LOAD_MS = 900_000;
// Plan 028, unit OG (named edit; was "&defaults=on&question=1"): `opening=0`, the explicit off value: since OG the
// opening shows by default on flood a1p7 and wildfire a2p3 (plan 028 section 10), and this audit plays the pages' paths.
const OWNER = "&defaults=on&question=1&opening=0";
const OUT = new URL("../../../tools/audit/out/", import.meta.url);
const SHOTS = new URL("../../../tools/audit/out/shots/", import.meta.url);
const STOP: Record<string, number> = { Short: 48, Medium: 72, Long: 96, "Very Long": 120 };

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

// ---- what a step delivered
interface Log {
  test: string;
  steps: any[];
}
function newLog(name: string): Log {
  return { test: name, steps: [] };
}
function save(log: Log): void {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(new URL(`browser-${log.test}.json`, OUT), JSON.stringify(log, null, 1));
}
let lastSeq = 0;
let lastDecisions = 0;
async function capture(page: Page, log: Log, label: string, sim: "flood" | "wildfire"): Promise<void> {
  const rec = await record(page);
  const fresh = rec.filter((e) => e.seq > lastSeq);
  lastSeq = rec.at(-1)?.seq ?? lastSeq;
  const decisions = (sim === "flood" ? await h<any[]>(page, "floodChooser.decisions") : await h<any[]>(page, "engine.decisions")) ?? [];
  const newDecisions = decisions.slice(lastDecisions);
  lastDecisions = decisions.length;
  const ui = await page.evaluate(() => {
    const vis = (sel: string) => {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? (el.innerText ?? "").slice(0, 160) : null;
    };
    const card = document.querySelector('[data-testid="statement-card"]') as HTMLElement | null;
    return {
      question: vis('[data-testid="central-question"]'),
      card: card && card.getBoundingClientRect().height > 0 ? card.dataset.statement ?? "?" : null,
      tray: vis('[data-testid="resources-tray"]'),
      glossCount: document.querySelectorAll('[data-testid^="gloss"]').length,
    };
  });
  log.steps.push({
    label,
    page: rec.at(-1)?.rung ?? null,
    supports: fresh.filter((e) => e.kind === "support").map((e) => ({ intent: e.intent, target: e.target, rung: e.ladderRung, source: e.source, presenter: e.presenter, key: e.decisionKey ?? null })),
    posed: fresh.filter((e) => e.kind === "statement" && e.response === null).map((e) => `${e.statementId}${e.presenter && e.presenter !== "activity" ? `(${e.presenter})` : ""}`),
    answered: fresh.filter((e) => e.kind === "statement" && e.response !== null).map((e) => `${e.statementId}:${e.response}`),
    dispatched: fresh.filter((e) => e.kind === "action-dispatched").map((e) => `${e.action.type}${e.action.target?.id ? `@${e.action.target.id}` : ""}${e.action.signs ? `[${e.action.signs.map((s: any) => s.idea).join(",")}]` : ""}${e.action.resource ? `:${e.action.resource}` : ""}`),
    rejected: fresh.filter((e) => e.kind === "action-rejected").map((e) => String(e.reason ?? e.code).slice(0, 200)),
    kinds: Object.entries(fresh.reduce((m: Record<string, number>, e) => ((m[e.kind === "student-event" ? `ev:${e.name}` : e.kind] = (m[e.kind === "student-event" ? `ev:${e.name}` : e.kind] ?? 0) + 1), m), {})),
    decisions: newDecisions.map((d) => ({ row: d.row ?? d.candidate?.row, claim: d.claim ?? d.candidate?.claim ?? d.target ?? null, triad: d.triad ?? d.candidate?.triad, move: d.move ?? d.candidate?.move ?? d.intent, outcome: d.outcome ?? d.status, why: d.why ?? d.reason ?? null, result: d.result?.ok === false ? String(d.result.reason ?? d.result.code).slice(0, 160) : d.result?.ok ?? null })),
    status: sim === "flood" ? await h<any>(page, "floodChooser.status") : await h<any>(page, "engine.status"),
    ladder: sim === "flood" ? await h<any>(page, "floodChooser.ladder") : null,
    ui,
  });
  save(log);
}

// ---- flood
async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: 30_000 });
  const b = (await l.boundingBox())!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  // Named edit (wave-3 queue): with notebook=1 in flood's profile (OX5) the model is narrower and the slider shortens
  // its marks ("Extreme" shows as "Ext"), so a mark matches its full label or the label's first three letters.
  const short = label.length > 4 ? `|${label.slice(0, 3)}` : "";
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^(${label}${short})$`) }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await clickAsStudent(page, mark.x + mark.width / 2, rail.y + rail.height / 2);
}
async function pickStorm(page: Page, sim: FrameLocator, word: string): Promise<void> {
  await clickCentre(page, sim.locator('[data-testid="rain-duration-select"]'));
  await clickCentre(page, sim.getByRole("option", { name: word, exact: true }));
  await expect(sim.getByRole("option")).toHaveCount(0);
  await expect(sim.locator(".MuiBackdrop-root, .MuiPopover-root, .MuiMenu-root")).toHaveCount(0, { timeout: 10_000 });
}
const floodFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FLOOD_FRAME));
  if (!f) throw new Error("flood frame not found");
  return f;
};
async function bootFlood(page: Page, pageId: string, log: Log): Promise<FrameLocator> {
  await page.goto(`/?sim=flooding-model&page=${pageId}${OWNER}`);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  // Plan 020, named edit after CX2 (found in the wave-3 queue): context=1 is in flood's profile, so a page with a deck
  // opens it for a fresh record and it covers the page. Dismiss it with Start Exploring, as defaults-on.spec.ts does.
  {
    const deck = page.getByTestId("context");
    if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
      await page.getByTestId("context-start").click();
      await expect(deck).toHaveCount(0);
    }
  }
  lastDecisions = ((await h<any[]>(page, "floodChooser.decisions")) ?? []).length;
  const refusals = await page.evaluate(() => Object.fromEntries(Object.entries((window as any).__hazbot).filter(([k]) => /Refused$/.test(k))));
  await page.waitForTimeout(25_000);
  await capture(page, log, `boot ${pageId} (refusals: ${JSON.stringify(refusals)})`, "flood");
  return sim;
}
const truth = (id: string) => ((FLOOD_STATEMENTS as readonly any[]).find((s) => s.id === id)?.nodeKind === "misconception" ? "disagree" : "agree");
// A student answers a card that is showing: the stance the model bears out, citing a run when the picker offers one.
async function answerCard(page: Page, log: Log): Promise<void> {
  const card = page.getByTestId("statement-card");
  if (!(await card.isVisible().catch(() => false))) return;
  const id = (await card.getAttribute("data-statement")) ?? "";
  try {
    await page.getByTestId(`statement-${truth(id)}`).click({ timeout: 5_000 });
    const picker = card.getByRole("combobox", { name: "Which run is your evidence?" });
    if (await picker.isVisible({ timeout: 2_000 }).catch(() => false)) {
      const opts = await picker.locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter((v) => v !== ""));
      if (opts.length > 0) await picker.selectOption(opts[opts.length - 1]!);
      await page.getByTestId("statement-use-run").click({ timeout: 5_000 });
    }
  } catch (e) {
    log.steps.push({ label: `could not answer ${id}: ${String(e).slice(0, 160)}` });
  }
  await page.waitForTimeout(1_500);
}
async function floodRun(page: Page, sim: FrameLocator, log: Log, run: { rain: string; storm: string; water: string }): Promise<void> {
  await slideTo(page, sim, "rain-intensity", run.rain);
  await pickStorm(page, sim, run.storm);
  await slideTo(page, sim, "starting-water-level", run.water === "Medium" ? "Med" : run.water);
  const started = await count(page, "SimulationStarted");
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(() => count(page, "SimulationStarted"), { timeout: 60_000, intervals: [250] }).toBe(started + 1);
  const t0 = Date.now();
  const pauseAt = STOP[run.storm]! + 18;
  // Progress is written to the log once a minute (a loaded machine runs the model slowly; the rate is data).
  for (;;) {
    const hour = await floodFrame(page).evaluate(() => (window as any).stores.simulation.timeInHours as number);
    log.steps.push({ label: `progress: hour ${hour} after ${Math.round((Date.now() - t0) / 1000)} s` });
    save(log);
    if (hour >= pauseAt) break;
    if (Date.now() - t0 > 1_200_000) throw new Error(`the run did not reach hour ${pauseAt} in 20 min (hour ${hour})`);
    await page.waitForTimeout(Math.min(60_000, Math.max(250, ((pauseAt - hour) / Math.max(hour, 1)) * (Date.now() - t0))));
  }
  const stopped = await count(page, "SimulationStopped");
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(() => count(page, "SimulationStopped"), { timeout: 30_000, intervals: [100] }).toBe(stopped + 1);
  const wallS = Math.round((Date.now() - t0) / 1000);
  await page.waitForTimeout(25_000);
  await capture(page, log, `run ${run.rain}/${run.storm}/${run.water}: paused at hour >= ${pauseAt} (${wallS} s wall), +25 s`, "flood");
  await answerCard(page, log);
  const restarted = await count(page, "SimulationRestarted");
  await clickCentre(page, sim.locator('[data-testid="restart-button"]'));
  await expect.poll(() => count(page, "SimulationRestarted"), { timeout: 30_000, intervals: [100] }).toBe(restarted + 1);
  await page.waitForTimeout(25_000);
  await capture(page, log, `run ${run.rain}/${run.storm}/${run.water}: Restart (cut), +25 s`, "flood");
  await answerCard(page, log);
}

test.use({ viewport: { width: 1440, height: 900 } });

type FloodStep = { rain: string; storm: string; water: string };
async function playFloodPages(page: Page, log: Log, plan: readonly (readonly [string, readonly FloodStep[]])[]): Promise<void> {
  lastSeq = 0;
  page.setDefaultTimeout(180_000);
  for (const [pageId, runs] of plan) {
    const sim = await bootFlood(page, pageId, log);
    for (const r of runs) {
      try {
        await floodRun(page, sim, log, r);
      } catch (e) {
        mkdirSync(SHOTS, { recursive: true });
        await page.screenshot({ path: new URL(`${log.test}-${pageId}-FAILED.png`, SHOTS).pathname }).catch(() => {});
        log.steps.push({ label: `FAILED run ${JSON.stringify(r)} on ${pageId}: ${String(e).slice(0, 400)}` });
        save(log);
        throw e;
      }
    }
    mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: new URL(`${log.test}-${pageId}.png`, SHOTS).pathname });
  }
}

const A1P7: readonly FloodStep[] = [{ rain: "Heavy", storm: "Long", water: "Medium" }];
const A2P1: readonly FloodStep[] = [
  { rain: "Heavy", storm: "Long", water: "Medium" },
  { rain: "Heavy", storm: "Short", water: "Medium" },
  { rain: "Heavy", storm: "Medium", water: "Medium" },
];
const A3P4: readonly FloodStep[] = [{ rain: "Heavy", storm: "Long", water: "High" }];
const A5P4: readonly FloodStep[] = [{ rain: "Heavy", storm: "Long", water: "High" }];

test("pa0 flood fresh a2p1", async ({ page }) => {
  test.setTimeout(3 * 3_600_000);
  const log = newLog("flood-fresh-a2p1");
  await playFloodPages(page, log, [["a2p1", A2P1]]);
});
test("pa0 flood fresh a3p4", async ({ page }) => {
  test.setTimeout(2 * 3_600_000);
  const log = newLog("flood-fresh-a3p4");
  await playFloodPages(page, log, [["a3p4", A3P4]]);
});
test("pa0 flood fresh a5p4", async ({ page }) => {
  test.setTimeout(2 * 3_600_000);
  const log = newLog("flood-fresh-a5p4");
  await playFloodPages(page, log, [["a5p4", A5P4]]);
});
// Continuing: a1p7's intended run (heavy, long, MEDIUM water), then a3p4's (heavy, long, high).
test("pa0 flood continuing a1p7-a3p4", async ({ page }) => {
  test.setTimeout(3 * 3_600_000);
  const log = newLog("flood-continuing-a1p7-a3p4");
  await playFloodPages(page, log, [["a1p7", A1P7], ["a3p4", A3P4]]);
});
// The fix candidate "carry a past-map comparison run forward": the same, but the a1p7 run is heavy, long, HIGH (the
// settings of a3p4's snapshot picture of Silverton, PAGES.md 1199).
test("pa0 flood continuing a1p7high-a3p4", async ({ page }) => {
  test.setTimeout(3 * 3_600_000);
  const log = newLog("flood-continuing-a1p7high-a3p4");
  await playFloodPages(page, log, [["a1p7", [{ rain: "Heavy", storm: "Long", water: "High" }]], ["a3p4", A3P4]]);
});

// Every flood page's intended runs that need no levee (placing levees on the map by hand is not driven here; the levee
// runs are covered offline, tools/audit/paths-offline.audit.ts).
const NO_LEVEE: Record<string, readonly FloodStep[]> = {
  a1p7: A1P7,
  a2p1: [...A2P1, { rain: "Light", storm: "Long", water: "Medium" }, { rain: "Medium", storm: "Long", water: "Medium" }],
  a2p6: [{ rain: "Heavy", storm: "Medium", water: "Low" }, { rain: "Heavy", storm: "Medium", water: "Medium" }, { rain: "Heavy", storm: "Medium", water: "High" }],
  a3p4: A3P4,
  a4p5: [{ rain: "Heavy", storm: "Long", water: "High" }],
  a4p7: [{ rain: "Heavy", storm: "Long", water: "Medium" }],
  a5p2: [{ rain: "Heavy", storm: "Long", water: "High" }, { rain: "Extreme", storm: "Very Long", water: "High" }],
  a5p4: A5P4,
  a5p5: [{ rain: "Extreme", storm: "Long", water: "Medium" }],
};
for (const p of ["a1p7", "a2p6", "a4p5", "a4p7", "a5p2", "a5p5"]) {
  test(`pa0 flood fresh ${p}`, async ({ page }) => {
    test.setTimeout(2 * 3_600_000);
    const log = newLog(`flood-fresh-${p}`);
    await playFloodPages(page, log, [[p, NO_LEVEE[p]!]]);
  });
}
test("pa0 flood continuing all", async ({ page }) => {
  test.setTimeout(6 * 3_600_000);
  const log = newLog("flood-continuing-all");
  await playFloodPages(page, log, ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"].map((p) => [p, NO_LEVEE[p]!] as const));
});

// ---- wildfire (synthetic runs through the real bridge)
const FIXTURE = readFileSync(new URL("../../../fixtures/wildfire-model/evidence-statement.jsonl", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as Record<string, any>);
const recorded = (name: string): any => structuredClone(FIXTURE.find((x) => x.kind === "student-event" && x.name === name)!.data);
const wfFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html") && !x.url().includes("runSeed="));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
async function logFromFrame(page: Page, action: string, data: unknown): Promise<void> {
  const before = (await record(page)).length;
  await wfFrame(page).evaluate(([a, d]) => window.parent.postMessage({ type: "log", content: { action: a, data: d } }, window.location.origin), [action, data] as const);
  await expect.poll(async () => (await record(page)).slice(before).some((e) => e.kind === "student-event" && e.name === action), { timeout: 60_000 }).toBe(true);
}
async function bootWildfire(page: Page, pageId: string, log: Log): Promise<void> {
  await page.goto(`/?page=${pageId}${OWNER}`, { waitUntil: "commit", timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  lastDecisions = ((await h<any[]>(page, "engine.decisions")) ?? []).length;
  await page.waitForTimeout(20_000);
  await capture(page, log, `boot ${pageId}`, "wildfire");
}
interface WfRun {
  readonly label: string;
  readonly preset: string;
  readonly zones: readonly { vegetation: string; terrainType: string; droughtLevel: string }[];
  readonly mph: number;
  readonly sparks: readonly { x: number; y: number; zoneIdx: number; tpi: number[] }[];
  readonly acres: readonly [number, number];
}
async function wildfireRun(page: Page, log: Log, run: WfRun): Promise<void> {
  for (const s of run.sparks) await logFromFrame(page, "SparkPlaced", { x: s.x, y: s.y, elevation: 600 });
  await page.waitForTimeout(25_000);
  await capture(page, log, `${run.label}: sparks placed, +25 s`, "wildfire");
  const st = recorded("SimulationStarted");
  Object.assign(st, { preset: run.preset, zones: run.zones, sparks: run.sparks, windSpeed: run.mph * 0.2, wind: { speed: run.mph * 0.2, direction: 0, scaleFactor: 0.2 } });
  await logFromFrame(page, "SimulationStarted", st);
  await page.waitForTimeout(3_000);
  const end = recorded("SimulationEnded");
  end.outcome.zones = end.outcome.zones.map((z: any, i: number) => ({ ...z, burnedAcres: run.acres[i], burnPercentage: (run.acres[i]! / 111_111) * 100 }));
  await logFromFrame(page, "SimulationEnded", end);
  await page.waitForTimeout(35_000);
  await capture(page, log, `${run.label}: ended, +35 s`, "wildfire");
}
const sparkPair = (tpi0: number[], tpi1: number[]) => [
  { x: 0.25, y: 0.5, zoneIdx: 0, tpi: tpi0 },
  { x: 0.75, y: 0.5, zoneIdx: 1, tpi: tpi1 },
];
const FLAT = [0.1, 0.1, 0.1];
const WF: Record<string, readonly WfRun[]> = {
  // PAGES.md (wildfire) 509-516: zone 1 dry hills (photo 1), zone 2 green hills (photo 2); one spark each; Start.
  a2p3: [
    { label: "a2p3 drought: zone 1 Medium Drought, zone 2 No Drought, Foothills, Grass", preset: "plainsTwoZone", zones: [{ vegetation: "Grass", terrainType: "Foothills", droughtLevel: "Medium Drought" }, { vegetation: "Grass", terrainType: "Foothills", droughtLevel: "No Drought" }], mph: 0, sparks: sparkPair(FLAT, FLAT), acres: [16000, 6000] },
    { label: "a2p3 variation: drought AND terrain changed together", preset: "plainsTwoZone", zones: [{ vegetation: "Grass", terrainType: "Mountains", droughtLevel: "Medium Drought" }, { vegetation: "Grass", terrainType: "Plains", droughtLevel: "No Drought" }], mph: 0, sparks: sparkPair(FLAT, FLAT), acres: [17000, 5000] },
  ],
  // PAGES.md (wildfire) 578-588, 618: zones as they are; wind 0 (the snapshot), then 20 mph, same spark.
  a2p4: [
    { label: "a2p4 wind 0 mph", preset: "plainsTwoZone", zones: [{ vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" }, { vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" }], mph: 0, sparks: sparkPair(FLAT, FLAT), acres: [9000, 9000] },
    { label: "a2p4 wind 20 mph", preset: "plainsTwoZone", zones: [{ vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" }, { vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" }], mph: 20, sparks: sparkPair(FLAT, FLAT), acres: [22000, 22000] },
  ],
  // PAGES.md (wildfire) 694-698: zone 1 spark at the bottom of a mountain, zone 2 at the top.
  a2p5: [
    { label: "a2p5 spark bottom (zone 1) vs top (zone 2)", preset: "mountainTwoZoneFixedTerrain", zones: [{ vegetation: "Shrub", terrainType: "Mountains", droughtLevel: "Mild Drought" }, { vegetation: "Shrub", terrainType: "Mountains", droughtLevel: "Mild Drought" }], mph: 0, sparks: sparkPair([-3.25, -1.5, 0.75], [2.5, 1.25, -0.5]), acres: [14000, 6000] },
  ],
};
for (const p of ["a2p3", "a2p4", "a2p5"]) {
  test(`pa0 wildfire fresh ${p}`, async ({ page }) => {
    test.setTimeout(1_800_000);
    const log = newLog(`wildfire-fresh-${p}`);
    lastSeq = 0;
    await bootWildfire(page, p, log);
    for (const r of WF[p]!) await wildfireRun(page, log, r);
  });
}
test("pa0 wildfire continuing a2p3-a2p5", async ({ page }) => {
  test.setTimeout(3_600_000);
  const log = newLog("wildfire-continuing");
  lastSeq = 0;
  for (const p of ["a2p3", "a2p4", "a2p5"]) {
    await bootWildfire(page, p, log);
    for (const r of WF[p]!) await wildfireRun(page, log, r);
  }
});
