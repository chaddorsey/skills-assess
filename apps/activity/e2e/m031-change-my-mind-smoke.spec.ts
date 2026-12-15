// Plan 031 unit M (M1; docs/completion/031-M.md): ONE short smoke of "Change my mind" on wildfire and on Evolution
// Readiness, in a browser, with each family's defaults profile (defaults=on: cmm=1 is in both now), opening, tour and
// intro off. It takes pictures; it is not a regression test (plan 031 "Testing mode"). Every test is held to 5 minutes;
// every wait is bounded; a failed step is noted and the test goes on (the notes go to docs/completion/031-M-shots/).
//  1. Evolution Readiness a2p7: one size-5 seed in the middle box; Play until the model's "new plants are wilted"
//     message (the young are made: ST-E-014 shown, the counterpart of ST-E-015), as e2e/ea1-evo-arc.spec.ts drives a
//     run; then wait (bounded) for the counterclaim to come by itself; if it does not, pose ST-E-015 with the debug
//     handle `__hazbot.cmm.pose`. Picture: the sibling's table and the panel.
//  2. Wildfire a2p5: a spark in the middle of each zone, a run to its end (as e2e/wa1-wildfire-arc.spec.ts); then pose
//     ST-W-012 with `__hazbot.cmm.pose` (a natural trigger on a2p5 needs a top and a bottom spark: not attempted here).
//     Picture: the table and the panel.
import { mkdirSync, writeFileSync } from "node:fs";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 90_000;
const STEP_MS = 15_000;
const SHOTS = new URL("../../../docs/completion/031-M-shots/", import.meta.url);
const notes: Record<string, unknown> = {};
const note = (label: string, v: unknown) => {
  notes[label] = v;
  console.log(`M031 ${label} ${JSON.stringify(v)}`);
};
const save = () => {
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(new URL("notes.json", SHOTS), `${JSON.stringify(notes, null, 2)}\n`);
};
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(name, SHOTS).pathname });
};
async function step(label: string, fn: () => Promise<void>): Promise<boolean> {
  try {
    await fn();
    return true;
  } catch (e) {
    note(`${label} FAILED`, String(e).split("\n")[0]);
    return false;
  }
}
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const cmmState = (page: Page) =>
  page.evaluate(() => {
    const hz = (window as any).__hazbot;
    return { refused: hz.cmmRefused ?? null, family: hz.cmm?.family ?? null, counterable: hz.cmm?.counterable?.() ?? null, status: hz.cmm?.status?.() ?? null };
  });
// Pose `id` with the debug handle when no session came by itself; the panel then waits for the table.
async function poseAndShow(page: Page, id: string, picture: string): Promise<void> {
  const why = await page.evaluate((x) => (window as any).__hazbot.cmm?.whyNot?.(x) ?? "no cmm handle", id);
  note(`${id} whyNot`, why);
  const seq = await page.evaluate((x) => (window as any).__hazbot.cmm?.pose?.(x) ?? null, id);
  note(`${id} pose`, seq);
  await expect(page.getByTestId("cmm-panel")).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(2_500);
  note(`${id} panel`, { claim: await page.getByTestId("cmm-claim").textContent(), turns: await page.getByTestId("cmm-turn").allTextContents() });
  await shot(page, picture);
}

test.use({ viewport: { width: 1440, height: 900 } });
test.afterAll(() => save());

// ---- Evolution Readiness (e2e/ea1-evo-arc.spec.ts's helpers) --------------------------------------------------------
const ER_FRAME = "/sim/evolution-readiness/";
const MIDDLE_Y = 230 / 490;
const erFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(ER_FRAME));
  if (!f) throw new Error("evo frame not found");
  return f;
};
async function message(f: Frame): Promise<string | null> {
  const box = f.locator(".message-box").first();
  if ((await box.count()) === 0 || !(await box.isVisible().catch(() => false))) return null;
  return (await box.textContent().catch(() => null)) ?? "";
}
async function dismiss(f: Frame): Promise<void> {
  for (let i = 0; i < 3; i++) {
    const ok = f.locator(".message-box .button").first();
    if ((await ok.count()) === 0 || !(await ok.isVisible().catch(() => false))) return;
    await ok.click({ timeout: STEP_MS }).catch(() => undefined);
  }
}
async function erPress(page: Page, testid: string): Promise<void> {
  await dismiss(erFrame(page));
  await page.frameLocator(SIM).locator(`[data-testid="${testid}"]`).first().click({ timeout: STEP_MS });
}
async function plant(page: Page, fy: number, fx = 0.5): Promise<void> {
  await erPress(page, "add-seeds");
  const f = erFrame(page);
  const box = (await page.locator(SIM).boundingBox({ timeout: STEP_MS }))!;
  const p = await f.evaluate(([x, y]) => {
    const env = (window as any).model.env;
    const r = env.getView().view.getBoundingClientRect();
    const s = r.width / env.width;
    return { x: r.x + x * env.width * s, y: r.y + y * env.height * s };
  }, [fx, fy] as const);
  await page.mouse.click(box.x + p.x, box.y + p.y);
}

test("m031 evo a2p7: Change my mind after the young are made (by itself, else the debug pose)", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.goto("/?sim=evolution-readiness&page=a2p7&defaults=on&opening=0&tour=0&intro=0", { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="play"]')).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  const deck = page.getByTestId("context");
  if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
    await page.getByTestId("context-start").click({ timeout: STEP_MS });
    await expect(deck).toHaveCount(0, { timeout: STEP_MS });
  }
  note("evo cmm at load", await cmmState(page));
  await step("evo plant and grow young", async () => {
    await plant(page, MIDDLE_Y);
    const f = erFrame(page);
    await erPress(page, "play");
    const seen: string[] = [];
    await expect
      .poll(
        async () => {
          const m = await message(f);
          if (m !== null) {
            seen.push(m.slice(0, 50));
            if (/new plants are wilted/.test(m)) return true;
            await dismiss(f);
          }
          return false;
        },
        { timeout: 120_000, intervals: [500] },
      )
      .toBe(true);
    note("evo messages", seen);
    await dismiss(f);
    const pause = page.frameLocator(SIM).locator('[data-testid="pause"]').first();
    if (await pause.isVisible().catch(() => false)) await pause.click({ timeout: STEP_MS }).catch(() => undefined);
  });
  const natural = await step("evo counterclaim by itself", async () => {
    await expect.poll(async () => (await cmmState(page)).status !== null, { timeout: 45_000, intervals: [1000] }).toBe(true);
  });
  note("evo by itself", natural);
  note("evo R-prove decisions", await page.evaluate(() => ((window as any).__hazbot.floodChooser?.decisions?.() ?? []).filter((d: any) => d.row === "R-prove").map((d: any) => `${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`)));
  if (natural) {
    await step("evo panel (by itself)", async () => {
      await expect(page.getByTestId("cmm-panel")).toBeVisible({ timeout: 30_000 });
      await page.waitForTimeout(2_500);
      note("evo panel", { status: (await cmmState(page)).status, claim: await page.getByTestId("cmm-claim").textContent(), turns: await page.getByTestId("cmm-turn").allTextContents() });
      await shot(page, "m01-evo-change-my-mind.png");
    });
  } else {
    await step("evo panel (debug pose)", async () => {
      const r = await record(page);
      note("evo runs started", r.filter((e) => e.kind === "student-event" && e.name === "ModelStarted").length);
      const pause = page.frameLocator(SIM).locator('[data-testid="pause"]').first();
      if (await pause.isVisible().catch(() => false)) await pause.click({ timeout: STEP_MS }).catch(() => undefined);
      await poseAndShow(page, "ST-E-015", "m01-evo-change-my-mind-debug-pose.png");
    });
  }
  save();
});

// ---- Wildfire (e2e/wa1-wildfire-arc.spec.ts's helpers) --------------------------------------------------------------
interface Point { x: number; y: number }
interface CellState { grid: { gridWidth: number; gridHeight: number }; zoneIndex: number[]; sparks: Point[] }
const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const cellState = (page: Page): Promise<CellState> => h<CellState>(page, "bridge.readCellState");
const wfFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html"));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
const sparkModel = (page: Page): Promise<{ started: boolean; sparks: number }> =>
  wfFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { started: !!s.simulationStarted, sparks: s.sparks.length };
  });
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
function middles(s: CellState, zone: number): Point[] {
  const { gridWidth: W, gridHeight: H } = s.grid;
  const R = 15;
  const out: Point[] = [];
  for (let y = R + 1; y < H - R - 1; y += 2) {
    for (let x = R + 1; x < W - R - 1; x += 2) {
      let inside = true;
      for (let dy = -4; dy <= 4 && inside; dy++) for (let dx = -4; dx <= 4 && inside; dx++) inside = s.zoneIndex[(y + dy) * W + x + dx] === zone;
      if (inside) out.push({ x, y });
    }
  }
  const cx = out.reduce((a, p) => a + p.x, 0) / out.length;
  const cy = out.reduce((a, p) => a + p.y, 0) / out.length;
  return out.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
}
async function steadyPoint(page: Page, cell: Point): Promise<{ x: number; y: number; visible: boolean } | null> {
  let prev = await h<{ x: number; y: number; visible: boolean } | null>(page, "bridge.projectCell", cell);
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(250);
    const cur = await h<{ x: number; y: number; visible: boolean } | null>(page, "bridge.projectCell", cell);
    if (prev && cur && Math.hypot(cur.x - prev.x, cur.y - prev.y) < 0.5) return cur;
    prev = cur;
  }
  return null;
}
async function onCanvas(page: Page, p: Point): Promise<boolean> {
  const onPage = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName ?? "none", [p.x, p.y]);
  const box = (await page.locator(SIM).boundingBox())!;
  const inSim = await wfFrame(page).evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName ?? "none", [p.x - box.x, p.y - box.y]);
  return onPage === "IFRAME" && inSim === "CANVAS";
}
async function sparkIn(page: Page, sim: FrameLocator, list: Point[], label: string): Promise<void> {
  const button = sim.locator('[data-testid="spark-button"]');
  for (let k = 0; k < Math.min(list.length, 12); k++) {
    const before = await sparkModel(page);
    if (!(await button.isDisabled())) {
      await button.click({ timeout: STEP_MS });
      await expect(button).toBeDisabled({ timeout: STEP_MS });
    }
    const at = await steadyPoint(page, list[k]!);
    if (!at?.visible || !(await onCanvas(page, at))) continue;
    await clickAsStudent(page, at.x, at.y);
    try {
      await expect.poll(async () => (await sparkModel(page)).sparks, { timeout: 10_000 }).toBe(before.sparks + 1);
    } catch {
      continue;
    }
    await page.mouse.move(5, 5);
    return;
  }
  throw new Error(`${label}: no candidate cell took a spark`);
}

test("m031 wildfire a2p5: Change my mind after a run to its end (debug pose)", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.goto("/?sim=wildfire-model&page=a2p5&defaults=on&opening=0&context=0&tour=0&intro=0", { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.() && !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: LOAD_MS });
  await expect.poll(async () => !!(await cellState(page))?.grid, { timeout: STEP_MS }).toBe(true);
  const deckStart = page.getByRole("button", { name: "Start Exploring" });
  if (await deckStart.isVisible().catch(() => false)) await deckStart.click();
  note("wildfire cmm at load", await cmmState(page));
  await step("wildfire run to its end", async () => {
    const land = await cellState(page);
    if ((await sparkModel(page)).sparks < 2) for (const z of [0, 1]) await sparkIn(page, sim, middles(land, z), `zone${z + 1}`);
    const before = (await events(page, "SimulationEnded")).length;
    await sim.locator('[data-testid="start-button"]').click({ timeout: STEP_MS });
    await page.mouse.move(5, 5);
    await expect.poll(async () => (await events(page, "SimulationEnded")).length, { timeout: 90_000, intervals: [1000] }).toBeGreaterThan(before);
    note("wildfire end", (await events(page, "SimulationEnded")).at(-1)?.data?.reason ?? null);
  });
  await page.waitForTimeout(3_000);
  note("wildfire counterclaim decisions", await page.evaluate(() => (window as any).__hazbot.counterclaims?.decisions?.() ?? null));
  await step("wildfire panel (debug pose)", async () => {
    if ((await cmmState(page)).status === null) await poseAndShow(page, "ST-W-012", "m02-wildfire-change-my-mind-debug-pose.png");
    else {
      await expect(page.getByTestId("cmm-panel")).toBeVisible({ timeout: 30_000 });
      await shot(page, "m02-wildfire-change-my-mind.png");
    }
  });
  save();
});
