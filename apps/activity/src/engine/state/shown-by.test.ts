// Plan 007, unit T5, first part: the shown-by predicates over engine facts, and
// the `shown-by` items they put in the idea state (polarity `neither`, never a
// diagnosis). Records are built here to show each pattern, and not to.
import { WILDFIRE_IDEA_NODES, WILDFIRE_STATEMENTS, type EvidenceEntry, type IdeaNodeRow, type IdeaNodeState } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { DEFAULT_ZONE, MOUNTAIN_ZONE, SPARK_A, SPARK_B, startPayload, type StartOptions } from "../../../../../fixtures/wildfire-model/engine/generate";
import { deriveFacts } from "../facts/index";
import { deriveState } from "./index";
import { SHOWN_BY_PREDICATES, shownByHits } from "./shown-by";

// A page visit with one run started (not ended: a set-up is what Start was pressed on).
function started(page: string, start: StartOptions, assistance: "unaided" | "cued" = "unaided"): EvidenceEntry[] {
  return [
    { seq: 1, at: 1_000, rung: page, kind: "rung", enteredRung: page },
    {
      seq: 2,
      at: 2_000,
      rung: page,
      kind: "student-event",
      name: "SimulationStarted",
      data: startPayload(start),
      actor: "student",
      causeSeq: null,
      assistance,
      supportSeq: null,
    },
  ] as EvidenceEntry[];
}
const ideasOf = (entries: EvidenceEntry[], page: string) => {
  const facts = deriveFacts(entries, page);
  return deriveState(entries, facts, page, WILDFIRE_STATEMENTS).ideas!;
};
const shownOn = (ideas: { readonly [n: string]: IdeaNodeState }) =>
  Object.entries(ideas).flatMap(([node, s]) => (s.status === "observed" ? s.items.filter((i) => i.kind === "shown-by").map((i) => ({ node, ...i })) : []));

const SAME_ZONE = { ...SPARK_B, x: 0.3, zoneIdx: 0 };

describe("shown-by predicates (plan 007, T5)", () => {
  it("every predicate the generated node table names is implemented here, and every one here is named there", () => {
    const nodes: readonly IdeaNodeRow[] = WILDFIRE_IDEA_NODES;
    const named = nodes.flatMap((n) => n.shownBy.map((e) => e.predicate)).filter((p): p is string => p !== null);
    expect([...new Set(named)].sort()).toEqual(Object.keys(SHOWN_BY_PREDICATES).sort());
    expect(named.sort()).toEqual(["two-sparks-in-one-zone", "wind-above-page-start", "zones-differ-on-two-or-more"]);
  });

  it("two sparks in one zone on a2p3: an item under MC-W-spark-location-irrelevant, polarity neither; one per zone: none", () => {
    const yes = ideasOf(started("a2p3", { sparks: [SPARK_A, SAME_ZONE] }), "a2p3");
    expect(yes["MC-W-spark-location-irrelevant"]).toEqual({
      status: "observed",
      items: [{ seq: 2, page: "a2p3", assistance: "unaided", kind: "shown-by", polarity: "neither" }],
    });
    expect(shownOn(yes).map((i) => i.node)).toEqual(["MC-W-spark-location-irrelevant"]);
    const no = ideasOf(started("a2p3", { sparks: [SPARK_A, SPARK_B] }), "a2p3");
    expect(no["MC-W-spark-location-irrelevant"]).toEqual({ status: "not-observed" });
    expect(shownOn(no)).toEqual([]);
  });

  it("zones differing on two settings on a2p3: an item under MC-X-confounded-comparison; on drought alone: none", () => {
    const yes = ideasOf(started("a2p3", { zones: [DEFAULT_ZONE, ["Foothills", "Shrub", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }), "a2p3");
    expect(yes["MC-X-confounded-comparison"]).toEqual({
      status: "observed",
      items: [{ seq: 2, page: "a2p3", assistance: "unaided", kind: "shown-by", polarity: "neither" }],
    });
    expect(shownOn(yes).map((i) => i.node)).toEqual(["MC-X-confounded-comparison"]);
    const no = ideasOf(started("a2p3", { zones: [DEFAULT_ZONE, ["Plains", "Shrub", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }), "a2p3");
    expect(shownOn(no)).toEqual([]);
  });

  it("wind raised on a2p5: an item under MC-W-wind-not-slope, with the run's own stamp; no wind: none; wind on a2p3: none (the edge is a2p5's)", () => {
    const yes = ideasOf(started("a2p5", { zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [SPARK_A, SPARK_B], mph: 20 }, "cued"), "a2p5");
    expect(yes["MC-W-wind-not-slope"]).toEqual({
      status: "observed",
      items: [{ seq: 2, page: "a2p5", assistance: "cued", kind: "shown-by", polarity: "neither" }],
    });
    expect(shownOn(yes).map((i) => i.node)).toEqual(["MC-W-wind-not-slope"]);
    expect(shownOn(ideasOf(started("a2p5", { zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [SPARK_A, SPARK_B] }), "a2p5"))).toEqual([]);
    expect(shownOn(ideasOf(started("a2p3", { sparks: [SPARK_A, SPARK_B], mph: 20 }), "a2p3"))).toEqual([]);
  });

  it("one item per node and run; the item has no field but seq, page, assistance, kind and polarity", () => {
    const entries = started("a2p3", { zones: [DEFAULT_ZONE, ["Foothills", "Grass", "Medium Drought"]], sparks: [SPARK_A, SAME_ZONE] });
    const hits = shownByHits(deriveFacts(entries, "a2p3"), entries, WILDFIRE_IDEA_NODES);
    expect(hits.map((h) => [h.nodeId, h.predicate, h.item.seq])).toEqual([
      ["MC-W-spark-location-irrelevant", "two-sparks-in-one-zone", 2],
      ["MC-X-confounded-comparison", "zones-differ-on-two-or-more", 2],
    ]);
    for (const h of hits) expect(Object.keys(h.item)).toEqual(["seq", "page", "assistance", "kind", "polarity"]);
  });

  it("with no statement table there is no `ideas` key, and no shown-by item anywhere", () => {
    const entries = started("a2p3", { sparks: [SPARK_A, SAME_ZONE] });
    const state = deriveState(entries, deriveFacts(entries, "a2p3"), "a2p3");
    expect("ideas" in state).toBe(false);
    expect(JSON.stringify(state)).not.toContain("shown-by");
  });
});
