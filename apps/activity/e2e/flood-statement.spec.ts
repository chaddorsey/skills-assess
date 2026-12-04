// Plan 010, unit C13: plan 007's statement card on a flood page (A2P1),
// behind the page switch `statements=1`.
//
// Switch on: before any run nothing is posed (plan 007 amendment 11; the
// debug posing is refused with the reason). The test, as the student, presses
// Start and lets the run end by itself; then an approved flood statement of
// A2P1 (ST-F-005) is posed through the debug handle (flood has no engine:
// nothing of ours decides when), the card shows the table's words in our
// page's left column, clear of the simulation frame, and the student answers
// Disagree citing that run. The record holds the posing and the answer in
// that order after the run's end, the answer citing run 1; the idea state
// holds the item; no action of tier `operate` was dispatched.
//
// Switch off: no card element and no debug entry for it.
//
// Timeouts follow flood-runs.spec.ts (S3's measurements: a load 75-261 s, a
// whole run 821-930 s headless on a loaded machine).
import type { Frame, Page } from "@playwright/test";
import { ACTION_SPECS, FLOOD_STATEMENTS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 900_000;
const RUN_MS = 2 * 930_000;
const ST = "ST-F-005";
const ROW = FLOOD_STATEMENTS.find((r) => r.id === ST)!;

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

async function boot(page: Page, query: string) {
  await page.goto(`/?sim=flooding-model&page=a2p1${query}`);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect
    .poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] })
    .toBe(true);
  await expect(start).toBeEnabled({ timeout: 300_000 });
  return start;
}

test.use({ viewport: { width: 1440, height: 900 } });

test("statements=1 on A2P1: after a completed flood run, an approved A2P1 statement is posed and answered citing that run", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const start = await boot(page, "&statements=1");

  expect(ROW.pages).toContain("a2p1");
  await expect(page.getByTestId("surface")).toHaveAttribute("data-statements", "flood");
  await expect(page.getByTestId("statement-card")).toHaveCount(0);
  // Amendment 11: nothing before the first completed run.
  expect(await h<string | null>(page, "statement.whyNot", ST)).toBe("no run has been completed yet (plan 007 amendment 11)");
  expect(await h<unknown>(page, "statement.pose", ST)).toBeNull();
  // A flood statement of another page is refused.
  expect(await h<string | null>(page, "statement.whyNot", "ST-F-001")).toBe("ST-F-001 is not a statement of this page (a2p1)");

  // The student runs the model to its natural end.
  await start.click();
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationStarted"), { timeout: 300_000, intervals: [1000] })
    .toBe(true);
  expect(await h<string | null>(page, "statement.whyNot", ST)).toBe("a run is in progress");
  const runStart = Date.now();
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself"), {
      timeout: RUN_MS,
      intervals: [5000],
    })
    .toBe(true);
  console.log(`C13-NOTES run took ${Math.round((Date.now() - runStart) / 1000)} s`);
  expect(await h<any[]>(page, "statement.runs")).toHaveLength(1);

  // Posed through the debug handle; the card shows the table's words.
  const posed = await h<{ statementId: string; posedSeq: number }>(page, "statement.pose", ST);
  expect(posed.statementId).toBe(ST);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  await expect(page.getByTestId("statement-card-text")).toHaveText(ROW.words);
  // Plan 012, G15b: ST-F-005 is a position of TR-F-04 and TR-F-17 (kind
  // `opinion`), so its row lists `opinion` (the owner's ruling 10 of
  // 2026-12-04); the group label is unchanged.
  await expect(card.getByRole("group", { name: "Agree, disagree or wonder" }).getByRole("button")).toHaveText(["Agree", "Disagree", "Wonder", "Can't test -- this statement is an opinion."]);

  // In our page's left column, clear of the simulation frame.
  const cardBox = (await card.boundingBox())!;
  const simBox = (await page.locator(SIM).boundingBox())!;
  const slotBox = (await page.getByTestId("sim-slot").boundingBox())!;
  console.log(`C13-NOTES card ${JSON.stringify(cardBox)} sim ${JSON.stringify(simBox)}`);
  const apart = (a: typeof cardBox, b: typeof cardBox) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
  expect(apart(cardBox, simBox)).toBe(true);
  expect(apart(cardBox, slotBox)).toBe(true);
  expect(await card.evaluate((el) => el.parentElement?.dataset.testid)).toBe("thinking-region");

  // Disagree, citing the run.
  await page.getByTestId("statement-disagree").click();
  await card.getByRole("combobox", { name: "Which run is your evidence?" }).selectOption("1");
  await page.getByTestId("statement-use-run").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");

  const rec = await record(page);
  const statements = rec.filter((e) => e.kind === "statement");
  expect(statements).toHaveLength(2);
  const [posing, answer] = statements;
  expect(posing).toEqual({ seq: posed.posedSeq, at: expect.any(Number), rung: "a2p1", kind: "statement", statementId: ST, presenter: "activity", words: ROW.words, response: null, supportSeq: null });
  expect(answer).toEqual({
    seq: expect.any(Number),
    at: expect.any(Number),
    rung: "a2p1",
    kind: "statement",
    statementId: ST,
    posedSeq: posed.posedSeq,
    response: "disagree",
    evidence: [{ kind: "run", run: 1 }],
    prediction: null,
    assistance: "prompted-content",
    supportSeq: null,
  });
  const end = rec.find((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself");
  expect(end.seq).toBeLessThan(posing.seq);
  expect(posing.seq).toBeLessThan(answer.seq);

  // The idea state holds the item.
  const ideas = await h<Record<string, any>>(page, "statement.ideas");
  expect(ideas[ROW.nodeId]).toEqual({
    status: "observed",
    items: [{ seq: answer.seq, page: "a2p1", assistance: "prompted-content", kind: "response", polarity: "refutes", statementId: ST }],
  });

  // Nothing operated the simulation.
  const tiers = rec.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  console.log(`C13-NOTES dispatched tiers ${JSON.stringify([...new Set(tiers)])}`);
  expect(tiers).not.toContain("operate");
  expect(rec.filter((e) => e.kind === "action-rejected" && e.action?.type === "operate")).toEqual([]);
  expect(rec.filter((e) => e.kind === "student-event" && e.actor !== "student")).toEqual([]);
  expect(errors).toEqual([]);
});

test("without statements=1 a flood page has no statement card", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  await boot(page, "");
  await expect(page.getByTestId("statement-card")).toHaveCount(0);
  expect(await page.getByTestId("surface").getAttribute("data-statements")).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.statement)).toBeUndefined();
  await expect(page.getByTestId("thinking-region")).toBeEmpty();
});
