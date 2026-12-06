// Plan 016, unit L0: the measurements the plan's L0 asks for, taken from the
// local build inside our host (docs/completion/016-L0.md records the values).
// Not a gate: each test logs one `L0-MEASURE <name> <json>` line and asserts
// only what it must to have measured at all. The test presses the shell's
// controls as the student would; the model's state is READ from the water
// page's own globals (`window.APP`, set by upstream `lab-embeddable.html`),
// with no patch: that reading is itself one of the measurements.
//
// Every run here is bounded: a run that does not reach what it waits for is
// recorded with the model time it reached and the bound.
import os from "node:os";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { readFileSync } from "node:fs";

// Flood's page table and query, as src/sims/flooding-model/adapter.ts builds it
// (that module imports JSON without an import attribute, which a spec cannot load).
const FLOOD_PAGES = JSON.parse(readFileSync(new URL("../src/sims/flooding-model/pages.json", import.meta.url), "utf8")) as { id: string; params: Record<string, string> }[];
const PLAIN = /^[A-Za-z0-9.,[\]_-]*$/;
const floodQuery = (page: { params: Record<string, string> }): string =>
  Object.entries(page.params).map(([k, v]) => `${k}=${PLAIN.test(v) ? v : encodeURIComponent(v)}`).join("&");

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 300_000;
const load1 = () => os.loadavg()[0]!.toFixed(1);
// HAZBOT_L0_ONLY=<words>: run only the tests whose title holds those words (a re-measure).
const ONLY = process.env.HAZBOT_L0_ONLY;
test.beforeEach(({}, info) => {
  test.skip(Boolean(ONLY) && !info.title.includes(ONLY!), "HAZBOT_L0_ONLY");
});
const report = (name: string, value: unknown) => console.log(`L0-MEASURE ${name} ${JSON.stringify(value)}`);

const modelFrame = (page: Page): Frame | undefined => page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html")).at(-1);
const shellFrame = (page: Page): Frame | undefined => page.frames().find((f) => f.url().includes("/sim/lab/index.html"));

async function waitForModel(page: Page, load: number): Promise<void> {
  await expect(page.frameLocator(SIM).locator("#interactive")).toHaveAttribute("data-connected", String(load), { timeout: LOAD_MS });
  await expect
    .poll(async () => (await modelFrame(page)?.evaluate(() => {
      const m = (window as any).APP;
      return Boolean(m && m.template && m.patches && m.patches.some((p: any) => p.type !== "sky"));
    })) ?? false, { timeout: LOAD_MS, intervals: [100] })
    .toBe(true);
}

// Runs in the water page. Everything here is read from upstream's own objects:
// `APP` (the WaterModel), its `anim` (ticks), `patches` (type per patch),
// `rain` (water agents, x and y), `spotlightAgent` (the followed droplet).
// Water-table height of a column: the highest y whose patch and the two below
// it all hold a water agent (a falling drop is alone in its column). Zones:
// the water-table models' banks are the columns whose ground surface is at or
// above y -20 (-17 and -18 in all three templates), the river the columns whose
// surface is at or below y -45; the permeability model's farm is the columns
// whose surface patch is "soil" and its pavement those whose surface is "rock4".
const READ_STATE = () => {
  const m = (window as any).APP;
  if (!m || !m.patches) return null;
  const ps = m.patches;
  const minX = ps.minX, maxX = ps.maxX, minY = ps.minY, maxY = ps.maxY;
  const W = maxX - minX + 1, H = maxY - minY + 1;
  const surface = new Array(W).fill(-Infinity);
  const surfaceType = new Array(W).fill("sky");
  const type: string[] = new Array(W * H);
  for (const p of ps) {
    type[(p.y - minY) * W + (p.x - minX)] = p.type;
    if (p.type !== "sky" && p.y > surface[p.x - minX]) {
      surface[p.x - minX] = p.y;
      surfaceType[p.x - minX] = p.type;
    }
  }
  const occ = new Uint8Array(W * H);
  for (const a of m.rain) {
    const x = Math.round(a.x) - minX, y = Math.round(a.y) - minY;
    if (x >= 0 && x < W && y >= 0 && y < H) occ[y * W + x] = 1;
  }
  const at = (x: number, y: number) => (y >= 0 && y < H ? occ[y * W + x] : 0);
  const wt = new Array(W).fill(-Infinity);
  for (let x = 0; x < W; x++) {
    for (let y = H - 1; y >= 2; y--) {
      if (at(x, y) && at(x, y - 1) && at(x, y - 2)) {
        wt[x] = y + minY;
        break;
      }
    }
  }
  const zone = (pred: (x: number) => boolean) => {
    const cols = [...Array(W).keys()].filter(pred);
    let above = 0, below = 0, standing = 0;
    for (const x of cols) {
      for (let y = 0; y < H; y++) {
        if (!occ[y * W + x]) continue;
        const yy = y + minY;
        if (type[y * W + x] === "sky") {
          above++;
          if (yy <= surface[x] + 3) standing++;
        } else below++;
      }
    }
    const atSurface = cols.filter((x) => wt[x] >= surface[x]).length;
    const levels = cols.map((x) => wt[x]).filter((v) => v > -Infinity).sort((a, b) => a - b);
    const median = levels.length ? levels[Math.floor(levels.length / 2)] : null;
    return { columns: cols.length, atSurface, above, standing, below, medianWaterTable: median };
  };
  const ticks = m.anim.ticks;
  return {
    ticks,
    month: ticks / m.ticksPerMonth,
    template: m.template,
    rainProbability: m.rainProbability,
    water: m.rain.length,
    running: !m.anim.animStop,
    spotlight: m.spotlightAgent ? { x: m.spotlightAgent.x, y: m.spotlightAgent.y, onSurfaceType: surfaceType[Math.round(m.spotlightAgent.x) - minX], patchType: m.spotlightAgent.p?.type } : null,
    banks: zone((x) => surface[x] >= -20),
    river: zone((x) => surface[x] <= -45),
    farm: zone((x) => surfaceType[x] === "soil"),
    pavement: zone((x) => surfaceType[x] === "rock4"),
    ticksPerSec: m.anim.ticksPerSec(),
    drawsPerSec: m.anim.drawsPerSec(),
  };
};

async function boot(page: Page, pageId: string): Promise<number> {
  const t0 = Date.now();
  await page.goto(`/?sim=lab&page=${pageId}`);
  await waitForModel(page, 1);
  return Date.now() - t0;
}

test("load time per page, three loads each; rendering technology; what is readable without a patch", async ({ page }) => {
  test.setTimeout(1_200_000);
  const loads: Record<string, number[]> = { a2p5: [], a3p2: [] };
  for (let i = 0; i < 3; i++) {
    for (const id of ["a2p5", "a3p2"] as const) {
      const ms = await boot(page, id);
      loads[id]!.push(ms);
      report("load", { page: id, ms, run: i + 1, load1: load1() });
    }
  }
  // The page now on screen is a3p2; the rendering technology is the same file on both.
  const tech = await modelFrame(page)!.evaluate(() => {
    const canvases = [...document.querySelectorAll("canvas")] as HTMLCanvasElement[];
    return canvases.map((c) => ({
      id: c.id,
      parent: c.parentElement?.id,
      w: c.width,
      h: c.height,
      // A canvas that already has a 2D context returns it; a WebGL one returns null.
      is2d: c.getContext("2d") !== null,
    }));
  });
  report("rendering", tech);
  const readable = await modelFrame(page)!.evaluate(() => {
    const w = window as any;
    return {
      APP: typeof w.APP,
      ABMmodelIsAPP: w.ABM?.model === w.APP,
      ticks: typeof w.APP?.anim?.ticks,
      ticksPerMonth: w.APP?.ticksPerMonth,
      ticksPerYear: w.APP?.ticksPerYear,
      template: w.APP?.template,
      rain: Array.isArray(w.APP?.rain) || typeof w.APP?.rain?.length === "number",
      patches: w.APP?.patches?.length,
      world: { minX: w.APP?.patches?.minX, maxX: w.APP?.patches?.maxX, minY: w.APP?.patches?.minY, maxY: w.APP?.patches?.maxY },
      spotlightAgentKey: "spotlightAgent" in (w.APP ?? {}),
      animRate: w.APP?.anim?.rate,
      multiStep: w.APP?.anim?.multiStep,
    };
  });
  report("readable", readable);
  report("loads", loads);
});

test("layout rectangles of every control at 1440x900 and 1280x800 (page coordinates)", async ({ page }) => {
  test.setTimeout(900_000);
  for (const id of ["a2p5", "a3p2"] as const) {
    for (const [w, h] of [[1440, 900], [1280, 800]] as const) {
      await page.setViewportSize({ width: w, height: h });
      await boot(page, id);
      const frameBox = (await page.locator(SIM).boundingBox())!;
      const inner = await shellFrame(page)!.evaluate(() => {
        const r = (sel: string) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const b = el.getBoundingClientRect();
          return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) };
        };
        return {
          interactive: r("#interactive"),
          model: r("#iframe-model"),
          templatePulldown: r("#templatePulldown select"),
          rainSlider: r("#rainSlider input"),
          rainSliderComponent: r("#rainSlider"),
          reset: r("#playback .reset"),
          playPause: r("#playback .play-pause"),
          followRainButton: r("#followRainButton button"),
          fontSize: getComputedStyle(document.getElementById("interactive")!).fontSize,
        };
      });
      const toPage = (b: { x: number; y: number; w: number; h: number } | null) =>
        b && { x: +(b.x + frameBox.x).toFixed(1), y: +(b.y + frameBox.y).toFixed(1), w: b.w, h: b.h };
      const out: Record<string, unknown> = { page: id, viewport: `${w}x${h}`, simFrame: frameBox, fontSize: inner.fontSize };
      for (const [k, v] of Object.entries(inner)) if (k !== "fontSize") out[k] = toPage(v as any);
      report("layout", out);
      await page.screenshot({ path: test.info().outputPath(`layout-${id}-${w}x${h}.png`) });
    }
  }
});

// Saturation, measured without falling drops counting: a column "has the
// water table at the surface" when its top ground patch and the three ground
// patches below it all hold water; "standing water" when, on top of that, the
// sky patch above the surface holds water too. The river's level is the top of
// the unbroken water run that starts on the river bed. (A first version of this
// test read "three stacked drops anywhere" and was fooled by falling streams:
// run lab3 reported a bank column at the surface at tick 98, then none.)
const READ_SATURATION = () => {
  const m = (window as any).APP;
  const ps = m.patches;
  const minX = ps.minX, minY = ps.minY, W = ps.maxX - minX + 1, H = ps.maxY - minY + 1;
  const surface = new Array(W).fill(-Infinity);
  for (const p of ps) if (p.type !== "sky" && p.y > surface[p.x - minX]) surface[p.x - minX] = p.y;
  const occ = new Uint8Array(W * H);
  for (const a of m.rain) {
    const x = Math.round(a.x) - minX, y = Math.round(a.y) - minY;
    if (x >= 0 && x < W && y >= 0 && y < H) occ[y * W + x] = 1;
  }
  const at = (x: number, y: number) => (y - minY >= 0 && y - minY < H ? occ[(y - minY) * W + x] : 0);
  let banks = 0, saturated = 0, standing = 0;
  const riverLevels: number[] = [];
  for (let x = 0; x < W; x++) {
    const s = surface[x];
    if (s >= -20) {
      banks++;
      if (at(x, s) && at(x, s - 1) && at(x, s - 2) && at(x, s - 3)) {
        saturated++;
        if (at(x, s + 1)) standing++;
      }
    } else if (s <= -45) {
      let y = s + 1;
      while (at(x, y)) y++;
      riverLevels.push(y - 1);
    }
  }
  riverLevels.sort((p, q) => p - q);
  return { ticks: m.anim.ticks, banks, saturated, standing, riverMedian: riverLevels[Math.floor(riverLevels.length / 2)], water: m.rain.length };
};

test("high template, default rain: model time at which the water table first reaches the surface (three runs); the model never ends on its own", async ({ page }) => {
  test.setTimeout(2_400_000);
  // Model time is what is asked, and it does not depend on how fast the page
  // draws: so the model is advanced by its own animator's step (`anim.step()`,
  // what its animation loop calls), one model month (61 ticks) per call, while
  // stopped. Bounded at 4 model years or 8 minutes of wall time per run.
  const BOUND_MS = 480_000;
  const MAX_TICKS = 4 * 732;
  await boot(page, "a2p5");
  const shell = page.frameLocator(SIM);
  await shell.locator("#templatePulldown select").selectOption({ label: "High" });
  let load = 2;
  for (let run = 1; run <= 3; run++) {
    if (run > 1) {
      await shell.locator("#playback .reset").click();
      load += 1;
    }
    await waitForModel(page, load);
    const s0 = (await modelFrame(page)!.evaluate(READ_STATE))!;
    expect(s0.template).toBe("state/low-res/water-table-high.json");
    expect(s0.rainProbability).toBe(0.5);
    const first0 = await modelFrame(page)!.evaluate(READ_SATURATION);
    const t0 = Date.now();
    const marks: Record<string, unknown> = {};
    const series: unknown[] = [];
    let s = first0;
    while (Date.now() - t0 < BOUND_MS && s.ticks < MAX_TICKS) {
      s = await modelFrame(page)!.evaluate((READ) => {
        const m = (window as any).APP;
        for (let i = 0; i < 61; i++) m.anim.step();
        return (new Function(`return (${READ})()`))();
      }, READ_SATURATION.toString());
      series.push([s.ticks, s.saturated, s.standing, s.riverMedian, s.water]);
      const mark = { ticks: s.ticks, month: s.ticks / 61, wallMs: Date.now() - t0 };
      if (!marks.firstBankSaturated && s.saturated > 0) marks.firstBankSaturated = mark;
      if (!marks.tenthBanksSaturated && s.saturated >= s.banks / 10) marks.tenthBanksSaturated = mark;
      if (!marks.halfBanksSaturated && s.saturated >= s.banks / 2) marks.halfBanksSaturated = mark;
      if (!marks.firstStanding && s.standing > 0) marks.firstStanding = mark;
      if (!marks.riverAtBankHeight && (s.riverMedian ?? -Infinity) >= -18) marks.riverAtBankHeight = mark;
      if (marks.halfBanksSaturated && marks.riverAtBankHeight) break;
    }
    report("surface-run", { run, at0: first0, marks, last: s, boundMs: BOUND_MS, maxTicks: MAX_TICKS, wallMs: Date.now() - t0, load1: load1() });
    report("surface-series", { run, every: "61 ticks (one model month)", columns: ["ticks", "bankColumnsSaturated", "bankColumnsStanding", "riverMedianLevel", "water"], series });
    await modelFrame(page)!.evaluate(() => (window as any).APP.draw());
    await page.screenshot({ path: test.info().outputPath(`high-run${run}.png`) });
  }
  // The model never ends on its own: started at the end, it is still running 20 s later.
  await shell.locator("#playback .play-pause").click();
  await page.waitForTimeout(20_000);
  const still = (await modelFrame(page)!.evaluate(READ_STATE))!;
  report("no-end", { running: still.running, ticks: still.ticks });
  expect(still.running).toBe(true);
});

test("permeability: where rain goes on the farm and on the pavement", async ({ page }) => {
  test.setTimeout(900_000);
  await boot(page, "a3p2");
  const shell = page.frameLocator(SIM);
  await shell.locator("#playback .play-pause").click();
  const t0 = Date.now();
  const samples: unknown[] = [];
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(15_000);
    const s = (await modelFrame(page)!.evaluate(READ_STATE))!;
    samples.push({ ticks: s.ticks, month: +s.month.toFixed(2), wallMs: Date.now() - t0, farm: s.farm, pavement: s.pavement, water: s.water });
    if (i === 3 || i === 11) await page.screenshot({ path: test.info().outputPath(`permeability-${i}.png`) });
  }
  report("permeability", { samples, load1: load1() });
  // Follow a droplet: where the followed drop is, a few times.
  await shell.locator("#followRainButton button").click();
  const path: unknown[] = [];
  for (let i = 0; i < 20; i++) {
    const s = (await modelFrame(page)!.evaluate(READ_STATE))!;
    path.push(s.spotlight && { ticks: s.ticks, ...s.spotlight });
    await page.waitForTimeout(500);
  }
  report("droplet-path", path);
  await page.screenshot({ path: test.info().outputPath("permeability-follow.png") });
});

// Frame rate: rAF callbacks in the water page, its ticks and draws, over 10 s.
const RATE = (ms: number) =>
  new Promise((resolve) => {
    const m = (window as any).APP;
    let frames = 0;
    const tick0 = m.anim.ticks, draw0 = m.anim.draws, t0 = performance.now();
    const f = () => {
      frames++;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
    setTimeout(() => {
      const s = (performance.now() - t0) / 1000;
      resolve({ seconds: +s.toFixed(2), rafPerSec: +(frames / s).toFixed(1), ticksPerSec: +((m.anim.ticks - tick0) / s).toFixed(1), drawsPerSec: +((m.anim.draws - draw0) / s).toFixed(1) });
    }, ms);
  });

test("hidden frames, and frame rate alone and beside a Flood Explorer frame", async ({ page }) => {
  test.setTimeout(1_500_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await boot(page, "a2p5");
  const shell = page.frameLocator(SIM);
  await shell.locator("#templatePulldown select").selectOption({ label: "High" });
  await waitForModel(page, 2);
  await shell.locator("#playback .play-pause").click();
  await page.waitForTimeout(5000);
  const setFrame = (css: string) => page.evaluate((c) => document.querySelector<HTMLIFrameElement>('[data-testid="sim-frame"]')!.setAttribute("style", c), css);
  const rate = () => modelFrame(page)!.evaluate(RATE, 10_000);

  report("rate-alone-visible", { ...(await rate() as object), load1: load1() });
  await setFrame("display: none");
  report("rate-alone-display-none", { ...(await rate() as object), load1: load1() });
  await setFrame("visibility: hidden");
  report("rate-alone-visibility-hidden", { ...(await rate() as object), load1: load1() });
  await setFrame("");
  report("rate-alone-visible-again", { ...(await rate() as object), load1: load1() });

  // A Flood Explorer frame (a2p6's page) on the same page, with no host: as the
  // replay viewer's second frame is. Its load is waited for (flood's Start button).
  const a2p6 = FLOOD_PAGES.find((p) => p.id === "a2p6")!;
  const floodLoad0 = Date.now();
  await page.evaluate((src) => {
    const f = document.createElement("iframe");
    f.id = "l0-flood";
    f.src = src;
    f.setAttribute("style", "position: fixed; right: 0; bottom: 0; width: 900px; height: 560px; border: 0; z-index: 5");
    document.body.appendChild(f);
  }, `/sim/flooding-model/index.html?${floodQuery(a2p6)}`);
  await expect(page.frameLocator("#l0-flood").locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: 600_000 });
  report("flood-load", { ms: Date.now() - floodLoad0, load1: load1() });
  const floodFrame = page.frames().find((f) => f.url().includes("/sim/flooding-model/index.html"))!;
  const floodRaf = () =>
    floodFrame.evaluate(
      (ms) =>
        new Promise((resolve) => {
          let n = 0;
          const t0 = performance.now();
          const f = () => {
            n++;
            requestAnimationFrame(f);
          };
          requestAnimationFrame(f);
          setTimeout(() => resolve(+(n / ((performance.now() - t0) / 1000)).toFixed(1)), ms);
        }),
      10_000,
    );
  const both = async () => {
    const [lab, flood] = await Promise.all([rate(), floodRaf()]);
    return { lab, floodRafPerSec: flood };
  };
  report("rate-with-flood-both-visible", { ...(await both()), load1: load1() });
  await setFrame("display: none");
  report("rate-with-flood-lab-display-none", { ...(await both()), load1: load1() });
  await setFrame("visibility: hidden");
  report("rate-with-flood-lab-visibility-hidden", { ...(await both()), load1: load1() });
  await setFrame("");
  await page.evaluate(() => document.getElementById("l0-flood")!.setAttribute("style", "display: none"));
  report("rate-with-flood-flood-display-none", { ...(await both()), load1: load1() });
  await page.screenshot({ path: test.info().outputPath("with-flood.png") });
});
