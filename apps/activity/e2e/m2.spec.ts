// Milestone M2 (docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md, Unit
// E10, with amendments 1, 29, 34, 35, 45-49), end to end on the real surface at
// `/?engine=causal`, the drought page. Written by the orchestrating session.
//
// Pass A, one session:
//  1. A spark in each zone and Start with the default (identical) zones. After
//     the run ends the PAGE asks what the student was trying to find out, and
//     no support that names the gap comes before that question.
//  2. The student answers "Find out what changes how a fire spreads"; the gap
//     is then named — itself as a question first, then a statement. The student sets zone 2 to a higher drought and the wind
//     to 10 MPH (wind is global, so this is still a fair test of drought),
//     and runs again. With no further student input Hazbot is taken up the
//     ladder on the graph tab — rungs 1, 2, 3 — then opens the graph itself;
//     the simulation's ChartTabShown is recorded as Hazbot's, assistance
//     "revealed".
//  3. The zone's line is then lit inside the simulation's own graph. Unit E11
//     (plan amendment 58): at that moment all the data is shown, the lit line
//     rises at least 15 px from its first drawn point to its last, and Hazbot's
//     on-screen box (measured from the stage's own pixels) intersects neither
//     the graph's Show All Data control nor the plot area.
// Pass B, a fresh session: the same fair test, but the student clicks the graph
// tab after rung 2. Hazbot never opens it, and the student's ChartTabShown is
// recorded as the student's, assistance "cued".
// Throughout: Hazbot says nothing (the page asks), and the network guard in
// tools/e2e/fixtures.ts fails the test on any request outside localhost and
// Google Fonts.
import { writeFileSync } from "node:fs";
import type { FrameLocator, Page } from "@playwright/test";
import { PNG } from "pngjs";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

interface Point { x: number; y: number }
interface Rect { x: number; y: number; width: number; height: number }
const SPARKS: Point[] = [{ x: 60, y: 80 }, { x: 180, y: 80 }];
const WORTH_SHOWING_ACRES = 6000; // GRAPH_WORTH_SHOWING_ACRES, amendment 29
const RUN_LIMIT_MS = 40 * 60_000;
const OUT = process.env.HAZBOT_M2_OUT;
const notes: Record<string, unknown> = {};

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;

const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const ofKind = async (page: Page, kind: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === kind);
const lastSeq = async (page: Page): Promise<number> => (await record(page)).at(-1)?.seq ?? 0;

async function boot(page: Page): Promise<FrameLocator> {
  await page.goto("/?engine=causal", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  const sim = page.frameLocator('[data-testid="sim-frame"]');
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p3", active: true });
  return sim;
}

// One spark per zone, through the simulation's own Spark button; sparks already placed are left alone.
async function placeSparks(page: Page, sim: FrameLocator): Promise<void> {
  for (const spark of SPARKS) {
    const has = async (): Promise<boolean> =>
      ((await h<any>(page, "bridge.readCellState"))?.sparks ?? []).some((s: Point) => Math.abs(s.x - spark.x) <= 1 && Math.abs(s.y - spark.y) <= 1);
    if (await has()) continue;
    await sim.locator('[data-testid="spark-button"]').click();
    await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
    const at = await h<Point>(page, "bridge.projectCell", spark);
    await clickAsStudent(page, at.x, at.y);
    await expect.poll(has, { timeout: 60_000 }).toBe(true);
  }
}

// Start, and wait for the run to burn out by itself. Returns the run's outcome.
async function runToEnd(page: Page, sim: FrameLocator): Promise<any> {
  const before = (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").length;
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780); // parked on the page margin, off every control
  await expect
    .poll(async () => (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").length, { timeout: RUN_LIMIT_MS, intervals: [2000] })
    .toBeGreaterThan(before);
  const ended = (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").at(-1);
  expect(ended.data.reason).toBe("ByItself");
  return ended.data.outcome;
}

// Setup, as a student: zone 2 to Medium Drought, wind speed to 10 MPH by keyboard.
async function setUpFairTest(page: Page, sim: FrameLocator): Promise<void> {
  await sim.locator('[data-testid="terrain-button"]').click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(1);
  await sim.locator('[data-testid="zone-option"]').nth(1).locator("xpath=..").click();
  await expect(sim.locator('[data-testid="zone-option"]').nth(1)).toBeChecked();
  await sim.locator('[data-testid="terrain-panel-container"]').getByText("Medium Drought", { exact: true }).click();
  await sim.locator('[data-testid="terrain-next"]').click();
  await expect(sim.locator('[data-testid="terrain-wind"]')).toHaveCount(1);
  const slider = sim.locator('[data-testid="wind-speed-slider"] input[type="range"]');
  await slider.focus();
  for (let i = 0; i < 10; i++) await slider.press("ArrowRight");
  await expect(slider).toHaveValue("10");
  await sim.locator('[data-testid="terrain-panel-container"]').getByText("OK!", { exact: true }).click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(0);
  const simFrame = page.frames().find((f) => f.url().includes("/sim/wildfire-model/index.html"))!;
  const set = await simFrame.evaluate(() => ({
    droughts: (window as any).sim.zones.map((z: any) => z.droughtLevel),
    wind: (window as any).sim.wind.speed,
  }));
  expect(set.droughts[1], "zone 2's drought is higher than zone 1's").toBeGreaterThan(set.droughts[0]);
  expect(set.wind, "wind is on").toBeGreaterThan(0);
  // The cells are rebuilt after the terrain changes, and until then the bridge
  // reads no sparks although the simulation still holds them (measured
  // 2026-12-05 with Chrome running natively: none read right after OK, both
  // again 3 s later; docs/completion/E2E-SPEED-2026-12-05.md). placeSparks
  // looks for the sparks through the bridge, so wait for the rebuild first.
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

// A fair test of drought whose fire is large enough for the graph to show a slope
// (amendment 45): up to three runs of the same setup. Returns the seq of the
// record entry for the qualifying run's end, and how many tries it took.
async function fairTestWithALargeFire(page: Page, sim: FrameLocator, label: string): Promise<{ endedSeq: number; tries: number }> {
  await setUpFairTest(page, sim);
  for (let tries = 1; tries <= 3; tries++) {
    await placeSparks(page, sim);
    const outcome = await runToEnd(page, sim);
    const acres = outcome.zones.map((z: any) => Math.round(z.burnedAcres));
    notes[`${label}.try${tries}.acres`] = acres;
    if (Math.max(...acres) >= WORTH_SHOWING_ACRES) {
      const ended = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").at(-1);
      notes[`${label}.tries`] = tries;
      return { endedSeq: ended.seq, tries };
    }
    await sim.locator('[data-testid="restart-button"]').click();
  }
  throw new Error(`no run of the fair-test setup burned ${WORTH_SHOWING_ACRES} acres in three tries: ${JSON.stringify(notes)}`);
}

const graphTabSupports = async (page: Page, afterSeq: number): Promise<any[]> =>
  (await ofKind(page, "support")).filter((e) => e.target === "graph-tab" && e.seq > afterSeq);

const haloPixels = (png: PNG, scale: number, r: Rect): number => {
  // The graph hook's halo is yellow (patch 0003); nothing else in the plot is.
  let n = 0;
  for (let y = Math.ceil(r.y * scale); y < Math.floor((r.y + r.height) * scale); y++) {
    for (let x = Math.ceil(r.x * scale); x < Math.floor((r.x + r.width) * scale); x++) {
      const i = (y * png.width + x) * 4;
      if (png.data[i]! > 200 && png.data[i + 1]! > 170 && png.data[i + 2]! < 140) n++;
    }
  }
  return n;
};
const changedPixels = (a: PNG, b: PNG, scale: number, r: Rect): number => {
  let n = 0;
  for (let y = Math.ceil(r.y * scale); y < Math.floor((r.y + r.height) * scale); y++) {
    for (let x = Math.ceil(r.x * scale); x < Math.floor((r.x + r.width) * scale); x++) {
      const i = (y * a.width + x) * 4;
      if (Math.max(Math.abs(a.data[i]! - b.data[i]!), Math.abs(a.data[i + 1]! - b.data[i + 1]!), Math.abs(a.data[i + 2]! - b.data[i + 2]!)) >= 40) n++;
    }
  }
  return n;
};
const shot = async (page: Page, name: string): Promise<{ png: PNG; scale: number }> => {
  const png = PNG.sync.read(await page.screenshot(OUT ? { path: `${OUT}/${name}.png` } : undefined));
  return { png, scale: png.width / page.viewportSize()!.width };
};
// Unit E11: Hazbot's on-screen box, from the stage's own pixels. The stage
// canvas draws only Hazbot; hiding it and comparing two screenshots leaves
// exactly what Hazbot covers. Null when nothing differs.
const hazbotBox = async (page: Page): Promise<Rect | null> => {
  const stage = page.locator('[data-testid="hazbot-stage"]');
  const withHazbot = PNG.sync.read(await page.screenshot());
  await stage.evaluate((el) => ((el as HTMLElement).style.visibility = "hidden"));
  const without = PNG.sync.read(await page.screenshot());
  await stage.evaluate((el) => ((el as HTMLElement).style.visibility = ""));
  const scale = withHazbot.width / page.viewportSize()!.width;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let y = 0; y < withHazbot.height; y++) {
    for (let x = 0; x < withHazbot.width; x++) {
      const i = (y * withHazbot.width + x) * 4;
      const d = Math.max(
        Math.abs(withHazbot.data[i]! - without.data[i]!),
        Math.abs(withHazbot.data[i + 1]! - without.data[i + 1]!),
        Math.abs(withHazbot.data[i + 2]! - without.data[i + 2]!),
      );
      if (d < 40) continue;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  }
  if (x0 === Infinity) return null;
  return { x: x0 / scale, y: y0 / scale, width: (x1 + 1 - x0) / scale, height: (y1 + 1 - y0) / scale };
};
const inside = (p: { x: number; y: number }, r: Rect): boolean => p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;
const intersects = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

// The point pose is a clip, held once reached: wait until neither hand has
// moved more than 0.5 px across three looks 250 ms apart (at most 15 s), as
// flood-actions.spec.ts's poseSettled.
async function poseSettled(page: Page): Promise<void> {
  let last: { handL: { x: number; y: number }; handR: { x: number; y: number } } | null = null;
  let still = 0;
  for (let waited = 0; waited < 15_000 && still < 3; waited += 250) {
    await page.waitForTimeout(250);
    const hz = await h<any>(page, "hazbot");
    still = last && Math.hypot(hz.handL.x - last.handL.x, hz.handL.y - last.handL.y) < 0.5 && Math.hypot(hz.handR.x - last.handR.x, hz.handR.y - last.handR.y) < 0.5 ? still + 1 : 0;
    last = hz;
  }
}

const hazbotNeverSpoke = async (page: Page): Promise<void> => {
  const said = (await ofKind(page, "action-dispatched")).filter((e) => e.action.type === "say" || e.action.type === "setPrompt");
  expect(said, "the page asks; Hazbot and the prompt area say nothing").toEqual([]);
};

test.afterAll(() => {
  console.log(`M2-NOTES ${JSON.stringify(notes)}`);
  if (OUT) writeFileSync(`${OUT}/m2-notes.json`, JSON.stringify(notes, null, 2));
});

test("M2 pass A: asked before told; led up the ladder to the graph; Hazbot opens it and the line lights up", async ({ page }) => {
  test.setTimeout(150 * 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);

  // ---- 1. the default setup, run to the end -------------------------------
  await placeSparks(page, sim);
  await runToEnd(page, sim);
  const firstEnd = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").at(-1).seq;

  // The page asks what the student was trying to find out.
  await expect
    .poll(async () => (await ofKind(page, "elicitation")).filter((e) => e.seq > firstEnd).length, { timeout: 5 * 60_000, intervals: [1000] })
    .toBeGreaterThan(0);
  const asked = (await ofKind(page, "elicitation")).find((e) => e.seq > firstEnd);
  expect(asked.assistance).toBe("prompted-neutral");
  const gapNamedBefore = (await ofKind(page, "support")).filter((e) => e.intent === "nameGap" && e.seq < asked.seq);
  expect(gapNamedBefore, "no support names the gap before the question is asked").toEqual([]);
  await expect(page.getByTestId("engine-card-text")).toHaveText("What were you trying to find out?");
  await expect(page.getByTestId("engine-card").getByRole("button")).toContainText([
    "Explore what the fire does",
    "Try out the controls",
    "Find out what changes how a fire spreads",
    "Something else…",
  ]);
  await shot(page, "a1-asked");

  // The student answers; only then is the gap named — by the page.
  await page.getByTestId("engine-card-option-find-out").click();
  await expect
    .poll(async () => (await ofKind(page, "support")).filter((e) => e.intent === "nameGap" && e.seq > asked.seq).length, { timeout: 2 * 60_000, intervals: [1000] })
    .toBeGreaterThan(0);
  const answered = (await ofKind(page, "elicitation")).filter((e) => e.questionId === asked.questionId);
  expect(answered).toHaveLength(2);
  expect(answered[1].response, "the answer is recorded").not.toBeNull();
  // Naming the gap is itself asked before told: first a question about the
  // zones (ladder rung 6), then — the student doing nothing — the statement (rung 7).
  await expect(page.getByTestId("engine-card-text")).toHaveText("Take a look at how each zone is set up. What do you notice?");
  await shot(page, "a2-gap-asked");
  await expect(page.getByTestId("engine-card-text")).toContainText("set up exactly the same", { timeout: 90_000 });
  const gapRungs = (await ofKind(page, "support")).filter((e) => e.intent === "nameGap" && e.seq > asked.seq).map((e) => e.ladderRung);
  expect(gapRungs, "asked at rung 6 before told at rung 7").toEqual([6, 7]);
  await shot(page, "a2-gap-named");
  await hazbotNeverSpoke(page);
  notes["A.budgetAfterQuestion"] = (await h<any>(page, "engine.ladder")).budget;

  // ---- 2. a fair test of drought with a fire large enough to graph ----------
  await sim.locator('[data-testid="restart-button"]').click();
  const fair = await fairTestWithALargeFire(page, sim, "A");
  // No student input from here: the pointer stays parked.
  await expect
    .poll(async () => (await graphTabSupports(page, fair.endedSeq)).map((e) => e.ladderRung), { timeout: 8 * 60_000, intervals: [1000] })
    .toEqual(expect.arrayContaining([1, 2, 3, 4]));
  const supports = await graphTabSupports(page, fair.endedSeq);
  expect(supports.map((e) => e.ladderRung).slice(0, 4), "rungs 1, 2, 3 in order, then reveal").toEqual([1, 2, 3, 4]);
  expect(supports.every((e) => e.intent === "notice" && e.source === "rules")).toBe(true);
  const rung4 = supports.find((e) => e.ladderRung === 4);
  const studentBefore4 = (await record(page)).filter(
    (e) => e.kind === "student-event" && e.actor === "student" && e.seq > fair.endedSeq && e.seq < rung4.seq && !/^SimulationMouse/.test(e.name),
  );
  expect(studentBefore4.map((e) => e.name), "no student input between the run's end and the reveal").toEqual([]);

  // Hazbot opened the graph, and the record says so.
  await expect
    .poll(async () => (await ofKind(page, "action-dispatched")).filter((e) => e.action.type === "openGraph" && e.seq > rung4.seq).length, { timeout: 60_000 })
    .toBe(1);
  const opened = (await ofKind(page, "action-dispatched")).find((e) => e.action.type === "openGraph" && e.seq > rung4.seq);
  await expect
    .poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ChartTabShown" && e.seq > opened.seq).length, { timeout: 30_000 })
    .toBe(1);
  const shown = (await record(page)).find((e) => e.kind === "student-event" && e.name === "ChartTabShown" && e.seq > opened.seq);
  expect(shown).toMatchObject({ actor: "hazbot", causeSeq: opened.seq, assistance: "revealed" });

  // ---- 3. the line lights up inside the simulation's own graph --------------
  await expect
    .poll(async () => (await ofKind(page, "action-dispatched")).filter((e) => e.action.type === "highlightGraph" && e.seq > shown.seq).length, { timeout: 3 * 60_000, intervals: [500] })
    .toBe(1);
  await page.waitForTimeout(1200);
  const lit = await shot(page, "a3-line-lit");
  const graph = await h<any>(page, "bridge.graph.read");
  expect(graph.open).toBe(true);
  const plot: Rect = graph.plot; // page pixels, as e2e/graph.spec.ts uses it
  notes["A.plot"] = plot;
  // Unit E11: all the data is shown, so the lit line shows the whole run.
  expect(graph.allData, "all the data is shown when the line is lit").toBe(true);
  const litAction = (await ofKind(page, "action-dispatched")).find((e) => e.action.type === "highlightGraph" && e.seq > shown.seq).action;
  const litLine = graph.series.find((x: any) => x.zone === Number(String(litAction.series).replace("zone", "")));
  const rise = litLine.points[0].y - litLine.points.at(-1).y;
  notes["A.litLine"] = {
    series: litAction.series,
    points: litLine.points.length,
    first: litLine.points[0],
    last: litLine.points.at(-1),
    risePx: rise,
    hours: graph.hours,
    acres: graph.acres,
  };
  expect(rise, "the lit line rises at least 15 px from its first drawn point to its last").toBeGreaterThanOrEqual(15);
  const rangeSet = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "GraphDataRangeToggled" && e.seq > opened.seq);
  notes["A.rangeToggled"] = rangeSet.map((e) => ({ actor: e.actor, causeSeq: e.causeSeq, assistance: e.assistance, data: e.data }));
  // Rung 5 dispatches pointAt after highlightGraph, and the point pose is a
  // clip. With Chrome running natively Hazbot was read mid-movement
  // (2026-12-05: hand 70.7 px from the point, against 12.0 and 13.6 px in the
  // two runs before; docs/completion/E2E-SPEED-2026-12-05.md), so wait for the
  // pointAt and for the hands to stop, as flood-actions.spec.ts does.
  await expect
    .poll(async () => (await ofKind(page, "action-dispatched")).filter((e) => e.action.type === "pointAt" && e.seq > shown.seq).length, { timeout: 60_000, intervals: [250] })
    .toBeGreaterThan(0);
  await poseSettled(page);
  // Hazbot stands clear of the graph's Show All Data control.
  const control = await h<any>(page, "bridge.graph.range");
  expect(control, "the range control is on the page").not.toBeNull();
  const box = await hazbotBox(page);
  notes["A.hazbotBox"] = box;
  notes["A.rangeControl"] = control;
  notes["A.hazbotFoot"] = (await h<any>(page, "hazbot")).foot;
  expect(box, "Hazbot is drawn").not.toBeNull();
  expect(box!.height, "the measured box is Hazbot-sized").toBeGreaterThanOrEqual(100);
  expect(intersects(box!, control.rect), "Hazbot's box does not intersect the Show All Data control").toBe(false);
  // Owner, 2026-11-23 (plan amendment 60): Hazbot stands right next to the lit
  // line and points at it: its hand within 40 px of the steepest point, which
  // its body does not cover.
  const pointed = (await h<any>(page, "resolveTarget", { kind: "graph", series: litAction.series, stretch: "steepest" })).point;
  const hz = await h<any>(page, "hazbot");
  const handGap = Math.min(...[hz.handL, hz.handR].map((q: any) => Math.hypot(q.x - pointed.x, q.y - pointed.y)));
  notes["A.pointed"] = pointed;
  notes["A.handGap"] = handGap;
  expect(handGap, "Hazbot's hand within 40 px of the line's steepest point").toBeLessThanOrEqual(40);
  expect(inside(pointed, box!), "Hazbot's body does not cover the point it points at").toBe(false);
  const litHalo = haloPixels(lit.png, lit.scale, plot);
  // The ladder clears the highlight when the episode ends (amendment 31).
  await expect
    .poll(async () => (await ofKind(page, "action-dispatched")).filter((e) => e.action.type === "clearGraphHighlight" && e.seq > shown.seq).length, { timeout: 5 * 60_000, intervals: [1000] })
    .toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  const cleared = await shot(page, "a4-line-cleared");
  const clearedHalo = haloPixels(cleared.png, cleared.scale, plot);
  notes["A.haloPixels"] = { lit: litHalo, cleared: clearedHalo, changed: changedPixels(lit.png, cleared.png, lit.scale, plot) };
  expect(litHalo, "the line is lit in the chart's own drawing").toBeGreaterThanOrEqual(40);
  expect(clearedHalo, "and cleared when the episode ends").toBeLessThanOrEqual(10);

  await hazbotNeverSpoke(page);
  notes["A.budgetAtEnd"] = (await h<any>(page, "engine.ladder")).budget;
  notes["A.refused"] = (await ofKind(page, "intent-refused")).map((e) => ({ intent: e.intent, target: e.target, reason: e.reason }));
  notes["A.supports"] = (await ofKind(page, "support")).map((e) => `${e.intent}:${e.target}:${e.ladderRung}`);
  expect(errors).toEqual([]);
});

test("M2 pass B: the student opens the graph after rung 2; Hazbot never does, and the record says cued", async ({ page }) => {
  test.setTimeout(150 * 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);
  expect((await ofKind(page, "support")).length, "a fresh session").toBe(0);

  const fair = await fairTestWithALargeFire(page, sim, "B");
  await expect
    .poll(async () => (await graphTabSupports(page, fair.endedSeq)).map((e) => e.ladderRung), { timeout: 8 * 60_000, intervals: [500] })
    .toEqual(expect.arrayContaining([1, 2]));
  const rung2 = (await graphTabSupports(page, fair.endedSeq)).find((e) => e.ladderRung === 2);
  // Let Hazbot arrive and point, then the student clicks the simulation's own graph tab.
  await page.waitForTimeout(3000);
  const mark = await lastSeq(page);
  await sim.locator('[data-testid="right-panel"] #base').click();
  await expect
    .poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ChartTabShown" && e.seq > mark).length, { timeout: 30_000 })
    .toBe(1);
  const shown = (await record(page)).find((e) => e.kind === "student-event" && e.name === "ChartTabShown" && e.seq > mark);
  expect(shown).toMatchObject({ actor: "student", causeSeq: null, assistance: "cued" });
  expect(shown.supportSeq, "credited to a support of this episode").toBeGreaterThanOrEqual(rung2.seq - 1);

  // The episode ends as taken; Hazbot never opens the graph in this session.
  await expect
    .poll(async () => (await ofKind(page, "uptake")).filter((e) => e.seq > shown.seq && e.outcome === "taken").length, { timeout: 60_000 })
    .toBeGreaterThan(0);
  await page.waitForTimeout(45_000); // longer than any wordless rung's wait
  expect((await ofKind(page, "action-dispatched")).filter((e) => e.action.type === "openGraph"), "no openGraph was dispatched").toEqual([]);
  const rungsAfter = (await graphTabSupports(page, shown.seq)).map((e) => e.ladderRung);
  expect(rungsAfter.filter((r) => r === 3 || r === 4), "the climb stopped at uptake").toEqual([]);
  await hazbotNeverSpoke(page);
  notes["B.supports"] = (await ofKind(page, "support")).map((e) => `${e.intent}:${e.target}:${e.ladderRung}`);
  notes["B.assistanceOnGraphShown"] = shown.assistance;
  await shot(page, "b1-student-opened");
  expect(errors).toEqual([]);
});
