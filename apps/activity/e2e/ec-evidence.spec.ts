// Plan 025, unit RP8 (docs/plans/2026-12-10-025-feat-evolution-readiness-replay-and-saved-runs-plan.md, "RP8 — save,
// attach, film"): Evolution Readiness's saved moments, the stop point on the statement card, the attach control and the
// film (the shared viewer, features/replay.ts), with real presses, asserted on the record's entries.
//
// Test 1, on a10p5 (super-model-no-foxes; open exploration) with the switches the statement card needs (as
// ec-statements.spec.ts: claims, statements, facts, tiers, situations; drafts=1) and attach=1 (BG6):
//  1. set up (grass, rabbits, hawks), Start, remove the hawks while running, Stop. BG3: ModelStarted, ModelStopped
//     carry a state reading (`data.state.counts`).
//  2. "Save this moment" on the shelf: one `saved` entry, kind `moment`, pieces picture, state and replay,
//     `reproducible: true`. The card's lines (BG2) are read from the readings and logged (RP8-CARD).
//  3. the statement card the situations reader poses offers the open run as far as the Stop (RP7); the student agrees
//     citing it: the answer's evidence is `{kind: "runPoint", startedSeq, atSeq}`.
//  4. an idea in the words box, then the attach control: one `attachment` entry, op attach, the moment, stance
//     supports.
//  5. Replay on the moment's card opens the viewer at the moment's last tick; the `replay` entry of op `checked` says
//     `exact`; a seek backward lands on the asked tick; Play advances; a seek forward lands on the asked tick.
//     super-model-no-foxes has checkpoints (incarnations.json `replayCheckpoints`), so the viewer goes back from a
//     checkpoint (its seek trace `via`, logged); the reload of BG9 is test 2's.
//  6. BG8/K11 after plan 027 (unit AR5): Reset (BG3: ModelReset carries the reading from BEFORE the reset), set up,
//     Start, Stop, Save: a10p5's model has `replayAfterReset: "exact"` since plan 027's AR4 (it was "none" under plan
//     025), so the moment is `reproducible: true` with a replay piece, its card offers Replay, the film opens and its
//     check says `exact`. Test 3 (a2p2, field-three-plants-breed-true) asserts the same after a Reset: since plan 028
//     M27 that model is `exact` too (20 of 20), so no model is "none" after a Reset and the honest failure
//     (`reproducible: false`, ER_NOT_REPRODUCIBLE.afterResetNone) is covered by run-record.test.ts only.
//
// Test 2, BG9 on a5p2 (five-water-three-plants, one of the two models with no checkpoints, incarnations.json
// `replayCheckpoints: false`), facts=1 (the shelf's column) and drafts=1: plant, Start, Stop, Save the moment, open it;
// a seek backward goes `via: "load"`, i.e. sim-host's erRunHook reloads the used replay frame (the replay page's
// `hazbotReplay.id` changes) and lands on the asked tick; a seek forward lands too; the check says `exact`.
//
// Every wait is on a condition; the seek times are measured in the page and logged (RP8-SEEK).
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/evolution-readiness/index.html";
const LOAD_MS = 180_000;
const SEEK_MS = 150_000;
const A10P1 = "/?sim=evolution-readiness&page=a10p5&claims=1&statements=1&facts=1&tiers=1&situations=1&drafts=1&attach=1";
const A5P1 = "/?sim=evolution-readiness&page=a5p2&facts=1&drafts=1";
const A2P1 = "/?sim=evolution-readiness&page=a2p2&facts=1&drafts=1";
const T0 = Date.now();
const step = (name: string): void => console.log(`RP8-STEP ${Math.round((Date.now() - T0) / 1000)}s ${name}`);

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const liveFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH) && !x.url().includes("replayMode"));
  if (!f) throw new Error("the live Evolution Readiness frame was not found");
  return f;
};
const tickOf = (f: Frame): Promise<number> => f.evaluate(() => (window as any).hazbotRun.current().tick as number);
const viewer = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.savedRuns.viewer());
// The replay frame's own instance id (sim-host run-hook.ts: a reloaded page has a new one).
const replayId = (page: Page): Promise<unknown> =>
  page.evaluate(() => {
    const f = document.querySelector('[data-testid="replay-viewer-stage"] iframe') as HTMLIFrameElement | null;
    return (f?.contentWindow as any)?.hazbotReplay?.id ?? null;
  });

async function boot(page: Page, url: string): Promise<{ sim: ReturnType<Page["frameLocator"]>; frame: Frame }> {
  await page.goto(url);
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  const frame = liveFrame(page);
  await frame.waitForFunction(() => Boolean((window as any).model?.env && (window as any).hazbotRun), null, { timeout: LOAD_MS });
  await expect(page.locator(".saved-runs")).toBeVisible({ timeout: LOAD_MS });
  return { sim, frame };
}

// A press on a control of the simulation; waits until the record holds one more `name` event.
async function press(page: Page, sim: ReturnType<Page["frameLocator"]>, testid: string, name: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator(`[data-testid="${testid}"]`).first().click({ timeout: 30_000 });
  await expect.poll(async () => (await events(page, name)).length, { timeout: 30_000, intervals: [250] }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}

async function waitTick(frame: Frame, atLeast: number): Promise<number> {
  await expect.poll(() => tickOf(frame), { timeout: 120_000, intervals: [250] }).toBeGreaterThanOrEqual(atLeast);
  return tickOf(frame);
}

// "Save this moment"; returns the new `saved` entry.
async function saveMoment(page: Page, pausedSeq: number): Promise<any> {
  console.log("RP8-SHELF", JSON.stringify(await page.evaluate(() => (window as any).__hazbot.savedRuns.status())));
  await expect(page.getByTestId("saved-runs-save-moment")).toBeEnabled({ timeout: 30_000 });
  await page.getByTestId("saved-runs-save-moment").click({ timeout: 30_000 });
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.pausedSeq === pausedSeq) ?? null, { timeout: 60_000, intervals: [250] }).not.toBeNull();
  return (await record(page)).find((e) => e.kind === "saved" && e.pausedSeq === pausedSeq);
}

const card = (page: Page, item: string) => page.locator(`[data-testid="saved-card"][data-item="${item}"]`);
async function openCard(page: Page, item: string): Promise<void> {
  const c = card(page, item);
  await expect(c).toBeVisible({ timeout: 60_000 });
  if (!(await c.locator("details").evaluate((d) => (d as HTMLDetailsElement).open))) await c.locator("summary").click({ timeout: 30_000 });
}
// The card's text as drawn (title, kind, outcome, why-not; textContent, so a closed card reads too) and its setup
// lines (the shelf's card model, `__hazbot.savedRuns.cards()`, one string per line as the card draws them).
const cardText = async (page: Page, item: string): Promise<{ [k: string]: string | null } & { setup: string[] }> => {
  const text = await card(page, item).evaluate((li) => {
    const t = (id: string): string | null => li.querySelector(`[data-testid="${id}"]`)?.textContent ?? null;
    return { title: t("saved-card-title"), kind: t("saved-card-kind"), burned: t("saved-card-burned"), why: t("saved-card-replay-why"), setupText: t("saved-card-setup") };
  });
  const model = (await page.evaluate(() => (window as any).__hazbot.savedRuns.cards())).find((c: any) => c.item === item);
  return { ...text, setup: model.setup };
};

// Moves the viewer's scrubber to `t` as a student's drag ends (input, then change) and waits in the page until the
// viewer is ready at `t`; returns the wall time in ms.
async function seek(page: Page, t: number): Promise<number> {
  return page.evaluate(
    async ([to, ms]) => {
      const dialog = document.querySelector('[data-testid="replay-viewer"]') as HTMLElement;
      const scrub = document.querySelector('[data-testid="replay-scrubber"]') as HTMLInputElement;
      const began = performance.now();
      scrub.value = String(to);
      scrub.dispatchEvent(new Event("input", { bubbles: true }));
      scrub.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise<void>((resolve, reject) => {
        const poll = (): void => {
          if (dialog.dataset.phase === "ready" && dialog.dataset.tick === String(to)) return resolve();
          if (dialog.dataset.phase === "failed") return reject(new Error(`the replay failed: ${dialog.textContent}`));
          if (performance.now() - began > ms) return reject(new Error(`the seek to ${to} did not settle`));
          setTimeout(poll, 20);
        };
        poll();
      });
      return Math.round(performance.now() - began);
    },
    [t, SEEK_MS] as const,
  );
}

// Opens the moment's card in the viewer; waits until it is ready at its last tick with the check recorded.
async function openViewer(page: Page, saved: any): Promise<{ last: number; check: any }> {
  await openCard(page, saved.item);
  await expect(card(page, saved.item)).toHaveAttribute("data-replay", "enabled", { timeout: 60_000 });
  await card(page, saved.item).getByTestId("saved-card-replay").click({ timeout: 30_000 });
  await expect(page.getByTestId("replay-viewer")).toBeVisible({ timeout: 30_000 });
  await expect.poll(async () => (await viewer(page))?.phase, { timeout: LOAD_MS, intervals: [500] }).toMatch(/^(ready|failed)$/);
  const v = await viewer(page);
  console.log("RP8-VIEWER-OPENED", JSON.stringify(v));
  if (v.phase !== "ready") {
    // The replay frame's own record of what it did (shell/replay.js `read()`: firstDifference, reason).
    const own = await page.evaluate(() => {
      const f = document.querySelector('[data-testid="replay-viewer-stage"] iframe') as HTMLIFrameElement | null;
      const r = (f?.contentWindow as any)?.hazbotReplay?.read?.();
      return r ? { ticks: r.ticks, firstDifference: r.firstDifference, reason: r.reason, inputs: r.inputs?.slice(0, 12) } : null;
    });
    console.log("RP8-REPLAY-OWN", JSON.stringify(own));
    console.log("RP8-RECORD-INPUTS", JSON.stringify((await page.evaluate((item) => (window as any).__hazbot.savedRuns.replayPiece(item), saved.item))?.inputs?.slice?.(0, 12) ?? null));
  }
  expect(v.phase).toBe("ready");
  // A moment opens at its last tick (features/replay.ts openingTick), where the check (K11) is made.
  expect(v.tick).toBe(v.lastTick);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "replay" && e.op === "checked" && e.item === saved.item).length, { timeout: 30_000 }).toBeGreaterThanOrEqual(1);
  const check = (await record(page)).filter((e) => e.kind === "replay" && e.op === "checked" && e.item === saved.item).at(-1);
  return { last: v.lastTick as number, check };
}

test.use({ viewport: { width: 1440, height: 900 } });

test("a10p5: set up, Start, remove hawks while running, Stop; save the moment; the card cites the stop point; attach; the film plays and seeks; after a Reset the save is reproducible and its film checks exact", async ({ page, networkGuard }) => {
  test.setTimeout(900_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim, frame } = await boot(page, A10P1);
  step("loaded");

  // ---- 1. set up, Start, remove hawks while running, Stop
  const species: Record<string, string> = {};
  for (const testid of ["add-grass", "add-rabbits", "add-hawks"]) {
    const added = await press(page, sim, testid, "OrganismsAdded");
    expect(added.data).toMatchObject({ button: expect.any(String), phase: "setup" });
    species[testid] = added.data.species;
  }
  console.log("RP8-SPECIES", JSON.stringify(species));
  const started = await press(page, sim, "play", "ModelStarted");
  // BG3/BG2: the first Start carries what was on the field.
  expect(started.data.phase).toBe("setup");
  expect(Object.keys(started.data.state.counts).sort()).toEqual([...new Set(Object.values(species))].sort());
  await waitTick(frame, 40);
  const removed = await press(page, sim, "remove-hawks", "OrganismsRemoved");
  expect(removed.data).toMatchObject({ species: species["add-hawks"], phase: "running" });
  expect(removed.data.tick).toBeGreaterThanOrEqual(40);
  await waitTick(frame, removed.data.tick + 20);
  const stopped = await press(page, sim, "pause", "ModelStopped");
  expect(stopped.data).toMatchObject({ by: "student", phase: "running" });
  expect(stopped.data.state.counts[species["add-hawks"]!]?.total ?? 0).toBe(0);
  expect(stopped.data.state.counts[species["add-rabbits"]!].total).toBeGreaterThan(0);
  console.log("RP8-READINGS", JSON.stringify({ start: started.data, stop: stopped.data }));
  console.log("RP8-READING-BYTES", JSON.stringify({ start: JSON.stringify(started.data.state).length, stop: JSON.stringify(stopped.data.state).length }));
  step(`stopped at tick ${stopped.data.tick}`);

  // ---- 2. Save this moment
  const saved = await saveMoment(page, stopped.seq);
  console.log("RP8-SAVED", JSON.stringify(saved));
  expect(saved).toMatchObject({ itemKind: "moment", startedSeq: started.seq, pausedSeq: stopped.seq, page: "a10p5", reproducible: true, reason: null });
  expect([...saved.pieces].sort()).toEqual(["picture", "replay", "state"]);
  expect(saved.item).toBe(`moment:${saved.sessionId}:${started.seq}:${stopped.seq}`);
  const shown = await cardText(page, saved.item);
  console.log("RP8-CARD", JSON.stringify(shown));
  // BG2's lines from the BG3 readings (run-record.ts erOutcomeWords, erCardSetup; draft rows W16-stop-counts and
  // W16-start-field, shown with drafts=1 and marked).
  // Plan 028, unit AP (named edit; was "… [draft]"): W16-stop-counts and W16-start-field are approved. NOT RUN.
  expect(shown.burned).toMatch(/^At the stop: .+$/);
  expect(shown.burned).not.toContain("[draft]");
  expect(shown.burned).toContain(species["add-rabbits"]);
  expect(shown.setup[0]).toMatch(/^At the start: .+$/);
  expect(shown.setup[0]).not.toContain("[draft]");
  expect(shown.setup[0]).toContain(species["add-hawks"]);

  // ---- 3. the statement card cites the stop point (RP7)
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response === null).length, { timeout: 90_000, intervals: [500] }).toBe(1);
  const posed = (await record(page)).find((e) => e.kind === "statement" && e.response === null);
  expect(posed.seq).toBeGreaterThan(stopped.seq);
  await expect(page.getByTestId("statement-card")).toBeVisible();
  const choices = await page.evaluate(() => (window as any).__hazbot.statement.card());
  expect(choices.runs).toEqual([]);
  expect(choices.points).toEqual([started.seq]);
  await page.getByTestId("statement-agree").click();
  await expect(page.getByTestId("statement-run")).toBeVisible({ timeout: 30_000 });
  const optionText = await page.getByTestId("statement-run").locator(`option[value="point:${started.seq}"]`).textContent();
  console.log("RP8-STOP-POINT-LABEL", JSON.stringify(optionText));
  // Plan 026, unit S1: the shelf card of this stop is titled as the statement card labels it (was the shared "Moment
  // in run 1"): one row (W16-title-stopped), one time rule.
  expect(optionText).toMatch(/^Run 1, stopped at \d+:\d\d$/); // plan 028 AP (was "… [draft]"): W16-title-stopped approved
  expect(shown.title).toBe(optionText);
  await page.getByTestId("statement-run").selectOption(`point:${started.seq}`);
  await page.getByTestId("statement-use-run").click();
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "statement" && e.posedSeq === posed.seq && e.response === "agree") ?? null, { timeout: 30_000 }).not.toBeNull();
  const answer = (await record(page)).find((e) => e.kind === "statement" && e.posedSeq === posed.seq && e.response === "agree");
  console.log("RP8-ANSWER", JSON.stringify(answer));
  expect(answer.evidence).toEqual([{ kind: "runPoint", startedSeq: started.seq, atSeq: stopped.seq }]);
  step("card answered");

  // ---- 4. the attach control: an idea, then the moment attached with a stance
  await page.getByTestId("flood-words-text").fill("Without hawks the rabbits keep growing until the grass runs out.");
  await page.getByTestId("flood-words-save").click();
  await expect(page.getByTestId("flood-words-status")).toHaveText("Saved.", { timeout: 30_000 });
  const idea = (await record(page)).filter((e) => e.kind === "thinking" && e.box === "think").at(-1);
  await page.getByTestId("flood-words-attach-open").click();
  await expect(page.getByTestId("flood-words-picker")).toBeVisible({ timeout: 30_000 });
  await page.locator(`[data-testid="flood-words-picker-check"][data-item="${saved.item}"]`).check();
  await page.locator(`[data-testid="flood-words-picker-stance"][data-item="${saved.item}"]`).selectOption("supports");
  await expect(page.getByTestId("flood-words-picker-attach")).toBeEnabled({ timeout: 30_000 });
  await page.getByTestId("flood-words-picker-attach").click();
  await expect(page.getByTestId("flood-words-attached-item")).toHaveCount(1, { timeout: 30_000 });
  const attachments = (await record(page)).filter((e) => e.kind === "attachment");
  console.log("RP8-ATTACHMENTS", JSON.stringify(attachments));
  expect(attachments.map(({ op, item, stance, thinkingSeq }) => ({ op, item, stance, thinkingSeq }))).toEqual([{ op: "attach", item: saved.item, stance: "supports", thinkingSeq: idea.seq }]);
  step("attached");

  // ---- 5. the film
  const { last, check } = await openViewer(page, saved);
  console.log("RP8-CHECK", JSON.stringify(check));
  expect(check).toMatchObject({ op: "checked", item: saved.item, tick: last, result: "exact" });
  // Plan 026, unit S2: the film's position is minutes and seconds (was "Hour 0 of 0"); the row W16-film-time is
  // approved by the owner, so it carries no draft mark.
  const positionText = await page.getByTestId("replay-position").textContent();
  console.log("S4-FILM-POSITION", JSON.stringify(positionText));
  expect(positionText).toMatch(/^\d+:\d\d of \d+:\d\d$/);
  expect(positionText!.split(" of ")[0]).toBe(positionText!.split(" of ")[1]);
  // The record's length is the live episode's tick count at the save (the model may complete the step in flight after
  // the stop is logged), and the live model has not stepped since.
  expect(last).toBe(await tickOf(frame));
  expect(last - stopped.data.tick).toBeGreaterThanOrEqual(0);
  expect(last - stopped.data.tick).toBeLessThanOrEqual(1);
  const back = Math.floor(last / 3);
  const backMs = await seek(page, back);
  expect((await viewer(page)).tick).toBe(back);
  // Play advances it, then a second press pauses it.
  await page.getByTestId("replay-play").click();
  await expect.poll(async () => (await viewer(page)).tick, { timeout: 60_000, intervals: [100] }).toBeGreaterThan(back);
  await page.getByTestId("replay-play").click();
  await expect.poll(async () => (await viewer(page)).phase, { timeout: 30_000 }).toBe("ready");
  const played = (await viewer(page)).tick as number;
  const forward = Math.min(last - 1, played + 12);
  const forwardMs = await seek(page, forward);
  expect((await viewer(page)).tick).toBe(forward);
  const status = await viewer(page);
  console.log("RP8-SEEK", JSON.stringify({ test: "a10p5", last, back, backMs, played, forward, forwardMs, seeks: status.seeks, checkpoints: status.checkpoints, failures: status.failures }));
  expect(status.failures).toEqual([]);
  const sought = (await record(page)).filter((e) => e.kind === "replay" && e.op === "sought" && e.item === saved.item).map((e) => e.tick);
  expect(sought).toEqual([back, forward]);
  await page.getByTestId("replay-close").click({ timeout: 30_000 });
  await expect(page.getByTestId("replay-viewer")).toHaveCount(0);
  step("film");

  // ---- 6. after a Reset (BG8; plan 027 AR5): saved, reproducible, and the film's check says exact
  const reset = await press(page, sim, "reset", "ModelReset");
  // BG3: the reading from before the reset (the field it cleared).
  expect(reset.data.state.counts[species["add-rabbits"]!].total).toBeGreaterThan(0);
  expect(reset.data.tick).toBe(last);
  await press(page, sim, "add-grass", "OrganismsAdded");
  await press(page, sim, "add-rabbits", "OrganismsAdded");
  const started2 = await press(page, sim, "play", "ModelStarted");
  await waitTick(frame, 20);
  const stopped2 = await press(page, sim, "pause", "ModelStopped");
  const saved2 = await saveMoment(page, stopped2.seq);
  console.log("RP8-SAVED-AFTER-RESET", JSON.stringify(saved2));
  expect(saved2).toMatchObject({ itemKind: "moment", startedSeq: started2.seq, pausedSeq: stopped2.seq, reproducible: true, reason: null });
  expect([...saved2.pieces].sort()).toEqual(["picture", "replay", "state"]);
  // Plan 026, unit S3: the situations reader poses a card at this second pause; it offers the open run as far as the
  // stop. A Reset then completes that run, and the open card must drop the `point:` choice (it stayed drawn before).
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response === null && e.seq > stopped2.seq).length, { timeout: 90_000, intervals: [500] }).toBeGreaterThanOrEqual(1);
  await expect(page.getByTestId("statement-card")).toBeVisible();
  await page.getByTestId("statement-agree").click();
  await expect(page.getByTestId("statement-run")).toBeVisible({ timeout: 30_000 });
  const runOptions = (): Promise<string[]> => page.getByTestId("statement-run").locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  expect(await runOptions()).toContain(`point:${started2.seq}`);
  await press(page, sim, "reset", "ModelReset");
  await expect.poll(async () => (await runOptions()).filter((v) => v.startsWith("point:")), { timeout: 30_000 }).toEqual([]);
  console.log("S4-OPTIONS-AFTER-RESET", JSON.stringify(await runOptions()));
  const offers = await page.evaluate(() => (window as any).__hazbot.savedRuns.replayOffers());
  expect(offers.find((o: any) => o.item === saved2.item).offer.shown).toBe(true);
  expect(offers.find((o: any) => o.item === saved.item).offer.shown).toBe(true);
  const after = await openViewer(page, saved2);
  console.log("AR5-CHECK-AFTER-RESET", JSON.stringify(after.check));
  expect(after.check).toMatchObject({ op: "checked", item: saved2.item, tick: after.last, result: "exact" });
  expect((await viewer(page)).failures).toEqual([]);
  await page.getByTestId("replay-close").click({ timeout: 30_000 });
  await expect(page.getByTestId("replay-viewer")).toHaveCount(0);
  expect(networkGuard.violations).toEqual([]);
});

test("a5p2 (no checkpoints): a seek backward in the film reloads the replay page (BG9) and lands on the asked tick; a seek forward lands too", async ({ page, networkGuard }) => {
  test.setTimeout(600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim, frame } = await boot(page, A5P1);
  // Two seeds from the first add button (er-replay-inputs.ts's five-water-three-plants), in the model's coordinates.
  await sim.locator('[data-testid="add-seeds-x"]').click();
  const canvas = sim.locator("#environment canvas").first();
  const box = (await canvas.boundingBox())!;
  const size = await frame.evaluate(() => ({ w: (window as any).model.env.width as number, h: (window as any).model.env.height as number }));
  const s = box.width / size.w;
  for (const [fx, fy] of [[0.1, 0.6], [0.3, 0.6]] as const) {
    const before = (await events(page, "OrganismsAdded")).length;
    await canvas.click({ position: { x: fx * size.w * s, y: fy * size.h * s } });
    await expect.poll(async () => (await events(page, "OrganismsAdded")).length, { timeout: 30_000 }).toBe(before + 1);
  }
  const started = await press(page, sim, "play", "ModelStarted");
  await waitTick(frame, 45);
  const stopped = await press(page, sim, "pause", "ModelStopped");
  console.log("RP8-A5P1-STOP", JSON.stringify(stopped));
  expect(stopped.data.by).toBe("student");
  const saved = await saveMoment(page, stopped.seq);
  expect(saved).toMatchObject({ itemKind: "moment", startedSeq: started.seq, reproducible: true });
  const { last, check } = await openViewer(page, saved);
  expect(check).toMatchObject({ tick: last, result: "exact" });
  const before = await replayId(page);
  const back = Math.floor(last / 2);
  const backMs = await seek(page, back);
  const after = await replayId(page);
  const forward = Math.min(last, back + 10);
  const forwardMs = await seek(page, forward);
  const status = await viewer(page);
  console.log("RP8-SEEK", JSON.stringify({ test: "a5p2", last, back, backMs, forward, forwardMs, replayIds: [before, after], seeks: status.seeks, checkpoints: status.checkpoints, failures: status.failures }));
  // BG9: the backward seek loaded the record again into a reloaded page.
  const backTrace = status.seeks.find((x: any) => x.to === back);
  expect(backTrace.via).toBe("load");
  expect(after).not.toBeNull();
  expect(after).not.toEqual(before);
  expect(status.tick).toBe(forward);
  expect(status.failures).toEqual([]);
  await page.getByTestId("replay-close").click({ timeout: 30_000 });
  await expect(page.getByTestId("replay-viewer")).toHaveCount(0);
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});

// The a2p2 finding (docs/completion/025-RP8.md): a run recorded through the activity page (its frame scaled otherwise
// than a standalone replay page) with presses on the field did not replay before shell/replay.js `withFieldRect`.
test("a2p2 (field presses, recorded in the activity page's scaled frame): the saved moment opens in the film and its check says exact; after a Reset the save is reproducible and its film checks exact", async ({ page, networkGuard }) => {
  test.setTimeout(600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim, frame } = await boot(page, A2P1);
  // Two seeds from the first add button (er-replay-inputs.ts's field-three-plants-breed-true), in the model's coordinates.
  await sim.locator('[data-testid="add-seeds-1"]').click();
  const canvas = sim.locator("#environment canvas").first();
  const box = (await canvas.boundingBox())!;
  const size = await frame.evaluate(() => ({ w: (window as any).model.env.width as number, h: (window as any).model.env.height as number }));
  const s = box.width / size.w;
  for (const [fx, fy] of [[0.2, 0.5], [0.3, 0.6]] as const) {
    const before = (await events(page, "OrganismsAdded")).length;
    await canvas.click({ position: { x: fx * size.w * s, y: fy * size.h * s } });
    await expect.poll(async () => (await events(page, "OrganismsAdded")).length, { timeout: 30_000 }).toBe(before + 1);
  }
  const started = await press(page, sim, "play", "ModelStarted");
  await waitTick(frame, 45);
  const stopped = await press(page, sim, "pause", "ModelStopped");
  console.log("RP8-A2P1-STOP", JSON.stringify(stopped));
  expect(stopped.data.by).toBe("student");
  const saved = await saveMoment(page, stopped.seq);
  expect(saved).toMatchObject({ itemKind: "moment", startedSeq: started.seq, reproducible: true });
  expect([...saved.pieces].sort()).toEqual(["picture", "replay", "state"]);
  const scale = await frame.evaluate(() => {
    const el = document.querySelector("#environment canvas") as HTMLElement;
    return el.getBoundingClientRect().width / ((window as any).model.env.width as number);
  });
  const { last, check } = await openViewer(page, saved);
  console.log("RP8-A2P1-CHECK", JSON.stringify({ last, liveScale: scale, check }));
  expect(check).toMatchObject({ op: "checked", item: saved.item, tick: last, result: "exact" });
  expect((await viewer(page)).failures).toEqual([]);
  await page.getByTestId("replay-close").click({ timeout: 30_000 });
  await expect(page.getByTestId("replay-viewer")).toHaveCount(0);

  // ---- after a Reset (BG8; plan 027 AR5, plan 028 M27): this model is `replayAfterReset: "exact"` (20 of 20 in
  // fixtures/evolution-readiness/after-reset-matrix.json, since the shell closes message boxes at a Reset), so the
  // save is reproducible, offers Replay, and the film's check says exact.
  await press(page, sim, "reset", "ModelReset");
  await sim.locator('[data-testid="add-seeds-1"]').click();
  {
    const before = (await events(page, "OrganismsAdded")).length;
    await canvas.click({ position: { x: 0.25 * size.w * s, y: 0.55 * size.h * s } });
    await expect.poll(async () => (await events(page, "OrganismsAdded")).length, { timeout: 30_000 }).toBe(before + 1);
  }
  const started2 = await press(page, sim, "play", "ModelStarted");
  await waitTick(frame, 20);
  const stopped2 = await press(page, sim, "pause", "ModelStopped");
  const saved2 = await saveMoment(page, stopped2.seq);
  console.log("AR5-A2P1-SAVED-AFTER-RESET", JSON.stringify(saved2));
  expect(saved2).toMatchObject({ itemKind: "moment", startedSeq: started2.seq, pausedSeq: stopped2.seq, reproducible: true, reason: null });
  expect([...saved2.pieces].sort()).toEqual(["picture", "replay", "state"]);
  const offers = await page.evaluate(() => (window as any).__hazbot.savedRuns.replayOffers());
  expect(offers.find((o: any) => o.item === saved2.item).offer.shown).toBe(true);
  expect(offers.find((o: any) => o.item === saved.item).offer.shown).toBe(true);
  const after = await openViewer(page, saved2);
  console.log("AR5-A2P1-CHECK-AFTER-RESET", JSON.stringify(after.check));
  expect(after.check).toMatchObject({ op: "checked", item: saved2.item, tick: after.last, result: "exact" });
  expect((await viewer(page)).failures).toEqual([]);
  await page.getByTestId("replay-close").click({ timeout: 30_000 });
  await expect(page.getByTestId("replay-viewer")).toHaveCount(0);

  expect((await record(page)).filter((e) => e.kind === "student-event" && e.actor === "hazbot")).toEqual([]);
  expect(errors).toEqual([]);
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});
