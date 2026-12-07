// Plan 016, unit L1 (section 6b.3, done-when 4): Hazbot looks at and points at the Lab water model's anchors, and
// Hazbot presses nothing. Actions are dispatched from the `script` source through the dispatcher (as
// cbio-actions.spec.ts does); the record gains no student event while Hazbot acts, and no student event is ever
// `actor: "hazbot"`. An action at an anchor the Lab's vocabulary does not have is rejected `unknown-target`.
//
// The anchors are enumerated from contracts' LAB_ANCHORS: all six on a2p5, five on a3p2 (no Starting Water Level menu
// there, so `template-pulldown` does not currently exist on a3p2). Pointing is measured as cbio-actions measured it:
// lookAt's point is the anchor's centre (within 4 px), and the pointing hand ends within HAND_GAP + 4 = 16 px of the
// anchor. The hand's distance to the anchor's centre is printed too (`L1-ANCHOR` lines), for the completion note.
//
// The regions (L1's S6 member) are measured at both stage sizes (plan 016 6b.8: "whether the region coordinates of L1
// match what the student sees at both stage sizes (L1 measures)"): each region's resolved page point is read back,
// inside the water page, through AgentScript's own `patches.patchAtPixel` (the model's inverse of its drawing), and
// must land on the region's centroid patch; the patch's type there is printed (`L1-REGION` lines).
//
// The model is never started here and nothing waits for it to end (it never ends: 016-L0.md). Every wait has an
// explicit timeout; each test's timeout is at most 5 minutes.
import type { Frame, Page } from "@playwright/test";
import { LAB_ANCHORS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

interface Point { x: number; y: number }
interface Rect { x: number; y: number; width: number; height: number }

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 180_000;
const ACTION_MS = 30_000;
// features/actions.ts: the hand stops HAND_GAP short of what it points at.
const HAND_GAP = 12;
const LOOK_TOLERANCE = 4;

type AnchorId = keyof typeof LAB_ANCHORS;
const ALL = Object.keys(LAB_ANCHORS) as AnchorId[];

const PAGES: { readonly id: "a2p5" | "a3p2"; readonly interactive: string; readonly anchors: readonly AnchorId[]; readonly regions: readonly string[]; readonly absentRegion: string }[] = [
  { id: "a2p5", interactive: "water-table", anchors: ALL, regions: ["river", "left-bank", "right-bank"], absentRegion: "farm" },
  { id: "a3p2", interactive: "water-permeability", anchors: ALL.filter((a) => a !== "template-pulldown"), regions: ["farm", "pavement"], absentRegion: "river" },
];

// Dispatches from the `script` source; resolves with a timeout marker rather than hanging.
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
const centreOf = (r: Rect): Point => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });

// The water page's frame inside the shell.
const modelFrame = (page: Page): Frame | undefined => page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html")).at(-1);

async function boot(page: Page, pageId: string, interactive: string): Promise<void> {
  await page.goto(`/?sim=lab&page=${pageId}`, { timeout: LOAD_MS });
  const iframe = page.locator(SIM);
  await expect(iframe).toHaveCount(1, { timeout: LOAD_MS });
  expect(await iframe.getAttribute("src", { timeout: LOAD_MS })).toBe(`/sim/lab/index.html?interactive=${interactive}`);
  await expect(page.frameLocator(SIM).locator("#interactive")).toHaveAttribute("data-connected", "1", { timeout: LOAD_MS });
  await expect
    .poll(
      async () =>
        (await modelFrame(page)?.evaluate(() => {
          const m = (window as any).APP;
          return Boolean(m && m.template && m.world && m.patches && m.patches.some((p: any) => p.type !== "sky"));
        })) ?? false,
      { timeout: LOAD_MS, intervals: [500] },
    )
    .toBe(true);
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.hazbotReady()), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
}

// Reads the hands once neither has moved more than 0.5 px across three looks 250 ms apart, 15 s at most (as
// cbio-actions.spec.ts does).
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

// A page point read back in the water page: the patch AgentScript's own `patchAtPixel` finds there, and its type.
async function patchAt(page: Page, point: Point): Promise<{ x: number; y: number; type: string } | null> {
  const frame = modelFrame(page);
  if (!frame) return null;
  const box = await (await frame.frameElement()).boundingBox();
  const border = await (await frame.frameElement()).evaluate((el: HTMLElement) => ({ left: el.clientLeft, top: el.clientTop }));
  if (!box) return null;
  return frame.evaluate(
    ([x, y]) => {
      const canvas = document.querySelector("#layers canvas") as HTMLCanvasElement | null;
      const m = (window as any).APP;
      if (!canvas || !m) return null;
      const r = canvas.getBoundingClientRect();
      const p = m.patches.patchAtPixel(((x - r.left) / r.width) * canvas.width, ((y - r.top) / r.height) * canvas.height);
      return { x: p.x, y: p.y, type: String(p.type) };
    },
    [point.x - box.x - border.left, point.y - box.y - border.top] as const,
  );
}

async function measureRegions(page: Page, p: (typeof PAGES)[number], size: string): Promise<void> {
  const regions = (await page.evaluate(() => (window as any).__hazbot.bridge.regions())) as { name: string; centroid: Point }[];
  expect(regions.map((r) => r.name), `${p.id} ${size}: the regions present`).toEqual([...p.regions]);
  for (const r of regions) {
    const at = (await resolve(page, { kind: "region", region: { name: r.name } })).point;
    expect.soft(at, `${p.id} ${size} ${r.name}: resolves to a point`).not.toBeNull();
    if (!at) continue;
    const patch = await patchAt(page, at);
    console.log("L1-REGION", JSON.stringify({ page: p.id, size, name: r.name, centroid: r.centroid, point: at, patch }));
    expect.soft(patch && { x: patch.x, y: patch.y }, `${p.id} ${size} ${r.name}: the model reads the point back as the centroid patch`).toEqual(r.centroid);
    // The banks, the farm and the pavement are ground; the river's centre is in the valley, above the ground.
    if (patch) expect.soft(patch.type === "sky", `${p.id} ${size} ${r.name}: patch type ${patch.type}`).toBe(r.name === "river");
  }
  // The other page's place does not currently exist here.
  expect((await resolve(page, { kind: "region", region: { name: p.absentRegion } })).point, `${p.id}: ${p.absentRegion} is absent`).toBeNull();
}

test.describe("1440 x 900", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("every anchor in the Lab's table is checked on a page", () => {
    expect([...new Set(PAGES.flatMap((p) => p.anchors))].sort()).toEqual([...ALL].sort());
    expect(PAGES.map((p) => p.anchors.length)).toEqual([6, 5]);
  });

  for (const p of PAGES) {
    test(`${p.id}: Hazbot looks at and points at each of its ${p.anchors.length} anchors; nothing is pressed; an unknown anchor is unknown-target`, async ({ page }) => {
      test.setTimeout(TEST_MS);
      await boot(page, p.id, p.interactive);
      const sim = page.frameLocator(SIM);
      const before = (await studentEvents(page)).length;

      for (const id of p.anchors) {
        const locator = LAB_ANCHORS[id];
        expect.soft(await sim.locator(locator.selector).count(), `${id}: elements matching ${locator.selector}`).toBe(1);
        const found = await anchorRect(page, id);
        expect.soft(found.found, `${id}: the bridge finds it`).toBe(true);
        if (!found.found) continue;
        const target = found.rect!;
        const centre = centreOf(target);

        const look = await dispatch(page, { type: "lookAt", target: { kind: "anchor", id } });
        expect.soft(look.timedOut, `${id}: lookAt answered`).toBeUndefined();
        expect.soft(look.accepted, `${id}: lookAt accepted`).toMatchObject({ ok: true });
        const resolved = (await resolve(page, { kind: "anchor", id })).point!;
        const lookOff = Math.hypot(resolved.x - centre.x, resolved.y - centre.y);
        expect.soft(lookOff, `${id}: lookAt's point is the anchor's centre`).toBeLessThanOrEqual(LOOK_TOLERANCE);

        const move = await dispatch(page, { type: "moveTo", target: { kind: "anchor", id } });
        expect.soft(move.completed, `${id}: moveTo completed`).toMatchObject({ ok: true });
        const point = await dispatch(page, { type: "pointAt", target: { kind: "anchor", id } });
        expect.soft(point.completed, `${id}: pointAt completed`).toMatchObject({ ok: true });
        const hz = await settledHands(page);
        const now = (await anchorRect(page, id)).rect ?? target;
        const hand = Math.min(toRect(hz.handL, now), toRect(hz.handR, now));
        const nowCentre = centreOf(now);
        const handToCentre = Math.min(Math.hypot(hz.handL.x - nowCentre.x, hz.handL.y - nowCentre.y), Math.hypot(hz.handR.x - nowCentre.x, hz.handR.y - nowCentre.y));
        console.log("L1-ANCHOR", JSON.stringify({ page: p.id, id, target: now, lookOff, handL: hz.handL, handR: hz.handR, hand, handToCentre }));
        expect.soft(hand, `${id}: hand within HAND_GAP + 4 px of the anchor`).toBeLessThanOrEqual(HAND_GAP + 4);
        await dispatch(page, { type: "goHome" });
      }

      // On a3p2 the menu is a known anchor that does not currently exist; on both pages a name the Lab's vocabulary
      // does not have is rejected unknown-target.
      if (!p.anchors.includes("template-pulldown")) expect((await anchorRect(page, "template-pulldown")).found).toBe(false);
      const unknown = await dispatch(page, { type: "pointAt", target: { kind: "anchor", id: "lab-not-an-anchor" } });
      expect(unknown.accepted).toMatchObject({ ok: false, code: "unknown-target" });

      // Hazbot pressed nothing: no student event appeared while it acted, and none is Hazbot's.
      const events = await studentEvents(page);
      expect(events.length).toBe(before);
      expect(events.filter((e) => e.actor === "hazbot")).toEqual([]);
      const rejected = (await record(page)).filter((e) => e.kind === "action-rejected");
      console.log("L1-REJECTED", JSON.stringify(rejected.map((e) => ({ code: e.code, reason: e.reason }))));

      await measureRegions(page, p, "1440x900");
    });
  }
});

test.describe("1280 x 800", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  for (const p of PAGES) {
    test(`${p.id}: the regions resolve onto their places at the smaller stage`, async ({ page }) => {
      test.setTimeout(TEST_MS);
      await boot(page, p.id, p.interactive);
      await measureRegions(page, p, "1280x800");
    });
  }
});
