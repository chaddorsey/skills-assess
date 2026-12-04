// Plan 011, F3 addition (the owner, 2026-12-02: "yes - same rule for the
// reports"): the reporting extractor compares levees between runs by decision
// D3 (the Start list plus any levee present at the run's end), as the
// page-side difference does. Before this change it compared the Start lists
// only, so a levee placed mid-run made no difference in a report.
// SYNTHETIC two-run record (../facts-fixtures.testkit.ts).
import { describe, expect, it } from "vitest";
import { SyntheticStream, floodPageEntries } from "../facts-fixtures.testkit";
import { floodCase } from "../facts/settings";
import { floodExtractor } from "./extractor";
import { floodRecord } from "./fixtures.testkit";

const SET = { rain: "heavy", storm: 3, water: "high", period: "present" } as const;

// Run 1 with no levee; run 2 starts with none and gains one during the run.
const stream = new SyntheticStream()
  .run(SET)
  .start(SET)
  .ev("AddRemoveLeveeModeEnabled")
  .ev("LeveeAdded", { x: 0.39, y: 0.45 })
  .ev("AddRemoveLeveeModeDisabled")
  .end({ period: "present", levees: [[0.39, 0.45, 24]] })
  .restart();

describe("the extractor compares levees by D3", () => {
  const entries = floodPageEntries(stream.events, "levees-d3", "a4p5");
  const items = floodExtractor.extract(floodRecord(entries, "levees-d3", "a4p5"));
  const by = (d: string) => items.filter((i) => i.descriptor === d);

  it("the two runs' Start lists are the same (so the old, Start-only comparison saw no difference)", () => {
    const starts = entries.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted");
    expect(starts).toHaveLength(2);
    expect(floodCase((starts[0] as { data: unknown }).data)).toEqual(floodCase((starts[1] as { data: unknown }).data));
  });

  it("a levee placed mid-run is now a levee difference between the runs, not a repeat", () => {
    expect(by("ran-a-set-up")).toHaveLength(2);
    expect(by("ran-pair-differing-in-one-variable").map((i) => i.facets)).toEqual([{ differsIn: ["levees"] }]);
    expect(by("repeated-a-set-up")).toEqual([]);
  });
});
