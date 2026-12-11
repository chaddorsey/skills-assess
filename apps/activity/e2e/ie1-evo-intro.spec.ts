// Plan 030 EP (docs/completion/030-EP.md; the owner's round-4 answers BR4-E-mechanism = port, BR4-E-reader = fund,
// BR4-E-scope = confirm, BR4-E-IE-* = candidate; docs/pedagogy/review/answers-2026-12-11-evo-round-4/responses.json):
// the intro sequence on Evolution Readiness, in a browser, with intro=1 (in flood's and evo's defaults profiles since plan 030 EA; intro=0 turns it off).
//  - a1p3: run 1 -> the runs point at Play; run 2 planted in boxes 1-3 -> the save point at "Save this run"; the save ->
//    the intro triad IE-1 (ST-E-001 / 002 / 004) on three siblings' signs; the pick opens the card; the student agrees
//    citing the saved run; the next Start sends the siblings away (R4-card-over-signs).
//    Plan 030 EA (the owner's round-5 EP-scope-per-page = once, "one per activity (a1p4 would then pose nothing after
//    a1p3)"): then, in the same browser, a1p4: a run closes and no intro row is decided there.
//  - a1p4, fresh (no intro triad of activity a1 put up yet): the same to the intro triad (IE-2 or IE-3).
//  - a1p3 without intro=1: nothing of the sequence.
// Every test is held to 5 minutes; every wait is bounded. With HAZBOT_IE1_WRITE=1 (and only then) the records of
// the two intro walks are written to fixtures/evolution-readiness/intro-ep-<page>.json (real recorded runs for the
// per-box reader tests, sims/evolution-readiness/facts/boxes-recorded.test.ts); without it the committed recordings
// are left as they are (plan 030 EA: before, every run rewrote them). Pictures to docs/completion/030-EP-shots/.
// Plan 030 ER2 (the owner's round-5 R5-covered = fix; EA saw two signs still overlap): with the three intro signs up on
// a1p3 and a1p4, the three boards overlap no other board and no control of the model's frame; pictures of them to
// docs/completion/030-ER2-shots/.
import { mkdirSync, writeFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/evolution-readiness/";
const TEST_MS = 300_000;
const LOAD_MS = 90_000;
const STEP_MS = 10_000;
const SHOTS = new URL("../../../docs/completion/030-EP-shots/", import.meta.url);
const ER2_SHOTS = new URL("../../../docs/completion/030-ER2-shots/", import.meta.url);
const FIXTURES = new URL("../../../fixtures/evolution-readiness/", import.meta.url);
const IE1 = ["ST-E-001", "ST-E-002", "ST-E-004"];
const A1P4_ROWS = [["ST-E-005", "ST-E-006", "ST-E-007"], ["ST-E-001", "ST-E-005", "ST-E-008"]];
// The five boxes' centres as fractions of the field (docs/completion/022-ER4.md: y 60-105, 155-200, 245-295, 340-390,
// 430-470 of 520; x 95-540 of 580): light 10, 8, 6, 4, 2.
const BOX_Y = [0.158, 0.34, 0.52, 0.7, 0.866];

const note = (label: string, v: unknown) => console.log(`EVO-EP ${label} ${JSON.stringify(v)}`);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const decisions = async (page: Page): Promise<string[]> =>
  ((await page.evaluate(() => (window as any).__hazbot.floodChooser?.decisions?.() ?? [])) as any[]).map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const showSigns = async (page: Page): Promise<string[][]> =>
  (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").map((e) => e.action.signs.map((s: any) => s.idea));
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(name, SHOTS).pathname });
};
const frame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH));
  if (!f) throw new Error("evo frame not found");
  return f;
};
const tick = (f: Frame): Promise<number> => f.evaluate(() => (window as any).hazbotRun?.current?.().tick ?? 0);
const running = (f: Frame): Promise<boolean> => f.evaluate(() => Boolean((window as any).model?.env?._isRunning));

async function dismiss(page: Page, f: Frame): Promise<void> {
  for (let i = 0; i < 3; i++) {
    const ok = f.locator(".message-box .button").first();
    if ((await ok.count()) === 0 || !(await ok.isVisible().catch(() => false))) return;
    await ok.click({ timeout: STEP_MS }).catch(() => undefined);
  }
}
async function press(page: Page, testid: string): Promise<void> {
  await dismiss(page, frame(page));
  await page.frameLocator(SIM).locator(`[data-testid="${testid}"]`).first().click({ timeout: STEP_MS });
}
// Plants one seed of the packet `add` in each box index of `boxes` (a real click on the field).
async function plant(page: Page, add: string, boxes: number[], fx = 0.45): Promise<void> {
  await press(page, add);
  const f = frame(page);
  const frameBox = (await page.locator(SIM).boundingBox({ timeout: STEP_MS }))!;
  for (const b of boxes) {
    const p = await f.evaluate(([x, y]) => {
      const env = (window as any).model.env;
      const r = env.getView().view.getBoundingClientRect();
      const s = r.width / env.width;
      return { x: r.x + x * env.width * s, y: r.y + y * env.height * s };
    }, [fx, BOX_Y[b]!] as const);
    await page.mouse.click(frameBox.x + p.x, frameBox.y + p.y);
  }
}
// Play to `to` ticks, then Pause (bounded).
async function runTo(page: Page, to: number): Promise<number> {
  const f = frame(page);
  const before = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ModelStarted").length;
  await press(page, "play");
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ModelStarted").length, { timeout: STEP_MS }).toBe(before + 1);
  const start = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ModelStarted").at(-1)!.seq as number;
  await expect.poll(() => tick(f), { timeout: 90_000, intervals: [250] }).toBeGreaterThanOrEqual(to);
  await dismiss(page, f);
  if (await running(f)) await press(page, "pause");
  await expect.poll(() => running(f), { timeout: STEP_MS }).toBe(false);
  return start;
}
async function ready(page: Page, p: string, intro = true): Promise<void> {
  // Plan 030 EA (named edit; was `""` for intro off): intro is in evo's defaults profile now, so off names intro=0.
  await page.goto(`/?sim=evolution-readiness&page=${p}&defaults=on&opening=0${intro ? "&intro=1" : "&intro=0"}`, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="play"]')).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  const deck = page.getByTestId("context");
  if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
    await page.getByTestId("context-start").click({ timeout: STEP_MS });
    await expect(deck).toHaveCount(0, { timeout: STEP_MS });
  }
}
// Plan 030 ER2: the three boards (__hazbot.family.boards(), viewport px) overlap neither each other nor any control of the
// model's frame (its visible buttons and inputs that carry a data-testid, by Playwright's page-coordinate boxes).
type Box = { x: number; y: number; w: number; h: number };
const meet = (p: Box, q: Box): boolean => Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x) > 0 && Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y) > 0;
async function signsClear(page: Page, name: string): Promise<void> {
  await page.waitForFunction(() => ((window as any).__hazbot.family?.boards?.() ?? []).filter((b: unknown) => b !== null).length === 3, undefined, { timeout: 30_000 });
  const boards = ((await page.evaluate(() => (window as any).__hazbot.family.boards())) as (Box | null)[]).filter((b): b is Box => b !== null);
  const ids: string[] = await frame(page).evaluate(() =>
    [...document.querySelectorAll("[data-testid]")]
      .filter((e) => {
        const r = (e as HTMLElement).getBoundingClientRect();
        const control = e.tagName === "BUTTON" || e.tagName === "INPUT" || e.tagName === "SELECT" || e.classList.contains("button");
        return control && r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden";
      })
      .map((e) => e.getAttribute("data-testid")!),
  );
  const controls: { id: string; box: Box }[] = [];
  for (const id of [...new Set(ids)]) {
    const b = await page.frameLocator(SIM).locator(`[data-testid="${id}"]`).first().boundingBox({ timeout: STEP_MS }).catch(() => null);
    if (b) controls.push({ id, box: { x: b.x, y: b.y, w: b.width, h: b.height } });
  }
  const pairs = boards.flatMap((p, i) => boards.slice(i + 1).flatMap((q, k) => (meet(p, q) ? [[i, i + 1 + k]] : [])));
  const covered = controls.filter((c) => boards.some((b) => meet(b, c.box))).map((c) => c.id);
  note(`${name} boards`, boards.map((b) => [Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h)]));
  note(`${name} controls`, controls.map((c) => [c.id, Math.round(c.box.x), Math.round(c.box.y), Math.round(c.box.w), Math.round(c.box.h)]));
  mkdirSync(ER2_SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(`${name}.png`, ER2_SHOTS).pathname });
  expect(pairs).toEqual([]);
  expect(covered).toEqual([]);
}
const WRITE = process.env.HAZBOT_IE1_WRITE === "1";
const writeFixture = async (page: Page, p: string) => {
  if (!WRITE) return;
  mkdirSync(FIXTURES, { recursive: true });
  writeFileSync(new URL(`intro-ep-${p}.json`, FIXTURES), JSON.stringify({ about: `Plan 030 EP: the record of e2e/ie1-evo-intro.spec.ts on ${p} (intro=1), real recorded runs with per-box places; read by sims/evolution-readiness/facts/boxes-recorded.test.ts.`, page: p, entries: await record(page) }, null, 1) + "\n");
};

test.use({ viewport: { width: 1440, height: 900 } });

test("EP a1p3 (intro=1): runs point, save point, intro triad IE-1, the pick and the answer, the siblings leave at the next Start", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await ready(page, "a1p3");
  note("refused", await page.evaluate(() => Object.fromEntries(Object.entries((window as any).__hazbot).filter(([k]) => /Refused$/.test(k)))));
  expect(await page.evaluate(() => (window as any).__hazbot.introRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.intro?.rows ?? null)).toEqual(["IE-1", "IE-2", "IE-3"]);

  // Run 1: one seed in box 1, a short run (young plants). The runs point at Play.
  await plant(page, "add-seeds", [0]);
  const run1 = await runTo(page, 20);
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-intro-runs:\d+ (delivered|suppressed)/.test(d)), { timeout: 60_000, intervals: [1000] }).toBe(true);
  note("run 1 decisions", (await decisions(page)).filter((d) => d.startsWith("R-")));
  note("run 1 points", (await record(page)).filter((e) => e.seq > run1 && e.kind === "action-dispatched" && e.action.type === "pointAt").map((e) => e.action.target.id));
  await shot(page, "e01-a1p3-runs-point.png");

  // Run 2: after Reset, seeds in boxes 1, 2 and 3, played until they are grown. The save point.
  await press(page, "reset");
  await plant(page, "add-seeds", [0, 1, 2]);
  await plant(page, "add-seeds", [0, 1, 2], 0.65);
  const run2 = await runTo(page, 140);
  const places = (await record(page)).filter((e) => e.kind === "student-event" && e.seq >= run2 && e.data?.state?.places).map((e) => ({ seq: e.seq, name: e.name, cells: e.data.state.places.cells }));
  note("run 2 places", places);
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-intro-save:\d+ delivered/.test(d)), { timeout: 60_000, intervals: [1000] }).toBe(true);
  await page.waitForTimeout(1500);
  await shot(page, "e02-a1p3-save-point.png");

  // The save; the intro triad IE-1 at the quiet moment, chosen by the saved run.
  const save = page.getByTestId("saved-runs-save-run");
  await expect(save).toBeEnabled({ timeout: STEP_MS });
  await save.click({ timeout: STEP_MS });
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "saved" && e.startedSeq === run2), { timeout: 30_000 }).toBe(true);
  const saved = (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === run2)!;
  await expect.poll(() => showSigns(page), { timeout: 90_000, intervals: [1000] }).toEqual([IE1]);
  const support = (await record(page)).find((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))!;
  note("intro support", support);
  expect(support.decisionKey).toBe(`intro:IE-1:${saved.item}`);
  expect((await decisions(page)).filter((d) => /^R-er-(card|revisit):/.test(d))).toEqual([]);
  await page.waitForTimeout(2500);
  await shot(page, "e03-a1p3-intro-signs.png");
  await signsClear(page, "l01-a1p3-intro-signs-clear");

  // The pick of the target's sign opens its card; agree citing the saved run.
  const pick = IE1.indexOf(support.target);
  await page.waitForFunction((i) => !!(window as any).__hazbot.family?.hitAreas?.()?.[i], pick, { timeout: 30_000 });
  const centre = await page.evaluate((i) => {
    const r = (window as any).__hazbot.family.hitAreas()[i];
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }, pick);
  await page.mouse.click(centre.x, centre.y);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible({ timeout: 30_000 });
  await card.getByTestId("statement-agree").click({ timeout: STEP_MS });
  const picker = card.getByTestId("statement-run");
  if (await picker.isVisible().catch(() => false)) {
    const options = await picker.locator("option").evaluateAll((os) => os.map((o) => [(o as HTMLOptionElement).value, o.textContent ?? ""]));
    note("run picker options", options);
    await picker.selectOption(options.filter(([v]) => v !== "").at(-1)![0]!);
    await card.getByTestId("statement-use-run").click({ timeout: STEP_MS });
  }
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "statement" && e.statementId === support.target && e.response === "agree"), { timeout: 30_000 }).toBe(true);
  const skip = card.getByTestId("statement-why-skip");
  if (await skip.isVisible().catch(() => false)) await skip.click({ timeout: STEP_MS });
  await page.waitForTimeout(1500);
  await shot(page, "e04-a1p3-card-answered.png");

  // The next Start sends the intro triad's siblings away (R4-card-over-signs = wait, on evo too).
  await press(page, "reset");
  await plant(page, "add-seeds", [0]);
  const run3 = await runTo(page, 10);
  await expect.poll(async () => (await record(page)).filter((e) => e.seq > run3 && e.kind === "action-dispatched" && e.action.type === "familyLeave").length, { timeout: 30_000 }).toBe(1);
  note("decisions", (await decisions(page)).filter((d) => d.startsWith("R-")));
  await page.waitForTimeout(2000);
  await shot(page, "e05-a1p3-after-leave.png");
  await writeFixture(page, "a1p3");

  // Once per activity (EA): a1p4 in the same browser poses nothing after a1p3's IE-1.
  await ready(page, "a1p4");
  const from = ((await record(page)).at(-1)?.seq as number | undefined) ?? 0;
  await plant(page, "add-seeds-1", [0]);
  await runTo(page, 20);
  await page.waitForTimeout(25_000);
  const after = await decisions(page);
  note("a1p4 after a1p3 decisions", after.filter((d) => d.startsWith("R-")));
  const pages = [...new Set((await record(page)).map((e) => e.rung))];
  note("a1p4 after a1p3 record pages", pages);
  expect(pages).toContain("a1p3");
  // Only decisions raised on a1p4 (their key's seq after the load); a1p3's, if the record carries them, are older.
  expect(after.filter((d) => /^R-intro-/.test(d) && Number(/:(\d+)/.exec(d)?.[1] ?? 0) > from)).toEqual([]);
  await shot(page, "e08-a1p4-after-a1p3-nothing.png");
  expect(errors).toEqual([]);
});

test("EP a1p4 (intro=1): its own intro triad (IE-2 or IE-3) after two runs and a save", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await ready(page, "a1p4");
  expect(await page.evaluate(() => (window as any).__hazbot.introRefused ?? null)).toBeNull();
  // Run 1: one seed of each packet in box 1 (light 10), short.
  await plant(page, "add-seeds-1", [0]);
  await runTo(page, 20);
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-intro-runs:\d+ (delivered|suppressed)/.test(d)), { timeout: 60_000, intervals: [1000] }).toBe(true);
  // Run 2: leaf size 1 in box 1, size 5 in box 3, size 9 in boxes 5 and 1: each flowers in its own box, size 9 dies in box 1.
  await press(page, "reset");
  await plant(page, "add-seeds-1", [0]);
  await plant(page, "add-seeds-2", [2]);
  await plant(page, "add-seeds-3", [4, 0]);
  const run2 = await runTo(page, 140);
  note("run 2 places", (await record(page)).filter((e) => e.kind === "student-event" && e.seq >= run2 && e.data?.state?.places).map((e) => ({ seq: e.seq, name: e.name, cells: e.data.state.places.cells })));
  await expect.poll(async () => (await decisions(page)).some((d) => /^R-intro-save:\d+ delivered/.test(d)), { timeout: 60_000, intervals: [1000] }).toBe(true);
  await page.getByTestId("saved-runs-save-run").click({ timeout: STEP_MS });
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "saved" && e.startedSeq === run2), { timeout: 30_000 }).toBe(true);
  await expect.poll(async () => (await showSigns(page)).length, { timeout: 90_000, intervals: [1000] }).toBe(1);
  const shown = (await showSigns(page))[0]!;
  note("a1p4 signs", shown);
  expect(A1P4_ROWS).toContainEqual(shown);
  note("decisions", (await decisions(page)).filter((d) => d.startsWith("R-")));
  await page.waitForTimeout(2500);
  await shot(page, "e06-a1p4-intro-signs.png");
  await signsClear(page, "l02-a1p4-intro-signs-clear");
  await writeFixture(page, "a1p4");
});

test("EP a1p3 with intro=0: nothing of the intro sequence", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await ready(page, "a1p3", false);
  expect(await page.evaluate(() => (window as any).__hazbot.intro ?? null)).toBeNull();
  await plant(page, "add-seeds", [0]);
  await runTo(page, 20);
  await press(page, "reset");
  await plant(page, "add-seeds", [0, 1, 2]);
  const run2 = await runTo(page, 140);
  await page.waitForTimeout(25_000);
  await page.getByTestId("saved-runs-save-run").click({ timeout: STEP_MS });
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "saved" && e.startedSeq === run2), { timeout: 30_000 }).toBe(true);
  await page.waitForTimeout(25_000);
  const ds = await decisions(page);
  note("intro off decisions", ds.filter((d) => d.startsWith("R-")));
  expect(ds.filter((d) => d.startsWith("R-intro"))).toEqual([]);
  expect((await showSigns(page)).filter((s) => JSON.stringify(s) === JSON.stringify(IE1))).toEqual([]);
  expect((await record(page)).filter((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))).toEqual([]);
  await shot(page, "e07-a1p3-intro-off.png");
});
