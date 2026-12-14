// Plan 030 WA (docs/completion/030-WA.md; the owner's round-10 answers, docs/pedagogy/review/answers-2026-12-14-intro-round-10/
// responses.json: R10-wf-arc = here, WP-default = on): wildfire's adapt point (a2p4) and write-your-own point (a2p5) in the
// browser, on wildfire's ordinary page with its defaults profile (`defaults=on`, which holds intro=1 since WA) and
// `opening=0` (the opening clip would cover the page). Every move is a student's, through the page's and the simulation's
// own controls (Setup and its wind slider, Spark, Start, Restart, the graph's tab, the family's signs, the card, the run
// picker, "Why?"'s skip, a reload); nothing is driven through a debug handle (the handles are only READ, to assert).
//   WA-a  a2p4 by default. Visit 1: a calm run; the engine poses its one card of the visit (ST-W-010), the student answers
//         it citing the run. Visit 2 (a reload: a new page visit): a calm run; the engine puts up triad TR-W-03 (ST-W-006
//         beside the rival posed before); the student picks ST-W-006 and agrees citing the calm run; then sets the wind to
//         20 mph and runs again -> at that run's end the wordless ring on that card's "Test this" (R-adapt).
//   WA-b  a2p5 by default, a fresh student (holds nothing, wrote nothing): one run -> at its end the wordless ring on
//         wildfire's words box (R-author).
//   WA-c  a2p5 with intro=0: the same run -> no ring, no arc, no "Test this".
// Pictures to docs/completion/030-WA-shots/. Every test is held to 5 minutes; every wait is bounded.
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { WILDFIRE_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 90_000;
const STEP_MS = 30_000;
const RUN_MS = 90_000;
const CARD_MS = 90_000;
const TRIAD_MS = 150_000;
const POINT_MS = 60_000;
const BANDS = [3, 8, 15];
const SHOTS = new URL("../../../docs/completion/030-WA-shots/", import.meta.url);

interface Point { x: number; y: number }
interface CellState { grid: { gridWidth: number; gridHeight: number }; zoneIndex: number[]; elevation: number[]; sparks: Point[] }
type Box = { x: number; y: number; w: number; h: number };

const note = (label: string, v: unknown) => console.log(`WA1 ${label} ${JSON.stringify(v)}`);
const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const cellState = (page: Page): Promise<CellState> => h<CellState>(page, "bridge.readCellState");
const simFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html"));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
const sparkModel = (page: Page): Promise<{ started: boolean; sparks: number }> =>
  simFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { started: !!s.simulationStarted, sparks: s.sparks.length };
  });
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const arcDecisions = async (page: Page): Promise<string[]> =>
  ((await page.evaluate(() => (window as any).__hazbot.arc?.decisions?.() ?? [])) as any[]).map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const acts = async (page: Page, type: string, after = 0): Promise<any[]> => (await record(page)).filter((e) => e.seq > after && e.kind === "action-dispatched" && e.action.type === type).map((e) => e.action);
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(name, SHOTS).pathname });
};
const words = (id: string) => WILDFIRE_STATEMENTS.find((s) => s.id === id)!.words;
const meet = (p: Box, q: Box): boolean => Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x) > 0 && Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y) > 0;
// What the engine and the arc were doing, for the note when a wait fails.
const state = (page: Page) =>
  page.evaluate(() => {
    const hz = (window as any).__hazbot;
    const l = hz.engine.ladder();
    return {
      arc: { decisions: hz.arc?.decisions?.(), pending: hz.arc?.pending?.(), hold: hz.arc?.hold?.(), carried: hz.arc?.carried?.() },
      open: l.open && { target: l.open.target, rung: l.open.rung, intent: l.open.intent },
      question: hz.engine.status().openQuestion,
      trace: hz.engine.trace().slice(-8).map((t: any) => `${t.row} ${t.key} ${t.target} ${t.result}`),
      now: Date.now(),
      tail: hz.record().slice(-16).map((e: any) => [e.seq, e.at, e.kind, e.name ?? e.action?.type ?? e.statementId ?? e.target ?? ""]),
    };
  });

// ---- The simulation's own controls (as e2e/wp1-wildfire-intro.spec.ts and e2e/wr2-wildfire-intro-drafts.spec.ts) ----

function middles(s: CellState, zone: number): Point[] {
  const { gridWidth: W, gridHeight: H } = s.grid;
  const R = Math.max(...BANDS);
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
  const inSim = await simFrame(page).evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName ?? "none", [p.x - box.x, p.y - box.y]);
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
async function sparksInMiddles(page: Page, sim: FrameLocator): Promise<void> {
  if ((await sparkModel(page)).sparks === 2) return;
  const land = await cellState(page);
  for (const z of [0, 1]) await sparkIn(page, sim, middles(land, z), `zone${z + 1}`);
}
// Setup's wind panel, as a student: Setup, Next, the wind speed slider moved with the arrow keys to `mph`, OK!.
// Setup is disabled while the model holds a run (attempt it030wa2), so the student restarts first.
async function setWind(page: Page, sim: FrameLocator, mph: number): Promise<void> {
  if ((await sparkModel(page)).started) {
    const r = (await events(page, "SimulationRestarted")).length;
    await sim.locator('[data-testid="restart-button"]').click({ timeout: STEP_MS });
    await expect.poll(async () => (await events(page, "SimulationRestarted")).length, { timeout: STEP_MS }).toBeGreaterThan(r);
    await expect.poll(async () => (await sparkModel(page)).started, { timeout: STEP_MS }).toBe(false);
  }
  await sim.locator('[data-testid="terrain-button"]').click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toBeVisible({ timeout: STEP_MS });
  await sim.locator('[data-testid="terrain-next"]').click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-wind"]')).toBeVisible({ timeout: STEP_MS });
  const slider = sim.locator('[data-testid="wind-speed-slider"] input[type="range"]');
  const now = async () => Number(await slider.inputValue({ timeout: STEP_MS }));
  await slider.focus({ timeout: STEP_MS });
  for (let i = 0; i < 40 && (await now()) !== mph; i++) await slider.press((await now()) < mph ? "ArrowRight" : "ArrowLeft", { timeout: STEP_MS });
  await expect(slider).toHaveValue(String(mph), { timeout: STEP_MS });
  await sim.getByRole("button", { name: "OK!" }).click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(0, { timeout: STEP_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.(), undefined, { timeout: STEP_MS });
  await expect.poll(async () => !!(await cellState(page))?.grid, { timeout: STEP_MS }).toBe(true);
}
async function openGraph(page: Page, sim: FrameLocator): Promise<void> {
  const open = async () => (await events(page, "ChartTabShown")).length > (await events(page, "ChartTabHidden")).length;
  if (await open()) return;
  await sim.locator('[data-testid="right-panel"] #base').click({ timeout: STEP_MS });
  await expect.poll(open, { timeout: STEP_MS }).toBe(true);
}
// Start (after a Restart when the model holds a run of this load: it stays "started" after its end), and wait (bounded)
// for the run to end by itself. Returns the seq of the run's end.
async function runToEnd(page: Page, sim: FrameLocator): Promise<number> {
  if ((await sparkModel(page)).started) {
    const r = (await events(page, "SimulationRestarted")).length;
    await sim.locator('[data-testid="restart-button"]').click({ timeout: STEP_MS });
    await expect.poll(async () => (await events(page, "SimulationRestarted")).length, { timeout: STEP_MS }).toBeGreaterThan(r);
    await expect.poll(async () => (await sparkModel(page)).started, { timeout: STEP_MS }).toBe(false);
  }
  await sparksInMiddles(page, sim);
  const before = (await events(page, "SimulationEnded")).length;
  await sim.locator('[data-testid="start-button"]').click({ timeout: STEP_MS });
  await page.mouse.move(5, 5);
  await expect.poll(async () => (await events(page, "SimulationEnded")).length, { timeout: RUN_MS, intervals: [1000] }).toBeGreaterThan(before);
  const end = (await events(page, "SimulationEnded")).at(-1);
  expect(end.data.reason).toBe("ByItself");
  return end.seq;
}
async function boot(page: Page, pageId: string, extra: string, reload = false): Promise<FrameLocator> {
  if (reload) await page.reload({ waitUntil: "commit" });
  else await page.goto(`/?sim=wildfire-model&page=${pageId}&defaults=on&opening=0${extra}`, { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.() && !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  await h(page, "hazbotReady");
  await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: LOAD_MS });
  await expect.poll(async () => !!(await cellState(page))?.grid, { timeout: STEP_MS }).toBe(true);
  return sim;
}
// The student answers the card on screen (Agree or Disagree), citing the last run the picker offers, then skips "Why?".
async function answerCard(page: Page, id: string, response: "agree" | "disagree"): Promise<void> {
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible({ timeout: STEP_MS });
  await expect(page.getByTestId("statement-card-text")).toHaveText(words(id), { timeout: STEP_MS });
  await card.getByTestId(`statement-${response}`).click({ timeout: STEP_MS });
  const picker = card.getByTestId("statement-run");
  await expect(picker).toBeVisible({ timeout: STEP_MS });
  const options = await picker.locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter((v) => v !== ""));
  await picker.selectOption(options.at(-1)!);
  await card.getByTestId("statement-use-run").click({ timeout: STEP_MS });
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "statement" && e.statementId === id && e.response === response), { timeout: STEP_MS }).toBe(true);
  const skip = card.getByTestId("statement-why-skip");
  if (await skip.isVisible().catch(() => false)) await skip.click({ timeout: STEP_MS });
}
// The visible controls of the model's frame, in page coordinates.
async function frameControls(page: Page): Promise<{ id: string; box: Box }[]> {
  const frameBox = (await page.locator(SIM).boundingBox())!;
  const raw = (await simFrame(page).evaluate(() =>
    [...document.querySelectorAll("button, input, select, a[href], [role=button], [role=slider], [role=tab], [role=checkbox]")]
      .map((e) => {
        const r = (e as HTMLElement).getBoundingClientRect();
        const id = e.getAttribute("data-testid") ?? `${e.tagName.toLowerCase()}:${((e as HTMLElement).innerText || e.getAttribute("aria-label") || "").trim().slice(0, 24)}`;
        const shown = r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden" && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
        return shown ? { id, x: r.x, y: r.y, w: r.width, h: r.height } : null;
      })
      .filter((x) => x !== null),
  )) as { id: string; x: number; y: number; w: number; h: number }[];
  return raw.map((c) => ({ id: c.id, box: { x: frameBox.x + c.x, y: frameBox.y + c.y, w: c.w, h: c.h } }));
}
const boxOf = async (page: Page, testId: string): Promise<Box> => {
  const b = (await page.getByTestId(testId).boundingBox())!;
  return { x: b.x, y: b.y, w: b.width, h: b.height };
};
// The ring is made: the arc decided and delivered the row, and the presenter's acts follow it (goHome, lookAt, pointAt,
// pulse at the anchor).
async function waitForRing(page: Page, row: string, anchor: string, after: number): Promise<void> {
  await expect
    .poll(async () => (await arcDecisions(page)).some((d) => d.startsWith(`${row}:`) && d.endsWith(" delivered")), { timeout: POINT_MS, intervals: [1000] })
    .toBe(true)
    .catch(async (err) => {
      note(`state at the failed wait for ${row}`, await state(page));
      throw err;
    });
  await expect.poll(async () => (await acts(page, "pulse", after)).map((a) => a.anchor), { timeout: STEP_MS, intervals: [500] }).toContain(anchor);
  await page.waitForTimeout(1200);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("WA-a a2p4 by default: ST-W-006 answered citing a calm run (on the second visit, from triad TR-W-03); a 20 mph run ends -> the wordless ring on that card's \"Test this\"", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const t0 = Date.now();
  let sim = await boot(page, "a2p4", "");
  const merged = await page.evaluate(() => (window as any).__hazbot.defaults);
  expect(new URLSearchParams(merged.search).getAll("intro")).toEqual(["1"]);
  expect(await page.evaluate(() => (window as any).__hazbot.arcRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.claimTestRefused ?? null)).toBeNull();
  await openGraph(page, sim);

  // Visit 1: a calm run; the engine's one card of the visit; the student answers it citing the run.
  await runToEnd(page, sim);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response === null).map((e) => e.statementId), { timeout: CARD_MS, intervals: [1000] }).toEqual(["ST-W-010"]).catch(async (err) => {
    note("state at the failed wait for the first card", await state(page));
    throw err;
  });
  await answerCard(page, "ST-W-010", "disagree");
  note("visit 1 arc", await arcDecisions(page));

  note("visit 1 done after (ms)", Date.now() - t0);

  // Visit 2: the student reloads the page (a new page visit) and runs again at the same calm wind; then turns to the
  // change a2p4 asks for, the wind (Setup, 20 mph), as the engine's own point at Setup invites (attempt it030wa1: the
  // engine's episodes at the calm run's end, then its quiet interval, held its statement row past 90 s while the student
  // waited; taking up its point ends that episode). The run is not started yet.
  sim = await boot(page, "a2p4", "", true);
  await openGraph(page, sim);
  await runToEnd(page, sim);
  note("visit 2 calm run done after (ms)", Date.now() - t0);
  await setWind(page, sim, 20);
  const signsOf = async () => (await acts(page, "showSigns")).map((a) => a.signs.map((s: any) => s.idea));
  await expect.poll(signsOf, { timeout: TRIAD_MS, intervals: [1000] }).toContainEqual(["ST-W-006", "ST-W-010", "ST-W-009"]).catch(async (err) => {
    note("state at the failed wait for TR-W-03", await state(page));
    throw err;
  });
  const slot = 0;
  await page.waitForFunction((i) => !!(window as any).__hazbot.family?.hitAreas?.()?.[i], slot, { timeout: STEP_MS });
  const centre = await page.evaluate((i) => {
    const r = (window as any).__hazbot.family.hitAreas()[i];
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }, slot);
  await page.mouse.click(centre.x, centre.y);
  // Agree, citing the calm run (the picker's last run: the windy one has not been made).
  await answerCard(page, "ST-W-006", "agree");
  const cited = (await record(page)).filter((e) => e.kind === "statement" && e.statementId === "ST-W-006" && e.response === "agree").at(-1);
  note("ST-W-006 answer", cited);
  await expect(page.getByTestId("statement-test")).toBeVisible({ timeout: STEP_MS });
  await shot(page, "a00-a2p4-st006-answered.png");
  note("ST-W-006 answered after (ms)", Date.now() - t0);

  // A run at 20 mph: at its end, the ring on "Test this".
  const close = await runToEnd(page, sim);
  await waitForRing(page, "R-adapt", "page:test-this", close);
  const decided = await arcDecisions(page);
  note("arc decisions", decided);
  expect(decided).toContain(`R-adapt:${close}:ST-W-006 delivered`);
  expect((await page.evaluate(() => (window as any).__hazbot.arc.carried())) as any[]).toContainEqual({ row: "R-adapt", decisionKey: `R-adapt:${close}:ST-W-006`, at: "page:test-this" });
  const after = (await acts(page, "goHome", close)).length > 0;
  expect(after).toBe(true);
  expect((await acts(page, "pointAt", close)).map((a) => a.target.id)).toContain("page:test-this");
  // The ringed control is "Test this" on ST-W-006's card, visible, and covers no control of the model's frame.
  await expect(page.getByTestId("statement-test")).toBeVisible();
  expect(await page.getByTestId("statement-card").getAttribute("data-statement")).toBe("ST-W-006");
  const testBox = await boxOf(page, "statement-test");
  const controls = await frameControls(page);
  note("Test this box", testBox);
  note("frame controls under the claim dock's card", controls.filter((c) => meet(c.box, testBox)).map((c) => c.id));
  expect(controls.filter((c) => meet(c.box, testBox)).map((c) => c.id)).toEqual([]);
  await shot(page, "a01-a2p4-adapt-ring.png");
  expect(errors).toEqual([]);
});

test("WA-b a2p5 by default, a fresh student: one run -> the wordless ring on wildfire's words box", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, "a2p5", "");
  expect(await page.evaluate(() => (window as any).__hazbot.arcRefused ?? null)).toBeNull();
  await expect(page.getByTestId("wildfire-words")).toBeVisible({ timeout: STEP_MS });
  await openGraph(page, sim);
  const close = await runToEnd(page, sim);
  await waitForRing(page, "R-author", "page:words", close);
  const decided = await arcDecisions(page);
  note("arc decisions", decided);
  expect(decided).toContain(`R-author:${close} delivered`);
  expect((await acts(page, "pointAt", close)).map((a) => a.target.id)).toContain("page:words");
  expect((await acts(page, "goHome", close)).length).toBeGreaterThan(0);
  const box = await boxOf(page, "wildfire-words");
  const controls = await frameControls(page);
  note("words box", box);
  expect(controls.filter((c) => meet(c.box, box)).map((c) => c.id)).toEqual([]);
  await shot(page, "a02-a2p5-write-ring.png");
  expect(errors).toEqual([]);
});

test("WA-c a2p5 with intro=0: the same run -> no ring, no arc, no \"Test this\"", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, "a2p5", "&intro=0");
  expect(await page.evaluate(() => (window as any).__hazbot.arc ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.arcRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.claimTest ?? null)).toBeNull();
  await openGraph(page, sim);
  const close = await runToEnd(page, sim);
  await page.waitForTimeout(30_000);
  const pulses = (await acts(page, "pulse", close)).map((a) => a.anchor);
  note("pulses after the run (intro=0)", pulses);
  expect(pulses.filter((a) => a === "page:words" || a === "page:test-this")).toEqual([]);
  expect((await acts(page, "pointAt", close)).map((a) => a.target.id).filter((a) => a === "page:words" || a === "page:test-this")).toEqual([]);
  await expect(page.getByTestId("statement-test")).toHaveCount(0);
  await shot(page, "a03-a2p5-intro-off.png");
  expect(errors).toEqual([]);
});
