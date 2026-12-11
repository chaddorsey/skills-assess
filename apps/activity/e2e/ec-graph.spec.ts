// Plan 028, unit GR (the owner's D-graph = yes, 2026-12-10; reverses plan 022 K11 "Graph control, highlight: absent"):
// Hazbot opens, closes and highlights the graph on Evolution Readiness pages, through the dispatcher (`script` source,
// as er-actions.spec.ts does), and is refused, saying why, where a page cannot.
//
// Measured, per page (docs/completion/028-GR.md, "Browser spec"):
//  - a9p5 (hawk-rabbit-evolution, a line chart always shown): after the student runs the model, openGraph succeeds and
//    presses nothing; highlightGraph `white-rabbits` (whole) lays one halo under that line only and the bridge's
//    graph snapshot says it is marked; `brown-rabbits` (steepest) halos a stretch of the line; while the student runs
//    the model again the halo follows the line as it grows; clearGraphHighlight removes it; closeGraph and
//    setGraphRange are refused with reasons naming why;
//  - a4p3 (mountain-sunlight-variation, the chart hidden behind the model's own "Show Graph" button): openGraph presses
//    the button once (the chart shows, the button says "Hide Graph"); highlightGraph halos the bars; closeGraph hides
//    it again; highlightGraph while it is hidden is refused;
//  - a8p4 (dam-plants-rabbits, two bar charts): highlightGraph `rabbits` halos the rabbits' bars in both;
//  - a1p3 (five-sunlight-one-plant, no chart): all five graph actions are refused naming the page and the model.
//  - On every page: Hazbot's actions add no student-event (none is `actor: "hazbot"`); the shell's episode record
//    (`hazbotRun.record()`: its inputs, ticks and hashes, what a saved run and its exact replay are made from) and the
//    chart store (`hazbotGraph.get()`) are the same before and after Hazbot's actions.
// Screenshots: docs/completion/028-GR-shots/ (written when GR_SHOTS=1, so a queue run of another unit writes none).
import type { Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ER_GRAPH_SERIES } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 240_000;
const ACTION_MS = 30_000;
const SHOTS = fileURLToPath(new URL("../../../docs/completion/028-GR-shots/", import.meta.url));

test.use({ viewport: { width: 1440, height: 900 } });

type Outcome = { accepted: any; completed: any; timedOut?: true };
const dispatch = (page: Page, action: unknown): Promise<Outcome> =>
  page.evaluate(
    ([a, ms]) =>
      Promise.race([
        (window as any).__hazbot.dispatch({ source: "script", action: a }),
        new Promise((resolve) => setTimeout(() => resolve({ accepted: null, completed: null, timedOut: true }), ms as number)),
      ]),
    [action, ACTION_MS] as const,
  ) as Promise<Outcome>;
// The action's result: its refusal when it was not accepted, else how it completed.
const result = (o: Outcome): { ok: boolean; reason?: string } => (o.accepted?.ok ? o.completed : o.accepted);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const studentEvents = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event");
const graph = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.bridge.graph.read());
const frameEval = <T>(page: Page, fn: string): Promise<T> => page.frameLocator(SIM).locator("body").evaluate((_b, src) => (0, eval)(src), fn) as Promise<T>;
// What a saved run and its exact replay are made from, and the chart store.
const runState = (page: Page): Promise<{ inputs: number; ticks: number; hashes: string; store: string }> =>
  frameEval(page, "(() => { const r = window.hazbotRun.record(); return { inputs: r.inputs.length, ticks: r.ticks, hashes: JSON.stringify(r.hashes), store: JSON.stringify(window.hazbotGraph.get()) }; })()");
const halos = (page: Page, chart: string): Promise<{ series: string | null; row: string | null; points: string | null }[]> =>
  page.frameLocator(SIM).locator(`#${chart} .er-halo`).evaluateAll((els) => els.map((e) => ({ series: e.getAttribute("data-series"), row: e.getAttribute("data-row"), points: e.getAttribute("points") })));
const zone = (name: string): number => (ER_GRAPH_SERIES as readonly string[]).indexOf(name) + 1;

async function shot(page: Page, name: string): Promise<void> {
  if (process.env.GR_SHOTS !== "1") return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}${name}.png` });
}

async function waitForStudent(page: Page, name: string, count: number): Promise<void> {
  await expect.poll(async () => (await studentEvents(page)).filter((e) => e.name === name).length, { timeout: LOAD_MS, intervals: [250, 500] }).toBeGreaterThanOrEqual(count);
}

async function boot(page: Page, id: string, model: string): Promise<void> {
  await page.goto(`/?sim=evolution-readiness&page=${id}`, { timeout: LOAD_MS });
  const iframe = page.locator(SIM);
  await expect(iframe).toHaveCount(1, { timeout: LOAD_MS });
  expect(await iframe.getAttribute("src")).toMatch(new RegExp(`^/sim/evolution-readiness/index\\.html\\?model=${model}(&|$)`));
  await waitForStudent(page, "ModelLoaded", 1);
  await expect(page.frameLocator(SIM).locator('[data-testid="play"]')).toHaveCount(1, { timeout: LOAD_MS });
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.hazbotReady()), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
}

// The student runs the model for `ms`, then pauses it.
async function run(page: Page, ms: number, starts: number): Promise<void> {
  const sim = page.frameLocator(SIM);
  await sim.locator('[data-testid="play"]').click();
  await waitForStudent(page, "ModelStarted", starts);
  await page.waitForTimeout(ms);
  await sim.locator('[data-testid="pause"]').click();
  await waitForStudent(page, "ModelStopped", starts);
}

// The student adds organisms: for each add button, a press on it, then presses on the field (a button that adds at once
// ignores them; one that waits for a place takes them), so the charts have something to draw.
async function populate(page: Page, buttons: readonly string[]): Promise<void> {
  const sim = page.frameLocator(SIM);
  const field = sim.locator("#environment canvas").first();
  const box = await field.boundingBox();
  for (const id of buttons) {
    for (const [fx, fy] of [[0.2, 0.3], [0.45, 0.65], [0.7, 0.4], [0.3, 0.8], [0.8, 0.75]] as const) {
      await sim.locator(`[data-testid="${id}"]`).click();
      await field.click({ position: { x: box!.width * fx, y: box!.height * fy } });
    }
  }
}

// Hazbot's actions between `before` and now added no student-event and none is Hazbot's.
async function pressedNothing(page: Page, before: number): Promise<void> {
  const events = await studentEvents(page);
  expect(events.length, "no student-event from Hazbot's actions").toBe(before);
  expect(events.filter((e) => e.actor === "hazbot")).toEqual([]);
}

test("a9p5 (hawk-rabbit-evolution, line chart): open, highlight whole and steepest, follow a run, clear; close and range refused", async ({ page }) => {
  test.setTimeout(900_000);
  await boot(page, "a9p5", "hawk-rabbit-evolution");
  await populate(page, ["add-grass", "add-rabbits"]);
  await run(page, 10_000, 1);
  const before = (await studentEvents(page)).length;
  const state = await runState(page);

  const open = await dispatch(page, { type: "openGraph" });
  expect(result(open), "openGraph").toMatchObject({ ok: true });

  const whole = await dispatch(page, { type: "highlightGraph", series: "white-rabbits", stretch: "whole" });
  expect(result(whole), "highlightGraph white-rabbits whole").toMatchObject({ ok: true });
  const h1 = await halos(page, "graph");
  const line0 = await page.frameLocator(SIM).locator('#graph polyline.er-line[data-series="0"]').getAttribute("points");
  console.log("GR-WHOLE", JSON.stringify({ halos: h1.map((h) => ({ series: h.series, points: h.points?.split(" ").length })), linePoints: line0?.split(" ").length, snapshot: (await graph(page))?.highlight }));
  expect(h1.map((h) => h.series)).toEqual(["0"]);
  expect(h1[0]!.points).toBe(line0);
  expect((await graph(page))?.highlight).toEqual({ zone: zone("white-rabbits") });
  await shot(page, "a9p5-1-white-rabbits-whole");

  const steep = await dispatch(page, { type: "highlightGraph", series: "brown-rabbits", stretch: "steepest" });
  expect(result(steep), "highlightGraph brown-rabbits steepest").toMatchObject({ ok: true });
  const h2 = await halos(page, "graph");
  const line1 = await page.frameLocator(SIM).locator('#graph polyline.er-line[data-series="1"]').getAttribute("points");
  const g2 = await graph(page);
  console.log("GR-STEEPEST", JSON.stringify({ halos: h2.map((h) => ({ series: h.series, points: h.points })), linePoints: line1?.split(" ").length, snapshot: g2?.highlight }));
  expect(h2.map((h) => h.series)).toEqual(["1"]);
  expect(g2?.highlight).toMatchObject({ zone: zone("brown-rabbits"), fromHour: expect.any(Number), toHour: expect.any(Number) });
  // A stretch: consecutive points of the line, fewer than the whole line.
  expect(line1!.includes(h2[0]!.points!)).toBe(true);
  expect(h2[0]!.points!.split(" ").length).toBeLessThan(line1!.split(" ").length);
  await shot(page, "a9p5-2-brown-rabbits-steepest");

  await pressedNothing(page, before);
  expect(await runState(page), "the episode record and the chart store are unchanged by Hazbot's actions").toEqual(state);

  const close = await dispatch(page, { type: "closeGraph" });
  expect(result(close)).toMatchObject({ ok: false, reason: expect.stringContaining("always shown") });
  const range = await dispatch(page, { type: "setGraphRange", range: "all" });
  expect(result(range)).toMatchObject({ ok: false, reason: expect.stringContaining('on the page "a9p5"') });
  console.log("GR-REFUSED", JSON.stringify({ close: result(close), range: result(range) }));

  // The whole white-rabbits line again; the student runs the model on: the halo follows the growing line.
  expect(result(await dispatch(page, { type: "highlightGraph", series: "white-rabbits", stretch: "whole" }))).toMatchObject({ ok: true });
  await run(page, 4_000, 2);
  const h3 = await halos(page, "graph");
  const grown = await page.frameLocator(SIM).locator('#graph polyline.er-line[data-series="0"]').getAttribute("points");
  console.log("GR-FOLLOW", JSON.stringify({ before: line0?.split(" ").length, after: grown?.split(" ").length, halo: h3[0]?.points?.split(" ").length }));
  expect(grown!.split(" ").length).toBeGreaterThan(line0!.split(" ").length);
  expect(h3.map((h) => h.points)).toEqual([grown]);
  await shot(page, "a9p5-3-follows-the-run");
  const state2 = await runState(page);
  const before3 = (await studentEvents(page)).length;

  const clear = await dispatch(page, { type: "clearGraphHighlight" });
  expect(result(clear)).toMatchObject({ ok: true });
  expect(await halos(page, "graph")).toEqual([]);
  expect((await graph(page))?.highlight).toBeNull();
  await pressedNothing(page, before3);
  expect(await runState(page)).toEqual(state2);
});

test("a4p3 (mountain-sunlight-variation): openGraph presses Show Graph once; highlight the bars; closeGraph hides it", async ({ page }) => {
  test.setTimeout(900_000);
  await boot(page, "a4p3", "mountain-sunlight-variation");
  // The student plants seeds across the field (the Seeds button, then presses on the field), then runs the model, so
  // the chart has bars to mark.
  await populate(page, ["add-seeds"]);
  await run(page, 8_000, 1);
  const before = (await studentEvents(page)).length;
  const state = await runState(page);
  const sim = page.frameLocator(SIM);
  const toggle = sim.locator('[data-testid="chart-visibility"]');
  expect((await graph(page))?.open, "the chart starts hidden").toBe(false);
  await shot(page, "a4p3-1-hidden");

  const open = await dispatch(page, { type: "openGraph" });
  expect(result(open), "openGraph").toMatchObject({ ok: true });
  await expect(toggle).toHaveText("Hide Graph");
  await expect(sim.locator("#chart")).toBeVisible();
  expect((await graph(page))?.open).toBe(true);
  // Asked again: nothing pressed.
  expect(result(await dispatch(page, { type: "openGraph" }))).toMatchObject({ ok: true });
  await expect(toggle).toHaveText("Hide Graph");

  const hl = await dispatch(page, { type: "highlightGraph", series: "flowers-by-leaf-size", stretch: "whole" });
  expect(result(hl), "highlightGraph flowers-by-leaf-size").toMatchObject({ ok: true });
  const h = await halos(page, "chart");
  const bars = await sim.locator('#chart rect.er-bar[data-series="0"]').count();
  console.log("GR-MOUNTAIN", JSON.stringify({ halos: h.length, bars, snapshot: (await graph(page))?.highlight }));
  expect(h.length).toBe(bars);
  expect(bars).toBeGreaterThan(0);
  await shot(page, "a4p3-2-opened-and-highlighted");

  const close = await dispatch(page, { type: "closeGraph" });
  expect(result(close), "closeGraph").toMatchObject({ ok: true });
  await expect(toggle).toHaveText("Show Graph");
  await expect(sim.locator("#chart")).toBeHidden();
  const hidden = await dispatch(page, { type: "highlightGraph", series: "flowers-by-leaf-size", stretch: "whole" });
  expect(result(hidden)).toMatchObject({ ok: false, reason: expect.stringContaining("is not drawn now") });
  console.log("GR-MOUNTAIN-CLOSED", JSON.stringify(result(hidden)));
  await shot(page, "a4p3-3-closed");

  await pressedNothing(page, before);
  expect(await runState(page), "the episode record and the chart store are unchanged by Hazbot's actions").toEqual(state);
});

test("a8p4 (dam-plants-rabbits, two bar charts): highlight rabbits marks both halves", async ({ page }) => {
  test.setTimeout(900_000);
  await boot(page, "a8p4", "dam-plants-rabbits");
  await populate(page, ["add-grass", "add-rabbits"]);
  await run(page, 10_000, 1);
  const before = (await studentEvents(page)).length;
  const state = await runState(page);
  const hl = await dispatch(page, { type: "highlightGraph", series: "rabbits", stretch: "whole" });
  expect(result(hl)).toMatchObject({ ok: true });
  const top = await halos(page, "chart1");
  const bottom = await halos(page, "chart2");
  console.log("GR-DAM", JSON.stringify({ top, bottom }));
  for (const halves of [top, bottom]) {
    expect(halves.length).toBeGreaterThan(0);
    expect(new Set(halves.map((x) => x.series))).toEqual(new Set(["0"]));
  }
  await shot(page, "a8p4-rabbits-both-halves");
  await pressedNothing(page, before);
  expect(await runState(page)).toEqual(state);
});

test("a1p3 (five-sunlight-one-plant, no chart): all five graph actions are refused naming the page and the model", async ({ page }) => {
  test.setTimeout(600_000);
  await boot(page, "a1p3", "five-sunlight-one-plant");
  const before = (await studentEvents(page)).length;
  const reasons: Record<string, string | undefined> = {};
  for (const a of [
    { type: "openGraph" },
    { type: "closeGraph" },
    { type: "highlightGraph", series: "plants", stretch: "whole" },
    { type: "clearGraphHighlight" },
    { type: "setGraphRange", range: "all" },
  ]) {
    const r = result(await dispatch(page, a));
    reasons[a.type] = r?.reason;
    expect(r, a.type).toMatchObject({ ok: false, reason: `${a.type} is refused: on the page "a1p3" its model (five-sunlight-one-plant) draws no graph` });
  }
  console.log("GR-NONE", JSON.stringify(reasons));
  const rejected = (await record(page)).filter((e) => e.kind === "action-rejected");
  expect(rejected.length).toBeGreaterThanOrEqual(5);
  await pressedNothing(page, before);
});
