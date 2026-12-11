// Plan 029, Part C (docs/plans/2026-12-10-029-intro-triads-investigation.md C3; docs/completion/029-C.md): the arc across
// flood's first five model pages with intro=1, in a browser. WRITTEN, NOT RUN (no browser in the Part C round; the jsdom
// twin, src/features/arc-walk.test.ts, passes). A later browser unit runs it and records the result; until then nothing
// here is verified. Assumptions, each to be checked by that run:
//  - defaults=on gives flood's profile (notebook=1, attach=1, starters=1, nextpage=1 ...); intro=1 is added by the URL
//    only (it is in no profile). The record persists across a "Next page" navigation (features/page-change.ts F6b).
//  - The statement card's answer path: `statement-agree`, then the run picker `statement-run` (a select of completed
//    runs; the latest is chosen by its value) and `statement-use-run` to cite it (the names are features/statement.ts's
//    test ids; the exact sequence is an assumption from the ids, not from a run).
//  - "Test this" (`statement-test`) is shown on the answered card (features/claim-test.ts, mounted with the claim cards);
//    its press opens `claim-test-card` with `claim-test-text` and `claim-test-save`.
//  - The run helpers are the intro spec's (it1-intro-triad.spec.ts), copied.
// The walk: page 1 (a1p7) the intro triad IF-5 after two Long runs and a save; page 2 (a2p1) one run; page 3 (a2p6)
// nothing of the intro sequence, and after an answered statement is shown again by a later run and re-answered, the
// wordless point at "Test this" (page:test-this); the student adapts it, then two more answered statements unprompted;
// page 4 (a3p4) a dry run (the early trigger) -> the point at the words box (page:words); page 5 (a4p5) the same by page.
// Plan 029 BR (docs/completion/029-BR.md), the FIRST browser run of this spec: pictures go to docs/completion/029-BR-shots/
// (was 029-C-shots/, never written); at each point the spec also asserts that its control is VISIBLE ("Test this", the
// words box) and logs the record's points and decisions (`ARC-BR` lines); page 3 answers the card after each run until
// the adapt point comes (at most four runs; was exactly two, an assumption); an intro-off case is added. Edits for what
// the run showed are named where they are made.
import { mkdirSync } from "node:fs";
import type { FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 600_000;
const RUN_MS = 1_800_000;
const IF5 = ["ST-FI-001", "ST-FI-003", "ST-F-009"];
const SHOTS = new URL("../../../docs/completion/029-BR-shots/", import.meta.url);
const note = (label: string, v: unknown) => console.log(`ARC-BR ${label} ${JSON.stringify(v)}`);
const url = (p: string) => `/?sim=flooding-model&page=${p}&defaults=on&intro=1`;

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target?.[p];
    const fnv = target?.[path.at(-1)!];
    return typeof fnv === "function" ? fnv(...(a as unknown[])) : null;
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const events = async (page: Page, name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const decisions = async (page: Page): Promise<string[]> => ((await h<any[]>(page, "floodChooser.decisions")) ?? []).map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const pointsSince = async (page: Page, seq: number): Promise<string[]> =>
  (await record(page)).filter((e) => e.seq > seq && e.kind === "action-dispatched" && e.action.type === "pointAt").map((e) => e.action.target.id);
const showSigns = async (page: Page): Promise<string[][]> =>
  (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").map((e) => e.action.signs.map((s: any) => s.idea));
const lastSeq = async (page: Page): Promise<number> => (await record(page)).at(-1)!.seq;

async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: 30_000 });
  const b = (await l.boundingBox())!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await clickAsStudent(page, mark.x + mark.width / 2, rail.y + rail.height / 2);
}
async function pickStorm(page: Page, sim: FrameLocator, word: string): Promise<void> {
  await clickCentre(page, sim.locator('[data-testid="rain-duration-select"]'));
  await clickCentre(page, sim.getByRole("option", { name: word, exact: true }));
  await expect(sim.getByRole("option")).toHaveCount(0);
}
async function runToEnd(page: Page, sim: FrameLocator, rain: string, storm: string): Promise<any> {
  if ((await events(page, "SimulationStarted")).length > 0) await clickCentre(page, sim.locator('[data-testid="restart-button"]'));
  await slideTo(page, sim, "rain-intensity", rain);
  await pickStorm(page, sim, storm);
  const before = (await events(page, "SimulationStarted")).length;
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(async () => (await events(page, "SimulationStarted")).length, { timeout: 60_000 }).toBe(before + 1);
  const start = (await events(page, "SimulationStarted")).at(-1)!;
  await expect.poll(async () => (await events(page, "SimulationEnded")).some((e) => e.seq > start.seq && e.data?.reason === "ByItself"), { timeout: RUN_MS, intervals: [2000] }).toBe(true);
  return start;
}
async function ready(page: Page): Promise<FrameLocator> {
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  const deck = page.getByTestId("context");
  if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
    await page.getByTestId("context-start").click();
    await expect(deck).toHaveCount(0);
  }
  return sim;
}
async function nextPage(page: Page, to: string): Promise<FrameLocator> {
  const next = page.getByTestId("page-change-next");
  if (await next.isVisible().catch(() => false)) await next.click();
  else await page.goto(url(to));
  await page.waitForURL(new RegExp(`page=${to}`), { timeout: LOAD_MS });
  return ready(page);
}
// Answer the card on screen Agree, citing the latest completed run (assumed sequence, see the header).
async function agreeCitingLatest(page: Page): Promise<void> {
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible({ timeout: 120_000 });
  await card.getByTestId("statement-agree").click();
  const picker = card.getByTestId("statement-run");
  const values = await picker.locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter((v) => v !== ""));
  await picker.selectOption(values.at(-1)!);
  await card.getByTestId("statement-use-run").click();
}
async function adaptOnCard(page: Page, words: string): Promise<void> {
  await page.getByTestId("statement-test").click();
  await page.getByTestId("claim-test-text").fill(words);
  await page.getByTestId("claim-test-save").click();
}

test.use({ viewport: { width: 1440, height: 900 } });

test("arc: page 1 intro triad; page 3 the adapt point; page 4 the early author point; page 5 the author point", async ({ page }) => {
  test.setTimeout(LOAD_MS * 5 + RUN_MS * 7 + 600_000);
  mkdirSync(SHOTS, { recursive: true });
  // ---- Page 1, a1p7: two Long storms, a save, the intro triad.
  await page.goto(url("a1p7"));
  let sim = await ready(page);
  expect(await page.evaluate(() => (window as any).__hazbot.arc?.stages ?? null)).toEqual({ introPages: 2, adaptUntilPage: 4 });
  await runToEnd(page, sim, "Heavy", "Long");
  const run2 = await runToEnd(page, sim, "Heavy", "Long");
  await clickCentre(page, page.getByTestId("saved-runs-save-run"));
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "saved" && e.startedSeq === run2.seq), { timeout: 60_000 }).toBe(true);
  await expect.poll(() => showSigns(page), { timeout: 120_000, intervals: [1000] }).toEqual([IF5]);

  // ---- Page 2, a2p1: one run; no arc point.
  sim = await nextPage(page, "a2p1");
  await runToEnd(page, sim, "Heavy", "Medium");
  await page.waitForTimeout(30_000);
  expect((await decisions(page)).filter((d) => /^R-(adapt|author):/.test(d))).toEqual([]);

  // ---- Page 3, a2p6: an answered statement shown again by a later run and re-answered -> the point at "Test this".
  // BR: after each run, answer the card on screen (if its Agree is enabled), up to four runs, until the point comes.
  sim = await nextPage(page, "a2p6");
  const enter3 = await lastSeq(page);
  for (let k = 0; k < 4 && !(await pointsSince(page, enter3)).includes("page:test-this"); k++) {
    await runToEnd(page, sim, "Heavy", "Long");
    await page.waitForTimeout(8_000);
    const agree = page.getByTestId("statement-card").getByTestId("statement-agree");
    if ((await agree.isVisible().catch(() => false)) && (await agree.isEnabled().catch(() => false))) await agreeCitingLatest(page);
    await page.waitForTimeout(8_000);
    note(`page 3 after run ${k + 1}: decisions`, (await decisions(page)).filter((d) => /^R-(card|revisit|adapt|triad|intro)/.test(d)));
    note(`page 3 after run ${k + 1}: points`, await pointsSince(page, enter3));
  }
  await expect.poll(async () => pointsSince(page, enter3), { timeout: 120_000, intervals: [1000] }).toContain("page:test-this");
  expect((await decisions(page)).filter((d) => d.startsWith("R-intro") && Number(/^[^:]+:(\d+)/.exec(d)![1]) > enter3)).toEqual([]);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: new URL("10-adapt-point.png", SHOTS).pathname });
  await expect(page.getByTestId("statement-test")).toBeVisible();
  await adaptOnCard(page, "Water spreads over the low land beside the river.");
  // Two more statements answered and adapted with no point (unprompted): the cards of a third run, if posed.
  for (let k = 0; k < 2; k++) {
    await runToEnd(page, sim, "Heavy", k === 0 ? "Short" : "Medium");
    if (await page.getByTestId("statement-card").isVisible().catch(() => false)) {
      await agreeCitingLatest(page);
      await adaptOnCard(page, `My own words, number ${k + 2}.`);
    }
  }

  // ---- Page 4, a3p4: a dry run (medium rain, Short storm) -> the early author point at the words box.
  sim = await nextPage(page, "a3p4");
  const enter4 = await lastSeq(page);
  await runToEnd(page, sim, "Medium", "Short");
  await expect.poll(async () => pointsSince(page, enter4), { timeout: 120_000, intervals: [1000] }).toContain("page:words");
  await page.waitForTimeout(1500);
  await page.screenshot({ path: new URL("11-author-point-early.png", SHOTS).pathname });
  await expect(page.getByTestId("flood-words")).toBeVisible();

  // ---- Page 5, a4p5: the author point by page.
  sim = await nextPage(page, "a4p5");
  const enter5 = await lastSeq(page);
  await runToEnd(page, sim, "Medium", "Short");
  await expect.poll(async () => pointsSince(page, enter5), { timeout: 120_000, intervals: [1000] }).toContain("page:words");
  await page.waitForTimeout(1500);
  await page.screenshot({ path: new URL("12-author-point.png", SHOTS).pathname });
  await expect(page.getByTestId("flood-words")).toBeVisible();
});

// BR: with intro off, a dry run on a4p5 (a stage-3 page) brings no point at the words box and no arc decision.
test("arc off: a4p5 without intro=1, a dry run: no R-author, no point at the words box", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 120_000);
  mkdirSync(SHOTS, { recursive: true });
  await page.goto(`/?sim=flooding-model&page=a4p5&defaults=on`);
  const sim = await ready(page);
  expect(await page.evaluate(() => (window as any).__hazbot.arc ?? null)).toBeNull();
  const enter = await lastSeq(page).catch(() => 0);
  await runToEnd(page, sim, "Medium", "Short");
  await page.waitForTimeout(30_000);
  expect((await decisions(page)).filter((d) => /^R-(adapt|author):/.test(d))).toEqual([]);
  expect(await pointsSince(page, enter)).not.toContain("page:words");
  await page.screenshot({ path: new URL("13-arc-off-a4p5.png", SHOTS).pathname });
});
