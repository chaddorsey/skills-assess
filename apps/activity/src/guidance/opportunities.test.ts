// Plan 033, unit G3: the neutral reading (read.ts) and local detection (opportunities.ts), on the synthetic
// investigations of fixtures.testkit.ts. The goal's named cases first.
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { FLOOD_CURRICULUM_ID as REAL_FLOOD_CURRICULUM_ID } from "../curricula/geo-flood-678";
import { FLOOD_CURRICULUM_ID, floodReading } from "./adapters/flood";
import { wildfireReading } from "./adapters/wildfire";
import { buildFixtures, type GuidanceFixture } from "./fixtures.testkit";
import { detect, enabledRules, findings, invalidation, opportunityKey, type Detection } from "./opportunities";
import { readInvestigation, type Investigation, type StatedGoal, type UiState } from "./read";

const FIX = new Map(buildFixtures().map(([f]) => [f.id, f]));
const fx = (id: string): GuidanceFixture => FIX.get(id)!;
const adapterOf = (f: GuidanceFixture) => (f.sim === "wildfire-model" ? wildfireReading : floodReading);
// The reading at a step (default: the first), with the step's own interface and goal unless overridden.
function at(f: GuidanceFixture, step = 0, over: { goal?: StatedGoal | null; ui?: UiState; entries?: readonly EvidenceEntry[]; capabilities?: GuidanceFixture["capabilities"] } = {}): Investigation {
  const s = f.steps[step]!;
  const entries = (over.entries ?? f.entries).filter((e) => e.seq <= (over.entries ? Infinity : s.throughSeq));
  const goal = over.goal === undefined ? s.goal : over.goal;
  return readInvestigation(entries, { page: f.page, adapter: adapterOf(f), ui: over.ui ?? s.ui, capabilities: over.capabilities ?? f.capabilities, ...(goal ? { goal } : {}) });
}
const of = (ds: readonly Detection[], rule: string): Detection => ds.find((d) => d.rule === rule)!;
const code = (d: Detection): string => (d.kind === "opportunity" ? `opportunity:${d.rule}` : `wait:${d.reason}`);
function deepFreeze<T>(x: T): T {
  if (x !== null && typeof x === "object" && !Object.isFrozen(x)) {
    Object.freeze(x);
    for (const v of Object.values(x)) deepFreeze(v);
  }
  return x;
}

describe("the goal's named cases", () => {
  it("a change of stated purpose alone turns isolate's opportunity into wait:goal-uncertain (and optimization into its own wait)", () => {
    const f = fx("wind-slope-isolation");
    expect(code(of(detect(at(f)), "isolate"))).toBe("opportunity:isolate");
    // The same entries, the same interface: only the purpose differs.
    expect(code(of(detect(at(f, 0, { goal: null })), "isolate"))).toBe("wait:goal-uncertain");
    expect(code(of(detect(at(f, 0, { goal: { status: "uncertain", kind: "causal", focal: "wind", revision: "goal-2" } })), "isolate"))).toBe("wait:goal-uncertain");
    expect(code(of(detect(at(f, 0, { goal: { status: "confirmed", kind: "optimization", focal: "wind", revision: "goal-2" } })), "isolate"))).toBe("wait:goal-optimization");
  });

  it("drawer contents alone give wait:drawer-only, for citing and for synthesis", () => {
    const ds = detect(at(fx("flood-storyboard-drawer-only")));
    expect(code(of(ds, "cite"))).toBe("wait:drawer-only");
    expect(code(of(ds, "synthesize"))).toBe("wait:drawer-only");
  });

  it("moving a run off a claim cancels the earlier opportunity (evidence-detached)", () => {
    const f = fx("flood-storyboard-evidence-detached");
    const earlier = findings(at(f, 0)).find((x) => x.rule === "synthesize")!;
    expect(earlier.focus).toMatch(/^story:claim-1@\d+$/);
    expect(invalidation(earlier, at(f, 0))).toBeNull();
    expect(invalidation(earlier, at(f, 1))).toBe("cancel:evidence-detached");
    // A rewritten claim, and typing, each cancel too; an unchanged story does not.
    const revised = fx("flood-storyboard-claim-revised");
    expect(invalidation(findings(at(revised, 0))[0]!, at(revised, 1))).toBe("cancel:claim-revised");
    const editing = fx("flood-storyboard-editing");
    expect(invalidation(findings(at(editing, 0))[0]!, at(editing, 1))).toBe("cancel:editing");
  });

  it("missing instrumentation gives wait:missing-evidence, never a guess", () => {
    const f = fx("wildfire-a2p3-base");
    expect(code(of(detect(at(f)), "inspect"))).toBe("opportunity:inspect");
    expect(code(of(detect(at(f, 0, { capabilities: { ...f.capabilities, graphTelemetry: false } })), "inspect"))).toBe("wait:missing-evidence");
    expect(code(of(detect(at(f, 0, { capabilities: { ...f.capabilities, graph: false } })), "inspect"))).toBe("wait:missing-evidence");
    expect(code(of(detect(at(fx("flood-storyboard-missing-frames"))), "synthesize"))).toBe("wait:missing-evidence");
    // A run whose start carries no wind is an unknown setting for a comparison.
    const ws = fx("wind-slope-isolation");
    const holed = ws.entries.map((e) => (e.kind === "student-event" && e.name === "SimulationStarted" && e.seq === ws.entries.filter((x) => x.kind === "student-event" && x.name === "SimulationStarted").at(-1)!.seq ? { ...e, data: { ...(e.data as object), wind: undefined } } : e)) as EvidenceEntry[];
    expect(code(of(detect(at(ws, 0, { entries: holed })), "isolate"))).toBe("wait:missing-evidence");
  });

  it("a rerender, a replay and a repeated save each leave the opportunity count and identity unchanged", () => {
    for (const id of ["wildfire-a2p3-base", "flood-storyboard-synthesize"]) {
      const f = fx(id);
      const keys = (inv: Investigation) => findings(inv).map((x) => opportunityKey("gen-1", "visit-1", inv.goal.revision, x));
      const base = keys(at(f));
      expect(base.length).toBeGreaterThan(0);
      // A rerender: only the interface's revision changes.
      expect(keys(at(f, 0, { ui: { ...f.steps[0]!.ui, revision: "ui-rerendered-9" } }))).toEqual(base);
      // A replay: reading the same prefix again.
      expect(keys(at(f))).toEqual(base);
      // A repeated save: another `saved` entry of a run already on the shelf (and an unrelated action entry).
      const last = f.entries.at(-1)!;
      const extra = [
        ...f.entries,
        { seq: last.seq + 1, at: last.at + 1, rung: f.page, kind: "action-dispatched", source: "rules", action: { type: "goHome" } },
        ...(f.entries.some((e) => e.kind === "saved") ? [{ ...f.entries.find((e) => e.kind === "saved")!, seq: last.seq + 2, at: last.at + 2 }] : []),
      ] as EvidenceEntry[];
      expect(keys(at(f, 0, { entries: extra }))).toEqual(base);
    }
  });

  it("detection is pure: it runs twice on a deeply frozen reading without a throw, and gives equal results", () => {
    for (const [f] of buildFixtures()) {
      for (let i = 0; i < f.steps.length; i++) {
        const inv = deepFreeze(at(f, i));
        const a = detect(inv);
        const b = detect(inv);
        expect(a).toEqual(b);
        for (const x of findings(inv)) expect(() => invalidation(deepFreeze(x), inv)).not.toThrow();
      }
    }
    // The reader is pure too: frozen entries in, equal readings out.
    const f = fx("flood-storyboard-synthesize");
    const frozen = deepFreeze(JSON.parse(JSON.stringify(f.entries)) as EvidenceEntry[]);
    expect(at(f, 0, { entries: frozen })).toEqual(at(f, 0, { entries: frozen }));
  });
});

describe("the reading", () => {
  it("Wildfire: one completed run whose zones differ only in drought; the graph not inspected; a run-end boundary", () => {
    const inv = at(fx("wildfire-a2p3-base"));
    expect(inv.runs).toHaveLength(1);
    expect(inv.runs[0]).toMatchObject({ complete: true, zones: { changed: ["drought"], unknown: [] } });
    expect(inv.runs[0]!.settings).toMatchObject({ "zone1.drought": "Mild Drought", "zone2.drought": "Medium Drought", "wind.speed": 0 });
    expect(inv.boundary.kind).toBe("run-end");
    expect(inv.graph).toEqual({ studentInspected: false, systemRevealed: false, seqs: [] });
    expect(inv.runOpen).toBe(false);
  });

  it("a graph the student had open across the run's end is an inspection; one a support opened is a reveal, not an inspection", () => {
    expect(at(fx("wildfire-a2p3-inspected")).graph.studentInspected).toBe(true);
    const f = fx("wildfire-a2p3-base");
    const last = f.entries.at(-1)!;
    const revealed = [...f.entries, { seq: last.seq + 1, at: last.at + 1, rung: "a2p3", kind: "student-event", name: "ChartTabShown", data: {}, actor: "hazbot", causeSeq: last.seq, assistance: "unaided", supportSeq: null }] as EvidenceEntry[];
    const inv = at(f, 0, { entries: revealed });
    expect(inv.graph).toMatchObject({ studentInspected: false, systemRevealed: true });
    // The opportunity stands (the student has not inspected), and says the graph was revealed by a support.
    expect(findings(inv)[0]).toMatchObject({ rule: "inspect", competing: "graph-revealed-by-support" });
  });

  it("a run in progress is open; the earlier finding is cancelled as new-run", () => {
    const f = fx("wildfire-a2p3-new-run");
    const earlier = findings(at(f, 0))[0]!;
    expect(at(f, 1).runOpen).toBe(true);
    expect(invalidation(earlier, at(f, 1))).toBe("cancel:new-run");
    expect(findings(at(f, 1))).toEqual([]);
  });

  it("Flood: claims, shelf and story frames are read without their words", () => {
    const inv = at(fx("flood-storyboard-synthesize"));
    expect(inv.claims).toEqual([{ id: "claim-1", versionSeq: 11, versions: 1, committed: true, removed: false, page: "a2p1", citedRuns: [], citedItems: [] }]);
    expect(inv.shelf.map((s) => s.startedSeq)).toEqual([3, 7]);
    expect(inv.story!.frames.map((x) => [x.kind, x.items.length])).toEqual([["claim", 2], ["run", 1], ["run", 1]]);
    expect(inv.boundary.kind).toBe("story-review");
    expect(JSON.stringify(inv)).not.toContain("SYNTHETIC CLAIM WORDS");
    expect(inv.runs.map((r) => r.settings!.rainIntensity)).toEqual(["heavy", "medium"]);
  });

  it("citing and synthesis are different opportunities on different states of the same story", () => {
    const cite = findings(at(fx("flood-storyboard-cite")));
    expect(cite.map((x) => x.rule)).toEqual(["cite"]);
    const syn = findings(at(fx("flood-storyboard-synthesize")));
    expect(syn.map((x) => x.rule)).toEqual(["synthesize"]);
    expect(syn[0]).toMatchObject({ confidence: "confirmed", shape: "reconciling-representations" });
    expect(code(of(detect(at(fx("flood-storyboard-no-claim"))), "cite"))).toBe("wait:no-claim");
  });

  it("every basis seq lies within the reading's prefix", () => {
    for (const [f] of buildFixtures()) for (let i = 0; i < f.steps.length; i++) for (const x of findings(at(f, i))) for (const s of x.basis) expect(s).toBeLessThanOrEqual(f.steps[i]!.throughSeq);
  });

  it("only the four enabled rules detect, each on its own simulation; the flood curriculum id is the real one", () => {
    expect(enabledRules("wildfire-model")).toEqual(["isolate", "inspect"]);
    expect(enabledRules("flooding-model")).toEqual(["cite", "synthesize"]);
    expect(enabledRules("lab")).toEqual([]);
    expect(FLOOD_CURRICULUM_ID).toBe(REAL_FLOOD_CURRICULUM_ID);
  });
});
