// @vitest-environment jsdom
// Plan 031, unit N, ITERATION 2 (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "The owner's
// first-look feedback ... iteration 2": I2-N1..I2-N5; docs/completion/031-N.md "Iteration 2"). Written before the fixes
// (each failed on the first build's code: the reproduction), through the real mounts: flood's words box and claim cards
// (mountFloodWords), the statement card (createStatementCard) with "Test this claim" (mountClaimTest), the storyboard's
// sources and record fold, the "Add to storyboard" button.
import { FLOOD_STATEMENTS, type ThinkingEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { planClaimRun } from "../evidence/claims";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { SIMS } from "../sims/index";
import { applyStoryOp } from "../storyboard/journal";
import { freshStoryboard } from "../storyboard/store";
import { createStorySources } from "../storyboard/sources";
import { setStoryDrawerProbe, notifyStoryDrawer, storyAddButton } from "../storyboard/add-button";
import { createSurface } from "../surface";
import { mountClaimTest } from "./claim-test";
import { mountFloodWords } from "./flood-words";
import { createStatementCard, posingDraft, type StatementCard } from "./statement";

const PAGE = "a2p1";
const ON = "?sim=flooding-model&page=a2p1&facts=1&attach=1&notebook=1&question=1";
const ROW = FLOOD_STATEMENTS.find((r) => r.id === "ST-F-026")!;

let t = 41_000;
let app: HTMLElement;
let dock: HTMLElement;
let record: EvidenceRecord;
beforeEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("div");
  dock = document.createElement("div");
  document.body.append(app, dock);
  record = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "i2", runLifecycle: floodRunLifecycle });
  record.setRung(PAGE);
  setStoryDrawerProbe(null);
});
const q = <E extends Element = HTMLElement>(sel: string, root: ParentNode = document): E | null => root.querySelector<E>(sel);
const qa = (sel: string, root: ParentNode = document): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(sel)];
const tid = <E extends Element = HTMLElement>(id: string, root: ParentNode = document): E | null => q<E>(`[data-testid="${id}"]`, root);
const card = (claim: string) => q(`[data-testid="claim-card"][data-claim="${claim}"]`)!;
const thinking = (): ThinkingEntry[] => record.entries().filter((e): e is ThinkingEntry => e.kind === "thinking");
const flush = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};
const mount = (search = ON) => {
  const debug: Record<string, unknown> = {};
  const words = mountFloodWords({ sim: SIMS["flooding-model"] as never, surface: createSurface(app), debug: debug as never }, record, PAGE, search)!;
  const st: StatementCard = createStatementCard(dock, record, FLOOD_STATEMENTS);
  const notebook = { show: vi.fn() };
  mountClaimTest({ search, card: st, cards: words.cards!, notebook, debug });
  return { words, st, notebook };
};
const wonder = (): void => {
  tid<HTMLButtonElement>("statement-wonder")!.click();
  for (const k of ["if", "then", "will", "because"]) tid<HTMLInputElement>(`statement-frame-${k}`)!.value = "x";
  tid<HTMLButtonElement>("statement-save-prediction")!.click();
};

describe("I2-N1 and I2-N2 through one card", () => {
  it("after the answer: only Test this claim (button) and Dismiss (link); the card goes; exactly one result, the pin", async () => {
    const { words, st, notebook } = mount();
    st.pose(ROW.id);
    wonder();
    await flush();
    const test = tid<HTMLButtonElement>("statement-test")!;
    const dismiss = tid<HTMLButtonElement>("statement-dismiss")!;
    expect([test.hidden, test.textContent, dismiss.hidden, dismiss.textContent]).toEqual([false, "Test this claim", false, "Dismiss"]);
    // Nothing else shown on the card: no answer buttons, no Close.
    expect(q<HTMLElement>(".statement-card-responses")!.hidden).toBe(true);
    expect(tid<HTMLButtonElement>("statement-close")!.hidden).toBe(true);
    test.click();
    await flush();
    expect(tid("statement-card")).toBeNull();
    expect(notebook.show).toHaveBeenCalledWith("claims");
    // Exactly one result: the pinned statement; no second "say it in your own words" card.
    expect(tid("claim-test-card")).toBeNull();
    expect(thinking()).toHaveLength(1);
    expect(words.cards!.status().pinned).toEqual([thinking()[0]!.claim]);
  });
  it("Dismiss: the pin is discarded and the card goes", async () => {
    const { words, st } = mount();
    st.pose(ROW.id);
    wonder();
    await flush();
    tid<HTMLButtonElement>("statement-dismiss")!.click();
    await flush();
    expect(tid("statement-card")).toBeNull();
    const pin = thinking()[0]!.claim!;
    expect(thinking().map((e) => e.removed ?? null)).toEqual([null, true]);
    expect(words.cards!.status()).toMatchObject({ pinned: [], discarded: [pin] });
  });
  it("Edit on the pinned statement opens ONE editor: the card's words for reference, the own-words box, and Attach saved runs", async () => {
    const { st } = mount();
    st.pose(ROW.id);
    wonder();
    await flush();
    tid<HTMLButtonElement>("statement-test")!.click();
    const pin = thinking()[0]!.claim!;
    tid<HTMLButtonElement>("claim-edit", card(pin))!.click();
    expect(tid("claim-edit-form", card(pin))!.hidden).toBe(false);
    expect(tid("claim-edit-from-words", card(pin))!.textContent).toBe(ROW.words);
    expect(tid<HTMLTextAreaElement>("claim-edit-text", card(pin))!.placeholder).toBe("Put this idea in your own words");
    expect(tid(`${pin}-attached`, card(pin))!.hasAttribute("data-collapsed")).toBe(false);
    expect(tid("claim-edit-run", card(pin))).toBeNull();
  });
});

describe("I2-N3: a garbage-can link on every pinned claim; Discarded at the bottom of My Posted Claims", () => {
  it("the icon (an accessible name) discards; the claim is listed, read only, under Discarded", () => {
    mount();
    (tid<HTMLTextAreaElement>("flood-words-text")!).value = "Rain floods.";
    tid<HTMLButtonElement>("flood-words-save")!.click();
    const bin = tid<HTMLButtonElement>("claim-discard", card("claim-1"))!;
    expect(bin.getAttribute("aria-label")).toBe("Discard");
    bin.click();
    expect(thinking().map((e) => e.removed ?? null)).toEqual([null, true]);
    expect(tid("claim-posted-toggle")!.hidden).toBe(false);
    expect(tid("claim-discarded-heading")!.textContent).toBe("Discarded");
    expect(qa('[data-testid="claim-discarded-card"]').map((x) => x.dataset.claim)).toEqual(["claim-1"]);
  });
});

describe("I2-N4: the bugs", () => {
  it("(a) the pinned stack is never capped while the pins fill the tab (it scrolls with the tab, fully)", () => {
    mount();
    const region = tid("thinking-region")!;
    Object.defineProperty(region, "clientHeight", { value: 400, configurable: true });
    (tid<HTMLTextAreaElement>("flood-words-text")!).value = "Rain floods.";
    tid<HTMLButtonElement>("flood-words-save")!.click();
    expect(tid("claim-pinned")!.style.maxHeight).toBe("");
  });
  it("(b) a posted pinned statement's pill under the question shows its words", async () => {
    const { words, st } = mount();
    const band = document.createElement("section");
    const slot = document.createElement("div");
    slot.dataset.testid = "cq-attached";
    band.append(slot);
    document.body.append(band);
    words.cards!.bindQuestion(band);
    record.appendStreamEvent({ name: "SimulationStarted", data: { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] }, at: 0 });
    record.appendStreamEvent({ name: "SimulationEnded", data: { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } }, at: 0 });
    st.pose(ROW.id);
    wonder();
    await flush();
    const pin = thinking()[0]!.claim!;
    record.append(planClaimRun(record.entries(), pin, 1)!);
    tid<HTMLButtonElement>("claim-make", card(pin))!.click();
    expect(qa('[data-testid="cq-claim"]', slot).map((x) => x.textContent)).toEqual([`I claim ${ROW.words}`]);
  });
  // Plan 031, unit G (G3; the owner, 2026-12-15: "Change disagree pills to I disagree: XXXXX."): a posted claim made
  // from a statement the student DISAGREED with reads "I disagree: <statement>"; from Agree it is unchanged.
  for (const [stance, want] of [["disagree", `I disagree: ${ROW.words}`], ["agree", `I claim ${ROW.words}`]] as const) {
    it(`(G3) a posted ${stance} pin's pill reads "${want.slice(0, 12)}..."`, async () => {
      const { words, st } = mount();
      const band = document.createElement("section");
      const slot = document.createElement("div");
      slot.dataset.testid = "cq-attached";
      band.append(slot);
      document.body.append(band);
      words.cards!.bindQuestion(band);
      record.appendStreamEvent({ name: "SimulationStarted", data: { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] }, at: 0 });
      record.appendStreamEvent({ name: "SimulationEnded", data: { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } }, at: 0 });
      st.pose(ROW.id);
      tid<HTMLButtonElement>(`statement-${stance}`)!.click();
      // the evidence request: cite the run (the answer is written then)
      const pick = tid<HTMLSelectElement>("statement-run");
      if (pick) {
        pick.value = "1";
        tid<HTMLButtonElement>("statement-use-run")!.click();
      }
      await flush();
      expect(record.entries().some((e) => e.kind === "statement" && e.response === stance)).toBe(true);
      const pin = thinking()[0]!.claim!;
      record.append(planClaimRun(record.entries(), pin, 1)!);
      tid<HTMLButtonElement>("claim-make", card(pin))!.click();
      const pills = qa('[data-testid="cq-claim"]', slot);
      expect(pills.map((x) => x.textContent)).toEqual([want]);
      expect(pills[0]!.dataset.stance ?? null).toBe(stance === "disagree" ? "disagree" : null);
    });
  }
  it("(c) the storyboard's source of a pinned statement has its words (no \"This claim was removed.\" tile)", async () => {
    const { st } = mount();
    st.pose(ROW.id);
    wonder();
    await flush();
    const pin = thinking()[0]!.claim!;
    const sources = createStorySources({ record, sim: SIMS["flooding-model"] as never, page: PAGE, search: ON });
    expect(sources.claim(pin)).toMatchObject({ ref: pin, text: ROW.words });
  });
  it("(d) a sub-question shows once, under its question, with the storyboard button", () => {
    const add = vi.fn();
    mountFloodWords({ sim: SIMS["flooding-model"] as never, surface: createSurface(app), debug: {} as never }, record, PAGE, `${ON}&storyboard=1`, { addToStoryboard: add });
    tid<HTMLButtonElement>("claim-subq-add")!.click();
    tid<HTMLInputElement>("claim-subq-input")!.value = "Does a longer storm matter?";
    tid("claim-subq-form")!.dispatchEvent(new Event("submit", { cancelable: true }));
    const shownAt = qa("*").filter((e) => e.children.length === 0 && e.textContent === "Does a longer storm matter?");
    expect(shownAt).toHaveLength(1);
    const li = shownAt[0]!.closest<HTMLElement>('[data-question-kind="sub"]')!;
    expect(li.parentElement!.closest<HTMLElement>('[data-question-kind="central"]')).not.toBeNull();
    expect(q('[data-testid="story-add"]', li)).not.toBeNull();
  });
  it("(e) a question added to the drawer keeps its words through the record's fold", () => {
    const doc = applyStoryOp(freshStoryboard(), { op: "drawer-add", item: { kind: "question", ref: "activity:a2", text: "Why do some places flood?" }, index: 0 });
    expect(doc.drawer).toEqual([{ kind: "question", ref: "activity:a2", text: "Why do some places flood?" }]);
  });
});

describe("I2-N5: the tweaks", () => {
  it("Disagree is a red stamp at a slight angle; no \"Add a run that shows it\" anywhere; Attach saved runs on the card", async () => {
    const { st } = mount();
    st.pose(ROW.id);
    tid<HTMLButtonElement>("statement-disagree")!.click();
    tid<HTMLButtonElement>("statement-not-seen")?.click();
    await flush();
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n");
    expect(css).toMatch(/\.claim-stance\[data-stance="disagree"\] \{[^}]*color: #b3261e[^}]*transform: rotate\(-6deg\)/);
    expect(qa('[data-testid="claim-add-run"], [data-testid="flood-words-add-run"], [data-testid="flood-words-run"]')).toEqual([]);
    const pin = thinking().find((e) => e.from === ROW.id)?.claim;
    if (pin) expect(tid(`${pin}-attach-open`, card(pin))).not.toBeNull();
  });
  it("an item already in the storyboard: the button shows the check and says so (the approved \"Added to storyboard\")", () => {
    const inDrawer = new Set<string>();
    setStoryDrawerProbe((item) => inDrawer.has(`${item.kind}:${item.ref}`));
    const b = storyAddButton({ kind: "claim", ref: "claim-1" }, () => undefined);
    document.body.append(b);
    expect([b.dataset.inStoryboard, b.getAttribute("aria-label")]).toEqual([undefined, "Add to storyboard"]);
    inDrawer.add("claim:claim-1");
    notifyStoryDrawer();
    expect([b.dataset.inStoryboard, b.getAttribute("aria-label")]).toEqual(["true", "Added to storyboard"]);
  });
});
