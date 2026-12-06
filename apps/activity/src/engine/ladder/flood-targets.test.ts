// Plan 018, unit L2: the flood ladder's targets against the approved flood affordance table (contracts
// claim-affordances.ts FLOOD_AFFORDANCES), the moves table's rows for them (FLOOD_LADDER_MOVES), and the lists that
// must not change (ENGINE_TARGET_IDS, MOVES, FLOOD_RULE_MOVES).
import { describe, expect, it } from "vitest";
import {
  ACTION_SPECS,
  ENGINE_TARGET_IDS,
  FLOOD_AFFORDANCES,
  FLOOD_BAR_ANCHORS,
  FLOOD_LADDER_MOVES,
  FLOOD_LADDER_TARGET_IDS,
  FLOOD_RULE_MOVES,
  MOVES,
  type LadderRung,
  type StudentEventEntry,
} from "@hazbot/contracts";
import { anchorOf, FLOOD_LADDER_TARGET_TABLE, FLOOD_LADDER_TARGETS, floodLadderAffordance, floodLadderTargetId, hasStandingSpot } from "./flood-targets";
import { isUptake, realisation } from "./targets";

const ev = (name: string, data: unknown, actor: "student" | "hazbot" = "student"): StudentEventEntry =>
  ({ seq: 1, at: 1, rung: "a2p1", kind: "student-event", name, data, actor, causeSeq: null, assistance: "unaided", supportSeq: null }) as StudentEventEntry;

// The approved table's affordances with an anchor and an observable use, in its order.
const WITH_ANCHOR = FLOOD_AFFORDANCES.filter((a) => anchorOf(a) !== null && a.use.kind !== "not-observable");

describe("the flood ladder's targets are the approved table's affordances with an anchor and an observable use", () => {
  it("ten, in the table's order, each `flood-<affordance>`; time-period and map are left out", () => {
    expect(WITH_ANCHOR.map((a) => `flood-${a.id}`)).toEqual([...FLOOD_LADDER_TARGET_IDS]);
    expect(FLOOD_LADDER_TARGET_IDS).toHaveLength(10);
    expect(FLOOD_AFFORDANCES.filter((a) => !WITH_ANCHOR.includes(a)).map((a) => a.id)).toEqual(["time-period", "map"]);
    expect(FLOOD_LADDER_TARGET_TABLE.ids).toEqual(FLOOD_LADDER_TARGET_IDS);
    for (const id of FLOOD_LADDER_TARGET_IDS) {
      expect(FLOOD_LADDER_TARGETS[id].id).toBe(id);
      expect(floodLadderTargetId(floodLadderAffordance(id))).toBe(id);
    }
    expect(floodLadderTargetId("map")).toBeNull();
  });

  it("ENGINE_TARGET_IDS is unchanged and shares no id with FLOOD_LADDER_TARGET_IDS", () => {
    expect(ENGINE_TARGET_IDS).toEqual(["graph-tab", "graph-line", "thinking-box", "setup-button", "burned-region", "instructions"]);
    expect(FLOOD_LADDER_TARGET_IDS.filter((id) => (ENGINE_TARGET_IDS as readonly string[]).includes(id))).toEqual([]);
  });

  it("the standing spots are the bar controls: rain-intensity, rain-duration, starting-water-level, levees-button, time-slider", () => {
    expect(WITH_ANCHOR.map((a) => anchorOf(a)!).filter(hasStandingSpot)).toEqual(["rain-intensity", "rain-duration", "starting-water-level", "levees-button", "time-slider"]);
    for (const a of WITH_ANCHOR.map((x) => anchorOf(x)!).filter(hasStandingSpot)) expect(Object.keys(FLOOD_BAR_ANCHORS)).toContain(a);
  });
});

describe("rungs (D14)", () => {
  for (const a of WITH_ANCHOR) {
    const id = `flood-${a.id}` as (typeof FLOOD_LADDER_TARGET_IDS)[number];
    const anchor = anchorOf(a)!;
    const t = { kind: "anchor", id: anchor };
    it(`${id}: 1 look, 2 point with a ring, 3 ${hasStandingSpot(anchor) ? "walk and point with a ring" : "encourage and point with a ring"}; 0 nothing; 4 to 7 none`, () => {
      const target = FLOOD_LADDER_TARGETS[id];
      expect(realisation(target, 0, {})).toEqual([]);
      expect(realisation(target, 1, {})).toEqual([{ type: "lookAt", target: t }]);
      expect(realisation(target, 2, {})).toEqual([{ type: "pointAt", target: t }, { type: "pulse", anchor }]);
      expect(realisation(target, 3, {})).toEqual(
        hasStandingSpot(anchor)
          ? [{ type: "moveTo", target: t }, { type: "pointAt", target: t }, { type: "pulse", anchor }]
          : [{ type: "emote", name: "react-positive" }, { type: "pointAt", target: t }, { type: "pulse", anchor }],
      );
      for (const r of [4, 5, 6, 7] as LadderRung[]) expect(realisation(target, r, {}), `rung ${r}`).toBeNull();
      // Even with words offered, rungs 6 and 7 are the caller's; the flood external never offers words.
      for (const r of [1, 2, 3] as LadderRung[]) {
        for (const action of realisation(target, r, {})!) expect(ACTION_SPECS[action.type].tier, `${id} rung ${r} ${action.type}`).toBe("indicate");
      }
    });
  }
});

describe("uptake: the approved table's use rule, the student's own act only", () => {
  const cases: [string, StudentEventEntry, StudentEventEntry][] = [
    ["flood-rain-amount", ev("RainIntensityUpdated", { value: "Heavy" }), ev("StormDurationUpdated", { value: "Long" })],
    ["flood-storm-length", ev("StormDurationUpdated", { value: "Long" }), ev("RainIntensityUpdated", { value: "Heavy" })],
    ["flood-starting-water-level", ev("StartingWaterLevelUpdated", { value: "High" }), ev("StormDurationUpdated", { value: "Long" })],
    ["flood-levees", ev("LeveeAdded", { id: 1 }), ev("AddRemoveLeveeModeEnabled", {})],
    ["flood-graph", ev("SidePanelTabChanged", { value: "graph" }), ev("SidePanelTabChanged", { value: "maps" })],
    ["flood-gauge1", ev("SidePanelTabChanged", { value: "gauge1" }), ev("SidePanelTabChanged", { value: "gauge2" })],
    ["flood-gauge2", ev("SidePanelTabChanged", { value: "gauge2" }), ev("SidePanelTabChanged", { value: "gauge3" })],
    ["flood-gauge3", ev("SidePanelTabChanged", { value: "gauge3" }), ev("SidePanelTabChanged", { value: "graph" })],
    ["flood-maps", ev("MapLayerChanged", { value: "permeability" }), ev("MapLayerChanged", { value: "" })],
    ["flood-time-slider", ev("TimeSliderChanged", { value: 40 }), ev("SimulationStopped", {})],
  ];
  it("covers every target", () => {
    expect(cases.map((c) => c[0])).toEqual([...FLOOD_LADDER_TARGET_IDS]);
  });
  for (const [id, yes, no] of cases) {
    it(`${id}: ${yes.name} ${JSON.stringify(yes.data)} is uptake; not ${no.name} ${JSON.stringify(no.data)}; not when Hazbot caused it`, () => {
      const target = FLOOD_LADDER_TARGETS[id as (typeof FLOOD_LADDER_TARGET_IDS)[number]];
      expect(isUptake(target, yes)).toBe(true);
      expect(isUptake(target, no)).toBe(false);
      expect(isUptake(target, { ...yes, actor: "hazbot" })).toBe(false);
      expect(target.shows({ ...yes, actor: "hazbot" })).toBe(true);
    });
  }
});

describe("the moves table's ladder:flood-<affordance> rows (D10), kept out of MOVES and FLOOD_RULE_MOVES", () => {
  it("one row per target, named for it, on the affordance's pages, wordless, tier indicate, rule and proposal channels", () => {
    expect(FLOOD_LADDER_MOVES.map((m) => m.id)).toEqual(FLOOD_LADDER_TARGET_IDS.map((id) => `ladder:${id}`));
    for (const m of FLOOD_LADDER_MOVES) {
      const a = FLOOD_AFFORDANCES.find((x) => `ladder:flood-${x.id}` === m.id)!;
      expect(m).toMatchObject({ kind: "ladder-target", who: "hazbot", tier: "indicate", rung: 1, channels: ["rule", "proposal"], words: "none", scope: "items", reaches: [a.id], switches: [] });
      expect(m.where).toEqual([{ sim: "flooding-model", pages: a.pages }]);
      expect(m.aimsAt).toEqual(a.kind === "display" ? ["consulted"] : ["produced"]);
      // The row's actions are exactly what its target's rungs realise.
      const target = FLOOD_LADDER_TARGETS[m.id.slice("ladder:".length) as (typeof FLOOD_LADDER_TARGET_IDS)[number]];
      const realised = new Set(([1, 2, 3] as const).flatMap((r) => realisation(target, r, {})!.map((x) => x.type)));
      expect(new Set(m.actions)).toEqual(realised);
    }
  });

  it("MOVES and FLOOD_RULE_MOVES hold none of them", () => {
    const ids = FLOOD_LADDER_MOVES.map((m) => m.id);
    expect([...MOVES, ...FLOOD_RULE_MOVES].filter((m) => ids.includes(m.id))).toEqual([]);
    expect(FLOOD_RULE_MOVES.map((m) => m.id)).toEqual(["revisit-stance", "suggest-comparison", "offer-first-run"]);
  });
});
