// Plan 019, unit F2 (docs/completion/019-F2.md): on wildfire's a2p5 with the causal engine, the evidence request, "Why?"
// and bringing a claim back (plan 018 I2 and I4's affordances, reused on wildfire: OD7, OD8, OD9), behind
// `ask=1&revisit=1&drafts=1&engine=causal`.
//
// Completed runs are RECORDED, not played. This spec may not wait for a run's natural end (the orchestrator's limit for
// F2: "Wildfire runs can be long: pause at a fixed hour, and never wait for a natural end"), and the card's picker, its
// "None of these" and OD9's moment all need a COMPLETED run (evidence/runs.ts: only `SimulationEnded` "ByItself"
// completes one). So the record is given its completed runs as stored entries before a load, from the recorded payloads
// of fixtures/wildfire-model/evidence-statement.jsonl (a real run's `SimulationStarted` and `SimulationEnded`): run 1
// before the first load, run 2 before a reload. Everything else is live: the card, the answers, the "Why?" reply, and a
// live run that the student starts and pauses at a fixed hour.
//
//  1. Run 1 is in the record. ST-W-012 posed through the debug handle; Agree, "None of these", a "Why?" reply: one
//     uncited answer (noEvidence "none-of-these") and one `rationale` entry. Not yet bringable back.
//  2. A live run: a spark in each zone (the simulation's own test hook), Start, Pause at simulated hour 2 or later. The
//     fire is still spreading then, so the pause is no seen-enough moment (OD9, provisional); Restart abandons it.
//  3. Run 2 (recorded) completes after the stance; the page is reloaded. OD9's moment for ST-W-012 is run 2's natural
//     end; the debug handle brings ST-W-012 back beside it: the card shows the earlier answer, the new run and the
//     question; Disagree citing run 2 and a "Why?" reply. `statement.revisits()` is exactly one linked pair.
//  Test 2: without ask=1 and revisit=1 the card has neither choice nor "Why?", and the debug handle no revisit.
import { readFileSync } from "node:fs";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { WILDFIRE_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const PREFIX = "hazbot.evidence.v1.";
const LOAD_MS = 180_000;
const STEP_MS = 60_000;
const PAUSE_AT_MINUTES = 120;
const ST = "ST-W-012";
const WORDS = WILDFIRE_STATEMENTS.find((r) => r.id === ST)!.words;
const SHOTS = new URL("../../../docs/completion/019-F2-shots/", import.meta.url);

const FIXTURE = readFileSync(new URL("../../../fixtures/wildfire-model/evidence-statement.jsonl", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as Record<string, unknown>);
const recorded = (name: string): Record<string, unknown> => {
  const e = FIXTURE.find((x) => x.kind === "student-event" && x.name === name);
  if (!e) throw new Error(`no ${name} in the fixture`);
  return e;
};
// The recorded run: its start and its natural end, as student-events (seq, at and rung set when stored).
const RUN = [recorded("SimulationStarted"), recorded("SimulationEnded")];

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const liveFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html") && !x.url().includes("runSeed="));
  if (!f) throw new Error("simulation frame not found");
  return f;
};

// Before the first load only: a session on a2p5 holding run 1, recorded.
async function seedRunOne(page: Page): Promise<void> {
  await page.addInitScript(
    ([prefix, run]) => {
      if (window !== window.top) return;
      for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i)?.startsWith(prefix)) return;
      const at = Date.now();
      const put = (e: Record<string, unknown>) => localStorage.setItem(prefix + String(e.seq).padStart(10, "0"), JSON.stringify(e));
      put({ seq: 1, at, rung: null, kind: "session", sessionId: "f2-seed", persisted: true });
      put({ seq: 2, at, rung: "a2p5", kind: "rung", enteredRung: "a2p5" });
      run.forEach((e, i) => put({ ...e, seq: 3 + i, at: at + i, rung: "a2p5" }));
    },
    [PREFIX, RUN] as const,
  );
}

// Appends the recorded run after the stored record's last entry; returns the new start's seq.
const appendRecordedRun = (page: Page): Promise<number> =>
  page.evaluate(
    ([prefix, run]) => {
      let max = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k?.startsWith(prefix)) max = Math.max(max, JSON.parse(localStorage.getItem(k)!).seq as number);
      }
      const at = Date.now();
      run.forEach((e, i) => localStorage.setItem(prefix + String(max + 1 + i).padStart(10, "0"), JSON.stringify({ ...e, seq: max + 1 + i, at: at + i, rung: "a2p5" })));
      return max + 1;
    },
    [PREFIX, RUN] as const,
  );

async function boot(page: Page, search: string): Promise<FrameLocator> {
  await page.goto(`/?page=a2p5&engine=causal${search}`, { waitUntil: "commit", timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await h(page, "hazbotReady");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p5", active: true });
  return sim;
}

async function press(page: Page, sim: FrameLocator, name: string, button: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator(`[data-testid="${button}"]`).click();
  await page.mouse.move(640, 880);
  await expect.poll(async () => (await events(page, name)).length, { timeout: STEP_MS }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}

// The card holds statement `id` (the engine may have posed another first; the debug handle's posing replaces it).
const cardHolds = async (page: Page, id: string): Promise<void> => {
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", id, { timeout: STEP_MS });
};

test.use({ viewport: { width: 1440, height: 900 } });

test("ask=1&revisit=1&drafts=1 on a2p5: None of these, a Why? reply, a paused run that is no moment, and the claim brought back beside a later run", async ({ page }) => {
  test.setTimeout(300_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await seedRunOne(page);
  const URL_SEARCH = "&ask=1&revisit=1&drafts=1";
  let sim = await boot(page, URL_SEARCH);
  let rec = await record(page);
  const run1 = rec.find((e) => e.kind === "student-event" && e.name === "SimulationStarted");
  expect(run1).toMatchObject({ seq: 3, rung: "a2p5" });

  // 1. The stance: Agree, None of these, a Why? reply.
  const first = await h<{ statementId: string; posedSeq: number }>(page, "statement.pose", ST);
  expect(first).toMatchObject({ statementId: ST });
  await cardHolds(page, ST);
  await expect(page.getByTestId("statement-card-text")).toHaveText(WORDS);
  expect(await h<any>(page, "statement.card")).toMatchObject({ statementId: ST, runs: [1] });
  await page.getByTestId("statement-agree").click();
  await expect(page.getByTestId("statement-none-of-these")).toBeVisible();
  await expect(page.getByTestId("statement-none-of-these")).toHaveText("None of these");
  await page.getByTestId("statement-card").screenshot({ path: new URL("ask-card.png", SHOTS).pathname });
  await page.getByTestId("statement-none-of-these").click();
  await expect(page.getByTestId("statement-why")).toBeVisible();
  await expect(page.getByTestId("statement-why-prompt")).toHaveText("Why?");
  await page.getByTestId("statement-why-text").fill("an invented reason");
  await page.getByTestId("statement-why-save").click();
  await expect(page.getByTestId("statement-why")).toBeHidden();
  rec = await record(page);
  const earlier = rec.find((e) => e.kind === "statement" && e.posedSeq === first.posedSeq && e.response !== null);
  expect(earlier).toMatchObject({ statementId: ST, response: "agree", evidence: [], noEvidence: "none-of-these" });
  expect(rec.filter((e) => e.kind === "rationale")).toMatchObject([{ stanceSeq: earlier.seq, question: "Why?", text: "an invented reason" }]);
  expect(await h<string>(page, "statement.revisitWhyNot", ST, run1.seq)).toBe(`no run on a2p5 has met ${ST}'s seen-enough moment since the latest stance on it`);
  expect(await h<unknown>(page, "statement.revisit", ST, run1.seq)).toBeNull();

  // 2. A live run, paused at a fixed hour while the fire still spreads: no moment (OD9, provisional). Then Restart.
  await liveFrame(page).evaluate(() => {
    (window as any).test.placeSparkInZone(0);
    (window as any).test.placeSparkInZone(1);
  });
  const live = await press(page, sim, "SimulationStarted", "start-button");
  await expect.poll(() => liveFrame(page).evaluate(() => Number((window as any).sim.time)), { timeout: 120_000, intervals: [250] }).toBeGreaterThanOrEqual(PAUSE_AT_MINUTES);
  const pause = await press(page, sim, "SimulationStopped", "start-button");
  const zones = pause.data.outcome.zones as { burnRates: number[] }[];
  console.log(`F2 pause: ${JSON.stringify({ hours: pause.data.outcome.durationHours, last: zones.map((z) => z.burnRates.at(-1)) })}`);
  expect(zones.some((z) => (z.burnRates.at(-1) ?? 0) > 0), "the fire is still spreading at the pause").toBe(true);
  expect(await h<string>(page, "statement.revisitWhyNot", ST, live.seq)).toBe(`no run on a2p5 has met ${ST}'s seen-enough moment since the latest stance on it`);
  await press(page, sim, "SimulationRestarted", "restart-button");

  // 3. Run 2, recorded, completes after the stance; reload.
  const run2 = await appendRecordedRun(page);
  sim = await boot(page, URL_SEARCH);
  rec = await record(page);
  const end2 = rec.find((e) => e.seq === run2 + 1);
  expect(end2).toMatchObject({ kind: "student-event", name: "SimulationEnded", rung: "a2p5" });
  expect(await h<string | null>(page, "statement.revisitWhyNot", ST, run2)).toBeNull();
  const again = await h<{ statementId: string; posedSeq: number }>(page, "statement.revisit", ST, run2);
  expect(again).toMatchObject({ statementId: ST });
  await cardHolds(page, ST);
  await expect(page.getByTestId("statement-revisit-earlier")).toHaveText("You said this earlier: Agree");
  await expect(page.getByTestId("statement-revisit-earlier-run")).toHaveCount(0);
  await expect(page.getByTestId("statement-revisit-new-run")).toHaveText(/^A newer run: Run 2: /);
  await expect(page.getByTestId("statement-revisit-question")).toHaveText("What do you think now?");
  await page.getByTestId("statement-card").screenshot({ path: new URL("revisit-card.png", SHOTS).pathname });
  await page.getByTestId("statement-disagree").click();
  await page.getByTestId("statement-run").selectOption("2");
  await page.getByTestId("statement-use-run").click();
  await expect(page.getByTestId("statement-why")).toBeVisible();
  await page.getByTestId("statement-why-text").fill("another invented reason");
  await page.getByTestId("statement-why-save").click();
  await expect(page.getByTestId("statement-why")).toBeHidden();
  rec = await record(page);
  const reply = rec.find((e) => e.kind === "statement" && e.posedSeq === again.posedSeq && e.response !== null);
  expect(reply).toMatchObject({ statementId: ST, response: "disagree", evidence: [{ kind: "run", run: 2 }] });
  const links = await h<any[]>(page, "statement.revisits");
  console.log(`F2 linked pair: ${JSON.stringify(links)}`);
  expect(links).toEqual([
    { claim: ST, earlierSeq: earlier.seq, seq: reply.seq, posedSeq: again.posedSeq, startedSeq: run2, run: 2, momentSeq: end2.seq, condition: "fire-stopped-spreading", how: "natural end" },
  ]);
  expect(rec.filter((e) => e.kind === "rationale").map((e) => e.stanceSeq)).toEqual([earlier.seq, reply.seq]);
  await expect(page.getByTestId("statement-card")).not.toContainText("invented reason");
  expect(errors).toEqual([]);
});

test("without ask=1 and revisit=1: no evidence-request choice, no Why?, no revisit handle", async ({ page }) => {
  test.setTimeout(240_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await seedRunOne(page);
  await boot(page, "&drafts=1");
  expect(await h<unknown>(page, "statement.pose", ST)).toMatchObject({ statementId: ST });
  await cardHolds(page, ST);
  const keys = await page.evaluate(() => Object.keys((window as any).__hazbot.statement).sort());
  expect(keys).not.toContain("revisit");
  expect(keys).not.toContain("revisitWhyNot");
  await page.getByTestId("statement-agree").click();
  await expect(page.getByTestId("statement-cite")).toBeVisible();
  await expect(page.getByTestId("statement-none-of-these")).toHaveCount(0);
  await expect(page.getByTestId("statement-not-seen")).toHaveCount(0);
  await page.getByTestId("statement-run").selectOption("1");
  await page.getByTestId("statement-use-run").click();
  await expect(page.getByTestId("statement-why")).toHaveCount(0);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "statement" && e.response !== null)).toMatchObject([{ statementId: ST, response: "agree", evidence: [{ kind: "run", run: 1 }] }]);
  expect(rec.filter((e) => e.kind === "rationale")).toEqual([]);
  expect(errors).toEqual([]);
});
