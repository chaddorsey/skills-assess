// Plan 028, unit SI (docs/completion/028-SI.md): Evolution Readiness's nudges, the situations rows beyond the statement
// card (curricula/evolution-readiness/situations.ts ER_SITUATION_ROWS; engine/external/er-situations-reader.ts), each
// raised by real presses in the live page and delivered by the common source: Hazbot looks and points at the row's
// control and says the row's DRAFT words (W17-*, marked "[draft]"; every URL carries drafts=1, since the rows and their
// words are PROPOSED). The switches are the statement card's (as ec-statements.spec.ts: claims, statements, tiers,
// situations), so the card and the nudges share each run's budget as they will. Plan 028 FIN: `facts=1` dropped from
// the address (it is refused on evo, "has a facts member that is not of flood's record-fold shape", and did nothing;
// docs/completion/028-FIN.md). Each pointing nudge also rings its control: a `.pulse-ring` encloses the pointed-at
// control within 4 px (as er-actions.spec.ts asserts for a dispatched pulse).
//
//  1. a1p3: a seed planted and nothing else: R-er-first-run points at Play and says W17-first-run.
//  2. a4p3: Play, Pause, with the mountains never changed: R-er-control points at mountains3 and says
//     W17-control-mountains (the card of the run is posed too).
//  3. a1p4: seeds, Play, Pause with the plants' counts changed and Make graph never pressed: R-er-display points at
//     make-graph and says W17-display.
//  4. a10p9 with question=1: a run started with no question: R-er-question says W17-question. (Plan 028 FIN: was a10p5,
//     which unit SQ made an activity page carrying CQ-E-a10, so its band sets the question at load (a `question-set`
//     entry, the row's dropWhen) and R-er-question, raised only on open pages (ER_QUESTION_NUDGE_PAGES), never came;
//     measured in queue run fin1. a10p9 is the one open page; same toolbar. The hawks are removed first: see the test.)
//  5. a7p5: two root sizes of grass, Play, Pause; the card poses ST-E-035 and the student agrees citing the stop;
//     Reset, the two grasses again, Play, Pause: R-er-revisit says W17-revisit, then the statement in a second bubble.
//  6. a4p2, nothing planted: Play, Pause (card ST-E-010, answered), Reset, Play, Pause (card ST-E-012, answered),
//     Reset, Play, Pause: the run showed neither, so R-er-suggest points at Play and says W17-suggest.
// Each nudge's picture is saved to docs/completion/028-SI-shots/. Every wait is on a condition.
import type { Frame, Page } from "@playwright/test";
import { EVO_PROPOSED_STATEMENTS, EVO_SCAFFOLD_WORDS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/evolution-readiness/index.html";
const LOAD_MS = 180_000;
const NUDGE_MS = 90_000;
const SHOTS = new URL("../../../docs/completion/028-SI-shots/", import.meta.url);
const ADDRESS = (page: string, extra = "") => `/?sim=evolution-readiness&page=${page}&claims=1&statements=1&tiers=1&situations=1&drafts=1${extra}`;
// Plan 028, unit AP2 (named edit; was "... [draft]"): the owner approved the W17 rows in round 2, so a bubble is the
// row's words, unmarked (the address keeps drafts=1, which shows an approved row as it is).
const WORDS = (id: string): string => `${EVO_SCAFFOLD_WORDS.find((r) => r.id === id)!.text}`;
const STATEMENT = (id: string): string => EVO_PROPOSED_STATEMENTS.find((s) => s.id === id)!.words;
const T0 = Date.now();
const step = (name: string): void => console.log(`SI-STEP ${Math.round((Date.now() - T0) / 1000)}s ${name}`);

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const decisions = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.floodChooser.decisions());
const liveFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH) && !x.url().includes("replayMode"));
  if (!f) throw new Error("the live Evolution Readiness frame was not found");
  return f;
};
const tickOf = (f: Frame): Promise<number> => f.evaluate(() => (window as any).hazbotRun.current().tick as number);
const speech = (page: Page) => page.getByTestId("hazbot-speech");

async function boot(page: Page, url: string): Promise<{ sim: ReturnType<Page["frameLocator"]>; frame: Frame }> {
  await page.goto(url);
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  const frame = liveFrame(page);
  await frame.waitForFunction(() => Boolean((window as any).model?.env && (window as any).hazbotRun), null, { timeout: LOAD_MS });
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.floodChooser?.reader ?? null), { timeout: 30_000 }).toBe("evolution-readiness");
  return { sim, frame };
}

// A press on a control of the simulation; waits until the record holds one more `name` event.
async function press(page: Page, sim: ReturnType<Page["frameLocator"]>, testid: string, name: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator(`[data-testid="${testid}"]`).first().click({ timeout: 30_000 });
  await expect.poll(async () => (await events(page, name)).length, { timeout: 30_000, intervals: [250] }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}

// Play, until the run's tick has advanced by `ticks` (then Pause) or the model stops itself; returns the ModelStopped
// entry. (a4p3's model with no plants stops itself at tick 30: measured in this spec's first queue run.)
async function run(page: Page, sim: ReturnType<Page["frameLocator"]>, frame: Frame, ticks: number): Promise<any> {
  const from = await tickOf(frame);
  const stops = (await events(page, "ModelStopped")).length;
  await press(page, sim, "play", "ModelStarted");
  await expect
    .poll(async () => (await tickOf(frame)) >= from + ticks || (await events(page, "ModelStopped")).length > stops, { timeout: 120_000, intervals: [250] })
    .toBe(true);
  if ((await events(page, "ModelStopped")).length > stops) return (await events(page, "ModelStopped")).at(-1);
  return press(page, sim, "pause", "ModelStopped");
}

// An add button of the toolbar: a scatter button adds at once; an add-mode button adds at a press on the field.
async function add(page: Page, sim: ReturnType<Page["frameLocator"]>, testid: string, fx: number, fy: number): Promise<void> {
  const before = (await events(page, "OrganismsAdded")).length;
  await sim.locator(`[data-testid="${testid}"]`).first().click({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  if ((await events(page, "OrganismsAdded")).length === before) {
    const canvas = sim.locator("#environment canvas").first();
    const box = (await canvas.boundingBox())!;
    await canvas.click({ position: { x: fx * box.width, y: fy * box.height } });
  }
  await expect.poll(async () => (await events(page, "OrganismsAdded")).length, { timeout: 30_000, intervals: [250] }).toBeGreaterThan(before);
}

// Waits until the source has delivered `row` (the chooser's decisions); returns the decision.
async function delivered(page: Page, row: string): Promise<any> {
  try {
    await expect
      .poll(async () => (await decisions(page)).find((d) => d.row === row && d.outcome === "delivered") ?? null, { timeout: NUDGE_MS, intervals: [500] })
      .not.toBeNull();
  } catch (e) {
    await explain(page, row);
    throw e;
  }
  const all = await decisions(page);
  console.log(`SI-DECISIONS ${row}`, JSON.stringify(all.map((d) => [d.row, d.claim, d.outcome, d.why, d.result?.reason ?? null])));
  // What the dispatcher did with the nudge's actions (the record's action entries after the decision).
  const acts = (await record(page)).filter((e) => e.kind === "action-dispatched" || e.kind === "action-rejected" || e.kind === "action-completed");
  console.log(`SI-ACTIONS ${row}`, JSON.stringify(acts.slice(-8).map((e) => [e.kind, e.action?.type ?? e.action?.action?.type ?? null, e.action?.target?.id ?? null, e.code ?? null, e.reason ?? null])));
  return all.find((d) => d.row === row && d.outcome === "delivered");
}

// On a failure: the source's decisions and the runs' readings, so the log says why.
async function explain(page: Page, what: string): Promise<void> {
  console.log(`SI-FAIL-DECISIONS ${what}`, JSON.stringify((await decisions(page)).map((d) => [d.row, d.claim, d.outcome, d.why, d.result?.reason ?? null])));
  const rec = await record(page);
  console.log(
    `SI-FAIL-RECORD ${what}`,
    JSON.stringify(rec.filter((e) => e.kind !== "student-event" || ["ModelStarted", "ModelStopped", "ModelReset", "ControlChanged", "OrganismsAdded"].includes(e.name)).map((e) => (e.kind === "student-event" ? [e.seq, e.name, e.data?.id ?? e.data?.by ?? null, e.data?.state?.counts ?? null] : [e.seq, e.kind, e.statementId ?? e.intent ?? null, e.response ?? null]))),
  );
}

// The posed statement card's answer: agree, citing the last run the picker offers.
async function answerCard(page: Page, claim: string): Promise<void> {
  try {
    await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response === null).map((e) => e.statementId), { timeout: NUDGE_MS, intervals: [500] }).toContain(claim);
  } catch (e) {
    await explain(page, `card ${claim}`);
    throw e;
  }
  const posed = (await record(page)).filter((e) => e.kind === "statement" && e.response === null && e.statementId === claim).at(-1);
  await expect(page.getByTestId("statement-card")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("statement-agree").click();
  const pick = page.getByTestId("statement-run");
  await expect(pick).toBeVisible({ timeout: 30_000 });
  const values = await pick.locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter((v) => v !== ""));
  await pick.selectOption(values.at(-1)!);
  await page.getByTestId("statement-use-run").click();
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "statement" && e.posedSeq === posed.seq && e.response === "agree") ?? null, { timeout: 30_000 }).not.toBeNull();
  step(`answered ${claim}`);
}

// Plan 028 FIN: a pulse ring (features/ring.ts places its box inline) encloses the pointed-at control within
// RING_TOLERANCE px on every side, as er-actions.spec.ts reads it. Polled: the ring is placed when the nudge's
// actions are dispatched and cleared ER_NUDGE_HOLD_MS (10 s) later.
const RING_TOLERANCE = 4;
async function ringed(page: Page, anchor: string): Promise<void> {
  const found = await page.evaluate((a) => (window as any).__hazbot.bridge.anchorRect(a), anchor);
  expect(found.found, `${anchor}: the bridge finds it`).toBe(true);
  const t = found.rect as { x: number; y: number; width: number; height: number };
  const sides = async () => {
    const rings = await page.locator(".pulse-ring").evaluateAll((els) =>
      els.filter((el) => el.isConnected).map((el) => {
        const s = (el as HTMLElement).style;
        return { x: parseFloat(s.left), y: parseFloat(s.top), width: parseFloat(s.width), height: parseFloat(s.height) };
      }),
    );
    return rings.map((r) => [t.x - r.x, t.y - r.y, r.x + r.width - (t.x + t.width), r.y + r.height - (t.y + t.height)]);
  };
  await expect
    .poll(async () => (await sides()).some((g) => g.every((x) => x >= 0 && x <= RING_TOLERANCE + 0.01)), { timeout: 9_000, intervals: [200] })
    .toBe(true);
  console.log(`SI-RING ${anchor}`, JSON.stringify({ target: t, sides: await sides() }));
}

const shoot = (page: Page, name: string) => page.screenshot({ path: new URL(name, SHOTS).pathname });

test.use({ viewport: { width: 1440, height: 900 } });

test("a1p3: a seed and nothing else: Hazbot points at Play and says the first-run words", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim, frame } = await boot(page, ADDRESS("a1p3"));
  // One seed in the top flower box, as ec-statements.spec.ts plants it.
  await sim.locator('[data-testid="add-seeds"]').click();
  const canvas = sim.locator("#environment canvas").first();
  const box = (await canvas.boundingBox())!;
  const width = await frame.evaluate(() => (window as any).model.env.width as number);
  await canvas.click({ position: { x: 320 * (box.width / width), y: 82 * (box.width / width) } });
  await expect.poll(async () => (await events(page, "OrganismsAdded")).length, { timeout: 30_000 }).toBe(1);
  const d = await delivered(page, "R-er-first-run");
  expect(d.points).toEqual(["play"]);
  await ringed(page, "play");
  await expect(speech(page)).toHaveText(WORDS("W17-first-run"), { timeout: 30_000 });
  await shoot(page, "first-run.png");
  expect(await events(page, "ModelStarted")).toEqual([]);
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});

test("a4p3: a run with the mountains never changed: Hazbot points at a mountain height and says the control words", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim, frame } = await boot(page, ADDRESS("a4p3"));
  const stopped = await run(page, sim, frame, 40);
  const d = await delivered(page, "R-er-control");
  expect(d.points).toEqual(["mountains3"]);
  await ringed(page, "mountains3");
  await expect(speech(page)).toHaveText(WORDS("W17-control-mountains"), { timeout: 30_000 });
  await shoot(page, "control.png");
  const ds = await decisions(page);
  expect(ds.filter((x) => x.outcome === "delivered").map((x) => x.row)).toContain("R-er-control");
  expect((await record(page)).filter((e) => e.kind === "student-event" && e.name === "ControlChanged" && String(e.data?.id).startsWith("mountains") && e.seq < stopped.seq)).toEqual([]);
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});

test("a1p4: seeds, a run whose counts changed, the graph never opened: Hazbot points at Make graph and says the display words", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim, frame } = await boot(page, ADDRESS("a1p4"));
  // A seed of each of the three packs in the top flower box (as a1p3's), in the model's coordinates.
  const canvas = sim.locator("#environment canvas").first();
  const box = (await canvas.boundingBox())!;
  const width = await frame.evaluate(() => (window as any).model.env.width as number);
  for (const [pack, x] of [["add-seeds-1", 200], ["add-seeds-2", 320], ["add-seeds-3", 440]] as const) {
    await sim.locator(`[data-testid="${pack}"]`).click();
    await canvas.click({ position: { x: x * (box.width / width), y: 82 * (box.width / width) } });
  }
  await expect.poll(async () => (await events(page, "OrganismsAdded")).length, { timeout: 30_000 }).toBeGreaterThanOrEqual(1);
  const started = await press(page, sim, "play", "ModelStarted");
  await expect.poll(() => tickOf(frame), { timeout: 180_000, intervals: [250] }).toBeGreaterThanOrEqual(150);
  const stopped = await press(page, sim, "pause", "ModelStopped");
  console.log("SI-A1P3-READINGS", JSON.stringify({ start: started.data.state?.counts, stop: stopped.data.state?.counts }));
  expect(JSON.stringify(started.data.state.counts)).not.toBe(JSON.stringify(stopped.data.state.counts));
  const d = await delivered(page, "R-er-display");
  expect(d.points).toEqual(["make-graph"]);
  await ringed(page, "make-graph");
  await expect(speech(page)).toHaveText(WORDS("W17-display"), { timeout: 30_000 });
  await shoot(page, "display.png");
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});

test("a10p9 with question=1: a run started with no question: Hazbot says the question words", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim } = await boot(page, ADDRESS("a10p9", "&question=1"));
  await expect(page.getByTestId("central-question")).toBeVisible({ timeout: 30_000 });
  // Plan 028 FIN: the hawks removed first, as er-nudges.test.ts's R-er-question case does. Without it (queue run fin2)
  // the run ended by itself about 15 s after Play, before the 20 s quiet interval, and the statement card and
  // R-er-control (a10p9's "remove" nudge, raised when nothing was removed on the page) took the run's two moves first:
  // R-er-question "suppressed", "budget: two moves already this run". A removal keeps R-er-control out.
  await press(page, sim, "remove-hawks", "OrganismsRemoved");
  for (const testid of ["add-grass", "add-rabbits"]) await press(page, sim, testid, "OrganismsAdded");
  await press(page, sim, "play", "ModelStarted");
  const d = await delivered(page, "R-er-question");
  expect(d.points).toEqual([]);
  await expect(speech(page)).toHaveText(WORDS("W17-question"), { timeout: 30_000 });
  await shoot(page, "question.png");
  expect((await record(page)).filter((e) => e.kind === "question-set")).toEqual([]);
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});

test("a7p5: two root sizes; the card's ST-E-035 answered; after a Reset a new run shows it: Hazbot says the revisit words, then the statement", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim, frame } = await boot(page, ADDRESS("a7p5"));
  for (const [b, x] of [["add-grass-a", 0.3], ["add-grass-c", 0.7], ["add-grass-a", 0.35], ["add-grass-c", 0.65]] as const) await add(page, sim, b, x, 0.5);
  await run(page, sim, frame, 5);
  await answerCard(page, "ST-E-035");
  // A Pause then Play RESUMES the same run (the fold's rule; measured in this spec's queue run si5: the rabbits had
  // eaten the grass by the resume, and the card is never posed twice in one run). A Reset starts a new run.
  await press(page, sim, "reset", "ModelReset");
  for (const [b, x] of [["add-grass-a", 0.3], ["add-grass-c", 0.7]] as const) await add(page, sim, b, x, 0.5);
  await run(page, sim, frame, 3);
  const d = await delivered(page, "R-er-revisit");
  expect(d.claim).toBe("ST-E-035");
  await expect(speech(page)).toHaveText(WORDS("W17-revisit"), { timeout: 30_000 });
  await shoot(page, "revisit-1.png");
  // Plan 028, unit AP2 (named edit; was "... [draft]"): the statement's bubble is marked only as its row is.
  await expect(speech(page)).toHaveText(`\u201c${STATEMENT("ST-E-035")}\u201d`, { timeout: 30_000 });
  await shoot(page, "revisit-2.png");
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});

// Was on a8p6 (ST-E-038, then ST-E-040). Measured in queue runs si6 and si7: after the dam's removal, every run showed
// ST-E-040 (its reader reads the whole field's small-root grass, which rose in 4 of 4 runs, even one paused at once),
// so R-er-revisit came each time and the suggestion never could. a4p2 has two statements, both read by unit CR
// (ST-E-010, ST-E-012), and a run on an empty field shows neither.
test("a4p2: both statements answered, then a run on the empty field that shows neither: Hazbot points at Play and suggests a run that changes one thing", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim, frame } = await boot(page, ADDRESS("a4p2"));
  await run(page, sim, frame, 10);
  await answerCard(page, "ST-E-010");
  await press(page, sim, "reset", "ModelReset");
  await run(page, sim, frame, 10);
  await answerCard(page, "ST-E-012");
  await press(page, sim, "reset", "ModelReset");
  await run(page, sim, frame, 10);
  const d = await delivered(page, "R-er-suggest");
  expect([d.claim, d.points]).toEqual(["ST-E-012", ["play"]]);
  await ringed(page, "play");
  await expect(speech(page)).toHaveText(WORDS("W17-suggest"), { timeout: 30_000 });
  await shoot(page, "suggest.png");
  expect(await events(page, "OrganismsAdded")).toEqual([]);
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});
