// Plan 020, unit WF1 (docs/completion/020-WF1.md): the three wildfire fixes, live in the real page with `engine=causal`.
//
// Runs are SYNTHETIC, by the technique of wildfire-situations.spec.ts and the PA0 path audit (e2e/pa0-path-audit.spec.ts):
// each run's SimulationStarted / SimulationEnded is posted from the simulation frame to the page as the simulation's
// own LARA `log` messages, with the page's intended settings written into the recorded payloads
// (fixtures/wildfire-model/evidence-statement.jsonl). Everything after that is the page's own: the bridge, the record,
// the facts, the policy, the ladder, the statement card.
//
//  Plan 020, unit WF2 (docs/completion/020-WF2.md) changed tests 1 and 3: a2p4 poses ST-W-010 first (was ST-W-008; the
//   page's order, policy/causal.ts STATEMENT_PAGE_ORDER), and nothing is posed at a page's entry (the row waits for a
//   run completed on the page's current visit; was: ST-W-012 posed at a2p5's entry).
//  Test 1 (finding 1): a2p4 is active; wind 0, then 20 mph with the sparks in the same place. After run 1 the statement
//   row poses ST-W-010 (a support of source rules at rung 6, its posing, the card). After run 2 (a fair test of wind,
//   a fire above 6,000 acres, the graph never opened) row 4 points at the graph, wordless, up to rung 5. Rows 2 and 3
//   never act. Named edit (plan 020 unit AP2, docs/completion/020-AP2.md): the approved W-EN-W words are wired, so row 4
//   now climbs up to rung 6 there (its ask D3); was "wordless, up to rung 5". The page was silent here before WF1 (PA0 section 5).
//  Test 2 (finding 2): a2p5, the page's intended first run (one spark in each zone, the preset zones, the PA0 spec's
//   sparks): row 2's question "What were you trying to find out?" is not asked, and its explanation names the rule.
//  Test 3 (finding 3): a continuing student (one browser context, the record carried in localStorage): a run on a2p3,
//   then a2p5. The statement posed at a2p5's entry is in `engine.trace()`, keyed by the a2p5 `rung` entry, naming the
//   a2p3 run that allowed it.
import { readFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const STEP_MS = 60_000;
const SEARCH = "&engine=causal";
const TRYING = "What were you trying to find out?";

const FIXTURE = readFileSync(new URL("../../../fixtures/wildfire-model/evidence-statement.jsonl", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as Record<string, any>);
const recorded = (name: string): any => structuredClone(FIXTURE.find((x) => x.kind === "student-event" && x.name === name)!.data);

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const liveFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html") && !x.url().includes("runSeed="));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
async function logFromFrame(page: Page, action: string, data: unknown): Promise<any> {
  const before = (await record(page)).length;
  await liveFrame(page).evaluate(([a, d]) => window.parent.postMessage({ type: "log", content: { action: a, data: d } }, window.location.origin), [action, data] as const);
  await expect.poll(async () => (await record(page)).slice(before).some((e) => e.kind === "student-event" && e.name === action), { timeout: STEP_MS }).toBe(true);
  return (await record(page)).slice(before).find((e) => e.kind === "student-event" && e.name === action);
}
async function boot(page: Page, pageId: string): Promise<void> {
  await page.goto(`/?page=${pageId}${SEARCH}`, { waitUntil: "commit", timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: pageId, active: true });
}

interface Run {
  readonly preset: string;
  readonly zones: readonly { vegetation: string; terrainType: string; droughtLevel: string }[];
  readonly mph: number;
  readonly sparks: readonly { x: number; y: number; zoneIdx: number; tpi: number[] }[];
  readonly acres: readonly [number, number];
}
// One run, posted as the simulation logs it; returns the SimulationEnded entry.
async function post(page: Page, run: Run): Promise<any> {
  const st = recorded("SimulationStarted");
  Object.assign(st, { preset: run.preset, zones: run.zones, zonesCount: run.zones.length, sparks: run.sparks, windSpeed: run.mph * 0.2, wind: { speed: run.mph * 0.2, direction: 0, scaleFactor: 0.2 } });
  await logFromFrame(page, "SimulationStarted", st);
  const end = recorded("SimulationEnded");
  end.outcome.zones = end.outcome.zones.map((z: any, i: number) => ({ ...z, burnedAcres: run.acres[i], burnPercentage: (run.acres[i]! / 111_111) * 100 }));
  return logFromFrame(page, "SimulationEnded", end);
}
// The PA0 spec's spark pair (one spark in each zone; on a2p5 its tpi classifies "neither", inside the 400 ft margin).
const SPARKS = [
  { x: 0.25, y: 0.5, zoneIdx: 0, tpi: [-3.25, -1.5, 0.75] },
  { x: 0.75, y: 0.5, zoneIdx: 1, tpi: [2.5, 1.25, -0.5] },
];
const PLAINS = { vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" };
const MOUNTAINS = { vegetation: "Shrub", terrainType: "Mountains", droughtLevel: "Mild Drought" };

test.use({ viewport: { width: 1440, height: 900 } });

test("finding 1: a2p4 (wind 0, then 20 mph) is no longer silent: ST-W-010 after run 1 (WF2: was ST-W-008), the graph after run 2", async ({ page }) => {
  test.setTimeout(400_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "a2p4");
  expect((await h<any>(page, "engine.status")).note).toBe("the causal policy is active on this page");

  await post(page, { preset: "plainsTwoZone", zones: [PLAINS, PLAINS], mph: 0, sparks: SPARKS, acres: [9000, 9000] });
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response === null).map((e) => e.statementId), { timeout: STEP_MS }).toEqual(["ST-W-010"]);
  let rec = await record(page);
  const visit = rec.filter((e) => e.kind === "rung").at(-1)!;
  const support = rec.find((e) => e.kind === "support" && e.target === "ST-W-010");
  expect(support).toMatchObject({ intent: "rival", ladderRung: 6, source: "rules", decisionKey: `statement:${visit.seq}` });
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", "ST-W-010", { timeout: STEP_MS });

  const end2 = await post(page, { preset: "plainsTwoZone", zones: [PLAINS, PLAINS], mph: 20, sparks: SPARKS, acres: [22000, 22000] });
  expect((await h<any>(page, "engine.facts")).runs[1].fairTest).toMatchObject({ target: "wind-speed", targetVaried: true, fair: true });
  // The card's episode (rung 6) ends within 30 s, then the 20 s quiet interval; then row 4.
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "support" && e.intent === "notice" && e.target === "graph-tab" && e.decisionKey === `4:${end2.seq}`), { timeout: 120_000, intervals: [1_000] })
    .toBe(true);
  const trace = await h<any[]>(page, "engine.trace");
  const row4 = trace.find((t) => t.row === 4)!;
  expect(row4).toMatchObject({ page: "a2p4", intent: "notice", target: "graph-tab", result: "started" });
  // Named edit (plan 020 unit AP2: D3 approved and wired, row 4 climbs to rung 6 on a2p4): was toContain("up to 5").
  expect(row4.why).toContain("up to 6");
  expect(trace.some((t) => t.row === 2 || t.row === 3)).toBe(false);
  rec = await record(page);
  expect(rec.filter((e) => e.kind === "elicitation")).toEqual([]);
  expect(errors).toEqual([]);
});

test("finding 2: a2p5's intended first run (one spark in each zone, the preset zones) does not raise row 2", async ({ page }) => {
  test.setTimeout(300_000);
  page.setDefaultTimeout(STEP_MS);
  await boot(page, "a2p5");
  await post(page, { preset: "mountainTwoZoneFixedTerrain", zones: [MOUNTAINS, MOUNTAINS], mph: 0, sparks: SPARKS, acres: [14000, 6000] });
  const facts = await h<any>(page, "engine.facts");
  expect(facts.runs[0]).toMatchObject({ atStartingState: true, fairTest: { target: "spark-position", fair: false } });
  // Row 2 asked at once (debounce) before WF1. Wait past the quiet interval and the card's episode: no question.
  await page.waitForTimeout(25_000);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "elicitation" && e.question === TRYING)).toEqual([]);
  expect((await h<any[]>(page, "engine.trace")).some((t) => t.row === 2)).toBe(false);
  expect((await h<any[]>(page, "engine.decisions")).some((d) => d.row === 2)).toBe(false);
});

test("finding 3 (WF2): a continuing student: nothing at a2p5's entry; after a run there the statement is traced (key = the a2p5 rung entry)", async ({ page }) => {
  test.setTimeout(400_000);
  page.setDefaultTimeout(STEP_MS);
  await boot(page, "a2p3");
  const end = await post(page, { preset: "plainsTwoZone", zones: [{ ...PLAINS, droughtLevel: "Medium Drought" }, { ...PLAINS, droughtLevel: "No Drought" }], mph: 0, sparks: SPARKS, acres: [16000, 6000] });
  expect(end.rung).toBe("a2p3");
  // The next page, the same browser context: the record is carried.
  await boot(page, "a2p5");
  // WF2: nothing at the entry (was: ST-W-012 posed here). Past the debounce and the quiet interval: still nothing.
  await page.waitForTimeout(25_000);
  expect((await record(page)).filter((e) => e.kind === "statement" && e.rung === "a2p5")).toEqual([]);
  expect((await h<any[]>(page, "engine.trace")).some((x) => x.row === "statement")).toBe(false);
  const here = await post(page, { preset: "mountainTwoZoneFixedTerrain", zones: [MOUNTAINS, MOUNTAINS], mph: 0, sparks: SPARKS, acres: [14000, 6000] });
  await expect
    .poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response === null && e.rung === "a2p5").map((e) => e.statementId), { timeout: STEP_MS, intervals: [1_000] })
    .toEqual(["ST-W-012"]);
  const rec = await record(page);
  const entry = rec.filter((e) => e.kind === "rung" && e.enteredRung === "a2p5").at(-1)!;
  const t = (await h<any[]>(page, "engine.trace")).find((x) => x.row === "statement")!;
  expect(t).toMatchObject({ page: "a2p5", key: `statement:${entry.seq}`, target: "ST-W-012", intent: "rival", result: "started" });
  expect(t.why).toContain(`first completed run ended at seq ${end.seq} on a2p3`);
  expect(t.why).toContain(`a run was completed on this page during this visit (seq ${here.seq}`);
  const support = rec.find((e) => e.kind === "support" && e.target === "ST-W-012" && e.rung === "a2p5");
  expect(support.decisionKey).toBe(t.key);
});
