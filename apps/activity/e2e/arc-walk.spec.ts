// Plan 030, Part C (docs/plans/2026-12-10-030-intro-triads-investigation.md C3; docs/completion/030-C.md): the arc's two
// wordless points with intro=1, in a browser, on flood's own pages. The jsdom twin, src/features/arc-walk.test.ts, walks
// all five pages on one record.
//
// Plan 030 BR (docs/completion/030-BR.md), REWRITTEN after its first browser run hung for 2 h 21 min (queue run br1,
// killed by the coordinator). Why it could hang: the old single test walked five pages with `test.setTimeout(LOAD_MS * 5
// + RUN_MS * 7 + 600_000)` (about 4.4 hours) and moved on with `page-change-next`'s `click()`, which has NO timeout of its
// own (playwright.config.ts sets no actionTimeout). On a1p7 "Next page" stays DISABLED until the posed statement is
// answered ("Answer the statement above before going on.", seen in the br1 it1 pictures), so the click waited for an
// enabled button for the whole test timeout; nothing was logged because no ARC-BR line comes before page 3. Now:
//  - each page is its own test, at most 5 minutes (`test.setTimeout(300_000)`); the stages are counted on the page list,
//    so a page's stage does not need the earlier pages' record (page 1's intro triad is it1-intro-triad.spec.ts);
//  - every click, poll and wait carries its own bound (STEP_MS, RUN_POLL_MS); there is no loop without a fixed count;
//  - the early author trigger on a3p4 (two unprompted adaptations) is left to the jsdom walk.
// BR, after the follow-up run br2 (named edit, NOT yet run): the rain slider's middle mark reads "Med", not "Medium" (br2:
// both a4p5 tests timed out finding /^Medium$/; the pictures show "Light Med Heavy"). Page 3 failed in br2 for a reason
// the spec cannot fix: in four Heavy/Long runs on a2p6 no statement card was posed, so there was nothing to answer and
// no adapt point (docs/completion/030-BR.md).
// BR2: pictures to docs/completion/030-BR2-shots/.
// BR4 (named edit; the owner's BR3-adapt-cmm "count", docs/completion/030-BR4.md): on a2p6 run 2's moment of ST-F-010
// (a misconception) opens a "Change my mind" session in place of its card (030-BR3.md). The walk now answers that session
// the way a student would: it saves the run, attaches it, sends, and closes. The session then writes ONE disagree citing
// that run, which is the adapt rule's first answer. Run 4's moment brings ST-F-010's card back (R-revisit, after the
// revisit spacing), the walk agrees citing run 4, and the point at "Test this" follows. The wait for a card or a session
// after each run is 30 s (the quiet interval is 20 s after the run's end). Pictures to docs/completion/030-BR4-shots/.
// EP (named edit; the owner's round-4 R4-adapt-why = retry: the point at "Test this" that falls due while the card's
// "Why?" box is open is HELD and made when "Why?" closes, features/arc.ts): page 3 no longer skips "Why?" at once after
// run 4's answer. It leaves "Why?" open, waits for R-adapt to be decided "delivered" (held), checks that no point at "Test
// this" was made while "Why?" is open, takes a picture, then skips "Why?" and expects the point. Runs 1-3 skip "Why?" as
// before. Pictures to docs/completion/030-EP-shots/.
import { mkdirSync } from "node:fs";
import type { FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 90_000;
const STEP_MS = 10_000;
const RUN_POLL_MS = 75_000;
const SHOTS = new URL("../../../docs/completion/030-EP-shots/", import.meta.url);
// Plan 030 EA (named edit; was `""` for arc off): intro is in flood's defaults profile now, so off names intro=0.
const url = (p: string, intro = true) => `/?sim=flooding-model&page=${p}&defaults=on${intro ? "&intro=1" : "&intro=0"}`;
const note = (label: string, v: unknown) => console.log(`ARC-BR ${label} ${JSON.stringify(v)}`);

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target?.[p];
    const fnv = target?.[path.at(-1)!];
    return typeof fnv === "function" ? fnv(...(a as unknown[])) : null;
  }, [fn, args] as const) as Promise<T>;
const record = async (page: Page): Promise<any[]> => (await h<any[]>(page, "record")) ?? [];
const events = async (page: Page, name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const decisions = async (page: Page): Promise<string[]> => ((await h<any[]>(page, "floodChooser.decisions")) ?? []).map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const pointsSince = async (page: Page, seq: number): Promise<string[]> =>
  (await record(page)).filter((e) => e.seq > seq && e.kind === "action-dispatched" && e.action.type === "pointAt").map((e) => e.action.target.id);
const lastSeq = async (page: Page): Promise<number> => (await record(page)).at(-1)?.seq ?? 0;

async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: STEP_MS });
  const b = (await l.boundingBox({ timeout: STEP_MS }))!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox({ timeout: STEP_MS }))!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox({ timeout: STEP_MS }))!;
  await clickAsStudent(page, mark.x + mark.width / 2, rail.y + rail.height / 2);
}
async function pickStorm(page: Page, sim: FrameLocator, word: string): Promise<void> {
  await clickCentre(page, sim.locator('[data-testid="rain-duration-select"]'));
  await clickCentre(page, sim.getByRole("option", { name: word, exact: true }));
  await expect(sim.getByRole("option")).toHaveCount(0, { timeout: STEP_MS });
  await expect(sim.locator(".MuiBackdrop-root, .MuiPopover-root, .MuiMenu-root")).toHaveCount(0, { timeout: STEP_MS });
}
async function runToEnd(page: Page, sim: FrameLocator, rain: string, storm: string, water?: string): Promise<any> {
  if ((await events(page, "SimulationStarted")).length > 0) await clickCentre(page, sim.locator('[data-testid="restart-button"]'));
  await slideTo(page, sim, "rain-intensity", rain);
  if (water !== undefined) await slideTo(page, sim, "starting-water-level", water);
  await pickStorm(page, sim, storm);
  const before = (await events(page, "SimulationStarted")).length;
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(async () => (await events(page, "SimulationStarted")).length, { timeout: STEP_MS * 3 }).toBe(before + 1);
  const start = (await events(page, "SimulationStarted")).at(-1)!;
  await expect.poll(async () => (await events(page, "SimulationEnded")).some((e) => e.seq > start.seq && e.data?.reason === "ByItself"), { timeout: RUN_POLL_MS, intervals: [1000] }).toBe(true);
  return start;
}
async function ready(page: Page, to: string, intro = true): Promise<FrameLocator> {
  await page.goto(url(to, intro), { timeout: LOAD_MS });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  const deck = page.getByTestId("context");
  if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
    await page.getByTestId("context-start").click({ timeout: STEP_MS });
    await expect(deck).toHaveCount(0, { timeout: STEP_MS });
  }
  return sim;
}
// Answer the card on screen Agree; cite the latest run when the card offers its run picker (bounded throughout).
async function agreeOnCard(page: Page, keepWhy = false): Promise<string> {
  const card = page.getByTestId("statement-card");
  const agree = card.getByTestId("statement-agree");
  if (!(await agree.isVisible().catch(() => false)) || !(await agree.isEnabled().catch(() => false))) return "no card to answer";
  const id = (await record(page)).filter((e) => e.kind === "statement" && e.response === null).at(-1)?.statementId ?? null;
  await agree.click({ timeout: STEP_MS });
  const picker = card.getByTestId("statement-run");
  if (await picker.isVisible().catch(() => false)) {
    const values = await picker.locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter((v) => v !== ""));
    await picker.selectOption(values.at(-1)!, { timeout: STEP_MS });
    await card.getByTestId("statement-use-run").click({ timeout: STEP_MS });
    // BR4 (named edit; br4a: R-adapt was raised after run 4's answer but REFUSED, because the card's "Test this" is
    // hidden while its "Why?" box is open, features/statement.ts syncTest): the student skips "Why?", as a student moving
    // on would, so the card is back to its answered state with "Test this" shown when the point falls due.
    // EP: with `keepWhy`, "Why?" is left open (the caller closes it).
    const skip = card.getByTestId("statement-why-skip");
    if (await skip.isVisible().catch(() => false)) {
      if (keepWhy) return `agreed ${id}, cited run ${values.at(-1)}, Why? left open`;
      await skip.click({ timeout: STEP_MS });
      return `agreed ${id}, cited run ${values.at(-1)}, skipped Why?`;
    }
    return `agreed ${id}, cited run ${values.at(-1)}`;
  }
  return `agreed ${id}, no picker`;
}

test.use({ viewport: { width: 1440, height: 900 } });

test("arc page 3 (a2p6, stage 2): an answered statement shown again and re-answered -> the point at a visible \"Test this\"", async ({ page }) => {
  test.setTimeout(TEST_MS);
  mkdirSync(SHOTS, { recursive: true });
  const sim = await ready(page, "a2p6");
  expect(await page.evaluate(() => (window as any).__hazbot.arc?.stages ?? null)).toEqual({ introPages: 2, adaptUntilPage: 4 });
  const enter = await lastSeq(page);
  // BR2 (named edit; was four Heavy/Long runs at the page's water level, which br2 and br3 showed bring no card): a2p6's
  // statements compare starting water levels (src/features/arc-a2p6-reach.test.ts), so the runs alternate Low and High
  // water. At most five runs (a fixed count): after each, answer the card on screen, until the point comes (jsdom: the
  // card after run 2, the point after run 4's answer).
  // BR3 (named edit; the gate found by e2e/br3-a2p6-gates.spec.ts, docs/completion/030-BR3.md): a card is due only after
  // the quiet interval, 20 s after the student's last act (D4 quietMs; the run's end counts as one). BR2's walk waited
  // 12 s and then pressed Restart, so every card stayed pending. Now, after each run, it waits up to 35 s for the card,
  // answers it, and after run 4 (jsdom: the point follows run 4's answer) waits up to 30 s (the answer is an act too) for the point at "Test this".
  const waters = ["Low", "High", "Low", "High"];
  const agreeShown = async () => {
    const agree = page.getByTestId("statement-card").getByTestId("statement-agree");
    return (await agree.isVisible().catch(() => false)) && (await agree.isEnabled().catch(() => false));
  };
  const sessionShown = async () => page.getByTestId("cmm-panel").isVisible().catch(() => false);
  // BR4: answer an open "Change my mind" session citing the run just made: save it, attach it, Send, Close (bounded).
  const answerSession = async (): Promise<string> => {
    const save = page.getByTestId("saved-runs-save-run");
    const savedBefore = (await record(page)).filter((e) => e.kind === "saved").length;
    await clickCentre(page, save);
    await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: STEP_MS }).toBe(savedBefore + 1);
    const item = (await record(page)).filter((e) => e.kind === "saved").at(-1)!.item as string;
    await page.getByTestId("cmm-attach-open").click({ timeout: STEP_MS });
    await page.locator(`[data-testid="cmm-picker-check"][data-item="${item}"]`).check({ timeout: STEP_MS });
    await page.getByTestId("cmm-picker-attach").click({ timeout: STEP_MS });
    await page.getByTestId("cmm-send").click({ timeout: STEP_MS });
    await page.screenshot({ path: new URL("09-cmm-session-answered.png", SHOTS).pathname });
    // The rule responder answers a run with another move (reconsider or not-yet), so the panel is still up; Close ends it.
    const close = page.getByTestId("cmm-close");
    if (await close.isVisible().catch(() => false)) await close.click({ timeout: STEP_MS });
    await expect(page.getByTestId("cmm-panel")).toHaveCount(0, { timeout: 30_000 });
    const answer = (await record(page)).filter((e) => e.kind === "statement" && e.response !== null).at(-1);
    return `session ${answer?.statementId ?? "none"} ${answer?.response ?? ""} citing ${JSON.stringify(answer?.evidence ?? [])}`;
  };
  for (let k = 0; k < waters.length; k++) {
    if ((await pointsSince(page, enter)).includes("page:test-this")) break;
    await runToEnd(page, sim, "Heavy", "Long", waters[k]);
    await expect.poll(async () => (await agreeShown()) || (await sessionShown()), { timeout: 30_000, intervals: [1000] }).toBe(true).catch(() => undefined);
    note(`run ${k + 1}: answer`, (await sessionShown()) ? await answerSession() : await agreeOnCard(page, k >= 3));
    // EP (R4-adapt-why = retry): with "Why?" open, R-adapt is decided "delivered" (held) and no point is made; once
    // "Why?" is skipped, the point at "Test this" follows.
    const skipWhy = page.getByTestId("statement-card").getByTestId("statement-why-skip");
    if (k >= 3 && (await skipWhy.isVisible().catch(() => false))) {
      await expect.poll(async () => (await decisions(page)).some((d) => /^R-adapt:\d+ delivered/.test(d)), { timeout: 30_000, intervals: [1000] }).toBe(true).catch(() => undefined);
      const heldPoints = await pointsSince(page, enter);
      note(`run ${k + 1}: while Why? is open`, { adapt: (await decisions(page)).filter((d) => d.startsWith("R-adapt")), points: heldPoints, carried: await page.evaluate(() => (window as any).__hazbot.arc?.carried?.() ?? null) });
      expect(heldPoints).not.toContain("page:test-this");
      await page.screenshot({ path: new URL("10a-adapt-held-why-open.png", SHOTS).pathname });
      await skipWhy.click({ timeout: STEP_MS });
    }
    if (k >= 3) await expect.poll(async () => pointsSince(page, enter), { timeout: 30_000, intervals: [1000] }).toContain("page:test-this").catch(() => undefined);
    note(`run ${k + 1}: decisions`, (await decisions(page)).filter((d) => /^R-(card|revisit|adapt|triad|intro|prove)/.test(d)));
    note(`run ${k + 1}: points`, await pointsSince(page, enter));
  }
  await page.screenshot({ path: new URL("10-adapt-page3-end.png", SHOTS).pathname });
  // BR2 diagnosis (br2a: the browser decided nothing at all on a2p6, where jsdom decides the card): the page's own state.
  note("page 3 diag", await page.evaluate(() => {
    const w = (window as any).__hazbot;
    const rec = (w.record?.() ?? []) as any[];
    const facts = w.flood?.facts?.() ?? null;
    return {
      refused: Object.keys(w).filter((k) => /Refused$/.test(k)).map((k) => `${k}: ${w[k]}`),
      chooser: w.floodChooser ? { reader: w.floodChooser.reader, status: w.floodChooser.status?.(), decisions: (w.floodChooser.decisions?.() ?? []).map((d: any) => `${d.decisionKey} ${d.outcome} ${d.why ?? ""}`) } : null,
      kinds: rec.reduce((m: Record<string, number>, e) => ((m[e.kind] = (m[e.kind] ?? 0) + 1), m), {}),
      timeCourses: rec.filter((e) => e.kind === "time-course").map((e) => ({ rung: e.rung, endedSeq: e.endedSeq, sim: e.sim })),
      started: rec.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => ({ rung: e.rung, data: e.data })),
      timeCourseLog: w.flood?.timeCourseLog?.() ?? null,
      seenEnough: facts?.seenEnough ? { moments: facts.seenEnough.moments?.length, reads: (facts.seenEnough.reads ?? []).map((r: any) => ({ startedSeq: r.startedSeq, conditions: r.conditions })) } : null,
      search: location.search,
    };
  }));
  await expect.poll(async () => pointsSince(page, enter), { timeout: 20_000, intervals: [1000] }).toContain("page:test-this");
  expect((await decisions(page)).filter((d) => d.startsWith("R-intro"))).toEqual([]);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: new URL("10-adapt-point.png", SHOTS).pathname });
  await expect(page.getByTestId("statement-test")).toBeVisible({ timeout: STEP_MS });
});

test("arc page 5 (a4p5, stage 3): a dry run with nothing written -> the point at a visible words box", async ({ page }) => {
  test.setTimeout(TEST_MS);
  mkdirSync(SHOTS, { recursive: true });
  const sim = await ready(page, "a4p5");
  const enter = await lastSeq(page);
  await runToEnd(page, sim, "Med", "Short");
  await expect.poll(async () => pointsSince(page, enter), { timeout: 60_000, intervals: [1000] }).toContain("page:words");
  note("a4p5 decisions", (await decisions(page)).filter((d) => /^R-/.test(d)));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: new URL("12-author-point.png", SHOTS).pathname });
  await expect(page.getByTestId("flood-words")).toBeVisible({ timeout: STEP_MS });
});

// With intro off, a dry run on a4p5 (a stage-3 page) brings no point at the words box and no arc decision.
test("arc off: a4p5 with intro=0, a dry run: no R-author, no point at the words box", async ({ page }) => {
  test.setTimeout(TEST_MS);
  mkdirSync(SHOTS, { recursive: true });
  const sim = await ready(page, "a4p5", false);
  expect(await page.evaluate(() => (window as any).__hazbot.arc ?? null)).toBeNull();
  const enter = await lastSeq(page);
  await runToEnd(page, sim, "Med", "Short");
  await page.waitForTimeout(20_000);
  expect((await decisions(page)).filter((d) => /^R-(adapt|author):/.test(d))).toEqual([]);
  expect(await pointsSince(page, enter)).not.toContain("page:words");
  await page.screenshot({ path: new URL("13-arc-off-a4p5.png", SHOTS).pathname });
});
