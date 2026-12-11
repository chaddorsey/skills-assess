// @vitest-environment jsdom
// Plan 018, unit RC1 (docs/completion/018-RC1.md; the plan's amendments "(resource cards: who presents them)" and
// "(resource cards: placement and budget; unit RC1)"): the interface presents resource cards in a TRAY opposite our
// column, a card opens in a LARGER VIEW only on the student's click, HAZBOT ushers each arrival with a wordless point
// at the card (`surface: tray-card`), the FAMILY dispatches nothing for cards or the note, and with situations=1 the
// offers are the scheduler's candidates (the card arrives when the budget delivers it). SYNTHETIC records only.
//
// Plan 018, unit RC2 (docs/completion/018-RC2.md, the owner's answers 4 and 5 of 2026-12-06): an usher is now
// lookAt, moveTo (Hazbot walks to stand beside the tray), pointAt, and Hazbot goes home at the student's next act or
// USHER_HOLD_MS later; the recurrence card is gone. The RC1 tests below are changed only where that behaviour is
// replaced (`usher` gains moveTo; the `who` line; the recurrence card; goHome after a click or a student act; the
// click listener's source line), each listed in the completion note. New RC2 tests are at the end of the file.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ACTION_SPECS, SIBLINGS, type ActionRequest, type ActionType, type EvidenceEntry } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFloodSituationsSource } from "../engine/external/flood-situations-source";
import { LiveRecord, idle } from "../engine/external/flood-situations.testkit";
import { createSurface } from "../surface";
import { FLOOD_RESOURCES, NOT_BUILT, USHER_HOLD_MS, USHER_TARGET, createResourceReader, mountResources, resourcesArrived, type ExposedOf, type ResourceCard, type ResourceOffer } from "./resources";

const DRAFTS = "?resources=1&drafts=1";
const nothingExposed: ExposedOf = () => new Set();
const flood = { key: "flooding-model" } as Parameters<typeof mountResources>[0]["sim"];
const FAMILY = new Set(["familyEnter", "familyLeave", "siblingLookAt", "siblingPointAt", "siblingSay", "showSigns", "clearSigns"]);

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});

function fakeDispatch() {
  const requests: ActionRequest[] = [];
  let seq = 5000;
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const outcome = Promise.resolve({ ok: true, seq: ++seq });
    return { accepted: outcome, completed: outcome };
  };
  return { requests, dispatch };
}

function mount(search = DRAFTS, family = true, r = new LiveRecord("a2p6", "rc1-tray")) {
  const surface = createSurface(app);
  const gate = fakeDispatch();
  const h = mountResources({ sim: flood, debug: {} as never, surface }, r.record, "a2p6", search, { ...(family ? { siblings: [...SIBLINGS] } : {}), dispatch: gate.dispatch, exposedOf: nothingExposed })!;
  return { r, surface, h, ...gate };
}
const words = (r: LiveRecord, id: string) => r.record.append({ kind: "statement", statementId: id, presenter: "activity", words: "w", response: null, supportSeq: null } as never).seq;
const agree = (r: LiveRecord, id: string) => {
  const p = words(r, id);
  return r.record.append({ kind: "statement", statementId: id, posedSeq: p, response: "agree", evidence: [], noEvidence: "not-seen-yet", prediction: null, assistance: "prompted-content", supportSeq: null } as never);
};
const usher = [
  { source: "rules", action: { type: "lookAt", target: { kind: "surface", id: "tray-card" } } },
  { source: "rules", action: { type: "moveTo", target: { kind: "surface", id: "tray-card" } } },
  { source: "rules", action: { type: "pointAt", target: { kind: "surface", id: "tray-card" } } },
];
const home = { source: "rules", action: { type: "goHome" } };

describe("the tray", () => {
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the note's and the water-table card's rows are approved, so without drafts=1 the tray is made
  // and does what it does with drafts=1, unmarked (was: "without, no tray and nothing is dispatched": no tray element, no
  // data-tray, requests []).
  it("is made only when something may be shown: with drafts=1 it holds the note from the start; without, the same (its rows approved), unmarked", async () => {
    const plain = mount("?resources=1");
    plain.r.ev("SidePanelTabChanged", { value: "gauge1" });
    await plain.h.idle();
    expect(app.querySelector('[data-testid="resource-tray"]')).not.toBeNull();
    expect(app.dataset.tray).toBe("flood");
    expect(app.querySelector("[data-wording]")).toBeNull();
    const plainSeen = { tray: plain.h.tray(), requests: plain.requests };
    document.body.replaceChildren((app = document.createElement("div")));
    const drafted = mount();
    drafted.r.ev("SidePanelTabChanged", { value: "gauge1" });
    await drafted.h.idle();
    expect(plainSeen).toEqual({ tray: drafted.h.tray(), requests: drafted.requests });

    document.body.replaceChildren((app = document.createElement("div")));
    const { h } = mount();
    const tray = app.querySelector('[data-testid="resource-tray"]')!;
    expect(app.dataset.tray).toBe("flood");
    expect(tray.className).toBe("surface-tray");
    // A sibling of the simulation's slot, not inside our column (surface-thinking) or the simulation.
    expect(tray.parentElement).toBe(app);
    expect(app.querySelector(".surface-thinking")!.contains(tray)).toBe(false);
    expect(h.tray()).toEqual({ items: [{ id: "about-model", kind: "note", ushered: false }], view: null, scheduled: false });
  });

  it("a card arrives as its title only (its text is for the larger view), newest first under the note, and is marked as ushered", async () => {
    const { r, h } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    r.ev("AddRemoveLeveeModeEnabled");
    await h.idle();
    const items = [...app.querySelectorAll<HTMLElement>(".tray-item")];
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W6-title B "What this model leaves out", all approved, so unmarked (was "About this model [draft]",
    // "Levees [draft]", "The water table [draft]", each data-wording "draft").
    expect(items.map((el) => el.textContent)).toEqual(["What this model leaves out", "Levees", "The water table"]);
    expect(items.every((el) => el.tagName === "BUTTON" && el.dataset.wording === undefined)).toBe(true);
    expect(app.querySelectorAll('[data-row="W5-water-table"]').length).toBe(1);
    expect(h.tray().items).toEqual([
      { id: "about-model", kind: "note", ushered: false },
      { id: "levees", kind: "card", ushered: true },
      { id: "water-table", kind: "card", ushered: false },
    ]);
    expect(app.querySelectorAll("img").length).toBe(0);
  });

  it("the surface's tray-card is the ushered item; with no tray (or none marked) its rectangle is empty", async () => {
    const surface = createSurface(app);
    expect(surface.rectOf("tray-card")).toEqual({ x: 0, y: 0, width: 0, height: 0 });
    document.body.replaceChildren((app = document.createElement("div")));
    const { r, surface: s, h } = mount();
    expect(s.rectOf("tray-card")).toEqual({ x: 0, y: 0, width: 0, height: 0 });
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    const card = app.querySelector<HTMLElement>('[data-card="water-table"]')!;
    card.getBoundingClientRect = () => ({ left: 1300, top: 40, width: 150, height: 30, right: 1450, bottom: 70, x: 1300, y: 40, toJSON: () => ({}) }) as DOMRect;
    expect(s.rectOf("tray-card")).toEqual({ x: 1300, y: 40, width: 150, height: 30 });
  });
});

describe("Hazbot ushers; the family dispatches nothing for cards or the note", () => {
  it("on a card's arrival Hazbot looks and points at it (surface tray-card, source rules, tier indicate); nothing speaks", async () => {
    const { r, h, requests } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    expect(requests).toEqual(usher);
    expect(USHER_TARGET).toEqual({ kind: "surface", id: "tray-card" });
    expect(requests.every((q) => ACTION_SPECS[q.action.type as ActionType].tier === "indicate")).toBe(true);
    expect(h.log().find((l) => l.offer === "water-table")).toMatchObject({ shown: true, who: "Hazbot walks beside the tray and points at it" });
  });

  it("when the note is relevant (an agree on a statement no run can bear on) Hazbot points at the note; no sibling looks", async () => {
    const { r, h, requests } = mount("?resources=1&drafts=1", true);
    agree(r, "ST-F-035");
    await h.idle();
    expect(requests).toEqual(usher);
    expect(h.tray().items).toEqual([{ id: "about-model", kind: "note", ushered: true }]);
  });

  it("with a family on the page, every card and note act is Hazbot's: no family action for them (only a dispute's signs are the family's)", async () => {
    const { r, h, requests } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    r.ev("AddRemoveLeveeModeEnabled");
    agree(r, "ST-F-035");
    await h.idle();
    // RC2: each student act after an usher (the Levee button, the agree) sends Hazbot home first.
    expect(requests.map((q) => q.action.type)).toEqual(["lookAt", "moveTo", "pointAt", "goHome", "lookAt", "moveTo", "pointAt", "goHome", "lookAt", "moveTo", "pointAt"]);
    expect(requests.filter((q) => FAMILY.has(q.action.type))).toEqual([]);
    // A risk card posed: the family's dispute (signs), and nothing else of the family's.
    requests.length = 0;
    words(r, "ST-F-013");
    await h.idle();
    expect(requests.map((q) => q.action.type)).toEqual(["familyEnter", "showSigns"]);
    expect(requests.some((q) => q.action.type === "siblingLookAt")).toBe(false);
  });

  it("no gate on the page: the card still arrives and nobody points", async () => {
    const r = new LiveRecord("a2p6", "rc1-no-gate");
    const h = mountResources({ sim: flood, debug: {} as never, surface: createSurface(app) }, r.record, "a2p6", DRAFTS, { exposedOf: nothingExposed })!;
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    expect(h.showing().cards).toEqual(["water-table"]);
    expect(h.log().find((l) => l.offer === "water-table")).toMatchObject({ shown: true, who: "no gate on the page: nobody points" });
  });
});

describe("the larger view: opened only by the student's click, closed by the student", () => {
  it("arrivals, Hazbot's points and every trigger open nothing over the simulation", async () => {
    const { r, h } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    r.ev("AddRemoveLeveeModeEnabled");
    words(r, "ST-F-013");
    agree(r, "ST-F-013");
    await h.idle();
    // RC2: the recurrence card (RC1: third) was removed by the owner's ruling.
    expect(h.showing().cards).toEqual(["water-table", "levees"]);
    expect(document.querySelector("dialog")).toBeNull();
    expect(h.tray().view).toBeNull();
  });

  it("a click on a tray card opens its larger view (title and text); the view's title, Escape, or a click outside closes it", async () => {
    const { r, h } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    const item = app.querySelector<HTMLButtonElement>('[data-card="water-table"]')!;
    expect(item.getAttribute("aria-expanded")).toBe("false");
    item.click();
    let view = document.querySelector<HTMLDialogElement>('[data-testid="resource-view"]')!;
    expect(view.open).toBe(true);
    expect(view.dataset.offer).toBe("water-table");
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W5-water-table B (second sentence "Below it, the ground is full of water."), approved, unmarked (was
    // "The water table [draft]" and "... You can see it in a river, but not underground. [draft]").
    expect(view.querySelector('[data-testid="resource-view-title"]')!.textContent).toBe("The water table");
    expect(view.querySelector('p[data-row="W5-water-table"]')!.textContent).toBe("The water table is the top of the water in the ground. Below it, the ground is full of water.");
    expect(item.getAttribute("aria-expanded")).toBe("true");
    expect(h.tray().view).toBe("water-table");
    // A click inside the body keeps it open; the title closes it.
    view.querySelector("p")!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(h.tray().view).toBe("water-table");
    view.querySelector<HTMLButtonElement>('[data-testid="resource-view-title"]')!.click();
    expect(document.querySelector("dialog")).toBeNull();
    expect(h.tray().view).toBeNull();
    expect(item.getAttribute("aria-expanded")).toBe("false");
    // Escape (the dialog's own close) and a click on the backdrop (the dialog itself) close it too.
    item.click();
    view = document.querySelector<HTMLDialogElement>("dialog")!;
    view.dispatchEvent(new Event("close"));
    expect(document.querySelector("dialog")).toBeNull();
    item.click();
    view = document.querySelector<HTMLDialogElement>("dialog")!;
    view.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(document.querySelector("dialog")).toBeNull();
  });

  it("the note opens the same way, with all its lines", () => {
    const { h } = mount();
    app.querySelector<HTMLButtonElement>('[data-note="about-model"]')!.click();
    const view = document.querySelector<HTMLDialogElement>("dialog")!;
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W6-one-storm B "(omit the line)", so the note has five lines (was six, ending "W6-one-storm").
    expect([...view.querySelectorAll("p")].map((p) => p.dataset.row)).toEqual(["W6-intro", "W6-no-damage", "W6-levees-hold", "W6-no-rain-on-land", "W6-no-upstream"]);
    expect(h.tray().view).toBe("about-model");
  });

  it("opening the view dispatches nothing but Hazbot's return home (RC2) and writes nothing to the record", async () => {
    const { r, h, requests } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    requests.length = 0;
    const n = r.entries().length;
    app.querySelector<HTMLButtonElement>('[data-card="water-table"]')!.click();
    await h.idle();
    expect(requests).toEqual([home]);
    expect(r.entries().length).toBe(n);
    // A second click (Hazbot already home) dispatches nothing.
    requests.length = 0;
    document.querySelector<HTMLButtonElement>('[data-testid="resource-view-title"]')!.click();
    app.querySelector<HTMLButtonElement>('[data-card="water-table"]')!.click();
    await h.idle();
    expect(requests).toEqual([]);
  });

  it("a new visit closes an open view; (RC2) the arrived card remains in the tray, no longer marked as ushered", async () => {
    const { r, h } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    app.querySelector<HTMLButtonElement>('[data-card="water-table"]')!.click();
    r.rung("a2p6");
    expect(document.querySelector("dialog")).toBeNull();
    expect(h.tray().items).toEqual([
      { id: "about-model", kind: "note", ushered: false },
      { id: "water-table", kind: "card", ushered: false },
    ]);
  });

  it("in the source, the view is opened in one function, called from one place: the tray item's click listener", () => {
    const src = readFileSync(join(process.cwd(), "src", "features", "resources.ts"), "utf8");
    // The name twice: its definition and the one call.
    expect(src.match(/\bopenView\b/g)!.length).toBe(2);
    expect(src).toContain('b.addEventListener("click", () => {\n      // RC2: the student\'s click is their next act: Hazbot goes home.\n      sendHome();\n      openView(o, b);\n    });');
    expect(src.match(/showModal\(\)/g)!.length).toBe(1);
  });
});

// ---- With the situations table: the offers are the scheduler's candidates. --------------------------------------

function clock(start: number) {
  let now = start;
  let timers: { fn: () => void; due: number }[] = [];
  return {
    now: () => now,
    schedule(fn: () => void, ms: number) {
      const t = { fn, due: now + ms };
      timers.push(t);
      return () => {
        timers = timers.filter((x) => x !== t);
      };
    },
    to(at: number) {
      now = Math.max(now, at);
      for (;;) {
        const due = timers.filter((t) => t.due <= now).sort((a, b) => a.due - b.due)[0];
        if (!due) break;
        timers = timers.filter((x) => x !== due);
        due.fn();
      }
    },
  };
}

// A flood external that refuses every pick of the table's own rows (they are not under test here).
const refusingExternal = {
  carryRule: () => ({ ok: false as const, reason: "not under test" }),
  snapshot: () => ({}) as never,
};

function scheduled() {
  const r = new LiveRecord("a2p6", "rc1-scheduled");
  const m = mount(DRAFTS, true, r);
  const c = clock(r.entries().at(-1)!.at);
  const source = createFloodSituationsSource({ record: r.record, external: refusingExternal as never, schedule: c.schedule, now: c.now, resources: m.h.offers });
  return { ...m, c, source };
}
const lastAt = (r: LiveRecord) => r.entries().at(-1)!.at;

describe("with situations=1: the scheduler delivers the offers (RC1's budget)", () => {
  it("the source connects the offers; a due card waits for the quiet interval, then arrives and Hazbot points", async () => {
    const { r, h, requests, c, source } = scheduled();
    expect(h.tray().scheduled).toBe(true);
    const gauge = r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    expect(h.showing().cards).toEqual([]);
    expect(requests).toEqual([]);
    c.to(gauge.at + 19_999);
    await h.idle();
    expect(h.showing().cards).toEqual([]);
    c.to(gauge.at + 20_000);
    await h.idle();
    expect(h.showing().cards).toEqual(["water-table"]);
    expect(requests).toEqual(usher);
    const d = source.decisions().filter((x) => x.row === "R-resource");
    expect(d).toMatchObject([{ decisionKey: `R-resource:${gauge.seq}:water-table`, resource: "water-table", outcome: "delivered", move: "usher:resource" }]);
    expect(h.log().find((l) => l.offer === "water-table")).toMatchObject({ shown: true, seq: gauge.seq, decisionKey: `R-resource:${gauge.seq}:water-table` });
    source.dispose();
  });

  it("a second offer in the visit is suppressed by maxResources: it never arrives and Hazbot does not point", async () => {
    const { r, h, requests, c, source } = scheduled();
    const gauge = r.ev("SidePanelTabChanged", { value: "gauge1" });
    c.to(gauge.at + 20_000);
    await h.idle();
    idle(r, 5_000);
    const levee = r.ev("AddRemoveLeveeModeEnabled");
    c.to(levee.at + 20_000);
    await h.idle();
    expect(h.showing().cards).toEqual(["water-table"]);
    // RC2: the Levee button (a student act) sends Hazbot home.
    expect(requests).toEqual([...usher, home]);
    expect(source.decisions().filter((x) => x.row === "R-resource").map((x) => [x.resource, x.outcome, x.why])).toEqual([
      ["water-table", "delivered", null],
      ["levees", "suppressed", "budget: one resource offer already this visit"],
    ]);
    source.dispose();
  });

  it("an act inside the quiet interval pushes the arrival back", async () => {
    const { r, h, c, source } = scheduled();
    const gauge = r.ev("SidePanelTabChanged", { value: "gauge1" });
    c.to(gauge.at + 10_000);
    idle(r, 9_000);
    const tab = r.ev("SidePanelTabChanged", { value: "graph" });
    c.to(gauge.at + 20_000);
    await h.idle();
    expect(h.showing().cards).toEqual([]);
    c.to(tab.at + 20_000);
    await h.idle();
    expect(h.showing().cards).toEqual(["water-table"]);
    expect(lastAt(r)).toBe(tab.at);
    source.dispose();
  });

  it("the record as it stands when the source mounts is never presented again", async () => {
    const r = new LiveRecord("a2p6", "rc1-mount");
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    const m = mount(DRAFTS, true, r);
    const c = clock(lastAt(r) + 60_000);
    const source = createFloodSituationsSource({ record: r.record, external: refusingExternal as never, schedule: c.schedule, now: c.now, resources: m.h.offers });
    c.to(lastAt(r) + 120_000);
    await m.h.idle();
    expect(m.h.showing().cards).toEqual([]);
    expect(m.requests).toEqual([]);
    source.dispose();
  });
});

describe("the switch off", () => {
  it("without resources=1 nothing is mounted: the page's DOM is the surface alone", () => {
    const r = new LiveRecord("a2p6", "rc1-off");
    createSurface(app);
    const before = app.outerHTML;
    expect(mountResources({ sim: flood, debug: {} as never, surface: createSurface(app) }, r.record, "a2p6", "?drafts=1&situations=1")).toBeNull();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    expect(app.outerHTML).toBe(before);
    expect(app.dataset.tray).toBeUndefined();
  });
  it("entries are untouched by a mounted tray (no entry kind is written)", async () => {
    const { r, h } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    expect(new Set(r.entries().map((e: EvidenceEntry) => e.kind))).toEqual(new Set(["session", "rung", "student-event"]));
  });
});

// ---- Plan 018, unit RC2 (the owner's answers 4 and 5 of 2026-12-06). ----------------------------------------------

describe("RC2: Hazbot walks to the tray, points, and goes home", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("an usher is lookAt, moveTo, pointAt at the ushered card (the existing walk action, RC1's target); no new action type", async () => {
    const { r, h, requests } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    expect(requests.map((q) => [q.action.type, (q.action as { target?: unknown }).target])).toEqual([
      ["lookAt", USHER_TARGET],
      ["moveTo", USHER_TARGET],
      ["pointAt", USHER_TARGET],
    ]);
    for (const q of requests) {
      expect(q.source).toBe("rules");
      expect(Object.keys(ACTION_SPECS)).toContain(q.action.type);
      expect(ACTION_SPECS[q.action.type as ActionType].words).toBe(false);
    }
  });

  it("with no act from the student, Hazbot goes home USHER_HOLD_MS after its point, once", async () => {
    vi.useFakeTimers();
    const { r, h, requests } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    expect(USHER_HOLD_MS).toBe(10_000);
    await vi.advanceTimersByTimeAsync(USHER_HOLD_MS - 1);
    expect(requests).toEqual(usher);
    await vi.advanceTimersByTimeAsync(1);
    await h.idle();
    expect(requests).toEqual([...usher, home]);
    await vi.advanceTimersByTimeAsync(5 * USHER_HOLD_MS);
    r.ev("RainIntensityUpdated", { value: "Light" });
    await h.idle();
    expect(requests).toEqual([...usher, home]);
  });

  it("the student's next act in the record sends Hazbot home after its point, and the hold timer then sends nothing", async () => {
    vi.useFakeTimers();
    const { r, h, requests } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    // The act arrives while the usher is still queued: goHome waits behind the point.
    r.ev("RainIntensityUpdated", { value: "Light" });
    await h.idle();
    expect(requests).toEqual([...usher, home]);
    await vi.advanceTimersByTimeAsync(2 * USHER_HOLD_MS);
    await h.idle();
    expect(requests).toEqual([...usher, home]);
  });

  it("without an usher, the student's acts and clicks send nothing (Hazbot is home)", async () => {
    const { r, h, requests } = mount();
    r.ev("RainIntensityUpdated", { value: "Light" });
    app.querySelector<HTMLButtonElement>('[data-note="about-model"]')!.click();
    await h.idle();
    expect(requests).toEqual([]);
  });

  it("a new visit (a rung entry) sends Hazbot home from beside the tray", async () => {
    const { r, h, requests } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    r.rung("a2p6");
    await h.idle();
    expect(requests).toEqual([...usher, home]);
  });
});

describe("RC2: the larger view is a large modal, its text at a reading size", () => {
  // Named edit (plan 019, "The owner's answers on AM1 (2026-12-11, verbatim)": "Cards can shrink to their content."; unit
  // AM2): RC2's 80% x 80% is replaced by the note's rule. Was: "index.html sizes it at 80% of the viewport's width and
  // height (at least 70%), centred", reading `width: (\d+)vw;` and `height: (\d+)vh;` and expecting [80, 80], at least 70.
  it("index.html sizes it by its content (AM2): at most 600 px wide (880 with pictures), height fit-content up to a maximum, centred", () => {
    const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
    const rule = html.slice(html.indexOf("      .resource-view {"), html.indexOf("}", html.indexOf("      .resource-view {")));
    expect(rule).toContain("width: min(600px, calc(100vw - 48px));");
    expect(rule).toContain("height: fit-content;");
    expect(rule).toContain("max-height: min(760px, calc(100vh - 48px));");
    expect(rule).not.toMatch(/\b80v[wh]\b/);
    expect(rule).toContain("inset: 0;");
    expect(rule).toContain("margin: auto;");
  });

  it("opened by the click, it carries no RC1 inline placement (no fixed 560 px width over the simulation)", async () => {
    const { r, h } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    app.querySelector<HTMLButtonElement>('[data-card="water-table"]')!.click();
    const view = document.querySelector<HTMLDialogElement>('[data-testid="resource-view"]')!;
    expect(view.className).toBe("resource-view");
    expect(view.style.width).toBe("");
    expect(view.style.left).toBe("");
  });

  it("its text is at a reading size from the top: title 32 px, lines 23 px, about 70 characters a line (the RC2 review)", () => {
    const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
    const rule = (sel: string) => html.slice(html.indexOf(`      ${sel} {`), html.indexOf("}", html.indexOf(`      ${sel} {`)));
    expect(rule(".resource-view")).toContain("font: 400 23px/1.5 system-ui, sans-serif;");
    expect(rule(".resource-view-title")).toContain("font: 700 32px/1.25 system-ui, sans-serif;");
    expect(rule(".resource-view-body > p")).toContain("max-width: 30em;");
    expect(html).not.toContain("fitText");
    expect(readFileSync(join(process.cwd(), "src", "features", "resources.ts"), "utf8")).not.toContain("fontSize");
  });
});

describe("RC2: recurrence removed (the owner's answer 4)", () => {
  it("no recurrence card or dispute is offered; both are in NOT_BUILT with the owner's ruling; the risk dispute and the note stay", () => {
    // Plan 019, unit R2: the four cards plan 018 P4 held for want of pictures are in the table, offered only with
    // pictures=1 (`onlyWithPictures`): hazard-word, impact-word, risk-word (W9) and impacts (W5-impacts).
    expect(FLOOD_RESOURCES.map((o) => o.id)).toEqual(["water-table", "levees", "flood-diamond", "risk-claims", "hazard-word", "impact-word", "risk-word", "impacts", "about-model"]);
    const nb = new Map(NOT_BUILT.map((n) => [n.row, n.why]));
    for (const row of ["W5-recurrence", "W13-recurrence-037", "W13-recurrence-038", "W13-recurrence-039", "W13-recurrence-041"]) expect(nb.get(row), row).toContain("owner's ruling of 2026-12-06");
    expect(JSON.stringify(FLOOD_RESOURCES)).not.toMatch(/ST-F-03[789]|ST-F-041/);
  });

  it("a risk card's answer raises nothing more: no recurrence signs, no Elkader card", async () => {
    const { r, h, requests } = mount();
    words(r, "ST-F-013");
    await h.idle();
    requests.length = 0;
    agree(r, "ST-F-013");
    await h.idle();
    expect(requests.filter((q) => q.action.type === "familyEnter" || q.action.type === "showSigns")).toEqual([]);
    expect(h.showing().disputes).toEqual(["risk-claims"]);
    expect(h.showing().cards).toEqual([]);
  });
});

// ---- Plan 018, unit RC2: the owner, 2026-12-06, verbatim: "yes to once per student and then remain in the tray". --

// What the real dispatcher writes for an usher's look (the unit tests' gate writes nothing to the record).
const ushered = (r: LiveRecord) => r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "lookAt", target: { kind: "surface", id: "tray-card" } }, actor: "hazbot" } as never);

describe("RC2: each card (and the note) arrives once per student, then remains in the tray", () => {
  it("on the same page, a second visit's trigger brings nothing new and Hazbot does not usher again; the card is still in the tray", async () => {
    const { r, h, requests } = mount();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    expect(requests).toEqual(usher);
    r.rung("a2p6");
    await h.idle();
    requests.length = 0;
    r.ev("SidePanelTabChanged", { value: "gauge2" });
    r.ev("StartingWaterLevelUpdated", { value: "High" });
    await h.idle();
    expect(requests).toEqual([]);
    expect(h.showing().cards).toEqual(["water-table"]);
    expect(h.log().filter((l) => l.offer === "water-table" && l.shown)).toHaveLength(1);
  });

  it("on another page (a reload reads the record): the arrived card is in the tray from the start, its trigger there delivers nothing new", async () => {
    const r = new LiveRecord("a2p6", "rc2-once-other-page");
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    ushered(r);
    r.rung("a2p1");
    const surface = createSurface(app);
    const gate = fakeDispatch();
    const h = mountResources({ sim: flood, debug: {} as never, surface }, r.record, "a2p1", DRAFTS, { dispatch: gate.dispatch, exposedOf: nothingExposed })!;
    expect(h.tray().items).toEqual([
      { id: "about-model", kind: "note", ushered: false },
      { id: "water-table", kind: "card", ushered: false },
    ]);
    r.ev("StartingWaterLevelUpdated", { value: "Low" });
    r.ev("AddRemoveLeveeModeEnabled");
    await h.idle();
    // The levees card is new for this student: it arrives (and is ushered); the water-table card does not come again.
    expect(gate.requests.map((q) => q.action.type)).toEqual(["lookAt", "moveTo", "pointAt"]);
    expect(h.showing().cards).toEqual(["water-table", "levees"]);
    expect(h.log().filter((l) => l.shown).map((l) => l.offer)).toEqual(["levees"]);
    // It opens there as anywhere.
    app.querySelector<HTMLButtonElement>('[data-card="water-table"]')!.click();
    expect(h.tray().view).toBe("water-table");
  });

  it("the note is pointed out once per student too", async () => {
    const { r, h, requests } = mount();
    agree(r, "ST-F-035");
    await h.idle();
    expect(requests.filter((q) => q.action.type === "pointAt")).toHaveLength(1);
    r.rung("a2p6");
    await h.idle();
    requests.length = 0;
    agree(r, "ST-F-035");
    await h.idle();
    expect(requests).toEqual([]);
  });

  it("resourcesArrived: the k-th usher of a visit is the k-th card or note due in it; a visit with no usher adds nothing", () => {
    const r = new LiveRecord("a2p6", "rc2-arrived");
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    r.ev("AddRemoveLeveeModeEnabled");
    // One usher (the scheduler with maxResources 1): the first due, the water-table card.
    ushered(r);
    expect(resourcesArrived(r.entries(), FLOOD_RESOURCES, { exposedOf: nothingExposed })).toEqual(["water-table"]);
    // Next visit: the levees card falls due again (it never arrived) and is ushered.
    r.rung("a2p6");
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    r.ev("AddRemoveLeveeModeEnabled");
    expect(resourcesArrived(r.entries(), FLOOD_RESOURCES, { exposedOf: nothingExposed })).toEqual(["water-table"]);
    ushered(r);
    expect(resourcesArrived(r.entries(), FLOOD_RESOURCES, { exposedOf: nothingExposed })).toEqual(["water-table", "levees"]);
  });

  it("never a correction (P4): a card withheld for a stance it contradicts can still arrive later, once", () => {
    const card: ResourceCard = {
      kind: "card", id: "synthetic", titleRow: "W5-levees", textRows: ["W5-levees"], pictures: [], textOnlyBecause: "synthetic (test only)",
      triggers: [{ answer: { statements: ["ST-F-038"], responses: ["agree", "disagree"] } }],
      contradicts: [{ statement: "ST-F-038", response: "agree" }],
    };
    const table: readonly ResourceOffer[] = [card];
    const arrived = new Set<string>();
    const reader = createResourceReader("a2p6", table, { exposedOf: nothingExposed, arrived: () => arrived });
    const r = new LiveRecord("a2p6", "rc2-withheld");
    const seen: EvidenceEntry[] = [];
    const feed = () => {
      const out = { due: [] as string[], withheld: [] as string[] };
      for (const e of r.entries().slice(seen.length)) {
        seen.push(e);
        const got = reader.observe(e, seen);
        out.due.push(...got.due.map((d) => d.offer));
        out.withheld.push(...got.withheld.map((w) => w.offer));
      }
      return out;
    };
    feed();
    agree(r, "ST-F-038");
    expect(feed()).toEqual({ due: [], withheld: ["synthetic"] });
    const p = words(r, "ST-F-038");
    r.record.append({ kind: "statement", statementId: "ST-F-038", posedSeq: p, response: "disagree", evidence: [], noEvidence: "not-seen-yet", prediction: null, assistance: "prompted-content", supportSeq: null } as never);
    expect(feed()).toEqual({ due: ["synthetic"], withheld: [] });
    arrived.add("synthetic");
    r.rung("a2p6");
    agree(r, "ST-F-038");
    const q = words(r, "ST-F-038");
    r.record.append({ kind: "statement", statementId: "ST-F-038", posedSeq: q, response: "disagree", evidence: [], noEvidence: "not-seen-yet", prediction: null, assistance: "prompted-content", supportSeq: null } as never);
    expect(feed()).toEqual({ due: [], withheld: [] });
  });

  it("once \"visit\" (P4 and RC1's rule, kept for the measure) offers it again in every visit", () => {
    const reader = createResourceReader("a2p6", FLOOD_RESOURCES, { exposedOf: nothingExposed, once: "visit", arrived: () => new Set(["water-table"]) });
    const r = new LiveRecord("a2p6", "rc2-per-visit");
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    const seen: EvidenceEntry[] = [];
    const due: string[] = [];
    for (const e of r.entries()) {
      seen.push(e);
      due.push(...reader.observe(e, seen).due.map((d) => d.offer));
    }
    expect(due).toEqual(["water-table"]);
  });
});
