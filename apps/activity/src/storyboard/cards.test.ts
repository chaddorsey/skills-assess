// @vitest-environment jsdom
// Plan 025, unit SB-B (docs/completion/025-SBB.md): the storyboard cards against fake sources: each card kind's DOM,
// and the ctx calls for check / uncheck, Create Card, the view change, single / dual, flip and the pencil's save.

import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ArtifactBlock, CardBlock, CardContext, ClaimBlock, RunBlock, Shape } from "./types";
import { CARD_WORDS, drawingsOf, nearestMomentView, renderCard, renderDrawerItem } from "./cards";
import { CARD_CSS, CARD_STYLE_ID } from "./card-style";
import { fakeSources, type FakeSources } from "./fake-sources";

interface Harness {
  ctx: CardContext;
  sources: FakeSources;
  update: ReturnType<typeof vi.fn>;
  insertAfter: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
  annotate: ReturnType<typeof vi.fn>;
  drawShapes: ReturnType<typeof vi.fn>;
  saves: { save(shapes: readonly Shape[]): void; cancel(): void }[];
}

function harness(): Harness {
  const sources = fakeSources();
  const saves: Harness["saves"] = [];
  const update = vi.fn();
  const insertAfter = vi.fn();
  const remove = vi.fn();
  const annotate = vi.fn((_host: HTMLElement, _shapes: readonly Shape[], on: Harness["saves"][number]) => {
    saves.push(on);
    return { destroy: vi.fn() };
  });
  const drawShapes = vi.fn((host: HTMLElement) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    host.append(svg);
    return svg;
  });
  const ctx: CardContext = { sources, word: (id) => id, update, insertAfter, remove, annotate, drawShapes };
  return { ctx, sources, update, insertAfter, remove, annotate, drawShapes, saves };
}

const btn = (root: HTMLElement, action: string): HTMLButtonElement => root.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)!;
const mount = (block: CardBlock, h: Harness): HTMLElement => {
  const card = renderCard(block, h.ctx);
  document.body.append(card);
  return card;
};

beforeEach(() => {
  document.body.replaceChildren();
});

describe("words", () => {
  it("are W-SB-* ids with default text; a host that returns the id gets the default", () => {
    expect(Object.keys(CARD_WORDS).every((id) => id.startsWith("W-SB-"))).toBe(true);
    const h = harness();
    const card = mount({ id: "r", kind: "run", item: "item-1" }, h);
    expect(btn(card, "create-card").textContent).toBe("Create Card");
    expect(btn(card, "replay").getAttribute("aria-label")).toBe("Replay");
  });
  it("uses the host's word when it has one", () => {
    const h = harness();
    const ctx = { ...h.ctx, word: (id: string) => (id === "W-SB-replay" ? "Play again" : id) };
    const card = renderCard({ id: "r", kind: "run", item: "item-1" }, ctx);
    expect(btn(card, "replay").title).toBe("Play again");
  });
  it("injects the style once", () => {
    const h = harness();
    mount({ id: "r", kind: "run", item: "item-1" }, h);
    mount({ id: "r2", kind: "run", item: "item-2" }, h);
    expect(document.querySelectorAll(`#${CARD_STYLE_ID}`).length).toBe(1);
  });
});

describe("claim card (SB-D8)", () => {
  const block: ClaimBlock = { id: "c1", kind: "claim", claim: "claim-a", expanded: false, runs: [] };

  it("shows the full text, the state, where; collapsed hides the runs", () => {
    const h = harness();
    const card = mount(block, h);
    expect(card.querySelector(".sbc-claim-text")!.textContent).toBe(h.sources.claim("claim-a")!.text);
    expect(card.querySelector(".sbc-state")!.textContent).toBe("I claim");
    expect(card.querySelector(".sbc-where")!.textContent).toBe("Activity 5, page 5");
    expect(card.querySelector<HTMLElement>(".sbc-claim-runs")!.hidden).toBe(true);
  });

  it("expand updates the block and lists the cited runs with checkboxes", () => {
    const h = harness();
    const card = mount(block, h);
    btn(card, "expand").click();
    expect(h.update).toHaveBeenCalledWith({ ...block, expanded: true });
    expect(card.querySelector<HTMLElement>(".sbc-claim-runs")!.hidden).toBe(false);
    const labels = [...card.querySelectorAll(".sbc-check-label")].map((e) => e.textContent);
    expect(labels).toEqual(["Run 1, Activity 5, page 5", "Run 2, Activity 5, page 5"]);
  });

  it("checking inserts a run block with a deterministic id; unchecking removes it", () => {
    const h = harness();
    const card = mount({ ...block, expanded: true }, h);
    const box = card.querySelector<HTMLInputElement>('input[data-item="item-2"]')!;
    box.checked = true;
    box.dispatchEvent(new Event("change"));
    const run: RunBlock = { id: "c1:run:item-2", kind: "run", item: "item-2" };
    expect(h.insertAfter).toHaveBeenCalledWith("c1", [run]);
    expect(h.update).toHaveBeenLastCalledWith({ ...block, expanded: true, runs: ["item-2"] });
    // A second check keeps the claim's own order.
    const first = card.querySelector<HTMLInputElement>('input[data-item="item-1"]')!;
    first.checked = true;
    first.dispatchEvent(new Event("change"));
    expect(h.update).toHaveBeenLastCalledWith({ ...block, expanded: true, runs: ["item-1", "item-2"] });
    box.checked = false;
    box.dispatchEvent(new Event("change"));
    expect(h.remove).toHaveBeenCalledWith("c1:run:item-2");
    expect(h.update).toHaveBeenLastCalledWith({ ...block, expanded: true, runs: ["item-1"] });
  });

  it("a claim with no runs says so in one line; a gone claim says it was removed", () => {
    const h = harness();
    const none = mount({ id: "c2", kind: "claim", claim: "claim-b", expanded: false, runs: [] }, h);
    expect(none.querySelector(".sbc-state")!.textContent).toBe("I think");
    expect(none.querySelector(".sbc-none")!.textContent).toBe("No runs with this claim yet.");
    expect(none.querySelector('[data-action="expand"]')).toBeNull();
    const goneCard = mount({ id: "c3", kind: "claim", claim: "nope", expanded: false, runs: [] }, h);
    expect(goneCard.dataset.gone).toBe("true");
    expect(goneCard.textContent).toBe("This claim was removed.");
  });
});

describe("run card (SB-D9)", () => {
  it("shows the label, the main graph beside the picture at the peak, the chips", () => {
    const h = harness();
    const card = mount({ id: "r1", kind: "run", item: "item-1" }, h);
    expect(card.querySelector(".sbc-label")!.textContent).toBe("Run 1, Activity 5, page 5");
    expect([...card.querySelectorAll(".sbc-split > .sbc-view")].map((e) => (e as HTMLElement).dataset.view)).toEqual(["graph:area", "picture:peak"]);
    expect(card.querySelectorAll(".sbc-chip").length).toBe(3);
  });

  it("Replay calls the sources; a run of another page has it disabled with a title", () => {
    const h = harness();
    const card = mount({ id: "r1", kind: "run", item: "item-1" }, h);
    btn(card, "replay").click();
    expect(h.sources.replayed).toEqual(["item-1"]);
    const other = mount({ id: "r3", kind: "run", item: "item-3" }, h);
    expect(btn(other, "replay").disabled).toBe(true);
    expect(btn(other, "replay").title).toBe("This run was made on another page.");
  });

  it("Create Card inserts a dual artifact block after it", () => {
    const h = harness();
    const card = mount({ id: "r1", kind: "run", item: "item-1" }, h);
    btn(card, "create-card").click();
    btn(card, "create-card").click();
    expect(h.insertAfter).toHaveBeenCalledTimes(2);
    const [after, blocks] = h.insertAfter.mock.calls[0]!;
    expect(after).toBe("r1");
    const art = blocks[0] as ArtifactBlock;
    expect(art).toMatchObject({ kind: "artifact", item: "item-1", views: ["graph:area", "picture:peak"], flipped: false, annotations: [[], []], drawings: {} });
    expect(art.id).not.toBe((h.insertAfter.mock.calls[1]![1][0] as ArtifactBlock).id);
  });

  it("a gone run says it was removed", () => {
    const h = harness();
    expect(mount({ id: "r9", kind: "run", item: "nope" }, h).textContent).toBe("This run was removed.");
  });
});

describe("artifact view card (SB-D10)", () => {
  const dual: ArtifactBlock = { id: "a1", kind: "artifact", item: "item-1", views: ["graph:area", "picture:peak"], flipped: false, annotations: [[], []] };
  const shape: Shape = { id: "s1", tool: "pen", points: [[0.1, 0.1], [0.5, 0.5]], color: "#c00" };

  it("draws each slot's view and its shapes", () => {
    const h = harness();
    const card = mount({ ...dual, annotations: [[shape], []] }, h);
    expect(card.dataset.dual).toBe("true");
    const slots = card.querySelectorAll<HTMLElement>(".sbc-front .sbc-slot-view");
    expect([...slots].map((s) => s.dataset.view)).toEqual(["graph:area", "picture:peak"]);
    expect(slots[0]!.querySelector('[data-fake="graph:area"]')).not.toBeNull();
    expect(h.drawShapes).toHaveBeenCalledWith(slots[0], [shape]);
    expect(card.querySelectorAll(".sbc-front select")[0]!.querySelectorAll("option").length).toBe(6);
  });

  it("changing a slot's view updates the block; the drawing stays with the view it was drawn on (SB-D17)", () => {
    const h = harness();
    const card = mount({ ...dual, annotations: [[], [shape]] }, h);
    const pick = card.querySelectorAll<HTMLSelectElement>(".sbc-front select")[1]!;
    pick.value = "graph:gauge2";
    pick.dispatchEvent(new Event("change"));
    expect(h.update).toHaveBeenCalledWith({ ...dual, views: ["graph:area", "graph:gauge2"], annotations: [[], []], drawings: { "graph:area": [], "picture:peak": [shape] } });
    expect(card.querySelectorAll<HTMLElement>(".sbc-front .sbc-slot-view")[1]!.dataset.view).toBe("graph:gauge2");
  });

  it("one view keeps slot 0; two views adds the first view not shown", () => {
    const h = harness();
    const card = mount({ ...dual, annotations: [[shape], []] }, h);
    btn(card, "one-view").click();
    const drawings = { "graph:area": [shape], "picture:peak": [] };
    const single = { ...dual, views: ["graph:area"], annotations: [[]], drawings };
    expect(h.update).toHaveBeenLastCalledWith(single);
    expect(card.dataset.dual).toBe("false");
    btn(card, "two-views").click();
    expect(h.update).toHaveBeenLastCalledWith({ ...dual, views: ["graph:area", "graph:gauge1"], annotations: [[], []], drawings });
  });

  it("SB-D17: a drawing on view A is hidden when the slot shows B, and shown again back on A", () => {
    const h = harness();
    const card = mount(dual, h);
    card.querySelectorAll<HTMLButtonElement>('.sbc-front [data-action="draw"]')[0]!.click();
    h.saves[0]!.save([shape]);
    const shownIn = (i: number): readonly Shape[] => {
      const host = card.querySelectorAll<HTMLElement>(".sbc-front .sbc-slot-view")[i]!;
      return h.drawShapes.mock.calls.filter((c) => c[0] === host).at(-1)![1] as readonly Shape[];
    };
    expect(shownIn(0)).toEqual([shape]);
    const pick = (): HTMLSelectElement => card.querySelectorAll<HTMLSelectElement>(".sbc-front select")[0]!;
    pick().value = "graph:gauge1";
    pick().dispatchEvent(new Event("change"));
    expect(shownIn(0)).toEqual([]);
    expect(h.update).toHaveBeenLastCalledWith(expect.objectContaining({ views: ["graph:gauge1", "picture:peak"], drawings: { "graph:area": [shape], "picture:peak": [] } }));
    pick().value = "graph:area";
    pick().dispatchEvent(new Event("change"));
    expect(shownIn(0)).toEqual([shape]);
    // The same view in both slots shows the same drawing in both.
    const pick1 = card.querySelectorAll<HTMLSelectElement>(".sbc-front select")[1]!;
    pick1.value = "graph:area";
    pick1.dispatchEvent(new Event("change"));
    expect(shownIn(1)).toEqual([shape]);
  });

  it("SB-D17: an old card (annotations per slot, no drawings) reads slot i's shapes as views[i]'s", () => {
    expect(drawingsOf({ ...dual, annotations: [[shape], []] })).toEqual({ "graph:area": [shape], "picture:peak": [] });
    expect(drawingsOf({ ...dual, views: ["graph:area", "graph:area"], annotations: [[], [shape]] })).toEqual({ "graph:area": [shape] });
    expect(drawingsOf({ ...dual, annotations: [[shape], []], drawings: {} })).toEqual({});
  });

  it("flip shows the stats side", () => {
    const h = harness();
    const card = mount(dual, h);
    btn(card, "flip").click();
    expect(h.update).toHaveBeenLastCalledWith({ ...dual, flipped: true });
    expect(card.dataset.flipped).toBe("true");
    const back = card.querySelector<HTMLElement>(".sbc-back")!;
    expect(back.querySelectorAll("dt").length).toBe(4);
    expect(back.querySelector(".sbc-back-title")!.textContent).toBe("Run 1, Activity 5, page 5");
    // SB-E: the stats list each setting, so the chips are not repeated on the back.
    expect(back.querySelectorAll(".sbc-chip").length).toBe(0);
    expect(card.querySelector(".sbc-front")!.hasAttribute("inert")).toBe(true);
  });

  it("the pencil opens a session on its slot; others are inert; save replaces that slot's shapes", () => {
    const h = harness();
    const card = mount({ ...dual, annotations: [[shape], []] }, h);
    const pencils = card.querySelectorAll<HTMLButtonElement>('.sbc-front [data-action="draw"]');
    pencils[1]!.click();
    const host = card.querySelectorAll<HTMLElement>(".sbc-front .sbc-slot-view")[1]!;
    expect(h.annotate).toHaveBeenCalledWith(host, [], expect.anything());
    expect(card.dataset.annotating).toBe("true");
    expect(btn(card, "flip").disabled).toBe(true);
    expect(pencils[0]!.disabled).toBe(true);
    const drawn: Shape = { ...shape, id: "s2", tool: "rect" };
    h.saves[0]!.save([drawn]);
    expect(h.update).toHaveBeenLastCalledWith({ ...dual, annotations: [[], []], drawings: { "graph:area": [shape], "picture:peak": [drawn] } });
    expect(card.dataset.annotating).toBe("false");
    expect(btn(card, "flip").disabled).toBe(false);
  });

  it("cancel discards and frees the card", () => {
    const h = harness();
    const card = mount(dual, h);
    btn(card, "draw").click();
    h.saves[0]!.cancel();
    expect(h.update).not.toHaveBeenCalled();
    expect(card.dataset.annotating).toBe("false");
  });

  it("a gone run says it was removed", () => {
    const h = harness();
    expect(mount({ ...dual, item: "nope" }, h).dataset.gone).toBe("true");
  });

  it("passes the moment to every view; the stats side shows it", () => {
    const h = harness();
    const card = mount({ ...dual, moment: 36 }, h);
    expect(card.querySelector('.sbc-front [data-fake="graph:area"]')!.getAttribute("data-at")).toBe("36");
    expect(card.querySelector(".sbc-moment-label")!.textContent).toBe("Hour 36");
    expect(card.querySelector<HTMLElement>(".sbc-back-moment")!.hidden).toBe(false);
    const whole = mount(dual, h);
    expect(whole.querySelector(".sbc-moment-label")!.textContent).toBe("Whole run");
    expect(whole.querySelector<HTMLElement>(".sbc-back-moment")!.hidden).toBe(true);
  });

  it("the moment slider redraws the views in place and updates the block once the drag settles", () => {
    vi.useFakeTimers();
    try {
      const h = harness();
      const card = mount(dual, h);
      const slot = card.querySelector(".sbc-front .sbc-slot-view")!;
      const range = card.querySelector<HTMLInputElement>('[data-action="moment"]')!;
      range.value = "12";
      range.dispatchEvent(new Event("input"));
      range.value = "20";
      range.dispatchEvent(new Event("input"));
      expect(card.querySelector(".sbc-front .sbc-slot-view")).toBe(slot);
      expect(slot.querySelector('[data-fake="graph:area"]')!.getAttribute("data-at")).toBe("20");
      expect(card.querySelector(".sbc-moment-label")!.textContent).toBe("Hour 20");
      expect(h.update).not.toHaveBeenCalled();
      vi.advanceTimersByTime(300);
      // Unit SB-G after the merge with SB-R (named edit; was: one update 180 ms into the pause): no update until the
      // drag ends (the range's change), so one drag is one record entry.
      expect(h.update).not.toHaveBeenCalled();
      range.dispatchEvent(new Event("change"));
      expect(h.update).toHaveBeenCalledTimes(1);
      expect(h.update).toHaveBeenLastCalledWith({ ...dual, moment: 20 });
      btn(card, "moment-whole").click();
      expect(h.update).toHaveBeenLastCalledWith({ ...dual, moment: null });
      expect(slot.querySelector('[data-fake="graph:area"]')!.hasAttribute("data-at")).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("a run without a timeline has no moment control", () => {
    const h = harness();
    const run = h.sources.run("item-1")!;
    const sources = { ...h.sources, run: (item: string) => (item === "item-1" ? { ...run, timeline: undefined } : h.sources.run(item)) };
    const card = renderCard(dual, { ...h.ctx, sources });
    expect(card.querySelector(".sbc-moment")).toBeNull();
  });
});

// Plan 025 round 5, SB-moment-pic (unit SB-G): the slider moves a moment-picture slot to the nearest captured moment.
describe("SB-moment-pic: the slider and a captured moment picture", () => {
  const pic = (step: number) => ({ id: `picture:moment:${step}`, label: `Hour ${step}`, render: (host: HTMLElement) => { const d = host.ownerDocument.createElement("div"); d.dataset.fake = `picture:moment:${step}`; host.append(d); } });
  const withMoments = (h: Harness, steps: number[]): CardContext => {
    const run = h.sources.run("item-1")!;
    const sources = { ...h.sources, run: (item: string) => (item === "item-1" ? { ...run, views: [...run.views, ...steps.map(pic)] } : h.sources.run(item)) };
    return { ...h.ctx, sources };
  };
  const momentCard: ArtifactBlock = { id: "m1", kind: "artifact", item: "item-1", views: ["picture:moment:10", "graph:area"], flipped: false, annotations: [[], []], drawings: {}, moment: 10 };
  const slide = (card: HTMLElement, v: number, settle = true): void => {
    const range = card.querySelector<HTMLInputElement>('[data-action="moment"]')!;
    range.value = String(v);
    range.dispatchEvent(new Event(settle ? "change" : "input"));
  };

  it("nearestMomentView: the nearest captured moment, ties to the earlier, null with none", () => {
    const views = [{ id: "graph:area" }, { id: "picture:moment:10" }, { id: "picture:moment:30" }, { id: "picture:peak" }];
    expect(nearestMomentView(views, 0)).toBe("picture:moment:10");
    expect(nearestMomentView(views, 19)).toBe("picture:moment:10");
    expect(nearestMomentView(views, 20)).toBe("picture:moment:10");
    expect(nearestMomentView(views, 21)).toBe("picture:moment:30");
    expect(nearestMomentView(views, 99)).toBe("picture:moment:30");
    expect(nearestMomentView([{ id: "graph:area" }, { id: "picture:peak" }], 5)).toBeNull();
  });

  it("the slot shows the nearest moment's picture; block.views[i] becomes its view id; the picker shows its hour", () => {
    const h = harness();
    const card = renderCard(momentCard, withMoments(h, [10, 30, 60]));
    document.body.append(card);
    const host = card.querySelector<HTMLElement>('.sbc-front [data-slot="0"] .sbc-slot-view')!;
    slide(card, 28);
    expect(host.dataset.view).toBe("picture:moment:30");
    expect(host.querySelector('[data-fake="picture:moment:30"]')).not.toBeNull();
    expect(host.querySelector('[data-fake="picture:moment:10"]')).toBeNull();
    const pick = card.querySelector<HTMLSelectElement>('.sbc-front [data-slot="0"] select')!;
    expect(pick.value).toBe("picture:moment:30");
    expect(pick.selectedOptions[0]!.textContent).toBe("Hour 30");
    expect(card.querySelector(".sbc-moment-label")!.textContent).toBe("Hour 28");
    expect(h.update).toHaveBeenLastCalledWith({ ...momentCard, views: ["picture:moment:30", "graph:area"], moment: 28 });
    // The graph slot keeps its view (and marks the moment).
    expect(card.querySelector('.sbc-front [data-slot="1"] [data-fake="graph:area"]')!.getAttribute("data-at")).toBe("28");
    // A tie goes to the earlier picture.
    slide(card, 45);
    expect(host.dataset.view).toBe("picture:moment:30");
  });

  it("each moment picture shows its own drawing (Amendment 2), and the pencil then edits the picture shown", () => {
    const h = harness();
    const shape: Shape = { id: "s", tool: "rect", points: [[0, 0], [1, 1]], color: "#c00" };
    const card = renderCard({ ...momentCard, drawings: { "picture:moment:30": [shape] } }, withMoments(h, [10, 30]));
    document.body.append(card);
    slide(card, 31);
    expect(h.drawShapes).toHaveBeenLastCalledWith(expect.anything(), [shape]);
    btn(card, "draw").click();
    expect(h.annotate.mock.calls[0]![1]).toEqual([shape]);
    h.saves[0]!.save([]);
    expect(h.update).toHaveBeenLastCalledWith(expect.objectContaining({ views: ["picture:moment:30", "graph:area"], drawings: { "picture:moment:30": [] } }));
  });

  it("with Whole run the slot keeps its picture; a slot on the picture at the peak is unchanged", () => {
    const h = harness();
    const ctx = withMoments(h, [10, 30]);
    const card = renderCard({ ...momentCard, moment: 30, views: ["picture:moment:30", "graph:area"] }, ctx);
    document.body.append(card);
    btn(card, "moment-whole").click();
    expect(card.querySelector<HTMLElement>('.sbc-front [data-slot="0"] .sbc-slot-view')!.dataset.view).toBe("picture:moment:30");
    expect(h.update).toHaveBeenLastCalledWith(expect.objectContaining({ views: ["picture:moment:30", "graph:area"], moment: null }));
    const peak = renderCard({ ...momentCard, views: ["picture:peak", "graph:area"] }, ctx);
    document.body.append(peak);
    slide(peak, 30);
    expect(peak.querySelector<HTMLElement>('.sbc-front [data-slot="0"] .sbc-slot-view')!.dataset.view).toBe("picture:peak");
  });
});

// Plan 025 round 5, SB-replay-other (unit SB-G): the link to the run's page, a draft word.
describe("SB-replay-other: a run made on another page", () => {
  const nav = (h: Harness, gone: string[]) => ({ ...h.sources, pageElsewhere: (item: string) => (item === "item-3" ? "a2p1" : null), goToPage: (page: string) => (gone.push(page), true) });
  const drafts = (id: string): string => (id === "W-SB-replay-goto" ? "Go to that page to replay it [draft]" : id);
  const art: ArtifactBlock = { id: "a3", kind: "artifact", item: "item-3", views: ["graph:area"], flipped: false, annotations: [[]], drawings: {} };

  it("Replay stays disabled; beside the words, the draft link goes to the run's page", () => {
    const h = harness();
    const gone: string[] = [];
    for (const block of [{ id: "r3", kind: "run", item: "item-3" } as RunBlock, art]) {
      const card = renderCard(block, { ...h.ctx, sources: nav(h, gone), word: drafts });
      expect(btn(card, "replay").disabled).toBe(true);
      const note = card.querySelector<HTMLElement>('[data-testid="sbc-elsewhere"]')!;
      expect(note.textContent).toBe("This run was made on another page. Go to that page to replay it [draft]");
      const link = btn(card, "goto-page");
      expect(link.dataset.wording).toBe("draft");
      expect(link.dataset.page).toBe("a2p1");
      link.click();
    }
    expect(gone).toEqual(["a2p1", "a2p1"]);
  });
  it("no link without the word (no drafts=1), without a page change, or on a run of this page", () => {
    const h = harness();
    const none = (ctx: CardContext, item = "item-3"): boolean => renderCard({ id: "r", kind: "run", item }, ctx).querySelector('[data-testid="sbc-elsewhere"]') === null;
    expect(none({ ...h.ctx, sources: nav(h, []), word: (id) => (id === "W-SB-replay-goto" ? "" : id) })).toBe(true);
    expect(none({ ...h.ctx, word: drafts })).toBe(true);
    expect(none({ ...h.ctx, sources: nav(h, []), word: drafts }, "item-1")).toBe(true);
  });
});

// Plan 025 round 6, SB-link-quiet (unit SB-H; the owner's best guess "disable"): the link is quiet (aria-disabled,
// greyed) while the page change is not allowed, and live again when it is; a press while quiet goes nowhere.
describe("SB-link-quiet: the link to the run's page while a page change is not allowed", () => {
  it("aria-disabled while canGoToPage is false; live again at the next update; a quiet press does nothing", () => {
    const h = harness();
    const gone: string[] = [];
    let allowed = false;
    const listeners = new Set<() => void>();
    const sources = {
      ...h.sources,
      pageElsewhere: (item: string) => (item === "item-3" ? "a2p1" : null),
      goToPage: (page: string) => (gone.push(page), true),
      canGoToPage: (page: string) => (expect(page).toBe("a2p1"), allowed),
      onPageNavUpdate: (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn)),
    };
    const card = renderCard({ id: "r3", kind: "run", item: "item-3" }, { ...h.ctx, sources, word: (id) => (id === "W-SB-replay-goto" ? "Go to that page to replay it" : id) });
    document.body.append(card);
    const link = btn(card, "goto-page");
    expect(link.getAttribute("aria-disabled")).toBe("true");
    expect(link.disabled).toBe(false);
    expect(link.title).toBe("");
    expect(CARD_CSS).toMatch(/\.sbc-link\[aria-disabled="true"\][^{]*\{[^}]*opacity: 0\.55; cursor: not-allowed;/);
    link.click();
    expect(gone).toEqual([]);
    allowed = true;
    for (const fn of listeners) fn();
    expect(link.hasAttribute("aria-disabled")).toBe(false);
    link.click();
    expect(gone).toEqual(["a2p1"]);
    allowed = false;
    for (const fn of listeners) fn();
    expect(link.getAttribute("aria-disabled")).toBe("true");
    // A card taken off the page stops listening at the next update.
    card.remove();
    for (const fn of [...listeners]) fn();
    expect(listeners.size).toBe(0);
  });
  it("sources without the check (canGoToPage absent): the link is never quiet", () => {
    const h = harness();
    const sources = { ...h.sources, pageElsewhere: () => "a2p1", goToPage: () => true };
    const link = btn(renderCard({ id: "r3", kind: "run", item: "item-3" }, { ...h.ctx, sources, word: (id) => (id === "W-SB-replay-goto" ? "Go" : id) }), "goto-page");
    expect(link.hasAttribute("aria-disabled")).toBe(false);
  });
});

describe("drawer tiles", () => {
  // Round 5, SB-tile (unit SB-G, named edit; was "a tiny main graph and the label"): the graph beside the map picture.
  it("a run tile has a tiny main graph beside the picture at the peak, and the label", () => {
    const h = harness();
    const tile = renderDrawerItem({ kind: "run", ref: "item-2" }, h.sources, (id) => id);
    expect(tile.querySelector('[data-fake="graph:area"]')).not.toBeNull();
    expect(tile.dataset.split).toBe("two");
    expect([...tile.querySelectorAll(".sbc-tile-split > .sbc-view")].map((v) => (v as HTMLElement).dataset.view)).toEqual(["graph:area", "picture:peak"]);
    expect(tile.querySelector(".sbc-tile-label")!.textContent).toBe("Run 2, Activity 5, page 5");
  });
  it("SB-tile: the picture at the end when there is no peak picture; the graph alone with no picture", () => {
    const h = harness();
    const run = h.sources.run("item-1")!;
    const only = (ids: string[]) => ({ ...h.sources, run: () => ({ ...run, views: run.views.filter((v) => ids.includes(v.id)) }) });
    const end = renderDrawerItem({ kind: "run", ref: "item-1" }, only(["graph:area", "picture:end"]), (id) => id);
    expect([...end.querySelectorAll(".sbc-tile-split > .sbc-view")].map((v) => (v as HTMLElement).dataset.view)).toEqual(["graph:area", "picture:end"]);
    const none = renderDrawerItem({ kind: "run", ref: "item-1" }, only(["graph:area", "graph:gauge1"]), (id) => id);
    expect(none.dataset.split).toBe("one");
    expect([...none.querySelectorAll(".sbc-tile-split > .sbc-view")].map((v) => (v as HTMLElement).dataset.view)).toEqual(["graph:area"]);
  });
  it("a claim tile clamps the text and puts all of it in the title", () => {
    const h = harness();
    const tile = renderDrawerItem({ kind: "claim", ref: "claim-a" }, h.sources, (id) => id);
    expect(tile.title).toBe(h.sources.claim("claim-a")!.text);
    expect(tile.querySelector(".sbc-tile-text")!.textContent).toBe(h.sources.claim("claim-a")!.text);
  });
  it("a gone source is a quiet tile", () => {
    const h = harness();
    expect(renderDrawerItem({ kind: "claim", ref: "x" }, h.sources, (id) => id).dataset.gone).toBe("true");
  });
});
