// @vitest-environment jsdom
// Plan 020, unit CC1 (docs/completion/020-CC1.md): the claim card's dock and its sparkles. The placement computation
// (pure), the sparkle states (arrival -> pulse -> stopped on taken up, answered or dismissed), reduced motion, the real
// statement card moved into the dock, and the switch off (nothing made, the card where it was).
import { WILDFIRE_STATEMENTS } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { createStatementCard, type StatementCard } from "./statement";
import { CLAIM_DOCK_CSS, CLAIM_DOCK_STYLE_ID, DOCK, SPARKLE, dockPlacement, mountClaimDock, sparkleNext, sparkleStart, type DockGeometry } from "./claim-dock";
import { CLAIM_CARDS_CSS, pinnedMaxHeight, PINNED_MIN_PX } from "./claim-cards";

const box = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });
// As measured at 1280x800 with question=1 and notebook=1 (020-CQ1.md: band (484, 6, 312x21), frame (300, 74, 960x644)).
const G1280: DockGeometry = {
  viewport: { width: 1280, height: 800 },
  column: box(12, 74, 300, 500),
  sim: box(300, 74, 1260, 718),
  band: box(484, 6, 796, 27),
  tabs: null,
  avoid: [box(1244, 764, 1270, 790)],
};

describe("dockPlacement", () => {
  it("just right of the notebook, at the top of the simulation, under the band", () => {
    expect(dockPlacement(G1280)).toEqual({ left: 312, top: 86, width: DOCK.width, maxHeight: 718 - 12 - 86 });
  });
  it("without the band: the top of the simulation", () => {
    expect(dockPlacement({ ...G1280, band: null, sim: box(300, 16, 1260, 718) }).top).toBe(28);
  });
  it("a band reaching lower than the simulation's top (the open page's chips) pushes the card down", () => {
    expect(dockPlacement({ ...G1280, band: box(400, 6, 900, 90) }).top).toBe(102);
  });
  it("a companion's tab row: below it", () => {
    expect(dockPlacement({ ...G1280, tabs: box(300, 74, 1260, 110) }).top).toBe(122);
  });
  it("reads the column: a wider notebook moves the card right", () => {
    expect(dockPlacement({ ...G1280, column: box(12, 74, 420, 500), sim: box(420, 74, 1260, 718) }).left).toBe(432);
  });
  it("a corner card across its columns (a narrow window) caps its height; one beside it does not", () => {
    const narrow: DockGeometry = { ...G1280, viewport: { width: 900, height: 800 }, sim: box(300, 74, 880, 718), avoid: [box(560, 500, 860, 754)] };
    expect(dockPlacement(narrow).maxHeight).toBe(500 - 12 - 86);
    expect(dockPlacement({ ...G1280, avoid: [box(970, 300, 1270, 754)] }).maxHeight).toBe(718 - 12 - 86);
  });
  it("narrows to the slot, but not below the minimum", () => {
    expect(dockPlacement({ ...G1280, sim: box(300, 74, 600, 718) }).width).toBe(600 - 12 - 312);
    expect(dockPlacement({ ...G1280, sim: box(300, 74, 400, 718) }).width).toBe(DOCK.minWidth);
  });
});

describe("the sparkles' states", () => {
  it("arrival, then the pulse; a restored card starts at the pulse", () => {
    expect(sparkleStart(false)).toBe("arriving");
    expect(sparkleStart(true)).toBe("pulsing");
    expect(sparkleNext("arriving", "arrived")).toBe("pulsing");
    expect(sparkleNext("pulsing", "arrived")).toBe("pulsing");
  });
  it("taken up, answered, dismissed or collapsed: stopped, from either phase, for good", () => {
    for (const e of ["taken-up", "answered", "dismissed", "collapsed"] as const) {
      expect(sparkleNext("arriving", e)).toBe("stopped");
      expect(sparkleNext("pulsing", e)).toBe("stopped");
    }
    expect(sparkleNext("stopped", "arrived")).toBe("stopped");
  });
  it("timings: the burst ends before the pulse starts; the pulse's sparkles take turns", () => {
    expect(SPARKLE.arriveMs).toBe(SPARKLE.burstMs + SPARKLE.burstStaggerMs);
    expect(CLAIM_DOCK_CSS).toContain(`animation-duration: ${SPARKLE.pulseMs}ms`);
    expect(CLAIM_DOCK_CSS).toContain('.cc-sparkle--pulse[data-i="1"] { right: -8px; top: -8px; animation-delay: 800ms; }');
    expect(CLAIM_DOCK_CSS).toContain("@media (prefers-reduced-motion: reduce)");
  });
});

describe("pinnedMaxHeight (CL1's open item 5)", () => {
  it("leaves the words box whole in the tab; never below the floor", () => {
    // Tab 382 px; the box ends 380 px down with the strip at 190 px: the strip may have 192 px.
    expect(pinnedMaxHeight({ regionHeight: 382, boxBottom: 380, pinnedHeight: 190 })).toBe(192);
    expect(pinnedMaxHeight({ regionHeight: 382, boxBottom: 560, pinnedHeight: 190 })).toBe(PINNED_MIN_PX);
  });
  it("the max height is the strip's whole box (border-box), so its padding is inside it", () => {
    // The browser run at db8989c measured the strip at 167 px under a 141 px max-height: content-box added its 26 px of
    // padding. The formula is in border-box pixels (the strip's measured height).
    const rule = CLAIM_CARDS_CSS.slice(CLAIM_CARDS_CSS.indexOf(".claim-pinned {"), CLAIM_CARDS_CSS.indexOf("}", CLAIM_CARDS_CSS.indexOf(".claim-pinned {")));
    expect(rule).toContain("box-sizing: border-box;");
    expect(rule).toContain("overflow-y: auto;");
  });
});

// ---- The DOM -------------------------------------------------------------------------------------------------------

const ST = "ST-W-012";
let clock = 1_000;
let record: EvidenceRecord;
let app: HTMLElement;
let column: HTMLElement;
let region: HTMLElement;
let simSlot: HTMLElement;
let card: StatementCard;
const SEARCH_ON = "?sim=flooding-model&page=a2p1&notebook=1&question=1";
const nb = () => ({ root: document.createElement("section") });

beforeEach(() => {
  vi.useFakeTimers();
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("main");
  app.className = "surface";
  simSlot = document.createElement("div");
  column = document.createElement("div");
  region = document.createElement("div");
  column.append(region);
  app.append(simSlot, column);
  document.body.append(app);
  record = createRecord({ store: createMemoryStore([]), now: () => (clock += 1000), sessionId: "cc1" });
  record.setRung("a2p5");
  card = createStatementCard(region, record, WILDFIRE_STATEMENTS);
});
afterEach(() => {
  vi.useRealTimers();
});
const dockOf = (reducedMotion = false) => mountClaimDock({ search: SEARCH_ON, notebook: nb(), column, root: app, simSlot, card, reducedMotion });
const layer = () => document.querySelector<HTMLElement>('[data-testid="claim-sparkles"]');

describe("mountClaimDock", () => {
  it("switch off (no notebook=1, or the notebook refused): nothing is made, and the card is posed into the column as before", () => {
    const before = document.documentElement.outerHTML;
    expect(mountClaimDock({ search: "?sim=flooding-model&page=a2p1&question=1", notebook: nb(), column, root: app, simSlot, card })).toBeNull();
    expect(mountClaimDock({ search: SEARCH_ON, notebook: null, column, root: app, simSlot, card })).toBeNull();
    expect(document.documentElement.outerHTML).toBe(before);
    card.pose(ST);
    expect(region.querySelector('[data-testid="statement-card"]')).not.toBeNull();
  });

  it("a posed card goes into the dock, and arrives with the burst, then pulses, then stops when taken up", async () => {
    const dock = dockOf()!;
    expect(document.getElementById(CLAIM_DOCK_STYLE_ID)).not.toBeNull();
    expect(dock.el.dataset.testid).toBe("claim-dock");
    expect(dock.el.dataset.empty).toBe("true");
    card.pose(ST);
    const el = dock.el.querySelector<HTMLElement>(':scope > [data-testid="statement-card"]')!;
    expect(el).not.toBeNull();
    expect(region.querySelector('[data-testid="statement-card"]')).toBeNull();
    await Promise.resolve();
    expect(dock.status().phase).toBe("arriving");
    expect(layer()!.dataset.phase).toBe("arriving");
    expect(layer()!.querySelectorAll(".cc-sparkle--burst")).toHaveLength(SPARKLE.burst);
    expect(layer()!.querySelectorAll(".cc-sparkle--pulse")).toHaveLength(SPARKLE.pulse);
    expect(layer()!.getAttribute("aria-hidden")).toBe("true");
    vi.advanceTimersByTime(SPARKLE.arriveMs);
    expect(dock.status().phase).toBe("pulsing");
    expect(layer()!.dataset.phase).toBe("pulsing");
    // Pressing Agree takes the card up.
    el.querySelector<HTMLButtonElement>('[data-testid="statement-agree"]')!.click();
    await Promise.resolve();
    // (No completed run: Agree opens no picker, so the card stays in "ask"; Wonder opens the frame.)
    el.querySelector<HTMLButtonElement>('[data-testid="statement-wonder"]')!.click();
    await Promise.resolve();
    expect(dock.status().phase).toBe("stopped");
    expect(layer()).toBeNull();
  });

  it("answered: stopped; closed: the dock is empty", async () => {
    const dock = dockOf()!;
    card.pose(ST);
    await Promise.resolve();
    const el = dock.el.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    // An answer (Wonder's prediction) makes the card quiet.
    el.querySelector<HTMLButtonElement>('[data-testid="statement-wonder"]')!.click();
    for (const k of ["if", "then", "will", "because"]) el.querySelector<HTMLInputElement>(`[data-testid="statement-frame-${k}"]`)!.value = "x";
    el.querySelector<HTMLButtonElement>('[data-testid="statement-save-prediction"]')!.click();
    await Promise.resolve();
    expect(el.classList.contains("statement-card-quiet")).toBe(true);
    expect(dock.status().phase).toBe("stopped");
    expect(layer()).toBeNull();
    card.close();
    await Promise.resolve();
    expect(dock.el.dataset.empty).toBe("true");
    expect(dock.el.children).toHaveLength(0);
  });

  it("dismissed by closing while it sparkles: stopped and removed; a new posing arrives afresh", async () => {
    const dock = dockOf()!;
    card.pose(ST);
    await Promise.resolve();
    card.close();
    await Promise.resolve();
    expect(dock.status().phase).toBe(null);
    expect(layer()).toBeNull();
    card.pose(ST);
    await Promise.resolve();
    expect(dock.status().phase).toBe("arriving");
  });

  it("a card already shown at mount (a reload's) moves in and starts at the pulse", async () => {
    card.pose(ST);
    expect(region.querySelector('[data-testid="statement-card"]')).not.toBeNull();
    const dock = dockOf()!;
    expect(dock.el.querySelector('[data-testid="statement-card"]')).not.toBeNull();
    expect(region.querySelector('[data-testid="statement-card"]')).toBeNull();
    expect(dock.status().phase).toBe("pulsing");
  });

  it("reduced motion: one static marker, no burst or pulse sparkles; removed when taken up", async () => {
    const dock = dockOf(true)!;
    card.pose(ST);
    await Promise.resolve();
    expect(dock.status().motion).toBe("reduced");
    expect(layer()!.dataset.motion).toBe("reduced");
    expect(layer()!.querySelectorAll(".cc-sparkle")).toHaveLength(1);
    expect(layer()!.querySelectorAll(".cc-sparkle--static")).toHaveLength(1);
    dock.el.querySelector<HTMLButtonElement>('[data-testid="statement-wonder"]')!.click();
    await Promise.resolve();
    expect(layer()).toBeNull();
  });
});
