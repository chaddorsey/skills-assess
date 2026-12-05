// Probe (2026-11-20): can the surface find a zone's line on the simulation's
// graph, and the place where it climbs fastest, by reading the graph's own 2D
// drawing — with no change to the simulation? Opens the graph through the
// simulation's own tab, as a student would. Writes what it finds to
// HAZBOT_PROBE_OUT when set. See docs/completion/graph-probe.md.
import { writeFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

interface Point { x: number; y: number }
const SPARKS: Point[] = [{ x: 60, y: 80 }, { x: 180, y: 80 }];
// Line colours from upstream src/components/graph.tsx (zone 1, zone 2).
const ZONE_RGB: [number, number, number][] = [[0xe8, 0x5b, 0xd4], [0x2b, 0x95, 0xf0]];
const OUT = process.env.HAZBOT_PROBE_OUT;

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;

test("probe: a zone's line on the graph can be located from the graph's own drawing", async ({ page }) => {
  test.setTimeout(20 * 60_000);
  await page.goto("/");
  const sim = page.frameLocator('[data-testid="sim-frame"]');
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 120_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 120_000 });

  for (const spark of SPARKS) {
    await sim.locator('[data-testid="spark-button"]').click();
    await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
    const at = await h<Point>(page, "bridge.projectCell", spark);
    await clickAsStudent(page, at.x, at.y);
    await expect.poll(async () => (await h<any>(page, "bridge.readCellState"))?.sparks ?? [], { timeout: 10_000 }).toContainEqual(spark);
  }
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(40, 40);

  // Let the run end by itself, so the graph holds the whole run.
  await expect
    .poll(async () => (await h<any[]>(page, "events")).some((e) => e.name === "SimulationEnded" && e.data?.reason === "ByItself"), {
      timeout: 14 * 60_000,
      intervals: [2000],
    })
    .toBe(true);
  const ended = (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").at(-1);

  // Open the graph the way a student does.
  const before = (await h<any[]>(page, "events")).filter((e) => e.name === "ChartTabShown").length;
  await sim.locator('[data-testid="right-panel"] #base').click();
  await expect.poll(async () => (await h<any[]>(page, "events")).filter((e) => e.name === "ChartTabShown").length).toBe(before + 1);
  await page.waitForTimeout(2500); // the panel slides open and the chart draws

  const found = await page.evaluate((zoneRgb) => {
    const frame = document.querySelector('[data-testid="sim-frame"]') as HTMLIFrameElement;
    const doc = frame.contentDocument!;
    const panel = doc.querySelector('[data-testid="right-panel"]')!;
    const canvases = [...panel.querySelectorAll("canvas")] as HTMLCanvasElement[];
    const fr = frame.getBoundingClientRect();
    return canvases.map((canvas) => {
      const rect = canvas.getBoundingClientRect();
      const ctx = canvas.getContext("2d");
      if (!ctx) return { readable: false, width: canvas.width, height: canvas.height };
      const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const sx = rect.width / width;
      const sy = rect.height / height;
      const zones = zoneRgb.map(([r, g, b]) => {
        // For each column, the mean row of pixels close to the line's colour.
        const cols: { x: number; y: number }[] = [];
        let pixels = 0;
        for (let x = 0; x < width; x++) {
          let sum = 0;
          let n = 0;
          for (let y = 0; y < height; y++) {
            const i = (y * width + x) * 4;
            if (data[i + 3]! > 128 && Math.abs(data[i]! - r) < 40 && Math.abs(data[i + 1]! - g) < 40 && Math.abs(data[i + 2]! - b) < 40) {
              sum += y;
              n++;
            }
          }
          if (n > 0) {
            cols.push({ x, y: sum / n });
            pixels += n;
          }
        }
        if (cols.length < 10) return { pixels, columns: cols.length };
        // Steepest stretch: the 5%-of-width window with the greatest climb.
        const span = Math.max(4, Math.round(width * 0.05));
        let best = { climb: -1, from: cols[0]!, to: cols[0]! };
        for (let i = 0; i + 1 < cols.length; i++) {
          const a = cols[i]!;
          const j = cols.findIndex((c, k) => k > i && c.x - a.x >= span);
          if (j === -1) break;
          const climb = a.y - cols[j]!.y; // canvas y grows downward
          if (climb > best.climb) best = { climb, from: a, to: cols[j]! };
        }
        const toPage = (p: { x: number; y: number }) => ({ x: fr.left + rect.left + p.x * sx, y: fr.top + rect.top + p.y * sy });
        return {
          pixels,
          columns: cols.length,
          firstColumn: toPage(cols[0]!),
          lastColumn: toPage(cols.at(-1)!),
          steepest: { climbCanvasPx: best.climb, from: toPage(best.from), to: toPage(best.to) },
        };
      });
      return {
        readable: true,
        width,
        height,
        pageRect: { x: fr.left + rect.left, y: fr.top + rect.top, width: rect.width, height: rect.height },
        zones,
      };
    });
  }, ZONE_RGB);

  const shot = await page.screenshot(OUT ? { path: `${OUT}/graph-probe.png` } : undefined);
  expect(shot.length).toBeGreaterThan(0);
  const report = { sparks: SPARKS, outcome: ended?.data?.outcome ?? null, canvases: found };
  if (OUT) writeFileSync(`${OUT}/graph-probe.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));

  // The probe's own bar: a readable canvas with both zones' lines found across many columns.
  const chart = (found as any[]).find((c) => c.readable && c.zones?.every((z: any) => z.columns >= 10));
  expect(chart, "a readable graph canvas with both zone lines").toBeTruthy();
});
