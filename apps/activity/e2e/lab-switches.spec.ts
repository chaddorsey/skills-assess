// Plan 019, unit G2d (docs/completion/019-G2d.md, tasks 1 and 2): the Lab browser checks before ask=1, revisit=1,
// starters=1 and situations=1 join the Lab's defaults profile, and the Lab's situations rows (plan 016 L8, PROPOSED) on
// their page mount.
//
//  1. a3p2 with the Lab's profile switches plus situations=1, ask=1, revisit=1, starters=1: the student (this spec,
//     pressing the shell's own controls) starts and pauses the model, which is advanced by its own animator step while
//     paused (295 steps, as lab-facts.spec.ts), starts it again until the page's periodic read records the ST-F-035
//     moment, pauses, and presses Reset (the span completes). The rules (R-lab-card) pose ST-F-035 on the card, through a
//     `support` of source `rules`, once the quiet interval after Reset has passed. With ask=1 the student's Agree opens
//     the run picker (a Lab run can bear on ST-F-035: the Lab's claims map; flood's says it cannot), and the answer cites
//     run 1. With revisit=1 the card's revisit reads the Lab's rule: no moment since the stance. starters=1: the words
//     box offers the Lab's starter words. No `pageerror`, no `*Refused` key.
//  2. a2p5 with situations=1: Start, Pause, Reset; the rules (R-lab-tour) play the Starting Water Level tour through the
//     single gate, source `rules`: look, point, ring the template pulldown, then clear and go home.
//  3. a2p5 with the profile on (`defaults=on`): situations=1, ask=1, revisit=1, starters=1 are added, the Lab's rows are
//     mounted, nothing refused; and an approved-only boot (`defaults=on&drafts=0`): since plan 019 G4 ("Rows yes",
//     2026-12-08) the rows are approved and still mounted, not marked drafts, no `*Refused` key (was: not mounted, the
//     reason on `situationsDraftsOnly`).
//     Plan 030 LB2 (named edit; docs/completion/030-LB2.md): the profile now adds intro=1 too (the owner's round-8
//     LB-default), so the one `*Refused` key is `introRefused` (nothing of the intro sequence on the Lab; the arc's
//     points are mounted); with intro=0 in the address: no intro=1, no arc handle, no `*Refused` key.
//
// The model never ends on its own (016-L0.md). Every wait is bounded; each test's timeout is at most 5 minutes.
import type { Frame, Page } from "@playwright/test";
import { FLOOD_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 180_000;
const READ_MS = 60_000;
const RULE_MS = 45_000;
const SWITCHES = "claims=1&statements=1&facts=1&tiers=1&situations=1&drafts=1";

const modelFrame = (page: Page): Frame | undefined => page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html")).at(-1);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const named = async (page: Page, name: string): Promise<number> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;
// Plan 030 LB2 (the owner's LB-default: intro=1 in the Lab's profile): the one `*Refused` key the profile now brings.
const LAB_INTRO_REFUSALS = {
  introRefused: "intro=1 is refused: the curriculum \"geo-flood-678\" has no intro triads (K18); nothing of the intro sequence is mounted (the arc's points are: this simulation has an arc reader)",
};
const refusals = (page: Page) => page.evaluate(() => Object.fromEntries(Object.entries((window as any).__hazbot).filter(([k]) => /Refused$/.test(k))));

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
  await expect.poll(() => page.evaluate(() => typeof (window as any).__hazbot?.statement), { timeout: 30_000, intervals: [250] }).toBe("object");
}

// The student's Start/Pause or Reset (the shell's own controls), then the event in the record.
async function press(page: Page, name: "StartedModel" | "StoppedModel" | "ReloadedModel"): Promise<void> {
  const before = await named(page, name);
  await page.frameLocator(SIM).locator(name === "ReloadedModel" ? "#playback .reset" : "#playback .play-pause").click({ timeout: 30_000 });
  await expect.poll(() => named(page, name), { timeout: 30_000, intervals: [250] }).toBe(before + 1);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("a3p2: the rules pose ST-F-035 after the moment and Reset; ask=1 opens the run picker; revisit=1 reads the Lab's rule; starters", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, `sim=lab&page=a3p2&${SWITCHES}&ask=1&revisit=1&starters=1`);
  expect(await refusals(page)).toEqual({});
  expect(await page.evaluate(() => (window as any).__hazbot.floodChooser.reader)).toBe("lab");
  await expect(page.getByTestId("flood-words-starter")).toBeVisible({ timeout: 30_000 });
  await press(page, "StartedModel");
  await press(page, "StoppedModel");
  for (let i = 0; i < 5; i++) {
    await modelFrame(page)!.evaluate(() => {
      const m = (window as any).APP;
      for (let k = 0; k < 59; k++) m.anim.step();
    });
  }
  await press(page, "StartedModel");
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "time-course" && e.sim === "lab" && e.readAt === "moment").length, { timeout: READ_MS, intervals: [250] }).toBe(1);
  await press(page, "StoppedModel");
  // The span is open: nothing posed yet (the card waits for the span's close).
  expect((await record(page)).filter((e) => e.kind === "support")).toEqual([]);
  await press(page, "ReloadedModel");
  const reset = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ReloadedModel").at(-1);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "support").length, { timeout: RULE_MS, intervals: [250] }).toBe(1);
  const support = (await record(page)).find((e) => e.kind === "support");
  console.log("G2D-LAB-SUPPORT", JSON.stringify(support), `${support.at - reset.at} ms after Reset`);
  expect(support).toMatchObject({ source: "rules", presenter: "activity", target: "ST-F-035", intent: "compare", rung: "a3p2" });
  expect(support.decisionKey).toMatch(/^R-lab-card:/);
  const card = page.getByTestId("statement-card");
  await expect(card).toHaveAttribute("data-statement", "ST-F-035", { timeout: 10_000 });
  await expect(card.getByText(FLOOD_STATEMENTS.find((s) => s.id === "ST-F-035")!.words, { exact: true })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("lab-a3p2-rules-card.png") });
  // ask=1: Agree opens the run picker (a Lab run can bear on ST-F-035).
  await card.getByTestId("statement-agree").click({ timeout: 30_000 });
  await expect(card.getByTestId("statement-run")).toBeVisible({ timeout: 10_000 });
  // The picker starts on "Choose a run"; the student picks run 1.
  await card.getByTestId("statement-run").selectOption({ index: 1 });
  await card.getByTestId("statement-use-run").click({ timeout: 30_000 });
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response !== null).length, { timeout: 30_000 }).toBe(1);
  const answer = (await record(page)).find((e) => e.kind === "statement" && e.response !== null);
  expect(answer).toMatchObject({ statementId: "ST-F-035", response: "agree", evidence: [{ kind: "run", run: 1 }], supportSeq: support.seq });
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "uptake").map((e) => [e.supportSeq, e.outcome]), { timeout: 10_000 }).toEqual([[support.seq, "taken"]]);
  // revisit=1: the Lab's rule (flood's would say "ST-F-035 is not a statement of this page (a3p2)").
  const startedSeq = (await record(page)).find((e) => e.kind === "student-event" && e.name === "StartedModel").seq;
  expect(await page.evaluate((s) => (window as any).__hazbot.statement.revisitWhyNot("ST-F-035", s), startedSeq)).toBe(
    "no run on a3p2 has met ST-F-035's seen-enough moment since the latest stance on it",
  );
  const decisions = await page.evaluate(() => (window as any).__hazbot.floodChooser.decisions());
  console.log("G2D-LAB-DECISIONS", JSON.stringify(decisions));
  expect(decisions.map((d: any) => [d.row, d.claim, d.outcome])).toEqual([["R-lab-card", "ST-F-035", "delivered"]]);
  expect(await refusals(page)).toEqual({});
  expect(errors).toEqual([]);
});

test("a2p5: at the span's close the rules play the Starting Water Level tour through the single gate", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, `sim=lab&page=a2p5&${SWITCHES}`);
  expect(await refusals(page)).toEqual({});
  await press(page, "StartedModel");
  await page.waitForTimeout(1500);
  await press(page, "StoppedModel");
  await press(page, "ReloadedModel");
  const rules = async () => (await record(page)).filter((e) => e.kind === "action-dispatched" && e.source === "rules").map((e) => e.action.type);
  await expect.poll(rules, { timeout: RULE_MS, intervals: [250] }).toEqual(["lookAt", "pointAt", "pulse"]);
  await page.screenshot({ path: test.info().outputPath("lab-a2p5-rules-tour.png") });
  await expect.poll(rules, { timeout: 15_000, intervals: [250] }).toEqual(["lookAt", "pointAt", "pulse", "clearPulse", "goHome"]);
  const first = (await record(page)).find((e) => e.kind === "action-dispatched" && e.source === "rules");
  expect(first.action).toEqual({ type: "lookAt", target: { kind: "anchor", id: "template-pulldown" } });
  expect((await record(page)).filter((e) => e.kind === "action-rejected")).toEqual([]);
  const decisions = await page.evaluate(() => (window as any).__hazbot.floodChooser.decisions());
  expect(decisions.map((d: any) => [d.row, d.claim, d.points, d.outcome])).toEqual([["R-lab-tour", "ST-F-010", ["starting-water-level"], "delivered"]]);
  expect(errors).toEqual([]);
});

// Unit G4 (owner, 2026-12-08, "Rows yes"; docs/completion/019-G4.md; was the test name "…; drafts=0: not mounted, nothing refused", with floodChooser null and
// situationsDraftsOnly 'situations=1 does nothing here: the curriculum "geo-flood-678" has its situations proposed, not
// approved (shown only with drafts=1)'): the Lab's rows are approved, so an approved-only boot mounts them unmarked.
test("a2p5 with the profile on: the four switches added, the Lab's rows mounted, nothing refused; drafts=0: still mounted, not marked drafts, nothing refused", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "sim=lab&page=a2p5&defaults=on");
  const added = (await page.evaluate(() => (window as any).__hazbot.defaults)).added as string[];
  for (const k of ["ask=1", "revisit=1", "starters=1", "situations=1"]) expect(added).toContain(k);
  expect(added).not.toContain("triads=1");
  // Plan 030 LB2 (added): intro=1 is in the Lab's profile (the owner's LB-default), for the arc's points only.
  expect(added).toContain("intro=1");
  expect(await page.evaluate(() => (window as any).__hazbot.floodChooser?.reader ?? null)).toBe("lab");
  // Plan 030 LB2 (named edit; was {}): the one stated key, that nothing of the intro sequence is mounted on the Lab.
  expect(await refusals(page)).toEqual(LAB_INTRO_REFUSALS);
  await boot(page, "sim=lab&page=a2p5&defaults=on&drafts=0");
  expect(await page.evaluate(() => { const c = (window as any).__hazbot.floodChooser; return c ? [c.reader, c.drafts] : null; })).toEqual(["lab", false]);
  expect(await page.evaluate(() => (window as any).__hazbot.situationsDraftsOnly ?? null)).toBeNull();
  // Plan 030 LB2 (named edit; was {}): as above.
  expect(await refusals(page)).toEqual(LAB_INTRO_REFUSALS);
  // Plan 030 LB2 (added): intro=0 in the address turns it off: no intro=1 added, no arc handle, no refusal key.
  await boot(page, "sim=lab&page=a2p5&defaults=on&intro=0");
  expect((await page.evaluate(() => (window as any).__hazbot.defaults)).added as string[]).not.toContain("intro=1");
  expect(await page.evaluate(() => (window as any).__hazbot.arc ?? null)).toBeNull();
  expect(await refusals(page)).toEqual({});
  expect(errors).toEqual([]);
});
