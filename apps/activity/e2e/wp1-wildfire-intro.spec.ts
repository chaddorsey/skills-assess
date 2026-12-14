// Plan 030 WP (docs/completion/030-WP.md; the owner's round-9 answers, docs/pedagogy/review/answers-2026-12-12-intro-round-9/
// responses.json): wildfire's intro sequence in the browser, on wildfire's ordinary page with its defaults profile
// (`defaults=on`: engine=causal, claims, triads, family, ask, revisit, glosses, resources, starters, notebook,
// storyboard, pictures, cards) and `opening=0` (the opening clip would cover the page), every run made through the
// simulation's own controls as a student makes it (Setup, its sliders, Spark, the speed slider, Start, Restart; the
// graph's own tab; "Save this run"; the family's signs; the card).
//   WP-a  a2p3 with intro=1: zone 2 at Medium Drought (the change a2p3 asks for), a spark in the middle of each zone;
//         run 1 -> the wordless runs point at Start; run 2 -> the wordless save point at "Save this run" (the run
//         supports ST-W-001, a true sign of IW-6); the student saves run 2 -> IW-6 (ST-W-001 / ST-WI-005 / ST-WI-006)
//         put up, its support keyed by the saved run; no ordinary statement card meanwhile; the three signs measured
//         (text fit, no board over another, no board over a control of the model's frame) and pictured; the pick of
//         the target's sign opens its card; the answer cites the saved run; the next Start sends the family away.
//   WP-b  a2p3 with intro=0 (plan 030 WA, named edit; was "WITHOUT intro=1 (the defaults profile has none)": the
//         owner's round-10 WP-default = on put intro=1 in wildfire's profile, so the intro-off case names intro=0): the
//         same runs and save: nothing of the sequence.
//   WP-c  a2p4 with intro=1 (IW-6 is a2p3 only, the owner's WR2-a2p4): two runs and a save: no intro row, no point.
// Pictures to docs/completion/030-WP-shots/. Every test is held to 5 minutes; every wait is bounded.
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { INTRO_STATEMENTS, WILDFIRE_SIGN_WORDINGS, WILDFIRE_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 120_000;
const STEP_MS = 30_000;
const RUN_MS = 90_000;
const POINT_MS = 90_000;
const BANDS = [3, 8, 15];
const SHOTS = new URL("../../../docs/completion/030-WP-shots/", import.meta.url);
const IW6 = ["ST-W-001", "ST-WI-005", "ST-WI-006"];
const SIGN_TEXT_MIN_PX = 14;

interface Point { x: number; y: number }
interface CellState { grid: { gridWidth: number; gridHeight: number }; zoneIndex: number[]; elevation: number[]; sparks: Point[] }
type Box = { x: number; y: number; w: number; h: number };

const note = (label: string, v: unknown) => console.log(`WP1 ${label} ${JSON.stringify(v)}`);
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
const sparkModel = (page: Page): Promise<{ started: boolean; sparks: number; remaining: number }> =>
  simFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { started: !!s.simulationStarted, sparks: s.sparks.length, remaining: s.remainingSparks };
  });
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const decisions = async (page: Page): Promise<string[]> =>
  ((await page.evaluate(() => (window as any).__hazbot.intro?.decisions?.() ?? [])) as any[]).map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const showSigns = async (page: Page): Promise<string[][]> =>
  (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").map((e) => e.action.signs.map((s: any) => s.idea));
const pointsAt = async (page: Page, after = 0): Promise<string[]> =>
  (await record(page)).filter((e) => e.seq > after && e.kind === "action-dispatched" && e.action.type === "pointAt").map((e) => e.action.target.id);
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(name, SHOTS).pathname });
};
const words = (id: string) => INTRO_STATEMENTS.find((s) => s.id === id)?.words ?? WILDFIRE_STATEMENTS.find((s) => s.id === id)!.words;
const signWords = (id: string) => (WILDFIRE_SIGN_WORDINGS as Record<string, string>)[id] ?? words(id);

// ---- The simulation's own controls (as e2e/wr2-wildfire-intro-drafts.spec.ts drives them) ----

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
async function slide(page: Page, root: Locator, label: string, vertical: boolean): Promise<void> {
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label.replace(".", "\\.")}$`) }).first().boundingBox({ timeout: STEP_MS }))!;
  const rail = (await root.locator(".MuiSlider-rail").first().boundingBox({ timeout: STEP_MS }))!;
  if (vertical) await page.mouse.click(rail.x + rail.width / 2, mark.y + mark.height / 2);
  else await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
}
// Setup, as a student: zone 2 at `drought`, Next, OK!; then wait for the cells to be rebuilt.
async function droughtZone2(page: Page, sim: FrameLocator, drought: string): Promise<void> {
  await sim.locator('[data-testid="terrain-button"]').click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toBeVisible({ timeout: STEP_MS });
  await sim.locator('[data-testid="zone-option"]').nth(1).locator("xpath=ancestor::label[1]").click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="zone-option"]').nth(1)).toBeChecked({ timeout: STEP_MS });
  await slide(page, sim.locator('[data-testid="drought-slider"]'), drought, true);
  await sim.locator('[data-testid="terrain-next"]').click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-wind"]')).toBeVisible({ timeout: STEP_MS });
  await sim.getByRole("button", { name: "OK!" }).click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(0, { timeout: STEP_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.(), undefined, { timeout: STEP_MS });
  await expect.poll(async () => !!(await cellState(page))?.grid, { timeout: STEP_MS }).toBe(true);
}
// The speed is left at 1x: with the defaults profile neither a click at the speed slider's 2x mark nor its arrow keys
// changed the model's speed label (attempts it030wp1 and it030wp2, "1x" after 10 s each); a run at 1x ends by itself in
// well under RUN_MS.
// The student opens the simulation's graph (its own tab), so wildfire's engine row 4 ("graph never opened") is not the
// run's end (as e2e/ft2-triads.spec.ts does since plan 030 WR2).
async function openGraph(page: Page, sim: FrameLocator): Promise<void> {
  const open = async () => ((await events(page, "ChartTabShown")).length > (await events(page, "ChartTabHidden")).length);
  if (await open()) return;
  await sim.locator('[data-testid="right-panel"] #base').click({ timeout: STEP_MS });
  await expect.poll(open, { timeout: STEP_MS }).toBe(true);
}
// Start, and wait (bounded) for the run to end by itself. Returns the run's start seq.
async function runToEnd(page: Page, sim: FrameLocator): Promise<number> {
  if ((await events(page, "SimulationStarted")).length > 0) {
    const r = (await events(page, "SimulationRestarted")).length;
    await sim.locator('[data-testid="restart-button"]').click({ timeout: STEP_MS });
    await expect.poll(async () => (await events(page, "SimulationRestarted")).length, { timeout: STEP_MS }).toBeGreaterThan(r);
    await expect.poll(async () => (await sparkModel(page)).started, { timeout: STEP_MS }).toBe(false);
  }
  await sparksInMiddles(page, sim);
  // Counted after the Restart (a Restart after an ended run logs its own SimulationEnded, reason "SimulationRestarted":
  // attempt it030wp3).
  const before = (await events(page, "SimulationEnded")).length;
  await sim.locator('[data-testid="start-button"]').click({ timeout: STEP_MS });
  await page.mouse.move(5, 5);
  await expect.poll(async () => (await events(page, "SimulationEnded")).length, { timeout: RUN_MS, intervals: [1000] }).toBeGreaterThan(before);
  expect((await events(page, "SimulationEnded")).at(-1).data.reason).toBe("ByItself");
  return (await events(page, "SimulationStarted")).at(-1).seq;
}
async function boot(page: Page, pageId: string, extra: string): Promise<FrameLocator> {
  await page.goto(`/?sim=wildfire-model&page=${pageId}&defaults=on&opening=0${extra}`, { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.() && !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  await h(page, "hazbotReady");
  await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: LOAD_MS });
  await expect.poll(async () => !!(await cellState(page))?.grid, { timeout: STEP_MS }).toBe(true);
  return sim;
}
async function saveLatest(page: Page, startedSeq: number): Promise<any> {
  const save = page.getByTestId("saved-runs-save-run");
  await expect(save).toBeEnabled({ timeout: STEP_MS });
  await save.click({ timeout: STEP_MS });
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "saved" && e.startedSeq === startedSeq), { timeout: STEP_MS }).toBe(true);
  return (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === startedSeq);
}
// A posing of the engine's own statement row (the card or an ordinary triad), not the intro triad's.
const enginePosings = (rec: any[]) => {
  const intro = new Set(rec.filter((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:")).map((e) => e.seq));
  return rec.filter((e) => e.kind === "statement" && e.response === null && !intro.has(e.supportSeq)).map((e) => e.statementId);
};
const meet = (p: Box, q: Box): boolean => Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x) > 0 && Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y) > 0;

// The three signs: their text layout (no overflow, at least SIGN_TEXT_MIN_PX), the boards (no two overlap) and the
// model's controls (visible buttons and inputs of the frame with a data-testid): no board over one.
async function measureSigns(page: Page, name: string): Promise<{ layouts: any[]; pairs: number[][]; covered: string[] }> {
  await page.waitForFunction(() => ((window as any).__hazbot.family?.boards?.() ?? []).filter((b: unknown) => b !== null).length === 3, undefined, { timeout: STEP_MS });
  await page.waitForTimeout(2500);
  const layouts = (await page.evaluate(() => (window as any).__hazbot.family.signLayouts())) as any[];
  const boards = ((await page.evaluate(() => (window as any).__hazbot.family.boards())) as (Box | null)[]).filter((b): b is Box => b !== null);
  // Every visible control of the model's frame (a button, an input, a select, a link, an element with a button, slider,
  // tab or checkbox role), with or without a data-testid, in page coordinates (the frame's box plus the element's box).
  // Attempt it030wp4 counted only test-id'd controls and missed one under the rabbit's board on the open graph panel.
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
  const controls = raw.map((c) => ({ id: c.id, box: { x: frameBox.x + c.x, y: frameBox.y + c.y, w: c.w, h: c.h } }));
  const pairs = boards.flatMap((p, i) => boards.slice(i + 1).flatMap((q, k) => (meet(p, q) ? [[i, i + 1 + k]] : [])));
  const covered = controls.filter((c) => boards.some((b) => meet(b, c.box))).map((c) => c.id);
  note(`${name} layouts`, layouts);
  note(`${name} boards`, boards.map((b) => [Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h)]));
  note(`${name} controls`, controls.map((c) => [c.id, Math.round(c.box.x), Math.round(c.box.y), Math.round(c.box.w), Math.round(c.box.h)]));
  note(`${name} overlaps`, { pairs, covered });
  await shot(page, `${name}.png`);
  return { layouts, pairs, covered };
}

test.use({ viewport: { width: 1440, height: 900 } });

test("WP-a a2p3 (intro=1): runs point, save point, IW-6 chosen by the saved run, the pick and an answer citing it, the family leaves at the next Start", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, "a2p3", "&intro=1");
  note("refused", await page.evaluate(() => Object.fromEntries(Object.entries((window as any).__hazbot).filter(([k]) => /Refused$/.test(k)))));
  expect(await page.evaluate(() => (window as any).__hazbot.introRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.intro?.rows ?? null)).toEqual(["IW-6"]);
  expect(await page.evaluate(() => (window as any).__hazbot.intro.hold())).toMatch(/intro sequence is live/);

  await droughtZone2(page, sim, "Medium Drought");
  await openGraph(page, sim);

  // The engine's own first move (row 1, the thinking-box invitation, started at the page's load) is an episode that
  // climbs its rungs while nothing takes it up; an intro point never comes over an open episode (engine-intro.ts), so
  // at run 1's close it would wait for that episode (attempt it030wp5: not delivered within 90 s of the close; it030wp4:
  // delivered). This student waits until Hazbot has finished before the first Start (bounded), as one who reads first.
  const idle = () => page.evaluate(() => (window as any).__hazbot.engine.ladder().open === null);
  const waitIdle = async (label: string) => {
    const t0 = Date.now();
    await expect.poll(idle, { timeout: 120_000, intervals: [1000] }).toBe(true);
    note(`${label}: waited for the engine's episode`, Date.now() - t0);
  };
  await waitIdle("before run 1");

  // What the engine and the schedule were doing, for the note when a wait below fails.
  const state = async () =>
    page.evaluate(() => {
      const hz = (window as any).__hazbot;
      const l = hz.engine.ladder();
      return {
        decisions: hz.intro.decisions(),
        pending: hz.intro.pending(),
        open: l.open && { target: l.open.target, rung: l.open.rung, intent: l.open.intent, phase: l.open.phase, startRung: l.open.startRung },
        lastEndedAt: l.budget.lastEndedAt,
        now: Date.now(),
        question: hz.engine.status().openQuestion,
        trace: hz.engine.trace().map((t: any) => `${t.row} ${t.key} ${t.target} ${t.result}`),
        tail: hz.record().slice(-14).map((e: any) => [e.seq, e.kind, e.name ?? e.action?.type ?? e.statementId ?? e.target ?? ""]),
      };
    });
  // Run 1: the runs point at Start.
  const run1 = await runToEnd(page, sim);
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-intro-runs:\d+ delivered$/.test(d)), { timeout: POINT_MS, intervals: [1000] }).toBe(true).catch(async (err) => {
    note("state at the failed wait for the runs point", await state());
    throw err;
  });
  // The presenter's acts follow the delivery (lookAt, then pointAt once Hazbot has turned: attempt it030wp3 read the
  // record before the pointAt).
  await expect.poll(() => pointsAt(page, run1), { timeout: STEP_MS, intervals: [500] }).toContain("start-button");
  await page.waitForTimeout(1200);
  await shot(page, "w01-a2p3-runs-point.png");
  note("run 1 decisions", await decisions(page));

  // Run 2: the save point at "Save this run" (run 2 supports ST-W-001: the drier zone's line steeper).
  await expect.poll(async () => page.evaluate(() => (window as any).__hazbot.intro.pending().length), { timeout: POINT_MS }).toBe(0);
  await waitIdle("before run 2");
  const run2 = await runToEnd(page, sim);
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-intro-save:\d+ delivered$/.test(d)), { timeout: POINT_MS, intervals: [1000] }).toBe(true).catch(async (err) => {
    note("state at the failed wait for the save point", await state());
    throw err;
  });
  await expect.poll(() => pointsAt(page, run2), { timeout: STEP_MS, intervals: [500] }).toContain("page:save-run");
  await page.waitForTimeout(1200);
  await shot(page, "w02-a2p3-save-point.png");
  note("run 2 decisions", await decisions(page));
  expect(enginePosings(await record(page))).toEqual([]);

  // The save; IW-6 at the next quiet moment, chosen by the saved run.
  const saved = await saveLatest(page, run2);
  await expect.poll(() => showSigns(page), { timeout: POINT_MS, intervals: [1000] }).toEqual([IW6]);
  let rec = await record(page);
  const support = rec.find((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"));
  note("intro support", support);
  expect(support).toMatchObject({ decisionKey: `intro:IW-6:${saved.item}`, source: "rules", presenter: "sibling", ladderRung: 6 });
  expect(IW6).toContain(support.target);
  const show = rec.find((e) => e.kind === "action-dispatched" && e.action.type === "showSigns");
  expect(show.action.signs.map((s: any) => s.text)).toEqual(IW6.map(signWords));
  expect(enginePosings(rec)).toEqual([]);
  expect(await page.evaluate(() => (window as any).__hazbot.intro.hold())).toMatch(/signs are up/);
  const m = await measureSigns(page, "w03-a2p3-iw6-signs");
  expect(m.layouts.filter((l) => l !== null).map((l) => [l.overflow, l.px >= SIGN_TEXT_MIN_PX])).toEqual([[false, true], [false, true], [false, true]]);
  expect(m.pairs).toEqual([]);
  expect(m.covered).toEqual([]);

  // The pick of the target's sign opens its card; the answer cites the saved run.
  const slot = IW6.indexOf(support.target);
  await page.waitForFunction((i) => !!(window as any).__hazbot.family?.hitAreas?.()?.[i], slot, { timeout: STEP_MS });
  const centre = await page.evaluate((i) => {
    const r = (window as any).__hazbot.family.hitAreas()[i];
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }, slot);
  await page.mouse.click(centre.x, centre.y);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible({ timeout: STEP_MS });
  await expect(page.getByTestId("statement-card-text")).toHaveText(words(support.target), { timeout: STEP_MS });
  // ST-W-001 is true (Agree); an intro-only false statement (Disagree).
  const truthy = support.target === "ST-W-001";
  await card.getByTestId(truthy ? "statement-agree" : "statement-disagree").click({ timeout: STEP_MS });
  const picker = card.getByTestId("statement-run");
  await expect(picker).toBeVisible({ timeout: STEP_MS });
  const options = await picker.locator("option").evaluateAll((os) => os.map((o) => [(o as HTMLOptionElement).value, o.textContent ?? ""]));
  note("run picker options", options);
  // The saved run 2 is the student's second run.
  const two = (options.find(([v]) => v !== "" && /2/.test(v ?? "")) ?? options.filter(([v]) => v !== "").at(-1))!;
  await picker.selectOption(String(two[0]));
  await card.getByTestId("statement-use-run").click({ timeout: STEP_MS });
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "statement" && e.statementId === support.target && e.response !== null), { timeout: STEP_MS }).toBe(true);
  rec = await record(page);
  const answer = rec.filter((e) => e.kind === "statement" && e.statementId === support.target && e.response !== null).at(-1);
  note("answer", answer);
  expect(answer.response).toBe(truthy ? "agree" : "disagree");
  expect(answer.evidence).toEqual([{ kind: "run", run: 2 }]);
  const skip = card.getByTestId("statement-why-skip");
  if (await skip.isVisible().catch(() => false)) await skip.click({ timeout: STEP_MS });
  await page.waitForTimeout(1200);
  await shot(page, "w04-a2p3-card-answered.png");

  // The next Start sends the intro triad's siblings away (one familyLeave); the hold on the statement row ends.
  const before = (await record(page)).at(-1).seq;
  await sim.locator('[data-testid="restart-button"]').click({ timeout: STEP_MS });
  await expect.poll(async () => (await sparkModel(page)).started, { timeout: STEP_MS }).toBe(false);
  await sim.locator('[data-testid="start-button"]').click({ timeout: STEP_MS });
  await expect.poll(async () => (await record(page)).filter((e) => e.seq > before && e.kind === "action-dispatched" && e.action.type === "familyLeave").length, { timeout: STEP_MS }).toBe(1);
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.intro.hold()), { timeout: STEP_MS }).toBeNull();
  await page.waitForTimeout(1500);
  await shot(page, "w05-a2p3-after-leave.png");
  note("decisions", await decisions(page));
  note("engine trace", ((await page.evaluate(() => (window as any).__hazbot.engine.trace())) as any[]).map((t) => `${t.row} ${t.key} ${t.target} ${t.result}`));
  expect(errors).toEqual([]);
});

// Plan 030 WA (named edit; was "WP-b a2p3 WITHOUT intro=1 (wildfire's defaults profile has none)", booted with no intro
// switch, and the merged parameters holding no intro): the owner's round-10 WP-default = on put intro=1 last in
// wildfire's profile, so the intro-off case names intro=0 (the address wins over the profile).
test("WP-b a2p3 with intro=0 (wildfire's defaults profile has intro=1 since WA; intro=0 turns it off): the same runs and save, nothing of the sequence", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, "a2p3", "&intro=0");
  expect(await page.evaluate(() => (window as any).__hazbot.intro ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.introRefused ?? null)).toBeNull();
  // The merged parameters (the profile on): the address's intro=0, not the profile's intro=1.
  const merged = await page.evaluate(() => (window as any).__hazbot.defaults);
  note("defaults (intro off)", merged);
  expect(merged.on).toBe(true);
  expect(new URLSearchParams(merged.search).getAll("intro")).toEqual(["0"]);
  expect(merged.added).not.toContain("intro=1");
  await droughtZone2(page, sim, "Medium Drought");
  await openGraph(page, sim);
  await runToEnd(page, sim);
  await page.waitForTimeout(15_000);
  const run2 = await runToEnd(page, sim);
  await page.waitForTimeout(15_000);
  await saveLatest(page, run2);
  await page.waitForTimeout(45_000);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-dispatched" && e.action.type === "pointAt" && e.action.target?.id === "page:save-run")).toEqual([]);
  expect((await showSigns(page)).filter((s) => s.join() === IW6.join())).toEqual([]);
  expect(rec.some((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))).toBe(false);
  note("engine posings (intro off)", enginePosings(rec));
  note("engine trace (intro off)", ((await page.evaluate(() => (window as any).__hazbot.engine.trace())) as any[]).map((t) => `${t.row} ${t.key} ${t.target} ${t.result}`));
  await shot(page, "w06-a2p3-intro-off.png");
  expect(errors).toEqual([]);
});

test("WP-c a2p4 with intro=1: IW-6 is a2p3 only: two runs and a save, no intro row, no intro point, no hold", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, "a2p4", "&intro=1");
  expect(await page.evaluate(() => (window as any).__hazbot.introRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.intro.rows)).toEqual(["IW-6"]);
  await openGraph(page, sim);
  await runToEnd(page, sim);
  await page.waitForTimeout(15_000);
  const run2 = await runToEnd(page, sim);
  await page.waitForTimeout(15_000);
  await saveLatest(page, run2);
  await page.waitForTimeout(45_000);
  expect(await decisions(page)).toEqual([]);
  expect(await page.evaluate(() => (window as any).__hazbot.intro.hold())).toBeNull();
  expect((await showSigns(page)).filter((s) => s.join() === IW6.join())).toEqual([]);
  const rec = await record(page);
  expect(rec.some((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))).toBe(false);
  expect(rec.filter((e) => e.kind === "action-dispatched" && e.action.type === "pointAt" && e.action.target?.id === "page:save-run")).toEqual([]);
  await shot(page, "w07-a2p4-no-intro.png");
  expect(errors).toEqual([]);
});
