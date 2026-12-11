// Plan 010, unit C11: the pre-simulation opening (features/opening.ts), behind
// the switch `opening=modal|beside`, on the first page of each simulation's
// first activity (wildfire a2p3, flood a1p7).
//
// (a) wildfire, form A (`opening=modal`), with `engine=causal` and `tour=1`:
//     the modal shows; its video element has the wildfire clip and poster;
//     "Start Exploring" is enabled at once; the tour waits; the student
//     answers both questions (the first saved on leaving its field) and
//     dismisses; the record holds the opening's entries before any run; the
//     tour starts only after the dismissal; then the student places two sparks
//     and runs, and the first completed run has a higher seq than the answers.
// (b) flood, form B (`opening=beside`): the opening sits beside the simulation
//     (its box does not intersect the simulation frame's box, and the frame's
//     centre is the frame, not ours); dismissed at once with the answers empty,
//     no answer entry is written.
// (c) the switch off, on both first pages (and the switch on, on a page that
//     is not a first page): no opening element exists and nothing is written.
// (d) flood, form A: both questions answered, dismissed: two answer entries
//     before any run, and nothing of ours left over the simulation.
//
// Headless Chrome may refuse to autoplay or decode the clip: these specs check
// the element and its attributes, and reach the questions with "Go to the
// questions", never by waiting for the clip. Every click is the spec's, as a
// student's.
import type { FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

interface Point { x: number; y: number }
interface CellState {
  grid: { gridWidth: number; gridHeight: number };
  zoneIndex: number[];
  elevation: number[];
  sparks: Point[];
}
interface Visit { page: string; rungSeq: number; startSeq: number | null; endSeq: number | null; end: string | null }
const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const RUN_LIMIT_MS = 40 * 60_000;
const notes: Record<string, unknown> = {};

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const tour = (page: Page): Promise<{ state: string; visits: Visit[] }> => h(page, "tour.status");
const openingOf = async (page: Page) => (await record(page)).filter((e) => e.kind === "opening");
const runStarts = async (page: Page) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStarted");

async function bootTo(page: Page, url: string, handles: string[]): Promise<void> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction((hs) => hs.every((k) => !!(window as any).__hazbot?.[k]), handles, { timeout: LOAD_MS });
}

const overlap = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

// ---- sparks and runs, as wordless-tour.spec.ts places and runs them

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

// The questions, without waiting for the clip: "Go to the questions", unless
// the clip has already ended or failed (then the questions are up and the link
// is hidden; it may hide between a check and a click, so a click that cannot
// land is not a failure: the questions being up is what is checked).
// Returns true when the questions were already up.
async function toTheQuestions(page: Page): Promise<boolean> {
  const link = page.getByTestId("opening-to-questions");
  let already = true;
  if (await link.isVisible()) {
    already = false;
    // Generous: while flood loads, the page's main thread answered a probe only every 6 to 40 s (2026-12-02).
    await link.click({ timeout: 120_000 }).catch(() => (already = true));
  }
  await expect(page.getByTestId("opening-questions")).toBeVisible({ timeout: 120_000 });
  return already;
}

test.afterAll(() => {
  console.log(`OPENING-NOTES ${JSON.stringify(notes)}`);
});

test("(a) wildfire, form A: the modal, the clip's element, 'Start Exploring' live at once; answers recorded before any run; the tour only after dismissal; then a run", async ({ page }) => {
  test.setTimeout(2 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await bootTo(page, "/?engine=causal&tour=1&opening=modal", ["record", "engine", "tour", "opening"]);

  const dialog = page.getByTestId("opening");
  await expect(dialog).toBeVisible({ timeout: LOAD_MS });
  const start = page.getByRole("button", { name: "Start Exploring" });
  // Enabled at once: checked without waiting for the clip.
  expect(await start.isEnabled()).toBe(true);
  expect(await dialog.evaluate((d) => d.tagName === "DIALOG" && (d as HTMLDialogElement).open && d.matches(":modal"))).toBe(true);
  const video = page.getByTestId("opening-video");
  await expect(video).toHaveAttribute("src", "/opening/wildfire-opening.mp4");
  await expect(video).toHaveAttribute("poster", "/opening/wildfire-opening.jpg");
  for (const a of ["autoplay", "muted", "playsinline"]) expect(await video.evaluate((v, n) => v.hasAttribute(n), a), a).toBe(true);
  notes["a.video"] = await video.evaluate((v: HTMLVideoElement) => ({ readyState: v.readyState, paused: v.paused, error: v.error?.code ?? null, currentTime: v.currentTime, canPlayH264: v.canPlayType('video/mp4; codecs="avc1.42E01E"') }));
  await expect(page.getByTestId("opening-transcript")).toHaveText(
    ["Wildfires affect people all over the world.", "They can damage homes and change landscapes.", "Wildfires may have affected you or people you know."].join(""),
  );

  // The tour waits while the opening is up.
  const shown = (await openingOf(page))[0];
  expect(shown).toMatchObject({ kind: "opening", openingId: "wildfire-opening", phase: "shown", form: "modal", rung: "a2p3" });
  expect((await tour(page)).visits[0]).toMatchObject({ page: "a2p3", startSeq: null, end: null });

  // The questions, without waiting for the clip. The first is saved on leaving its field.
  notes["a.clipEndedOrFailedFirst"] = await toTheQuestions(page);
  const know = page.getByLabel("What do you know about wildfires and what causes them?");
  const wonder = page.getByLabel("What are some things you wonder about or would like to know about wildfires?");
  await know.fill("Lightning and campfires start them, and dry grass makes them spread.");
  await wonder.click();
  await expect.poll(async () => (await openingOf(page)).filter((e) => e.phase === "answer").length).toBe(1);
  await wonder.fill("Why does a fire move faster uphill?");
  expect((await tour(page)).visits[0]!.startSeq).toBeNull();
  expect(await start.isEnabled()).toBe(true);
  await start.click();
  await expect(dialog).toHaveCount(0);

  const opening = await openingOf(page);
  expect(opening.map((e) => e.phase)).toEqual(["shown", "answer", "answer", "dismissed"]);
  expect(opening[1]).toMatchObject({ questionId: "know", text: "Lightning and campfires start them, and dry grass makes them spread.", version: 1, previousSeq: null, shownSeq: shown.seq, assistance: "prompted-neutral" });
  expect(opening[2]).toMatchObject({ questionId: "wonder", text: "Why does a fire move faster uphill?", version: 1, shownSeq: shown.seq });
  const dismissedSeq = opening[3].seq;
  // Before any run.
  expect(await runStarts(page)).toEqual([]);
  // Nothing of the tour's before the dismissal.
  const before = (await record(page)).filter((e) => e.seq < dismissedSeq);
  expect(before.filter((e) => e.kind === "action-dispatched" && e.source === "script")).toEqual([]);
  expect(before.filter((e) => e.kind === "statement" || e.kind === "support")).toEqual([]);

  // The tour starts after the dismissal and plays to its end, untouched.
  await expect.poll(async () => (await tour(page)).visits[0]!.startSeq, { timeout: 600_000, intervals: [250] }).not.toBeNull();
  const playing = (await tour(page)).visits[0]!;
  expect(playing.startSeq!).toBeGreaterThanOrEqual(dismissedSeq);
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.seq > dismissedSeq), { timeout: 60_000 })
    .toBe(true);
  await expect.poll(async () => (await tour(page)).visits[0]!.end, { timeout: 600_000, intervals: [500] }).not.toBeNull();
  notes["a.tour"] = (await tour(page)).visits[0];

  // Then a run: two sparks, Start, the run ends by itself.
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await placeSpark(page, sim, 0, "a.zone0");
  await placeSpark(page, sim, 1, "a.zone1");
  const startRun = sim.locator('[data-testid="start-button"]');
  await expect(startRun).toBeEnabled();
  await startRun.click();
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await runStarts(page)).length, { timeout: 60_000 }).toBeGreaterThan(0);
  await expect
    .poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").length, { timeout: RUN_LIMIT_MS, intervals: [2000] })
    .toBeGreaterThan(0);
  const rec = await record(page);
  const firstEnd = rec.find((e) => e.kind === "student-event" && e.name === "SimulationEnded");
  expect(firstEnd.data.reason).toBe("ByItself");
  const answers = rec.filter((e) => e.kind === "opening" && e.phase === "answer");
  for (const a of answers) expect(firstEnd.seq).toBeGreaterThan(a.seq);
  expect((await runStarts(page))[0].seq).toBeGreaterThan(dismissedSeq);
  notes["a.seqs"] = { shown: shown.seq, answers: answers.map((a: any) => a.seq), dismissed: dismissedSeq, tourStart: playing.startSeq, firstEnd: firstEnd.seq };
  expect(errors).toEqual([]);
});

test("(b) flood, form B: beside the simulation, not over it; dismissed at once with the answers empty, no answer entry", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await bootTo(page, "/?sim=flooding-model&page=a1p7&opening=beside", ["record", "opening"]);
  const opening = page.getByTestId("opening");
  await expect(opening).toBeVisible({ timeout: LOAD_MS });
  const start = page.getByRole("button", { name: "Start Exploring" });
  expect(await start.isEnabled()).toBe(true);
  expect(await opening.evaluate((el) => el.tagName)).toBe("SECTION");
  await expect(page.getByTestId("opening-video")).toHaveAttribute("src", "/opening/flood-opening.mp4");
  await expect(page.getByTestId("opening-video")).toHaveAttribute("poster", "/opening/flood-opening.jpg");
  const ob = (await opening.boundingBox())!;
  const fb = (await page.locator(SIM).boundingBox())!;
  notes["b.boxes"] = { opening: ob, frame: fb };
  expect(overlap(ob, fb)).toBe(false);
  // Nothing of ours over the simulation: its centre is the frame.
  const centre = await page.evaluate(([x, y]) => (document.elementFromPoint(x!, y!) as HTMLElement | null)?.dataset?.testid ?? null, [fb.x + fb.width / 2, fb.y + fb.height / 2]);
  expect(centre).toBe("sim-frame");
  await start.click();
  await expect(opening).toHaveCount(0);
  const entries = await openingOf(page);
  expect(entries.map((e) => e.phase)).toEqual(["shown", "dismissed"]);
  expect(entries[0]).toMatchObject({ openingId: "flood-opening", form: "beside", rung: "a1p7" });
  expect(await page.evaluate(() => document.querySelector('[data-testid="surface"]')!.hasAttribute("data-opening"))).toBe(false);
  expect(errors).toEqual([]);
});

test("(c) switch off on both first pages (and on, on a page that is not a first page): no opening element, nothing written", async ({ page }) => {
  test.setTimeout(3 * LOAD_MS);
  for (const url of ["/?engine=causal", "/?sim=flooding-model&page=a1p7", "/?page=a2p4&opening=modal"]) {
    await bootTo(page, url, ["record"]);
    // Every feature is mounted in the same task as the record's handle; give the page a moment anyway.
    await page.waitForTimeout(3_000);
    expect(await page.locator('[data-testid="opening"]').count(), url).toBe(0);
    // No dialog of the opening's. (After the merge of plan 005 on 2026-12-04, an `engine=causal` page holds the
    // replay viewer's own closed <dialog data-testid="replay-viewer">; that one is not the opening's.)
    expect(await page.locator('dialog:not([data-testid="replay-viewer"])').count(), url).toBe(0);
    expect(await page.locator("dialog[open]").count(), url).toBe(0);
    expect(await openingOf(page), url).toEqual([]);
    expect(await page.evaluate(() => (window as any).__hazbot.opening), url).toBeUndefined();
    notes[`c.${url}`] = await page.evaluate(() => (window as any).__hazbot.openingRefused ?? null);
  }
});

test("(d) flood, form A: both questions answered and dismissed: two answer entries before any run, nothing of ours left over the simulation", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  await bootTo(page, "/?sim=flooding-model&page=a1p7&opening=modal", ["record", "opening"]);
  const dialog = page.getByTestId("opening");
  await expect(dialog).toBeVisible({ timeout: LOAD_MS });
  notes["d.clipEndedOrFailedFirst"] = await toTheQuestions(page);
  await page.getByLabel("What do you know about floods and what causes them?").fill("Lots of rain and rivers overflowing.");
  await page.getByLabel("What are some things you wonder about or would like to know about floods?").fill("How do levees work?");
  await page.getByRole("button", { name: "Start Exploring" }).click();
  await expect(dialog).toHaveCount(0);
  const entries = await openingOf(page);
  expect(entries.map((e) => e.phase)).toEqual(["shown", "answer", "answer", "dismissed"]);
  expect(entries.filter((e) => e.phase === "answer").map((e) => [e.questionId, e.text])).toEqual([
    ["know", "Lots of rain and rivers overflowing."],
    ["wonder", "How do levees work?"],
  ]);
  expect(await runStarts(page)).toEqual([]);
  const fb = (await page.locator(SIM).boundingBox())!;
  const centre = await page.evaluate(([x, y]) => (document.elementFromPoint(x!, y!) as HTMLElement | null)?.dataset?.testid ?? null, [fb.x + fb.width / 2, fb.y + fb.height / 2]);
  expect(centre).toBe("sim-frame");
});

// Plan 028 FIN (docs/completion/028-FIN.md): Evolution Readiness's opening on a1p3, form A. The questions screen holds
// the real unit's three questions in the two answer boxes (contracts EVO_OPENING: the first in "know", the other two
// sharing "wonder"); the credits panel lists four sources and no DoD line (dodFootage false). Screenshots of both are
// saved to docs/completion/028-FIN-shots/ for a reader to look at.
test("(e) evolution readiness a1p3, form A: three real questions in two boxes; four credits, no DoD line", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  const shots = new URL("../../../docs/completion/028-FIN-shots/", import.meta.url);
  await bootTo(page, "/?sim=evolution-readiness&page=a1p3&opening=modal", ["record", "opening"]);
  const dialog = page.getByTestId("opening");
  await expect(dialog).toBeVisible({ timeout: LOAD_MS });
  await expect(page.getByTestId("opening-video")).toHaveAttribute("src", "/opening/evo-opening.mp4");
  notes["e.clipEndedOrFailedFirst"] = await toTheQuestions(page);
  await expect(page.getByLabel("Where did all life come from?")).toBeVisible();
  await expect(page.getByLabel("Why have some plants and animals died while others survived? Why are there so many different forms of life?")).toBeVisible();
  await page.screenshot({ path: new URL("opening-evo-questions.png", shots).pathname });
  const credits = page.getByTestId("opening-credits");
  await credits.locator("summary").click();
  await expect(credits.locator("li")).toHaveCount(4);
  await expect(credits).not.toContainText("Department of Defense");
  notes["e.credits"] = await credits.innerText();
  await credits.scrollIntoViewIfNeeded();
  await page.screenshot({ path: new URL("opening-evo-credits.png", shots).pathname });
  await page.getByRole("button", { name: "Start Exploring" }).click();
  await expect(dialog).toHaveCount(0);
  expect((await openingOf(page)).map((e) => e.phase)).toEqual(["shown", "dismissed"]);
});
