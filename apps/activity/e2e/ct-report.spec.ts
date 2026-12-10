// Plan 010, unit C9: the report pages, end to end, over records this spec makes.
//
// Two wildfire pages, each with `engine=causal`, one learner:
//  - A2P5: a run, ST-W-012 posed through the debug handle, a Wonder with a prediction, a
//    second run, then Disagree citing that run (as e2e/statement.spec.ts does);
//  - A2P3: a run with the preset's own set-up, then a run after zone 2's drought is
//    raised one step (the simulation's own terrain panel), nothing else changed.
// Each page's evidence record is read, then the extractor, packets, rule set version 3 (plan 020, RS3) and
// report assembly (the offline replay's own function) are run over the two records as ONE
// learner; the three pages are written to a temporary directory by scripts/ct-pages.mjs and
// the class view, the learner card and the systems page are loaded in the browser.
// A test file may import the reporting package and the replay; the page app may not.
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { FrameLocator, Page } from "@playwright/test";
import { CRITICAL_THINKING_RUBRIC, WILDFIRE_STATEMENTS } from "@hazbot/contracts";
import { readCtRuleSet, reportFile, reportFileText } from "@hazbot/reporting";
import { replay } from "../src/sims/reporting-replay/replay";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";
import { installNetworkGuard } from "../../../tools/e2e/network-guard";

interface Point { x: number; y: number }
interface CellState { grid: { gridWidth: number; gridHeight: number }; zoneIndex: number[]; elevation: number[]; sparks: Point[] }
const SIM = '[data-testid="sim-frame"]';
const ST = "ST-W-012";
const WORDS = WILDFIRE_STATEMENTS.find((r) => r.id === ST)!.words;
const RUN_LIMIT_MS = 40 * 60_000;
const BANDS = [3, 8, 15];
const LEARNER = "learner-e2e";
const LEVEL_WORDS = ["Exploring", "Analyzing", "Integrating", "Extending"];

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const cellState = (page: Page): Promise<CellState> => h<CellState>(page, "bridge.readCellState");
const project = (page: Page, cell: Point): Promise<{ x: number; y: number; visible: boolean } | null> => h(page, "bridge.projectCell", { x: cell.x, y: cell.y });
const simFrame = (page: Page) => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html"));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
const sparkModel = (page: Page): Promise<{ started: boolean; sparks: number; remaining: number }> =>
  simFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { started: !!s.simulationStarted, sparks: s.sparks.length, remaining: s.remainingSparks };
  });

async function boot(page: Page, url: string, expectPage: string, ready: string): Promise<FrameLocator> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction((r) => !!(window as any).__hazbot?.[r] && !!(window as any).__hazbot?.engine, ready, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: expectPage, active: true });
  return sim;
}

// ---- A2P5 helpers (as statement.spec.ts: the terrain is read and sparks are placed by pixel)
function candidates(s: CellState, zone: number, want: "top" | "bottom"): (Point & { standing: number })[] {
  const { gridWidth: W, gridHeight: H } = s.grid;
  const at = (x: number, y: number) => s.elevation[y * W + x]!;
  const R = Math.max(...BANDS);
  const out: (Point & { standing: number })[] = [];
  for (let y = R + 1; y < H - R - 1; y += 2) {
    for (let x = R + 1; x < W - R - 1; x += 2) {
      let inside = true;
      for (let dy = -4; dy <= 4 && inside; dy++) for (let dx = -4; dx <= 4 && inside; dx++) inside = s.zoneIndex[(y + dy) * W + x + dx] === zone;
      if (!inside) continue;
      const e = at(x, y);
      const tpi = BANDS.map((b) => {
        let sum = 0, n = 0;
        for (let dy = -b; dy <= b; dy++) for (let dx = -b; dx <= b; dx++) if (dx * dx + dy * dy <= b * b) { sum += at(x + dx, y + dy); n++; }
        return e - sum / n;
      });
      out.push({ x, y, standing: tpi.reduce((a, b) => a + b, 0) / tpi.length });
    }
  }
  return out.sort((a, b) => (want === "top" ? b.standing - a.standing : a.standing - b.standing));
}

async function under(page: Page, p: Point): Promise<{ page: string; sim: string }> {
  const onPage = await page.evaluate(([x, y]) => {
    const e = document.elementFromPoint(x!, y!) as HTMLElement | null;
    return e ? `${e.tagName}${e.dataset?.testid ? `[${e.dataset.testid}]` : ""}` : "none";
  }, [p.x, p.y]);
  const box = (await page.locator(SIM).boundingBox())!;
  const inSim = await simFrame(page).evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName ?? "none", [p.x - box.x, p.y - box.y]);
  return { page: onPage, sim: inSim };
}

async function steadyPoint(page: Page, cell: Point) {
  let prev = await project(page, cell);
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(300);
    const cur = await project(page, cell);
    if (prev && cur && Math.hypot(cur.x - prev.x, cur.y - prev.y) < 0.5) return cur;
    prev = cur;
  }
  throw new Error(`the camera did not settle over cell ${cell.x},${cell.y}`);
}

async function placeOne(page: Page, sim: FrameLocator, target: Point): Promise<Point | null> {
  const button = sim.locator('[data-testid="spark-button"]');
  for (let tries = 1; tries <= 4; tries++) {
    const before = await sparkModel(page);
    expect(before.started, "no run is open while sparks are placed").toBe(false);
    expect(before.remaining, "the simulation can take another spark").toBeGreaterThan(0);
    if (!(await button.isDisabled())) {
      await button.click();
      await expect(button).toBeDisabled();
    } else {
      await expect.poll(async () => (await button.isDisabled()) && !(await sparkModel(page)).started).toBe(true);
    }
    const at = await steadyPoint(page, target);
    if (!at?.visible) return null;
    const what = await under(page, at);
    if (what.sim !== "CANVAS" || !what.page.startsWith("IFRAME")) return null;
    await page.mouse.click(at.x, at.y);
    try {
      await expect.poll(async () => (await sparkModel(page)).sparks, { timeout: 15_000 }).toBe(before.sparks + 1);
      return (await cellState(page)).sparks.at(-1)!;
    } catch {
      /* the same student action is taken again */
    }
  }
  throw new Error("no spark appeared after four tries");
}

async function clearAll(page: Page, sim: FrameLocator): Promise<void> {
  await sim.locator('[data-testid="clear-all-button"]').click();
  await expect.poll(async () => ((await h<boolean>(page, "bridge.ready")) ? (await cellState(page)).sparks.length : -1), { timeout: 60_000 }).toBe(0);
  await expect.poll(async () => (await sparkModel(page)).sparks).toBe(0);
}

async function placeSparks(page: Page, sim: FrameLocator, lists: (Point & { standing: number })[][]): Promise<void> {
  const next = lists.map(() => 0);
  for (let attempt = 1; attempt <= 8; attempt++) {
    let missed = -1;
    for (let i = 0; i < lists.length && missed < 0; i++) {
      for (;;) {
        const target = lists[i]![next[i]!]!;
        const spark = await placeOne(page, sim, target);
        if (spark === null) {
          next[i]!++;
          if (next[i]! >= 40) throw new Error(`no usable candidate cell in zone ${i}`);
          continue;
        }
        if (Math.abs(spark.x - target.x) > 2 || Math.abs(spark.y - target.y) > 2) missed = i;
        break;
      }
    }
    if (missed < 0) return;
    next[missed]!++;
    if ((await sparkModel(page)).sparks > 0) await clearAll(page, sim);
  }
  throw new Error("could not place the sparks on their cells in eight tries");
}

async function runToEnd(page: Page, sim: FrameLocator): Promise<void> {
  const before = (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").length;
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780);
  await expect
    .poll(async () => (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").length, { timeout: RUN_LIMIT_MS, intervals: [2000] })
    .toBeGreaterThan(before);
  expect((await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").at(-1).data.reason).toBe("ByItself");
}

async function clearForNextRun(page: Page, sim: FrameLocator): Promise<void> {
  const restarts = (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationRestarted").length;
  await sim.locator('[data-testid="restart-button"]').click();
  await expect.poll(async () => (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationRestarted").length, { timeout: 60_000 }).toBeGreaterThan(restarts);
  await expect.poll(async () => (await sparkModel(page)).started, { timeout: 60_000 }).toBe(false);
  await clearAll(page, sim);
}

// ---- A2P3 helpers (as m2.spec.ts)
const SPARKS_A2P3: Point[] = [{ x: 60, y: 80 }, { x: 180, y: 80 }];
async function placeSparksA2p3(page: Page, sim: FrameLocator): Promise<void> {
  for (const spark of SPARKS_A2P3) {
    const has = async (): Promise<boolean> => ((await cellState(page))?.sparks ?? []).some((s) => Math.abs(s.x - spark.x) <= 1 && Math.abs(s.y - spark.y) <= 1);
    if (await has()) continue;
    await sim.locator('[data-testid="spark-button"]').click();
    await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
    const at = (await project(page, spark))!;
    await clickAsStudent(page, at.x, at.y);
    await expect.poll(has, { timeout: 60_000 }).toBe(true);
  }
}
// Zone 2 to Medium Drought through the terrain panel; wind is left as it is.
async function raiseZone2Drought(page: Page, sim: FrameLocator): Promise<void> {
  await sim.locator('[data-testid="terrain-button"]').click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(1);
  await sim.locator('[data-testid="zone-option"]').nth(1).locator("xpath=..").click();
  await expect(sim.locator('[data-testid="zone-option"]').nth(1)).toBeChecked();
  await sim.locator('[data-testid="terrain-panel-container"]').getByText("Medium Drought", { exact: true }).click();
  await sim.locator('[data-testid="terrain-next"]').click();
  await expect(sim.locator('[data-testid="terrain-wind"]')).toHaveCount(1);
  await sim.locator('[data-testid="terrain-panel-container"]').getByText("OK!", { exact: true }).click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(0);
  const set = await simFrame(page).evaluate(() => (window as any).sim.zones.map((z: any) => z.droughtLevel));
  expect(set[1], "zone 2's drought is higher than zone 1's").toBeGreaterThan(set[0]);
  // The cells are rebuilt after the terrain changes, and until then the bridge
  // reads no sparks although the simulation still holds them (as m2.spec.ts's
  // setUpFairTest, 3d5c92d). Without this wait placeSparksA2p3 saw no spark,
  // pressed the Spark button the simulation had disabled (both sparks still
  // held) and waited out the test's limit (2026-12-05, run gfc1: 17 min on
  // the disabled button; docs/completion/E2E-GATE-2026-12-05.md).
  await page.waitForFunction(
    () => {
      const frame = document.querySelector('[data-testid="sim-frame"]') as HTMLIFrameElement;
      const held = ((frame.contentWindow as any).sim.sparks ?? []).length;
      return ((window as any).__hazbot.bridge.readCellState()?.sparks ?? []).length === held;
    },
    undefined,
    { timeout: 60_000, polling: 250 },
  );
}

test("two wildfire pages, one learner: a report, three pages, and every rating traced to the records", async ({ page, context, browser }) => {
  test.setTimeout(4 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  // ---- page one, A2P5: runs and a posed statement answered
  const simA = await boot(page, "/?page=a2p5&engine=causal", "a2p5", "statement");
  const terrain = await cellState(page);
  const base0 = candidates(terrain, 0, "bottom");
  const top1 = candidates(terrain, 1, "top");
  const top0 = candidates(terrain, 0, "top");
  const base1 = candidates(terrain, 1, "bottom");
  await placeSparks(page, simA, [top0, base1]);
  await runToEnd(page, simA);
  await h(page, "statement.pose", ST);
  const card = page.getByTestId("statement-card");
  await expect(page.getByTestId("statement-card-text")).toHaveText(WORDS);
  await page.getByTestId("statement-wonder").click();
  await card.getByRole("textbox", { name: "If I", exact: true }).fill("put the spark at the bottom of the slope");
  await card.getByRole("textbox", { name: "then", exact: true }).fill("the fire");
  await card.getByRole("textbox", { name: "will", exact: true }).fill("spread faster up the hill");
  await card.getByRole("textbox", { name: "because", exact: true }).fill("the flames are close to the plants above them");
  await page.getByTestId("statement-save-prediction").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
  await clearForNextRun(page, simA);
  await placeSparks(page, simA, [base0, top1]);
  await runToEnd(page, simA);
  const run2 = (await h<any>(page, "engine.facts")).runs[1];
  await page.getByTestId("statement-disagree").click();
  await card.getByRole("combobox", { name: "Which run is your evidence?" }).selectOption(String(run2.run));
  await page.getByTestId("statement-use-run").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
  const entriesA = await record(page);
  await page.close();

  // ---- page two, A2P3: two runs differing in one setting
  // A new browser context: the record persists in the origin's storage, so a second page in the
  // same context would continue the first page's record (one session id), not start its own.
  const contextB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const guardB = await installNetworkGuard(contextB);
  const pageB = await contextB.newPage();
  pageB.on("pageerror", (e) => errors.push(String(e)));
  const simB = await boot(pageB, "/?page=a2p3&engine=causal", "a2p3", "engine");
  await placeSparksA2p3(pageB, simB);
  await runToEnd(pageB, simB);
  await simB.locator('[data-testid="restart-button"]').click();
  await expect.poll(async () => (await sparkModel(pageB)).started, { timeout: 60_000 }).toBe(false);
  await raiseZone2Drought(pageB, simB);
  await placeSparksA2p3(pageB, simB);
  await runToEnd(pageB, simB);
  expect((await h<any>(pageB, "engine.facts")).runs).toHaveLength(2);
  const entriesB = await record(pageB);
  await pageB.close();
  await contextB.close();

  // ---- the report: extractor, packets, rule set 3, assembly, over the two records as one learner
  const sessionOf = (entries: any[]): string => entries.find((e) => e.kind === "session").sessionId;
  const records = new Map<string, any[]>([[sessionOf(entriesA), entriesA], [sessionOf(entriesB), entriesB]]);
  expect(records.size).toBe(2);
  const ruleSet = readCtRuleSet(JSON.parse(readFileSync(new URL("../../../packages/reporting/rules/ct-rules-3.json", import.meta.url), "utf8")));
  const inputs = [
    { source: "e2e a2p5", sim: "wildfire-model", page: "a2p5", learner: LEARNER, sessionId: sessionOf(entriesA), entries: entriesA },
    { source: "e2e a2p3", sim: "wildfire-model", page: "a2p3", learner: LEARNER, sessionId: sessionOf(entriesB), entries: entriesB },
  ];
  const result = replay(inputs, ruleSet);
  const file = reportFile(result.report, result.profile, ruleSet);
  const report = file.report;
  expect(report.learners).toHaveLength(1);
  expect(report.learners[0]!.activities.map((a) => a.activity.page).sort()).toEqual(["a2p3", "a2p5"]);

  // every rating names a rule id and a rule set version, and its items exist; a level has items
  const itemIds = new Set(report.items.map((i) => i.id));
  const ratings = report.learners[0]!.activities.concat(report.learners[0]!.simulations as any).flatMap((s: any) =>
    s.indicators.filter((i: any) => i.indicator.framework === "critical-thinking").map((i: any) => i.rating),
  );
  expect(ratings).toHaveLength(9 * 3);
  for (const r of ratings) {
    expect(r).not.toBeNull();
    expect(r.rule).toMatch(/\S/);
    expect(r.ruleSet).toEqual({ id: "ct-rules", version: 3 });
    for (const id of r.basis) expect(itemIds.has(id), `${r.indicator} rests on item ${id}`).toBe(true);
    if (r.state === "level") expect(r.basis.length).toBeGreaterThanOrEqual(1);
  }
  const states = ratings.map((r: any) => r.state);
  expect(states).toContain("level");
  expect(states.some((s: string) => s === "no-opportunity" || s === "not-enough-evidence")).toBe(true);

  // every item links to sequence numbers that exist in the record of its own session
  const seqsExist = (sessionId: string, seqs: readonly number[]): boolean => {
    const entries = records.get(sessionId);
    return entries !== undefined && seqs.every((s) => entries[s - 1]?.seq === s);
  };
  expect(report.items.length).toBeGreaterThan(0);
  for (const it of report.items) expect(seqsExist(it.sessionId, it.seqs), `item ${it.id}`).toBe(true);

  // ---- the three pages, in a temporary directory, served to the browser by route
  const out = mkdtempSync(join(tmpdir(), "ct-pages-e2e-"));
  const jsonPath = join(out, "report.json");
  const fs = await import("node:fs");
  fs.writeFileSync(jsonPath, reportFileText(file));
  const gen = await import(pathToFileURL(new URL("../../../scripts/ct-pages.mjs", import.meta.url).pathname).href);
  const pagesDir = join(out, "pages");
  gen.generate({ input: jsonPath, outDir: pagesDir });
  const viewer = await context.newPage();
  viewer.on("pageerror", (e) => errors.push(String(e)));
  await viewer.route("**/ct-report/*", (route) => {
    const name = new URL(route.request().url()).pathname.split("/").pop()!;
    return route.fulfill({ status: 200, contentType: "text/html", body: fs.readFileSync(join(pagesDir, name), "utf8") });
  });

  // every evidence item shown anywhere carries session and seq data that exist in the records
  const checkShownItems = async (p: Page): Promise<number> => {
    const shown = await p.locator("li.ev").evaluateAll((els) => els.map((e) => ({ session: e.getAttribute("data-session")!, seqs: e.getAttribute("data-seqs")!.split(",").map(Number), marks: [...e.querySelectorAll(".seq")].map((m) => `${m.getAttribute("data-session")}:${m.getAttribute("data-seq")}`) })));
    for (const s of shown) {
      expect(seqsExist(s.session, s.seqs), `shown item ${s.session} ${s.seqs}`).toBe(true);
      expect(s.marks).toEqual(s.seqs.map((n) => `${s.session}:${n}`));
    }
    return shown.length;
  };

  // class view: per simulation, evidence for a level cell, then per activity
  await viewer.goto("/ct-report/class-view.html");
  await expect(viewer.locator("#sim")).toHaveValue("wildfire-model");
  const levelCell = viewer.locator("button.cellbtn").filter({ has: viewer.locator(".chip.l1, .chip.l2, .chip.l3, .chip.l4") }).first();
  await levelCell.click();
  await expect(viewer.locator("#detail")).toBeVisible();
  expect(await checkShownItems(viewer)).toBeGreaterThan(0);
  expect(await viewer.locator("main").innerText()).not.toContain("draft rules");
  await viewer.locator("#actbtn").click();
  await expect(viewer.getByText(/\d of 9 indicators offered/).first()).toBeVisible();
  expect(await viewer.locator("h3", { hasText: "Activity a2p3" }).count()).toBe(1);
  expect(await viewer.locator("h3", { hasText: "Activity a2p5" }).count()).toBe(1);
  await viewer.locator("button.cellbtn").filter({ has: viewer.locator(".chip.l1, .chip.l2, .chip.l3, .chip.l4") }).first().click();
  expect(await checkShownItems(viewer)).toBeGreaterThan(0);

  // class overview to the learner's card and back
  await viewer.locator("tbody th a", { hasText: LEARNER }).first().click();
  await expect(viewer).toHaveURL(/learner-card\.html#learner-e2e$/);
  await expect(viewer.getByRole("heading", { name: `Learner card: ${LEARNER}` })).toBeVisible();
  expect(await checkShownItems(viewer)).toBeGreaterThan(0);
  const cardText = await viewer.locator("main").innerText();
  expect(cardText).toContain("reviewed rules");
  // Plan 020, unit RS4 (decisions review round 3, 2026-12-09, item RS3-limits; an addition): the report file carries rule
  // set 3's `approved` record, and the card says it.
  expect(file.ruleSet.approved?.rules).toHaveLength(12);
  expect(cardText).toContain("reviewed rules (12 approved by the owner on 2026-12-09, the others not)");
  for (const r of file.rules) expect(cardText, "the rule id is reference detail, not the label").not.toContain(r.id);
  // the verbatim descriptor of each level shown
  const blocks = await viewer.locator(".desc").evaluateAll((els) => els.map((e) => ({ part: e.querySelector(".desc-part")!.textContent!, text: e.querySelector(".desc-text")!.textContent! })));
  expect(blocks.length).toBeGreaterThan(0);
  for (const b of blocks) {
    const [part, , level] = b.part.trim().split(/\s+/);
    expect(CRITICAL_THINKING_RUBRIC.cells.find((c) => c.part === part && c.level === level)?.text).toBe(b.text);
  }
  // the reference detail holds a rule id and the rule set version
  const refs = await viewer.locator("details.ref div").allTextContents();
  expect(refs.some((t) => /^Rule: \S+/.test(t))).toBe(true);
  expect(refs.some((t) => t === "Rule set: ct-rules version 3 (reviewed)")).toBe(true);
  await viewer.getByRole("link", { name: /Class overview/ }).first().click();
  await expect(viewer).toHaveURL(/class-view\.html$/);

  // systems page: its own page, no level word, a count with its opportunity
  await viewer.goto(`/ct-report/systems-reasoning.html#${LEARNER}`);
  await expect(viewer.getByRole("heading", { name: "Systems reasoning" })).toBeVisible();
  const sysText = await viewer.locator("body").innerText();
  for (const w of LEVEL_WORDS) expect(sysText).not.toContain(w);
  expect(await viewer.locator("button.cellbtn").count()).toBe(6);
  expect(sysText).toMatch(/pieces?/);
  await viewer.locator("button.cellbtn").first().click();
  await checkShownItems(viewer);
  expect(errors).toEqual([]);
  expect(guardB.violations).toEqual([]);
});
