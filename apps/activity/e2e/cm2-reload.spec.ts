// Plan 024, unit CM2 (docs/completion/024-CM2.md; the owner's round-4 answers CM-reload "Brings the table and chat back"
// and CM-Q3 "yes fully without review - standards will be policed separately; no gating in our code"): a reload during a
// "Change my mind" session on flood a2p1 brings the table and the chat back, and writes nothing until the student acts.
// Behind `cmm=1` with `drafts=1` (the W-CM rows may still be drafts on this base) and what the session needs (claims,
// statements, facts, tiers, situations, `family=1`), as cm1-change-my-mind.spec.ts.
//
// One test (1440 x 900):
//  - one run (Heavy rain, Short storm) to its natural end, saved; a session posed (R-prove's own if it has come, else
//    through the debug handle `cmm.pose`); the chick's table set up by walking on;
//  - two student turns: words alone, answered by a stand-in responder set through the debug handle that gives the
//    rules' move WITH words of its own (CM-Q3: shown as given, kept verbatim in the turn's `said`); then the saved run
//    attached, answered by the rules (words of the move's row);
//  - a reload: the record's bytes before it are kept, and the only entries after it are the load's own (`session`,
//    `rung`), also after a further wait; the table comes back set up IN PLACE (no walk phase), held by the same sibling
//    with the same idea and sign words and the seq of the recorded `changeMyMind`; the panel comes back with every
//    earlier turn, the stand-in's own words included; no new `changeMyMind` is dispatched;
//  - the session finished after the reload: a reason and the run sent; then the sibling concedes (reacts, packs up,
//    leaves) or, if the rules wait, Close; the table and the panel go; no page error and no refused action.
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 600_000;
const RUN_MS = 930_000;
const URL_ON = "/?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1&family=1&cmm=1&drafts=1";
const SHOTS = new URL("../../../docs/completion/024-CM2-shots/", import.meta.url);
const OWN =
  "That's a fair try! But when the rain stops, the water has nowhere to go, so surely the flood is over too. Tell me what you saw in the river and the town, hour by hour.";

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const tables = (page: Page): Promise<any[]> => h<any[]>(page, "family.tables");
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const bubbles = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-testid="cmm-turn"]')].map(
      (li) => `${li.dataset.who}: ${li.querySelector('[data-testid="cmm-words"]')?.textContent ?? ""}${li.querySelector('[data-testid="cmm-cited"]') ? ` [${li.querySelector('[data-testid="cmm-cited"]')!.textContent}]` : ""}`,
    ),
  );

async function ready(page: Page): Promise<void> {
  await page.waitForFunction(() => typeof (window as any).__hazbot?.family?.tables === "function" && typeof (window as any).__hazbot?.cmm?.status === "function", undefined, { timeout: 300_000, polling: 250 });
}
async function boot(page: Page, url: string) {
  await page.goto(url);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await ready(page);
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
const count = async (page: Page, name: string, reason?: string): Promise<number> =>
  (await record(page)).filter((e) => e.kind === "student-event" && e.name === name && (reason === undefined || e.data?.reason === reason)).length;

async function attachFirst(page: Page): Promise<void> {
  await page.getByTestId("cmm-attach-open").click();
  await page.locator('[data-testid="cmm-picker-check"]').first().check();
  await page.getByTestId("cmm-picker-attach").click();
  await expect(page.getByTestId("cmm-attached-item")).toHaveCount(1);
}

test("cmm=1 on a2p1 (1440 x 900): a reload during a session brings the table back in place and the panel with every turn (a responder's own words included), writes nothing until the student acts, and the session finishes after it", async ({ page }) => {
  test.setTimeout(2 * LOAD_MS + RUN_MS + 600_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, URL_ON);

  // One run to its natural end, saved.
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(page, sim, "Short");
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays), { timeout: 60_000 }).toBe(1);
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(() => count(page, "SimulationEnded", "ByItself"), { timeout: RUN_MS, intervals: [1000] }).toBe(1);
  await expect(page.getByTestId("saved-runs-save-run")).toBeVisible({ timeout: 60_000 });
  await page.getByTestId("saved-runs-save-run").click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: 60_000 }).toBe(1);

  // A session: R-prove's own if it has come already, else posed through the debug handle.
  if ((await h<any>(page, "cmm.status")) === null) {
    const claim = (await h<string[]>(page, "cmm.counterable")).find(() => true)!;
    expect(await h<number | null>(page, "cmm.pose", claim)).not.toBeNull();
  }
  await expect.poll(async () => (await h<any>(page, "cmm.status"))?.phase ?? null, { timeout: 60_000, intervals: [250] }).toBe("open");
  const status = await h<any>(page, "cmm.status");
  expect(status.restored).toBe(false);
  const firstTable = (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "changeMyMind");
  expect(firstTable).toHaveLength(1);
  expect(firstTable[0].action).toMatchObject({ sibling: status.sibling, idea: status.statementId, entrance: "walkOn" });

  // Turn 1: words alone, answered by a stand-in that gives the rules' move with words of its own (CM-Q3).
  await page.evaluate((own) => {
    const handle = (window as any).__hazbot.cmm;
    const rules = handle.responder;
    let once = true;
    handle.responder = {
      id: "stand-in",
      respond: (s: unknown) => {
        const m = rules.respond(s);
        if (m === null || !once) return m;
        once = false;
        return { move: m, text: own };
      },
    };
  }, OWN);
  await page.getByTestId("cmm-reason").fill("I think floods keep going after the rain stops.");
  await page.getByTestId("cmm-send").click();
  await expect(page.getByTestId("cmm-turn").last().getByTestId("cmm-words")).toHaveText(OWN);
  // Turn 2: the saved run attached (the rules answer with the move's row).
  await attachFirst(page);
  await page.getByTestId("cmm-send").click();
  await expect.poll(async () => (await h<any[]>(page, "cmm.turns")).filter((t) => t.who === "student").length, { timeout: 10_000 }).toBe(2);
  const turnsBefore = await h<any[]>(page, "cmm.turns");
  console.log(`CM2-NOTES turns before the reload ${JSON.stringify(turnsBefore.map((t) => [t.seq, t.who, t.move, t.text, t.cited, t.said ?? null]))}`);
  expect(turnsBefore.find((t) => t.said !== undefined)).toMatchObject({ who: status.sibling, text: null, said: OWN });
  const shownBefore = await bubbles(page);
  expect(shownBefore).toContain(`${status.sibling}: ${OWN}`);
  console.log(`CM2-NOTES table before the reload ${JSON.stringify((await tables(page)).find((t) => t !== null)?.rects)}`);
  await page.screenshot({ path: new URL("01-a2p1-1440-before-reload.png", SHOTS).pathname });

  // The reload.
  const bytesBefore = JSON.stringify(await record(page));
  const nBefore = (await record(page)).length;
  await page.reload();
  await ready(page);
  const phases: (string | null)[] = [];
  await expect
    .poll(
      async () => {
        phases.push((await tables(page))[0]?.phase ?? null);
        return (await h<any>(page, "cmm.status"))?.phase ?? null;
      },
      { timeout: 120_000, intervals: [250] },
    )
    .toBe("open");
  console.log(`CM2-NOTES table phases after the reload ${JSON.stringify(phases)}`);
  expect(phases.filter((p) => p !== null)[0]).not.toBe("walk");
  expect(phases).not.toContain("walk");
  const restored = await h<any>(page, "cmm.status");
  expect(restored).toMatchObject({ statementId: status.statementId, posedSeq: status.posedSeq, sibling: status.sibling, phase: "open", restored: true });
  const table = (await tables(page)).find((t) => t !== null);
  expect(table).toMatchObject({ phase: "done", idea: status.statementId, text: firstTable[0].action.text, seq: firstTable[0].seq, overflow: false });
  await expect(page.getByTestId("cmm-panel")).toBeVisible();
  await expect(page.getByTestId("cmm-claim")).toHaveText(firstTable[0].action.text);
  expect(await bubbles(page)).toEqual(shownBefore);
  console.log(`CM2-NOTES table after the reload ${JSON.stringify(table.rects)}; panel ${JSON.stringify(await page.getByTestId("cmm-panel").boundingBox())}`);
  await page.screenshot({ path: new URL("02-a2p1-1440-after-reload.png", SHOTS).pathname });
  // Nothing written by the restoration: the record before the reload, byte for byte, then only the load's own entries,
  // and still so after a further wait.
  const check = async () => {
    const after = await record(page);
    expect(JSON.stringify(after.slice(0, nBefore))).toBe(bytesBefore);
    expect(after.slice(nBefore).map((e) => e.kind)).toEqual(["session", "rung"]);
  };
  await check();
  await page.waitForTimeout(5_000);
  await check();

  // Finished after the reload: a reason and the run; a concession ends it, else Close.
  await page.getByTestId("cmm-reason").fill("After the short storm the water stayed in the town for days.");
  await attachFirst(page);
  await page.getByTestId("cmm-send").click();
  await expect.poll(async () => (await h<any[]>(page, "cmm.turns")).filter((t) => t.who === "student").length, { timeout: 10_000 }).toBe(3);
  const conceded = (await h<any[]>(page, "cmm.turns")).some((t) => t.move === "concede");
  if (!conceded) await page.getByTestId("cmm-close").click();
  await expect(page.getByTestId("cmm-panel")).toHaveCount(0, { timeout: 60_000 });
  await expect.poll(async () => (await tables(page)).every((t) => t === null), { timeout: 60_000, intervals: [500] }).toBe(true);
  // Plan 024, CM2 follow-up (2026-12-09, named edit): the table goes when its pack-up ends, but the session ends only
  // when the sibling's leave (pack-up, then the chick's fade-out) completes, so the status is polled, not read once.
  await expect.poll(async () => (await h<any>(page, "cmm.status")) === null, { timeout: 60_000, intervals: [250] }).toBe(true);
  await page.screenshot({ path: new URL("03-a2p1-1440-finished.png", SHOTS).pathname });
  const final = await record(page);
  const turns = final.filter((e) => e.kind === "cmm-turn" && e.posedSeq === status.posedSeq);
  console.log(`CM2-NOTES turns at the end ${JSON.stringify(turns.map((t) => [t.seq, t.who, t.move, t.text, t.cited, t.said === undefined ? null : t.said.length]))}; conceded ${conceded}`);
  expect(turns.length).toBeGreaterThan(turnsBefore.length);
  expect(final.filter((e) => e.kind === "action-dispatched" && e.action.type === "changeMyMind")).toHaveLength(1);
  expect(final.filter((e) => e.kind === "action-dispatched" && e.action.type === "familyLeave" && e.seq > nBefore).map((e) => e.action)).toEqual([{ type: "familyLeave", siblings: [status.sibling] }]);
  expect(final.find((e) => e.kind === "statement" && e.posedSeq === status.posedSeq)).toMatchObject({ response: "disagree" });
  expect(final.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(errors).toEqual([]);
});
