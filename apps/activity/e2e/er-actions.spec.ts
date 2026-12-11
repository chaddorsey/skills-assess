// Plan 022, unit ER4: Hazbot rings and points at the Evolution Readiness toolbar, points at a region, and reads the
// graph, on `hawk-rabbit-evolution`; a graph CONTROL action is refused (plan 022 K11: no graphControl); and Hazbot
// presses nothing. Actions are dispatched from the `script` source through the dispatcher (as cbio-actions.spec.ts and
// lab-actions.spec.ts do).
//
// Measured (plan 022, ER4 "Done when"):
//  - for each of `play`, `reset`, `add-rabbits`: the ring (`pulse`) encloses the element's rectangle within 4 px on
//    every side (cbio-actions' measure), and after `moveTo` + `pointAt` the pointing hand ends within HAND_GAP + 4 px
//    of it (lab-actions' and cbio-actions' measure). `add-rabbits` is the toolbar's tag from unit ER5's shell;
//  - `pointAt` region `field` resolves to a point inside the field's canvas, and completes;
//  - after 5 s of running (the student presses Play, then Pause), `bridge.graph.read()` has the series
//    `white-rabbits` and `brown-rabbits` (zone = place in the vocabulary's graphSeries, from 1) with >= 1 point each;
//  - an `openGraph` action is refused and recorded `action-rejected`, naming graphControl;
//    Plan 028, unit GR (named edit; the owner's D-graph = yes reverses K11): `openGraph` now succeeds pressing nothing
//    (this page's chart is always shown), and the graph action refused here is `setGraphRange` (no Evolution Readiness
//    chart has a range control), recorded `action-rejected` naming the page. ec-graph.spec.ts covers the rest;
//  - nothing in the simulation is pressed by Hazbot: the record gains no `student-event` while the script runs, and
//    none is ever `actor: "hazbot"`.
// The student's two presses (Play, Pause) come before the script, as a student's would. The one fixed duration is the
// metric's own 5 s of running; every other wait is on a condition, with an explicit timeout.
//
// Measurements are printed as `ER4-ANCHOR`, `ER4-REGION`, `ER4-GRAPH`, `ER4-REJECTED` lines for
// docs/completion/022-ER4.md; per-anchor checks are soft, so one run reports every anchor.
import type { Page } from "@playwright/test";
import { ER_ANCHORS, ER_GRAPH_SERIES } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

interface Point { x: number; y: number }
interface Rect { x: number; y: number; width: number; height: number }

const SIM = '[data-testid="sim-frame"]';
const MODEL = "hawk-rabbit-evolution";
const LOAD_MS = 180_000;
const ACTION_MS = 30_000;
// features/actions.ts: the hand stops HAND_GAP short of what it points at.
const HAND_GAP = 12;
const RING_TOLERANCE = 4;
const ANCHORS = ["play", "reset", "add-rabbits"] as const satisfies readonly (keyof typeof ER_ANCHORS)[];

test.use({ viewport: { width: 1440, height: 900 } });

const dispatch = (page: Page, action: unknown): Promise<{ accepted: any; completed: any; timedOut?: true }> =>
  page.evaluate(
    ([a, ms]) =>
      Promise.race([
        (window as any).__hazbot.dispatch({ source: "script", action: a }),
        new Promise((resolve) => setTimeout(() => resolve({ accepted: null, completed: null, timedOut: true }), ms as number)),
      ]),
    [action, ACTION_MS] as const,
  ) as Promise<{ accepted: any; completed: any; timedOut?: true }>;
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const studentEvents = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event");
const anchorRect = (page: Page, id: string): Promise<{ found: boolean; rect?: Rect }> => page.evaluate((a) => (window as any).__hazbot.bridge.anchorRect(a), id);
const resolve = (page: Page, target: unknown): Promise<{ point: Point | null }> => page.evaluate((t) => (window as any).__hazbot.resolveTarget(t), target);

const toRect = (p: Point, r: Rect): number => Math.hypot(Math.max(r.x - p.x, 0, p.x - (r.x + r.width)), Math.max(r.y - p.y, 0, p.y - (r.y + r.height)));

async function waitForStudent(page: Page, name: string, count: number): Promise<void> {
  await expect
    .poll(async () => (await studentEvents(page)).filter((e) => e.name === name).length, { timeout: LOAD_MS, intervals: [250, 500] })
    .toBeGreaterThanOrEqual(count);
}

async function boot(page: Page): Promise<void> {
  await page.goto(`/?sim=evolution-readiness&page=${MODEL}`, { timeout: LOAD_MS });
  const iframe = page.locator(SIM);
  await expect(iframe).toHaveCount(1, { timeout: LOAD_MS });
  expect(await iframe.getAttribute("src")).toMatch(new RegExp(`^/sim/evolution-readiness/index\\.html\\?model=${MODEL}(&|$)`));
  await waitForStudent(page, "ModelLoaded", 1);
  // The toolbar is built by the model's window.onload and tagged by the shell.
  for (const id of ANCHORS) await expect(page.frameLocator(SIM).locator(`[data-testid="${id}"]`), id).toHaveCount(1, { timeout: LOAD_MS });
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.hazbotReady()), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
}

// Reads the hands once neither has moved more than 0.5 px across three looks 250 ms apart, 15 s at most (as
// cbio-actions.spec.ts and lab-actions.spec.ts do).
async function settledHands(page: Page): Promise<{ handL: Point; handR: Point }> {
  let hz = await page.evaluate(() => (window as any).__hazbot.hazbot());
  for (let waited = 0, still = 0; waited < 15_000 && still < 3; waited += 250) {
    await page.waitForTimeout(250);
    const next = await page.evaluate(() => (window as any).__hazbot.hazbot());
    const moved = Math.max(Math.hypot(next.handL.x - hz.handL.x, next.handL.y - hz.handL.y), Math.hypot(next.handR.x - hz.handR.x, next.handR.y - hz.handR.y));
    still = moved < 0.5 ? still + 1 : 0;
    hz = next;
  }
  return hz;
}

test(`${MODEL}: ring and point at play, reset, add-rabbits; point at the field; read the graph; openGraph succeeds, setGraphRange refused; nothing pressed`, async ({ page }) => {
  test.setTimeout(600_000);
  await boot(page);
  const sim = page.frameLocator(SIM);

  // The student runs the model for 5 s, then pauses it.
  await sim.locator('[data-testid="play"]').click();
  await waitForStudent(page, "ModelStarted", 1);
  await page.waitForTimeout(5_000);
  await sim.locator('[data-testid="pause"]').click();
  await waitForStudent(page, "ModelStopped", 1);

  const before = (await studentEvents(page)).length;
  const rejectedBefore = (await record(page)).filter((e) => e.kind === "action-rejected").length;

  // The graph, read through the bridge (the adapter's graphRead).
  const graph = await page.evaluate(() => (window as any).__hazbot.bridge.graph.read());
  const byName = (name: string) => (graph?.series ?? []).filter((s: any) => s.zone === (ER_GRAPH_SERIES as readonly string[]).indexOf(name) + 1);
  console.log("ER4-GRAPH", JSON.stringify({ open: graph?.open, canvas: graph?.canvas, hours: graph?.hours, acres: graph?.acres, series: (graph?.series ?? []).map((s: any) => ({ zone: s.zone, name: ER_GRAPH_SERIES[s.zone - 1], visible: s.visible, points: s.points.length, last: s.points.at(-1) })) }));
  expect(graph, "bridge.graph.read() gives a graph").not.toBeNull();
  for (const name of ["white-rabbits", "brown-rabbits"]) {
    const lines = byName(name);
    expect.soft(lines.length, `${name}: a series`).toBe(1);
    expect.soft(lines[0]?.points.length ?? 0, `${name}: at least one point`).toBeGreaterThanOrEqual(1);
  }

  // Ring and point at each toolbar anchor.
  for (const id of ANCHORS) {
    const found = await anchorRect(page, id);
    expect.soft(found.found, `${id}: the bridge finds it`).toBe(true);
    if (!found.found) continue;
    const target = found.rect!;

    const ring = await dispatch(page, { type: "pulse", anchor: id });
    expect.soft(ring.accepted, `${id}: pulse accepted`).toMatchObject({ ok: true });
    // The ring's own box as placed (features/ring.ts sets left, top, width and height inline; the CSS animation scales
    // the on-screen box, so boundingBox() reads a moment of it; both printed), as cbio-actions.spec.ts reads it.
    const ringRect = (await page.locator(".pulse-ring").first().evaluate((el: HTMLElement) =>
      el.isConnected ? { x: parseFloat(el.style.left), y: parseFloat(el.style.top), width: parseFloat(el.style.width), height: parseFloat(el.style.height) } : null,
    )) as Rect | null;
    const ringSides = ringRect
      ? { left: target.x - ringRect.x, top: target.y - ringRect.y, right: ringRect.x + ringRect.width - (target.x + target.width), bottom: ringRect.y + ringRect.height - (target.y + target.height) }
      : null;
    expect.soft(ringSides, `${id}: a ring is shown`).not.toBeNull();
    if (ringSides) {
      for (const [side, gap] of Object.entries(ringSides)) {
        expect.soft(gap, `${id}: ring ${side} encloses the element`).toBeGreaterThanOrEqual(0);
        // 0.01 px: floating-point slack in the rectangle arithmetic, nothing more.
        expect.soft(gap, `${id}: ring ${side} within ${RING_TOLERANCE} px`).toBeLessThanOrEqual(RING_TOLERANCE + 0.01);
      }
    }
    await dispatch(page, { type: "clearPulse" });

    const move = await dispatch(page, { type: "moveTo", target: { kind: "anchor", id } });
    expect.soft(move.completed, `${id}: moveTo completed`).toMatchObject({ ok: true });
    const point = await dispatch(page, { type: "pointAt", target: { kind: "anchor", id } });
    expect.soft(point.completed, `${id}: pointAt completed`).toMatchObject({ ok: true });
    const hz = await settledHands(page);
    const now = (await anchorRect(page, id)).rect ?? target;
    const hand = Math.min(toRect(hz.handL, now), toRect(hz.handR, now));
    console.log("ER4-ANCHOR", JSON.stringify({ id, target: now, ring: ringRect, ringSides, handL: hz.handL, handR: hz.handR, hand }));
    expect.soft(hand, `${id}: hand within HAND_GAP + 4 px of the element`).toBeLessThanOrEqual(HAND_GAP + 4);
    await dispatch(page, { type: "goHome" });
  }

  // The region `field`: resolves inside the field's canvas, and Hazbot points at it.
  const field = (await resolve(page, { kind: "region", region: { name: "field" } })).point;
  const frameBox = await page.locator(SIM).boundingBox();
  const canvasBox = await sim.locator("#environment canvas").boundingBox();
  console.log("ER4-REGION", JSON.stringify({ field, frameBox, canvasBox, regions: await page.evaluate(() => (window as any).__hazbot.bridge.regions().map((r: any) => r.name)) }));
  expect(field, "region field resolves").not.toBeNull();
  if (field && canvasBox) expect.soft(toRect(field, canvasBox), "field's point lies on the field's canvas").toBe(0);
  const pointField = await dispatch(page, { type: "pointAt", target: { kind: "region", region: { name: "field" } } });
  expect.soft(pointField.completed, "pointAt region field completed").toMatchObject({ ok: true });
  await dispatch(page, { type: "goHome" });

  // Plan 028, unit GR (named edit; was: openGraph refused, the rejection naming graphControl, plan 022 K11): openGraph
  // succeeds and presses nothing (the chart is always shown); setGraphRange is refused, naming the page.
  const open = await dispatch(page, { type: "openGraph" });
  const outcome = open.accepted?.ok ? open.completed : open.accepted;
  expect(outcome?.ok, "openGraph succeeds").toBe(true);
  const range = await dispatch(page, { type: "setGraphRange", range: "all" });
  expect(range.accepted?.ok, "setGraphRange refused").toBe(false);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "action-rejected").length, { timeout: ACTION_MS }).toBeGreaterThan(rejectedBefore);
  const rejected = (await record(page)).filter((e) => e.kind === "action-rejected").slice(rejectedBefore);
  console.log("ER4-REJECTED", JSON.stringify(rejected.map((e) => ({ code: e.code, reason: e.reason, action: e.action }))));
  expect(rejected.some((e) => new RegExp(`setGraphRange is refused: on the page "${MODEL}"`).test(String(e.reason))), "the rejection names the page").toBe(true);

  // Hazbot pressed nothing.
  const events = await studentEvents(page);
  expect(events.length, "no student-event during the script").toBe(before);
  expect(events.filter((e) => e.actor === "hazbot")).toEqual([]);
});
