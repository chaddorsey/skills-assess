// Plan 005, unit V9: M4b end to end (slice 2: seeded runs and exact replay).
//
// One live session on A2P3 with `engine=causal&inspect=1`, driven as a student
// drives it: sparks placed through the simulation's own test helper
// (`window.test`), Start and Restart through its own buttons, "Save this run",
// the think box and its picker, each card's Replay control and the viewer's
// own scrubber and Close.
//
//  1. Three runs of ONE setup, separated by Restart, each run to its end and
//     saved. Their stored replay records agree on zones, wind, sparks, speed
//     and configuration, and their three run seeds differ.
//  2. Each of the three replays to its last tick: exact (a `replay` checked
//     entry with result `exact` for each item; the viewer says so).
//  3. An idea is saved in the think box; run 1 is attached as supporting it
//     and run 2 as going against it.
//  4. The whole session (three saves, two attachments, three replays) is
//     exported from the inspector. In a fresh browser profile the file is
//     loaded: its loaded view lists the same items, attachments and saved
//     facts (the inspector's saved section equals the live one exactly) and
//     the same replay checks (the Record tab's `replay` rows equal the live
//     ones exactly, and the file's `replay` entries are the live record's).
//     Nothing is restored into the fresh profile's live page.
import { readFileSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { installNetworkGuard } from "../../../tools/e2e/network-guard";

const SIM = '[data-testid="sim-frame"]';
const SIM_PATH = "/sim/wildfire-model/index.html";
const URL = "/?page=a2p3&engine=causal&inspect=1";
const RUN_LIMIT_MS = 40 * 60_000;
const VIEWPORT = { width: 1440, height: 900 };
const AWAY = { x: 700, y: 885 };
const EXACT = "This replay matches the original.";
const notes: Record<string, unknown> = {};

test.use({ viewport: VIEWPORT });

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const lastSeq = async (page: Page): Promise<number> => (await record(page)).at(-1)?.seq ?? 0;
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const liveFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(SIM_PATH) && !x.url().includes("runSeed="));
  if (!f) throw new Error("live simulation frame not found");
  return f;
};
const viewer = (page: Page): Promise<any> => h<any>(page, "savedRuns.viewer");

async function collapse(page: Page): Promise<void> {
  if (await page.getByTestId("inspector-collapse").isVisible()) await page.getByTestId("inspector-collapse").click();
  await expect(page.getByTestId("inspector-expand")).toBeVisible();
}
async function expand(page: Page): Promise<void> {
  if (await page.getByTestId("inspector-expand").isVisible()) await page.getByTestId("inspector-expand").click();
  await expect(page.getByTestId("inspector-tab-runs")).toBeVisible();
}
async function boot(page: Page): Promise<FrameLocator> {
  await page.goto(URL, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && !!(window as any).__hazbot?.engine && !!(window as any).__hazbot?.thinking, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  await page.waitForFunction(() => typeof (window as any).__hazbot?.inspector === "function", undefined, { timeout: 120_000 });
  await page.waitForTimeout(3000);
  await collapse(page);
  return sim;
}

// A statement or the engine's question waiting on a card: answered so it
// blocks no control (m4a.spec.ts's clearCard).
async function clearCard(page: Page): Promise<void> {
  if ((await h<any>(page, "pageChange.status")).blocked === "statement-open") {
    const c = page.getByTestId("statement-card");
    await expect(c).toBeVisible();
    await page.getByTestId("statement-wonder").click();
    await c.getByRole("textbox", { name: "If I", exact: true }).fill("put the spark at the edge of the zone");
    await c.getByRole("textbox", { name: "then", exact: true }).fill("the fire");
    await c.getByRole("textbox", { name: "will", exact: true }).fill("spread the same way");
    await c.getByRole("textbox", { name: "because", exact: true }).fill("the grass is the same everywhere in the zone");
    await page.getByTestId("statement-save-prediction").click();
    await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
  }
  const option = page.getByTestId("engine-card-option-find-out");
  if (await option.isVisible()) await option.click();
}

async function sparksIfNone(page: Page): Promise<void> {
  await liveFrame(page).evaluate(() => {
    const w = window as any;
    if (w.sim.sparks.length > 0) return;
    w.test.placeSparkInZone(0);
    w.test.placeSparkInZone(1);
  });
}
async function press(page: Page, sim: FrameLocator, name: string, button: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator(`[data-testid="${button}"]`).click();
  await page.mouse.move(AWAY.x, AWAY.y);
  await expect.poll(async () => (await events(page, name)).length, { timeout: 60_000 }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}
async function runToEnd(page: Page, sim: FrameLocator): Promise<{ start: any; end: any }> {
  await sparksIfNone(page);
  const start = await press(page, sim, "SimulationStarted", "start-button");
  await expect
    .poll(async () => (await events(page, "SimulationEnded")).some((e) => e.seq > start.seq), { timeout: RUN_LIMIT_MS, intervals: [2000] })
    .toBe(true);
  const end = (await events(page, "SimulationEnded")).find((e) => e.seq > start.seq);
  return { start, end };
}
async function saveRun(page: Page): Promise<any> {
  const before = await lastSeq(page);
  const button = page.getByTestId("saved-runs-save-run");
  await expect(button).toBeVisible({ timeout: 60_000 });
  await button.click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved" && e.seq > before).length, { timeout: 60_000 }).toBe(1);
  return (await record(page)).find((e) => e.kind === "saved" && e.seq > before);
}

const card = (page: Page, item: string): Locator => page.locator(`[data-testid="saved-card"][data-item="${item}"]`);
// Replays an item from its card to its last tick through the viewer's
// scrubber; returns the entries the replay appended.
async function replayToEnd(page: Page, item: string): Promise<any[]> {
  const c = card(page, item);
  await expect(c).toBeVisible({ timeout: 60_000 });
  if (!(await c.locator("details").evaluate((d) => (d as HTMLDetailsElement).open))) await c.locator("summary").click();
  const before = await lastSeq(page);
  await expect(c.getByTestId("saved-card-replay")).toBeEnabled({ timeout: 60_000 });
  await c.getByTestId("saved-card-replay").click();
  await expect(page.getByTestId("replay-viewer")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-testid="replay-frame"]')).toHaveCount(1);
  await expect
    .poll(async () => {
      const v = await viewer(page);
      return v?.phase === "ready" && v.tick === 0;
    }, { timeout: 600_000, intervals: [500] })
    .toBe(true);
  await page.getByTestId("replay-scrubber").focus();
  await page.keyboard.press("End");
  await expect
    .poll(async () => {
      const v = await viewer(page);
      return v.phase === "ready" && v.tick === v.lastTick ? v.result : null;
    }, { timeout: 900_000, intervals: [500] })
    .toBe("exact");
  await expect(page.getByTestId("replay-message")).toHaveText(EXACT);
  await page.getByTestId("replay-close").click();
  await expect(page.getByTestId("replay-viewer")).toBeHidden();
  await expect(page.locator('[data-testid="replay-frame"]')).toHaveCount(0);
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "replay" && e.op === "closed" && e.seq > before)).toBe(true);
  return (await record(page)).filter((e) => e.seq > before && e.kind === "replay" && e.item === item);
}

// The inspector's saved section and its Record tab's `replay` rows, as plain data.
async function runsTab(page: Page): Promise<void> {
  await expand(page);
  await page.getByTestId("inspector-tab-runs").click();
  await expect(page.getByTestId("inspector-panel-runs")).toBeVisible();
}
const savedSection = (page: Page) =>
  page.getByTestId("inspector-panel-runs").evaluate((panel) => {
    const t = (e: Element | null) => (e ? (e as HTMLElement).innerText.replace(/\s+/g, " ").trim() : null);
    const d = (e: Element, k: string): string => (e as HTMLElement).dataset[k] ?? "(none)";
    return {
      none: t(panel.querySelector('[data-testid="inspector-saved-none"]')),
      items: [...panel.querySelectorAll('[data-testid="inspector-saved-item"]')].map((e) => ({ item: d(e, "item"), onShelf: d(e, "onShelf"), cells: [...e.querySelectorAll("td")].map((c) => t(c)) })),
      current: t(panel.querySelector('[data-testid="inspector-saved-current"]')),
      wordings: [...panel.querySelectorAll('[data-testid="inspector-saved-wording"]')].map((w) => ({
        seq: d(w, "seq"),
        current: d(w, "current"),
        heading: t(w.querySelector("h4")),
        attachments: [...w.querySelectorAll('[data-testid="inspector-saved-attachment"]')].map((a) => ({ item: d(a, "item"), stance: d(a, "stance"), bears: d(a, "bears"), text: t(a) })),
      })),
    };
  });
// The Record tab's rows for `replay` entries: [seq, summary text], the time column left out.
async function replayRows(page: Page): Promise<string[][]> {
  await expand(page);
  await page.getByTestId("inspector-tab-record").click();
  const rows = page.locator('[data-testid="inspector-record-row"][data-kind="replay"]');
  return rows.evaluateAll((els) =>
    els.map((e) => {
      const cells = [...e.querySelectorAll("td")].map((c) => (c as HTMLElement).innerText.replace(/\s+/g, " ").trim());
      return [(e as HTMLElement).dataset.seq ?? "", ...cells.slice(2)];
    }),
  );
}

test.afterAll(() => {
  console.log(`M4B-NOTES ${JSON.stringify(notes)}`);
});

test("M4b: three seeded runs of one setup saved and replayed exact; the session exports and loads in a fresh profile with its replay checks", async ({ page, browser }) => {
  test.setTimeout(3 * 3_600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);
  const sessionId = (await record(page)).find((e) => e.kind === "session")!.sessionId;

  // =========================================================== 1. three runs of one setup, separated by Restart
  const saved: any[] = [];
  const pieces: any[] = [];
  for (let n = 1; n <= 3; n++) {
    if (n > 1) {
      await clearCard(page);
      await press(page, sim, "SimulationRestarted", "restart-button");
    }
    const { start, end } = await runToEnd(page, sim);
    const s = await saveRun(page);
    expect(s, `run ${n}: saved, reproducible`).toMatchObject({ itemKind: "run", startedSeq: start.seq, page: "a2p3", reproducible: true, reason: null });
    const piece = await h<any>(page, "savedRuns.replayPiece", s.item);
    expect(piece, `run ${n}: a stored replay record`).not.toBeNull();
    expect(piece.runSeed, `run ${n}: the run seed is SimulationStarted's`).toBe(start.data.runSeed);
    saved.push(s);
    pieces.push(piece);
    notes[`run${n}`] = { item: s.item, runSeed: piece.runSeed, islandSeed: piece.islandSeed, ticks: piece.ticks, endReason: end.data?.reason, sparks: piece.sparks };
  }
  const items = saved.map((s) => s.item as string);
  expect(new Set(items).size).toBe(3);
  // One setup.
  for (const p of pieces.slice(1)) {
    expect(p.zones).toEqual(pieces[0].zones);
    expect(p.wind).toEqual(pieces[0].wind);
    expect(p.sparks).toEqual(pieces[0].sparks);
    expect(p.speedIndex).toBe(pieces[0].speedIndex);
    expect(p.config).toEqual(pieces[0].config);
    expect(p.params).toBe(pieces[0].params);
  }
  // Their run seeds differ.
  expect(new Set(pieces.map((p) => p.runSeed)).size, "three different run seeds").toBe(3);

  // =========================================================== 2. each replays exact
  await clearCard(page);
  const startedBefore = (await events(page, "SimulationStarted")).length;
  const endedBefore = (await events(page, "SimulationEnded")).length;
  const beforeReplays = await lastSeq(page);
  for (const [i, item] of items.entries()) {
    const made = await replayToEnd(page, item);
    const checked = made.filter((e) => e.op === "checked");
    expect(checked.length, `run ${i + 1}: checked at the last tick`).toBeGreaterThanOrEqual(1);
    for (const c of checked) expect(c).toMatchObject({ item, result: "exact", tick: pieces[i].ticks, digest: pieces[i].digest });
    expect(made.map((e) => e.op).at(0)).toBe("opened");
    expect(made.map((e) => e.op).at(-1)).toBe("closed");
    notes[`replay${i + 1}`] = made.map((e) => `${e.op}@${e.tick}${e.result ? ` ${e.result}` : ""}`);
  }
  // A replay is never a run: no simulation event came from the three replays.
  const duringReplays = (await record(page)).filter((e) => e.seq > beforeReplays);
  expect(duringReplays.filter((e) => e.kind === "student-event" && /^Simulation(Started|Ended|Stopped|Restarted)$/.test(e.name))).toEqual([]);
  expect((await events(page, "SimulationStarted")).length).toBe(startedBefore);
  expect((await events(page, "SimulationEnded")).length).toBe(endedBefore);
  for (const item of items) await expect(card(page, item).getByTestId("saved-card-differs")).toHaveCount(0);

  // =========================================================== 3. an idea, with two attachments
  await clearCard(page);
  const IDEA = "The same setup burns about the same land each time.";
  await page.getByTestId("thinking-text").fill(IDEA);
  await page.getByTestId("thinking-save-think").click();
  await expect(page.getByTestId("thinking-think-status")).toHaveText("Saved.");
  await clearCard(page);
  const beforeAttach = await lastSeq(page);
  await page.getByTestId("thinking-attach-open").click();
  const picker = page.getByTestId("thinking-picker");
  await expect(picker).toBeVisible();
  const pick = (item: string) => picker.locator(`[data-testid="thinking-picker-item"][data-item="${item}"]`);
  await pick(items[0]!).getByRole("checkbox").check();
  await pick(items[0]!).getByRole("combobox").selectOption("supports");
  await pick(items[1]!).getByRole("checkbox").check();
  await pick(items[1]!).getByRole("combobox").selectOption("against");
  await page.getByTestId("thinking-picker-attach").click();
  await expect(picker).toBeHidden();
  await expect(page.getByTestId("thinking-attached-item")).toHaveCount(2);
  const attached = (await record(page)).filter((e) => e.kind === "attachment" && e.seq > beforeAttach);
  expect(attached.map((e) => [e.op, e.item, e.stance]).sort()).toEqual([
    ["attach", items[0], "supports"],
    ["attach", items[1], "against"],
  ].sort());

  // =========================================================== 4. export; a fresh profile loads it
  await runsTab(page);
  const liveSaved = await savedSection(page);
  expect(liveSaved.items.map((i) => i.item).sort()).toEqual([...items].sort());
  expect(liveSaved.wordings.flatMap((w) => w.attachments.map((a) => [a.item, a.stance])).sort()).toEqual([[items[0], "supports"], [items[1], "against"]].sort());
  const liveRows = await replayRows(page);
  notes.liveReplayRows = liveRows;
  expect(liveRows.filter((r) => r.join(" ").includes("checked") && r.join(" ").includes("exact")).length).toBeGreaterThanOrEqual(3);

  const download = page.waitForEvent("download");
  await page.getByTestId("inspector-export").click();
  const file = test.info().outputPath("m4b-export.jsonl");
  await (await download).saveAs(file);
  const lines = readFileSync(file, "utf8").split("\n").filter((l) => l !== "").map((l) => JSON.parse(l));
  const fileEntries = lines.filter((x) => !(typeof x.content === "string" && !("kind" in x)));
  const fileContent = lines.filter((x) => typeof x.content === "string" && !("kind" in x));
  const liveRec = (await record(page)).filter((e) => e.seq <= fileEntries.at(-1).seq);
  const of = (es: any[], kinds: string[]) => es.filter((e) => kinds.includes(e.kind));
  expect(of(fileEntries, ["saved", "unsaved", "attachment"])).toEqual(of(liveRec, ["saved", "unsaved", "attachment"]));
  expect(of(fileEntries, ["replay"])).toEqual(of(liveRec, ["replay"]));
  expect(of(fileEntries, ["replay"]).filter((e) => e.op === "checked").map((e) => [e.item, e.result]).filter(([, r]) => r !== "exact")).toEqual([]);
  // Every piece each `saved` entry names is in the file, the replay record among them.
  for (const s of saved) for (const piece of s.pieces) expect(fileContent.some((c) => c.content === s.item && c.piece === piece), `${s.item}: ${piece} in the file`).toBe(true);
  for (const s of saved) expect(s.pieces, `${s.item}: saved with a replay record`).toContain("replay");
  notes.exportFile = { entries: fileEntries.length, content: fileContent.map((c) => [c.content, c.piece]) };

  const baseURL = test.info().project.use.baseURL;
  const ctx = await browser.newContext({ baseURL, viewport: VIEWPORT, acceptDownloads: true });
  const guard = await installNetworkGuard(ctx);
  const page2 = await ctx.newPage();
  page2.on("pageerror", (e) => errors.push(`fresh: ${String(e)}`));
  try {
    await page2.goto(URL, { waitUntil: "commit" });
    await page2.waitForFunction(() => typeof (window as any).__hazbot?.inspector === "function" && !!(window as any).__hazbot?.savedRuns, undefined, { timeout: 600_000 });
    await expect(page2.getByTestId("saved-runs-empty")).toHaveText("Nothing saved yet.", { timeout: 600_000 });
    const rec2Before = await record(page2);
    expect(rec2Before.filter((e) => ["saved", "attachment", "thinking", "replay"].includes(e.kind))).toEqual([]);
    expect(rec2Before.filter((e) => e.kind === "session").map((e) => e.sessionId)).not.toContain(sessionId);
    await expand(page2);
    await page2.getByTestId("inspector-load-input").setInputFiles(file);
    const banner = page2.getByTestId("inspector-loaded-banner");
    await expect(banner).toBeVisible();
    await expect(banner).toContainText(`(${fileEntries.length} entries, ${fileContent.length} content pieces)`);
    expect(await h<any>(page2, "inspector")).toMatchObject({ mode: "loaded", entries: fileEntries.length, loadedContent: fileContent.length });
    await runsTab(page2);
    // The same items, attachments and saved facts.
    expect(await savedSection(page2)).toEqual(liveSaved);
    // The same replay checks.
    expect(await replayRows(page2)).toEqual(liveRows);
    // Nothing is restored into the fresh profile's live page.
    await expect(page2.getByTestId("saved-runs-empty")).toHaveText("Nothing saved yet.");
    expect(await page2.getByTestId("saved-card").count()).toBe(0);
    expect((await record(page2)).filter((e) => ["saved", "unsaved", "attachment", "replay"].includes(e.kind))).toEqual([]);
    expect(guard.violations, "fresh profile: requests outside localhost and Google Fonts").toEqual([]);
  } finally {
    await ctx.close();
  }

  expect(errors).toEqual([]);
});
