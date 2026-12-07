// Plan 016, unit L5 (section 6b.3, done-when "nothing PROPOSED is shown without drafts=1"): the Lab face's claims
// content on a guided Lab page (a2p5), all PROPOSED (OL13) until the owner approved it on 2026-12-07 (unit L5m).
//
//  1. `statements=1` without `drafts=1`: since unit L5m the statements member is approved, so the card mounts: no
//     refusal, a statement handle, the card column (`data-statements`). No `pageerror`. (Plan 016, unit L5m (owner
//     approval 2026-12-07; was: refused with the stated reason 'statements=1 is refused: the curriculum
//     "geo-flood-678" has its statements proposed, not approved (shown only with drafts=1)', no statement handle, no
//     card column).)
//  2. `statements=1&drafts=1`: the card mounts with the Lab's rows. Before any span, ST-F-034 is refused by amendment 11;
//     ST-F-035 is not a statement of a2p5; ST-F-011 (a Flood Explorer effect claim, the owner's O3) is not a statement
//     of the Lab's curriculum. The student (this spec, the shell's own Start) starts the model: "a run is in progress".
//     The student presses the shell's own Reset, which completes the span (run-lifecycle.ts): ST-F-034 may be posed,
//     and the run choices offer the Lab's span 1. ST-F-034 is posed through the debug handle and the card shows
//     flood's approved words for it, unchanged.
//
// The model never ends on its own (016-L0.md); nothing waits for it to. Every wait has an explicit timeout; each test's
// timeout is at most 5 minutes.
import type { Frame, Page } from "@playwright/test";
import { FLOOD_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 180_000;

const modelFrame = (page: Page): Frame | undefined => page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html")).at(-1);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const named = async (page: Page, name: string): Promise<number> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;
const whyNot = (page: Page, id: string): Promise<string | null> => page.evaluate((x) => (window as any).__hazbot.statement.whyNot(x), id);

async function boot(page: Page, query: string): Promise<void> {
  await page.goto(`/?${query}`, { timeout: LOAD_MS });
  await expect(page.locator(SIM)).toHaveCount(1, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator("#interactive")).toHaveAttribute("data-connected", "1", { timeout: LOAD_MS });
  await expect
    .poll(
      async () =>
        (await modelFrame(page)?.evaluate(() => {
          const m = (window as any).APP;
          return Boolean(m && m.template && m.patches && m.patches.some((p: any) => p.type !== "sky"));
        })) ?? false,
      { timeout: LOAD_MS, intervals: [500] },
    )
    .toBe(true);
}

test.use({ viewport: { width: 1440, height: 900 } });

// Plan 016, unit L5m (owner approval 2026-12-07; was: "refused, no handle, no card column", statementsRefused the
// drafts=1 refusal, typeof statement "undefined", no [data-statements]).
test("a2p5 statements=1 without drafts=1: approved (unit L5m), the card mounts, no refusal", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "sim=lab&page=a2p5&statements=1");
  await expect.poll(() => page.evaluate(() => typeof (window as any).__hazbot?.statement), { timeout: 30_000, intervals: [250] }).toBe("object");
  expect(await page.evaluate(() => (window as any).__hazbot.statementsRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => document.querySelector("[data-statements]") !== null)).toBe(true);
  expect(await whyNot(page, "ST-F-034")).toBe("no run has been completed yet (plan 007 amendment 11)");
  expect(errors).toEqual([]);
});

test("a2p5 statements=1&drafts=1: the Lab's rows, amendment 11 by span, ST-F-034 posed with flood's words", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "sim=lab&page=a2p5&statements=1&drafts=1");
  expect(await page.evaluate(() => (window as any).__hazbot.statementsRefused ?? null)).toBeNull();
  expect(await whyNot(page, "ST-F-034")).toBe("no run has been completed yet (plan 007 amendment 11)");
  expect(await whyNot(page, "ST-F-035")).toBe("ST-F-035 is not a statement of this page (a2p5)");
  expect(await whyNot(page, "ST-F-011")).toBe("ST-F-011 is not an approved statement of this page's curriculum");
  const shell = page.frameLocator(SIM);
  const started = await named(page, "StartedModel");
  await shell.locator("#playback .play-pause").click({ timeout: 30_000 });
  await expect.poll(() => named(page, "StartedModel"), { timeout: 30_000, intervals: [250] }).toBe(started + 1);
  expect(await whyNot(page, "ST-F-034")).toBe("a run is in progress");
  const reloaded = await named(page, "ReloadedModel");
  await shell.locator("#playback .reset").click({ timeout: 30_000 });
  await expect.poll(() => named(page, "ReloadedModel"), { timeout: 30_000, intervals: [250] }).toBe(reloaded + 1);
  await expect.poll(() => whyNot(page, "ST-F-034"), { timeout: 30_000, intervals: [250] }).toBeNull();
  const runs = await page.evaluate(() => (window as any).__hazbot.statement.runs());
  expect(runs.map((r: any) => r.run)).toEqual([1]);
  await page.evaluate(() => (window as any).__hazbot.statement.pose("ST-F-034"));
  const words = FLOOD_STATEMENTS.find((s) => s.id === "ST-F-034")!.words;
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.statement.card()?.statementId ?? null), { timeout: 30_000, intervals: [250] }).toBe("ST-F-034");
  await expect(page.getByText(words, { exact: true })).toBeVisible({ timeout: 30_000 });
  expect(errors).toEqual([]);
});
