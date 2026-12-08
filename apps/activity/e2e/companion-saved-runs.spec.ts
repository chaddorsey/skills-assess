// Plan 016, unit L6c (docs/plans/2026-12-05-016-feat-lab-water-model-linked-to-flood-explorer-plan.md, 6b.3 L6,
// "Amended 2026-12-07 by the orchestrator after L6's bail-out"): the shelf on the companion page takes one source per
// frame; a Lab run is saved there with `frame: "lab"`, its card built by the Lab member, and Replayed through the Lab
// frame's run hook.
//
// On `page=open&open=1&companion=lab:a2p5&drafts=1` (companion.spec.ts's switches) with `statements=1&facts=1` added:
// they put our column, and so the shelf, on the flood page (main.ts: the shelf mounts only once our column is there;
// both are in flood's defaults profile). The student: starts and pauses the flood run and saves it; presses the Lab
// tab, starts and pauses the Lab model (advanced by its own animator step while paused, as lab-saved-runs.spec.ts
// does), and saves it; replays the Lab span to its last tick ("exact"). The statement card's mount is read, and its run
// choices are logged (L6c (b) is reported, not built: docs/completion/016-L6c.md).
//
// The spec plays the student only. Every wait is bounded; the test's timeout is 5 minutes.
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LAB = '[data-testid="companion-frame"]';
const TAB = (id: string) => `[data-testid="companion-tab"][data-tab="${id}"]`;
const FLOOD_PATH = "/sim/flooding-model/index.html";
const URL = "/?sim=flooding-model&page=open&open=1&companion=lab:a2p5&drafts=1&statements=1&facts=1";
const TEST_MS = 300_000;
const LOAD_MS = 150_000;
const STEP_MS = 60_000;
const SEEK_MS = 120_000;
const LAB_TICKS = 150;
const T0 = Date.now();
const step = (name: string): void => console.log(`L6C-STEP ${Math.round((Date.now() - T0) / 1000)}s ${name}`);

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const named = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const savedRuns = (page: Page, fn: string): Promise<any> => page.evaluate((f) => (window as any).__hazbot.savedRuns[f](), fn);
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FLOOD_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const labModel = (page: Page): Frame | undefined =>
  page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html") && f.parentFrame()?.url().includes("replayMode") !== true).at(-1);

async function pressIn(page: Page, frame: string, selector: string, name: string): Promise<any> {
  const before = (await named(page, name)).length;
  await page.frameLocator(frame).locator(selector).click({ timeout: 30_000 });
  await page.mouse.move(0, 0);
  await expect.poll(async () => (await named(page, name)).length, { timeout: STEP_MS, intervals: [250] }).toBe(before + 1);
  return (await named(page, name)).at(-1);
}

async function saveRun(page: Page, startedSeq: number): Promise<any> {
  await page.getByTestId("saved-runs-save-run").click({ timeout: 30_000 });
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === startedSeq) ?? null, { timeout: STEP_MS }).not.toBeNull();
  // The note prompt opens on the new card; the student skips it.
  await page.keyboard.press("Escape");
  return (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === startedSeq);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("the companion page's shelf: a flood run and a Lab run saved, both cards, the Lab's with frame lab, Replayed exact through the Lab's run hook", async ({ page }) => {
  test.setTimeout(TEST_MS);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL, { timeout: LOAD_MS });
  const floodStart = page.frameLocator(SIM).locator('[data-testid="start-stop-button"]');
  await expect(floodStart).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(floodStart).toBeEnabled({ timeout: LOAD_MS });
  await expect(page.locator(".saved-runs")).toBeVisible({ timeout: LOAD_MS });
  expect(await page.evaluate(() => typeof (window as any).__hazbot.statement)).toBe("object");
  step("booted");

  // The flood run: the student starts it, pauses it and saves it.
  const flood = await pressIn(page, SIM, '[data-testid="start-stop-button"]', "SimulationStarted");
  await page.waitForTimeout(1500);
  await pressIn(page, SIM, '[data-testid="start-stop-button"]', "SimulationStopped");
  const floodSaved = await saveRun(page, flood.seq);
  console.log("L6C-FLOOD-SAVED", JSON.stringify(floodSaved));
  expect(floodSaved.frame).toBeUndefined();
  step("flood saved");

  // The Lab tab: its frame becomes a source of the shelf; nothing of the flood run is offered while the Lab is shown.
  await page.locator(TAB("lab:a2p5")).click({ timeout: 30_000 });
  await expect(page.frameLocator(LAB).locator("#interactive")).toHaveAttribute("data-connected", "1", { timeout: LOAD_MS });
  await expect
    .poll(async () => (await labModel(page)?.evaluate(() => {
      const m = (window as any).APP;
      return Boolean(m && m.template && m.world && m.patches && m.patches.some((p: any) => p.type !== "sky"));
    })) ?? false, { timeout: LOAD_MS, intervals: [500] })
    .toBe(true);
  const sources = await savedRuns(page, "sources");
  console.log("L6C-SOURCES", JSON.stringify(sources));
  expect(sources.shown).toBe("lab:a2p5");
  expect(sources.sources.map((s: any) => [s.id, s.frame, s.sim, s.replay])).toEqual([
    [null, null, "flooding-model", true],
    ["lab:a2p5", "lab", "lab", true],
  ]);
  await expect(page.getByTestId("saved-runs-save-run")).toBeHidden();

  // The Lab run: started, paused, advanced by the model's own step while paused, saved.
  const lab = await pressIn(page, LAB, "#playback .play-pause", "StartedModel");
  await pressIn(page, LAB, "#playback .play-pause", "StoppedModel");
  expect(lab.frame).toBe("lab");
  for (;;) {
    const t = await labModel(page)!.evaluate((target) => {
      const m = (window as any).APP;
      const stop = performance.now() + 2000;
      while (m.anim.ticks < target && performance.now() < stop) m.anim.step();
      return m.anim.ticks as number;
    }, LAB_TICKS);
    if (t >= LAB_TICKS) break;
  }
  const labSaved = await saveRun(page, lab.seq);
  console.log("L6C-LAB-SAVED", JSON.stringify(labSaved));
  expect(labSaved).toMatchObject({ frame: "lab", itemKind: "run", page: "open", reproducible: true });
  step("lab saved");

  // Both cards, each built by its frame's member (the Lab's setup lines are its draft rows).
  const cards = page.getByTestId("saved-card");
  await expect(cards).toHaveCount(2, { timeout: STEP_MS });
  expect(await cards.evaluateAll((li) => li.map((x) => x.getAttribute("data-item")))).toEqual([labSaved.item, floodSaved.item]);
  const models = await savedRuns(page, "cards");
  console.log("L6C-CARDS", JSON.stringify(models));
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: each line ending " [draft]").
  expect(models[0].setup).toEqual(["Starting Water Level: Low", "Rain amount: 0.5"]);
  expect(models[1].setup.some((l: string) => l.startsWith("Rain amount"))).toBe(false);
  const savedEntries = (await record(page)).filter((e) => e.kind === "saved");
  expect(savedEntries.map((e) => e.frame ?? null)).toEqual([null, "lab"]);

  // The statement card is on the page; its run choices are logged (L6c (b) not built: the note says why).
  console.log("L6C-STATEMENT-RUNS", JSON.stringify(await page.evaluate(() => (window as any).__hazbot.statement.runs())));

  // Replay the Lab run through the Lab frame's run hook: to its last tick, exact.
  const card = page.locator(`[data-testid="saved-card"][data-item="${labSaved.item}"]`);
  if (!(await card.locator("details").evaluate((d) => (d as HTMLDetailsElement).open))) await card.locator("summary").click({ timeout: 30_000 });
  await expect(card.getByTestId("saved-card-replay")).toBeEnabled({ timeout: STEP_MS });
  await card.getByTestId("saved-card-replay").click({ timeout: 30_000 });
  await expect(page.getByTestId("replay-viewer")).toBeVisible({ timeout: 30_000 });
  await expect.poll(async () => (await savedRuns(page, "viewer")).phase, { timeout: LOAD_MS, intervals: [500] }).toBe("ready");
  const v = await savedRuns(page, "viewer");
  console.log("L6C-VIEWER", JSON.stringify(v));
  expect(v.item).toBe(labSaved.item);
  expect(v.lastTick).toBe(LAB_TICKS);
  expect(await page.getByTestId("replay-frame").getAttribute("src")).toMatch(/^\/sim\/lab\/index\.html\?interactive=water-table/);
  step("replay: seek to the end");
  await page.evaluate(async ([t, ms]) => {
    const dialog = document.querySelector('[data-testid="replay-viewer"]') as HTMLElement;
    const scrub = document.querySelector('[data-testid="replay-scrubber"]') as HTMLInputElement;
    scrub.value = String(t);
    scrub.dispatchEvent(new Event("input", { bubbles: true }));
    scrub.dispatchEvent(new Event("change", { bubbles: true }));
    const limit = performance.now() + (ms as number);
    await new Promise<void>((resolve, reject) => {
      const poll = (): void => {
        if (dialog.dataset.phase === "ready" && dialog.dataset.tick === String(t)) return resolve();
        if (dialog.dataset.phase === "failed") return reject(new Error("the replay failed"));
        if (performance.now() > limit) return reject(new Error("the seek did not settle"));
        setTimeout(poll, 20);
      };
      poll();
    });
  }, [LAB_TICKS, SEEK_MS] as const);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "replay" && e.op === "checked" && e.item === labSaved.item).length, { timeout: 30_000 }).toBeGreaterThanOrEqual(1);
  const checks = (await record(page)).filter((e) => e.kind === "replay" && e.op === "checked" && e.item === labSaved.item);
  console.log("L6C-CHECKS", JSON.stringify(checks));
  expect(checks.every((e) => e.result === "exact" && e.tick === LAB_TICKS)).toBe(true);
  await page.mouse.move(0, 0);
  await page.getByTestId("replay-close").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("replay-viewer")).toHaveCount(0);
  expect(errors).toEqual([]);
});

// Plan 016, unit L6c (b) (the owner, 2026-12-07: "yes on evidence as pointing to saved item ... and short draft label for
// Lab runs to differentiate, yes"; docs/completion/016-L6d.md). Added case: on the same page, a flood run and a Lab run
// are saved, the Lab run is completed (Reset: ReloadedModel closes the span as completed, OL6b), and the statement card
// lists the Lab item after flood's runs with its draft label; the student agrees citing it, and the record's answer
// holds `{kind: "item", item}`.
//
// The posing is SEEDED into the page's stored record before the page loads, because no flood statement can be posed on
// page `open` today: every approved flood statement's `pages` names a guided page, and posing on the open page waits for
// plan 019 F5 (`open-statements=1`, not built). The card restores an unanswered posing of this page from the record
// (statement.ts `restorablePosing`), exactly as after a reload. Everything after the load is the student's.
const ST_L6D = "ST-F-011";
test("L6c (b): the companion page's card cites a saved, completed Lab run as {kind: item}, labelled by its draft row", async ({ page }) => {
  test.setTimeout(TEST_MS);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { FLOOD_STATEMENTS } = await import("@hazbot/contracts");
  const words = FLOOD_STATEMENTS.find((s) => s.id === ST_L6D)!.words;
  await page.addInitScript(([w, id]) => {
    if (window !== window.top) return;
    const prefix = "hazbot.evidence.flooding-model.v1.";
    for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i)?.startsWith(prefix)) return;
    const at = Date.now();
    const put = (e: Record<string, unknown>) => localStorage.setItem(prefix + String(e.seq).padStart(10, "0"), JSON.stringify(e));
    put({ seq: 1, at, rung: null, kind: "session", sessionId: "l6d-seed", persisted: true, sim: "flooding-model" });
    put({ seq: 2, at, rung: "open", kind: "rung", enteredRung: "open" });
    put({ seq: 3, at, rung: "open", kind: "statement", statementId: id, presenter: "activity", words: w, response: null, supportSeq: null });
  }, [words, ST_L6D] as const);
  await page.goto(URL, { timeout: LOAD_MS });
  const floodStart = page.frameLocator(SIM).locator('[data-testid="start-stop-button"]');
  await expect(floodStart).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(floodStart).toBeEnabled({ timeout: LOAD_MS });
  await expect(page.locator(".saved-runs")).toBeVisible({ timeout: LOAD_MS });
  const card = page.getByTestId("statement-card");
  await expect(card).toHaveAttribute("data-statement", ST_L6D, { timeout: STEP_MS });
  await expect(card.getByTestId("statement-agree")).toBeDisabled();
  step("L6D booted, card restored");

  // A flood run, started, paused and saved (not completed: flood's picker lists completed runs only).
  const flood = await pressIn(page, SIM, '[data-testid="start-stop-button"]', "SimulationStarted");
  await page.waitForTimeout(1500);
  await pressIn(page, SIM, '[data-testid="start-stop-button"]', "SimulationStopped");
  const floodSaved = await saveRun(page, flood.seq);
  expect(floodSaved.frame).toBeUndefined();

  // A Lab run: started, paused, saved, then completed with Reset.
  await page.locator(TAB("lab:a2p5")).click({ timeout: 30_000 });
  await expect(page.frameLocator(LAB).locator("#interactive")).toHaveAttribute("data-connected", "1", { timeout: LOAD_MS });
  await expect
    .poll(async () => (await labModel(page)?.evaluate(() => {
      const m = (window as any).APP;
      return Boolean(m && m.template && m.world && m.patches && m.patches.some((p: any) => p.type !== "sky"));
    })) ?? false, { timeout: LOAD_MS, intervals: [500] })
    .toBe(true);
  const lab = await pressIn(page, LAB, "#playback .play-pause", "StartedModel");
  await pressIn(page, LAB, "#playback .play-pause", "StoppedModel");
  const labSaved = await saveRun(page, lab.seq);
  expect(labSaved).toMatchObject({ frame: "lab", itemKind: "run" });
  await expect(card.getByTestId("statement-agree")).toBeDisabled();
  await pressIn(page, LAB, "#playback .reset", "ReloadedModel");
  step("L6D lab saved and completed");

  // The choices: flood's (none completed), then the Lab item with its draft label.
  const runs = await page.evaluate(() => (window as any).__hazbot.statement.runs());
  console.log("L6D-STATEMENT-RUNS", JSON.stringify(runs));
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: "Water close-up, run 1 [draft]").
  expect(runs).toEqual([{ run: 1, label: "Water close-up, run 1", description: "", item: labSaved.item }]);
  await expect(card.getByTestId("statement-agree")).toBeEnabled({ timeout: STEP_MS });
  await card.getByTestId("statement-agree").click();
  const select = card.getByTestId("statement-run");
  await expect(select.locator(`option[value="item:${labSaved.item}"]`)).toHaveText("Water close-up, run 1"); // Unit M2 (was "Water close-up, run 1 [draft]").
  await select.selectOption(`item:${labSaved.item}`);
  await card.getByTestId("statement-use-run").click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response !== null).length, { timeout: STEP_MS }).toBe(1);
  const answer = (await record(page)).find((e) => e.kind === "statement" && e.response !== null);
  console.log("L6D-ANSWER", JSON.stringify(answer));
  expect(answer).toMatchObject({ statementId: ST_L6D, posedSeq: 3, response: "agree", evidence: [{ kind: "item", item: labSaved.item }], prediction: null, assistance: "prompted-content" });
  expect(errors).toEqual([]);
});
