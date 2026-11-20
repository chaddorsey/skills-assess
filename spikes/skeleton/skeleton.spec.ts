// Walking skeleton (plan Unit 1): seven probes against the real built
// simulation, each recorded pass/fail with its evidence in
// fixtures/skeleton-results.json. Throwaway code.
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PNG } from "pngjs";
import { installNetworkGuard, type NetworkGuard } from "../../tools/e2e/network-guard";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const UPSTREAM = process.env.HAZBOT_UPSTREAM ?? resolve(ROOT, "upstream/wildfire-model");
const HOST = "http://localhost:5180";
const OTHER_ORIGIN = "http://localhost:5181";

// Rung 1: Concord's Activity 2 page 3 parameters with hazbotRules removed (K5).
const RUNG1 =
  "preset=plainsTwoZone&helitackAvailable=false&fireLineAvailable=false&severeDroughtAvailable=false" +
  "&showBurnIndex=false&forestWithSuppressionAvailable=false&showZoneLines";

const CELLS = [
  { x: 60, y: 40 },
  { x: 20, y: 20 },
  { x: 100, y: 70 },
] as const;

type Rgb = [number, number, number];
const results: Record<string, boolean | boolean[]> = {};
const evidence: Record<string, unknown> = {};
let guard: NetworkGuard;
const allViolations: string[] = [];

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ context }) => {
  guard = await installNetworkGuard(context);
});
test.afterEach(() => {
  allViolations.push(...guard.violations);
  expect(guard.violations, "requests outside localhost and Google Fonts").toEqual([]);
});
test.afterAll(() => {
  const ordered: Record<string, boolean | boolean[] | null> = {};
  for (const n of ["1", "2", "3", "4", "5", "6", "7"]) ordered[n] = results[n] ?? null;
  mkdirSync(resolve(ROOT, "fixtures"), { recursive: true });
  writeFileSync(
    resolve(ROOT, "fixtures/skeleton-results.json"),
    JSON.stringify({ pin: "wildfire-model@10193cc + patches 0001, 0002", probes: ordered, evidence, networkViolations: allViolations }, null, 2) + "\n",
  );
});

const probe = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const member = (window as any).probe[f as string];
    return typeof member === "function" ? member(...(a as unknown[])) : member;
  }, [fn, args] as const) as Promise<T>;

async function open(page: Page, query: string, origin = ""): Promise<void> {
  await page.goto(`${HOST}/index.html?simQuery=${encodeURIComponent(query)}&simOrigin=${encodeURIComponent(origin)}`);
  await expect(page.frameLocator("#sim").locator('[data-testid="start-button"]')).toBeVisible({ timeout: 60_000 });
  if (origin) {
    await page.waitForTimeout(3000);
    return;
  }
  await expect
    .poll(async () => {
      const s = await probe<{ dataReady: boolean; hasCamera: boolean }>(page, "simState");
      return s.dataReady && s.hasCamera;
    }, { timeout: 60_000 })
    .toBe(true);
  // The camera fitter settles over the first frames: wait until a projection stops moving.
  let last = "";
  await expect
    .poll(async () => {
      const p = await probe<{ x: number; y: number }>(page, "projectCell", 60, 40);
      const now = `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
      const stable = now === last;
      last = now;
      return stable;
    }, { timeout: 30_000, intervals: [500] })
    .toBe(true);
}

async function clickAnchor(page: Page, testId: string): Promise<void> {
  const r = await probe<{ x: number; y: number; width: number; height: number }>(page, "anchorRect", testId);
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
}

async function placeSpark(page: Page, cell: { x: number; y: number }): Promise<{ x: number; y: number }[]> {
  await clickAnchor(page, "spark-button");
  const p = await probe<{ x: number; y: number }>(page, "projectCell", cell.x, cell.y);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(300);
  return probe(page, "sparkCells");
}

const started = async (page: Page) => (await probe<{ started: boolean }>(page, "simState")).started;

async function pixel(page: Page, at: { x: number; y: number }): Promise<Rgb> {
  const png = PNG.sync.read(await page.screenshot());
  const scale = png.width / page.viewportSize()!.width;
  const i = (Math.round(at.y * scale) * png.width + Math.round(at.x * scale)) * 4;
  return [png.data[i]!, png.data[i + 1]!, png.data[i + 2]!];
}
const maxDiff = (a: Rgb, b: Rgb) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

test("probe 1 — a log message from the simulation reaches a bare iframe-phone parent", async ({ page }) => {
  results["1"] = false;
  await open(page, RUNG1);
  await clickAnchor(page, "spark-button");
  await expect.poll(async () => (await probe<unknown[]>(page, "logs")).length, { timeout: 10_000 }).toBeGreaterThan(0);
  const logs = await probe<{ name: string }[]>(page, "logs");
  const messages = await probe<string[]>(page, "messages");
  evidence["1"] = { firstLog: logs[0], hostSaw: messages };
  results["1"] = logs.some((l) => l.name === "SparkButtonClicked") && messages.includes("hello");
  expect(results["1"]).toBe(true);
});

test("probe 2 — the Start button's rectangle contains the pixel Playwright clicks to start a run", async ({ page }) => {
  results["2"] = false;
  await open(page, RUNG1);
  await placeSpark(page, CELLS[0]);
  const ours = await probe<{ x: number; y: number; width: number; height: number }>(page, "anchorRect", "start-button");
  // Playwright's own, independent measurement of the same element.
  const theirs = (await page.frameLocator("#sim").locator('[data-testid="start-button"]').boundingBox())!;
  const click = { x: theirs.x + theirs.width / 2, y: theirs.y + theirs.height / 2 };
  const contains = click.x >= ours.x && click.x <= ours.x + ours.width && click.y >= ours.y && click.y <= ours.y + ours.height;
  expect(await started(page)).toBe(false);
  await page.mouse.click(click.x, click.y);
  await expect.poll(() => started(page), { timeout: 5000 }).toBe(true);
  evidence["2"] = { ours, playwright: theirs, clicked: click, startedAfterClick: true };
  results["2"] = contains;
  expect(results["2"]).toBe(true);
});

test("probe 3 — grid cells project to the pixel that places a spark on them", async ({ page }) => {
  results["3"] = false;
  const rows: unknown[] = [];
  let ok = true;
  for (const cell of CELLS) {
    await open(page, RUNG1);
    const pixelAt = await probe<{ x: number; y: number }>(page, "projectCell", cell.x, cell.y);
    const sparks = await placeSpark(page, cell);
    const got = sparks[0];
    const within = !!got && Math.abs(got.x - cell.x) <= 2 && Math.abs(got.y - cell.y) <= 2;
    rows.push({ cell, pixel: pixelAt, spark: got ?? null, within2: within });
    ok = ok && within;
  }
  evidence["3"] = rows;
  results["3"] = ok;
  expect(ok).toBe(true);
});

test("probe 4 — inert on Start blocks keyboard and click; removing it restores both", async ({ page }) => {
  results["4"] = false;
  const ev: Record<string, unknown> = {};
  await open(page, RUNG1);
  await placeSpark(page, CELLS[0]);

  // Blocked.
  expect(await probe(page, "setInert", "start-button", true)).toBe(true);
  ev.focusOnInertStart = await probe(page, "focus", "start-button");
  await probe(page, "focus", "spark-button");
  await page.keyboard.press("Tab");
  ev.tabLandedOnWhileInert = await probe(page, "activeTestId");
  const tabSkipped = ev.tabLandedOnWhileInert !== "start-button";
  if (tabSkipped) {
    // Only press Enter when focus is provably not on some other control we would operate.
    await probe(page, "focus", "start-button");
    await page.keyboard.press("Enter");
  }
  await page.waitForTimeout(400);
  const keyboardBlocked = tabSkipped && !(await started(page));
  await clickAnchor(page, "start-button");
  await page.waitForTimeout(400);
  const clickBlocked = !(await started(page));
  ev.keyboardBlocked = keyboardBlocked;
  ev.clickBlocked = clickBlocked;

  // Restored: keyboard.
  await probe(page, "setInert", "start-button", false);
  await probe(page, "focus", "spark-button");
  await page.keyboard.press("Tab");
  ev.tabLandedOnAfterRestore = await probe(page, "activeTestId");
  if (ev.tabLandedOnAfterRestore !== "start-button") await probe(page, "focus", "start-button");
  ev.focusedBeforeEnter = await probe(page, "activeTestId");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  const keyboardRestored = ev.focusedBeforeEnter === "start-button" && (await started(page));
  ev.keyboardRestored = keyboardRestored;

  // Restored: click, on a fresh load that has had inert set and removed.
  await open(page, RUNG1);
  await placeSpark(page, CELLS[0]);
  await probe(page, "setInert", "start-button", true);
  await clickAnchor(page, "start-button");
  await page.waitForTimeout(300);
  const stillBlocked = !(await started(page));
  await probe(page, "setInert", "start-button", false);
  await clickAnchor(page, "start-button");
  await page.waitForTimeout(400);
  const clickRestored = stillBlocked && (await started(page));
  ev.clickRestored = clickRestored;

  evidence["4"] = ev;
  results["4"] = keyboardBlocked && clickBlocked && keyboardRestored && clickRestored;
  expect(results["4"]).toBe(true);
});

test("probe 5 — a host-constructed engine selects the category the simulation reports", async ({ page }) => {
  results["5"] = false;
  await open(page, `${RUNG1}&hazbotRules=23`);
  await placeSpark(page, CELLS[0]);
  await clickAnchor(page, "start-button");
  await expect.poll(async () => (await probe<{ ended: boolean }>(page, "simState")).ended, { timeout: 420_000, intervals: [2000] }).toBe(true);
  const hazbot = page.frameLocator("#sim").locator('[data-testid="hazbot-button"]');
  await expect(hazbot).toBeEnabled({ timeout: 15_000 });
  await hazbot.click();
  await expect
    .poll(async () => (await probe<{ name: string }[]>(page, "logs")).some((l) => l.name === "HazbotButtonClicked"), { timeout: 10_000 })
    .toBe(true);
  const logs = await probe<{ name: string; data: any; at: number }[]>(page, "logs");
  const config = await probe<any>(page, "simConfig");
  writeFileSync(resolve(ROOT, "fixtures/log-stream-rung1.jsonl"), logs.map((l) => JSON.stringify(l)).join("\n") + "\n");

  // The host engine, built from parts as upstream's replay-fixture.test.ts does —
  // never the singleton, and with defaults from the configuration the
  // simulation loaded rather than from any window.location.
  const up = (p: string) => import(pathToFileURL(resolve(UPSTREAM, "src/hazbot", p)).href);
  const { categoryExpressions, computeCategorySelectionForEngine, Engine } = await up("engine/index.ts");
  const { deriveRangeCc } = await up("wildfire/range-cc.ts");
  const { makeReadingsWindow } = await up("wildfire/run-window.ts");
  const { factorVariables } = await up("wildfire/factor-variables.ts");
  const { simProps } = await up("wildfire/sim-props.ts");
  const { temporalVariables } = await up("wildfire/temporal-variables.ts");
  const { translate } = await up("wildfire/translate.ts");
  const { ruleSets } = await up("rule-sets/index.ts");
  const { deriveWildfireDefaults } = await up("wildfire/derive-defaults.ts");
  const engine: any = new Engine({
    ruleSet: ruleSets["23"],
    requestedRuleSetId: "23",
    factorVariables,
    simProps,
    temporalVariables,
    translate,
    runStartTriggers: ["SimulationStarted"],
    defaults: deriveWildfireDefaults(config),
    readingsWindow: makeReadingsWindow(() => deriveRangeCc(categoryExpressions(engine))),
  });
  const comparisons: unknown[] = [];
  let agree = true;
  let clicks = 0;
  for (const event of logs) {
    if (event.name === "HazbotButtonClicked") {
      clicks++;
      const host = computeCategorySelectionForEngine(engine);
      const same = host.best === event.data.matchedCategory && host.used === event.data.categoryUsed && host.current === event.data.categoryCurrent;
      comparisons.push({ simulation: event.data, host, same });
      agree = agree && same;
    }
    engine.consume({ name: event.name, data: event.data, at: event.at });
  }
  evidence["5"] = { events: logs.length, eventNames: [...new Set(logs.map((l) => l.name))], hazbotClicks: clicks, comparisons, engineActive: engine.isActive };
  results["5"] = clicks >= 1 && agree;
  expect(results["5"]).toBe(true);
});

test("probe 7 — the patch-0002 hook recolours the named cells and nothing else, in both render paths", async ({ page }) => {
  results["7"] = false;
  const block: { x: number; y: number }[] = [];
  for (let x = 58; x <= 62; x++) for (let y = 38; y <= 42; y++) block.push({ x, y });
  const rows: Record<string, unknown> = {};
  let ok = true;
  for (const [label, query] of [["vegetationKeyOff", RUNG1], ["vegetationKeyOn", `${RUNG1}&showVegetationKey=true`]] as const) {
    await open(page, query);
    await page.waitForTimeout(2500); // terrain textures load after the first frames
    const near = await probe<{ x: number; y: number }>(page, "projectCell", 60, 40);
    const far = await probe<{ x: number; y: number }>(page, "projectCell", 20, 20);
    const nearBefore = await pixel(page, near);
    const farBefore = await pixel(page, far);
    await probe(page, "highlight", block, [1, 0, 1, 1]);
    let nearOn: Rgb = nearBefore;
    await expect.poll(async () => maxDiff((nearOn = await pixel(page, near)), nearBefore), { timeout: 10_000 }).toBeGreaterThanOrEqual(40).catch(() => undefined);
    const farOn = await pixel(page, far);
    await probe(page, "clearHighlight");
    let nearCleared: Rgb = nearOn;
    await expect.poll(async () => maxDiff((nearCleared = await pixel(page, near)), nearBefore), { timeout: 10_000 }).toBeLessThanOrEqual(10).catch(() => undefined);
    const row = {
      nearBefore, nearOn, nearCleared, farBefore, farOn,
      nearChange: maxDiff(nearOn, nearBefore),
      farChange: maxDiff(farOn, farBefore),
      nearAfterClear: maxDiff(nearCleared, nearBefore),
    };
    rows[label] = row;
    ok = ok && row.nearChange >= 40 && row.farChange <= 10 && row.nearAfterClear <= 10;
  }
  evidence["7"] = rows;
  results["7"] = ok;
  expect(ok).toBe(true);
});

test("probe 6 — the same page with the simulation cross-origin: which of probes 1–4 still pass", async ({ page }) => {
  await open(page, RUNG1, OTHER_ORIGIN);
  const frame = page.frameLocator("#sim");
  const attempt = (fn: string, ...args: unknown[]) =>
    page.evaluate(([f, a]) => {
      try {
        const value = (window as any).probe[f as string](...(a as unknown[]));
        return { ok: value !== null && value !== false, error: null as string | null };
      } catch (e) {
        return { ok: false, error: String(e) };
      }
    }, [fn, args] as const);

  // 1: the driver (not the host) presses Spark; does the host hear the log?
  await frame.locator('[data-testid="spark-button"]').click();
  await page.waitForTimeout(1500);
  const logs = await probe<{ name: string }[]>(page, "logs");
  const p1 = logs.some((l) => l.name === "SparkButtonClicked");
  const p2 = await attempt("anchorRect", "start-button");
  const p3 = await attempt("projectCell", 60, 40);
  const p4 = await attempt("setInert", "start-button", true);
  evidence["6"] = { order: ["probe 1", "probe 2", "probe 3", "probe 4"], log: logs[0] ?? null, anchorRect: p2, projectCell: p3, setInert: p4 };
  results["6"] = [p1, p2.ok, p3.ok, p4.ok];
});
