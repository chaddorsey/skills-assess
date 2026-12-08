// Plan 019, unit G4 (docs/completion/019-G4.md; the owner's 2026-12-08 answers "P1 - a; P2 - a; P3 - b ... Rows yes"):
// the browser proof of what G4 entered, each WITHOUT drafts=1 where the brief says so.
//
//  (i)   Lab a2p5, `statements=1` only (no drafts=1): before any span ST-F-043 and ST-F-044 are refused by amendment 11;
//        the student (this spec, the shell's own Start, Pause, Reset) completes a span; then both may be posed, and
//        ST-F-044 is posed through the debug handle: the card shows flood's approved words for it, unchanged.
//  (ii)  The open flood page with the Lab tab (`companion=lab:a2p5`, P3 (b)): ST-F-044 is refused before a Lab span
//        completes ("no run has been completed yet ..."); the student opens the Lab tab and presses Start, Pause, Reset
//        in the Lab shell; then ST-F-043 and ST-F-044 may be posed (hosted statements, features/flood-statement.ts
//        `hostedStatementSims`), and ST-F-044 is posed: the card shows its approved words. ST-F-034 (a statement of
//        a2p6) stays "not a statement of this page (open)". `drafts=1` is on this URL only because the companion tab's
//        labels are drafts (plan 016 L2, as m-lab.spec.ts); the hosted rule itself does not read it.
//  (iii) Lab a2p5 with the Lab's switches and situations=1, WITHOUT drafts=1 (the rows approved, "Rows yes"): Start,
//        Pause, Reset; the rules (R-lab-tour, an L8 row) play the Starting Water Level tour through the single gate,
//        source `rules`; floodChooser is the Lab's reader, not marked drafts; nothing refused.
//
// The model never ends on its own (016-L0.md). Every wait is bounded; each test's timeout is at most 5 minutes.
// Pictures go to the test's own output directory (test-results), never to docs/.
import type { Frame, Page } from "@playwright/test";
import { FLOOD_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LAB = '[data-testid="companion-frame"]';
const TAB = (id: string) => `[data-testid="companion-tab"][data-tab="${id}"]`;
const TEST_MS = 300_000;
const LOAD_MS = 180_000;
const RULE_MS = 45_000;
const NO_RUN = "no run has been completed yet (plan 007 amendment 11)";
const words = (id: string): string => FLOOD_STATEMENTS.find((s) => s.id === id)!.words;

const modelFrame = (page: Page): Frame | undefined =>
  page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html") && f.parentFrame()?.url().includes("replayMode") !== true).at(-1);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const named = async (page: Page, name: string): Promise<number> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;
const whyNot = (page: Page, id: string): Promise<string | null> => page.evaluate((x) => (window as any).__hazbot.statement.whyNot(x), id);
const refusals = (page: Page) => page.evaluate(() => Object.fromEntries(Object.entries((window as any).__hazbot).filter(([k]) => /Refused$/.test(k))));

async function modelReady(page: Page, frame: string): Promise<void> {
  await expect(page.frameLocator(frame).locator("#interactive")).toHaveAttribute("data-connected", "1", { timeout: LOAD_MS });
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

async function bootLab(page: Page, query: string): Promise<void> {
  await page.goto(`/?${query}`, { timeout: LOAD_MS });
  await expect(page.locator(SIM)).toHaveCount(1, { timeout: LOAD_MS });
  await modelReady(page, SIM);
  await expect.poll(() => page.evaluate(() => typeof (window as any).__hazbot?.statement), { timeout: 30_000, intervals: [250] }).toBe("object");
}

// The student's Start/Pause or Reset (the Lab shell's own controls in `frame`), then the event in the record.
async function press(page: Page, frame: string, name: "StartedModel" | "StoppedModel" | "ReloadedModel"): Promise<void> {
  const before = await named(page, name);
  await page.frameLocator(frame).locator(name === "ReloadedModel" ? "#playback .reset" : "#playback .play-pause").click({ timeout: 30_000 });
  await expect.poll(() => named(page, name), { timeout: 30_000, intervals: [250] }).toBe(before + 1);
}
async function span(page: Page, frame: string): Promise<void> {
  await press(page, frame, "StartedModel");
  await page.waitForTimeout(1500);
  await press(page, frame, "StoppedModel");
  await press(page, frame, "ReloadedModel");
}

test.use({ viewport: { width: 1440, height: 900 } });

test("(i) Lab a2p5 without drafts=1: ST-F-043 and ST-F-044 refused before a span, posable after one; ST-F-044 posed in its approved words", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await bootLab(page, "sim=lab&page=a2p5&statements=1");
  expect(await refusals(page)).toEqual({});
  expect(await whyNot(page, "ST-F-043")).toBe(NO_RUN);
  expect(await whyNot(page, "ST-F-044")).toBe(NO_RUN);
  await span(page, SIM);
  expect(await whyNot(page, "ST-F-043")).toBeNull();
  expect(await whyNot(page, "ST-F-044")).toBeNull();
  await page.evaluate(() => (window as any).__hazbot.statement.pose("ST-F-044"));
  const card = page.getByTestId("statement-card");
  await expect(card).toHaveAttribute("data-statement", "ST-F-044", { timeout: 10_000 });
  await expect(card.getByText(words("ST-F-044"), { exact: true })).toBeVisible();
  const posed = (await record(page)).filter((e) => e.kind === "statement");
  expect(posed.map((e) => [e.statementId, e.words, e.rung])).toEqual([["ST-F-044", words("ST-F-044"), "a2p5"]]);
  await page.screenshot({ path: test.info().outputPath("g4-lab-a2p5-st-f-044.png") });
  expect(await refusals(page)).toEqual({});
  expect(errors).toEqual([]);
});

test("(ii) the open flood page with the Lab tab: ST-F-044 refused before a Lab span, posed after one (P3 (b))", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=flooding-model&page=open&open=1&companion=lab:a2p5&drafts=1&statements=1&facts=1&tiers=1", { timeout: LOAD_MS });
  await expect(page.locator(TAB("lab:a2p5"))).toBeEnabled({ timeout: LOAD_MS });
  await expect.poll(() => page.evaluate(() => typeof (window as any).__hazbot?.statement), { timeout: LOAD_MS, intervals: [250] }).toBe("object");
  expect(await whyNot(page, "ST-F-044")).toBe(NO_RUN);
  expect(await whyNot(page, "ST-F-034")).toBe("ST-F-034 is not a statement of this page (open)");
  await page.locator(TAB("lab:a2p5")).click({ timeout: 30_000 });
  await modelReady(page, LAB);
  await span(page, LAB);
  expect(await whyNot(page, "ST-F-043")).toBeNull();
  expect(await whyNot(page, "ST-F-044")).toBeNull();
  expect(await whyNot(page, "ST-F-034")).toBe("ST-F-034 is not a statement of this page (open)");
  await page.locator(TAB("host")).click({ timeout: 30_000 });
  await page.evaluate(() => (window as any).__hazbot.statement.pose("ST-F-044"));
  const card = page.getByTestId("statement-card");
  await expect(card).toHaveAttribute("data-statement", "ST-F-044", { timeout: 10_000 });
  await expect(card.getByText(words("ST-F-044"), { exact: true })).toBeVisible();
  const posed = (await record(page)).filter((e) => e.kind === "statement");
  expect(posed.map((e) => [e.statementId, e.words, e.rung])).toEqual([["ST-F-044", words("ST-F-044"), "open"]]);
  await page.screenshot({ path: test.info().outputPath("g4-open-lab-tab-st-f-044.png") });
  expect(await refusals(page)).toEqual({});
  expect(errors).toEqual([]);
});

test("(iii) Lab a2p5 without drafts=1: the L8 row R-lab-tour fires at the span's close, source rules, not marked drafts", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await bootLab(page, "sim=lab&page=a2p5&claims=1&statements=1&facts=1&tiers=1&situations=1");
  expect(await refusals(page)).toEqual({});
  expect(await page.evaluate(() => { const c = (window as any).__hazbot.floodChooser; return c ? [c.reader, c.drafts] : null; })).toEqual(["lab", false]);
  expect(await page.evaluate(() => (window as any).__hazbot.situationsDraftsOnly ?? null)).toBeNull();
  await span(page, SIM);
  const rules = async () => (await record(page)).filter((e) => e.kind === "action-dispatched" && e.source === "rules").map((e) => e.action.type);
  await expect.poll(rules, { timeout: RULE_MS, intervals: [250] }).toEqual(["lookAt", "pointAt", "pulse"]);
  await page.screenshot({ path: test.info().outputPath("g4-lab-a2p5-rules-tour.png") });
  await expect.poll(rules, { timeout: 15_000, intervals: [250] }).toEqual(["lookAt", "pointAt", "pulse", "clearPulse", "goHome"]);
  const decisions = await page.evaluate(() => (window as any).__hazbot.floodChooser.decisions());
  expect(decisions.map((d: any) => [d.row, d.claim, d.points, d.outcome])).toEqual([["R-lab-tour", "ST-F-010", ["starting-water-level"], "delivered"]]);
  expect((await record(page)).filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(await refusals(page)).toEqual({});
  expect(errors).toEqual([]);
});
