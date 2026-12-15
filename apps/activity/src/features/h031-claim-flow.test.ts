// @vitest-environment jsdom
// Plan 031, unit H (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Iteration 4 ... units H
// and K": H1..H6; docs/completion/031-H.md). Through the real mounts: flood's claim cards and words box, the statement
// card with the claim test's offer, the notebook, the saved-runs shelf; Evolution Readiness's card graphs.
import { FLOOD_STATEMENTS, type EvidenceEntry, type SavedEntry, type StatementAnsweredEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { claimEvidence } from "../evidence/claims";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { statementProblem } from "../evidence/statement";
import { createMemoryStore } from "../evidence/store";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { SIMS } from "../sims/index";
import { setStoryDrawerProbe } from "../storyboard/add-button";
import { createSurface } from "../surface";
import { mountClaimTest } from "./claim-test";
import { erCardFigure, ER_GRAPH_HISTORY_FORMAT } from "./er-story-views";
import { mountFloodWords } from "./flood-words";
import { mountNotebook } from "./notebook";
import { firstAttachStep } from "./first-flow";
import { SAVED_CARD_TITLE_CSS } from "./saved-runs";
import { createStatementCard, inCardFlow, type StatementCard } from "./statement";

const PAGE = "a1p7";
const ON = "?sim=flooding-model&page=a1p7&facts=1&notebook=1&question=1&storyboard=1";
// A flood statement a run can bear on, posed on a1p7.
const ROW = FLOOD_STATEMENTS.find((r) => (r.pages as readonly string[]).includes(PAGE))!;

let t = 81_000;
let app: HTMLElement;
let dock: HTMLElement;
let record: EvidenceRecord;
beforeEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("div");
  dock = document.createElement("div");
  document.body.append(app, dock);
  record = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "h1", runLifecycle: floodRunLifecycle });
  record.setRung(PAGE);
  setStoryDrawerProbe(null);
});
const tid = <E extends Element = HTMLElement>(id: string, root: ParentNode = document): E | null => root.querySelector<E>(`[data-testid="${id}"]`);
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
  const st: StatementCard = createStatementCard(dock, record, FLOOD_STATEMENTS);
  mountClaimTest({ search, card: st, cards: words.cards!, notebook: { show: vi.fn() }, debug });
  return { words, st };
};
const answers = (): StatementAnsweredEntry[] => record.entries().filter((e): e is StatementAnsweredEntry => e.kind === "statement" && e.response !== null);
const choose = (sel: HTMLSelectElement, value: string): void => {
  sel.value = value;
  sel.dispatchEvent(new Event("change"));
};

describe("H1: every presented card, after Agree, Disagree or Wonder, shows Test this claim and Attach a run", () => {
  it.each(["agree", "disagree", "wonder"] as const)("%s: no picker, no second pulldown, no frame: written at once, the card settled", async (r) => {
    // Two saved runs: the old card opened its picker on Agree/Disagree with a SECOND pulldown once two runs were done.
    savedRun();
    savedRun();
    const { st } = mount();
    st.pose(ROW.id);
    tid<HTMLButtonElement>(`statement-${r}`)!.click();
    await flush();
    expect(tid("statement-cite")!.hidden).toBe(true);
    expect(tid("statement-run-2-row")!.closest("[hidden]")).not.toBeNull();
    expect(tid("statement-frame")!.hidden).toBe(true);
    const a = answers();
    expect(a).toHaveLength(1);
    if (r === "wonder") expect(a[0]).toMatchObject({ response: "wonder", evidence: [], prediction: null });
    else expect(a[0]).toMatchObject({ response: r, evidence: [], noEvidence: "attach-later", prediction: null });
    expect(statementProblem(a[0])).toBeNull();
    expect([tid("statement-test")!.hidden, tid("statement-attach-run")!.hidden]).toEqual([false, false]);
    expect(tid("statement-test")!.textContent).toBe("Test this claim");
    expect(tid("statement-attach-run")!.textContent).toBe("Attach a run");
  });
  it("Agree and Disagree are on with no run finished (no run is asked for on the card)", () => {
    const { st } = mount();
    st.pose(ROW.id);
    expect(tid<HTMLButtonElement>("statement-agree")!.disabled).toBe(false);
    expect(tid("statement-no-run")!.hidden).toBe(true);
  });
  it("without the notebook's offer the card is as before: Agree opens the run picker", () => {
    savedRun();
    const st = createStatementCard(dock, record, FLOOD_STATEMENTS);
    st.pose(ROW.id);
    tid<HTMLButtonElement>("statement-agree")!.click();
    expect(tid("statement-cite")!.hidden).toBe(false);
    expect(answers()).toHaveLength(0);
    expect(inCardFlow(null)).toBe(false);
  });
  it("Attach a run: a run pulldown, then the supports / goes-against pulldown, Attach enabled only then; Cancel goes back", async () => {
    const one = savedRun();
    savedRun();
    const { words, st } = mount();
    st.pose(ROW.id);
    tid<HTMLButtonElement>("statement-disagree")!.click();
    await flush();
    tid<HTMLButtonElement>("statement-attach-run")!.click();
    const run = tid<HTMLSelectElement>("statement-attach-run-select")!;
    const stance = tid<HTMLSelectElement>("statement-attach-run-stance")!;
    const attach = tid<HTMLButtonElement>("statement-attach-run-attach")!;
    expect([...run.options].map((o) => o.textContent)[0]).toBe("Choose a run");
    expect([stance.hidden, attach.disabled]).toEqual([true, true]);
    choose(run, one.item);
    expect([stance.hidden, attach.disabled]).toEqual([false, true]);
    expect([...stance.options].map((o) => o.textContent)).toEqual(["choose…", "supports it", "goes against it"]);
    tid<HTMLButtonElement>("statement-attach-run-cancel")!.click();
    expect([tid("statement-test")!.hidden, tid("statement-attach-run")!.hidden]).toEqual([false, false]);
    tid<HTMLButtonElement>("statement-attach-run")!.click();
    expect(run.value).toBe("");
    choose(run, one.item);
    choose(stance, "supports");
    expect(attach.disabled).toBe(false);
    attach.click();
    await flush();
    expect(tid("statement-card")).toBeNull();
    const pin = words.cards!.status().pinned[0]!;
    // The student's chosen stance, not the one the answer implied.
    expect(claimEvidence(record.entries(), pin).items.map((i) => [i.item, i.stance])).toEqual([[one.item, "supports"]]);
    expect(tid<HTMLButtonElement>("claim-make", document.querySelector(`[data-claim="${pin}"]`)!)!.hidden).toBe(false);
  });
});

describe("H2: a pinned card's Attach saved runs is the same pulldown-add chooser; the flow's anchors resolve", () => {
  it("one run pulldown (no list of runs), the stance pulldown after a run is chosen, Attach after both; the anchors move with it", async () => {
    const runs = [savedRun(), savedRun(), savedRun(), savedRun()];
    const { words, st } = mount();
    st.pose(ROW.id);
    tid<HTMLButtonElement>("statement-agree")!.click();
    await flush();
    tid<HTMLButtonElement>("statement-test")!.click();
    await flush();
    const pin = words.cards!.status().pinned[0]!;
    const card = document.querySelector<HTMLElement>(`[data-testid="claim-card"][data-claim="${pin}"]`)!;
    expect(firstAttachStep(document, pin)).toBe("claim:attach-open");
    card.querySelector<HTMLButtonElement>('[data-anchor="claim:attach-open"]')!.click();
    expect(card.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
    const run = card.querySelector<HTMLSelectElement>('[data-anchor="claim:runs-box"]')!;
    expect(run.tagName).toBe("SELECT");
    expect(run.options).toHaveLength(runs.length + 1);
    expect(firstAttachStep(document, pin)).toBe("claim:runs-box");
    expect(card.querySelector('[data-anchor="claim:run-choose"]')).toBeNull();
    choose(run, runs[2]!.item);
    const stance = card.querySelector<HTMLSelectElement>('[data-anchor="claim:run-choose"]')!;
    expect(stance.hidden).toBe(false);
    expect(firstAttachStep(document, pin)).toBe("claim:run-choose");
    const attach = card.querySelector<HTMLButtonElement>('[data-anchor="claim:attach"]')!;
    expect(attach.disabled).toBe(true);
    choose(stance, "against");
    expect(attach.disabled).toBe(false);
    expect(firstAttachStep(document, pin)).toBe("claim:attach");
    attach.click();
    await flush();
    expect(claimEvidence(record.entries(), pin).items.map((i) => [i.item, i.stance])).toEqual([[runs[2]!.item, "against"]]);
    expect(firstAttachStep(document, pin)).toBe("claim:post");
  });
});

describe("H3: a posted Disagree's card reads I disagree", () => {
  it("the posted card's top line is I disagree (an Agree's stays I claim)", async () => {
    const one = savedRun();
    const { words, st } = mount();
    for (const [r, row] of [["disagree", ROW], ["agree", FLOOD_STATEMENTS.find((x) => (x.pages as readonly string[]).includes(PAGE) && x.id !== ROW.id)!]] as const) {
      st.pose(row.id);
      tid<HTMLButtonElement>(`statement-${r}`)!.click();
      await flush();
      tid<HTMLButtonElement>("statement-attach-run")!.click();
      choose(tid<HTMLSelectElement>("statement-attach-run-select")!, one.item);
      choose(tid<HTMLSelectElement>("statement-attach-run-stance")!, r === "disagree" ? "against" : "supports");
      tid<HTMLButtonElement>("statement-attach-run-attach")!.click();
      await flush();
    }
    for (const pin of words.cards!.status().pinned) document.querySelector<HTMLElement>(`[data-claim="${pin}"]`)!.querySelector<HTMLButtonElement>('[data-testid="claim-make"]')!.click();
    await flush();
    const forms = [...document.querySelectorAll<HTMLElement>('[data-testid="claim-card"][data-form="claim"]')].map((c) => [c.querySelector('[data-testid="claim-text"]')!.textContent, c.querySelector('[data-testid="claim-form"]')!.textContent]);
    expect(forms).toContainEqual([ROW.words, "I disagree"]);
    expect(forms.filter(([, f]) => f === "I claim")).toHaveLength(1);
  });
});

describe("H4: a run card's icons sit in a band above its picture", () => {
  it("every face but the rich one has room above the picture", () => {
    expect(SAVED_CARD_TITLE_CSS).toContain('.saved-card:not([data-face="rich"]) > .saved-card-details > .saved-card-summary { padding-top: 30px; }');
  });
});

describe("H5: Evolution Readiness's run cards draw their graphs (bars as bars)", () => {
  const history = {
    graph: {
      format: ER_GRAPH_HISTORY_FORMAT,
      charts: [{ id: "chart1", kind: "bars", region: null, title: "Plants by leaf size", xTitle: "", yTitle: "", categories: ["Small", "Medium", "Large"], series: [{ name: "plants", label: "Plants", token: null, bars: null }] }],
      samples: [[0, [[[1, 2, 3]]]], [5, [[[4, 0, 6]]]]],
    },
    tick: 5,
  };
  it("a bar chart at the item's end: one bar per non-null value, drawn as rects", () => {
    const fig = erCardFigure(history, document)!;
    expect(fig).not.toBeNull();
    const bars = fig.querySelectorAll('[data-testid="story-er-graph-bar"]');
    expect([...bars].map((b) => b.getAttribute("data-value"))).toEqual(["4", "0", "6"]);
    // No value labels on the card: the bars carry it.
    expect(fig.querySelectorAll('[data-testid="story-graph-moment-value"]')).toHaveLength(0);
  });
  it("no graph history (an older item, a page with no chart): nothing", () => {
    expect(erCardFigure({ tick: 5 }, document)).toBeNull();
    expect(erCardFigure(null, document)).toBeNull();
  });
});

describe("H6: the wide notebook: no Open the notebook wide button; the filters under the tabs whenever wide", () => {
  const nb = () => {
    const column = document.createElement("div");
    column.className = "surface-left";
    const claims = document.createElement("section");
    const shelf = document.createElement("div");
    shelf.className = "saved-runs";
    document.body.append(column);
    return mountNotebook({ column, claims, shelf, search: "?notebook=1" })!;
  };
  it("the button is gone; the chevron opens it wide; the tools slot is outside the pages and shown on any tab while wide", () => {
    const n = nb();
    expect(tid("notebook-open-wide")).toBeNull();
    const tools = tid("notebook-runs-tools")!;
    expect(tools.closest('[role="tabpanel"]')).toBeNull();
    expect(tools.hidden).toBe(true);
    tid<HTMLButtonElement>("notebook-expand")!.click();
    expect(n.wide()).toBe(true);
    n.show("claims");
    expect(tools.closest("[hidden]")).toBeNull();
    // A change made there while My Claims is open opens My Runs.
    const sel = document.createElement("select");
    tools.append(sel);
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    expect(n.tab()).toBe("runs");
  });
});

// A record entry the type union reads (keeps EvidenceEntry used in the file's imports).
export type _E = EvidenceEntry;
