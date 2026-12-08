// Plan 019, unit G3b (the owner's hand-over answer of 2026-12-08, item 6 = A: "add an attach control on flood's words
// box, mirroring wildfire's thinking box"; docs/completion/019-G3b.md): the descriptor
// `linked-mechanism-and-effect-with-evidence` in the teacher report, over a record written WHOLLY through the page.
//
// As e2e/g2e-linked-report.spec.ts (left unedited), with `attach=1` added to its switches: on
// `page=open&open=1&companion=lab:a2p5&drafts=1&statements=1&facts=1&attach=1`, the student, through the page: starts,
// pauses and saves a flood run; presses the Lab tab, starts and pauses the Lab model (advanced by its own animator step
// while paused) and saves it; writes an idea in the flood words box ("What I think") and saves it; then, in the same
// box, presses "Attach saved runs", checks the Lab item and the flood run, chooses "supports it" for each, and presses
// "Attach". Nothing is appended by the test: the two `attachment` entries are the page's (features/attach-control.ts,
// through features/thinking.ts `planAttach`).
//
// Then, as g2e-linked-report.spec.ts: the offline replay (extractor, packets, rule set 2, assembly) over the record as
// one learner on activity flooding-model/open, the report file, scripts/ct-pages.mjs's three pages, and the learner
// card in the browser: indicator 3.2 on the open activity lists the item with the owner's words. The same record
// without its attachment entries yields no such item, and every rating is the same with and without them.
//
// The spec plays the student only. Every wait is bounded; the test's timeout is 5 minutes.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Frame, Page } from "@playwright/test";
import { DESCRIPTORS, readCtRuleSet, reportFile, reportFileText } from "@hazbot/reporting";
import { replay } from "../src/sims/reporting-replay/replay";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LAB = '[data-testid="companion-frame"]';
const TAB = (id: string) => `[data-testid="companion-tab"][data-tab="${id}"]`;
const FLOOD_PATH = "/sim/flooding-model/index.html";
const PAGE_URL = "/?sim=flooding-model&page=open&open=1&companion=lab:a2p5&drafts=1&statements=1&facts=1&attach=1";
const D = "linked-mechanism-and-effect-with-evidence";
const WORDS = DESCRIPTORS.find((d) => d.id === D)!.description;
const LEARNER = "learner-g3b";
const TEST_MS = 300_000;
const LOAD_MS = 150_000;
const STEP_MS = 60_000;
const LAB_TICKS = 150;
const T0 = Date.now();
const step = (name: string): void => console.log(`G3B-STEP ${Math.round((Date.now() - T0) / 1000)}s ${name}`);

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const named = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FLOOD_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const labModel = (page: Page): Frame | undefined =>
  page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html") && f.parentFrame()?.url().includes("replayMode") !== true).at(-1);

async function pressIn(page: Page, frame: string, selector: string, name: string): Promise<any> {
  const before = (await named(page, name)).length;
  await page.frameLocator(frame).locator(selector).click({ timeout: 30_000 });
  await page.mouse.move(0, 0);
  await expect.poll(async () => (await named(page, name)).length, { timeout: STEP_MS, intervals: [250] }).toBe(before + 1);
  return (await named(page, name)).at(-1);
}

async function saveRun(page: Page, startedSeq: number): Promise<any> {
  await page.getByTestId("saved-runs-save-run").click({ timeout: 30_000 });
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === startedSeq) ?? null, { timeout: STEP_MS }).not.toBeNull();
  await page.keyboard.press("Escape");
  return (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === startedSeq);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("G3b: a student attaches a Lab item and a flood run to one open-page idea; the learner card shows the linked-piece descriptor", async ({ page, context }) => {
  test.setTimeout(TEST_MS);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(PAGE_URL, { timeout: LOAD_MS });
  const floodStart = page.frameLocator(SIM).locator('[data-testid="start-stop-button"]');
  await expect(floodStart).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(floodStart).toBeEnabled({ timeout: LOAD_MS });
  await expect(page.locator(".saved-runs")).toBeVisible({ timeout: LOAD_MS });
  await expect(page.getByTestId("flood-words")).toBeVisible({ timeout: LOAD_MS });
  step("booted");

  // The flood run: started, paused, saved.
  const flood = await pressIn(page, SIM, '[data-testid="start-stop-button"]', "SimulationStarted");
  await page.waitForTimeout(1500);
  await pressIn(page, SIM, '[data-testid="start-stop-button"]', "SimulationStopped");
  const floodSaved = await saveRun(page, flood.seq);
  expect(floodSaved.frame).toBeUndefined();
  step("flood saved");

  // The Lab run (setup a2p5): started, paused, advanced by its own step, saved.
  await page.locator(TAB("lab:a2p5")).click({ timeout: 30_000 });
  await expect(page.frameLocator(LAB).locator("#interactive")).toHaveAttribute("data-connected", "1", { timeout: LOAD_MS });
  await expect
    .poll(async () => (await labModel(page)?.evaluate(() => {
      const m = (window as any).APP;
      return Boolean(m && m.template && m.world && m.patches && m.patches.some((p: any) => p.type !== "sky"));
    })) ?? false, { timeout: LOAD_MS, intervals: [500] })
    .toBe(true);
  const lab = await pressIn(page, LAB, "#playback .play-pause", "StartedModel");
  await pressIn(page, LAB, "#playback .play-pause", "StoppedModel");
  for (;;) {
    const t = await labModel(page)!.evaluate((target) => {
      const m = (window as any).APP;
      const stop = performance.now() + 2000;
      while (m.anim.ticks < target && performance.now() < stop) m.anim.step();
      return m.anim.ticks as number;
    }, LAB_TICKS);
    if (t >= LAB_TICKS) break;
  }
  const labSaved = await saveRun(page, lab.seq);
  expect(labSaved).toMatchObject({ frame: "lab", itemKind: "run", page: "open" });
  step("lab saved");

  // The idea, in the flood words box ("What I think").
  await page.getByTestId("flood-words-text").fill("When the ground is full of water, rain runs off and the town floods.");
  await page.getByTestId("flood-words-save").click();
  await expect(page.getByTestId("flood-words-status")).toHaveText("Saved.", { timeout: STEP_MS });
  const entries = await record(page);
  const idea = entries.filter((e) => e.kind === "thinking" && e.box === "think").at(-1);
  expect(idea).toMatchObject({ rung: "open", box: "think" });
  expect(entries.every((e) => e.kind === "session" || e.rung === "open")).toBe(true);
  step("idea saved");
  expect(errors).toEqual([]);

  // The attach control, through the page: both saved items, each "supports it", to the idea.
  await expect(page.getByTestId("flood-words-attach-open")).toBeEnabled({ timeout: STEP_MS });
  await page.getByTestId("flood-words-attach-open").click();
  await expect(page.getByTestId("flood-words-picker")).toBeVisible({ timeout: STEP_MS });
  await expect(page.getByTestId("flood-words-picker-item")).toHaveCount(2, { timeout: STEP_MS });
  for (const item of [labSaved.item, floodSaved.item]) {
    await page.locator(`[data-testid="flood-words-picker-check"][data-item="${item}"]`).check();
    await page.locator(`[data-testid="flood-words-picker-stance"][data-item="${item}"]`).selectOption("supports");
  }
  await expect(page.getByTestId("flood-words-picker-attach")).toBeEnabled({ timeout: STEP_MS });
  await page.getByTestId("flood-words-picker-attach").click();
  await expect(page.getByTestId("flood-words-attached-item")).toHaveCount(2, { timeout: STEP_MS });
  console.log("G3B-ATTACHED", JSON.stringify(await page.getByTestId("flood-words-attached-item").allInnerTexts()));
  const linked = await record(page);
  const attachments = linked.filter((e) => e.kind === "attachment");
  expect(attachments.map(({ rung, op, item, stance, thinkingSeq }) => ({ rung, op, item, stance, thinkingSeq }))).toEqual(
    [labSaved.item, floodSaved.item].map((item) => ({ rung: "open", op: "attach", item, stance: "supports", thinkingSeq: idea.seq })),
  );
  // The existing entry shape (evidence/saved.ts `orderedSavedRun`, then the record's assistance stamp).
  for (const a of attachments) expect(Object.keys(a)).toEqual(["seq", "at", "rung", "kind", "op", "item", "stance", "thinkingSeq", "assistance", "supportSeq"]);
  expect(linked.filter((e) => e.kind === "thinking")).toHaveLength(entries.filter((e) => e.kind === "thinking").length);
  console.log("G3B-ATTACHMENTS", JSON.stringify(attachments));
  step("attached");
  expect(errors).toEqual([]);
  const bareEntries = linked.filter((e) => e.kind !== "attachment");
  const sessionId = entries.find((e) => e.kind === "session").sessionId as string;

  // The report: the offline replay over the record as one learner on flooding-model/open, rule set 2.
  const ruleSet = readCtRuleSet(JSON.parse(readFileSync(new URL("../../../packages/reporting/rules/ct-rules-2.json", import.meta.url), "utf8")));
  const run = (e: any[]) => replay([{ source: "e2e g3b open", sim: "flooding-model", page: "open", learner: LEARNER, sessionId, entries: e }], ruleSet);
  const result = run(linked);
  const bare = run(bareEntries);
  const mine = result.report.items.filter((i) => i.descriptor === D);
  console.log("G3B-ITEMS", JSON.stringify(mine));
  expect(mine).toHaveLength(1);
  expect(mine[0]!.facets).toEqual({ mechanism: ["ST-F-034"], effect: ["ST-F-011"], sims: ["lab", "flooding-model"] });
  expect(mine[0]!.bearsOn.map((b) => `${b.framework}/${b.indicator}`)).toEqual(["critical-thinking/3.2"]);
  expect(bare.report.items.filter((i) => i.descriptor === D)).toEqual([]);
  const view = (r: any) => `${r.framework}/${r.indicator} ${r.scope.kind} ${r.state} ${"level" in r ? r.level : "-"} ${r.rule}`;
  expect(result.records[0]!.ratings.map(view)).toEqual(bare.records[0]!.ratings.map(view));
  console.log("G3B-RATINGS", JSON.stringify(result.records[0]!.ratings.map(view)));

  // The three pages, served by route; the learner card shows the item under 3.2 on the open activity.
  const file = reportFile(result.report, result.profile, ruleSet);
  const out = mkdtempSync(join(tmpdir(), "ct-pages-g3b-"));
  const jsonPath = join(out, "report.json");
  writeFileSync(jsonPath, reportFileText(file));
  const gen = await import(pathToFileURL(new URL("../../../scripts/ct-pages.mjs", import.meta.url).pathname).href);
  const pagesDir = join(out, "pages");
  gen.generate({ input: jsonPath, outDir: pagesDir });
  const viewer = await context.newPage();
  viewer.on("pageerror", (e) => errors.push(String(e)));
  await viewer.route("**/ct-report/*", (route) => {
    const name = new URL(route.request().url()).pathname.split("/").pop()!;
    return route.fulfill({ status: 200, contentType: "text/html", body: readFileSync(join(pagesDir, name), "utf8") });
  });
  await viewer.goto(`/ct-report/learner-card.html#${LEARNER}`);
  await expect(viewer.getByRole("heading", { name: `Learner card: ${LEARNER}` })).toBeVisible();
  const shown = viewer.locator(`.ind[data-ind="3.2"] .act[data-page="open"] li.ev[data-item-id="${mine[0]!.id}"]`);
  await expect(shown).toHaveCount(1);
  await expect(shown.locator(".evdesc")).toHaveText(WORDS);
  expect(await shown.getAttribute("data-seqs")).toBe(mine[0]!.seqs.join(","));
  console.log("G3B-SHOWN", JSON.stringify(await shown.innerText()));
  expect(errors).toEqual([]);
});
