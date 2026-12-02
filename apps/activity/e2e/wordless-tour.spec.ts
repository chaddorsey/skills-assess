// Plan 009, unit M2 (amendment 12, the owner's ruling of 2026-12-02): every
// wildfire page plays a WORDLESS TOUR when it is entered, with `tour=1` and
// `engine=causal`. Per page (A2P3, A2P4, A2P5):
//  - from the page's entry (its `rung` entry) until its tour ends, the record
//    gains no `say`, `setPrompt` or `statement` entry, and the prompt area
//    has no text node with non-whitespace text (watched by a
//    MutationObserver for the whole test, each observation stamped with the
//    record's last seq);
//  - the tour's actions appear as `action-dispatched` entries, source
//    `script`, of wordless types only, and none is rejected (each target was
//    found on the page);
// and:
//  - the student can act on the simulation during a tour (A2P3, in (a)):
//    the simulation's own Spark button is clicked while the tour plays; the
//    act is in the record as a `student-event` (`SparkButtonClicked`, actor
//    student); the tour stops at that act and Hazbot goes home (the tour's
//    `goHome`, source script, after the act);
//  - the run can then be started and completed: the spark is placed in zone
//    0, a second in zone 1, Start is clicked, and the run ends by itself;
//  - on the first page of the sitting, Hazbot emotes `celebrate` after the
//    sitting's first completed run (R24);
//  - the first statement posing in the record (if any) has a higher seq than
//    the session's first completed run (plan 007 amendment 11, unchanged).
//
// Why the act is the Spark button, not Start: the simulation's Start is
// DISABLED until a spark is placed (upstream wildfire-model
// `simulation.ts`: `startEnabled = ready && !simulationEnded`, `ready =
// dataReady && sparks.length > 0`; the button is also disabled while Setup is
// open). So a sparkless run cannot be started, and the first act a student can
// make on a fresh page is Setup or the Spark (009-M2, the 2026-12-02 section).
//
// (a) A2P3 (the first page), its tour stopped by the Spark button; sparks, the
//     run, the reward; then the student presses "Next page": A2P4's tour
//     plays after the page change, to its END, untouched, and its window
//     (from A2P4's rung entry to the tour's end) is asserted the same way.
// (b) A2P5 loaded directly (a new sitting, so its first page): its tour plays
//     to its END untouched, its window asserted from page entry; then the
//     student presses Spark (recorded as theirs), sparks, the run, the emote
//     after the first completed run, the first posing after it. (Not an act
//     during A2P5's tour: in the runs of 2026-12-02 a mouse click took 5.9 to
//     7.1 s to reach the page, and A2P5's short tour finished before the act
//     landed in 4 of 6 tries. (a) holds the act-during-the-tour clause.)
//
// Nothing of ours presses anything for the student: every click is the
// spec's, as a student's.
import type { FrameLocator, Page } from "@playwright/test";
import { ACTION_SPECS, WILDFIRE_STATEMENTS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

interface Point { x: number; y: number }
interface CellState {
  grid: { gridWidth: number; gridHeight: number };
  zoneIndex: number[];
  elevation: number[];
  sparks: Point[];
}
interface Visit { page: string; script: string; rungSeq: number; startSeq: number | null; endSeq: number | null; end: string | null; stoppedBy: string | null }
const SIM = '[data-testid="sim-frame"]';
const RUN_LIMIT_MS = 40 * 60_000;
const notes: Record<string, unknown> = {};
const WORDS = (t: string): boolean => ACTION_SPECS[t as ActionType]?.words !== false;

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const tour = (page: Page): Promise<{ state: string; visits: Visit[]; reward: { armed: boolean; fired: boolean } }> => h(page, "tour.status");
const nextButton = (page: Page) => page.getByRole("button", { name: "Next page" });

async function boot(page: Page, url: string, first: string): Promise<FrameLocator> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine && !!(window as any).__hazbot?.tour && !!(window as any).__hazbot?.record, undefined, { timeout: 600_000 });
  // The prompt area, watched from now on: every time it holds a text node with
  // non-whitespace text, the text and the record's last seq at that moment.
  await page.evaluate(() => {
    const w = window as any;
    const area = document.querySelector('[data-testid="prompt-area"]')!;
    w.__promptTexts = [] as { seq: number; text: string }[];
    const look = () => {
      const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
      const texts: string[] = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) if ((n.textContent ?? "").trim() !== "") texts.push(n.textContent!.trim());
      if (texts.length > 0) w.__promptTexts.push({ seq: w.__hazbot.record().at(-1)?.seq ?? 0, text: texts.join(" | ") });
    };
    look();
    new MutationObserver(look).observe(area, { childList: true, subtree: true, characterData: true });
    // For the notes: zone 1's centroid on screen every 250 ms for the first
    // 10 minutes (does the view still move when the tour starts?), with the last seq.
    w.__zoneSamples = [] as unknown[];
    const t0 = Date.now();
    const sample = () => {
      try {
        const b = w.__hazbot.bridge;
        const r = b.ready() ? b.region({ name: "zone", index: 1 }) : null;
        const p = r ? b.projectCell(r.centroid) : null;
        w.__zoneSamples.push({ ms: Date.now() - t0, seq: w.__hazbot.record().at(-1)?.seq ?? 0, p: p ? { x: Math.round(p.x), y: Math.round(p.y), v: p.visible } : null });
      } catch (e) {
        w.__zoneSamples.push({ ms: Date.now() - t0, error: String(e) });
      }
      if (Date.now() - t0 < 600_000) window.setTimeout(sample, 250);
    };
    sample();
  });
  const sim = page.frameLocator(SIM);
  // The tour starts at the page's rung entry and waits for the page to be ready.
  expect((await tour(page)).visits.map((v) => v.page)).toEqual([first]);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  return sim;
}

// Waits until visit `i` is playing and its first action is in the record.
async function untilPlaying(page: Page, i: number): Promise<Visit> {
  await expect.poll(async () => (await tour(page)).visits[i]?.startSeq ?? null, { timeout: 600_000, intervals: [100] }).not.toBeNull();
  const v = (await tour(page)).visits[i]!;
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.seq > v.startSeq!), { timeout: 60_000, intervals: [100] })
    .toBe(true);
  return (await tour(page)).visits[i]!;
}

// Amendment 12's per-page clauses over the tour's window (startSeq, endSeq].
async function assertWordlessWindow(page: Page, v: Visit, label: string): Promise<void> {
  expect(v.startSeq, `${label}: played`).not.toBeNull();
  expect(v.endSeq, `${label}: ended`).not.toBeNull();
  const rec = await record(page);
  // From the page's entry (its rung entry) to the tour's end.
  const fromEntry = rec.filter((e) => e.seq >= v.rungSeq && e.seq <= v.endSeq!);
  const inWindow = rec.filter((e) => e.seq > v.startSeq! && e.seq <= v.endSeq!);
  notes[`${label}.window`] = fromEntry.map((e) => `${e.seq} ${e.rung} ${e.kind}${e.name ? `:${e.name}` : ""}${e.action ? `:${e.action.type}:${e.source}` : ""}${e.kind === "uptake" ? `:${e.outcome}:${e.supportSeq}` : ""}`);
  notes[`${label}.zone1Samples`] = await page.evaluate(() => {
    // Only the samples where zone 1's centroid moved or changed visibility, to keep the notes short.
    const all = (window as any).__zoneSamples as any[];
    return all.filter((x, k) => k === 0 || JSON.stringify(x.p) !== JSON.stringify(all[k - 1].p));
  });
  // No say, no setPrompt, no statement entry, from page entry to the tour's end.
  expect(fromEntry.filter((e) => e.kind === "statement"), `${label}: no statement`).toEqual([]);
  expect(fromEntry.filter((e) => (e.kind === "action-dispatched" || e.kind === "action-rejected") && ["say", "setPrompt"].includes(e.action?.type)), `${label}: no say or setPrompt`).toEqual([]);
  // While it played, every dispatched action is the tour's, and wordless.
  const dispatched = inWindow.filter((e) => e.kind === "action-dispatched");
  expect(dispatched.length, `${label}: the tour's actions are recorded`).toBeGreaterThan(0);
  for (const e of dispatched) {
    expect(e.source, `${label}: seq ${e.seq} is the tour's`).toBe("script");
    expect(WORDS(e.action.type), `${label}: seq ${e.seq} ${e.action.type} is wordless`).toBe(false);
  }
  expect(inWindow.filter((e) => e.kind === "action-rejected"), `${label}: every tour target was found`).toEqual([]);
  // The prompt area: no text while the tour played.
  const texts = await page.evaluate(() => (window as any).__promptTexts as { seq: number; text: string }[]);
  notes[`${label}.promptTexts`] = texts;
  expect(texts.filter((t) => t.seq >= v.rungSeq && t.seq <= v.endSeq!), `${label}: prompt area empty`).toEqual([]);
}

// The student acts on the simulation while the tour plays: a press of the
// simulation's own Spark button (Start is disabled until a spark is placed).
// The act is recorded as the student's; the tour stops at it, and Hazbot goes
// home (the tour's own clearPulse and goHome, source script, after the act).
async function actDuringTour(page: Page, sim: FrameLocator, i: number, label: string): Promise<{ visit: Visit; actSeq: number }> {
  const start = sim.locator('[data-testid="start-button"]');
  const spark = sim.locator('[data-testid="spark-button"]');
  const box = (await spark.boundingBox())!;
  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  // As soon as the tour plays (checked in the page, every 50 ms), the student
  // clicks the Spark button's centre with the mouse, as a student does. (Not
  // `locator.click()`: its actionability wait took 9 s in a run, long enough
  // for A2P5's short tour to finish first.) If something of ours stood over
  // the button the click would land on it, no SparkButtonClicked would come,
  // and this test would fail; `under` notes what was there.
  // Returns as soon as the tour plays, or if it has already ended (then the
  // test fails below, naming how it ended: the act did not come during it).
  await page.waitForFunction((k) => {
    const st = (window as any).__hazbot.tour.status();
    return (st.visits[k]?.startSeq != null && st.state === "playing") || st.visits[k]?.end != null;
  }, i, { timeout: 600_000, polling: 50 });
  const t = Date.now();
  await page.mouse.click(centre.x, centre.y);
  notes[`${label}.atClick`] = { clickMs: Date.now() - t, under: await under(page, centre), visit: (await tour(page)).visits[i] };
  // Where the two zones the tours name are now (for the notes): each zone's
  // centroid cell and its projection (visible or not), and the canvas box.
  notes[`${label}.zones`] = await page.evaluate(() => {
    const b = (window as any).__hazbot.bridge;
    return [0, 1].map((index) => {
      const r = b.region({ name: "zone", index });
      return r ? { index, centroid: r.centroid, cells: r.cells.length, projected: b.projectCell(r.centroid) } : { index, region: null };
    });
  });
  notes[`${label}.frame`] = await page.locator(SIM).boundingBox();
  const playing = (await tour(page)).visits[i]!;
  // The premise, read after the act (pressing Spark only arms it; no spark is
  // placed yet): no spark, so Start is disabled, as it was from page entry.
  expect((await sparkModel(page)).sparks, `${label}: no spark yet`).toBe(0);
  await expect(start).toBeDisabled();
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SparkButtonClicked" && e.seq > playing.startSeq!), { timeout: 60_000 })
    .toBe(true);
  const act = (await record(page)).find((e) => e.kind === "student-event" && e.name === "SparkButtonClicked" && e.seq > playing.startSeq!)!;
  expect(act).toMatchObject({ kind: "student-event", name: "SparkButtonClicked", actor: "student" });
  await expect.poll(async () => (await tour(page)).visits[i]!.end, { timeout: 30_000 }).toBe("stopped");
  const visit = (await tour(page)).visits[i]!;
  expect(visit.stoppedBy).toBe("SparkButtonClicked");
  expect((await tour(page)).state).toBe("idle");
  expect(act.seq).toBeLessThanOrEqual(visit.endSeq!);
  // Hazbot goes home: the tour's clearPulse and goHome, source script, after
  // the act, neither rejected. They are dispatched at the stop but queue on
  // Hazbot's lane, so the record may write them after the tour's endSeq (the
  // last seq at the stop): seen in the first run, goHome at endSeq + 1.
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === "goHome" && e.seq > act.seq), { timeout: 30_000 })
    .toBe(true);
  const rec = await record(page);
  const home = rec.filter((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === "goHome" && e.seq > act.seq);
  expect(rec.filter((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === "clearPulse" && e.seq > act.seq && e.seq < home[0].seq).length, `${label}: clearPulse before goHome`).toBe(1);
  expect(rec.filter((e) => e.kind === "action-rejected" && e.seq > act.seq && e.seq <= home[0].seq)).toEqual([]);
  // Nothing but the tour's own tidy-up and stream events between the stop and goHome: no words.
  expect(rec.filter((e) => e.seq > visit.endSeq! && e.seq < home[0].seq && (e.kind === "statement" || (e.kind === "action-dispatched" && WORDS(e.action.type))))).toEqual([]);
  notes[`${label}.stopped`] = { rungSeq: visit.rungSeq, startSeq: visit.startSeq, endSeq: visit.endSeq, actSeq: act.seq, goHomeSeq: home[0].seq };
  return { visit, actSeq: act.seq };
}

// ---- sparks and runs, as page-change.spec.ts places and runs them

const cellState = (page: Page): Promise<CellState> => h<CellState>(page, "bridge.readCellState");
const BANDS = [3, 8, 15];
function candidates(s: CellState, zone: number): Point[] {
  const { gridWidth: W, gridHeight: H } = s.grid;
  const at = (x: number, y: number) => s.elevation[y * W + x]!;
  const R = Math.max(...BANDS);
  const out: (Point & { standing: number })[] = [];
  for (let y = R + 1; y < H - R - 1; y += 2) {
    for (let x = R + 1; x < W - R - 1; x += 2) {
      let inside = true;
      for (let dy = -4; dy <= 4 && inside; dy++) for (let dx = -4; dx <= 4 && inside; dx++) inside = s.zoneIndex[(y + dy) * W + x + dx] === zone;
      if (!inside) continue;
      const e = at(x, y);
      const tpi = BANDS.map((b) => {
        let sum = 0;
        let n = 0;
        for (let dy = -b; dy <= b; dy++) for (let dx = -b; dx <= b; dx++) if (dx * dx + dy * dy <= b * b) { sum += at(x + dx, y + dy); n++; }
        return e - sum / n;
      });
      out.push({ x, y, standing: tpi.reduce((a, b) => a + b, 0) / tpi.length });
    }
  }
  return out.sort((a, b) => b.standing - a.standing);
}
const simFrame = (page: Page) => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html"));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
const sparkModel = (page: Page): Promise<{ started: boolean; sparks: number; remaining: number }> =>
  simFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { started: !!s.simulationStarted, sparks: s.sparks.length, remaining: s.remainingSparks };
  });
interface Projected { x: number; y: number; visible: boolean }
const project = (page: Page, cell: Point): Promise<Projected | null> => h<Projected | null>(page, "bridge.projectCell", { x: cell.x, y: cell.y });
async function under(page: Page, p: Point): Promise<{ page: string; sim: string }> {
  const onPage = await page.evaluate(([x, y]) => {
    const e = document.elementFromPoint(x!, y!) as HTMLElement | null;
    return e ? `${e.tagName}${e.dataset?.testid ? `[${e.dataset.testid}]` : ""}` : "none";
  }, [p.x, p.y]);
  const box = (await page.locator(SIM).boundingBox())!;
  const inSim = await simFrame(page).evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName ?? "none", [p.x - box.x, p.y - box.y]);
  return { page: onPage, sim: inSim };
}
async function steadyPoint(page: Page, cell: Point): Promise<Projected | null> {
  let prev = await project(page, cell);
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(300);
    const cur = await project(page, cell);
    if (prev && cur && Math.hypot(cur.x - prev.x, cur.y - prev.y) < 0.5) return cur;
    prev = cur;
  }
  throw new Error(`the camera did not settle over cell ${cell.x},${cell.y}`);
}

// One spark on some visible, uncovered candidate cell of `zone`, placed as a
// student places it (statement.spec.ts's placeOne, without its diagnosis notes).
async function placeSpark(page: Page, sim: FrameLocator, zone: number, label: string): Promise<Point> {
  const button = sim.locator('[data-testid="spark-button"]');
  const cells = candidates(await cellState(page), zone);
  for (const target of cells.slice(0, 40)) {
    for (let tries = 1; tries <= 4; tries++) {
      const before = await sparkModel(page);
      expect(before.started, "no run is open while sparks are placed").toBe(false);
      expect(before.remaining, "the simulation can take another spark").toBeGreaterThan(0);
      if (!(await button.isDisabled())) {
        await button.click();
        await expect(button).toBeDisabled();
      } else {
        await expect.poll(async () => (await button.isDisabled()) && !(await sparkModel(page)).started).toBe(true);
      }
      const at = await steadyPoint(page, target);
      if (!at?.visible) break;
      const what = await under(page, at);
      if (what.sim !== "CANVAS" || !what.page.startsWith("IFRAME")) break;
      await page.mouse.click(at.x, at.y);
      try {
        await expect.poll(async () => (await sparkModel(page)).sparks, { timeout: 15_000 }).toBe(before.sparks + 1);
        const spark = (await cellState(page)).sparks.at(-1)!;
        notes[`${label}.spark`] = { target: { x: target.x, y: target.y }, landed: spark, tries };
        return spark;
      } catch {
        notes[`${label}.misses`] = [...((notes[`${label}.misses`] as unknown[]) ?? []), { target: { x: target.x, y: target.y }, tries }];
      }
    }
  }
  throw new Error(`${label}: no spark could be placed in zone ${zone}`);
}

const ended = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationEnded");

// The sitting's first completed run: the spark armed by the act is placed in
// zone 0, a second spark in zone 1, then the student clicks Start, and the run
// ends by itself. The run starts after the tour ended.
async function firstCompletedRun(page: Page, sim: FrameLocator, visit: Visit, label: string): Promise<any> {
  await placeSpark(page, sim, 0, `${label}.zone0`);
  await placeSpark(page, sim, 1, `${label}.zone1`);
  const start = sim.locator('[data-testid="start-button"]');
  await expect(start).toBeEnabled();
  await start.click();
  await page.mouse.move(640, 780);
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationStarted"), { timeout: 60_000 })
    .toBe(true);
  const started = (await record(page)).find((e) => e.kind === "student-event" && e.name === "SimulationStarted")!;
  expect(started.actor).toBe("student");
  expect(started.seq).toBeGreaterThan(visit.endSeq!);
  await expect.poll(async () => (await ended(page)).length, { timeout: RUN_LIMIT_MS, intervals: [2000] }).toBeGreaterThan(0);
  const end = (await ended(page)).at(-1);
  expect(end.data.reason).toBe("ByItself");
  notes[`${label}.firstEnd`] = { startedSeq: started.seq, seq: end.seq, rung: end.rung };
  return end;
}

async function assertReward(page: Page, end: any, label: string): Promise<void> {
  await expect
    .poll(async () => (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "emote").length, { timeout: 60_000 })
    .toBeGreaterThan(0);
  const emotes = (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "emote");
  expect(emotes[0]).toMatchObject({ source: "script", action: { type: "emote", name: "celebrate" } });
  expect(emotes[0].seq).toBeGreaterThan(end.seq);
  // `fired` is set when the reward script's run completes (the emote's `done`), a moment after the dispatch.
  await expect.poll(async () => (await tour(page)).reward, { timeout: 30_000 }).toEqual({ armed: false, fired: true });
  notes[`${label}.emoteSeq`] = emotes[0].seq;
}

// The first statement posing, if any, after the session's first completed run.
async function assertFirstPosingAfterFirstRun(page: Page, end: any, label: string): Promise<void> {
  const posings = (await record(page)).filter((e) => e.kind === "statement" && e.response === null);
  notes[`${label}.posings`] = posings.map((p) => [p.statementId, p.seq]);
  if (posings.length > 0) expect(posings[0].seq).toBeGreaterThan(end.seq);
}

// Answers a statement on the card, if one waits, as page-change.spec.ts does (Wonder).
async function answerIfPosed(page: Page): Promise<void> {
  const card = page.getByTestId("statement-card");
  if (!(await card.isVisible())) return;
  if (!(await page.getByTestId("statement-wonder").isVisible())) return;
  await page.getByTestId("statement-wonder").click();
  await card.getByRole("textbox", { name: "If I", exact: true }).fill("put the spark at the edge of the zone");
  await card.getByRole("textbox", { name: "then", exact: true }).fill("the fire");
  await card.getByRole("textbox", { name: "will", exact: true }).fill("spread the same way");
  await card.getByRole("textbox", { name: "because", exact: true }).fill("the grass is the same everywhere in the zone");
  await page.getByTestId("statement-save-prediction").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
}

test.afterAll(() => {
  console.log(`WORDLESS-TOUR-NOTES ${JSON.stringify(notes)}`);
});

test("(a) A2P3's tour, stopped by the student's act (Spark); the run; the reward; then Next page, and A2P4's tour plays after the page change", async ({ page }) => {
  test.setTimeout(2 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, "/?page=a2p3&engine=causal&tour=1", "a2p3");

  // ---- A2P3: the student acts on the simulation while the tour plays
  const a2p3 = await actDuringTour(page, sim, 0, "a2p3");
  await assertWordlessWindow(page, a2p3.visit, "a2p3");
  expect(a2p3.visit.rungSeq).toBe((await record(page)).find((e) => e.kind === "rung" && e.enteredRung === "a2p3").seq);

  // ---- the first completed run, and the reward
  const end = await firstCompletedRun(page, sim, a2p3.visit, "a");
  await assertReward(page, end, "a");

  // ---- Next page (the student's control): answer a waiting statement first, if any
  for (let i = 0; i < 5 && (await h<any>(page, "pageChange.status")).changes === 0; i++) {
    if (i > 0) await page.waitForTimeout(2_000);
    await answerIfPosed(page);
    if (await nextButton(page).isEnabled()) await nextButton(page).click();
  }
  expect(await h<any>(page, "pageChange.status")).toMatchObject({ changes: 1 });
  const rung = (await record(page)).filter((e) => e.kind === "rung").at(-1);
  expect(rung).toMatchObject({ kind: "rung", enteredRung: "a2p4" });

  // ---- A2P4: its tour starts at the rung entry, waits for the reload, and plays to its end
  await expect.poll(async () => (await tour(page)).visits.map((v) => v.page), { timeout: 30_000 }).toEqual(["a2p3", "a2p4"]);
  expect((await tour(page)).visits[1]!.rungSeq).toBe(rung.seq);
  await untilPlaying(page, 1);
  await expect.poll(async () => (await tour(page)).visits[1]!.end, { timeout: 600_000, intervals: [500] }).toBe("finished");
  const a2p4 = (await tour(page)).visits[1]!;
  await assertWordlessWindow(page, a2p4, "a2p4");
  expect(a2p4.startSeq!).toBeGreaterThan(rung.seq - 1);
  expect(new URL(page.url()).searchParams.get("page")).toBe("a2p4");

  // ---- across the sitting
  await assertFirstPosingAfterFirstRun(page, end, "a");
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier)).not.toContain("operate");
  // Every posing names an approved statement.
  const ids = new Set(WILDFIRE_STATEMENTS.map((s) => s.id));
  for (const p of rec.filter((e) => e.kind === "statement" && e.response === null)) expect(ids.has(p.statementId), p.statementId).toBe(true);
  expect(errors).toEqual([]);
});

test("(b) A2P5 loaded directly: its tour plays to its end untouched; then the student's act, the run, and the reward on this sitting's first page", async ({ page }) => {
  test.setTimeout(2 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, "/?page=a2p5&engine=causal&tour=1", "a2p5");
  // The tour, untouched, to its end; its window from page entry.
  await untilPlaying(page, 0);
  await expect.poll(async () => (await tour(page)).visits[0]!.end, { timeout: 600_000, intervals: [500] }).toBe("finished");
  const a2p5 = (await tour(page)).visits[0]!;
  await assertWordlessWindow(page, a2p5, "a2p5");
  expect(a2p5.rungSeq).toBe((await record(page)).find((e) => e.kind === "rung" && e.enteredRung === "a2p5").seq);
  // After the tour: no spark yet, so Start is disabled; the student presses Spark (recorded as theirs).
  expect((await sparkModel(page)).sparks).toBe(0);
  await expect(sim.locator('[data-testid="start-button"]')).toBeDisabled();
  await sim.locator('[data-testid="spark-button"]').click();
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SparkButtonClicked" && e.actor === "student" && e.seq > a2p5.endSeq!), { timeout: 60_000 })
    .toBe(true);
  expect((await tour(page)).visits.map((v) => v.end)).toEqual(["finished"]);
  const end = await firstCompletedRun(page, sim, a2p5, "b");
  await assertReward(page, end, "b");
  // Give the statement row its chance, then the first-run rule.
  await page.waitForTimeout(30_000);
  await assertFirstPosingAfterFirstRun(page, end, "b");
  expect(errors).toEqual([]);
});
