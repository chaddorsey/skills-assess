// Plan 021, unit OX9 (docs/completion/021-OX9.md): "Test this" on an answered pushed card, on flood A2P1 with notebook=1,
// question=1 and drafts=1. Named edit (plan 020, "Owner's decisions review, round 3 (2026-12-09, verbatim)", item W-CT:
// the five W-CT rows approved as drafted): the W-CT words are approved and shown unmarked (was: "the W-CT rows are
// drafts", shown marked only with drafts=1).
//
// The stored record is SEEDED before the load with one completed synthetic run on A2P1 (cc1-cards' seed), so that the
// page may pose a card. The posing is made through the debug handle (flood has no engine); everything after it is the
// student's.
//
//  1. Posed ST-F-005: no "Test this" while unanswered. The student presses Wonder and saves a prediction: "Test this"
//     (unmarked, plan 020 round 3) shows beside Close.
//  2. Pressed: the notebook's "My claims" tab is open; a new "I think" card is first in the pinned strip, its box empty
//     and focused, the statement's approved words shown read only above it. Picture 01.
//  3. The student writes and saves: one new `thinking` entry, version 1, think form, `from: "ST-F-005"`, their words
//     only (the statement's words appear in no thinking entry). The card is pinned as an "I think". Picture 02.
// Pictures into docs/completion/021-OX9-shots/.
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { FLOOD_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const STEP_MS = 60_000;
const SHOTS = new URL("../../../docs/completion/021-OX9-shots/", import.meta.url);
const URL_A2P1 = "/?sim=flooding-model&page=a2p1&statements=1&facts=1&attach=1&drafts=1&notebook=1&question=1";
const PREFIX = "hazbot.evidence.flooding-model.v1.";
// Fixed after the one browser run: ST-F-026 is not a statement of a2p1 (its pages are a5p2), so the debug pose was refused
// there; ST-F-005 is a2p1's, as cc1-cards poses it.
const ST = "ST-F-005";
const WORDS = FLOOD_STATEMENTS.find((s) => s.id === ST)!.words;

const STREAM = readFileSync(new URL("../../../fixtures/flooding-model/runs-start-end.jsonl", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as { name: string; data: unknown });
const RUN = ["SimulationStarted", "SimulationEnded"].map((n) => STREAM.find((e) => e.name === n)!);

async function boot(page: Page): Promise<void> {
  await page.addInitScript(
    ([prefix, run]) => {
      if (window !== window.top) return;
      for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i)?.startsWith(prefix)) return;
      const at = Date.now() - 60_000;
      const put = (e: Record<string, unknown>) => localStorage.setItem(prefix + String(e.seq).padStart(10, "0"), JSON.stringify(e));
      put({ seq: 1, at, rung: null, kind: "session", sessionId: "ox9-seed", persisted: true, sim: "flooding-model" });
      put({ seq: 2, at, rung: "a2p1", kind: "rung", enteredRung: "a2p1" });
      run.forEach((e, i) =>
        put({ seq: 3 + i, at: at + 1000 * (i + 1), rung: "a2p1", kind: "student-event", name: e.name, data: e.data, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null }),
      );
    },
    [PREFIX, RUN] as const,
  );
  await page.goto(URL_A2P1, { waitUntil: "commit" });
  const start = page.frameLocator(SIM).locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => {
    const h = (window as any).__hazbot;
    return !!h?.claimDock && !!h?.statement && !!h?.claims && !!h?.claimTest;
  }, undefined, { timeout: LOAD_MS });
  await page.waitForTimeout(1_500);
}

const thinking = (page: Page) =>
  page.evaluate((prefix) => {
    const out: Record<string, unknown>[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (!k.startsWith(prefix)) continue;
      const e = JSON.parse(localStorage.getItem(k)!) as Record<string, unknown>;
      if (e.kind === "thinking") out.push(e);
    }
    return out.sort((a, b) => (a.seq as number) - (b.seq as number));
  }, PREFIX);

test("Test this: an answered pushed card opens an I think in the student's own words, linked by from", async ({ page }) => {
  test.setTimeout(LOAD_MS + 4 * STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewportSize({ width: 1440, height: 900 });
  await boot(page);

  // 1. Unanswered: no Test this. Wonder, saved: Test this beside Close.
  await page.evaluate((id) => (window as any).__hazbot.statement.pose(id), ST);
  const card = page.locator('[data-testid="claim-dock"] [data-testid="statement-card"]');
  await expect(card).toBeVisible({ timeout: STEP_MS });
  await expect(card.getByTestId("statement-test")).toBeHidden();
  await card.getByTestId("statement-wonder").click();
  for (const k of ["if", "then", "will", "because"]) await card.getByTestId(`statement-frame-${k}`).fill("more rain");
  await card.getByTestId("statement-save-prediction").click();
  // Plan 018 I2's "Why?" may follow; skip it when it is there.
  const skip = card.getByTestId("statement-why-skip");
  if (await skip.isVisible()) await skip.click();
  const testBtn = card.getByTestId("statement-test");
  await expect(testBtn).toBeVisible();
  // Named edit (plan 020, round 3, item W-CT approved as drafted): unmarked (was "Test this [draft]").
  await expect(testBtn).toHaveText("Test this");
  await expect(testBtn).not.toHaveAttribute("data-wording", "draft");

  // 2. Pressed: My claims open, a new I think first in the pinned strip, empty and focused, the words read only.
  await testBtn.click();
  expect(await page.evaluate(() => (window as any).__hazbot.notebook.tab())).toBe("claims");
  const testCard = page.getByTestId("claim-test-card");
  await expect(testCard).toBeVisible();
  expect(await page.evaluate(() => document.querySelector('[data-testid="claim-pinned"]')!.firstElementChild!.getAttribute("data-testid"))).toBe("claim-test-card");
  await expect(testCard.getByTestId("claim-test-from-words")).toHaveText(WORDS);
  const box = testCard.getByTestId("claim-test-text");
  await expect(box).toHaveValue("");
  await expect(box).toBeFocused();
  await expect(testCard.getByTestId("claim-test-save")).toBeDisabled();
  await page.screenshot({ path: new URL("01-test-card-open.png", SHOTS).pathname });

  // 3. Written and saved: one thinking entry, version 1, think, from, the student's words only.
  const before = (await thinking(page)).length;
  await box.fill("I think more rain will flood more of the town.");
  await testCard.getByTestId("claim-test-save").click();
  await expect(page.getByTestId("claim-test-card")).toHaveCount(0);
  const after = await thinking(page);
  expect(after.length).toBe(before + 1);
  expect(after.at(-1)).toMatchObject({ box: "think", version: 1, previousSeq: null, form: "think", from: ST, text: "I think more rain will flood more of the town.", evidence: [] });
  expect(JSON.stringify(after)).not.toContain(WORDS);
  const pinned = page.locator('[data-testid="claim-pinned"] [data-testid="claim-card"]').first();
  await expect(pinned).toHaveAttribute("data-form", "think");
  await expect(pinned.getByTestId("claim-text")).toHaveText("I think more rain will flood more of the town.");
  await page.screenshot({ path: new URL("02-test-card-saved.png", SHOTS).pathname });
  expect(await page.evaluate(() => (window as any).__hazbot.claimTest.status())).toEqual({ offered: true, testing: null });
  expect(errors).toEqual([]);
});
