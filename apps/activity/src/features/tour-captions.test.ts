// Plan 020, unit FR2 (docs/completion/020-FR2.md): captions on page-tour steps (the owner's G-2 B, round 3). The caption
// table (curricula/geo-flood-678/context.ts FLOOD_FRAMING.tourCaptions), the script text a tour plays with tour=1, the
// tour's check (features/tour.ts wordlessOnly admits a caption with an approved row of its page only), and the tour
// drawing a caption itself: nothing dispatched for it, nothing written.
import { describe, expect, it } from "vitest";
import { FLOOD_FRAMING_WORDS, type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { FLOOD_PAGE_TOURS, floodPageTour, floodScripts } from "../sims/flooding-model/scripts";
import { FLOOD_CONTEXT, FLOOD_FRAMING } from "../curricula/geo-flood-678/context";
import { parseScript } from "../sources/script/language";
import type { ScriptRequest } from "../sources/script/runner";
import { approvedCaptions, captionPlacement, captionedTours, withCaptions } from "./tour-captions";
import { createTour, wordlessOnly, type TourCaptions } from "./tour";
import { shapeTours } from "./tour-stops";
import { floodLayout } from "../sims/flooding-model/layout";

// Plan 031, unit T (T2): the page tours as tour=1 plays them (features/tour-mount.ts): shaped first (they end on Start,
// and Hazbot moves to each control he points at; features/tour-stops.ts), then captioned.
const SHAPED_PAGE_TOURS = shapeTours(FLOOD_PAGE_TOURS, floodLayout.playControl).scripts;

const text = (id: string): string => FLOOD_FRAMING_WORDS.find((r) => r.id === id)!.text!;

describe("the caption table (G-2 B)", () => {
  it("names only the four pages with a tour, each caption at a control its tour rings, every row approved", () => {
    expect(Object.keys(FLOOD_FRAMING.tourCaptions)).toEqual(["a1p7", "a2p6", "a4p5", "a5p5"]);
    expect(Object.keys(FLOOD_PAGE_TOURS)).toEqual(["tour-a1p7", "tour-a2p6", "tour-a4p5", "tour-a5p5"]);
    const placed: Record<string, readonly string[]> = {};
    for (const [page, caps] of Object.entries(FLOOD_FRAMING.tourCaptions)) {
      // Plan 031, unit T (named edit; was FLOOD_PAGE_TOURS): the shaped tour, which rings Start last.
      const p = captionPlacement(SHAPED_PAGE_TOURS[`tour-${page}`]!, caps);
      expect(p.notRung, page).toEqual([]);
      placed[page] = p.placed;
      for (const c of caps) expect(FLOOD_FRAMING_WORDS.find((r) => r.id === c.row)!.status, c.row).toBe("approved");
    }
    expect(placed).toEqual({
      // Plan 031, unit T (named edit; was without W-FR-a1p7-aff-1): the Start line on the tour's new last stop.
      // Plan 031, unit S (S1; named edit; was without W-FR-a1p7-aff-graph): the owner's Graph-tab line first.
      a1p7: ["W-FR-a1p7-aff-graph", "W-FR-a1p7-aff-3", "W-FR-a1p7-aff-2", "W-FR-a1p7-aff-1"],
      a2p6: ["W-FR-a2p6-aff-2"],
      // Plan 024, round 4, FR-a4p7 (unit AP4, named edit; was ["W-FR-a4p5-aff-1"]): a4p7's line second on the Levees step.
      a4p5: ["W-FR-a4p5-aff-1", "W-FR-a4p7-aff-1"],
      a5p5: ["W-FR-a5p5-aff-1"],
    });
  });

  it("every approved affordance line not in the table is one whose control no tour step rings (the note's 'not shown' list)", () => {
    const inTable = new Set(Object.values(FLOOD_FRAMING.tourCaptions).flatMap((c) => c.map((x) => x.row)));
    const onCards = new Set(Object.values(FLOOD_FRAMING.cards).flat());
    const notShown = FLOOD_FRAMING_WORDS.filter((r) => r.status === "approved" && /-aff-\d$/.test(r.id) && !r.id.startsWith("W-FR-open-") && !inTable.has(r.id) && !onCards.has(r.id)).map((r) => r.id);
    // Plan 024, round 4, FR-a4p7 (unit AP4, named edit; was with "W-FR-a4p7-aff-1" after "W-FR-a4p5-aff-2"): it is now a
    // caption on a4p5's Levees step. FR-unshown (round 4: "leave"): the rest stay unshown.
    // Plan 031, unit T (named edit; was with "W-FR-a1p7-aff-1" first): it is now the caption on a1p7's Start stop.
    expect(notShown).toEqual(["W-FR-a2p1-aff-1", "W-FR-a2p1-aff-2", "W-FR-a2p6-aff-1", "W-FR-a3p4-aff-3", "W-FR-a4p5-aff-2", "W-FR-a5p2-aff-1"]);
    // Pages without a tour get no caption.
    for (const page of ["a2p1", "a3p4", "a5p2", "open"]) expect(FLOOD_FRAMING.tourCaptions[page], page).toBeUndefined();
  });
});

describe("the tour text with captions (tour=1 only)", () => {
  it("puts each caption's line right after the first `pulse` of its anchor; the simulation's scripts stay byte-identical", () => {
    const { scripts, rows } = captionedTours(floodScripts, FLOOD_CONTEXT);
    // The simulation's own scripts are not touched (they are what script=tour-<page> plays): no caption anywhere.
    for (const [name, t] of Object.entries(floodScripts)) expect(t, name).not.toContain("caption");
    for (const page of ["a1p7", "a2p6", "a4p5", "a5p5"]) expect(floodScripts[`tour-${page}`]).toBe(floodPageTour(page));
    expect(floodAdapter.scripts).toBe(floodScripts);
    // The captioned tours: only the four page tours change, each by its caption lines alone.
    for (const [name, t] of Object.entries(scripts)) {
      const added = t.split("\n").filter((l) => !floodScripts[name]!.split("\n").includes(l));
      expect(t.split("\n").filter((l) => !added.includes(l)).join("\n"), name).toBe(floodScripts[name]);
      expect(added.every((l) => /^caption activity \S+ W-FR-[a-z0-9-]+$/.test(l)), name).toBe(true);
    }
    // Plan 024, round 4, FR-a4p7 (unit AP4, named edit; was "...W-FR-a4p5-aff-1\nwait 3s"): both rows, in table order.
    expect(scripts["tour-a4p5"]).toContain("pulse levees-button\ncaption activity levees-button W-FR-a4p5-aff-1\ncaption activity levees-button W-FR-a4p7-aff-1\nwait 3s");
    expect(scripts["tour-a5p5"]!.match(/caption/g)).toHaveLength(1); // Plan 024, round 4, FR-a4p7 (unit AP4, added): a5p5 unchanged
    expect(scripts["tour-a1p7"]).toContain("pulse maps-tab\ncaption activity maps-tab W-FR-a1p7-aff-3\n");
    expect(scripts["tour-a1p7"]).toContain("pulse time-slider\ncaption activity time-slider W-FR-a1p7-aff-2\n");
    expect(scripts["tour-a2p6"]!.match(/caption/g)).toHaveLength(1);
    expect(scripts["tour-open"]).toBe(floodScripts["tour-open"]);
    // Plan 031, unit T (named edit; was without W-FR-a1p7-aff-1): the table's third a1p7 row. On the simulation's own
    // (unshaped) tour no step rings Start, so its line is not placed there; on the shaped tour it is (below).
    // Plan 031, unit S (S1; named edit; was without W-FR-a1p7-aff-graph): the owner's Graph-tab row, first in the table.
    expect([...rows("a1p7")]).toEqual(["W-FR-a1p7-aff-graph", "W-FR-a1p7-aff-3", "W-FR-a1p7-aff-2", "W-FR-a1p7-aff-1"]);
    expect(scripts["tour-a1p7"]).toContain("pulse graph-tab\ncaption activity graph-tab W-FR-a1p7-aff-graph\n");
    expect(scripts["tour-a1p7"]).not.toContain("W-FR-a1p7-aff-1");
    expect(captionedTours(SHAPED_PAGE_TOURS, FLOOD_CONTEXT).scripts["tour-a1p7"]).toContain("pulse start-stop-button\ncaption activity start-stop-button W-FR-a1p7-aff-1\n");
    expect([...rows("a2p1")]).toEqual([]);
    // Each parses with flood's vocabulary and passes the tour's check with its page's rows only.
    for (const page of ["a1p7", "a2p6", "a4p5", "a5p5"]) {
      const r = parseScript(scripts[`tour-${page}`]!, floodAdapter.vocabulary);
      expect(r.ok, page).toBe(true);
      if (!r.ok) continue;
      expect(wordlessOnly(r.script, rows(page)), page).toBe(true);
      expect(wordlessOnly(r.script), `${page} without rows`).toBe(false);
      expect(wordlessOnly(r.script, new Set(["W-FR-a2p1-aff-1"])), `${page} with another page's row`).toBe(false);
    }
  });

  it("a draft or withdrawn row is never captioned; a member without framing changes nothing", () => {
    const draft = { ...FLOOD_CONTEXT, wording: FLOOD_CONTEXT.wording.map((r) => (r.id === "W-FR-a4p5-aff-1" ? { ...r, status: "draft" as const } : r)) };
    // Plan 024, round 4, FR-a4p7 (unit AP4, named edit; was: approvedCaptions(draft) [] and the draft's tour the
    // simulation's own): with a4p5's first row a draft, only a4p7's row is left, alone on the Levees step.
    expect(approvedCaptions(draft, "a4p5")).toEqual([{ anchor: "levees-button", row: "W-FR-a4p7-aff-1", text: text("W-FR-a4p7-aff-1") }]);
    expect(captionedTours(floodScripts, draft).scripts["tour-a4p5"]).toBe(floodScripts["tour-a4p5"]!.replace("pulse levees-button\n", "pulse levees-button\ncaption activity levees-button W-FR-a4p7-aff-1\n"));
    const bothDraft = { ...FLOOD_CONTEXT, wording: FLOOD_CONTEXT.wording.map((r) => (r.id === "W-FR-a4p5-aff-1" || r.id === "W-FR-a4p7-aff-1" ? { ...r, status: "draft" as const } : r)) };
    expect(approvedCaptions(bothDraft, "a4p5")).toEqual([]);
    expect(captionedTours(floodScripts, bothDraft).scripts["tour-a4p5"]).toBe(floodScripts["tour-a4p5"]);
    // Plan 024, round 4, FR-a4p7 (unit AP4, named edit; was the a4p5 row alone).
    expect(approvedCaptions(FLOOD_CONTEXT, "a4p5")).toEqual([
      { anchor: "levees-button", row: "W-FR-a4p5-aff-1", text: text("W-FR-a4p5-aff-1") },
      { anchor: "levees-button", row: "W-FR-a4p7-aff-1", text: text("W-FR-a4p7-aff-1") },
    ]);
    expect(text("W-FR-a4p7-aff-1")).toBe("To try another plan, press Restart and move your levees.");
    const none = captionedTours(floodScripts, { ...FLOOD_CONTEXT, framing: undefined });
    expect(none.scripts).toBe(floodScripts);
    expect(captionedTours(floodScripts, null).scripts).toBe(floodScripts);
    expect(withCaptions("lookAt anchor:x\npulse x\nwait 3s", [{ anchor: "y", row: "W-FR-a" }])).toBe("lookAt anchor:x\npulse x\nwait 3s");
  });

  it("free text never passes the tour's check: a say, or a caption whose row is not the page's", () => {
    const base = FLOOD_PAGE_TOURS["tour-a4p5"]!;
    const rows = new Set(["W-FR-a4p5-aff-1", "W-FR-a4p7-aff-1"]); // Plan 024, round 4, FR-a4p7 (unit AP4, named edit; was the a4p5 row alone)
    for (const extra of ['say hazbot "To protect a place, press Levees."', "caption activity levees-button W-FR-a5p5-aff-1"]) {
      const r = parseScript(`${base}\n${extra}\n`, floodAdapter.vocabulary);
      expect(r.ok, extra).toBe(true);
      if (r.ok) expect(wordlessOnly(r.script, rows), extra).toBe(false);
    }
    // A caption's row is a row id, never quoted text: the parser refuses words.
    expect(parseScript('caption activity levees-button "To protect a place"', floodAdapter.vocabulary).ok).toBe(false);
  });
});

describe("the tour draws its captions and dispatches nothing for them", () => {
  // A fake record, stream and dispatcher; `wait` steps run at once.
  function harness(page: string) {
    const entries: EvidenceEntry[] = [{ seq: 1, kind: "rung", enteredRung: page } as unknown as EvidenceEntry];
    const recordListeners: ((e: EvidenceEntry) => void)[] = [];
    const streamListeners: ((e: StreamEvent) => void)[] = [];
    const dispatched: ScriptRequest[] = [];
    const log: string[] = [];
    const { scripts, rows } = captionedTours(floodScripts, FLOOD_CONTEXT);
    const captions: TourCaptions = { rows, show: (anchor, row) => log.push(`show ${anchor} ${row}`), clear: (why) => log.push(`clear ${why}`) };
    const done = { accepted: Promise.resolve(), completed: Promise.resolve() };
    let idle = 0;
    const tour = createTour({
      record: { entries: () => entries, subscribe: (l) => (recordListeners.push(l), () => {}) },
      stream: { subscribe: (l) => (streamListeners.push(l), () => {}) },
      scripts,
      vocabulary: floodAdapter.vocabulary,
      studentActs: floodAdapter.studentActs,
      dispatch: (r) => (dispatched.push(r), done),
      cancelOwner: () => 0,
      ready: () => Promise.resolve(),
      onIdle: () => idle++,
      timers: { set: (fn) => (queueMicrotask(fn), 0), clear: () => {} },
      defer: (fn) => fn(),
      captions,
    });
    return { tour, dispatched, log, stream: (e: StreamEvent) => streamListeners.forEach((l) => l(e)), idle: () => idle };
  }
  const settle = async () => {
    for (let i = 0; i < 5000; i++) await Promise.resolve();
  };

  // Plan 024, round 4, FR-a4p7 (unit AP4, named edit; was the a4p5 row's show alone): the two rows of the Levees step,
  // in table order (the box adds the second to the first, tour-captions-box.test.ts).
  it("a4p5: the two captions show at the Levees step and are cleared when the tour finishes; no request is a caption", async () => {
    const h = harness("a4p5");
    await settle();
    expect(h.tour.status().visits.map((v) => v.end)).toEqual(["finished"]);
    expect(h.log).toEqual(["show levees-button W-FR-a4p5-aff-1", "show levees-button W-FR-a4p7-aff-1", "clear the tour finished"]);
    expect(h.dispatched.map((r) => r.action.type)).toEqual(["lookAt", "pointAt", "pulse", "clearPulse", "goHome"]);
    expect(h.dispatched.some((r) => r.action.type === "caption")).toBe(false);
  });

  // Plan 031, unit S (S1; named edit; was "two captions", without the Graph tab's): three on the simulation's own tour.
  it("a1p7: three captions, each replacing the one before (the box replaces on show), then cleared", async () => {
    const h = harness("a1p7");
    await settle();
    expect(h.log).toEqual(["show graph-tab W-FR-a1p7-aff-graph", "show maps-tab W-FR-a1p7-aff-3", "show time-slider W-FR-a1p7-aff-2", "clear the tour finished"]);
  });

  it("the student's act stops the tour and clears its caption at once", async () => {
    const h = harness("a5p5");
    for (let i = 0; i < 12; i++) await Promise.resolve();
    h.stream({ name: "AddRemoveLeveeModeEnabled", data: {}, at: 0 } as unknown as StreamEvent);
    await settle();
    expect(h.tour.status().visits.map((v) => [v.end, v.stoppedBy])).toEqual([["stopped", "AddRemoveLeveeModeEnabled"]]);
    expect(h.log.at(-1)).toBe("clear the tour stopped");
  });

  it("a page whose tour has no caption (none in the table) plays exactly as before", async () => {
    const h = harness("a2p1");
    await settle();
    expect(h.tour.status().visits).toEqual([]);
    expect(h.log).toEqual([]);
  });
});
