// Plan 009, unit M2 (amendment 12, the owner's ruling of 2026-12-02): every
// wildfire page plays a WORDLESS TOUR when it is entered, with `tour=1` and
// `engine=causal`. Per page (A2P3, A2P4, A2P5), while that page's tour plays:
//  - the record gains no `say`, `setPrompt` or `statement` entry (no action of
//    a words type at all), and the prompt area has no text node with
//    non-whitespace text (watched by a MutationObserver for the whole test,
//    each observation stamped with the record's last seq);
//  - the tour's actions appear as `action-dispatched` entries, source
//    `script`, of wordless types only, and none is rejected (each target was
//    found on the page);
// and:
//  - the student can start a run during a tour (A2P3 and A2P5): the
//    simulation's own Start is clicked while the tour plays, a run begins, and
//    the tour stops at that act;
//  - on the first page of the sitting, Hazbot emotes `celebrate` after the
//    sitting's first completed run (R24);
//  - the first statement posing in the record (if any) has a higher seq than
//    the session's first completed run (plan 007 amendment 11, unchanged).
//
// (a) A2P3 (the first page), its tour stopped by Start; the run (no sparks:
//     the fire has nothing to burn and stops by itself; if it does not end
//     within a minute, it is restarted and run with a spark in each zone);
//     then the student presses "Next page": A2P4's tour plays after the page
//     change, to its end, untouched.
// (b) A2P5 loaded directly (a new sitting, so its first page), its tour
//     stopped by Start; the emote after the first completed run.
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
  const inWindow = rec.filter((e) => e.seq > v.startSeq! && e.seq <= v.endSeq!);
  notes[`${label}.window`] = inWindow.map((e) => `${e.seq} ${e.rung} ${e.kind}${e.name ? `:${e.name}` : ""}${e.action ? `:${e.action.type}:${e.source}` : ""}`);
  // No say, no setPrompt (no words action of any type), no statement entry.
  expect(inWindow.filter((e) => e.kind === "statement"), `${label}: no statement`).toEqual([]);
  expect(inWindow.filter((e) => (e.kind === "action-dispatched" || e.kind === "action-rejected") && ["say", "setPrompt"].includes(e.action?.type)), `${label}: no say or setPrompt`).toEqual([]);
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
  expect(texts.filter((t) => t.seq >= v.startSeq! && t.seq <= v.endSeq!), `${label}: prompt area empty`).toEqual([]);
}

// The student clicks Start while the tour plays: a run begins and the tour stops at that act.
async function startDuringTour(page: Page, sim: FrameLocator, i: number, label: string): Promise<{ visit: Visit; startedSeq: number }> {
  const playing = await untilPlaying(page, i);
  const start = sim.locator('[data-testid="start-button"]');
  await expect(start).toBeEnabled();
  expect((await tour(page)).state, `${label}: still playing when Start is clicked`).toBe("playing");
  await start.click();
  await page.mouse.move(640, 780);
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationStarted" && e.seq > playing.startSeq!), { timeout: 60_000 })
    .toBe(true);
  const started = (await record(page)).find((e) => e.kind === "student-event" && e.name === "SimulationStarted" && e.seq > playing.startSeq!)!;
  expect(started.actor).toBe("student");
  await expect.poll(async () => (await tour(page)).visits[i]!.end, { timeout: 30_000 }).toBe("stopped");
  const visit = (await tour(page)).visits[i]!;
  expect(visit.stoppedBy).toBe("SimulationStarted");
  expect(started.seq).toBeLessThanOrEqual(visit.endSeq!);
  notes[`${label}.stopped`] = { startSeq: visit.startSeq, endSeq: visit.endSeq, startedSeq: started.seq };
  return { visit, startedSeq: started.seq };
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
async function placeSpark(page: Page, sim: FrameLocator, zone: number): Promise<void> {
  const button = sim.locator('[data-testid="spark-button"]');
  for (const target of candidates(await cellState(page), zone).slice(0, 40)) {
    const before = await sparkModel(page);
    if (!(await button.isDisabled())) {
      await button.click();
      await expect(button).toBeDisabled();
    }
    const at = await h<{ x: number; y: number; visible: boolean } | null>(page, "bridge.projectCell", target);
    if (!at?.visible) continue;
    await page.mouse.click(at.x, at.y);
    try {
      await expect.poll(async () => (await sparkModel(page)).sparks, { timeout: 15_000 }).toBe(before.sparks + 1);
      return;
    } catch {
      // try the next cell
    }
  }
  throw new Error(`no spark could be placed in zone ${zone}`);
}
const ended = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationEnded");

// The sitting's first completed run, after the Start clicked during the tour.
async function firstCompletedRun(page: Page, sim: FrameLocator, label: string): Promise<any> {
  try {
    await expect.poll(async () => (await ended(page)).length, { timeout: 60_000, intervals: [1000] }).toBeGreaterThan(0);
  } catch {
    notes[`${label}.sparklessRunEnded`] = false;
    await sim.locator('[data-testid="restart-button"]').click();
    await expect.poll(async () => (await sparkModel(page)).started, { timeout: 60_000 }).toBe(false);
    await placeSpark(page, sim, 0);
    await placeSpark(page, sim, 1);
    await sim.locator('[data-testid="start-button"]').click();
    await page.mouse.move(640, 780);
    await expect.poll(async () => (await ended(page)).length, { timeout: RUN_LIMIT_MS, intervals: [2000] }).toBeGreaterThan(0);
  }
  const end = (await ended(page)).at(-1);
  expect(end.data.reason).toBe("ByItself");
  notes[`${label}.firstEnd`] = { seq: end.seq, rung: end.rung };
  return end;
}

async function assertReward(page: Page, end: any, label: string): Promise<void> {
  await expect
    .poll(async () => (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "emote").length, { timeout: 60_000 })
    .toBeGreaterThan(0);
  const emotes = (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "emote");
  expect(emotes[0]).toMatchObject({ source: "script", action: { type: "emote", name: "celebrate" } });
  expect(emotes[0].seq).toBeGreaterThan(end.seq);
  expect((await tour(page)).reward).toEqual({ armed: false, fired: true });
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

test("(a) A2P3's tour, stopped by Start; the reward; then Next page, and A2P4's tour plays after the page change", async ({ page }) => {
  test.setTimeout(2 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, "/?page=a2p3&engine=causal&tour=1", "a2p3");

  // ---- A2P3: the student starts a run while the tour plays
  const a2p3 = await startDuringTour(page, sim, 0, "a2p3");
  await assertWordlessWindow(page, a2p3.visit, "a2p3");
  expect(a2p3.visit.rungSeq).toBe((await record(page)).find((e) => e.kind === "rung" && e.enteredRung === "a2p3").seq);

  // ---- the first completed run, and the reward
  const end = await firstCompletedRun(page, sim, "a");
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

test("(b) A2P5 loaded directly: its tour, stopped by Start; the reward on this sitting's first page", async ({ page }) => {
  test.setTimeout(2 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, "/?page=a2p5&engine=causal&tour=1", "a2p5");
  const a2p5 = await startDuringTour(page, sim, 0, "a2p5");
  await assertWordlessWindow(page, a2p5.visit, "a2p5");
  const end = await firstCompletedRun(page, sim, "b");
  await assertReward(page, end, "b");
  // Give the statement row its chance, then the first-run rule.
  await page.waitForTimeout(30_000);
  await assertFirstPosingAfterFirstRun(page, end, "b");
  expect(errors).toEqual([]);
});
