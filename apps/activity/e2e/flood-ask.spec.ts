// Plan 018, unit I2 (docs/completion/018-I2.md): the flood card behind `statements=1&ask=1`, on A2P1.
//
// With `drafts=1` (draft wording visible, marked): `opening=beside` lets a statement be posed before any run (plan
// 007 amendment 19), so no model run is needed. ST-F-008 (a claim a run can bear on): Agree with no run offers only
// "I haven't seen it yet"; choosing it records an uncited answer (`noEvidence: "not-seen-yet"`), then "Why?" opens
// and a reply records one `rationale` following that answer. ST-F-007 (a procedure statement, no claim record: no
// run can bear on it, M3 and D6): Agree opens no picker and records `cannot-show`; a skipped "Why?" writes nothing.
//
// Without `drafts=1`: plan 018 unit W1 applied the owner's wording marks (docs/completion/018-W1-marks.md), so the
// card's rows are approved and the new elements are drawn, unmarked, and Agree is on with no run (was: every new row
// still a draft, none drawn, Agree off with no run).
import type { Page } from "@playwright/test";
import { ACTION_SPECS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");

async function boot(page: Page, query: string) {
  await page.goto(`/?sim=flooding-model&page=a2p1&statements=1&ask=1&opening=beside${query}`);
  await expect(page.frameLocator(SIM).locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await expect(page.getByTestId("surface")).toHaveAttribute("data-statements", "flood");
}

test.use({ viewport: { width: 1440, height: 900 } });

test("ask=1 with drafts=1: the uncited stance, the cannot-show stance, and Why? (reply recorded, skip writes nothing)", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "&drafts=1");

  // A claim a run can bear on, with no run yet.
  const posed = await h<{ posedSeq: number }>(page, "statement.pose", "ST-F-008");
  expect(posed).not.toBeNull();
  await expect(page.getByTestId("statement-agree")).toBeEnabled();
  await page.getByTestId("statement-agree").click();
  await expect(page.getByTestId("statement-none-of-these")).toBeHidden();
  const notSeen = page.getByTestId("statement-not-seen");
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W2-not-seen B, approved, unmarked (was "I haven't seen it yet [draft]", data-wording "draft").
  await expect(notSeen).toHaveText("I haven't seen this happen");
  await expect(notSeen).not.toHaveAttribute("data-wording");
  await notSeen.click();
  await expect(page.getByTestId("statement-why")).toBeVisible();
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): approved, unmarked (was "Why? [draft]").
  await expect(page.getByTestId("statement-why-prompt")).toHaveText("Why?");
  await page.getByTestId("statement-why-text").fill("an invented reason");
  await page.getByTestId("statement-why-save").click();
  await expect(page.getByTestId("statement-why")).toBeHidden();

  let rec = await record(page);
  const answer = rec.find((e) => e.kind === "statement" && e.response === "agree");
  expect(answer).toMatchObject({ statementId: "ST-F-008", posedSeq: posed.posedSeq, evidence: [], noEvidence: "not-seen-yet", prediction: null, assistance: "prompted-content", supportSeq: null });
  expect(rec.filter((e) => e.kind === "rationale")).toEqual([
    { seq: expect.any(Number), at: expect.any(Number), rung: "a2p1", kind: "rationale", stanceSeq: answer.seq, question: "Why?", text: "an invented reason", version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null },
  ]);

  // A statement no run can bear on: no picker; Why? skipped writes nothing.
  await h(page, "statement.pose", "ST-F-007");
  await page.getByTestId("statement-disagree").click();
  await expect(page.getByTestId("statement-cite")).toBeHidden();
  await expect(page.getByTestId("statement-why")).toBeVisible();
  await page.getByTestId("statement-why-text").fill("not saved");
  await page.getByTestId("statement-why-skip").click();
  rec = await record(page);
  expect(rec.filter((e) => e.kind === "statement" && e.statementId === "ST-F-007" && e.response !== null)).toMatchObject([{ response: "disagree", evidence: [], noEvidence: "cannot-show" }]);
  expect(rec.filter((e) => e.kind === "rationale")).toHaveLength(1);

  // Nothing operated the simulation; Hazbot said nothing.
  const types = rec.filter((e) => e.kind === "action-dispatched").map((e) => e.action.type as ActionType);
  expect(types.map((t) => ACTION_SPECS[t].tier)).not.toContain("operate");
  expect(types).not.toContain("say");
  expect(errors).toEqual([]);
});

// Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the card's rows are approved, so without drafts=1 the new
// elements are drawn, unmarked, and Agree is on with no run (was: "none of the new elements is drawn; Agree stays off
// with no run, as today": Agree disabled for ST-F-008 and ST-F-007, no not-seen, none-of-these, choices or Why? element).
test("ask=1 without drafts=1: the new elements are drawn, unmarked (their rows approved); Agree is on with no run", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  await boot(page, "");
  await h(page, "statement.pose", "ST-F-008");
  await expect(page.getByTestId("statement-card")).toBeVisible();
  await expect(page.getByTestId("statement-agree")).toBeEnabled();
  await page.getByTestId("statement-agree").click();
  await expect(page.getByTestId("statement-not-seen")).toHaveText("I haven't seen this happen");
  await expect(page.getByTestId("statement-why")).toHaveCount(1);
  await expect(page.locator("[data-wording]")).toHaveCount(0);
  // A statement no run can bear on: "Why?" may be drawn, so Agree is on with no run.
  await h(page, "statement.pose", "ST-F-007");
  await expect(page.getByTestId("statement-agree")).toBeEnabled();
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "rationale" || (e.kind === "statement" && e.response !== null))).toEqual([]);
});
