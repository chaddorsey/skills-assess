// Plan 020, unit PW1 (docs/completion/020-PW1.md): the "Prove me wrong" card on flood a2p1, behind `prove=1`, posed by
// the situations table (row R-prove) with what situations=1 needs (claims, statements, facts, tiers), and `dispute=1`
// so the G9 button sits at the lower right beside it.
//
// The student (the test, clicking as a student's hand does) makes two runs, as the synthetic case "the trigger and the
// budget" in src/engine/external/flood-prove.test.ts does:
//  1. Heavy rain, a Long (3-day) storm, Start, and the run to its natural end; "Save this run". The end's read makes
//     seen-enough moments (ST-F-001, ST-F-042): the visit's one card goes to the left column 20 s later (not answered).
//  2. Heavy rain, a Short storm (one setting apart), Start, to its natural end. The end's read makes moments for the
//     counterclaims of a2p1 (ST-F-005 and/or ST-F-009): their R-cards find the card budget spent, and one counterclaim
//     goes in the "Prove me wrong" card 20 s after the end (never during the run).
// Then: the card is at the bottom right, clear of the dispute button; it arrives pulsing and the pulse is over after
// about 7 s (`getAnimations()` empty, the class gone); the simulation stays usable; Close collapses it to a tab and the
// tab opens it again; attaching the saved run, writing a reason and Save record one disagree citing the saved run, the
// reason and the support's uptake. A second test: without the switch there is no card, no tab, no style, no handle.
// A third: under reduced motion the arrival is a static highlight (no transform), over the same 7 s.
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 600_000;
const RUN_MS = 2 * 930_000;
const BASE = "/?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1&dispute=1";
const URL_ON = `${BASE}&prove=1`;
const SHOTS = new URL("../../../docs/completion/020-PW1-shots/", import.meta.url);
const A2P1_COUNTERCLAIMS = ["ST-F-005", "ST-F-006", "ST-F-009"];

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};

async function boot(page: Page, url: string) {
  await page.goto(url);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await expect(page.getByTestId("surface")).toHaveAttribute("data-statements", "flood");
  return sim;
}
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
  await sim.getByRole("option", { name: word, exact: true }).click({ timeout: 30_000 });
  await expect(sim.getByRole("option")).toHaveCount(0, { timeout: 10_000 });
  await expect(sim.locator(".MuiBackdrop-root, .MuiPopover-root, .MuiMenu-root")).toHaveCount(0, { timeout: 10_000 });
}
const count = async (page: Page, name: string): Promise<number> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;
async function pressStart(page: Page, sim: FrameLocator): Promise<void> {
  const before = await count(page, "SimulationStarted");
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(() => count(page, "SimulationStarted"), { timeout: 60_000, intervals: [200] }).toBe(before + 1);
}
const overlaps = (a: { x: number; y: number; width: number; height: number }, b: typeof a) => !(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y);

test.use({ viewport: { width: 1440, height: 900 } });

test("prove=1 on a2p1: after two runs a counterclaim comes up in the bottom-right card, clear of the dispute button; it pulses, then stops; it collapses and opens; a response with an attached saved run is recorded", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 900_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, URL_ON);
  expect(await h<string[]>(page, "prove.counterable")).toEqual(A2P1_COUNTERCLAIMS);
  await expect(page.getByTestId("prove-card")).toHaveCount(0);

  // Run 1: Heavy, Long, to its natural end; saved.
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(page, sim, "Long");
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays), { timeout: 60_000 }).toBe(3);
  await pressStart(page, sim);
  const t0 = Date.now();
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself"), { timeout: RUN_MS, intervals: [3000] }).toBe(true);
  console.log(`PW1-NOTES run 1 took ${Math.round((Date.now() - t0) / 1000)} s`);
  await expect(page.getByTestId("saved-runs-save-run")).toBeVisible({ timeout: 60_000 });
  await page.getByTestId("saved-runs-save-run").click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: 60_000 }).toBe(1);
  const saved = (await record(page)).find((e) => e.kind === "saved");
  // The visit's one card (20 s after the end's moments); no counterclaim yet.
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "support").length, { timeout: 60_000, intervals: [500] }).toBeGreaterThanOrEqual(1);
  const firstSupports = (await record(page)).filter((e) => e.kind === "support");
  console.log(`PW1-NOTES supports after run 1: ${JSON.stringify(firstSupports.map((s) => [s.decisionKey, s.target]))}`);
  expect(firstSupports.every((s) => !String(s.decisionKey).startsWith("R-prove:"))).toBe(true);

  // Run 2: Heavy, Short (one setting apart), to its natural end. (A pause read was tried first: the simulation runs a
  // whole 14-day run in about 25 s here, a pause landed at hour 121, after this short storm's flood had gone, and no
  // moment came; the natural end's read holds the whole series.) Never during the run: no card while it runs.
  await clickCentre(page, sim.locator('[data-testid="restart-button"]')).catch(() => undefined);
  await pickStorm(page, sim, "Short");
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays), { timeout: 60_000 }).toBe(1);
  await pressStart(page, sim);
  let sawCardDuringRun = false;
  await expect
    .poll(
      async () => {
        const r2 = await record(page);
        const ended = r2.filter((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself").length === 2;
        if (!ended && (await page.getByTestId("prove-card").count()) > 0) sawCardDuringRun = true;
        return ended;
      },
      { timeout: RUN_MS, intervals: [500] },
    )
    .toBe(true);
  expect(sawCardDuringRun).toBe(false);
  const cutAt = Date.now();
  // Within 45 s of the run's end: the card at the bottom right.
  const card = page.getByTestId("prove-card");
  await expect(card).toBeVisible({ timeout: 45_000 }).catch(async (err) => {
    const rec2 = await record(page);
    console.log(`PW1-DIAG decisions ${JSON.stringify(await h<any[]>(page, "floodChooser.decisions"))}`);
    console.log(`PW1-DIAG entries ${JSON.stringify(rec2.filter((e) => e.kind !== "student-event" || !/Mouse/.test(e.name)).map((e) => [e.seq, e.kind, e.name ?? e.readAt ?? e.statementId ?? e.decisionKey ?? "", e.kind === "student-event" ? JSON.stringify(e.data ?? {}).slice(0, 160) : e.kind === "time-course" ? `ended ${e.endedSeq} pts ${e.points}` : ""]))}`);
    throw err;
  });
  const arrivedAt = Date.now();
  console.log(`PW1-NOTES card ${arrivedAt - cutAt} ms after the run's end; decisions ${JSON.stringify((await h<any[]>(page, "floodChooser.decisions")).filter((d) => d.row === "R-prove"))}`);
  const rec = await record(page);
  const support = rec.filter((e) => e.kind === "support").at(-1);
  expect(String(support.decisionKey)).toMatch(/^R-prove:\d+:ST-F-00[569]$/);
  const posing = rec.find((e) => e.kind === "statement" && e.response === null && e.supportSeq === support.seq);
  expect(A2P1_COUNTERCLAIMS).toContain(posing.statementId);
  expect(posing.presenter).toBe("activity");
  await expect(page.getByTestId("prove-heading")).toHaveText("Prove me wrong:");
  await expect(card).toHaveAttribute("data-statement", posing.statementId);
  await expect(page.getByTestId("prove-claim")).toHaveText(posing.words);
  // The pulse is on at arrival.
  const atArrival = await card.evaluate((el) => ({ arriving: el.classList.contains("prove-card--arriving"), animations: el.getAnimations().map((a) => (a as CSSAnimation).animationName) }));
  console.log(`PW1-NOTES at arrival ${JSON.stringify(atArrival)}`);
  expect(atArrival.arriving).toBe(true);
  expect(atArrival.animations).toEqual(["prove-pulse"]);
  await page.screenshot({ path: new URL("01-a2p1-card-arriving.png", SHOTS).pathname });

  // Placement: bottom right, above and clear of the dispute button; the simulation stays usable.
  const cardBox = (await card.boundingBox())!;
  const button = (await page.getByTestId("dispute-button").boundingBox())!;
  console.log(`PW1-NOTES card ${JSON.stringify(cardBox)} dispute ${JSON.stringify(button)} sim ${JSON.stringify(await page.locator(SIM).boundingBox())}`);
  expect(overlaps(cardBox, button)).toBe(false);
  expect(cardBox.y + cardBox.height).toBeLessThanOrEqual(button.y);
  const at = { x: button.x + button.width / 2, y: button.y + button.height / 2 };
  expect(await page.evaluate(({ x, y }) => (document.elementFromPoint(x, y) as HTMLElement | null)?.closest('[data-testid="dispute-button"]') !== null, at)).toBe(true);
  await sim.locator('[data-testid="start-stop-button"]').click({ trial: true, timeout: 10_000 });

  // The pulse is over after about 7 s.
  await page.waitForTimeout(Math.max(0, arrivedAt + 8_000 - Date.now()));
  const after = await card.evaluate((el) => ({ arriving: el.classList.contains("prove-card--arriving"), animations: el.getAnimations().length }));
  expect(after).toEqual({ arriving: false, animations: 0 });
  // At rest (no scale): 10 px from the right edge, its bottom 46 px above the viewport's (10 px above the button).
  const rest = (await card.boundingBox())!;
  console.log(`PW1-NOTES card at rest ${JSON.stringify(rest)}`);
  expect([Math.round(1440 - (rest.x + rest.width)), Math.round(900 - (rest.y + rest.height)), Math.round(rest.width)]).toEqual([10, 46, 300]);
  expect(overlaps(rest, button)).toBe(false);
  await page.screenshot({ path: new URL("02-a2p1-card-settled.png", SHOTS).pathname });
  await page.screenshot({ path: new URL("03-a2p1-corner.png", SHOTS).pathname, clip: { x: 1440 - 420, y: 900 - 560, width: 420, height: 560 } });

  // Close collapses to a tab; the tab opens it again (keyboard: Enter on the tab).
  const n0 = (await record(page)).length;
  await page.getByTestId("prove-close").click();
  await expect(card).toBeHidden();
  const tab = page.getByTestId("prove-tab");
  await expect(tab).toBeVisible();
  await expect(tab).toHaveText("Prove me wrong:");
  await expect(tab).toBeFocused();
  await page.screenshot({ path: new URL("04-a2p1-collapsed-tab.png", SHOTS).pathname, clip: { x: 1440 - 420, y: 900 - 200, width: 420, height: 200 } });
  await page.keyboard.press("Enter");
  await expect(card).toBeVisible();
  await expect(page.getByTestId("prove-reason")).toBeFocused();
  // Nothing recorded by collapse and expand (the pointer crossing the simulation's frame writes its own mouse events).
  expect((await record(page)).slice(n0).filter((e) => !(e.kind === "student-event" && /^SimulationMouse/.test(e.name))).map((e) => [e.kind, e.name])).toEqual([]);

  // Attach the saved run, write a reason, Save.
  await page.getByTestId("prove-attach-open").click();
  await page.locator(`[data-testid="prove-picker-check"][data-item="${saved.item}"]`).check();
  await page.getByTestId("prove-picker-attach").click();
  await expect(page.getByTestId("prove-attached-item")).toHaveCount(1);
  await page.getByTestId("prove-reason").fill("My long-storm run still flooded the low ground.");
  await page.screenshot({ path: new URL("05-a2p1-response-ready.png", SHOTS).pathname, clip: { x: 1440 - 420, y: 900 - 560, width: 420, height: 560 } });
  await page.getByTestId("prove-save").click();
  await expect(card).toHaveCount(0);
  await expect(page.getByTestId("prove-saved")).toHaveText("Saved.");
  const done = await record(page);
  const answer = done.find((e) => e.kind === "statement" && e.posedSeq === posing.seq);
  expect(answer).toMatchObject({ statementId: posing.statementId, response: "disagree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: support.seq });
  expect(done.find((e) => e.kind === "rationale" && e.stanceSeq === answer.seq)).toMatchObject({ question: "Your reason", text: "My long-storm run still flooded the low ground." });
  expect(done.find((e) => e.kind === "uptake" && e.supportSeq === support.seq)).toMatchObject({ outcome: "taken" });
  await page.screenshot({ path: new URL("06-a2p1-saved.png", SHOTS).pathname });
  expect(errors).toEqual([]);
});

test("without prove=1: no card, no tab, no style, no debug handle", async ({ page }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await boot(page, BASE);
  await expect(page.getByTestId("prove-card")).toHaveCount(0);
  await expect(page.getByTestId("prove-tab")).toHaveCount(0);
  expect(await page.evaluate(() => [document.getElementById("hazbot-prove-style") === null, "prove" in (window as any).__hazbot, "proveRefused" in (window as any).__hazbot])).toEqual([true, false, false]);
  await expect(page.getByTestId("dispute-button")).toBeVisible();
});

test("reduced motion: the arrival is a static highlight (no transform) of the same length", async ({ page }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await boot(page, URL_ON);
  // The page's own stylesheet (injected at mount), read on an element of the card's classes.
  const style = await page.evaluate(() => {
    const el = document.createElement("section");
    el.className = "prove-card prove-card--arriving";
    document.body.append(el);
    const cs = getComputedStyle(el);
    const out = { name: cs.animationName, duration: cs.animationDuration, transform: cs.transform };
    el.remove();
    return out;
  });
  expect(style).toEqual({ name: "prove-highlight", duration: "7s", transform: "none" });
});
