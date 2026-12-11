// Plan 030, units U7 and U8 (docs/plans/2026-12-10-030-intro-triads-investigation.md B3, B4; docs/completion/030-U1-U8.md):
// the intro sequence on flood's first model page, a1p7, in a browser. WRITTEN, NOT RUN (no browser slot in round 1 or
// round 2; the jsdom twin, src/features/intro-sequence-walk.test.ts, passes). A later browser unit runs it and records
// the result; until then nothing here is verified, and the option label "Short" of the storm-length menu and the
// timings below are assumptions taken from cg2-route8.spec.ts.
//
// Plan 030 round 2 (docs/completion/030-R2.md), updated by reasoning, not run:
//  - IF-1, IF-2 and IF-3 are WITHDRAWN (not achievable, rule IT13; IF-2 and IF-3 also past the intro scope), and the
//    search found NO achievable row among the approved statements on a1p7 or a2p1, so flood's K18 member is empty and
//    intro=1 is REFUSED on flood. The first test pins that refusal (it can pass today).
//  - The walk is kept as test.fixme: it needs an approved, achievable a1p7 row, which needs an owner decision
//    (docs/completion/030-R2-rows.json: R2-Q1, lifting G3's short-storm hold on ST-F-009 and ST-F-032, would make the
//    near row ST-F-002 / ST-F-009 / ST-F-032 achievable at a1p7's own run; or new statements). ROW below is that near
//    row, as the walk would read it; under it, ONE run (a1p7's run: heavy, LONG storm, medium water) shows all three,
//    so the walk's two runs are both long storms. Replace ROW by the row the owner approves and remove .fixme.
//  - The scope: a page past the first two model pages (a2p6 here, flood's third) shows nothing of the sequence even
//    with intro=1 (pinned in jsdom by src/engine/external/flood-intro-r2.test.ts, "on page 3 and later ...").
// Plan 030 round 3 (docs/completion/030-R3.md), updated by reasoning, not run:
//  - The owner's R2-Q1 lifted G3's short-storm hold on ST-F-009 and ST-F-032 and asked for the near row: it is authored
//    as IF-4 (PROPOSED, so shown with drafts=1), the real row of the generated table. intro=1 is no longer refused on
//    flood; the round-2 refusal cases are replaced by "mounted, with IF-4" (a1p7) and "mounted, nothing fires past the
//    scope" (a2p6). The walk is no longer fixme: two Long storms on a1p7 (the page's own run), ROW = IF-4.
// Plan 030 round 4 (docs/completion/030-R4.md Part 3), updated by reasoning, not run:
//  - IF-4 is WITHDRAWN (the owner: "still a pretty weak triad"). The rows are IF-5, IF-6, IF-7 (a1p7) and IF-8 (a2p1),
//    all PROPOSED; ROW is the top-ranked, IF-5 (ST-FI-001 / ST-FI-003 / ST-F-009: two intro-only statements approved by
//    the owner as Q2-M1 and Q2-G1, and ST-F-009 under its intro-only condition). The selection's target is ST-FI-001,
//    the first true sign the saved Long-storm run settles, so the pick is sign 1 (index 0), and the card opens on it.
// Plan 030 BR (docs/completion/030-BR.md), the FIRST browser run of this spec: pictures now go to
// docs/completion/030-BR-shots/ (was 030-IT1-shots/, never written), one per moment a teacher would see; the walk waits
// for each point to be DELIVERED before its picture (was: the save made at once, so the save point was only ever
// suppressed); the card is answered citing the saved run; an intro-off case and an evo refusal case are added. Edits
// for what the run showed are named where they are made.
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
// BR (named edit; were 600_000 and 1_800_000): a flood page loads in seconds and a run ends in about 25 s (br1), so the
// bounds are 2 minutes each and no test can sit for hours.
const LOAD_MS = 120_000;
const RUN_MS = 120_000;
// BR4 (named edit; were LOAD_MS + 60 s, LOAD_MS + RUN_MS + 120 s, LOAD_MS + 3 RUN_MS + 300 s = 13 min, LOAD_MS + 2 RUN_MS
// + 120 s): every test is held to a hard 5 minutes, the limit for any browser test on this machine (an arc-walk that
// hung for over two hours blocked every session's queue; 030-BR.md). br3b ran all five tests in 5.5 min together.
const TEST_MS = 300_000;
// Round 4: flood's top-ranked row IF-5; APPROVED by the owner ("Owner's answers on round 4"), so drafts=1 is not needed.
// BR (named edit, after the merge of main 500903c8): the a1p7 URLs carry opening=0, since plan 028 OG shows the opening
// by default on a family's first activity page with the profile on (docs/completion/028-OG.md), as ec-defaults does.
// BR (named edit; was "kept: harmless" and every URL with &drafts=1): drafts=1 is in no profile, so a student's page has
// none; the URLs now carry none, so the run shows the student's page. (In br1, with drafts=1, a "Change my mind" session,
// plan 024, opened beside the intro triad; its words are all approved, so drafts=1 is not known to be the cause.)
const ROW = { id: "IF-5", signs: ["ST-FI-001", "ST-FI-003", "ST-F-009"], pick: 0, target: "ST-FI-001" };
const ROWS = ["IF-5", "IF-6", "IF-7", "IF-8"];
// BR2 (named edit; was 030-BR-shots/, kept as BR's record): this unit's pictures.
// BR4 (named edit; was 030-BR3-shots/, kept as BR3's record): this unit's pictures.
// EP: pictures to docs/completion/030-EP-shots/.
const SHOTS = new URL("../../../docs/completion/030-EP-shots/", import.meta.url);
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(name, SHOTS).pathname });
};
const pointsSince = async (page: Page, seq: number): Promise<string[]> =>
  (await record(page)).filter((e) => e.seq > seq && e.kind === "action-dispatched" && e.action.type === "pointAt").map((e) => e.action.target.id);
const actionsSince = async (page: Page, seq: number): Promise<string[]> =>
  (await record(page)).filter((e) => e.seq > seq && e.kind === "action-dispatched").map((e) => `${e.action.type}${e.action.target?.id ? ` ${e.action.target.id}` : ""}${e.action.text ? ` "${e.action.text}"` : ""}`);
const note = (label: string, v: unknown) => console.log(`IT1-BR ${label} ${JSON.stringify(v)}`);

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
const showSigns = async (page: Page): Promise<string[][]> =>
  (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").map((e) => e.action.signs.map((s: any) => s.idea));
const floodFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH));
  if (!f) throw new Error("flood frame not found");
  return f;
};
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
  await expect(sim.locator(".MuiBackdrop-root, .MuiPopover-root, .MuiMenu-root")).toHaveCount(0, { timeout: 10_000 });
}
// A whole run to its natural end; its start entry.
async function runToEnd(page: Page, sim: FrameLocator, storm: string): Promise<any> {
  const restart = sim.locator('[data-testid="restart-button"]');
  if ((await events(page, "SimulationStarted")).length > 0) await clickCentre(page, restart);
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(page, sim, storm);
  const before = (await events(page, "SimulationStarted")).length;
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(async () => (await events(page, "SimulationStarted")).length, { timeout: 60_000 }).toBe(before + 1);
  const start = (await events(page, "SimulationStarted")).at(-1)!;
  await expect.poll(async () => (await events(page, "SimulationEnded")).some((e) => e.seq > start.seq && e.data?.reason === "ByItself"), { timeout: RUN_MS, intervals: [2000] }).toBe(true);
  return start;
}

test.use({ viewport: { width: 1440, height: 900 } });

// Round 3: IF-4 is authored, so intro=1 (with drafts=1) mounts on flood; on a2p6, past the two-page scope, nothing of the
// sequence is decided after a run (pinned in jsdom by src/engine/external/flood-intro-r2.test.ts, "on page 3 and later").
test("it1 a1p7: intro=1 mounts with flood's rows (IF-5 first)", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.goto("/?sim=flooding-model&page=a1p7&defaults=on&opening=0&intro=1");
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  expect(await page.evaluate(() => (window as any).__hazbot.introRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.intro?.rows ?? null)).toEqual(ROWS);
});

test("it1 a2p6: past the intro scope, a run decides nothing of the sequence", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.goto("/?sim=flooding-model&page=a2p6&defaults=on&intro=1");
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  // BR (named edit): a2p6 opens with its context deck (data-deck "flood-a2p6-card"), a modal that took every pointer
  // event in br1 (the storm menu's click timed out); dismissed as the walk below does.
  const deck = page.getByTestId("context");
  if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
    await page.getByTestId("context-start").click({ timeout: 10_000 });
    await expect(deck).toHaveCount(0);
  }
  await runToEnd(page, sim, "Long");
  await page.waitForTimeout(30_000);
  expect((await decisions(page)).filter((d) => d.startsWith("R-intro"))).toEqual([]);
});

test("it1 a1p7: runs, the save point, a save, then ONE intro triad chosen by the saved run (IF-5, two Long storms)", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=flooding-model&page=a1p7&defaults=on&opening=0&intro=1");
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  const deck = page.getByTestId("context");
  if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
    await page.getByTestId("context-start").click();
    await expect(deck).toHaveCount(0);
  }
  expect(await page.evaluate(() => (window as any).__hazbot.introRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.intro?.rows ?? null)).toEqual(ROWS);

  // 1. Run 1 (long storm): R-intro-runs is decided (delivered, or suppressed by the run's budget). BR: when delivered,
  // the picture of Hazbot's point (at Start, or at the prescribed setting after a dry run).
  const run1 = await runToEnd(page, sim, "Long");
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-intro-runs:\d+ (delivered|suppressed)/.test(d)), { timeout: 120_000, intervals: [1000] }).toBe(true);
  note("after run 1 decisions", (await decisions(page)).filter((d) => d.startsWith("R-")));
  note("after run 1 points", await pointsSince(page, run1.seq));
  await page.waitForTimeout(2500);
  await shot(page, "01-run1-point.png");

  // 2. Run 2 (a1p7's run again, a long storm; it shows ST-FI-001 and ST-FI-003, the row's true signs): R-intro-save raised,
  // pointing at page:save-run. BR: wait for it to be DELIVERED, with saving still possible, and take its picture.
  const run2 = await runToEnd(page, sim, "Long");
  const save = page.getByTestId("saved-runs-save-run");
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-intro-save:\d+ delivered/.test(d)), { timeout: 120_000, intervals: [500] }).toBe(true);
  await expect(save).toBeEnabled();
  await page.waitForTimeout(2000);
  note("save point: points since run 2", await pointsSince(page, run2.seq));
  note("save point: save button box", await save.boundingBox());
  // BR2 (BR-save-point-aim): the point rings the button (a `.pulse-ring` around it, as the tour's page points do).
  const ring = page.locator(".pulse-ring").first();
  await expect(ring).toBeVisible({ timeout: 10_000 });
  const rb = (await ring.boundingBox())!;
  const sb = (await save.boundingBox())!;
  note("save point: ring box", rb);
  expect(rb.x <= sb.x && rb.y <= sb.y && rb.x + rb.width >= sb.x + sb.width && rb.y + rb.height >= sb.y + sb.height).toBe(true);
  await shot(page, "02-save-point.png");
  // 3. The student saves run 2.
  await clickCentre(page, save);
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "saved" && e.startedSeq === run2.seq), { timeout: 60_000 }).toBe(true);
  const saved = (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === run2.seq)!;

  // 4. The quiet moment: ONE showSigns with the row's ideas; its support names the saved item.
  await expect.poll(() => showSigns(page), { timeout: 120_000, intervals: [1000] }).toEqual([ROW.signs]);
  const support = (await record(page)).find((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))!;
  expect(support.decisionKey).toBe(`intro:${ROW.id}:${saved.item}`);
  await page.waitForTimeout(2500);
  // BR: the signs' fit as the page laid them out (family.ts signLayouts: px, cols, rows, overflow), ST-FI-001 included.
  const layouts = await page.evaluate(() => (window as any).__hazbot.family.signLayouts?.() ?? null);
  note("sign layouts", layouts);
  // BR2 (the owner: BR-cmm-clash yes; ordinary cards wait): with the intro triad up and not answered, no ordinary card
  // and no counterclaim was decided on the page, no "Change my mind" panel is open, and no statement card is shown.
  expect((await decisions(page)).filter((d) => /^R-(card|revisit|triad|prove):/.test(d))).toEqual([]);
  await expect(page.locator(".cmm-panel:not([hidden])")).toHaveCount(0);
  await expect(page.getByTestId("statement-card")).toBeHidden();
  await shot(page, "03-intro-signs.png");
  const simBox = await page.locator(SIM).boundingBox();
  if (simBox) await page.screenshot({ path: new URL("03b-intro-signs-sim.png", SHOTS).pathname, clip: simBox });
  expect(layouts === null ? [] : (layouts as any[]).filter((l) => l !== null && (l.overflow || l.px < 14))).toEqual([]);

  // The pick of the row's target (ST-FI-001, sign 1, an intro-only statement) opens its card; nothing judges the reply.
  await page.waitForFunction((i) => !!(window as any).__hazbot.family.hitAreas()?.[i], ROW.pick, { timeout: 120_000 });
  const centre = await page.evaluate((i) => {
    const r = (window as any).__hazbot.family.hitAreas()[i];
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }, ROW.pick);
  await page.mouse.click(centre.x, centre.y);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(1000);
  await shot(page, "04-intro-card.png");
  expect((await record(page)).filter((e) => e.kind === "statement" && e.response === null).at(-1)).toMatchObject({ statementId: ROW.target, supportSeq: support.seq });

  // 5. BR: the student agrees and cites the saved run (run 2) through the card's run picker; nothing judges the answer.
  await card.getByTestId("statement-agree").click();
  const picker = card.getByTestId("statement-run");
  await expect(picker).toBeVisible({ timeout: 30_000 });
  const options = await picker.locator("option").evaluateAll((os) => os.map((o) => [(o as HTMLOptionElement).value, o.textContent ?? ""]));
  note("run picker options", options);
  await picker.selectOption(options.filter(([v]) => v !== "").at(-1)![0]!);
  await card.getByTestId("statement-use-run").click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.statementId === ROW.target && e.response === "agree").length, { timeout: 30_000 }).toBeGreaterThan(0);
  const answer = (await record(page)).filter((e) => e.kind === "statement" && e.statementId === ROW.target && e.response === "agree").at(-1)!;
  note("answer entry", answer);
  await page.waitForTimeout(15_000);
  note("actions after the answer", await actionsSince(page, answer.seq));
  await shot(page, "05-intro-card-answered.png");
  // BR2: the intro triad answered, the prior paradigm resumes: the next run's ordinary card is decided.
  const run3 = await runToEnd(page, sim, "Long");
  await expect.poll(async () => (await decisions(page)).filter((d) => /^R-card:(\d+) /.test(d) && Number(/^R-card:(\d+)/.exec(d)![1]) > run3.seq), { timeout: 90_000, intervals: [1000] }).not.toEqual([]);
  note("after run 3 decisions", (await decisions(page)).filter((d) => d.startsWith("R-")));
  // EP (the owner's round-4 R4-card-over-signs = wait): the intro triad's siblings were sent away at run 3's Start
  // (ONE familyLeave after it), so run 3's ordinary card comes with no intro sign on screen.
  const leaves = (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "familyLeave" && e.seq > run3.seq);
  note("familyLeave after run 3's Start", leaves.map((e) => ({ seq: e.seq, siblings: e.action.siblings })));
  expect(leaves.length).toBe(1);
  await page.waitForTimeout(1500);
  await shot(page, "07-after-answer-run3.png");
  expect(errors).toEqual([]);
});

// BR: with intro off none of the sequence happens on a1p7: after two Long runs no R-intro decision, no point at the save
// button, no intro signs. Plan 030 EA (named edit; was the URL with no intro switch): intro is in flood's profile now, so
// off names intro=0.
test("it1 a1p7 with intro off: two runs, nothing of the intro sequence", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.goto("/?sim=flooding-model&page=a1p7&defaults=on&opening=0&intro=0");
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  const deck = page.getByTestId("context");
  if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
    await page.getByTestId("context-start").click();
    await expect(deck).toHaveCount(0);
  }
  expect(await page.evaluate(() => (window as any).__hazbot.intro ?? null)).toBeNull();
  await runToEnd(page, sim, "Long");
  await runToEnd(page, sim, "Long");
  await page.waitForTimeout(30_000);
  expect((await decisions(page)).filter((d) => d.startsWith("R-intro"))).toEqual([]);
  expect(await pointsSince(page, 0)).not.toContain("page:save-run");
  expect((await showSigns(page)).filter((s) => s.some((id) => id.startsWith("ST-FI-")))).toEqual([]);
  await shot(page, "06-intro-off-a1p7.png");
});

// BR: Evolution Readiness (on its real curriculum since the merge of main) had no intro rows, so intro=1 was refused.
// EP (named edit; was "intro=1 is refused with a stated reason", matching /has no intro triads \(K18\)/): the owner's
// round-4 BR4-E-mechanism = port gives evo its intro rows (IE-1 to IE-3, CANDIDATE); intro=1 now mounts there, nothing is
// refused. The evo walk itself is e2e/ie1-evo-intro.spec.ts.
test("it1 evo a1p3: intro=1 mounts with evo's candidate rows (plan 030 EP)", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.goto("/?sim=evolution-readiness&page=a1p3&defaults=on&opening=0&intro=1");
  await page.waitForFunction(() => Array.isArray((window as any).__hazbot?.intro?.rows), undefined, { timeout: LOAD_MS, polling: 1000 });
  expect(await page.evaluate(() => (window as any).__hazbot.intro.rows)).toEqual(["IE-1", "IE-2", "IE-3"]);
  expect(await page.evaluate(() => (window as any).__hazbot.introRefused ?? null)).toBeNull();
});
