// Plan 018, unit I4 (docs/completion/018-I4.md): bringing a claim back beside a later run, on a2p1, behind
// `statements=1&ask=1&revisit=1` with `drafts=1` (draft wording visible, marked) and `facts=1&tiers=1` (the live
// reads that make seen-enough moments). `opening=beside` lets a statement be posed before any run (plan 007
// amendment 19).
//
//  1. ST-F-042 posed before any run; Agree, "I haven't seen it yet"; "Why?" skipped. The claim cannot be brought back
//     yet: no run has met its seen-enough moment.
//  2. The student runs Heavy rain, Medium storm, to its natural end (the test moves the simulation's own controls and
//     presses Start, as a student would). The live facts hold ST-F-042's moment (condition C) for that run.
//  3. The debug handle brings ST-F-042 back beside that run: the card shows the earlier answer, the newer run and the
//     question (each marked [draft]; plan 018 unit W1: approved by the owner's marks, now unmarked). Disagree citing run 1, then a "Why?" reply.
//  4. The literal linked pair (`statement.revisits()`): the earlier stance and the reply, beside run 1. Hazbot did
//     nothing: no action was dispatched at all (no ring: `pulse` takes only a simulation anchor).
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 300_000;
const RUN_MS = 300_000;
const SHOTS = new URL("../../../docs/completion/018-I4-shots/", import.meta.url);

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

async function boot(page: Page) {
  await page.goto(`/?sim=flooding-model&page=a2p1&statements=1&ask=1&revisit=1&drafts=1&facts=1&tiers=1&opening=beside`);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await expect(page.getByTestId("surface")).toHaveAttribute("data-statements", "flood");
  return sim;
}

// As the student: the slider's mark label's x, on the slider's rail.
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
}
async function pickStorm(sim: FrameLocator, word: string): Promise<void> {
  await sim.locator('[data-testid="rain-duration-select"]').click();
  await sim.getByRole("option", { name: word, exact: true }).click();
  await expect(sim.getByRole("option")).toHaveCount(0);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("revisit=1 with drafts=1: a stance, a later run that meets the claim, the claim brought back, a new stance linked to the earlier one", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);

  // 1. The earlier stance.
  const first = await h<{ posedSeq: number }>(page, "statement.pose", "ST-F-042");
  expect(first).not.toBeNull();
  await page.getByTestId("statement-agree").click();
  await page.getByTestId("statement-not-seen").click();
  await expect(page.getByTestId("statement-why")).toBeVisible();
  await page.getByTestId("statement-why-skip").click();
  let rec = await record(page);
  const earlier = rec.find((e) => e.kind === "statement" && e.posedSeq === first.posedSeq);
  expect(earlier).toMatchObject({ statementId: "ST-F-042", response: "agree", evidence: [], noEvidence: "not-seen-yet" });
  expect(await h<string>(page, "statement.revisitWhyNot", "ST-F-042", 0)).toBe("no run on a2p1 has met ST-F-042's seen-enough moment since the latest stance on it");
  expect(await h<unknown>(page, "statement.revisit", "ST-F-042", 0)).toBeNull();

  // 2. Run 1: Heavy, Medium (2 days), to its natural end.
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(sim, "Medium");
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays), { timeout: 60_000 }).toBe(2);
  await sim.locator('[data-testid="start-stop-button"]').click();
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself"), { timeout: RUN_MS, intervals: [500] }).toBe(true);
  await expect.poll(async () => (await h<any>(page, "flood.seenEnough")).moments.filter((m: any) => m.claim === "ST-F-042").length, { timeout: 60_000, intervals: [200] }).toBe(1);
  rec = await record(page);
  const run1 = rec.find((e) => e.kind === "student-event" && e.name === "SimulationStarted");
  const end1 = rec.find((e) => e.kind === "student-event" && e.name === "SimulationEnded");
  expect(run1.data).toMatchObject({ rainIntensity: "heavy", stormDuration: 2, startingWaterLevel: "medium" });
  const moment = (await h<any>(page, "flood.seenEnough")).moments.find((m: any) => m.claim === "ST-F-042");
  console.log(`I4 moment: ${JSON.stringify(moment)}`);
  expect(moment).toMatchObject({ condition: "C", startedSeq: run1.seq, run: 1, seq: end1.seq, how: "natural end" });

  // 3. ST-F-042 brought back beside run 1.
  expect(await h<string | null>(page, "statement.revisitWhyNot", "ST-F-042", run1.seq)).toBeNull();
  const again = await h<{ statementId: string; posedSeq: number }>(page, "statement.revisit", "ST-F-042", run1.seq);
  expect(again).toMatchObject({ statementId: "ST-F-042" });
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the W3 rows are approved (W3-earlier with choice b), unmarked (was "Earlier you chose: Agree
  // [draft]" with data-wording "draft", the new-run line ending " [draft]", "What do you think now? [draft]").
  await expect(page.getByTestId("statement-revisit-earlier")).toHaveText("You said this earlier: Agree");
  await expect(page.getByTestId("statement-revisit-earlier")).not.toHaveAttribute("data-wording");
  await expect(page.getByTestId("statement-revisit-earlier-run")).toHaveCount(0);
  await expect(page.getByTestId("statement-revisit-new-run")).toHaveText(/^A newer run: Run 1: rain heavy, storm 2 days, .*levees at start \d+$/);
  await expect(page.getByTestId("statement-revisit-question")).toHaveText("What do you think now?");
  await page.getByTestId("statement-card").screenshot({ path: new URL("revisit-card.png", SHOTS).pathname });
  await page.getByTestId("statement-disagree").click();
  await page.getByTestId("statement-run").selectOption("1");
  await page.getByTestId("statement-use-run").click();
  await expect(page.getByTestId("statement-why")).toBeVisible();
  await page.getByTestId("statement-why-text").fill("an invented reason");
  await page.getByTestId("statement-why-save").click();
  await expect(page.getByTestId("statement-why")).toBeHidden();

  // 4. The literal linked pair.
  rec = await record(page);
  const reply = rec.find((e) => e.kind === "statement" && e.posedSeq === again.posedSeq);
  expect(reply).toMatchObject({ statementId: "ST-F-042", response: "disagree", evidence: [{ kind: "run", run: 1 }], assistance: "prompted-content", supportSeq: null });
  expect(rec.filter((e) => e.kind === "rationale")).toMatchObject([{ stanceSeq: reply.seq, question: "Why?", text: "an invented reason", assistance: "prompted-neutral", supportSeq: null }]);
  const links = await h<any[]>(page, "statement.revisits");
  console.log(`I4 linked pair: ${JSON.stringify(links)}`);
  expect(links).toEqual([
    { claim: "ST-F-042", earlierSeq: earlier.seq, seq: reply.seq, posedSeq: again.posedSeq, startedSeq: run1.seq, run: 1, momentSeq: end1.seq, condition: "C", how: "natural end" },
  ]);
  // Hazbot did nothing; the reply is not shown back.
  expect(rec.filter((e) => e.kind === "action-dispatched")).toHaveLength(0);
  await expect(page.getByTestId("statement-card")).not.toContainText("an invented reason");
  expect(errors).toEqual([]);
});
