// Plan 012, unit G15: "Can't test -- this statement is an opinion." On A2P5
// with `engine=causal`, no run made:
//  1. ST-W-012 posed through the debug handle (`statement.pose`): its row's
//     `responses` do not list `opinion`, so the card shows Agree, Disagree and
//     Wonder only and no opinion button;
//  2. ST-W-012 posed again through the TEST-ONLY debug path
//     `statement.pose(id, responses)` (its test-only second argument), which offers `opinion` on this
//     posing's card (no authored statement lists `opinion`; see
//     docs/completion/012-G15.md): the fourth button shows the owner's words,
//     and choosing it records the answer with no evidence list and no
//     prediction.
// Nothing is run, pressed or operated for the student; no `operate` action.
//
// Plan 012, G15b (the owner's ruling 10 of 2026-12-04) added a second test on
// ST-W-015. Ruling 19 (2026-12-04, "2) only the two, yes."): only the two
// opinion statements themselves list `opinion` (ST-W-046 and ST-F-024), so
// the second test poses ST-W-046 (the untestable sign of triad TR-W-11) on
// its own page, A5P5, with `engine=causal`, through the debug handle with no
// second argument, as any posing, no run made: the card shows the fourth
// button under the unchanged group label, and choosing it records the answer
// with no evidence list and no prediction.
import type { Page } from "@playwright/test";
import { ACTION_SPECS, WILDFIRE_STATEMENTS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const ST = "ST-W-012";
const WORDS = WILDFIRE_STATEMENTS.find((r) => r.id === ST)!.words;
const OPINION = "Can't test -- this statement is an opinion.";

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");

test("A2P5: the opinion answer shows only where offered, and is recorded with no evidence list", async ({ page }) => {
  test.setTimeout(20 * 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?page=a2p5&engine=causal", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  const sim = page.frameLocator('[data-testid="sim-frame"]');
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await expect(page.getByTestId("statement-card")).toHaveCount(0);

  // ---- 1. A statement whose `responses` do not include `opinion`: no button.
  expect(WILDFIRE_STATEMENTS.find((r) => r.id === ST)!.responses).not.toContain("opinion");
  const plain = await h<{ statementId: string; posedSeq: number }>(page, "statement.pose", ST);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  await expect(page.getByTestId("statement-card-text")).toHaveText(WORDS);
  await expect(card.getByRole("group", { name: "Agree, disagree or wonder" }).getByRole("button")).toHaveText(["Agree", "Disagree", "Wonder"]);
  await expect(page.getByTestId("statement-opinion")).toHaveCount(0);
  await expect(page.getByRole("button", { name: OPINION })).toHaveCount(0);

  // ---- 2. The same statement, offered `opinion` on this posing's card (test-only path).
  const offered = await h<{ statementId: string; posedSeq: number }>(page, "statement.pose", ST, ["agree", "disagree", "wonder", "opinion"]);
  expect(offered.posedSeq).toBeGreaterThan(plain.posedSeq);
  await expect(card).toHaveAttribute("data-statement", ST);
  await expect(card.getByRole("group", { name: "Agree, disagree or wonder" }).getByRole("button")).toHaveText(["Agree", "Disagree", "Wonder", OPINION]);
  const opinion = page.getByTestId("statement-opinion");
  await expect(opinion).toHaveText(OPINION);
  // No run has finished: Agree and Disagree are off, the opinion answer is not.
  await expect(page.getByTestId("statement-agree")).toBeDisabled();
  await expect(opinion).toBeEnabled();
  await opinion.click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
  await expect(card).toHaveClass(/statement-card-quiet/);

  // ---- The record: two posings, one answer, the opinion with no evidence list.
  const rec = await record(page);
  const statements = rec.filter((e) => e.kind === "statement");
  expect(statements).toHaveLength(3);
  const [posing1, posing2, answer] = statements;
  expect(posing1).toEqual({ seq: plain.posedSeq, at: posing1.at, rung: "a2p5", kind: "statement", statementId: ST, presenter: "activity", words: WORDS, response: null, supportSeq: null });
  expect(posing2).toEqual({ seq: offered.posedSeq, at: posing2.at, rung: "a2p5", kind: "statement", statementId: ST, presenter: "activity", words: WORDS, response: null, supportSeq: null });
  expect(answer).toEqual({
    seq: answer.seq,
    at: answer.at,
    rung: "a2p5",
    kind: "statement",
    statementId: ST,
    posedSeq: offered.posedSeq,
    response: "opinion",
    assistance: "prompted-content",
    supportSeq: null,
  });
  expect(Object.keys(answer)).not.toContain("evidence");
  expect(Object.keys(answer)).not.toContain("prediction");
  expect(answer.seq).toBeGreaterThan(offered.posedSeq);

  // Nothing ran, and nothing was operated.
  expect(rec.filter((e) => e.kind === "student-event" && /^Simulation(Started|Ended)$/.test(e.name))).toEqual([]);
  const tiers = rec.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  expect(tiers).not.toContain("operate");
  expect(rec.filter((e) => e.kind === "action-rejected" && e.action?.type === "operate")).toEqual([]);
  expect(errors).toEqual([]);
});

test("A5P5: a statement whose row lists `opinion` (ST-W-046, ruling 19) shows the button when posed normally", async ({ page }) => {
  test.setTimeout(20 * 60_000);
  const LISTED = "ST-W-046";
  const row = WILDFIRE_STATEMENTS.find((r) => r.id === LISTED)!;
  expect(row.responses).toEqual(["agree", "disagree", "wonder", "opinion"]);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  expect(row.pages).toEqual(["a5p5"]);
  await page.goto("/?page=a5p5&engine=causal", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  const sim = page.frameLocator('[data-testid="sim-frame"]');
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });

  const posed = await h<{ statementId: string; posedSeq: number }>(page, "statement.pose", LISTED);
  expect(posed.statementId).toBe(LISTED);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  await expect(page.getByTestId("statement-card-text")).toHaveText(row.words);
  // The owner's ruling 10: the group label does not change.
  await expect(card.getByRole("group", { name: "Agree, disagree or wonder" }).getByRole("button")).toHaveText(["Agree", "Disagree", "Wonder", OPINION]);
  const opinion = page.getByTestId("statement-opinion");
  await expect(opinion).toBeEnabled();
  await opinion.click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");

  const rec = await record(page);
  const statements = rec.filter((e) => e.kind === "statement");
  expect(statements).toHaveLength(2);
  expect(statements[1]).toEqual({ seq: statements[1].seq, at: statements[1].at, rung: "a5p5", kind: "statement", statementId: LISTED, posedSeq: posed.posedSeq, response: "opinion", assistance: "prompted-content", supportSeq: null });
  expect(rec.filter((e) => e.kind === "student-event" && /^Simulation(Started|Ended)$/.test(e.name))).toEqual([]);
  const tiers = rec.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  expect(tiers).not.toContain("operate");
  expect(errors).toEqual([]);
});
