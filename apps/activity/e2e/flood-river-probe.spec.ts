// Plan 013 (flood-map pointing), browser runs owed by N2/N4: a MEASUREMENT
// probe, not a test of product behaviour. On each of the nine flood pages, at
// entry (default camera, 1440x900, nothing pressed), it records for
// river-at-gauge-1..3 (the map tour's targets are gauges 1 and 2): the bridge's
// projected point and `visible`; the bridge's own covered test
// (`bridge.regionCovered`, which reads `canvasShownAt` in the simulation's
// document); an independent check from inside the frame
// (`document.elementFromPoint(...) === canvas`); and whether `resolveTarget`
// returns a point. Written for docs/completion/013-N4.md ("whether a river point
// is under flood's own controls at entry", owed since N4).
//
// Hazbot does nothing here: no action is dispatched; the test presses nothing.
// The only assertions are that each page loaded and that the record holds no
// student event. Each measurement is printed as `RIVER-NOTES {...}`.
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

interface Point { x: number; y: number }

const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 600_000;
const PAGES = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"] as const;
const RIVER = ["river-at-gauge-1", "river-at-gauge-2", "river-at-gauge-3"] as const;

test.use({ viewport: { width: 1440, height: 900 } });

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const r1 = (n: number): number => Math.round(n * 10) / 10;

for (const pageId of PAGES) {
  test(`river points at entry on ${pageId}`, async ({ page }) => {
    test.setTimeout(LOAD_MS + 120_000);
    await page.goto(`/?sim=flooding-model&page=${pageId}`, { waitUntil: "commit" });
    const sim = page.frameLocator('[data-testid="sim-frame"]');
    await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
    await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
    // The camera's first frames settle; wait until a river point's projection holds still (1 px) for 1 s.
    let last: Point | null = null;
    let still = 0;
    for (let waited = 0; waited < 30_000 && still < 4; waited += 250) {
      await page.waitForTimeout(250);
      const r = (await h<any[]>(page, "bridge.regions")).find((x) => x.name === "river-at-gauge-1");
      const p = r ? await h<{ x: number; y: number } | null>(page, "bridge.projectCell", r.centroid) : null;
      still = p && last && Math.hypot(p.x - last.x, p.y - last.y) < 1 ? still + 1 : 0;
      last = p;
    }
    const frameBox = (await page.locator('[data-testid="sim-frame"]').boundingBox())!;
    const canvasBox = (await sim.locator('canvas[data-engine^="three.js"]').boundingBox())!;
    const regions = await h<any[]>(page, "bridge.regions");
    const rows: Record<string, unknown> = {};
    for (const name of RIVER) {
      const r = regions.find((x) => x.name === name);
      if (!r) { rows[name] = { region: false }; continue; }
      const p = await h<{ x: number; y: number; visible: boolean } | null>(page, "bridge.projectCell", r.centroid);
      const covered = p ? await h<boolean>(page, "bridge.regionCovered", { name }, { x: p.x, y: p.y }) : null;
      const top = p
        ? await floodFrame(page).evaluate(([x, y]) => {
            const canvas = document.querySelector('canvas[data-engine^="three.js"]') ?? document.querySelector("canvas");
            const el = document.elementFromPoint(x, y);
            return { canvasOnTop: el === canvas, topmost: el ? `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : ""}` : null };
          }, [p.x - frameBox.x, p.y - frameBox.y] as const)
        : null;
      const at = (await h<{ point: Point | null }>(page, "resolveTarget", { kind: "region", region: { name } })).point;
      rows[name] = { projected: p && { x: r1(p.x), y: r1(p.y), visible: p.visible }, bridgeCovered: covered, ...top, resolves: at !== null };
    }
    const events = (await h<any[]>(page, "record")).filter((e) => e.kind === "student-event");
    console.log(`RIVER-NOTES ${JSON.stringify({ page: pageId, settledSamples: still, canvas: { x: r1(canvasBox.x), y: r1(canvasBox.y), w: r1(canvasBox.width), h: r1(canvasBox.height) }, rows })}`);
    expect(events.filter((e) => e.actor !== "student")).toEqual([]);
  });
}
