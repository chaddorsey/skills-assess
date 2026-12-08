// Plan 019, unit G4 (P2 (a), the owner's 2026-12-08 answer): does rain that lands on a2p5's bank columns reach
// the river, and when? Not a gate: it logs `G4-MEASURE <name> <json>` lines (docs/completion/019-G4.md records
// the values) and asserts only what it must to have measured at all. Modelled on L0's `lab-measure.spec.ts`:
// the model's state is READ from the water page's own globals (`window.APP`), with no patch, and the model is
// advanced by its own animator's step (`APP.anim.step()`) while stopped, so model time does not depend on how
// fast the page draws.
//
// Method (the "Not measured" bullet of G3a's P2 draft, docs/pedagogy/review/statements-flood-additions-2026-12-07.md):
// - every tick, each rain agent not seen before is tagged: "load" if it existed when the run started, else "new";
// - a "new" agent's landing column is the column it is in on the first tick its patch is not sky, or it stands
//   on the ground (its patch is at most one above its column's top ground patch); it is a bank agent when that
//   column's top ground patch is at or above y -20 (the 253 bank columns), a valley agent otherwise;
// - once a model month (61 ticks), the river's water top is read as L0's READ_SATURATION does (the median over the
//   river columns, surface at or below y -45, of the top of the unbroken water run that starts on the river bed);
//   then bank agents in valley columns (surface below y -20) are counted: "inRiver" when the agent is on a sky
//   patch at or below the river's water top, "inValleySand" when on a ground patch of a valley column; "inRiverViaSand"
//   counts the "inRiver" agents that were on a ground patch (sand or soil) at some tick after landing (so they went
//   through the ground, not only over its surface).
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 300_000;
const report = (name: string, value: unknown) => console.log(`G4-MEASURE ${name} ${JSON.stringify(value)}`);
const modelFrame = (page: Page): Frame | undefined => page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html")).at(-1);

async function waitForModel(page: Page, load: number): Promise<void> {
  await expect(page.frameLocator(SIM).locator("#interactive")).toHaveAttribute("data-connected", String(load), { timeout: LOAD_MS });
  await expect
    .poll(async () => (await modelFrame(page)?.evaluate(() => {
      const m = (window as any).APP;
      return Boolean(m && m.template && m.patches && m.patches.some((p: any) => p.type !== "sky"));
    })) ?? false, { timeout: LOAD_MS, intervals: [100] })
    .toBe(true);
}

// Installs the tagger in the water page (window.__g4) and returns nothing.
const INSTALL = () => {
  const m = (window as any).APP;
  const ps = m.patches;
  const minX = ps.minX, W = ps.maxX - minX + 1;
  const surface = new Array(W).fill(-Infinity);
  for (const p of ps) if (p.type !== "sky" && p.y > surface[p.x - minX]) surface[p.x - minX] = p.y;
  const g: any = { surface, minX, W, seen: new WeakMap(), landed: { bank: 0, valley: 0 } };
  for (const a of m.rain) g.seen.set(a, { k: "load" });
  (window as any).__g4 = g;
};

// Advances `n` ticks, tagging as it goes, and returns the month's read.
const STEP = (n: number) => {
  const m = (window as any).APP;
  const g = (window as any).__g4;
  const { surface, minX, W } = g;
  const tag = () => {
    for (const a of m.rain) {
      let t = g.seen.get(a);
      if (!t) {
        t = { k: "new" };
        g.seen.set(a, t);
      }
      if (t.bank && !t.sand && a.p.type !== "sky") t.sand = true;
      if (t.k === "new" && t.col === undefined) {
        const x = Math.round(a.x) - minX;
        if (x < 0 || x >= W) continue;
        if (a.p.type !== "sky" || Math.round(a.y) <= surface[x] + 1) {
          t.col = x;
          t.bank = surface[x] >= -20;
          g.landed[t.bank ? "bank" : "valley"]++;
        }
      }
    }
  };
  for (let i = 0; i < n; i++) {
    m.anim.step();
    tag();
  }
  const ps = m.patches;
  const minY = ps.minY, H = ps.maxY - minY + 1;
  const occ = new Uint8Array(W * H);
  for (const a of m.rain) {
    const x = Math.round(a.x) - minX, y = Math.round(a.y) - minY;
    if (x >= 0 && x < W && y >= 0 && y < H) occ[y * W + x] = 1;
  }
  const at = (x: number, y: number) => (y - minY >= 0 && y - minY < H ? occ[(y - minY) * W + x] : 0);
  const riverLevels: number[] = [];
  for (let x = 0; x < W; x++) {
    if (surface[x] > -45) continue;
    let y = surface[x] + 1;
    while (at(x, y)) y++;
    riverLevels.push(y - 1);
  }
  riverLevels.sort((p, q) => p - q);
  const riverTop = riverLevels[Math.floor(riverLevels.length / 2)] ?? -Infinity;
  let inRiver = 0, inRiverViaSand = 0, inValleySand = 0, bankAgentsAlive = 0, bankStillUnderBanks = 0;
  for (const a of m.rain) {
    const t = g.seen.get(a);
    if (!t || !t.bank) continue;
    bankAgentsAlive++;
    const x = Math.round(a.x) - minX;
    if (x < 0 || x >= W) continue;
    if (surface[x] >= -20) {
      bankStillUnderBanks++;
      continue;
    }
    if (a.p.type === "sky") {
      if (Math.round(a.y) <= riverTop) {
        inRiver++;
        if (t.sand) inRiverViaSand++;
      }
    } else inValleySand++;
  }
  return { ticks: m.anim.ticks, month: +(m.anim.ticks / m.ticksPerMonth).toFixed(2), riverTop, landed: { ...g.landed }, bankAgentsAlive, bankStillUnderBanks, inRiver, inRiverViaSand, inValleySand, water: m.rain.length };
};

for (const level of ["Low", "Medium", "High"] as const) {
  test(`a2p5 ${level}, the page's rain: bank-landed rain inside the river`, async ({ page }) => {
    test.setTimeout(1_200_000);
    const BOUND_MS = 540_000;
    const MAX_TICKS = 3 * 732; // three model years
    await page.goto("/?sim=lab&page=a2p5");
    await waitForModel(page, 1);
    const shell = page.frameLocator(SIM);
    const before = await modelFrame(page)!.evaluate(() => (window as any).APP.template);
    await shell.locator("#templatePulldown select").selectOption({ label: level });
    const changed = !String(before).includes(level.toLowerCase());
    if (changed) await waitForModel(page, 2);
    // A changed level reloads the water page: wait until the new one holds the chosen template.
    await expect
      .poll(async () => String((await modelFrame(page)?.evaluate(() => (window as any).APP?.template).catch(() => null)) ?? ""), { timeout: LOAD_MS, intervals: [200] })
      .toContain(level.toLowerCase());
    await waitForModel(page, changed ? 2 : 1);
    const head = await modelFrame(page)!.evaluate(() => {
      const m = (window as any).APP;
      return { template: m.template, rainProbability: m.rainProbability, ticksPerMonth: m.ticksPerMonth, ticksPerYear: m.ticksPerYear, ticks: m.anim.ticks, water: m.rain.length };
    });
    expect(String(head.template)).toContain(level.toLowerCase());
    report("head", { level, ...head });
    await modelFrame(page)!.evaluate(INSTALL);
    const t0 = Date.now();
    const series: unknown[] = [];
    const marks: Record<string, unknown> = {};
    let s: any = null;
    while (Date.now() - t0 < BOUND_MS && (s?.ticks ?? 0) < MAX_TICKS) {
      s = await modelFrame(page)!.evaluate(
        ([stepSrc, n]) => (new Function(`return (${stepSrc})(${n})`))(),
        [STEP.toString(), 61] as const,
      );
      series.push([s.ticks, s.riverTop, s.landed.bank, s.landed.valley, s.bankAgentsAlive, s.bankStillUnderBanks, s.inValleySand, s.inRiver, s.inRiverViaSand, s.water]);
      const mark = { ticks: s.ticks, month: s.month, wallMs: Date.now() - t0 };
      if (!marks.firstInValleySand && s.inValleySand > 0) marks.firstInValleySand = mark;
      if (!marks.firstInRiver && s.inRiver > 0) marks.firstInRiver = mark;
      if (!marks.tenInRiver && s.inRiver >= 10) marks.tenInRiver = mark;
      if (!marks.hundredInRiver && s.inRiver >= 100) marks.hundredInRiver = mark;
    }
    report("run", { level, marks, last: s, boundMs: BOUND_MS, maxTicks: MAX_TICKS, wallMs: Date.now() - t0 });
    report("series", {
      level,
      every: "61 ticks (one model month)",
      columns: ["ticks", "riverTop", "landedOnBanks", "landedInValley", "bankAgentsAlive", "bankAgentsUnderBanks", "bankAgentsInValleySand", "bankAgentsInRiver", "bankAgentsInRiverThatWereInSand", "water"],
      series,
    });
    await modelFrame(page)!.evaluate(() => (window as any).APP.draw());
    await page.screenshot({ path: test.info().outputPath(`a2p5-${level}.png`) });
    expect(series.length).toBeGreaterThan(0);
  });
}
