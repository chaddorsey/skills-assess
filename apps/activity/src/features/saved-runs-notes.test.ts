// @vitest-environment jsdom
// Plan 019, unit N1 (the owner, 2026-12-06): a brief note on every saved item, on the common saved-runs feature. The
// prompt at a save, the note on the card, editing it, an empty note removing it, the "Add a note" link, the draft
// words (shown only with drafts=1, marked), and the record's `note` entries. Mounted as saved-runs.test.ts mounts
// the feature: a real record, the memory content store, wildfire's real run phase and lifecycle, a fake host and a
// fake capture. The browser, both simulations and the layout are exercised by e2e/run-notes.spec.ts.
import type { EvidenceEntry, SimPage } from "@hazbot/contracts";
import type { CaptureResult } from "@hazbot/sim-host";
import { beforeEach, describe, expect, it } from "vitest";
import { createMemoryContent } from "../evidence/content";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import type { EvidenceStore } from "../evidence/store";
import { RUNGS, rungQuery } from "../rungs/rungs";
import { wildfireRunLifecycle, wildfireRunPhases } from "../sims/wildfire-model/run-lifecycle";
import type { FeatureContext } from "../main";
import { RUN_NOTE_WORDS, mountSavedRuns, noteChange, noteView, runNoteWording } from "./saved-runs";

let clock = 1_000;
let record: EvidenceRecord;
const store = (): EvidenceStore => ({ persisted: true, load: () => [], append: () => undefined });
const ev = (name: string, data: unknown = {}) => record.appendStreamEvent({ name, data, at: clock })!;
const settle = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
};
const SIM = {
  key: "wildfire-model",
  runPhase: wildfireRunPhases,
  runLifecycle: wildfireRunLifecycle,
  pages: { list: RUNGS as readonly SimPage[], query: (p: SimPage) => rungQuery(p as (typeof RUNGS)[number]) },
};

beforeEach(() => {
  document.body.replaceChildren();
  clock = 1_000;
  open = false;
  record = createRecord({ store: store(), now: () => (clock += 1000), sessionId: "s1" });
  record.setRung("a2p3");
});

function mount(search: string) {
  const root = document.createElement("main");
  document.body.append(root);
  const host = { subscribeState: () => () => undefined, subscribeHello: () => () => undefined };
  const capture = { register: () => true, take: (): Promise<CaptureResult> => Promise.resolve({ ok: true, picture: "data:image/jpeg;base64,P", width: 480, height: 318, differing: 0.6 }) };
  const debug: Record<string, any> = {};
  const ctx = { sim: SIM, surface: { root, thinking: root }, frame: document.createElement("iframe"), host, debug } as unknown as FeatureContext;
  mountSavedRuns(ctx, record, capture, { content: createMemoryContent(), search })!;
  return debug;
}
const within = (item: string, id: string): HTMLElement | null => document.querySelector<HTMLElement>(`[data-testid="saved-card"][data-item="${item}"] [data-testid="${id}"]`);
const noteEntries = () => record.entries().filter((e): e is Extract<EvidenceEntry, { kind: "note" }> => e.kind === "note");
// A run, paused: "Save this run" saves it. The run saved before, still paused, is restarted first.
let open = false;
async function saveARun(): Promise<string> {
  if (open) {
    ev("SimulationEnded", { reason: "SimulationRestarted" });
    ev("SimulationRestarted");
  }
  open = true;
  const start = ev("SimulationStarted", {});
  ev("SimulationStopped", {});
  await settle();
  document.querySelector<HTMLButtonElement>('[data-testid="saved-runs-save-run"]')!.click();
  await settle();
  return `run:s1:${start.seq}`;
}
const type = (input: HTMLInputElement, text: string, key: "Enter" | "Escape" | null): void => {
  input.value = text;
  if (key) input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  else input.blur();
};

describe("N1, pure: the words and what a card's note area shows", () => {
  // The prompt was approved by the owner, 2026-12-06 ("approve note prompt"): its expectations moved from draft to approved.
  // The placeholder was withdrawn by the owner, 2026-12-06 ("No hint"): its row and its expectations are gone.
  it("'Add a note' and the prompt are the owner's wording, shown always; there is no placeholder row", () => {
    expect(RUN_NOTE_WORDS.addNote).toEqual({ text: "Add a note", status: "approved" });
    expect(runNoteWording("addNote", "")).toEqual({ text: "Add a note", draft: false });
    expect(runNoteWording("prompt", "")).toEqual({ text: "A note about this run?", draft: false });
    expect(runNoteWording("prompt", "?drafts=1")).toEqual({ text: "A note about this run?", draft: false });
    expect(Object.keys(RUN_NOTE_WORDS)).toEqual(["addNote", "prompt"]);
  });

  it("a card shows its field while editing, else its note, else the link; a change is one entry, a non-change none", () => {
    const start = ev("SimulationStarted", {});
    const item = `run:s1:${start.seq}`;
    record.append({ kind: "saved", item, itemKind: "run", sessionId: "s1", startedSeq: start.seq, pausedSeq: null, page: "a2p3", pieces: [], reproducible: false, reason: "saved before replay existed" });
    expect(noteView(record.entries(), item, null)).toEqual({ mode: "add" });
    expect(noteView(record.entries(), item, { prompt: true })).toEqual({ mode: "editing", prompt: true, text: null });
    expect(noteChange(record.entries(), item, "   ")).toBeNull();
    expect(noteChange(record.entries(), item, " wet  ground ")).toEqual({ kind: "note", item, text: "wet ground" });
    record.append({ kind: "note", item, text: "wet ground" });
    expect(noteView(record.entries(), item, null)).toEqual({ mode: "note", text: "wet ground" });
    expect(noteChange(record.entries(), item, "wet ground")).toBeNull();
    expect(noteChange(record.entries(), item, "")).toEqual({ kind: "note", item, text: null });
  });
});

describe("N1, mounted: the prompt, the note, editing, removing, and 'Add a note'", () => {
  it("a save opens the new card's field with the prompt (drafts=1, marked), focused; Enter keeps the note, shown on the card", async () => {
    mount("?drafts=1");
    const item = await saveARun();
    const input = within(item, "saved-card-note-input") as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(document.activeElement).toBe(input);
    expect(input.maxLength).toBe(140);
    const prompt = within(item, "saved-card-note-prompt")!;
    expect(prompt.textContent).toBe("A note about this run?");
    expect(prompt.dataset.wording).toBeUndefined();
    expect(input.placeholder).toBe("");
    expect(within(item, "saved-card-add-note")).toBeNull();
    type(input, "  Dry grass burned fast  ", "Enter");
    await settle();
    expect(within(item, "saved-card-note-input")).toBeNull();
    expect(within(item, "saved-card-note-text")!.textContent).toBe("Dry grass burned fast");
    expect(within(item, "saved-card-add-note")).toBeNull();
    expect(noteEntries().map(({ kind, item: i, text }) => ({ kind, item: i, text }))).toEqual([{ kind: "note", item, text: "Dry grass burned fast" }]);
  });

  it("without drafts=1 the field opens with the approved prompt and no placeholder; skipping (Escape, or leaving it empty) writes nothing and shows 'Add a note'", async () => {
    mount("");
    const first = await saveARun();
    const input = within(first, "saved-card-note-input") as HTMLInputElement;
    expect(within(first, "saved-card-note-prompt")!.textContent).toBe("A note about this run?");
    expect(input.placeholder).toBe("");
    expect(document.querySelector('[data-wording="draft"]')).toBeNull();
    type(input, "half typed", "Escape");
    await settle();
    expect(within(first, "saved-card-add-note")!.textContent).toBe("Add a note");
    const second = await saveARun();
    type(within(second, "saved-card-note-input") as HTMLInputElement, "", null);
    await settle();
    expect(within(second, "saved-card-add-note")!.textContent).toBe("Add a note");
    expect(noteEntries()).toEqual([]);
  });

  it("'Add a note' opens the field without the prompt; leaving the field keeps what was typed", async () => {
    mount("?drafts=1");
    const item = await saveARun();
    (within(item, "saved-card-note-input") as HTMLInputElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    within(item, "saved-card-add-note")!.click();
    await settle();
    const input = within(item, "saved-card-note-input") as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    expect(within(item, "saved-card-note-prompt")).toBeNull();
    expect(input.value).toBe("");
    type(input, "Second try: less wind", null);
    await settle();
    expect(within(item, "saved-card-note-text")!.textContent).toBe("Second try: less wind");
    expect(noteEntries().map((e) => e.text)).toEqual(["Second try: less wind"]);
  });

  it("a note is edited by pressing it (the field holds it); the same words write nothing, new words one entry, an empty note removes it", async () => {
    mount("?drafts=1");
    const item = await saveARun();
    type(within(item, "saved-card-note-input") as HTMLInputElement, "first words", "Enter");
    await settle();
    within(item, "saved-card-note-text")!.click();
    await settle();
    let input = within(item, "saved-card-note-input") as HTMLInputElement;
    expect(input.value).toBe("first words");
    expect(within(item, "saved-card-note-prompt")).toBeNull();
    type(input, "first words", "Enter");
    await settle();
    expect(noteEntries()).toHaveLength(1);
    within(item, "saved-card-note-text")!.click();
    await settle();
    type(within(item, "saved-card-note-input") as HTMLInputElement, "better words", "Enter");
    await settle();
    expect(within(item, "saved-card-note-text")!.textContent).toBe("better words");
    within(item, "saved-card-note-text")!.click();
    await settle();
    input = within(item, "saved-card-note-input") as HTMLInputElement;
    type(input, "   ", "Enter");
    await settle();
    expect(within(item, "saved-card-note-text")).toBeNull();
    expect(within(item, "saved-card-add-note")!.textContent).toBe("Add a note");
    expect(noteEntries().map((e) => e.text)).toEqual(["first words", "better words", null]);
  });

  it("save -> field focused -> a press on the card's summary: the field stays until the press is over, the click opens the card, then the field closes", async () => {
    mount("?drafts=1");
    const item = await saveARun();
    const li = document.querySelector<HTMLElement>(`[data-testid="saved-card"][data-item="${item}"]`)!;
    const input = within(item, "saved-card-note-input") as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    const summary = li.querySelector<HTMLElement>("summary")!;
    const details = li.querySelector<HTMLDetailsElement>("details")!;
    input.value = "typed before the press";
    // The press: mousedown on the summary moves the focus off the field (jsdom does not, so blur it as a browser would).
    summary.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    input.blur();
    await settle();
    // Nothing moves while the button is down: the field and the card's layout are as they were.
    expect(within(item, "saved-card-note-input")).toBe(input);
    expect(li.classList.contains("saved-card-noting")).toBe(true);
    expect(noteEntries()).toEqual([]);
    summary.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    summary.click();
    await settle();
    expect(li.querySelector("details")).toBe(details);
    expect(details.open).toBe(true);
    expect(within(item, "saved-card-note-input")).toBeNull();
    expect(within(item, "saved-card-note-text")!.textContent).toBe("typed before the press");
    expect(noteEntries().map((e) => e.text)).toEqual(["typed before the press"]);
    // The next render keeps the card open.
    ev("SimulationStarted", {});
    await settle();
    expect(li.querySelector<HTMLDetailsElement>("details")!.open).toBe(true);
  });

  // Orchestrator, 2026-12-06: flood-saved-runs 1280x800 failed 2 of 6 in N2's runs with the prompt open and unfocused.
  it("a field that never held the focus closes after the next press ends elsewhere; a field opened by that press stays", async () => {
    mount("?drafts=1");
    const focus = HTMLInputElement.prototype.focus;
    HTMLInputElement.prototype.focus = function () {};
    let item: string;
    try {
      item = await saveARun();
    } finally {
      HTMLInputElement.prototype.focus = focus;
    }
    const li = document.querySelector<HTMLElement>(`[data-testid="saved-card"][data-item="${item}"]`)!;
    const input = within(item, "saved-card-note-input") as HTMLInputElement;
    expect(document.activeElement).not.toBe(input);
    const summary = li.querySelector<HTMLElement>("summary")!;
    summary.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    summary.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    summary.click();
    await settle();
    await new Promise((r) => setTimeout(r, 5));
    await settle();
    expect(li.querySelector<HTMLDetailsElement>("details")!.open).toBe(true);
    expect(within(item, "saved-card-note-input")).toBeNull();
    expect(within(item, "saved-card-add-note")).not.toBeNull();
    expect(noteEntries()).toEqual([]);
    // A press whose own click opens a field ("Add a note") leaves that field open.
    const add = within(item, "saved-card-add-note") as HTMLElement;
    add.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    add.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    add.click();
    await settle();
    await new Promise((r) => setTimeout(r, 5));
    await settle();
    expect(within(item, "saved-card-note-input")).not.toBeNull();
  });

  it("the record's note entries: one per change, on the item, in key order, no stamp; the field stays put while the card re-renders", async () => {
    const debug = mount("?drafts=1");
    const item = await saveARun();
    const input = within(item, "saved-card-note-input") as HTMLInputElement;
    // The run goes on and ends while the student types: the card re-renders, the field is the same element, focused.
    ev("SimulationStarted", {});
    ev("SimulationEnded", { reason: "ByItself" });
    await settle();
    expect(within(item, "saved-card-note-input")).toBe(input);
    expect(document.activeElement).toBe(input);
    type(input, "x".repeat(200), "Enter");
    await settle();
    const [entry] = noteEntries();
    expect(Object.keys(entry!)).toEqual(["seq", "at", "rung", "kind", "item", "text"]);
    expect(entry).toMatchObject({ kind: "note", item, text: "x".repeat(140), rung: "a2p3" });
    expect(debug.savedRuns.notes()).toEqual([{ item, mode: "note", text: "x".repeat(140) }]);
    expect(debug.savedRuns.noteFailures()).toEqual([]);
  });
});
