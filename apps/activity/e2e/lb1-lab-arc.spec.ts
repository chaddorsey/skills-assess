// Plan 030 LB (docs/completion/030-LB.md; the owner's C-lab-pages = stage-2: the Lab's two pages are ADAPT pages) and
// plan 030 LB2 (docs/completion/030-LB2.md; the owner's round-8 answers LB-bring-back = run-end, LB-default =
// after-bring-back, LB-budget = exempt): the arc's adapt point on the Lab, in a browser, with the Lab's defaults profile
// on (`defaults=on`; the Playwright build has the profile off), which now holds intro=1.
// Named edits in LB2: LB's test 1 had `intro=1` in the address and put ST-F-035's card up a second time by the card's
// debug handle (`__hazbot.statement.pose`) for a second answer; LB2's walk has NO debug handle and ONE answer. LB's test 2
// asserted that the profile had no intro; it now asserts intro=0 and the profile off. Pictures go to 030-LB2-shots/.
//  1. a3p2, by default (`defaults=on`, nothing else): run 1 (Start, Pause, the model advanced 295 steps by its own
//     animator while paused, as lab-facts.spec.ts does, Start until the page records ST-F-035's moment read, Pause,
//     Reset); the rules (R-lab-card) pose ST-F-035; the student agrees citing run 1 (and skips "Why?"); run 2 the same,
//     and its Reset ENDS it -> R-adapt delivered: Hazbot's wordless point and the ring at "Test this" on ST-F-035's card
//     (pointAt page:test-this, pulse page:test-this), raised at run 2's ReloadedModel.
//  2. a3p2 with `intro=0` in the address, the same walk: no arc handle, no R-adapt, no point at "Test this". And the
//     profile off with no intro (the Playwright build's default): no arc handle.
//  3. a2p5, by default: real runs for the readers' tests. A Low run (rain as the page starts it) runs until the page
//     records a moment read (bank rain in the river, ST-F-043), is paused, advanced to about 1,200 model ticks, read
//     again, and the Starting Water Level menu is set to High (which ends the span); a High run is advanced to about
//     1,100 ticks and read (water at the surface on a bank: ST-F-034, ST-F-044; with the Low run, ST-F-010's pair).
//     Asserted: the reads the readers need are in the record. With HAZBOT_LB_WRITE=1 (and only then) the records of
//     tests 1 and 3 are written to fixtures/lab/lb-a3p2.json and lb-a2p5.json (read by
//     sims/lab/facts/arc-reader-recorded.test.ts; LB2 did not rewrite them).
// The model never ends on its own (016-L0.md). Every test is held to 5 minutes; every wait is bounded.
import { mkdirSync, writeFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 120_000;
const READ_MS = 60_000;
const RULE_MS = 60_000;
const STEP_MS = 15_000;
const SHOTS = new URL("../../../docs/completion/030-LB2-shots/", import.meta.url);
const FIXTURES = new URL("../../../fixtures/lab/", import.meta.url);
const WRITE = process.env.HAZBOT_LB_WRITE === "1";

const note = (label: string, v: unknown) => console.log(`LAB-LB ${label} ${JSON.stringify(v)}`);
const modelFrame = (page: Page): Frame | undefined => page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html")).at(-1);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const labReads = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "time-course" && e.sim === "lab");
const named = async (page: Page, name: string): Promise<number> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;
const decisions = async (page: Page): Promise<string[]> =>
  ((await page.evaluate(() => (window as any).__hazbot.floodChooser?.decisions?.() ?? [])) as any[]).map((d) => `${d.row} ${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const dispatched = async (page: Page): Promise<string[]> =>
  (await record(page)).filter((e) => e.kind === "action-dispatched").map((e) => `${e.action.type} ${e.action.target?.id ?? e.action.anchor ?? ""}`.trim());
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(name, SHOTS).pathname });
};
const writeFixture = async (page: Page, name: string, about: string) => {
  if (!WRITE) return;
  mkdirSync(FIXTURES, { recursive: true });
  writeFileSync(new URL(name, FIXTURES), JSON.stringify({ about, entries: await record(page) }, null, 1) + "\n");
};

async function boot(page: Page, query: string, card = true): Promise<void> {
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
  // LB2: with the profile off (no statements=1) the page has no card to wait for.
  if (card) await expect.poll(() => page.evaluate(() => typeof (window as any).__hazbot?.statement), { timeout: 30_000, intervals: [250] }).toBe("object");
}

// The student's Start/Pause or Reset (the shell's own controls), then the event in the record.
async function press(page: Page, name: "StartedModel" | "StoppedModel" | "ReloadedModel"): Promise<void> {
  const before = await named(page, name);
  await page.frameLocator(SIM).locator(name === "ReloadedModel" ? "#playback .reset" : "#playback .play-pause").click({ timeout: 30_000 });
  await expect.poll(() => named(page, name), { timeout: 30_000, intervals: [250] }).toBe(before + 1);
}
// The model advanced by its own animator while paused, in evaluations of at most 59 steps.
async function advance(page: Page, steps: number): Promise<number> {
  for (let left = steps; left > 0; left -= 59) {
    const n = Math.min(59, left);
    await modelFrame(page)!.evaluate((k) => {
      const m = (window as any).APP;
      for (let i = 0; i < k; i++) m.anim.step();
    }, n);
  }
  return modelFrame(page)!.evaluate(() => (window as any).APP.anim.ticks as number);
}

// One a3p2 run that shows ST-F-035: Start, Pause, 295 steps, Start until a new moment read, Pause, Reset.
async function a3p2Run(page: Page): Promise<void> {
  const moments = (await labReads(page)).filter((e) => e.readAt === "moment").length;
  await press(page, "StartedModel");
  await press(page, "StoppedModel");
  await advance(page, 295);
  await press(page, "StartedModel");
  await expect.poll(async () => (await labReads(page)).filter((e) => e.readAt === "moment").length, { timeout: READ_MS, intervals: [250] }).toBe(moments + 1);
  await press(page, "StoppedModel");
  await press(page, "ReloadedModel");
}

// Agree on the card shown, citing run `n` in its picker; "Why?" skipped when it opens. Returns what was done.
async function agree(page: Page, n: number): Promise<string> {
  const card = page.getByTestId("statement-card");
  await card.getByTestId("statement-agree").click({ timeout: STEP_MS });
  const picker = card.getByTestId("statement-run");
  await expect(picker).toBeVisible({ timeout: STEP_MS });
  const options = await picker.locator("option").evaluateAll((os) => os.map((o) => ({ value: (o as HTMLOptionElement).value, text: o.textContent ?? "" })));
  const chosen = options.find((o) => o.value !== "" && new RegExp(`\\b${n}\\b`).test(o.text)) ?? options.filter((o) => o.value !== "").at(-1)!;
  await picker.selectOption(chosen.value, { timeout: STEP_MS });
  await card.getByTestId("statement-use-run").click({ timeout: STEP_MS });
  const skip = card.getByTestId("statement-why-skip");
  await expect(skip).toBeVisible({ timeout: STEP_MS });
  await skip.click({ timeout: STEP_MS });
  return `agreed, cited "${chosen.text}", skipped Why?`;
}

// Test 1 and 2's walk on a3p2: run 1, the rules' card, ONE answer, run 2 (ended by its Reset). No debug handle.
async function a3p2Walk(page: Page): Promise<number> {
  await a3p2Run(page);
  await expect.poll(async () => (await decisions(page)).filter((d) => d.startsWith("R-lab-card")), { timeout: RULE_MS, intervals: [500] }).toEqual(["R-lab-card ST-F-035 delivered"]);
  const card = page.getByTestId("statement-card");
  await expect(card).toHaveAttribute("data-statement", "ST-F-035", { timeout: STEP_MS });
  note("answer 1", await agree(page, 1));
  await expect(card.getByTestId("statement-test")).toBeVisible({ timeout: STEP_MS });
  const beforeRun2 = (await record(page)).at(-1).seq;
  await a3p2Run(page);
  const answers = (await record(page)).filter((e) => e.kind === "statement" && e.response !== null).map((e) => [e.statementId, e.response, e.evidence]);
  note("answers", answers);
  expect(answers).toEqual([["ST-F-035", "agree", [{ kind: "run", run: 1 }]]]);
  return beforeRun2;
}

test.use({ viewport: { width: 1440, height: 900 } });

test("LB2 a3p2 by default: ST-F-035 answered once after run 1, shown again by run 2, run 2 ends -> the ring at Test this on its card", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "sim=lab&page=a3p2&defaults=on");
  const state = await page.evaluate(() => ({ added: (window as any).__hazbot.defaults.added, arc: (window as any).__hazbot.arc?.stages ?? null, introRefused: (window as any).__hazbot.introRefused ?? null, arcRefused: (window as any).__hazbot.arcRefused ?? null, reader: (window as any).__hazbot.floodChooser?.reader ?? null }));
  note("state", state);
  expect(state.added).toContain("intro=1");
  expect(state.arc).toEqual({ introPages: 2, adaptUntilPage: 4, places: { a2p5: "a2p6", a3p2: "a3p4" } });
  expect(state.reader).toBe("lab");
  expect(state.arcRefused).toBeNull();
  expect(state.introRefused).toMatch(/nothing of the intro sequence is mounted \(the arc's points are/);
  const beforeRun2 = await a3p2Walk(page);
  await expect.poll(async () => (await decisions(page)).filter((d) => d.startsWith("R-adapt")), { timeout: RULE_MS, intervals: [500] }).toEqual(["R-adapt ST-F-035 delivered"]);
  await expect.poll(async () => (await dispatched(page)).filter((d) => d.endsWith("page:test-this")), { timeout: STEP_MS, intervals: [250] }).toEqual(["lookAt page:test-this", "pointAt page:test-this", "pulse page:test-this"]);
  const carried = await page.evaluate(() => (window as any).__hazbot.arc.carried());
  note("carried", carried);
  note("decisions", await decisions(page));
  // Raised at run 2's end (its Reset: a ReloadedModel after run 2 began), not at an answer; one posing, one answer.
  const rec = await record(page);
  const key = ((await page.evaluate(() => (window as any).__hazbot.floodChooser.decisions())) as any[]).find((d) => d.row === "R-adapt").decisionKey as string;
  const trigger = rec.find((e) => e.seq === Number(key.split(":")[1]));
  note("trigger", { seq: trigger?.seq, kind: trigger?.kind, name: trigger?.name, beforeRun2 });
  expect(trigger).toMatchObject({ kind: "student-event", name: "ReloadedModel" });
  expect(trigger.seq).toBeGreaterThan(beforeRun2);
  expect(rec.filter((e) => e.kind === "statement" && e.response === null).map((e) => e.statementId)).toEqual(["ST-F-035"]);
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", "ST-F-035");
  await expect(page.getByTestId("statement-card").getByTestId("statement-test")).toBeVisible();
  await page.waitForTimeout(800);
  await shot(page, "01-a3p2-default-adapt-ring.png");
  // No word from Hazbot.
  expect(rec.filter((e) => e.seq > beforeRun2 && e.kind === "action-dispatched" && (e.action.type === "say" || e.action.type === "setPrompt"))).toEqual([]);
  await writeFixture(page, "lb-a3p2.json", "Plan 030 LB: the record of e2e/lb1-lab-arc.spec.ts test 1 (Lab a3p2, defaults=on): two real runs that showed ST-F-035 (295 model steps while paused, then the page's periodic read), the card's answer, the adapt point. Read by apps/activity/src/sims/lab/facts/arc-reader-recorded.test.ts.");
  expect(errors).toEqual([]);
});

test("LB2 a3p2 with intro=0: the same walk, nothing of the arc; and the profile off with no intro: no arc", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "sim=lab&page=a3p2", false);
  const profileOff = await page.evaluate(() => ({ added: (window as any).__hazbot.defaults?.added ?? [], arc: (window as any).__hazbot.arc ?? null, introRefused: (window as any).__hazbot.introRefused ?? null }));
  note("profile off", profileOff);
  expect(profileOff.added).toEqual([]);
  expect(profileOff.arc).toBeNull();
  expect(profileOff.introRefused).toBeNull();
  await boot(page, "sim=lab&page=a3p2&defaults=on&intro=0");
  const off = await page.evaluate(() => ({ added: (window as any).__hazbot.defaults.added, arc: (window as any).__hazbot.arc ?? null, introRefused: (window as any).__hazbot.introRefused ?? null }));
  note("intro=0", off);
  expect(off.added).not.toContain("intro=1");
  expect(off.arc).toBeNull();
  expect(off.introRefused).toBeNull();
  await a3p2Walk(page);
  // Past the moment R-adapt would have come (the quiet interval after run 2's end, 20 s, and more).
  await page.waitForTimeout(30_000);
  const d = await decisions(page);
  note("decisions", d);
  expect(d).toEqual(["R-lab-card ST-F-035 delivered"]);
  expect((await dispatched(page)).filter((x) => x.endsWith("page:test-this"))).toEqual([]);
  await shot(page, "02-a3p2-intro-0.png");
  expect(errors).toEqual([]);
});

test("LB a2p5 (by default): a Low run and a High run of the same rain, read for the readers (ST-F-043, ST-F-034/044, ST-F-010)", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "sim=lab&page=a2p5&defaults=on");
  const shell = page.frameLocator(SIM);
  // Low (the page's starting level): run in real time until a moment read (bank rain in the river).
  await press(page, "StartedModel");
  await expect.poll(async () => (await labReads(page)).filter((e) => e.readAt === "moment").length, { timeout: 90_000, intervals: [500] }).toBeGreaterThanOrEqual(1);
  await press(page, "StoppedModel");
  const lowTicks = await advance(page, Math.max(0, 1200 - (await modelFrame(page)!.evaluate(() => (window as any).APP.anim.ticks as number))));
  await press(page, "StartedModel");
  await page.waitForTimeout(2500);
  await press(page, "StoppedModel");
  note("low ticks", lowTicks);
  // The Starting Water Level menu to High (it reloads the model: the Low span ends, completed).
  const reloads = await named(page, "ReloadedModel");
  await shell.locator("#templatePulldown select").selectOption({ label: "High" });
  await expect.poll(() => named(page, "ReloadedModel"), { timeout: 30_000, intervals: [250] }).toBe(reloads + 1);
  await expect
    .poll(async () => String((await modelFrame(page)?.evaluate(() => (window as any).APP?.template).catch(() => null)) ?? ""), { timeout: LOAD_MS, intervals: [250] })
    .toContain("high");
  await press(page, "StartedModel");
  await press(page, "StoppedModel");
  const highTicks = await advance(page, 1100);
  note("high ticks", highTicks);
  const moments = (await labReads(page)).filter((e) => e.readAt === "moment").length;
  await press(page, "StartedModel");
  await expect.poll(async () => (await labReads(page)).filter((e) => e.readAt === "moment").length, { timeout: READ_MS, intervals: [250] }).toBeGreaterThan(moments);
  await press(page, "StoppedModel");
  await press(page, "ReloadedModel");
  const reads = (await labReads(page)).map((e) => ({ seq: e.seq, readAt: e.readAt, endedSeq: e.endedSeq, ticks: e.ticks, template: e.template, standing: e.standingBankColumns, bankRainInRiver: e.bankRainInRiver }));
  for (const r of reads) note("read", r);
  const starts = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "StartedModel").map((e) => ({ seq: e.seq, data: e.data }));
  note("starts", starts);
  // What the readers need is in the record: bank rain in the river in the Low span; water at the surface at High.
  expect(reads.some((r) => r.template?.includes("low") && (r.bankRainInRiver ?? 0) > 0)).toBe(true);
  expect(reads.some((r) => r.template?.includes("high") && (r.standing ?? 0) > 0)).toBe(true);
  await shot(page, "03-a2p5-high-run.png");
  await writeFixture(page, "lb-a2p5.json", "Plan 030 LB: the record of e2e/lb1-lab-arc.spec.ts test 3 (Lab a2p5, defaults=on&intro=1 in LB): a real Low run (real time to bank rain in the river, then advanced by the model's own steps while paused) and a real High run (advanced by the model's own steps while paused), same rain. Read by apps/activity/src/sims/lab/facts/arc-reader-recorded.test.ts.");
  expect(errors).toEqual([]);
});
