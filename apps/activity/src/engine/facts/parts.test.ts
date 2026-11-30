import type { ElicitationEntry, StudentEventEntry, SupportEntry, UptakeEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { endPayload, RESULTS } from "../../../../../fixtures/wildfire-model/engine/generate";
import { readOutcome } from "./outcome";
import { elicitationFacts, supportFacts } from "./supports";
import { foldView, graphAfter } from "./view";

// Focused tests of the outcome, view and support folds.

describe("readOutcome", () => {
  it("copies the simulation's outcome and names the zone that burned more and faster", () => {
    const o = readOutcome(endPayload([RESULTS.FLAT_1, RESULTS.MEDIUM], "ByItself", [{ name: "Sunrise", burned: true }, { name: "Skyview", burned: false }]))!;
    expect(o.reason).toBe("ByItself");
    expect(o.zones[1]).toEqual({
      zoneIndex: 1,
      burnedAcres: 21430.5,
      burnPercentage: 19.2875,
      burnRates: RESULTS.MEDIUM.rates,
      maxBurnRate: 0.2618,
      timeOfMaxBurnRate: 5,
    });
    expect(o.durationHours).toBe(6.7083);
    expect([o.mostBurnedZone, o.fastestZone]).toEqual([1, 1]);
    expect([o.towns, o.townsBurned]).toEqual([2, ["Sunrise"]]);
  });

  it("a tie names no zone; the captured real payload reads", () => {
    const tie = readOutcome(endPayload([RESULTS.NONE, RESULTS.NONE]))!;
    expect([tie.mostBurnedZone, tie.fastestZone]).toEqual([null, null]);
    const real = readOutcome({
      reason: "ByItself",
      outcome: { durationMinutes: 5447.53, durationHours: 90.7922, zones: [{ zoneIndex: 0, burnPercentage: 10.0826, burnedAcres: 11202.9385, burnRates: [0.0114], maxBurnRate: 0.6261, timeOfMaxBurnRate: 69 }, { zoneIndex: 1, burnPercentage: 0, burnedAcres: 0, burnRates: [0], maxBurnRate: 0, timeOfMaxBurnRate: 0 }], towns: [] },
    })!;
    expect([real.mostBurnedZone, real.fastestZone, real.durationMinutes]).toEqual([0, 0, 5447.53]);
  });

  it("no outcome object: null", () => {
    expect(readOutcome({ reason: "ByItself" })).toBeNull();
    expect(readOutcome(undefined)).toBeNull();
  });
});

let seq = 0;
const ev = (name: string, data?: unknown, actor: StudentEventEntry["actor"] = "student"): StudentEventEntry => ({
  seq: ++seq,
  at: 0,
  rung: "a2p3",
  kind: "student-event",
  name,
  data,
  actor,
  causeSeq: actor === "hazbot" ? 1 : null,
  assistance: "unaided",
  supportSeq: null,
});

describe("foldView", () => {
  it("graph: who showed it first, who showed it after, open at the end; show-all toggles", () => {
    seq = 10;
    const v = foldView([
      ev("ChartTabShown", undefined, "hazbot"),
      ev("GraphDataRangeToggled", { showAll: true }),
      ev("ChartTabHidden"),
      ev("ChartTabShown"),
    ]);
    expect(v.facts.graph).toEqual({
      first: { seen: true, firstBy: "hazbot", firstSeq: 11 },
      firstByStudentSeq: 14,
      shownBy: { student: 1, hazbot: 1, activity: 0 },
      hidden: 1,
      open: true,
      openedBy: "student",
      showAllData: true,
      showAllToggles: 1,
    });
    expect(v.graphIntervals).toEqual([
      { shownSeq: 11, by: "hazbot", hiddenSeq: 13 },
      { shownSeq: 14, by: "student", hiddenSeq: null },
    ]);
  });

  it("vegetation key; a hide with nothing shown changes nothing open", () => {
    seq = 0;
    const v = foldView([ev("VegetationKeyHidden"), ev("VegetationKeyShown"), ev("VegetationKeyHidden")]);
    expect(v.facts.vegetationKey).toMatchObject({ first: { seen: true, firstBy: "student", firstSeq: 2 }, hidden: 2, open: false, openedBy: null });
  });

  it("setup: a click on the open button is not another opening; save and cancel close it", () => {
    seq = 0;
    const v = foldView([
      ev("TerrainPanelButtonClicked"),
      ev("TerrainPanelButtonClicked"),
      ev("TerrainPanelClosed", { reason: "cancel", changed: true, panel: "wind", reachedWind: true }),
      ev("TerrainPanelButtonClicked"),
      ev("TerrainPanelSettingsSaved"),
      ev("TerrainPanelButtonClicked"),
    ]);
    expect(v.facts.setup).toEqual({ opened: 3, saved: 1, cancelled: 1, cancelledWithChanges: 1, open: true });
  });

  it("speed: consecutive SpeedChanged events are one gesture; the label is what was seen", () => {
    seq = 0;
    const v = foldView([
      ev("SpeedChanged", { previousMultiplier: 1, multiplier: 2, label: "1.5x" }),
      ev("SpeedChanged", { previousMultiplier: 2, multiplier: 4, label: "2x" }),
      ev("SimulationMouseEnter", {}),
      ev("SpeedChanged", { previousMultiplier: 4, multiplier: 0.25, label: "0.5x" }),
    ]);
    expect(v.facts.speed).toEqual({ changes: 2, label: "0.5x", multiplier: 0.25 });
  });

  it("camera: not available, always null", () => {
    expect(foldView([]).facts.camera).toBeNull();
  });
});

describe("graphAfter", () => {
  const intervals = [
    { shownSeq: 5, by: "student" as const, hiddenSeq: 8 },
    { shownSeq: 20, by: "hazbot" as const, hiddenSeq: null },
  ];
  it("open when the run ended", () => expect(graphAfter(intervals, 7, null)).toEqual({ seen: true, firstBy: "student", firstSeq: 5 }));
  it("shown before the next run", () => expect(graphAfter(intervals, 10, 25)).toEqual({ seen: true, firstBy: "hazbot", firstSeq: 20 }));
  it("not shown before the next run", () => expect(graphAfter(intervals, 10, 15)).toEqual({ seen: false, firstBy: null, firstSeq: null }));
});

describe("supports and elicitations", () => {
  const sup = (s: number, ladderRung: SupportEntry["ladderRung"]): SupportEntry => ({ seq: s, at: 0, rung: "a2p3", kind: "support", intent: "notice", target: "graph-tab", ladderRung, source: "rules" });
  const up = (s: number, supportSeq: number, outcome: UptakeEntry["outcome"]): UptakeEntry => ({ seq: s, at: 0, rung: "a2p3", kind: "uptake", supportSeq, outcome });

  it("each support with how it ended; open ones have null", () => {
    expect(supportFacts([sup(3, 1), sup(5, 2)], [up(4, 3, "timed-out")])).toEqual([
      { supportSeq: 3, intent: "notice", target: "graph-tab", ladderRung: 1, source: "rules", outcome: "timed-out", uptakeSeq: 4 },
      { supportSeq: 5, intent: "notice", target: "graph-tab", ladderRung: 2, source: "rules", outcome: null, uptakeSeq: null },
    ]);
  });

  it("an elicitation is asked, then answered; an unanswered one has answeredSeq null", () => {
    const el = (s: number, questionId: string, answered: boolean): ElicitationEntry => ({
      seq: s,
      at: 0,
      rung: "a2p3",
      kind: "elicitation",
      questionId,
      format: "short-question",
      question: "?",
      response: answered ? { choice: null, text: "x" } : null,
      assistance: "prompted-neutral",
      supportSeq: 2,
    });
    expect(elicitationFacts([el(3, "a", false), el(4, "b", false), el(5, "a", true)])).toEqual([
      { questionId: "a", askedSeq: 3, answeredSeq: 5, supportSeq: 2 },
      { questionId: "b", askedSeq: 4, answeredSeq: null, supportSeq: 2 },
    ]);
  });
});
