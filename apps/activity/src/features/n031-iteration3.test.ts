// @vitest-environment jsdom
// Plan 031, unit N, ITERATION 3 (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "The owner's
// second-look feedback ... iteration 3": I3-N1..I3-N8; docs/completion/031-N.md "Iteration 3"). Written before the
// fixes, through the real mounts (flood's claim cards, the statement card with "Test this claim", the saved-runs shelf).
import { FLOOD_STATEMENTS, INTRO_STATEMENTS, type EvidenceEntry, type SavedEntry, type SimPage, type ThinkingEntry } from "@hazbot/contracts";
import type { CaptureResult } from "@hazbot/sim-host";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { claimEvidence } from "../evidence/claims";
import { createMemoryContent } from "../evidence/content";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { createMemoryStore, type EvidenceStore } from "../evidence/store";
import { RUNGS, rungQuery } from "../rungs/rungs";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { SIMS } from "../sims/index";
import { wildfireRunLifecycle, wildfireRunPhases } from "../sims/wildfire-model/run-lifecycle";
import { setStoryDrawerProbe, storyAddButton } from "../storyboard/add-button";
import { createSurface } from "../surface";
import type { FeatureContext } from "../main";
import { itemTitle } from "./attach-control";
import { titlesOf } from "./claim-words";
import { mountClaimTest } from "./claim-test";
import { mountFloodWords } from "./flood-words";
import { mountSavedRuns } from "./saved-runs";
import { createStatementCard, type StatementCard } from "./statement";

const PAGE = "a1p7";
const ON = "?sim=flooding-model&page=a1p7&facts=1&notebook=1&question=1&storyboard=1";
const INTRO = INTRO_STATEMENTS.find((r) => r.id === "ST-FI-001")!;
const TABLE = [...FLOOD_STATEMENTS, { ...INTRO, pages: ["a1p7"], responses: undefined, nodeKind: "knowledge" }] as unknown as typeof FLOOD_STATEMENTS;

let t = 61_000;
let app: HTMLElement;
let dock: HTMLElement;
let record: EvidenceRecord;
beforeEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("div");
  dock = document.createElement("div");
  document.body.append(app, dock);
  record = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "i3", runLifecycle: floodRunLifecycle });
  record.setRung(PAGE);
  setStoryDrawerProbe(null);
});
const q = <E extends Element = HTMLElement>(sel: string, root: ParentNode = document): E | null => root.querySelector<E>(sel);
const tid = <E extends Element = HTMLElement>(id: string, root: ParentNode = document): E | null => q<E>(`[data-testid="${id}"]`, root);
const thinking = (): ThinkingEntry[] => record.entries().filter((e): e is ThinkingEntry => e.kind === "thinking");
const flush = async (): Promise<void> => {
  for (let i = 0; i < 3; i++) await Promise.resolve();
};
const savedRun = (): SavedEntry => {
  const start = record.appendStreamEvent({ name: "SimulationStarted", data: {}, at: 0 })!;
  record.appendStreamEvent({ name: "SimulationEnded", data: { reason: "ByItself" }, at: 0 });
  record.appendStreamEvent({ name: "SimulationRestarted", data: {}, at: 0 });
  const id = itemOf(record.entries(), start.seq, null)!;
  return record.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY } as never) as SavedEntry;
};
const mount = (search = ON) => {
  const debug: Record<string, unknown> = {};
  const words = mountFloodWords({ sim: SIMS["flooding-model"] as never, surface: createSurface(app), debug: debug as never }, record, PAGE, search, { addToStoryboard: () => undefined })!;
  const st: StatementCard = createStatementCard(dock, record, TABLE);
  mountClaimTest({ search, card: st, cards: words.cards!, notebook: { show: vi.fn() }, debug });
  return { words, st };
};
const agreeCiting = (): void => {
  tid<HTMLButtonElement>("statement-agree")!.click();
  const sel = tid<HTMLSelectElement>("statement-run")!;
  sel.value = [...sel.options].find((o) => o.value !== "")!.value;
  sel.dispatchEvent(new Event("change"));
  tid<HTMLButtonElement>("statement-use-run")!.click();
};

describe("I3-N1 (bug): a claim chosen from an intro card, a run cited, then Test this claim: it is on the pinboard", () => {
  it("an intro statement (ST-FI-001) is pinned", async () => {
    savedRun();
    const { words, st } = mount();
    st.pose(INTRO.id);
    agreeCiting();
    await flush();
    tid<HTMLButtonElement>("statement-test")!.click();
    await flush();
    expect(words.cards!.status().pinned).toHaveLength(1);
    expect(thinking()[0]).toMatchObject({ from: "ST-FI-001", text: "" });
  });
});

describe("I3-N2: the answered card: Test this claim, the smaller Attach a run, Dismiss; the link takes the card over", () => {
  it("the link: ONE run pulldown, Attach, Cancel (back); Attach pins with the run attached, Post My Claim showing, card gone", async () => {
    const item = savedRun();
    const { words, st } = mount();
    st.pose(INTRO.id);
    agreeCiting();
    await flush();
    const link = tid<HTMLButtonElement>("statement-attach-run")!;
    expect([link.hidden, link.textContent]).toEqual([false, "Attach a run"]);
    expect(tid("statement-test")!.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    link.click();
    expect([tid("statement-test")!.hidden, tid("statement-dismiss")!.hidden, link.hidden]).toEqual([true, true, true]);
    const sel = tid<HTMLSelectElement>("statement-attach-run-select")!;
    expect(document.querySelectorAll('[data-testid="statement-attach-run-select"]')).toHaveLength(1);
    expect([tid("statement-attach-run-attach")!.textContent, tid("statement-attach-run-cancel")!.textContent]).toEqual(["Attach", "Cancel"]);
    tid<HTMLButtonElement>("statement-attach-run-cancel")!.click();
    expect([tid("statement-test")!.hidden, link.hidden]).toEqual([false, false]);
    link.click();
    sel.value = item.item;
    sel.dispatchEvent(new Event("change"));
    // Plan 031 unit H (H1, named edit): then the supports / goes-against pulldown before Attach is enabled.
    const stance = tid<HTMLSelectElement>("statement-attach-run-stance")!;
    stance.value = "supports";
    stance.dispatchEvent(new Event("change"));
    tid<HTMLButtonElement>("statement-attach-run-attach")!.click();
    await flush();
    expect(tid("statement-card")).toBeNull();
    const pin = words.cards!.status().pinned[0]!;
    expect(claimEvidence(record.entries(), pin).items.map((i) => [i.item, i.stance])).toEqual([[item.item, "supports"]]);
    expect(tid<HTMLButtonElement>("claim-make", q(`[data-claim="${pin}"]`)!)!.hidden).toBe(false);
  });
  it("with no run saved, the view says so (the shelf's approved words) and Attach is disabled", async () => {
    record.appendStreamEvent({ name: "SimulationStarted", data: {}, at: 0 });
    record.appendStreamEvent({ name: "SimulationEnded", data: { reason: "ByItself" }, at: 0 });
    const { st } = mount();
    st.pose(INTRO.id);
    agreeCiting();
    await flush();
    tid<HTMLButtonElement>("statement-attach-run")!.click();
    expect(tid("statement-attach-run-empty")!.textContent).toBe("Nothing saved yet.");
    expect(tid<HTMLButtonElement>("statement-attach-run-attach")!.disabled).toBe(true);
  });
});

describe("I3-N3..N6: the check badge, the subquestion label, the Edit pencil, the sub-question button", () => {
  it("I3-N3: in the storyboard, the add icon carries a checkmark badge", () => {
    setStoryDrawerProbe(() => true);
    const b = storyAddButton({ kind: "claim", ref: "claim-1" }, () => undefined);
    document.body.append(b);
    expect(b.querySelector('[data-badge="check"]')).not.toBeNull();
    expect(b.getAttribute("aria-label")).toBe("Added to storyboard");
  });
  it("I3-N4, N5, N6", () => {
    savedRun();
    mount();
    // N6: the sub-question control is a button reading "Add a sub-question".
    const add = tid<HTMLButtonElement>("claim-subq-add")!;
    expect([add.textContent, add.classList.contains("claim-button")]).toEqual(["Add a sub-question", true]);
    add.click();
    tid<HTMLInputElement>("claim-subq-input")!.value = "Does a longer storm matter?";
    tid("claim-subq-form")!.dispatchEvent(new Event("submit", { cancelable: true }));
    (tid<HTMLTextAreaElement>("flood-words-text")!).value = "Rain floods.";
    tid<HTMLButtonElement>("flood-words-save")!.click();
    const card = q('[data-claim="claim-1"]')!;
    // N5: Edit is a pencil icon (its name "Edit"), before the storyboard button.
    const edit = tid<HTMLButtonElement>("claim-edit", card)!;
    expect([edit.textContent, edit.getAttribute("aria-label"), edit.querySelector("svg") !== null]).toEqual(["", "Edit", true]);
    expect(edit.compareDocumentPosition(tid("story-add", card)!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // N4: a posted claim: "Attach to subquestion" above its pulldown.
    record.append({ kind: "thinking", box: "think", version: 2, previousSeq: thinking()[0]!.seq, text: "Rain floods.", because: "", frame: null, evidence: [{ kind: "run", run: 1 }], ideaSource: "student", kept: false, claim: "claim-1", form: "claim" } as never);
    const label = q(".claim-attach-label", card)!;
    expect(label.firstChild!.textContent).toBe("Attach to subquestion");
    expect(label.querySelector("select")).not.toBeNull();
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n");
    expect(css).toMatch(/\.claim-attach-label \{[^}]*flex-direction: column/);
  });
});

describe("I3-N7: a saved run's title can be edited; the generated title shows in italics", () => {
  const SIM = { key: "wildfire-model", runPhase: wildfireRunPhases, runLifecycle: wildfireRunLifecycle, pages: { list: RUNGS as readonly SimPage[], query: (p: SimPage) => rungQuery(p as (typeof RUNGS)[number]) } };
  it("pencil (Edit) left of the storyboard button; Enter saves a title note; the card, the attach titles and the record show it", async () => {
    let clock = 1_000;
    const store = (): EvidenceStore => ({ persisted: true, load: () => [], append: () => undefined });
    const r = createRecord({ store: store(), now: () => (clock += 1000), sessionId: "s1" });
    r.setRung("a2p3");
    const root = document.createElement("main");
    document.body.append(root);
    const host = { subscribeState: () => () => undefined, subscribeHello: () => () => undefined };
    const capture = { register: () => true, take: (): Promise<CaptureResult> => Promise.resolve({ ok: true, picture: "data:image/jpeg;base64,P", width: 480, height: 318, differing: 0.6 }) };
    const ctx = { sim: SIM, surface: { root, thinking: root }, frame: document.createElement("iframe"), host, debug: {} } as unknown as FeatureContext;
    mountSavedRuns(ctx, r, capture, { content: createMemoryContent(), search: "", addToStoryboard: () => undefined })!;
    const start = r.appendStreamEvent({ name: "SimulationStarted", data: {}, at: clock })!;
    r.appendStreamEvent({ name: "SimulationStopped", data: {}, at: clock });
    for (let i = 0; i < 5; i++) await new Promise((res) => setTimeout(res, 0));
    tid<HTMLButtonElement>("saved-runs-save-run")!.click();
    for (let i = 0; i < 5; i++) await new Promise((res) => setTimeout(res, 0));
    const item = `run:s1:${start.seq}`;
    const card = q(`[data-testid="saved-card"][data-item="${item}"]`)!;
    const generated = tid("saved-card-title", card)!.textContent!;
    // Close the note prompt the save opened, if any.
    const noteInput = tid<HTMLInputElement>("saved-card-note-input", card);
    if (noteInput) noteInput.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    const pencil = tid<HTMLButtonElement>("saved-card-title-edit", card)!;
    expect(pencil.getAttribute("aria-label")).toBe("Edit");
    expect(pencil.compareDocumentPosition(tid("story-add", card)!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    pencil.click();
    const input = tid<HTMLInputElement>("saved-card-title-input", card)!;
    expect(input.value).toBe(generated);
    input.value = "Windy drought run";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    for (let i = 0; i < 5; i++) await new Promise((res) => setTimeout(res, 0));
    const notes = r.entries().filter((e): e is Extract<EvidenceEntry, { kind: "note" }> => e.kind === "note");
    expect(notes.map((n) => [n.item, n.text, (n as { field?: string }).field])).toEqual([[item, "Windy drought run", "title"]]);
    const after = q(`[data-testid="saved-card"][data-item="${item}"]`)!;
    expect(tid("saved-card-title", after)!.textContent).toBe("Windy drought run");
    expect([tid("saved-card-original", after)!.textContent, tid("saved-card-original", after)!.tagName]).toEqual([generated, "EM"]);
    expect(itemTitle(r.entries(), item, titlesOf(SIM as never))).toMatch(/^Windy drought run/);
  });
});

describe("I3-N8: the run-sorting screen's way in", () => {
  // Plan 031 unit H (H6, named edit; the owner, 2026-12-15: "The Open the notebook wide button is unnecessary -- the
  // arrows buttons are visible now"): My Runs' button is gone; the chevron in the tab row, named with the same approved
  // words, opens the notebook wide and back. Was: "My Runs shows a visible button with the control's approved words".
  it("no Open the notebook wide button; the chevron, with the control's approved words, opens the notebook wide and back", async () => {
    const { mountNotebook } = await import("./notebook");
    document.body.innerHTML = `<div class="surface-left"><div class="surface-thinking"></div><section class="saved-runs"></section></div>`;
    const column = document.querySelector<HTMLElement>(".surface-left")!;
    const nb = mountNotebook({ column, claims: column.querySelector<HTMLElement>(".surface-thinking")!, shelf: column.querySelector<HTMLElement>(".saved-runs")!, search: "?notebook=1" })!;
    expect(tid("notebook-open-wide")).toBeNull();
    const b = tid<HTMLButtonElement>("notebook-expand")!;
    expect(b.closest('[data-testid="notebook-tabs"]')).not.toBeNull();
    expect(b.getAttribute("aria-label")).toBe("Open the notebook wide");
    b.click();
    expect([nb.wide(), b.getAttribute("aria-label"), b.getAttribute("aria-expanded")]).toEqual([true, "Put the notebook back at the side", "true"]);
    b.click();
    expect(nb.wide()).toBe(false);
  });
});
