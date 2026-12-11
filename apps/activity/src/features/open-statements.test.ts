// @vitest-environment jsdom
// Plan 019, unit F5 (docs/completion/019-F5.md): the open flood page's statements, behind open-statements=1.
//  - the open-pages member against pages.json; the view pages and `onPage` (exactly `includes` off the open page);
//  - the open view of a record (each map its own view page; the record unchanged);
//  - the switch's refusals;
//  - THE SYNTHETIC EXPECTATION FOR e2e/flood-open-statements.spec.ts: on page `open`, the map switched to past, a Heavy,
//    3-day run paused past the peak: 20 s after the pause one `support` from the rules (R-card) and a card posed whose
//    statement's `pages` include a past page; then Restart, the map switched to future, a run paused past the peak: a
//    card posed whose statement's `pages` include a future page. Without open-statements=1 the same record poses nothing.
// SYNTHETIC records (unit F2's LiveRecord), the real flood card and the real chooser (mountFloodChooser), a gate that
// records what it is given, and faked timers (as flood-situations-chooser.test.ts "through mountFloodChooser").
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FLOOD_LIVE_PAGE_IDS, FLOOD_PAGE_IDS, FLOOD_STATEMENTS, type ActionRequest, type EvidenceEntry } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { HEAVY_LONG, LiveRecord, curveSeries } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import pagesJson from "../sims/flooding-model/pages.json";
import openPageJson from "../sims/flooding-model/open-page.json";
import { floodFacts } from "../sims/flooding-model/facts/index";
import { floodMapInView, floodOpenViewEntries } from "../sims/flooding-model/open-view";
import { floodCurriculum } from "../curricula/geo-flood-678/index";
import { onPage, openViewPage, parseViewPage, viewPagesOf } from "../curricula/open-pages";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { mountFloodChooser } from "./engine";
import { mountFloodStatement } from "./flood-statement";
import { mountOpenView, openStatementsOn } from "./open-statements";

const LONG = curveSeries(HEAVY_LONG, 337);
const BASE = "?sim=flooding-model&page=open&open=1&claims=1&statements=1&facts=1&tiers=1&situations=1";
const ON = `${BASE}&open-statements=1`;
const PRESET = openPageJson.params.preset;
// Plan 020, unit PA3 (named edit; was present with a4p7 and future with a5p4): the retired pages leave the lists.
const MAPS = { past: ["a1p7", "a2p1", "a2p6"], present: ["a3p4", "a4p5", "a5p2"], future: ["a5p5"] };
const pagesOfStatement = (id: string): readonly string[] => (FLOOD_STATEMENTS as readonly { id: string; pages: readonly string[] }[]).find((s) => s.id === id)!.pages;

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const ctxFor = () => ({ sim: floodAdapter, surface: createSurface(app), debug: {} as Record<string, unknown> as never });
const dbg = (ctx: { debug: unknown }) => ctx.debug as Record<string, any>;

const gate = (record: EvidenceRecord) => {
  const requests: ActionRequest[] = [];
  const dispatcher = {
    dispatch(request: ActionRequest) {
      requests.push(request);
      const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
      const out = Promise.resolve({ ok: true as const, seq: e.seq });
      return { accepted: out, completed: out };
    },
  };
  return { requests, actions: { record, dispatcher } as unknown as Pick<Actions, "record" | "dispatcher"> };
};
const of = (r: LiveRecord, kind: string) => r.entries().filter((e) => e.kind === kind) as any[];
const lastAt = (r: LiveRecord) => r.entries().at(-1)!.at;

describe("the open-pages member (K13) and the view pages", () => {
  it("the open-pages member is pages.json's pages by preset, in page order (OD2's lists)", () => {
    const byPreset: Record<string, string[]> = {};
    for (const p of pagesJson as { id: string; params: { preset: string } }[]) (byPreset[p.params.preset] ??= []).push(p.id);
    expect(byPreset).toEqual(MAPS);
    expect(floodCurriculum.openPages).toEqual({ open: { maps: MAPS } });
    expect(Object.values(MAPS).flat().sort()).toEqual([...FLOOD_LIVE_PAGE_IDS].sort()); // PA3 named edit: was FLOOD_PAGE_IDS
  });
  it("a view page names its host and map; it stands for the map's pages", () => {
    expect(openViewPage("open", "past")).toBe("open:past");
    expect(parseViewPage("open:future")).toEqual({ host: "open", map: "future" });
    expect(parseViewPage("a2p1")).toBeNull();
    expect(viewPagesOf("open:past")).toEqual(MAPS.past);
    expect(viewPagesOf("open:future")).toEqual(MAPS.future);
    expect(viewPagesOf("open:elsewhere")).toEqual(["open:elsewhere"]);
    expect(viewPagesOf("a2p1")).toEqual(["a2p1"]);
    expect(viewPagesOf("open")).toEqual(["open"]);
  });
  it("off the view pages, onPage is exactly includes (every statement's pages against every page id)", () => {
    const ids = [...FLOOD_PAGE_IDS, "open", "a2p3", ""];
    for (const s of FLOOD_STATEMENTS as readonly { pages: readonly string[] }[]) for (const p of ids) expect(onPage(s.pages, p)).toBe(s.pages.includes(p));
    expect(onPage(["a2p1"], null)).toBe(false);
  });
  it("on a view page, a list is on it when it names any page of its map", () => {
    expect(onPage(["a2p6"], "open:past")).toBe(true);
    // PA3 named edit (was a5p4, retired into a5p5): ST-F-014's pages are now a3p4 and a5p5.
    expect(onPage(["a3p4", "a5p5"], "open:past")).toBe(false);
    expect(onPage(["a3p4", "a5p5"], "open:future")).toBe(true);
    expect(onPage(["open:past"], "open:past")).toBe(true);
  });
});

describe("the open view of a record (sims/flooding-model/open-view.ts, the facts member's openView)", () => {
  function switched() {
    const r = new LiveRecord("open", "f5-view");
    r.ev("RainIntensityUpdated", { value: "heavy" });
    r.ev("TimePeriodChanged", { value: "past" });
    r.start({ storm: 3, period: "past" }).pause(101, LONG);
    r.cut("restart", 102);
    r.ev("TimePeriodChanged", { value: "future" });
    r.start({ storm: 3, period: "future" });
    return r;
  }
  it("is the facts member's", () => {
    expect(floodFacts.openView).toEqual({ entries: floodOpenViewEntries, mapInView: floodMapInView });
  });
  it("each entry of the open page is restamped with its map's view page; a switch enters the new map's page; the record is unchanged", () => {
    const r = switched();
    const before = JSON.stringify(r.entries());
    const view = floodOpenViewEntries(r.entries(), "open", PRESET, (m) => openViewPage("open", m));
    expect(JSON.stringify(r.entries())).toBe(before);
    expect(view.map((e) => e.seq)).toEqual(r.entries().map((e) => e.seq));
    const line = (e: EvidenceEntry) => (e.kind === "rung" ? `rung ${e.enteredRung}` : e.kind === "student-event" ? `${e.name} ${e.rung}` : `${e.kind} ${e.rung}`);
    expect(view.map(line)).toEqual([
      "session null",
      "rung open:present",
      "RainIntensityUpdated open:present",
      "rung open:past",
      "SimulationStarted open:past",
      "SimulationStopped open:past",
      "time-course open:past",
      "SimulationEnded open:past",
      "abandoned open:past",
      "SimulationRestarted open:past",
      "rung open:future",
      "SimulationStarted open:future",
    ]);
    expect(floodMapInView(r.entries(), "open", PRESET)).toBe("future");
    // Every run's SimulationStarted ran on the map its view page names.
    for (const e of view) if (e.kind === "student-event" && e.name === "SimulationStarted") expect(e.rung).toBe(openViewPage("open", (e.data as { activeTimePeriod: string }).activeTimePeriod));
  });
  it("a load (a rung entry for the page) returns to the preset's map; another page's entries are untouched", () => {
    const r = switched();
    r.rung("open");
    expect(floodMapInView(r.entries(), "open", PRESET)).toBe("present");
    const a = new LiveRecord("a2p1", "f5-view-a2p1");
    a.start({ storm: 3 }).pause(101, LONG);
    expect(floodOpenViewEntries(a.entries(), "open", PRESET, (m) => openViewPage("open", m))).toEqual(a.entries());
    expect(floodMapInView(a.entries(), "open", PRESET)).toBeNull();
  });
});

describe("the switch (open-statements=1)", () => {
  it("is read only as 1", () => {
    expect(openStatementsOn(ON)).toBe(true);
    expect(openStatementsOn(BASE)).toBe(false);
    expect(openStatementsOn(`${BASE}&open-statements=0`)).toBe(false);
  });
  it("off: nothing is created, no debug entry", () => {
    const ctx = ctxFor();
    expect(mountOpenView(ctx, new LiveRecord("open", "f5-off").record, "open", PRESET, BASE)).toBeNull();
    expect(dbg(ctx).openStatements).toBeUndefined();
    expect(dbg(ctx).openStatementsRefused).toBeUndefined();
  });
  // Plan 020, unit PA2 (named edit; was "refused on a curriculum page, with a stated reason", expecting the refusal
  // "open-statements=1 is refused: page a2p1 is not an open page of this simulation's curriculum"): read only on the open
  // page (the owner: "agree -- only on open page"), so a curriculum page gets nothing and no refusal.
  it("silent on a curriculum page: nothing created, no refusal", () => {
    const ctx = ctxFor();
    expect(mountOpenView(ctx, new LiveRecord("a2p1", "f5-a2p1").record, "a2p1", "past", ON.replace("page=open", "page=a2p1"))).toBeNull();
    expect(dbg(ctx).openStatementsRefused).toBeUndefined();
    expect(dbg(ctx).openStatements).toBeUndefined();
  });
  it("on the open page: the debug handle reads the map in view", () => {
    const ctx = ctxFor();
    const r = new LiveRecord("open", "f5-on");
    expect(mountOpenView(ctx, r.record, "open", PRESET, ON)).not.toBeNull();
    expect(dbg(ctx).openStatements.page()).toBe("open:present");
    r.ev("TimePeriodChanged", { value: "past" });
    expect(dbg(ctx).openStatements.map()).toBe("past");
    expect(dbg(ctx).openStatements.pages()).toEqual(MAPS.past);
  });
});

describe("the card's page rule on the open page (for the seeded posings of m-lab.spec.ts and companion-saved-runs.spec.ts)", () => {
  // ST-F-034 (m-lab, plan 016 L9) and ST-F-011 (companion-saved-runs, plan 016 L6d) are statements of a2p6, a past page.
  const why = (search: string, map: string | null) => {
    const r = new LiveRecord("open", "f5-rule");
    if (map !== null) r.ev("TimePeriodChanged", { value: map });
    r.start({ storm: 3, period: map ?? PRESET }).end(LONG);
    const ctx = ctxFor();
    const card = mountFloodStatement(ctx, r.record, "open", search, undefined, undefined, mountOpenView(ctx, r.record, "open", PRESET, search))!;
    return ["ST-F-034", "ST-F-011"].map((id) => card.whyNot(id));
  };
  it("without open-statements=1: refused, not a statement of page open", () => {
    expect(why(BASE, "past")).toEqual(["ST-F-034 is not a statement of this page (open)", "ST-F-011 is not a statement of this page (open)"]);
  });
  it("with open-statements=1 on the present map (the page's own): refused, not a statement of open:present", () => {
    expect(why(ON, null)).toEqual(["ST-F-034 is not a statement of this page (open:present)", "ST-F-011 is not a statement of this page (open:present)"]);
  });
  it("with open-statements=1 after a switch to the past map and a completed run: allowed", () => {
    expect(why(ON, "past")).toEqual([null, null]);
  });
});

describe("the synthetic expectation for e2e/flood-open-statements.spec.ts", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function page(search: string) {
    const r = new LiveRecord("open", "f5-open");
    const to = (at: number) => (Date.now() < at ? vi.advanceTimersByTime(at - Date.now()) : undefined);
    vi.setSystemTime(lastAt(r));
    const ctx = ctxFor();
    const view = mountOpenView(ctx, r.record, "open", PRESET, search);
    const card = mountFloodStatement(ctx, r.record, "open", search, undefined, undefined, view);
    const { actions, requests } = gate(r.record);
    const chooser = mountFloodChooser(ctx, actions, "open", search, card, null, view)!;
    // The map switched to `map` (none for the page's own map), a Heavy, Long (3-day) run with High water watched past
    // the peak and paused at hour 101, 20 s of nothing, then Restart (a cut: the next switch needs it).
    const runOn = (map: string | null) => {
      if (map !== null) r.ev("TimePeriodChanged", { value: map });
      to(lastAt(r));
      r.start({ storm: 3, water: "high", period: map ?? PRESET });
      to(lastAt(r));
      r.pause(101, LONG);
      to(lastAt(r));
      const stop = r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStopped").at(-1)!;
      to(stop.at + 20_000);
      const posed = of(r, "statement").filter((e) => e.response === null && e.seq > stop.seq);
      r.cut("restart", 102);
      to(lastAt(r));
      return posed;
    };
    return { r, ctx, chooser, requests, runOn };
  }
  const posedLine = (e: { statementId: string; rung: string }) => `${e.statementId} [${pagesOfStatement(e.statementId).join(",")}] rung ${e.rung}`;

  it("past, then present, then future: each pause poses one card by the rules, of a page that uses the map in view; the record keeps the rung open; nothing operated", () => {
    const { r, ctx, chooser, requests, runOn } = page(ON);
    const past = runOn("past");
    const present = runOn("present");
    const future = runOn("future");
    // The statements (approved; their own pages, unchanged): ST-F-009 on the past map (of a1p7 and a2p1) and on the
    // present map (a5p2), ST-F-027 on the future map (a5p4), whose moment reads the present run as its other arm
    // (present against future).
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was ST-F-042 on the past map and ST-F-014
    // on the present map. Every run here is Long (3-day) and flooded at its rain-stop hour 96 (1405 acres), so ST-F-009
    // now has a C moment at hour 96 in each run; it sorts before ST-F-042 and ST-F-014 and takes the past run's and the
    // present run's one card (its pages include a5p2, a present-map page). On the future map it is refused (not of the
    // map in view), and ST-F-027 is delivered as before.
    expect([...past, ...present, ...future].map(posedLine)).toEqual([
      "ST-F-009 [a1p7,a2p1,a5p2] rung open",
      "ST-F-009 [a1p7,a2p1,a5p2] rung open",
      "ST-F-027 [a5p5] rung open", // PA3 named edit: was [a5p4] (a5p4 retired into a5p5)
    ]);
    expect(pagesOfStatement(past[0].statementId).some((p) => MAPS.past.includes(p))).toBe(true);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): added: the present run's card is no longer
    // a present-only statement (ST-F-014), so the present map's page rule is checked explicitly.
    expect(pagesOfStatement(present[0].statementId).some((p) => MAPS.present.includes(p))).toBe(true);
    expect(pagesOfStatement(future[0].statementId).some((p) => MAPS.future.includes(p))).toBe(true);
    const supports = of(r, "support");
    expect(supports.map((s) => [s.source, s.target, s.decisionKey.split(":")[0], s.rung])).toEqual([
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was ST-F-042, then ST-F-014 (see above).
      ["rules", "ST-F-009", "R-card", "open"],
      ["rules", "ST-F-009", "R-card", "open"],
      ["rules", "ST-F-027", "R-card", "open"],
    ]);
    expect([...past, ...present, ...future].map((e) => e.supportSeq)).toEqual(supports.map((s) => s.seq));
    // Every entry the page wrote keeps the rung `open` (the view is the readers' copy only).
    expect(r.entries().filter((e) => e.kind !== "session").every((e) => e.rung === "open")).toBe(true);
    expect(requests.filter((q) => q.action.type !== "lookAt" && q.action.type !== "pointAt")).toEqual([]);
    // The chooser's decisions: one card per map (the visit's budget, D4).
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was "nothing refused", with ST-F-042 and
    // ST-F-014 delivered and no ST-F-009/032 lines. ST-F-009 and ST-F-032 (C at hour 96 in each Long run) are now
    // candidates in all three runs: ST-F-009 is delivered on the past and present maps (displacing ST-F-042 and ST-F-014
    // to the budget) and refused on the future map (not of a5p5; a refusal spends no budget, so ST-F-027 is delivered);
    // ST-F-032 is suppressed by the budget each time.
    const pauses = of(r, "time-course").map((e) => e.seq);
    expect(dbg(ctx).floodChooser.decisions().map((d: any) => `${d.decisionKey} ${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`)).toEqual([
      `R-card:${pauses[0]} ST-F-009 delivered`,
      `R-card:${pauses[0]} ST-F-032 suppressed: budget: one card already this run`,
      `R-card:${pauses[0]} ST-F-042 suppressed: budget: one card already this run`,
      `R-card:${pauses[1]} ST-F-009 delivered`,
      `R-card:${pauses[1]} ST-F-014 suppressed: budget: one card already this run`,
      // Unit CG2 (plan 020, 2026-12-09, CG1's best guess CG-01; docs/completion/020-CG2.md; was absent): the present run
      // (heavy, long, high, no levees) meets ST-F-033's within-run hold (plan 029 R3: ST-F-009 now takes the run's one card).
      `R-card:${pauses[1]} ST-F-033 suppressed: budget: one card already this run`,
      `R-card:${pauses[1]} ST-F-032 suppressed: budget: one card already this run`,
      `R-card:${pauses[1]} ST-F-042 suppressed: budget: one card already this run`, // Plan 020, unit PA1 (per run): was "... already this visit"
      `R-card:${pauses[2]} ST-F-009 refused`,
      `R-card:${pauses[2]} ST-F-027 delivered`,
      `R-card:${pauses[2]} ST-F-028 suppressed: budget: one card already this run`, // Plan 020, unit PA1 (per run): was "... already this visit"
      `R-card:${pauses[2]} ST-F-032 suppressed: budget: one card already this run`,
      `R-card:${pauses[2]} ST-F-042 suppressed: budget: one card already this run`, // Plan 020, unit PA1 (per run): was "... already this visit"
    ]);
    chooser.dispose();
  });

  it("without open-statements=1, the same record on the open page poses nothing", () => {
    const { r, ctx, chooser, runOn } = page(BASE);
    expect(dbg(ctx).openStatements).toBeUndefined();
    expect([...runOn("past"), ...runOn("present"), ...runOn("future")]).toEqual([]);
    expect(of(r, "support")).toEqual([]);
    chooser.dispose();
  });
});
