// Plan 019, unit N1 (the owner, 2026-12-06): "The student should be able to annotate run cards with a brief text
// note (Prompt them to add a note on saving, allow the note to be edited once created, and add a text "Add a note"
// link to the bottom of a card that doesn't yet have a note." Built on the common saved-runs feature
// (features/saved-runs.ts), so it is checked here on both simulations that have it:
//  - flood, A2P1, with the defaults profile on (`defaults=on`: our column and its shelf; `drafts=1`; the prompt is
//    approved, and the field has no placeholder: the owner, 2026-12-06, "No hint");
//  - wildfire, A2P3, `engine=causal` (no `drafts=1`: the field opens with the approved prompt and no placeholder, and
//    no draft is shown anywhere; "Add a note" and the prompt, the owner's wording, show always).
//
// As the student, on each: (1) run, pause, "Save this run"; (2) the new card opens its note field (focused): write a
// note at the prompt, press Enter, see it on the card; (3) press the note, edit it, press Enter; (4) Restart, run
// again, pause, save the second run and skip the prompt (Escape); its card shows "Add a note"; (5) press "Add a note"
// on that card, write a note and leave the field (a click on the page): the note shows. Every change is one `note`
// entry in the record (the skip writes none), and no other entry carries a note's words. Each card's note area lies
// inside its card, and the card inside the shelf's list.
//
// Pictures to docs/completion/019-N1-shots/.
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const SHOTS = new URL("../../../docs/completion/019-N1-shots/", import.meta.url);
const ADD_A_NOTE = "Add a note";
// Approved by the owner, 2026-12-06 ("approve note prompt"): shown on every page, unmarked.
const PROMPT = "A note about this run?";

const shot = async (page: Page, name: string): Promise<void> => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const noteEntries = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "note");
const card = (page: Page, item: string): Locator => page.locator(`[data-testid="saved-card"][data-item="${item}"]`);

interface SimCase {
  readonly name: "flood" | "wildfire";
  readonly url: string;
  readonly drafts: boolean;
  readonly startButton: string;
  // Gets the live simulation ready for Start (wildfire: sparks), and waits for a run to have gone a while.
  ready(page: Page): Promise<void>;
  goneAWhile(page: Page): Promise<void>;
}

async function liveFrame(page: Page): Promise<Frame> {
  const f = await (await page.locator(SIM).elementHandle())!.contentFrame();
  if (!f) throw new Error("live frame not found");
  return f;
}

const FLOOD: SimCase = {
  name: "flood",
  // Plan 024 unit AP4's sweep (named edit; not caused by AP4; was "...&defaults=on"): `notebook=` (off) is named, as
  // flood-saved-runs.spec.ts names it since plan 021 OX5 put notebook=1 in flood's profile (the shelf is then a tab).
  url: "/?sim=flooding-model&page=a2p1&defaults=on&notebook=",
  drafts: true,
  startButton: "start-stop-button",
  async ready() {},
  async goneAWhile(page) {
    const ticks = async () => (await liveFrame(page)).evaluate(() => (window as any).hazbotRun?.current()?.ticks ?? 0);
    const from = await ticks();
    await expect.poll(ticks, { timeout: 600_000, intervals: [500] }).toBeGreaterThanOrEqual(from + 24);
  },
};
const WILDFIRE: SimCase = {
  name: "wildfire",
  url: "/?page=a2p3&engine=causal",
  drafts: false,
  startButton: "start-button",
  async ready(page) {
    const f = await liveFrame(page);
    const sparks = await f.evaluate(() => ((window as any).sim?.sparks?.length as number | undefined) ?? 0);
    if (sparks === 0) {
      await f.evaluate(() => {
        (window as any).test.placeSparkInZone(0);
        (window as any).test.placeSparkInZone(1);
      });
    }
  },
  async goneAWhile(page) {
    const time = async () => (await liveFrame(page)).evaluate(() => (window as any).sim.time as number);
    await expect.poll(time, { timeout: 300_000, intervals: [200] }).toBeGreaterThan(60);
  },
};

async function boot(page: Page, c: SimCase): Promise<FrameLocator> {
  await page.goto(c.url, { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator(`[data-testid="${c.startButton}"]`)).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  if (c.name === "flood") {
    await expect.poll(async () => (await liveFrame(page)).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
    await expect(sim.locator(`[data-testid="${c.startButton}"]`)).toBeEnabled({ timeout: LOAD_MS });
    // Plan 024 unit AP4's sweep (named edit; not caused by AP4): context=1 (plan 020 CX2) puts a2p1's deck up on entry
    // for a fresh record; dismissed with Start Exploring, as pa2-pages.spec.ts does. Was: no dismissal.
    const deck = page.getByTestId("context");
    if (await deck.waitFor({ state: "visible", timeout: 30_000 }).then(() => true, () => false)) {
      await page.getByTestId("context-start").click();
      await expect(deck).toHaveCount(0);
    }
  } else {
    await h(page, "hazbotReady");
  }
  await expect(page.getByTestId("saved-runs")).toBeVisible();
  await page.waitForTimeout(2_000);
  return sim;
}

async function press(page: Page, sim: FrameLocator, name: string, button: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator(`[data-testid="${button}"]`).click();
  await expect.poll(async () => (await events(page, name)).length, { timeout: 60_000 }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}

// Start, let it go a while, pause, "Save this run": the saved item.
async function runAndSave(page: Page, sim: FrameLocator, c: SimCase): Promise<string> {
  await c.ready(page);
  const start = await press(page, sim, "SimulationStarted", c.startButton);
  await page.mouse.move(640, 780);
  await c.goneAWhile(page);
  await press(page, sim, "SimulationStopped", c.startButton);
  await page.mouse.move(640, 780);
  const before = (await record(page)).filter((e) => e.kind === "saved").length;
  await expect(page.getByTestId("saved-runs-save-run")).toBeVisible({ timeout: 60_000 });
  await page.getByTestId("saved-runs-save-run").click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: 60_000 }).toBe(before + 1);
  const saved = (await record(page)).filter((e) => e.kind === "saved").at(-1);
  expect(saved.startedSeq).toBe(start.seq);
  await expect(card(page, saved.item)).toBeVisible({ timeout: 60_000 });
  return saved.item as string;
}

// The note area lies inside its card, the card inside the list's width, nothing is cut off sideways, and an open
// field shows whole in the list's visible box.
async function checkCard(page: Page, item: string, label: string): Promise<Record<string, unknown>> {
  const r = await card(page, item).evaluate((li) => {
    const box = (e: Element | null) => {
      if (!e) return null;
      const b = e.getBoundingClientRect();
      return { x: b.left, y: b.top, width: b.width, height: b.height };
    };
    const note = li.querySelector('[data-testid="saved-card-note"]');
    return {
      card: box(li),
      note: box(note),
      input: box(li.querySelector('[data-testid="saved-card-note-input"]')),
      list: box(li.closest('[data-testid="saved-runs-shelf"]')),
      noteOverflowX: note ? note.scrollWidth > note.clientWidth + 1 : null,
    };
  });
  expect(r.note, `${label}: the card has its note area`).not.toBeNull();
  const { card: c, note: n, list: l } = r as { card: any; note: any; list: any };
  expect(n.x, `${label}: note inside the card (left)`).toBeGreaterThanOrEqual(c.x - 0.5);
  expect(n.x + n.width, `${label}: note inside the card (right)`).toBeLessThanOrEqual(c.x + c.width + 0.5);
  expect(n.y + n.height, `${label}: note inside the card (bottom)`).toBeLessThanOrEqual(c.y + c.height + 0.5);
  expect(c.x + c.width, `${label}: card inside the list`).toBeLessThanOrEqual(l.x + l.width + 0.5);
  expect(r.noteOverflowX, `${label}: nothing cut off sideways`).toBe(false);
  // An open field shows whole in the list's visible box (the list scrolls to it).
  if (r.input) {
    const i = r.input as any;
    expect(i.y, `${label}: the open field's top is in view`).toBeGreaterThanOrEqual(l.y - 0.5);
    expect(i.y + i.height, `${label}: the open field's bottom is in view`).toBeLessThanOrEqual(l.y + l.height + 0.5);
  }
  return r;
}

for (const c of [FLOOD, WILDFIRE]) {
  test(`${c.name}: a note at the prompt, shown and edited; a second run's prompt skipped, then "Add a note"`, async ({ page }) => {
    test.setTimeout(3_000_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const notes: Record<string, unknown> = {};
    const sim = await boot(page, c);
    const recordBefore = (await record(page)).length;

    // ---- 1. save a run: the new card opens its note field, focused, with the approved prompt.
    const itemA = await runAndSave(page, sim, c);
    const a = card(page, itemA);
    const inputA = a.getByTestId("saved-card-note-input");
    await expect(inputA).toBeVisible();
    await expect(inputA).toBeFocused();
    await expect(inputA).toHaveAttribute("maxlength", "140");
    await expect(a.getByTestId("saved-card-add-note")).toHaveCount(0);
    if (c.drafts) {
      await expect(a.getByTestId("saved-card-note-prompt")).toHaveText(PROMPT);
      await expect(a.getByTestId("saved-card-note-prompt")).not.toHaveAttribute("data-wording", "draft");
      expect(await inputA.getAttribute("placeholder")).toBeNull();
    } else {
      await expect(a.getByTestId("saved-card-note-prompt")).toHaveText(PROMPT);
      expect(await inputA.getAttribute("placeholder")).toBeNull();
      expect(await page.locator('[data-testid="saved-runs"] [data-wording="draft"]').count()).toBe(0);
      expect(await page.locator('[data-testid="saved-runs"]').evaluate((e) => e.textContent ?? "")).not.toContain("[draft]");
    }
    notes.prompt = await checkCard(page, itemA, "prompt open");
    await shot(page, `${c.name}-01-saved-prompt-open`);

    // ---- 2. write a note at the prompt; Enter; it shows on the card.
    const first = c.name === "flood" ? "River rose fast with the levees off" : "Fire ran uphill in the dry zone";
    await inputA.fill(first);
    await inputA.press("Enter");
    await expect(a.getByTestId("saved-card-note-text")).toHaveText(first);
    await expect(a.getByTestId("saved-card-note-input")).toHaveCount(0);
    await expect(a.getByTestId("saved-card-add-note")).toHaveCount(0);
    expect((await noteEntries(page)).map((e) => ({ item: e.item, text: e.text }))).toEqual([{ item: itemA, text: first }]);
    notes.noted = await checkCard(page, itemA, "note shown");
    await shot(page, `${c.name}-02-note-on-card`);

    // ---- 3. edit it: press the note; the field holds it; new words, Enter.
    await a.getByTestId("saved-card-note-text").click();
    const editA = a.getByTestId("saved-card-note-input");
    await expect(editA).toBeFocused();
    await expect(editA).toHaveValue(first);
    await expect(a.getByTestId("saved-card-note-prompt")).toHaveCount(0);
    notes.editing = await checkCard(page, itemA, "editing");
    await shot(page, `${c.name}-03-editing`);
    const edited = `${first}; next time a smaller change`;
    await editA.fill(edited);
    await editA.press("Enter");
    await expect(a.getByTestId("saved-card-note-text")).toHaveText(edited);
    expect((await noteEntries(page)).map((e) => e.text)).toEqual([first, edited]);
    await shot(page, `${c.name}-04-edited`);

    // ---- 4. a second run, saved; its prompt skipped (Escape): nothing written, the card shows "Add a note".
    await press(page, sim, "SimulationRestarted", "restart-button");
    await page.mouse.move(640, 780);
    const itemB = await runAndSave(page, sim, c);
    const b = card(page, itemB);
    await expect(b.getByTestId("saved-card-note-input")).toBeFocused();
    await b.getByTestId("saved-card-note-input").press("Escape");
    await expect(b.getByTestId("saved-card-note-input")).toHaveCount(0);
    await expect(b.getByTestId("saved-card-add-note")).toHaveText(ADD_A_NOTE);
    await expect(a.getByTestId("saved-card-note-text")).toHaveText(edited);
    expect((await noteEntries(page)).map((e) => e.text)).toEqual([first, edited]);
    notes.skipped = await checkCard(page, itemB, "prompt skipped");
    await shot(page, `${c.name}-05-second-run-skipped`);

    // ---- 5. "Add a note" on the second card: the field opens (no prompt), a note, then a click away keeps it.
    await b.getByTestId("saved-card-add-note").click();
    const inputB = b.getByTestId("saved-card-note-input");
    await expect(inputB).toBeFocused();
    await expect(b.getByTestId("saved-card-note-prompt")).toHaveCount(0);
    notes.adding = await checkCard(page, itemB, "Add a note open");
    const second = c.name === "flood" ? "Heavier rain, same river" : "Less wind, slower spread";
    await inputB.fill(second);
    await shot(page, `${c.name}-06-add-a-note-open`);
    // The shelf's heading (it has an id, no test id); a bounded click, so a wrong target fails instead of waiting.
    await page.locator("#saved-runs-heading").click({ timeout: 30_000 });
    await expect(b.getByTestId("saved-card-note-text")).toHaveText(second);
    await expect(b.getByTestId("saved-card-add-note")).toHaveCount(0);
    notes.added = await checkCard(page, itemB, "note added");
    await shot(page, `${c.name}-07-both-notes`);

    // ---- measured for the completion note: each card's note area, and card A opened with its note line.
    const heights = async (item: string) =>
      card(page, item).evaluate((li) => ({
        card: Math.round(li.getBoundingClientRect().height * 100) / 100,
        note: Math.round(li.querySelector('[data-testid="saved-card-note"]')!.getBoundingClientRect().height * 100) / 100,
      }));
    notes.heights = { a: await heights(itemA), b: await heights(itemB) };
    console.log(`N1-HEIGHTS ${c.name} ${JSON.stringify(notes.heights)}`);

    // ---- the record: one entry per change, nothing else follows a note.
    const rec = await record(page);
    const noteRows = rec.filter((e) => e.kind === "note");
    expect(noteRows.map((e) => ({ item: e.item, text: e.text }))).toEqual([
      { item: itemA, text: first },
      { item: itemA, text: edited },
      { item: itemB, text: second },
    ]);
    for (const e of noteRows) expect(Object.keys(e)).toEqual(["seq", "at", "rung", "kind", "item", "text"]);
    // No entry the page, Hazbot, the family or the engine appended carries a note's words.
    const after = rec.filter((e) => e.seq > recordBefore);
    expect(JSON.stringify(after.filter((e) => e.kind !== "note" && e.kind !== "saved"))).not.toContain(first);
    expect(await h(page, "savedRuns.noteFailures")).toEqual([]);
    notes.noteEntries = noteRows;
    expect(errors).toEqual([]);
    test.info().annotations.push({ type: "notes", description: JSON.stringify(notes) });
  });
}
