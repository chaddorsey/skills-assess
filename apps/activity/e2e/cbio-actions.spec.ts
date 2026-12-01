// Plan 004, unit S12: Hazbot looks at, rings and points at Connected Bio's
// five anchors, and every graph, region, highlight, view and hold action is
// refused with a reason. Hazbot presses nothing (plan 004, Boundaries):
// actions are dispatched from the `script` source through the dispatcher,
// and the record gains no student event while Hazbot acts.
//
// The anchors are enumerated from Connected Bio's contracts table
// (`CBIO_ANCHORS`), each on the page where it is shown. Pointing is checked
// at 1440x900 only (plan 004, amendment 71).
//
// Measurements are printed as `S12-ANCHOR {json}` lines for
// docs/completion/S12.md; the per-anchor checks are soft, so one run reports
// every anchor.
import type { Page } from "@playwright/test";
import { CBIO_ANCHORS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

interface Point { x: number; y: number }
interface Rect { x: number; y: number; width: number; height: number }

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 600_000;
// features/actions.ts: the hand stops HAND_GAP short of what it points at
// (plan 003, amendment 60).
const HAND_GAP = 12;
const RING_TOLERANCE = 4;

// Each anchor on the page where it is shown: the population toolbar on A2P1,
// the breeding toolbar on A11P2, the left panel on both.
const PAGES: { readonly id: string; readonly ready: string; readonly anchors: readonly (keyof typeof CBIO_ANCHORS)[] }[] = [
  { id: "a2p1", ready: '[data-test="run-button"]', anchors: ["run-button", "reset-button", "explore-options", "backpack-items"] },
  { id: "a11p2", ready: '[data-test="breed-button"]', anchors: ["breed-button", "explore-options", "backpack-items"] },
];

test.use({ viewport: { width: 1440, height: 900 } });

const dispatch = (page: Page, action: unknown): Promise<{ accepted: any; completed: any }> =>
  page.evaluate((a) => (window as any).__hazbot.dispatch({ source: "script", action: a }), action);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const studentEventCount = async (page: Page): Promise<number> => (await record(page)).filter((e) => e.kind === "student-event").length;
const anchorRect = (page: Page, id: string): Promise<{ found: boolean; rect?: Rect }> =>
  page.evaluate((a) => (window as any).__hazbot.bridge.anchorRect(a), id);

// The distance from a point to the nearest point of a rectangle (0 inside it).
const toRect = (p: Point, r: Rect): number =>
  Math.hypot(Math.max(r.x - p.x, 0, p.x - (r.x + r.width)), Math.max(r.y - p.y, 0, p.y - (r.y + r.height)));

async function boot(page: Page, pageId: string, ready: string): Promise<void> {
  await page.goto(`/?sim=connected-bio-spaces&page=${pageId}`);
  await expect(page.frameLocator(SIM).locator(ready)).toBeVisible({ timeout: LOAD_MS });
  expect(await page.evaluate(() => (window as any).__hazbot.hazbotReady())).toBe(true);
}

test("every anchor in Connected Bio's table is checked on a page", () => {
  const covered = new Set(PAGES.flatMap((p) => p.anchors));
  expect([...covered].sort()).toEqual(Object.keys(CBIO_ANCHORS).sort());
});

for (const p of PAGES) {
  test(`${p.id}: each anchor resolves to one element; look, ring and point reach it; nothing is pressed`, async ({ page }) => {
    test.setTimeout(1_500_000);
    await boot(page, p.id, p.ready);
    const sim = page.frameLocator(SIM);
    const studentBefore = await studentEventCount(page);

    for (const id of p.anchors) {
      const locator = CBIO_ANCHORS[id];
      // Exactly one element, and the bridge finds it.
      expect.soft(await sim.locator(locator.selector).count(), `${id}: elements matching ${locator.selector}`).toBe(1);
      const found = await anchorRect(page, id);
      expect.soft(found.found, `${id}: the bridge finds it`).toBe(true);
      if (!found.found) continue;
      const target = found.rect!;

      // Look: recorded as dispatched, at the anchor's centre.
      const look = await dispatch(page, { type: "lookAt", target: { kind: "anchor", id } });
      expect.soft(look.accepted, `${id}: lookAt accepted`).toMatchObject({ ok: true });
      const resolved = await page.evaluate((a) => (window as any).__hazbot.resolveTarget({ kind: "anchor", id: a }).point, id);
      const centre = { x: target.x + target.width / 2, y: target.y + target.height / 2 };
      const lookOff = Math.hypot(resolved.x - centre.x, resolved.y - centre.y);
      expect.soft(lookOff, `${id}: lookAt's point is the anchor's centre`).toBeLessThanOrEqual(RING_TOLERANCE);

      // Ring: encloses the anchor within 4 px on every side.
      const ring = await dispatch(page, { type: "pulse", anchor: id });
      expect.soft(ring.accepted, `${id}: pulse accepted`).toMatchObject({ ok: true });
      // The ring's own box, as placed (features/ring.ts sets left, top, width
      // and height inline). Its on-screen box also breathes: the CSS pulse
      // animation scales it up to 1.08 about its centre (apps/activity/
      // index.html, `@keyframes pulse-ring`), so `boundingBox()` reads a
      // moment of that animation, not the ring's place. Both are printed.
      const ringRect = (await page.locator(".pulse-ring").first().evaluate((el: HTMLElement) =>
        el.isConnected ? { x: parseFloat(el.style.left), y: parseFloat(el.style.top), width: parseFloat(el.style.width), height: parseFloat(el.style.height) } : null,
      )) as Rect | null;
      const ringOnScreen = (await page.locator(".pulse-ring").first().boundingBox()) as Rect | null;
      const ringSides = ringRect
        ? {
            left: target.x - ringRect.x,
            top: target.y - ringRect.y,
            right: ringRect.x + ringRect.width - (target.x + target.width),
            bottom: ringRect.y + ringRect.height - (target.y + target.height),
          }
        : null;
      expect.soft(ringSides, `${id}: a ring is shown`).not.toBeNull();
      if (ringSides) {
        for (const [side, gap] of Object.entries(ringSides)) {
          expect.soft(gap, `${id}: ring ${side} encloses the anchor`).toBeGreaterThanOrEqual(0);
          // 0.01 px: floating-point slack in the rectangle arithmetic, nothing more.
          expect.soft(gap, `${id}: ring ${side} within ${RING_TOLERANCE} px`).toBeLessThanOrEqual(RING_TOLERANCE + 0.01);
        }
      }
      await dispatch(page, { type: "clearPulse" });

      // Point: Hazbot goes to the anchor and points; the hand ends within
      // HAND_GAP + 4 px of it.
      const move = await dispatch(page, { type: "moveTo", target: { kind: "anchor", id } });
      expect.soft(move.completed, `${id}: moveTo completed`).toMatchObject({ ok: true });
      const point = await dispatch(page, { type: "pointAt", target: { kind: "anchor", id } });
      expect.soft(point.completed, `${id}: pointAt completed`).toMatchObject({ ok: true });
      // The point pose is a clip, held once reached (the same wait as
      // flood-actions.spec.ts, whose run 3 caught hands mid-raise): read the
      // hands once neither has moved more than 0.5 px across three looks
      // 250 ms apart, 15 s at most. Plan 004 amendment 95(c).
      let hz = await page.evaluate(() => (window as any).__hazbot.hazbot());
      for (let waited = 0, still = 0; waited < 15_000 && still < 3; waited += 250) {
        await page.waitForTimeout(250);
        const next = await page.evaluate(() => (window as any).__hazbot.hazbot());
        const moved = Math.max(
          Math.hypot(next.handL.x - hz.handL.x, next.handL.y - hz.handL.y),
          Math.hypot(next.handR.x - hz.handR.x, next.handR.y - hz.handR.y),
        );
        still = moved < 0.5 ? still + 1 : 0;
        hz = next;
      }
      const now = (await anchorRect(page, id)).rect ?? target;
      const hand = Math.min(toRect(hz.handL, now), toRect(hz.handR, now));
      console.log("S12-ANCHOR", JSON.stringify({ page: p.id, id, target: now, lookOff, ring: ringRect, ringOnScreen, ringSides, foot: hz.foot, head: hz.head, handL: hz.handL, handR: hz.handR, hand }));
      expect.soft(hand, `${id}: hand within HAND_GAP + 4 px of the anchor`).toBeLessThanOrEqual(HAND_GAP + 4);
      await dispatch(page, { type: "goHome" });
    }

    // Hazbot pressed nothing: no student event appeared while it acted.
    expect(await studentEventCount(page)).toBe(studentBefore);
  });
}

test("graph, region, highlight, view and hold actions are refused with reasons, and nothing is pressed", async ({ page }) => {
  test.setTimeout(1_500_000);
  await boot(page, "a2p1", '[data-test="run-button"]');
  const studentBefore = await studentEventCount(page);
  const actions: { action: unknown; capability?: string }[] = [
    { action: { type: "openGraph" }, capability: "graphControl" },
    { action: { type: "closeGraph" }, capability: "graphControl" },
    { action: { type: "setGraphRange", range: "all" }, capability: "graphControl" },
    { action: { type: "clearGraphHighlight" }, capability: "graphControl" },
    { action: { type: "highlightGraph", series: "zone1", stretch: "whole" } },
    { action: { type: "clearHighlight" }, capability: "highlight" },
    { action: { type: "highlight", region: { name: "burned" }, style: "tint" } },
    { action: { type: "view", region: { name: "zone", index: 0 } } },
    { action: { type: "restoreView" }, capability: "camera" },
    { action: { type: "pointAt", target: { kind: "region", region: { name: "burned" } } } },
    { action: { type: "pointAt", target: { kind: "graph", series: "zone1", stretch: "whole" } } },
  ];
  const outcomes: unknown[] = [];
  for (const { action, capability } of actions) {
    const r = await dispatch(page, action);
    const outcome = r.accepted.ok ? r.completed : r.accepted;
    outcomes.push({ action, outcome });
    expect.soft(outcome.ok, JSON.stringify(action)).toBe(false);
    expect.soft(typeof outcome.reason, JSON.stringify(action)).toBe("string");
    expect.soft(outcome.reason.length, JSON.stringify(action)).toBeGreaterThan(0);
    if (capability) expect.soft(outcome.reason, JSON.stringify(action)).toContain(`the simulation "connected-bio-spaces" has no`);
    if (capability) expect.soft(outcome.reason, JSON.stringify(action)).toContain(capability);
  }
  console.log("S12-REFUSALS", JSON.stringify(outcomes));
  const rejected = (await record(page)).filter((e) => e.kind === "action-rejected");
  expect(rejected.length).toBeGreaterThanOrEqual(actions.filter((a) => a.capability).length);
  expect(await studentEventCount(page)).toBe(studentBefore);
});
