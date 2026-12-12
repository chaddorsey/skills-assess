// Plan 018, unit FT2 (docs/completion/018-FT2.md): the triad RULES in a browser, behind `triads=1` with `family=1`.
// The spec never calls a debug handle to make something happen; it plays the student (clicks) and reads the record.
//
// Test 1 (flood, A1P7; `claims=1&statements=1&facts=1&tiers=1&situations=1&opening=beside&family=1&triads=1`):
// the student sets Heavy rain and a Long storm and cuts the run early with Restart (hour 20 or later); then Light rain
// and a Medium storm, cut early the same way; then Heavy and Long again, watched past hour 111 and cut with Restart.
// Two consecutive runs differ in two settings and no two runs in exactly one, so before the cut's moment the student
// is at P3 for ST-F-001 (path-position.ts); the moment's R-card for ST-F-001 is replaced by R-triad TR-F-01 (ST-F-001,
// ST-F-002, PROP-F-O1; the synthetic expectation: src/engine/external/flood-triad-rule.test.ts and the probe recorded
// in the note). The scheduler delivers it 20 s after the cut (the run is closed; one card; quiet): one `support` from
// the rules (presenter sibling, decisionKey `R-triad:<moment seq>:TR-F-01`), the family enters and holds three signs
// in one showSigns. Picture 01. The student picks the rabbit's PROP-F-O1 (a proposal, in the store since FT2): its
// card opens with the opinion answer (picture 02); the student chooses it; the answer takes up the support.
// Test 2 (wildfire, A2P5, `engine=causal&family=1&triads=1`, single signs retired): one run (a spark in each zone,
// the student opens the graph (plan 030 WR2: so wildfire's graph row 4 does not take the run's end; see
// openGraphAsStudent), Start, burns out); the engine's statement row poses ST-W-012 ON THE CARD (no triad targets it; with the family on
// and no `signs=1`, no single sign: support presenter activity, no family action). The student answers Wonder and
// reloads: on the new visit the student makes one run again (plan 030 WR2, the owner's round-8 R8-ft2 = here: since
// plan 020 WF2, commit 44545ff2, the row poses only after a run completed on the current visit, "no run has been
// completed on this page during this visit"; the spec's visit 2 ran none, so it waited 300 s for a posing that could not
// come, and failed in docs/completion/030-WR.md's batch), then the row decides ST-W-011 and the wildfire triad rule
// (engine/policy/causal.ts decideTriad) shows TR-W-04 (ST-W-011, ST-W-012, ST-W-013) with the row's support (presenter
// sibling, decisionKey `statement:<visit>`). Picture 03. The student picks ST-W-013; its card opens (picture 04). The
// page runs with wildfire's defaults profile (apps/activity/src/defaults.ts: cards=1, notebook=1, starters=1 and the
// rest, merged into the URL's switches). WR2 also holds this test to 5 minutes with bounded waits (was: 15 min + 80 min).
//
// Pictures to docs/completion/018-FT2-shots/.
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { ACTION_SPECS, FLOOD_PROPOSAL_STATEMENTS, FLOOD_SIGN_WORDINGS, FLOOD_STATEMENTS, WILDFIRE_SIGN_WORDINGS, WILDFIRE_STATEMENTS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

interface Point { x: number; y: number }
interface CellState {
  grid: { gridWidth: number; gridHeight: number };
  zoneIndex: number[];
  elevation: number[];
  sparks: Point[];
}
const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const RUN_MS = 600_000;
const RUN_LIMIT_MS = 40 * 60_000;
// Plan 030 WR2: the wildfire test's bounds (the whole test 5 minutes; a page load, a run, a posing each bounded).
const WF_TEST_MS = 300_000;
const WF_LOAD_MS = 90_000;
const WF_RUN_MS = 60_000;
// A posing after a run's end (it030wr2a: none within 45 s of the end on visit 1, the engine's thinking-box support
// spoke first; the budget's quiet interval is 20 s, ENGINE_BUDGET). The note records how long each took.
const WF_POSE_MS = 110_000;
const BANDS = [3, 8, 15];
const SHOTS = new URL("../../../docs/completion/018-FT2-shots/", import.meta.url);
const fw = (id: string) => [...FLOOD_STATEMENTS, ...FLOOD_PROPOSAL_STATEMENTS].find((r) => r.id === id)!.words;
// A flood sign shows the approved sign wording where there is one, else the table's words (statement-family.ts).
const fs = (id: string) => (FLOOD_SIGN_WORDINGS as Record<string, string>)[id] ?? fw(id);
const ww = (id: string) => WILDFIRE_STATEMENTS.find((r) => r.id === id)!.words;
const notes: Record<string, unknown> = {};

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;

const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const cellState = (page: Page): Promise<CellState> => h<CellState>(page, "bridge.readCellState");

// ---- flood helpers (flood-situations.spec.ts)
// The simulation's frame, through the iframe element itself (its URL is not relied on).
const floodFrame = async (page: Page): Promise<Frame> => {
  const frame = await (await page.locator(SIM).elementHandle())?.contentFrame();
  if (!frame) throw new Error("flood frame not found");
  return frame;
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
  // Playwright's click on the menu option: a pointer click at the option's centre (clickAsStudent) did not change
  // the storm on a1p7 after a Restart (four tries each, recorded in docs/completion/018-FT2.md).
  await sim.getByRole("option", { name: word, exact: true }).click();
  await expect(sim.getByRole("option")).toHaveCount(0);
  await expect(sim.locator(".MuiBackdrop-root, .MuiPopover-root, .MuiMenu-root")).toHaveCount(0, { timeout: 10_000 });
}
const count = async (page: Page, name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;
// One run as the student: the settings, Start, watched to hour `hour`, then Restart (a cut).
async function runAndCut(page: Page, sim: FrameLocator, rain: string, storm: string, days: number, hour: number): Promise<void> {
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeEnabled({ timeout: 60_000 });
  const daysNow = async () => (await floodFrame(page)).evaluate(() => (window as any).stores.simulation.rainDurationInDays);
  // As a student would: set the controls, and set them again if the simulation (just restarted) did not take them.
  for (let i = 0; i < 4; i++) {
    await slideTo(page, sim, "rain-intensity", rain);
    await pickStorm(page, sim, storm);
    try {
      await expect.poll(daysNow, { timeout: 5_000 }).toBe(days);
      break;
    } catch {
      notes[`storm.retry.${storm}.${i}`] = await daysNow();
      await page.waitForTimeout(1_000);
    }
  }
  await expect.poll(daysNow, { timeout: 30_000 }).toBe(days);
  const started = await count(page, "SimulationStarted");
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(() => count(page, "SimulationStarted"), { timeout: 60_000, intervals: [200] }).toBe(started + 1);
  await (await floodFrame(page)).waitForFunction((x) => (window as any).stores.simulation.timeInHours >= x, hour, { polling: 100, timeout: RUN_MS });
  const restarted = await count(page, "SimulationRestarted");
  await clickCentre(page, sim.locator('[data-testid="restart-button"]'));
  await expect.poll(() => count(page, "SimulationRestarted"), { timeout: 30_000, intervals: [100] }).toBe(restarted + 1);
}

// Click sign `slot`'s hit area at its live centre (the boards bob; flood-triads.spec.ts).
async function pickSign(page: Page, slot: number) {
  await page.waitForFunction((s) => {
    const a = (window as any).__hazbot.family.hitAreas();
    return !!a && !!a[s];
  }, slot, { timeout: 120_000 });
  await page.waitForTimeout(300);
  const centre = await page.evaluate((s) => {
    const r = (window as any).__hazbot.family.hitAreas()[s];
    const x = r.x + r.w / 2;
    const y = r.y + r.h / 2;
    return { x, y, slot: (document.elementFromPoint(x, y) as HTMLElement | null)?.dataset.slot ?? null };
  }, slot);
  expect(centre.slot).toBe(String(slot));
  await page.mouse.click(centre.x, centre.y);
  await page.waitForFunction((s) => (window as any).__hazbot.family.picked() === s, slot, { timeout: 30_000 });
  await page.mouse.move(700, 880);
}
const threeSignsUp = (page: Page) =>
  page.waitForFunction(() => {
    const a = (window as any).__hazbot.family.hitAreas();
    return !!a && !!a[0] && !!a[1] && !!a[2];
  }, undefined, { timeout: 120_000 });
const noOperate = (rec: any[]) => {
  const types = rec.filter((e) => e.kind === "action-dispatched").map((e) => e.action.type as ActionType);
  expect(types.map((t) => ACTION_SPECS[t].tier)).not.toContain("operate");
  expect(types).not.toContain("say");
  expect(types).not.toContain("setPrompt");
  return types;
};

// ---- wildfire helpers (statement-family.spec.ts, copied: importing a spec file would register its tests)

function candidates(s: CellState, zone: number, want: "top" | "bottom"): (Point & { standing: number })[] {
  const { gridWidth: W, gridHeight: H } = s.grid;
  const at = (x: number, y: number) => s.elevation[y * W + x]!;
  const R = Math.max(...BANDS);
  const out: (Point & { standing: number })[] = [];
  for (let y = R + 1; y < H - R - 1; y += 2) {
    for (let x = R + 1; x < W - R - 1; x += 2) {
      // Away from the zone's edge: every cell within 4 is the same zone.
      let inside = true;
      for (let dy = -4; dy <= 4 && inside; dy++) for (let dx = -4; dx <= 4 && inside; dx++) inside = s.zoneIndex[(y + dy) * W + x + dx] === zone;
      if (!inside) continue;
      const e = at(x, y);
      const tpi = BANDS.map((b) => {
        let sum = 0;
        let n = 0;
        for (let dy = -b; dy <= b; dy++) for (let dx = -b; dx <= b; dx++) if (dx * dx + dy * dy <= b * b) { sum += at(x + dx, y + dy); n++; }
        return e - sum / n;
      });
      out.push({ x, y, standing: tpi.reduce((a, b) => a + b, 0) / tpi.length });
    }
  }
  return out.sort((a, b) => (want === "top" ? b.standing - a.standing : a.standing - b.standing));
}


interface Projected { x: number; y: number; visible: boolean }
const project = (page: Page, cell: Point): Promise<Projected | null> => h<Projected | null>(page, "bridge.projectCell", { x: cell.x, y: cell.y });
const simFrame = (page: Page) => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html"));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
// The simulation's own model, read only: whether a spark can be added now.
const sparkModel = (page: Page): Promise<{ started: boolean; sparks: number; remaining: number }> =>
  simFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { started: !!s.simulationStarted, sparks: s.sparks.length, remaining: s.remainingSparks };
  });

// What sits under a page point: on our page (it must be the simulation's
// iframe, nothing of ours over it) and inside the simulation (its canvas).
async function under(page: Page, p: Point): Promise<{ page: string; sim: string }> {
  const onPage = await page.evaluate(([x, y]) => {
    const e = document.elementFromPoint(x!, y!) as HTMLElement | null;
    return e ? `${e.tagName}${e.dataset?.testid ? `[${e.dataset.testid}]` : ""}` : "none";
  }, [p.x, p.y]);
  const box = (await page.locator(SIM).boundingBox())!;
  const inSim = await simFrame(page).evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName ?? "none", [p.x - box.x, p.y - box.y]);
  return { page: onPage, sim: inSim };
}

// The cell's pixel once the camera has stopped moving: two readings 300 ms
// apart within half a pixel (an engine `view` may be flying the camera).
async function steadyPoint(page: Page, cell: Point): Promise<Projected | null> {
  let prev = await project(page, cell);
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(300);
    const cur = await project(page, cell);
    if (prev && cur && Math.hypot(cur.x - prev.x, cur.y - prev.y) < 0.5) return cur;
    prev = cur;
  }
  throw new Error(`the camera did not settle over cell ${cell.x},${cell.y}`);
}

// Whether the simulation's graph panel is open (ChartTabShown is the last of
// the two panel events in the stream).
const graphOpen = async (page: Page): Promise<boolean> => {
  const names = (await h<any[]>(page, "events")).map((e) => e.name).filter((n: string) => n === "ChartTabShown" || n === "ChartTabHidden");
  return names.at(-1) === "ChartTabShown";
};

// Plan 030 WR2: the student opens the simulation's graph (its own tab, as e2e/claims-demo.spec.ts opens it), unless it
// is open. Wildfire's engine row 4 (engine/policy/causal.ts: "fair test, a fire large enough to show on the graph, graph
// never opened by the student") outranks the statement row; on a run whose fire grew past 6,000 acres in a zone it took
// the run's end with its graph-tab episode and no statement came within 110 s (attempt it030wr2b; on it030wrb's run the
// statement came, so the fire's size decides). A student who has looked at the graph is the case this test is about.
async function openGraphAsStudent(page: Page, sim: FrameLocator): Promise<void> {
  if (await graphOpen(page)) return;
  await sim.locator('[data-testid="right-panel"] #base').click({ timeout: 30_000 });
  await expect.poll(() => graphOpen(page), { timeout: 30_000 }).toBe(true);
}

// Recent record entries, compactly, for a diagnosis.
const recent = async (page: Page, sinceAt: number): Promise<string[]> =>
  (await record(page))
    .filter((e) => e.at >= sinceAt)
    .map((e) => `${e.seq}@${e.at - sinceAt}ms ${e.kind}${e.name ? `:${e.name}` : ""}${e.action ? `:${e.action.type}` : ""}${e.intent ? `:${e.intent}/${e.target}/r${e.ladderRung}` : ""}`);

// One spark on `target`, as a student places it: press Spark when the
// simulation can take a spark, wait until it is in spark mode, then click the
// cell's pixel once the camera is still and nothing covers it. If no spark
// appears, the same student action is taken again (press Spark again if the
// simulation left spark mode, else click again), at most four times; every
// miss is written to the notes with what was under the point and what the
// record shows. Returns the spark, or null when the cell is not on screen.
async function placeOne(page: Page, sim: FrameLocator, target: Point, label: string): Promise<Point | null> {
  const button = sim.locator('[data-testid="spark-button"]');
  const misses: unknown[] = [];
  for (let tries = 1; tries <= 4; tries++) {
    const before = await sparkModel(page);
    expect(before.started, "no run is open while sparks are placed").toBe(false);
    expect(before.remaining, "the simulation can take another spark").toBeGreaterThan(0);
    // Spark mode: press the button only when it is really enabled (a disabled
    // button ignores the press, and then "disabled" proves nothing).
    if (!(await button.isDisabled())) {
      await button.click();
      await expect(button).toBeDisabled();
    } else {
      // Disabled with sparks to spare and no run open: still in spark mode
      // from the previous try (a click that placed nothing leaves it on).
      await expect.poll(async () => (await button.isDisabled()) && !(await sparkModel(page)).started).toBe(true);
    }
    const at = await steadyPoint(page, target);
    if (!at?.visible) {
      notes[`${label}.offscreen`] = target;
      return null;
    }
    // Something over the cell's pixel (the simulation's own graph panel, which
    // the engine's graph-tab ladder opens at rung 4, slides over the right of
    // the terrain): a student would not click there; the next candidate is used.
    const what = await under(page, at);
    // Evidence for the diagnosis (T3.md): where a fixed cell in the middle of
    // the terrain projects now, and whether the graph panel is open.
    const ref = await project(page, { x: 120, y: 80 });
    notes[`${label}.clickedAt`] = { target, at: { x: +at.x.toFixed(1), y: +at.y.toFixed(1) }, under: what, ref: ref && { x: +ref.x.toFixed(1), y: +ref.y.toFixed(1) }, graphOpen: await graphOpen(page) };
    if (what.sim !== "CANVAS" || !what.page.startsWith("IFRAME")) {
      notes[`${label}.covered`] = { target, at, under: what };
      return null;
    }
    const t0 = Date.now();
    const clickedAt = (await record(page)).at(-1)?.at ?? 0;
    await page.mouse.click(at.x, at.y);
    try {
      await expect.poll(async () => (await sparkModel(page)).sparks, { timeout: 15_000 }).toBe(before.sparks + 1);
      if (misses.length) notes[`${label}.misses`] = misses;
      return (await cellState(page)).sparks.at(-1)!;
    } catch {
      misses.push({
        try: tries,
        clicked: at,
        under: what,
        afterMs: Date.now() - t0,
        buttonDisabled: await button.isDisabled(),
        model: await sparkModel(page),
        nowAt: await project(page, target),
        record: await recent(page, clickedAt),
      });
      notes[`${label}.misses`] = misses;
    }
  }
  throw new Error(`${label}: no spark appeared after four tries: ${JSON.stringify(misses)}`);
}

// One spark per target list, in order. A spark that lands more than two cells
// from its target (the cell hidden behind a ridge, say) is undone with Clear
// All and the next candidate is tried; so is a cell the camera does not show.
// Returns the cells the sparks landed on.
async function placeSparks(page: Page, sim: FrameLocator, lists: (Point & { standing: number })[][], label: string): Promise<Point[]> {
  const next = lists.map(() => 0);
  for (let attempt = 1; attempt <= 8; attempt++) {
    const placed: Point[] = [];
    let missed = -1;
    for (let i = 0; i < lists.length && missed < 0; i++) {
      for (;;) {
        const target = lists[i]![next[i]!]!;
        const spark = await placeOne(page, sim, target, `${label}.zone${i}.attempt${attempt}.c${next[i]}`);
        if (spark === null) {
          // Not on screen, or covered: nothing was placed; try the zone's next candidate.
          notes[`${label}.zone${i}.skipped`] = [...((notes[`${label}.zone${i}.skipped`] as unknown[]) ?? []), { target, landed: null }];
          next[i]!++;
          if (next[i]! >= 40) throw new Error(`${label}: no usable candidate cell in zone ${i}`);
          continue;
        }
        if (Math.abs(spark.x - target.x) > 2 || Math.abs(spark.y - target.y) > 2) {
          notes[`${label}.zone${i}.skipped`] = [...((notes[`${label}.zone${i}.skipped`] as unknown[]) ?? []), { target, landed: spark }];
          missed = i;
        } else placed.push(spark);
        break;
      }
    }
    if (missed < 0) return placed;
    next[missed]!++;
    if ((await sparkModel(page)).sparks > 0) await clearAll(page, sim);
  }
  throw new Error("could not place the sparks on their cells in eight tries");
}

// The simulation's own Clear All; then wait until its model holds no spark
// and the bridge reads it again.
async function clearAll(page: Page, sim: FrameLocator): Promise<void> {
  await sim.locator('[data-testid="clear-all-button"]').click();
  await expect
    .poll(async () => ((await h<boolean>(page, "bridge.ready")) ? (await cellState(page)).sparks.length : -1), { timeout: 60_000 })
    .toBe(0);
  await expect.poll(async () => (await sparkModel(page)).sparks).toBe(0);
}

// Start, and wait for the run to burn out by itself (`limit`: plan 030 WR2's bounded wait for the wildfire test).
async function runToEnd(page: Page, sim: FrameLocator, limit = RUN_LIMIT_MS): Promise<void> {
  const before = (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").length;
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780); // parked on the page margin, off every control
  await expect
    .poll(async () => (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").length, { timeout: limit, intervals: [2000] })
    .toBeGreaterThan(before);
  const ended = (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").at(-1);
  expect(ended.data.reason).toBe("ByItself");
}


test.use({ viewport: { width: 1440, height: 900 } });
test.afterAll(() => {
  console.log(`FT2-NOTES ${JSON.stringify(notes)}`);
});

test("flood A1P7: at P3, the cut's moment raises R-triad TR-F-01 in place of ST-F-001's card; three signs; the pick of PROP-F-O1 opens its card with the opinion answer", async ({ page }) => {
  test.setTimeout(LOAD_MS + 3 * RUN_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=flooding-model&page=a1p7&claims=1&statements=1&facts=1&tiers=1&situations=1&opening=beside&family=1&triads=1");
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(async () => (await floodFrame(page)).evaluate(() => !!(window as any).sim?.dataReady).catch(() => false), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family && !!(window as any).__hazbot?.triads && !!(window as any).__hazbot?.floodChooser, undefined, { timeout: 600_000 });
  expect(await h<boolean[]>(page, "family.offstage")).toEqual([true, true, true]);

  // Two early cuts differing in two settings, then a cut past the peak.
  await runAndCut(page, sim, "Heavy", "Long", 3, 20);
  // A Medium storm (2 days); it differs from the first run in two settings, as Short would.
  await runAndCut(page, sim, "Light", "Medium", 2, 20);
  await runAndCut(page, sim, "Heavy", "Long", 3, 111);
  let rec = await record(page);
  const starts = rec.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => [e.data.rainIntensity, e.data.stormDuration, e.data.startingWaterLevel]);
  expect(starts).toEqual([
    ["heavy", 3, "medium"],
    ["light", 2, "medium"],
    ["heavy", 3, "medium"],
  ]);
  const cutAt = rec.filter((e) => e.kind === "student-event" && e.name === "SimulationRestarted").at(-1).at;

  // Within 30 s of the cut: the triad's support and its three signs.
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.action.type === "showSigns"), { timeout: 45_000, intervals: [250] }).toBe(true);
  rec = await record(page);
  notes.floodDecisions = await h<any[]>(page, "floodChooser.decisions");
  const support = rec.find((e) => e.kind === "support" && e.presenter === "sibling");
  expect(support).toMatchObject({ source: "rules", target: "ST-F-001", ladderRung: 6, presenter: "sibling" });
  expect(support.decisionKey).toMatch(/^R-triad:\d+:TR-F-01$/);
  notes.floodSupportDelayMs = support.at - cutAt;
  const show = rec.find((e) => e.kind === "action-dispatched" && e.action.type === "showSigns");
  expect(show).toMatchObject({
    source: "rules",
    action: { type: "showSigns", presenter: "sibling", layout: "stagger", signs: [{ sibling: "chick", idea: "ST-F-001", text: fs("ST-F-001") }, { sibling: "crocodile", idea: "ST-F-002", text: fs("ST-F-002") }, { sibling: "rabbit", idea: "PROP-F-O1", text: fs("PROP-F-O1") }] },
  });
  expect(support.seq).toBeLessThan(show.seq);
  // No card for ST-F-001 (the triad took its place); no card until the pick.
  await expect(page.getByTestId("statement-card")).toHaveCount(0);
  expect(rec.filter((e) => e.kind === "statement")).toEqual([]);
  await threeSignsUp(page);
  await page.waitForTimeout(800);
  await page.screenshot({ path: new URL("01-flood-rule-three-signs.png", SHOTS).pathname });

  // The pick of the proposal opens its card, with the opinion answer.
  await pickSign(page, 2);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  await expect(page.getByTestId("statement-card-text")).toHaveText(fw("PROP-F-O1"));
  await expect(page.getByTestId("statement-opinion")).toBeVisible();
  await page.waitForTimeout(600);
  await page.screenshot({ path: new URL("02-flood-proposal-card.png", SHOTS).pathname });
  await page.getByTestId("statement-opinion").click();
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "uptake" && e.supportSeq === support.seq), { timeout: 15_000 }).toBe(true);

  rec = await record(page);
  const pick = rec.find((e) => e.kind === "sign-pick");
  expect(pick).toMatchObject({ actor: "student", sibling: "rabbit", slot: 2, idea: "PROP-F-O1", shownSeq: show.seq });
  const [posing, answer] = rec.filter((e) => e.kind === "statement");
  expect(posing).toMatchObject({ statementId: "PROP-F-O1", presenter: "sibling", sibling: "rabbit", words: fw("PROP-F-O1"), response: null, supportSeq: support.seq, shownSeq: show.seq });
  expect(answer).toMatchObject({ statementId: "PROP-F-O1", posedSeq: posing.seq, response: "opinion", supportSeq: support.seq });
  expect(rec.find((e) => e.kind === "uptake" && e.supportSeq === support.seq)).toMatchObject({ outcome: "taken" });
  expect(rec.find((e) => e.kind === "action-dispatched" && e.action.type === "lowerSigns" && e.seq > pick.seq)).toMatchObject({ source: "rules", action: { siblings: ["chick", "crocodile"] } });
  // One rules support naming a triad; none naming R-card ST-F-001.
  expect(rec.filter((e) => e.kind === "support" && e.target === "ST-F-001" && /^R-card:/.test(e.decisionKey ?? ""))).toEqual([]);
  notes.floodDispatched = noOperate(rec);
  expect(errors).toEqual([]);
});

test("wildfire A2P5 (engine=causal, family=1, triads=1): visit 1 poses ST-W-012 on the card (single signs retired); visit 2 the rule shows TR-W-04 and the pick of ST-W-013 opens its card", async ({ page }) => {
  // Plan 030 WR2: 5 minutes in all; every wait below is bounded within it.
  test.setTimeout(WF_TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const boot = async (): Promise<FrameLocator> => {
    await page.goto("/?page=a2p5&engine=causal&family=1&triads=1", { waitUntil: "commit" });
    await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.engine, undefined, { timeout: WF_LOAD_MS });
    const s = page.frameLocator(SIM);
    await expect(s.locator('[data-testid="start-button"]')).toBeVisible({ timeout: WF_LOAD_MS });
    await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: WF_LOAD_MS });
    await h(page, "hazbotReady");
    await page.waitForFunction(() => !!(window as any).__hazbot?.family && !!(window as any).__hazbot?.triads, undefined, { timeout: WF_LOAD_MS });
    return s;
  };
  // What the record holds, for the note when a poll below fails (kinds and the statement / support / action lines).
  const brief = async () => (await record(page)).filter((e) => ["rung", "statement", "support", "action-dispatched"].includes(e.kind) || (e.kind === "student-event" && /^Simulation(Started|Ended)$/.test(e.name))).map((e) => [e.seq, e.kind, e.name ?? e.statementId ?? e.target ?? e.action?.type ?? e.rung ?? ""]);
  const sim = await boot();
  // The single sign is retired: no poseByFamily without signs=1.
  expect(await page.evaluate(() => typeof (window as any).__hazbot.statement.poseByFamily)).toBe("undefined");

  // ---- Visit 1: one run, as a student would; the row poses ST-W-012 on the card.
  const terrain = await cellState(page);
  notes.run1Sparks = await placeSparks(page, sim, [candidates(terrain, 0, "top"), candidates(terrain, 1, "bottom")], "run1");
  await openGraphAsStudent(page, sim);
  await runToEnd(page, sim, WF_RUN_MS);
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "statement" && e.statementId === "ST-W-012"), { timeout: WF_POSE_MS, intervals: [1000] }).toBe(true).catch(async (err) => {
    notes.visit1Record = await brief();
    throw err;
  });
  let rec = await record(page);
  const endAt = (r: any[]) => r.filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").at(-1).at;
  notes.visit1PosedAfterEndMs = rec.find((e) => e.kind === "statement" && e.statementId === "ST-W-012").at - endAt(rec);
  const s1 = rec.find((e) => e.kind === "support" && e.target === "ST-W-012");
  expect(s1).toMatchObject({ source: "rules", ladderRung: 6, presenter: "activity" });
  expect(rec.find((e) => e.kind === "statement" && e.statementId === "ST-W-012")).toMatchObject({ presenter: "activity", supportSeq: s1.seq, response: null });
  expect(rec.filter((e) => e.kind === "action-dispatched" && /^(family|showSigns)/.test(e.action.type))).toEqual([]);
  await expect(page.getByTestId("statement-card-text")).toHaveText(ww("ST-W-012"));
  await page.getByTestId("statement-wonder").click();
  for (const k of ["if", "then", "will", "because"]) await page.getByTestId(`statement-frame-${k}`).fill("an invented blank");
  await page.getByTestId("statement-save-prediction").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");

  // ---- Visit 2: a reload and one run on this visit (plan 020 WF2's gate: the row poses only after a run completed on
  // the current visit); then the rule shows TR-W-04 with the row's support.
  const sim2 = await boot();
  const terrain2 = await cellState(page);
  notes.run2Sparks = await placeSparks(page, sim2, [candidates(terrain2, 0, "top"), candidates(terrain2, 1, "bottom")], "run2");
  await openGraphAsStudent(page, sim2);
  await runToEnd(page, sim2, WF_RUN_MS);
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.action.type === "showSigns"), { timeout: WF_POSE_MS, intervals: [1000] }).toBe(true).catch(async (err) => {
    notes.visit2Record = await brief();
    throw err;
  });
  rec = await record(page);
  notes.visit2ShownAfterEndMs = rec.find((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").at - endAt(rec);
  const visit = rec.filter((e) => e.kind === "rung").at(-1);
  const s2 = rec.find((e) => e.kind === "support" && e.target === "ST-W-011");
  expect(s2).toMatchObject({ intent: "compare", source: "rules", ladderRung: 6, presenter: "sibling", decisionKey: `statement:${visit.seq}` });
  const sign = (id: string) => WILDFIRE_SIGN_WORDINGS[id] ?? ww(id);
  const show = rec.find((e) => e.kind === "action-dispatched" && e.action.type === "showSigns");
  expect(show).toMatchObject({ source: "rules", action: { type: "showSigns", presenter: "sibling", layout: "stagger", signs: [{ sibling: "chick", idea: "ST-W-011", text: sign("ST-W-011") }, { sibling: "crocodile", idea: "ST-W-012", text: sign("ST-W-012") }, { sibling: "rabbit", idea: "ST-W-013", text: sign("ST-W-013") }] } });
  await threeSignsUp(page);
  await page.waitForTimeout(800);
  await page.screenshot({ path: new URL("03-wildfire-rule-three-signs.png", SHOTS).pathname });
  await pickSign(page, 2);
  await expect(page.getByTestId("statement-card-text")).toHaveText(ww("ST-W-013"));
  await page.waitForTimeout(600);
  await page.screenshot({ path: new URL("04-wildfire-card.png", SHOTS).pathname });
  rec = await record(page);
  expect(rec.filter((e) => e.kind === "statement" && e.seq > show.seq)).toMatchObject([{ statementId: "ST-W-013", presenter: "sibling", sibling: "rabbit", supportSeq: s2.seq, shownSeq: show.seq, response: null }]);
  notes.wildfireDispatched = noOperate(rec);
  expect(errors).toEqual([]);
});
