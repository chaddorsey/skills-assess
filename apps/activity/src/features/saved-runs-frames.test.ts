// @vitest-environment jsdom
// Plan 016, unit L6b: on a page with a companion simulation (evidence/frames.ts), a saved item's card is built by the
// member of its item's `frame` (the Lab's for a Lab span), over that frame's view of the record; the page's own items
// keep the page's member. A companion's item is not offered a Replay in the page's viewer (saved-runs.ts `cardReplay`;
// pinned in the browser by no spec yet: no path saves a companion's item today, docs/completion/016-L6.md).
import type { EvidenceEntry, SavedEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { cardModel, cardSimOf, type CardContext } from "./saved-runs";

const ev = (seq: number, name: string, data: unknown, frame?: string): EvidenceEntry =>
  ({ seq, at: seq * 1000, rung: "open", kind: "student-event", name, data, ...(frame ? { frame } : {}), actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null }) as unknown as EvidenceEntry;

const entries: EvidenceEntry[] = [
  { seq: 1, at: 1000, rung: null, kind: "session", sessionId: "s", sim: "flooding-model" } as unknown as EvidenceEntry,
  ev(2, "SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] }),
  ev(3, "StartedModel", { rainProbability: 0.5, template: "state/low-res/water-table-high.json", seed: 7 }, "lab"),
  ev(4, "StoppedModel", { rainProbability: 0.5 }, "lab"),
];
const saved = (startedSeq: number, frame?: string): SavedEntry =>
  ({ kind: "saved", item: `run:s:${startedSeq}`, itemKind: "run", sessionId: "s", startedSeq, pausedSeq: null, page: "open", pieces: [], reproducible: false, reason: "x", ...(frame ? { frame } : {}) }) as unknown as SavedEntry;
const ctx: CardContext = { loadSeq: 1, liveStartedSeq: null, pageLabel: (p) => String(p), timeOf: () => "10:42", sim: { key: "flooding-model" } };

describe("L6b: a card is built by the member of its item's frame", () => {
  it("names the frame's simulation for a companion's item, the page's own otherwise", () => {
    expect(cardSimOf(saved(3, "lab"), ctx.sim)).toEqual({ key: "lab" });
    expect(cardSimOf(saved(2), ctx.sim)).toBe(ctx.sim);
  });

  it("a Lab span's card has the Lab member's setup lines (draft rows, shown with drafts=1); a flood run's has none of them", () => {
    window.history.replaceState(null, "", "/?sim=flooding-model&page=open&drafts=1");
    const lab = cardModel(entries, saved(3, "lab"), null, ctx);
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: each line ending " [draft]"): approved, unmarked.
    expect(lab.setup).toEqual(["Starting Water Level: High", "Rain amount: 0.5"]);
    expect([lab.burned, lab.graph]).toEqual(["", null]);
    const flood = cardModel(entries, saved(2), null, ctx);
    expect(flood.setup.some((l) => l.includes("Rain amount"))).toBe(false);
    // The same span saved without its frame is read by the page's own (flood's) member: no Lab lines.
    expect(cardModel(entries, saved(3), null, ctx).setup).toEqual([]);
  });
});
