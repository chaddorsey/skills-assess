// Plan 011, unit F3: the rules of deriveFloodFacts, one at a time, on small
// SYNTHETIC records (../facts-fixtures.testkit.ts).
import type { EvidenceEntry, FloodFacts, StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { SyntheticStream, floodPageEntries } from "../facts-fixtures.testkit";
import { floodRunLifecycle } from "../run-lifecycle";
import { deriveFloodFacts } from "./fold";

const facts = (s: SyntheticStream, page = "a2p1"): FloodFacts => deriveFloodFacts(floodPageEntries(s.events, "unit", page), page);

describe("runs", () => {
  it("an abandoned run does not count as the previous run", () => {
    const f = facts(
      new SyntheticStream()
        .run({ rain: "medium" })
        .start({ rain: "light" })
        .ev("SimulationEnded", { reason: "SimulationRestarted", outcome: {} })
        .restart()
        .run({ rain: "medium" }),
    );
    expect(f.runs).toHaveLength(2);
    expect(f.abandoned).toHaveLength(1);
    expect(f.abandoned[0]!.settings["rain-amount"]).toBe("light");
    expect(f.runs[1]!.differsFromPrevious).toEqual([]);
    expect(f.runs[1]!.repeatOfPrevious).toBe(true);
    expect(f.runs[1]!.identicalInARow).toBe(2);
  });

  it("an open run is in progress, not a run, and has the settings at its Start", () => {
    const f = facts(new SyntheticStream().run().start({ rain: "heavy", storm: 3 }));
    expect(f.runs).toHaveLength(1);
    expect(f.inProgress).toEqual({
      startedSeq: f.runs[0]!.endedSeq + 2,
      settings: { "rain-amount": "heavy", "storm-length": 3, "starting-water-level": "medium", "time-period": "past", levees: [] },
    });
  });

  it("a restart after a natural end lets the next Start open a new run; a Start after a natural end without one does not", () => {
    const withRestart = facts(new SyntheticStream().start().end().restart().start({ rain: "heavy" }).end());
    expect(withRestart.runs.map((r) => r.settings["rain-amount"])).toEqual(["medium", "heavy"]);
    const without = facts(new SyntheticStream().start().end().start({ rain: "heavy" }).end());
    expect(without.runs).toHaveLength(1);
    expect(without.inProgress).toBeNull();
    expect(without.abandoned).toEqual([]);
  });

  it("a pause and resume is one run", () => {
    const f = facts(new SyntheticStream().start().ev("SimulationStopped", { outcome: {} }).start().end());
    expect(f.runs).toHaveLength(1);
  });

  it("reads only the page's own entries", () => {
    const entries = floodPageEntries(new SyntheticStream().run({ rain: "heavy" }).events, "unit", "a2p1");
    let t = 1796099990000;
    const r = createRecord({ store: createMemoryStore([...entries], "flooding-model"), now: () => ++t, sessionId: "unit", runLifecycle: floodRunLifecycle });
    r.setRung("a2p6");
    for (const e of new SyntheticStream().run({ rain: "light" }).run({ rain: "light" }).events) r.appendStreamEvent(e);
    const all = [...r.entries()];
    expect(deriveFloodFacts(all, "a2p1").runs.map((x) => x.settings["rain-amount"])).toEqual(["heavy"]);
    expect(deriveFloodFacts(all, "a2p6").runs.map((x) => x.settings["rain-amount"])).toEqual(["light", "light"]);
  });

  it("the outcome is the state at the end only, and says the time course is not in the record", () => {
    const f = facts(new SyntheticStream().start().end({ acres: 12.5 }));
    expect(f.runs[0]!.outcome.floodAreaAcresAtEnd).toBe(12.5);
    expect(f.runs[0]!.outcome.endedAtDay).toBe(14);
    expect(f.runs[0]!.outcome.timeCourse.inRecord).toBe(false);
    expect(Object.keys(f.runs[0]!.outcome).sort()).toEqual(["endedAtDay", "floodAreaAcresAtEnd", "gauges", "timeCourse"]);
    expect(f.notObservable.map((n) => n.what)).toContain("time-course");
  });

  it("no completed run: empty lists, never a zero standing for 'not observed'", () => {
    const f = facts(new SyntheticStream().ev("SimulationMouseEnter", { percentX: 1 }));
    expect(f.runs).toEqual([]);
    expect(f.abandoned).toEqual([]);
    expect(f.inProgress).toBeNull();
    expect(f.consulted).toEqual([]);
    expect(f.coverage.settings.map((s) => ("used" in s ? s.used : "usedDays" in s ? s.usedDays : s.countsUsed))).toEqual([[], [], [], [], []]);
    expect(f.coverage.prescribed).toEqual({ settings: ["starting-water-level"], runs: [], runsAt: [], runsUnknown: [] });
  });
});

describe("coverage", () => {
  it("picture pages (a3p4, a5p4) say the comparison target is outside the record (D7)", () => {
    for (const page of ["a3p4", "a5p4"]) {
      const c = facts(new SyntheticStream().run({ rain: "heavy", storm: 3, water: "high", period: "present" }), page).coverage.comparison;
      expect(c).toMatchObject({ with: "a-given-picture", inRecord: false });
    }
    expect(facts(new SyntheticStream().run(), "a2p1").coverage.comparison).toEqual({ with: "runs" });
  });

  it("a page not in the table: no row-based field is guessed", () => {
    const f = facts(new SyntheticStream().run(), "not-a-flood-page");
    expect(f.pageId).toBeNull();
    expect(f.runs).toHaveLength(1);
    expect(f.coverage.pageInTable).toBe(false);
    expect(f.coverage.prescribed).toBeNull();
    expect(f.coverage.comparison).toBeNull();
    expect(f.coverage.settings[0]).toEqual({ setting: "rain-amount", isTarget: false, used: ["medium"], offered: null });
  });

  // Plan 011, F7: until F6 measured Very Long (4 days), a5p2's very long had
  // no days and 1 day was "unknown" here (prescribedDays [3, null]). Now every
  // word's days are established, and 1 day is a known mismatch on a5p2 too.
  it("prescribed: a storm length that matches none of the named words' days is false (a5p2: long 3 and very long 4, measured)", () => {
    const f = facts(new SyntheticStream().run({ rain: "heavy", storm: 1, water: "high", period: "present" }), "a5p2");
    const storm = f.coverage.prescribed!.runs[0]!.bySetting.find((b) => b.setting === "storm-length")!;
    expect(storm).toEqual({ setting: "storm-length", prescribedValues: ["long", "very long"], prescribedDays: [3, 4], ran: 1, at: false });
    expect(f.coverage.prescribed!.runs[0]!.at).toBe(false);
    // On a1p7 every named word's days are known: 1 day is a known mismatch.
    const g = facts(new SyntheticStream().run({ rain: "heavy", storm: 1, water: "medium" }), "a1p7");
    expect(g.coverage.prescribed!.runs[0]!.bySetting.find((b) => b.setting === "storm-length")!.at).toBe(false);
  });

  it("prescribed: a value missing from the run's set-up is 'unknown'", () => {
    const s = new SyntheticStream().ev("SimulationStarted", { stormDuration: 2, simulationLength: 14, activeTimePeriod: "past", levees: [] }).end();
    const f = facts(s, "a2p1");
    expect(f.coverage.prescribed!.runs[0]!.bySetting).toEqual([{ setting: "starting-water-level", prescribedValues: ["medium"], ran: null, at: "unknown" }]);
  });

  it("prescribed: a5p5's 10 levees are compared with the number of levees in the run's set", () => {
    const ten = Array.from({ length: 10 }, (_, i) => [i / 10, 0.5, i] as const);
    const f = facts(
      new SyntheticStream().run({ rain: "extreme", storm: 3, water: "medium", period: "future", levees: ten }).run({ rain: "extreme", storm: 3, water: "medium", period: "future" }),
      "a5p5",
    );
    expect(f.coverage.prescribed!.runs.map((r) => r.at)).toEqual([true, false]);
    expect(f.coverage.prescribed!.runs[0]!.bySetting[3]).toEqual({ setting: "levees", prescribedValues: [], prescribedLeveeCount: 10, ran: 10, at: true });
  });

  it("one setting changed carries its direction; two or more are listed by setting", () => {
    const f = facts(new SyntheticStream().run({ water: "high" }).run({ water: "low" }).run({ water: "low", rain: "light", storm: 3 }));
    expect(f.coverage.oneSettingChanged).toEqual([{ run: 2, change: { setting: "starting-water-level", from: "high", to: "low", direction: "less" } }]);
    expect(f.coverage.severalSettingsChanged).toEqual([{ run: 3, settings: ["rain-amount", "storm-length"] }]);
  });
});

describe("displays consulted", () => {
  // A record in which our own action caused a SidePanelTabChanged: the record
  // stamps it actor "hazbot" from an expected echo (evidence/record.ts).
  function withEcho(stream: readonly StreamEvent[], echoAt: number): EvidenceEntry[] {
    let t = 1796084130000;
    const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "unit", runLifecycle: floodRunLifecycle });
    const rung = r.setRung("a2p6");
    stream.forEach((e, i) => {
      if (i === echoAt) r.expectEcho(e.name, rung.seq, 60_000);
      r.appendStreamEvent(e);
    });
    return [...r.entries()];
  }

  it("an event our own action caused does not count; the student's later one does", () => {
    const s = new SyntheticStream().run().tab("graph").tab("maps").tab("graph");
    const entries = withEcho(s.events, 3);
    const tabs = entries.filter((e) => e.kind === "student-event" && e.name === "SidePanelTabChanged");
    expect(tabs.map((e) => (e as { actor: string }).actor)).toEqual(["hazbot", "student", "student"]);
    const f = deriveFloodFacts(entries, "a2p6");
    expect(f.consulted).toEqual([{ kind: "graph-tab", which: null, firstSeq: tabs[2]!.seq, seqs: [tabs[2]!.seq], followsRun: 1, whileRunOpenFromSeq: null }]);
  });

  it("a tab our action opened is still the current tab: the student re-selecting it is not an opening", () => {
    // Real flood logs a tab change only when the tab changes; this checks the rule the extractor also keeps.
    const entries = withEcho(new SyntheticStream().tab("gauge1").tab("gauge1").events, 0);
    expect(deriveFloodFacts(entries, "a2p6").consulted).toEqual([]);
  });

  it("before any run: followsRun is null; during a run: the run's start seq", () => {
    const f = facts(new SyntheticStream().tab("graph").start().ev("TimeSliderChanged", { day: 2 }).end(), "a2p6");
    expect(f.consulted.map((c) => [c.kind, c.followsRun, c.whileRunOpenFromSeq])).toEqual([
      ["graph-tab", null, null],
      ["time-slider", null, f.runs[0]!.startedSeq],
    ]);
  });

  it("a pause counts only while a run is open", () => {
    const f = facts(new SyntheticStream().ev("SimulationStopped", { outcome: {} }).start().ev("SimulationStopped", { outcome: {} }).start().end().ev("SimulationStopped", { outcome: {} }));
    expect(f.consulted.map((c) => [c.kind, c.seqs.length])).toEqual([["pause-mid-run", 1]]);
  });

  it("each map layer, the places and points-of-interest layers and levee mode are separate facts; 'maps' is not a display consulted", () => {
    const f = facts(
      new SyntheticStream()
        .tab("maps")
        .ev("MapLayerChanged", { value: "permeability" })
        .ev("MapLayerChanged", { value: "street" })
        .ev("MapLayerChanged", { value: "permeability" })
        .ev("PlacesLayerShow")
        .ev("POILayerShown")
        .ev("AddRemoveLeveeModeEnabled"),
      "a4p5",
    );
    expect(f.consulted.map((c) => [c.kind, c.which, c.seqs.length])).toEqual([
      ["map-layer", "permeability", 2],
      ["map-layer", "street", 1],
      ["places-layer", null, 1],
      ["points-of-interest-layer", null, 1],
      ["levee-mode", null, 1],
    ]);
  });
});
