import { describe, expect, it } from "vitest";
import { deriveFacts } from "./index";
import { replayEntries, zoneLabels } from "./replay";

// Invented runs in the replay export's shape (no student data).

describe("replay conversion", () => {
  it("zone codes become the simulation's labels", () => {
    expect(zoneLabels("Ps1")).toEqual({ terrainType: "Plains", vegetation: "Shrub", droughtLevel: "Mild Drought" });
    expect(zoneLabels("Me3")).toEqual({ terrainType: "Mountains", vegetation: "Forest With Suppression", droughtLevel: "Severe Drought" });
    expect(zoneLabels("Xz9")).toEqual({ terrainType: "?X", vegetation: "?z", droughtLevel: "?9" });
  });

  it("each run is one Start and one natural end; counts, wind and zones survive", () => {
    const es = replayEntries(
      [
        { t: 10, zones: ["Ps1", "Ps1"], sparks: [1, 0], wind: ["0", "N"] },
        { t: 40, zones: ["Ps1", "Ps2"], sparks: [1, 1], wind: ["10", "W"] },
        { t: 70, zones: ["Ps0", "Ps2"], sparks: [1, 1], wind: ["10", "W"] },
      ],
      "a2p3",
    );
    expect(es.map((e) => e.seq)).toEqual([1, 2, 3, 4, 5, 6]);
    const f = deriveFacts(es, "a2p3");
    expect(f.runs.map((r) => r.setup.codes)).toEqual([["Ps1", "Ps1"], ["Ps1", "Ps2"], ["Ps0", "Ps2"]]);
    expect(f.runs[1]!.setup.wind).toEqual({ speed: 2, direction: 270, mph: 10 });
    expect(f.codes.level2).toBe("nO+");
    expect(f.codes.level3).toBe("EC");
  });

  it("the same spark count in a zone gives the same positions, so a repeat is '='", () => {
    const run = { t: 0, zones: ["Ps1", "Ps1"], sparks: [2, 1], wind: ["0", "N"] as const };
    expect(deriveFacts(replayEntries([run, { ...run, t: 5 }], "a2p3"), "a2p3").codes.level2).toBe("n=");
  });
});
