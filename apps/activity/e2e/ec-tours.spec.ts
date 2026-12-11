// Plan 023, unit EC9 (section 8 EC9; section 9 item 7; queue submission Q1): Evolution Readiness's wordless tours
// (PROPOSED: docs/pedagogy/review/affordance-tours-evo.md; generated contracts EVO_PAGE_TOURS and EVO_AFFORDANCES).
//
//  1. The page tour of a1p3 (`tour-a1p3`), played when the page is entered with tour=1: it ends "finished"; every action
//     it dispatched is source "script", wordless and of tier indicate (ACTION_SPECS), exactly the script's actions in
//     order; no action is rejected (every target found: the anchors of the page's incarnation and the region `field`);
//     no statement; no student event by Hazbot.
//  2. The affordance tour `rain` on a7p3 (affordance=rain; the curriculum's claims member is proposed, so drafts=1):
//     the same checks.
// The spec presses nothing (a press would stop the tour: the adapter's studentActs); it waits on the debug handle and
// the record. Form: lab-tours.spec.ts.
import type { Page } from "@playwright/test";
import { ACTION_SPECS, EVO_AFFORDANCES, EVO_PAGE_TOURS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const PLAY_MS = 120_000;
type Debug = "tour" | "affordanceTour";

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const status = (page: Page, which: Debug): Promise<{ state: string; visits: { rungSeq: number; startSeq: number | null; endSeq: number | null; end: string | null }[] }> =>
  page.evaluate((w) => (window as any).__hazbot[w].status(), which);

function expectedActions(script: string): unknown[] {
  return script
    .trim()
    .split("\n")
    .filter((l) => !l.startsWith("wait "))
    .map((l) => {
      const [verb, arg] = l.split(" ") as [string, string | undefined];
      if (verb === "pulse") return { type: "pulse", anchor: arg };
      if (verb === "lookAt" || verb === "pointAt") {
        if (arg!.startsWith("anchor:")) return { type: verb, target: { kind: "anchor", id: arg!.slice("anchor:".length) } };
        const [, name, index] = arg!.split(":");
        return { type: verb, target: { kind: "region", region: { name, index: Number(index) } } };
      }
      return { type: verb };
    });
}

async function playAndCheck(page: Page, url: string, which: Debug, script: string): Promise<void> {
  await page.goto(url);
  await expect(page.frameLocator(SIM).locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  await page.waitForFunction((w) => !!(window as any).__hazbot?.[w], which, { timeout: LOAD_MS });
  await expect.poll(async () => (await status(page, which)).visits.length, { timeout: LOAD_MS, intervals: [250] }).toBe(1);
  await expect.poll(async () => (await status(page, which)).visits[0]!.end, { timeout: PLAY_MS, intervals: [250] }).toBe("finished");
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === "goHome"), { timeout: 30_000, intervals: [250] })
    .toBe(true);
  const v = (await status(page, which)).visits[0]!;
  const rec = await record(page);
  const lastTour = rec.filter((e) => e.kind === "action-dispatched" && e.source === "script").at(-1)!.seq;
  const end = Math.max(v.endSeq!, lastTour);
  const window_ = rec.filter((e) => e.seq >= v.rungSeq && e.seq <= end);
  expect(window_.filter((e) => e.kind === "statement")).toEqual([]);
  expect(window_.filter((e) => e.kind === "action-rejected"), "every target found").toEqual([]);
  const dispatched = rec.filter((e) => e.kind === "action-dispatched" && e.seq > v.startSeq! && e.seq <= end);
  for (const e of dispatched) {
    expect(e.source).toBe("script");
    expect(ACTION_SPECS[e.action.type as ActionType].words).toBe(false);
    expect(ACTION_SPECS[e.action.type as ActionType].tier).toBe("indicate");
  }
  expect(dispatched.map((e) => e.action)).toEqual(expectedActions(script));
  expect(rec.filter((e) => e.kind === "student-event" && e.actor === "hazbot")).toEqual([]);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("page tour a1p3 (tour=1): the seed pack, Play, then the field; finished, wordless, exactly the script", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + PLAY_MS + 60_000);
  await playAndCheck(page, "/?sim=evolution-readiness&page=a1p3&tour=1&drafts=1", "tour", EVO_PAGE_TOURS["tour-a1p3"]!);
  expect(networkGuard.violations).toEqual([]);
});

// Plan 028, unit AP2-approve: the tour of a3p2 was approved on 2026-12-11 ("I approve the alt text and page tours."), so it
// plays with tour=1 alone; before, it needed drafts=1 (the other new tour, a10p9, is the same case).
test("page tour a3p2 (tour=1, no drafts=1): add-seeds, carry, play, then the field; finished, wordless, exactly the script", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + PLAY_MS + 60_000);
  await playAndCheck(page, "/?sim=evolution-readiness&page=a3p2&tour=1", "tour", EVO_PAGE_TOURS["tour-a3p2"]!);
  expect(networkGuard.violations).toEqual([]);
});

test("affordance tour rain on a7p3 (affordance=rain): the rain menu and OK; finished, wordless, exactly the script", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + PLAY_MS + 60_000);
  await playAndCheck(page, "/?sim=evolution-readiness&page=a7p3&affordance=rain&drafts=1", "affordanceTour", EVO_AFFORDANCES.find((a) => a.id === "rain")!.tour!);
  expect(networkGuard.violations).toEqual([]);
});
