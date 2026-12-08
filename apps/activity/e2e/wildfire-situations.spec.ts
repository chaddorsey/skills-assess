// Plan 019, unit F4 (docs/completion/019-F4.md): the situations table on wildfire's a2p5, behind
// `situations=1` with `engine=causal&claims=1` (OD6 reversed, plan 019 section 6a).
//
// The completed run is RECORDED, not played: this spec may not wait for a run's natural end (unit F2's limit), and the
// table's one row (R-card) is raised at a seen-enough moment, which on wildfire is a run's natural end (OD9, provisional;
// a pause rarely meets it). So the recorded run of fixtures/wildfire-model/evidence-statement.jsonl (its
// `SimulationStarted` and its `SimulationEnded` "ByItself" payloads) is delivered LIVE through the page's real bridge:
// posted from the simulation frame to the page as the simulation's own LARA `log` messages are (the host accepts a
// message whose source is the frame's window and whose origin is the frame's: packages/sim-host/src/lara/host.ts).
// Everything after that is the page's own: the record, the facts member's moment, the candidates, the common scheduler
// (20 s with no student act), the engine's statement rules, and the card.
//
//  Test 1 (situations on): the engine's built-in policy is off (`engine.proposer().policy` "off"); after the recorded
//  run, nothing is posed within the quiet interval; then EXACTLY ONE `support` of source `rules` at the ask rung, the
//  posing of that statement naming it, the card showing the approved table's words, and exactly one decision
//  "delivered" naming that claim; no `action-dispatched` at all; every refused decision is one `action-rejected` of
//  source `rules`.
//  Test 2 (situations off, the control): no table, no refusal, the policy on, as before F4.
//  Test 3 (situations=1 without claims=1): refused with the stated reason; the policy stays on.
//  Test 4 (plan 019, unit F4b; docs/completion/019-F4b.md): with situations=1 the engine's policy still prompts (row 1,
//  a prediction after a spark, before the first run: rungs 1, 2 and the ask at 6, source rules) and poses no statement.
//  Test 5 (plan 019, unit F4c; docs/completion/019-F4c.md): F4b's known gap, live. A spark (row 1's prompt climbs to
//  the ask), then the recorded run, ending 15 s after the ask: the table's moment (the run's end + 20 s) falls inside the engine's quiet
//  interval after the prompt, so the engine refuses the card with the interval's end; the common scheduler (option
//  holdOnQuiet, set by features/engine.ts) holds it and the engine poses it once that interval has ended, not before.
//  Test 6 (plan 019, unit F4d; docs/completion/019-F4d.md, item 1): F4c's neighbouring gap, live. A spark, then the
//  recorded run posted at once after the ask (ending 2 s after it): the table's moment (the run's end + 20 s) falls
//  while the prompt's episode is still open (it closes 30 s after the ask), so the engine refuses the card
//  "episode-open", now with `until` (the episode's latest end + 20 s); the scheduler holds it and the engine poses it
//  once, after that time.
//  Test 7 (plan 019, unit F4d, item 2): with `family=1&triads=1` as well, the table's card goes through FT2's triad rule.
//  Visit 1: the recorded run; the table delivers ST-W-012 on the card (no triad targets it). Visit 2 (a reload): the
//  recorded run again; the table delivers ST-W-011 and the engine shows TR-W-04's three signs (presenter sibling).
import { readFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { WILDFIRE_SIGN_WORDINGS, WILDFIRE_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const STEP_MS = 60_000;
const QUIET_MS = 20_000;
const SHOTS = new URL("../../../docs/completion/019-F4-shots/", import.meta.url);

const FIXTURE = readFileSync(new URL("../../../fixtures/wildfire-model/evidence-statement.jsonl", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as Record<string, unknown>);
const recorded = (name: string): unknown => {
  const e = FIXTURE.find((x) => x.kind === "student-event" && x.name === name);
  if (!e) throw new Error(`no ${name} in the fixture`);
  return e.data;
};

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const liveFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html") && !x.url().includes("runSeed="));
  if (!f) throw new Error("simulation frame not found");
  return f;
};

// One LARA log message from the simulation frame to the page, as the simulation posts its own.
async function logFromFrame(page: Page, action: string, data: unknown): Promise<any> {
  const before = (await record(page)).length;
  await liveFrame(page).evaluate(([a, d]) => window.parent.postMessage({ type: "log", content: { action: a, data: d } }, window.location.origin), [action, data] as const);
  await expect.poll(async () => (await record(page)).slice(before).some((e) => e.kind === "student-event" && e.name === action), { timeout: STEP_MS }).toBe(true);
  return (await record(page)).slice(before).find((e) => e.kind === "student-event" && e.name === action);
}

async function boot(page: Page, search: string): Promise<void> {
  await page.goto(`/?page=a2p5${search}`, { waitUntil: "commit", timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await h(page, "hazbotReady");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p5", active: true });
}

test.use({ viewport: { width: 1440, height: 900 } });

test("situations=1&engine=causal&claims=1 on a2p5: the policy is off; after a recorded run, one card, posed by the table through the engine", async ({ page }) => {
  test.setTimeout(300_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "&engine=causal&claims=1&situations=1");
  expect(await page.evaluate(() => (window as any).__hazbot.situationsRefused)).toBeUndefined();
  expect(await h<any>(page, "situations.status")).toEqual({ source: "situations", delivered: 0, refused: 0, suppressed: 0, pending: 0 });
  // Plan 019, unit F4b (owner's engine ruling; was `{ policy: "off", note: "the situations table chooses (situations=1); the
  // built-in policy is off" }`): the policy stays on and yields only its statement posings to the table.
  expect(await h<any>(page, "engine.proposer")).toMatchObject({ policy: "on", statementPosing: "external", note: "the situations table poses statements (situations=1); the built-in policy acts for everything else" });

  await logFromFrame(page, "SimulationStarted", recorded("SimulationStarted"));
  const end = await logFromFrame(page, "SimulationEnded", recorded("SimulationEnded"));
  expect(end).toMatchObject({ rung: "a2p5", actor: "student" });
  // Candidates are raised at the end's entry and wait out the quiet interval.
  await expect.poll(async () => (await h<any>(page, "situations.status")).pending, { timeout: STEP_MS }).toBeGreaterThan(0);
  const pendingAtEnd = (await h<any>(page, "situations.status")).pending;
  let rec = await record(page);
  expect(rec.filter((e) => e.kind === "support")).toEqual([]);

  // Within the quiet interval and a margin: exactly one card, posed through the engine, source rules.
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "support").length, { timeout: QUIET_MS + 25_000, intervals: [1_000] }).toBe(1);
  rec = await record(page);
  const support = rec.find((e) => e.kind === "support")!;
  expect(support).toMatchObject({ source: "rules", ladderRung: 6, presenter: "activity" });
  expect(support.at - end.at).toBeGreaterThanOrEqual(QUIET_MS);
  const posing = rec.find((e) => e.kind === "statement" && e.response === null && e.supportSeq === support.seq);
  expect(posing).toMatchObject({ statementId: support.target });
  const words = WILDFIRE_STATEMENTS.find((s) => s.id === support.target)!.words;
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", support.target, { timeout: STEP_MS });
  await expect(page.getByTestId("statement-card-text")).toHaveText(words);
  await page.getByTestId("statement-card").screenshot({ path: new URL("situations-card.png", SHOTS).pathname });

  const decisions = await h<any[]>(page, "situations.decisions");
  const delivered = decisions.filter((d) => d.outcome === "delivered");
  expect(delivered).toHaveLength(1);
  expect(delivered[0]).toMatchObject({ row: "R-card", move: "pose:card", claim: support.target, result: { ok: true, supportSeq: support.seq } });
  expect(decisions).toHaveLength(pendingAtEnd);
  const refused = decisions.filter((d) => d.outcome === "refused");
  const rejected = rec.filter((e) => e.kind === "action-rejected");
  expect(rejected).toHaveLength(refused.length);
  for (const r of rejected) expect(r).toMatchObject({ source: "rules", action: { decisionKey: delivered[0].decisionKey } });
  expect(rec.filter((e) => e.kind === "action-dispatched")).toEqual([]);
  // What was measured, for the completion note.
  console.log("F4 decisions:", JSON.stringify(decisions.map((d) => [d.claim, d.outcome, d.why, d.result?.ok === false ? d.result.reason : null])));
  expect(errors).toEqual([]);
});

test("without situations=1 (the control): no table, no refusal, the policy on, as before F4", async ({ page }) => {
  test.setTimeout(240_000);
  await boot(page, "&engine=causal&claims=1");
  expect(await page.evaluate(() => Object.keys((window as any).__hazbot).filter((k) => k.startsWith("situations")))).toEqual([]);
  expect(await h<any>(page, "engine.proposer")).toMatchObject({ policy: "on", note: "no external proposer (the built-in policy acts)" });
});

test("situations=1 without claims=1: refused with the stated reason; the policy stays on", async ({ page }) => {
  test.setTimeout(240_000);
  await boot(page, "&engine=causal&situations=1");
  expect(await page.evaluate(() => (window as any).__hazbot.situationsRefused)).toBe("situations=1 is refused: it needs claims=1 as well");
  expect(await page.evaluate(() => (window as any).__hazbot.situations)).toBeUndefined();
  expect(await h<any>(page, "engine.proposer")).toMatchObject({ policy: "on" });
});

// Plan 019, unit F4b (coexistence option B, after the owner's engine ruling of 2026-12-07).
test("situations=1&engine=causal&claims=1 on a2p5 (F4b): the engine's policy still prompts; it poses no statement itself", async ({ page }) => {
  test.setTimeout(300_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "&engine=causal&claims=1&situations=1");
  expect(await page.evaluate(() => (window as any).__hazbot.situationsRefused)).toBeUndefined();
  expect(await h<any>(page, "engine.proposer")).toMatchObject({ policy: "on", statementPosing: "external" });
  const spark = FIXTURE.find((x) => x.kind === "student-event" && x.name === "SparkPlaced")!.data;
  const placed = await logFromFrame(page, "SparkPlaced", spark);
  // Row 1: the prediction prompt climbs its ladder to the ask (rung 6), source rules, as with the policy fully on.
  await expect
    .poll(async () => (await record(page)).filter((e) => e.kind === "support").map((e) => [e.intent, e.target, e.ladderRung, e.source]), { timeout: STEP_MS, intervals: [1_000] })
    .toEqual([
      ["predict", "thinking-box", 1, "rules"],
      ["predict", "thinking-box", 2, "rules"],
      ["predict", "thinking-box", 6, "rules"],
    ]);
  const rec = await record(page);
  expect(rec.find((e) => e.kind === "support")!.seq).toBeGreaterThan(placed.seq);
  expect(await h<string[]>(page, "engine.fired")).toEqual([`1:${placed.seq}`]);
  expect(rec.some((e) => e.kind === "action-dispatched" && e.action.type === "lookAt")).toBe(true);
  // No statement of the engine's own (none before a completed run in any case; the table has raised nothing).
  expect(rec.filter((e) => e.kind === "statement")).toEqual([]);
  expect(await h<any>(page, "situations.status")).toEqual({ source: "situations", delivered: 0, refused: 0, suppressed: 0, pending: 0 });
  expect(errors).toEqual([]);
});

// Plan 019, unit F4c: a card refused on the engine's quiet interval is held and posed when the interval ends.
test("situations=1&engine=causal&claims=1 on a2p5 (F4c): a card refused on the engine's quiet interval after its prompt is held and posed when the interval ends", async ({ page }) => {
  test.setTimeout(300_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "&engine=causal&claims=1&situations=1");
  expect(await page.evaluate(() => (window as any).__hazbot.situationsRefused)).toBeUndefined();
  const spark = FIXTURE.find((x) => x.kind === "student-event" && x.name === "SparkPlaced")!.data;
  const placed = await logFromFrame(page, "SparkPlaced", spark);
  // Row 1's prompt reaches the ask (rung 6); its episode stays open 30 s after it, then the engine is quiet 20 s more.
  // The recorded run ends 15 s after the ask (started 3 s before, as in the unit case of
  // engine/external/wildfire-situations.test.ts, F4c), so the table's moment (the run's end + 20 s, the ask + 35 s)
  // falls after the episode closes and inside the engine's quiet interval after it. (Measured on this test's first two
  // runs: posted at once after the ask, or 30 s after the spark, the moment fell before the episode closed (the ask
  // came 20.5 s after the spark here, 18.25 s in the unit world); the engine refused "episode-open", with no end
  // time, and nothing was held.)
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "support" && e.ladderRung === 6).length, { timeout: STEP_MS, intervals: [500] }).toBe(1);
  const ask = (await record(page)).find((e) => e.kind === "support" && e.ladderRung === 6)!;
  await page.waitForTimeout(Math.max(0, ask.at + 12_000 - Date.now()));
  await logFromFrame(page, "SimulationStarted", recorded("SimulationStarted"));
  await page.waitForTimeout(Math.max(0, ask.at + 15_000 - Date.now()));
  const end = await logFromFrame(page, "SimulationEnded", recorded("SimulationEnded"));
  // The table's moment: one decision is a refusal held until the engine's interval ends.
  try {
    await expect.poll(async () => (await h<any[]>(page, "situations.decisions")).filter((d) => d.heldUntil !== undefined).length, { timeout: QUIET_MS + 25_000, intervals: [1_000] }).toBe(1);
  } catch (e) {
    // What happened instead, for the completion note.
    console.log("F4c no hold; decisions:", JSON.stringify(await h<any[]>(page, "situations.decisions")));
    console.log("F4c record:", JSON.stringify((await record(page)).filter((x) => x.kind !== "student-event" || x.name.startsWith("Simulation") || x.name === "SparkPlaced").map((x) => [x.kind, x.at - placed.at, x.name ?? x.ladderRung ?? x.outcome ?? x.reason ?? ""])));
    throw e;
  }
  const atHold = await h<any[]>(page, "situations.decisions");
  const held = atHold.find((d) => d.heldUntil !== undefined)!;
  expect(held).toMatchObject({ row: "R-card", outcome: "refused", result: { ok: false, until: held.heldUntil } });
  expect(held.result.reason).toMatch(/^statement-refused: quiet-interval: /);
  expect(held.at - end.at).toBeGreaterThanOrEqual(QUIET_MS);
  expect(held.heldUntil).toBeGreaterThan(held.at);
  expect(atHold.filter((d) => d.outcome === "delivered")).toEqual([]);
  // Nothing is posed before the interval ends; then exactly one card, the held one, through the engine (source rules).
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "support" && e.target.startsWith("ST-")).length, { timeout: 60_000, intervals: [1_000] }).toBe(1);
  const rec = await record(page);
  const support = rec.find((e) => e.kind === "support" && e.target.startsWith("ST-"))!;
  expect(support).toMatchObject({ target: held.claim, source: "rules", ladderRung: 6 });
  expect(support.at).toBeGreaterThanOrEqual(held.heldUntil);
  const posings = rec.filter((e) => e.kind === "statement" && e.response === null);
  expect(posings).toHaveLength(1);
  expect(posings[0]).toMatchObject({ statementId: held.claim, supportSeq: support.seq });
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", held.claim, { timeout: STEP_MS });
  const decisions = await h<any[]>(page, "situations.decisions");
  expect(decisions.filter((d) => d.outcome === "delivered")).toMatchObject([{ claim: held.claim, decisionKey: held.decisionKey, result: { ok: true, supportSeq: support.seq } }]);
  // Every refusal is still one action-rejected, source rules; no new code.
  const rejected = rec.filter((e) => e.kind === "action-rejected");
  expect(rejected).toHaveLength(decisions.filter((d) => d.outcome === "refused").length);
  for (const r of rejected) expect(r).toMatchObject({ source: "rules", code: "refused" });
  expect(rejected.every((r) => /^statement-refused: /.test(r.reason))).toBe(true);
  console.log("F4c decisions:", JSON.stringify(decisions.map((d) => [d.claim, d.outcome, d.at - end.at, d.heldUntil === undefined ? null : d.heldUntil - end.at, d.result?.ok === false ? d.result.reason : null])));
  expect(errors).toEqual([]);
});

// Plan 019, unit F4d, item 1: a card refused while the engine's prompt episode is open is held to its end + the interval.
test("situations=1&engine=causal&claims=1 on a2p5 (F4d): a card refused while the engine's prompt is open is held and posed after the episode's end and the interval", async ({ page }) => {
  test.setTimeout(300_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "&engine=causal&claims=1&situations=1");
  const spark = FIXTURE.find((x) => x.kind === "student-event" && x.name === "SparkPlaced")!.data;
  const placed = await logFromFrame(page, "SparkPlaced", spark);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "support" && e.ladderRung === 6).length, { timeout: STEP_MS, intervals: [500] }).toBe(1);
  const ask = (await record(page)).find((e) => e.kind === "support" && e.ladderRung === 6)!;
  // The run at once after the ask, ending 2 s after it: the table's moment is the ask + 22 s; the episode closes at the
  // ask + 30 s (rung 6's wait), so the moment falls inside the open episode (F4c's first two measured runs).
  await logFromFrame(page, "SimulationStarted", recorded("SimulationStarted"));
  await page.waitForTimeout(Math.max(0, ask.at + 2_000 - Date.now()));
  const end = await logFromFrame(page, "SimulationEnded", recorded("SimulationEnded"));
  try {
    await expect.poll(async () => (await h<any[]>(page, "situations.decisions")).filter((d) => d.heldUntil !== undefined).length, { timeout: QUIET_MS + 25_000, intervals: [1_000] }).toBe(1);
  } catch (e) {
    console.log("F4d no hold; decisions:", JSON.stringify(await h<any[]>(page, "situations.decisions")));
    console.log("F4d record:", JSON.stringify((await record(page)).filter((x) => x.kind !== "student-event" || x.name.startsWith("Simulation") || x.name === "SparkPlaced").map((x) => [x.kind, x.at - placed.at, x.name ?? x.ladderRung ?? x.outcome ?? x.reason ?? ""])));
    throw e;
  }
  const atHold = await h<any[]>(page, "situations.decisions");
  const held = atHold.find((d) => d.heldUntil !== undefined)!;
  expect(held).toMatchObject({ row: "R-card", outcome: "refused", result: { ok: false, until: held.heldUntil } });
  expect(held.result.reason).toMatch(/^statement-refused: episode-open: episode \d+ on thinking-box is open$/);
  expect(held.at - end.at).toBeGreaterThanOrEqual(QUIET_MS);
  // Refused while the episode was open: the ask's uptake (the episode's end) comes after the moment.
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "uptake" && e.supportSeq === ask.seq), { timeout: STEP_MS, intervals: [500] }).toBe(true);
  const uptakeOfAsk = (await record(page)).find((e) => e.kind === "uptake" && e.supportSeq === ask.seq)!;
  expect(uptakeOfAsk.at).toBeGreaterThan(held.at);
  // until: the episode's latest end (its rung-6 wait, 30 s after the ask had realised) plus the quiet interval.
  expect(held.heldUntil).toBeGreaterThanOrEqual(ask.at + 30_000 + QUIET_MS);
  expect(held.heldUntil).toBeLessThanOrEqual(uptakeOfAsk.at + QUIET_MS);
  expect(atHold.filter((d) => d.outcome === "delivered")).toEqual([]);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "support" && e.target.startsWith("ST-")).length, { timeout: 60_000, intervals: [1_000] }).toBe(1);
  await page.waitForTimeout(3_000);
  const rec = await record(page);
  const supports = rec.filter((e) => e.kind === "support" && e.target.startsWith("ST-"));
  expect(supports).toHaveLength(1);
  expect(supports[0]).toMatchObject({ target: held.claim, source: "rules", ladderRung: 6 });
  expect(supports[0].at).toBeGreaterThanOrEqual(held.heldUntil);
  const posings = rec.filter((e) => e.kind === "statement" && e.response === null);
  expect(posings).toHaveLength(1);
  expect(posings[0]).toMatchObject({ statementId: held.claim, supportSeq: supports[0].seq });
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", held.claim, { timeout: STEP_MS });
  const decisions = await h<any[]>(page, "situations.decisions");
  expect(decisions.filter((d) => d.outcome === "delivered")).toMatchObject([{ claim: held.claim, decisionKey: held.decisionKey, result: { ok: true, supportSeq: supports[0].seq } }]);
  const rejected = rec.filter((e) => e.kind === "action-rejected");
  expect(rejected).toHaveLength(decisions.filter((d) => d.outcome === "refused").length);
  for (const r of rejected) expect(Object.keys(r).sort()).toEqual(["action", "at", "code", "kind", "reason", "rung", "seq", "source"]);
  for (const r of rejected) expect(r).toMatchObject({ source: "rules", code: "refused" });
  console.log("F4d decisions:", JSON.stringify(decisions.map((d) => [d.claim, d.outcome, d.at - end.at, d.heldUntil === undefined ? null : d.heldUntil - end.at, d.result?.ok === false ? d.result.reason : null])));
  console.log("F4d times from the ask:", JSON.stringify({ end: end.at - ask.at, moment: held.at - ask.at, episodeClosed: uptakeOfAsk.at - ask.at, heldUntil: held.heldUntil - ask.at, posed: supports[0].at - ask.at }));
  expect(errors).toEqual([]);
});

// Plan 019, unit F4d, item 2: with triads=1 and a family, the table's card goes through FT2's triad rule.
test("situations=1&engine=causal&claims=1&family=1&triads=1 on a2p5 (F4d): the table's ST-W-012 on the card; on the next visit its ST-W-011 as TR-W-04's three signs", async ({ page }) => {
  test.setTimeout(300_000);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const SEARCH = "&engine=causal&claims=1&situations=1&family=1&triads=1";
  const bootFamily = async () => {
    await boot(page, SEARCH);
    await page.waitForFunction(() => !!(window as any).__hazbot?.family && !!(window as any).__hazbot?.triads, undefined, { timeout: LOAD_MS });
    expect(await h<any>(page, "engine.proposer")).toMatchObject({ policy: "on", statementPosing: "external" });
  };
  const runAndCard = async () => {
    await logFromFrame(page, "SimulationStarted", recorded("SimulationStarted"));
    const end = await logFromFrame(page, "SimulationEnded", recorded("SimulationEnded"));
    await expect.poll(async () => (await record(page)).filter((e) => e.kind === "support" && e.target.startsWith("ST-") && e.seq > end.seq).length, { timeout: QUIET_MS + 25_000, intervals: [1_000] }).toBe(1);
    await page.waitForTimeout(2_000);
    const rec = await record(page);
    return { rec, end, support: rec.find((e) => e.kind === "support" && e.target.startsWith("ST-") && e.seq > end.seq)! };
  };
  // Visit 1.
  await bootFamily();
  const v1 = await runAndCard();
  expect(v1.support).toMatchObject({ target: "ST-W-012", source: "rules", ladderRung: 6, presenter: "activity" });
  expect(v1.rec.filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns")).toEqual([]);
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", "ST-W-012", { timeout: STEP_MS });
  // Visit 2: a reload, and the recorded run again.
  await bootFamily();
  const v2 = await runAndCard();
  expect(v2.support).toMatchObject({ intent: "compare", target: "ST-W-011", source: "rules", ladderRung: 6, presenter: "sibling" });
  const sign = (id: string) => WILDFIRE_SIGN_WORDINGS[id] ?? WILDFIRE_STATEMENTS.find((s) => s.id === id)!.words;
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.action.type === "showSigns" && e.seq > v2.support.seq), { timeout: STEP_MS, intervals: [1_000] }).toBe(true);
  const rec = await record(page);
  const show = rec.find((e) => e.kind === "action-dispatched" && e.action.type === "showSigns" && e.seq > v2.support.seq)!;
  expect(show).toMatchObject({ source: "rules", action: { type: "showSigns", presenter: "sibling", layout: "stagger", signs: [{ sibling: "chick", idea: "ST-W-011", text: sign("ST-W-011") }, { sibling: "crocodile", idea: "ST-W-012", text: sign("ST-W-012") }, { sibling: "rabbit", idea: "ST-W-013", text: sign("ST-W-013") }] } });
  // Nothing on the card until a pick (the triad's posing waits for it).
  expect(rec.filter((e) => e.kind === "statement" && e.seq > v2.support.seq)).toEqual([]);
  const decisions = await h<any[]>(page, "situations.decisions");
  expect(decisions.filter((d) => d.outcome === "delivered" && d.at > v2.end.at)).toMatchObject([{ claim: "ST-W-011", result: { ok: true, supportSeq: v2.support.seq } }]);
  console.log("F4d triads decisions (visit 2):", JSON.stringify(decisions.filter((d) => d.at > v2.end.at).map((d) => [d.claim, d.outcome, d.why, d.result?.ok === false ? d.result.reason : null])));
  expect(errors).toEqual([]);
});
