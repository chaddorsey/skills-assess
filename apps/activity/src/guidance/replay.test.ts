// Plan 033, unit G4: every fixture, replayed through the real reader, detectors, selector and coordinator, comes to
// exactly the codes its separate expected file names. Then the three demonstrations' own claims.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { journalProblem } from "./journal";
import { renderTrace, replayFixture, type RecordedOutcomes, type ReplayFixture } from "./replay";

const DIR = new URL("../../../../fixtures/guidance/", import.meta.url);
const json = <T>(name: string): T => JSON.parse(readFileSync(new URL(name, DIR), "utf8")) as T;
const IDS = readdirSync(DIR).filter((n) => n.endsWith(".expected.json")).map((n) => n.replace(".expected.json", "")).sort();
interface Expected { steps: { label: string; code: string }[]; localAtFirstStep?: string; reservations: number }
const run = (id: string) => {
  const f = json<ReplayFixture>(`${id}.json`);
  return replayFixture(f, f.partner ? json<RecordedOutcomes>(f.partner) : null);
};

describe("every fixture resolves to exactly its expected codes", () => {
  // (Unit R1, a named edit: six fixtures were added. Was: twenty-one.)
  it("there are twenty-seven fixtures", () => expect(IDS).toHaveLength(27));

  it.each(IDS)("%s", (id) => {
    const want = json<Expected>(`${id}.expected.json`);
    const trace = run(id);
    expect(trace.steps.map((s) => ({ label: s.label, code: s.code }))).toEqual(want.steps);
    expect(trace.reservations).toBe(want.reservations);
    if (want.localAtFirstStep !== undefined) expect(trace.steps[0]!.local).toBe(want.localAtFirstStep);
    // Nothing is ever dispatched, and the journal it wrote is a valid one.
    expect(trace.dispatched).toEqual([]);
    expect(journalProblem(trace.journal)).toBeNull();
  });

  it("two replays of a fixture give identical bytes, trace and text", () => {
    for (const id of IDS) {
      expect(JSON.stringify(run(id))).toBe(JSON.stringify(run(id)));
      expect(renderTrace(run(id))).toBe(renderTrace(run(id)));
    }
  });
});

describe("Wildfire A2P3", () => {
  const last = (id: string) => run(id).steps.at(-1)!.code;
  it("the five variants resolve to five distinct reasons", () => {
    expect(last("wildfire-a2p3-base")).toBe("pick:glance-graph-tab");
    expect(last("wildfire-a2p3-inspected")).toBe("wait:already-inspected");
    expect(last("wildfire-a2p3-new-run")).toBe("cancel:new-run");
    expect(last("wildfire-a2p3-alternative")).toBe("wait:alternative-representation");
    expect(last("wildfire-a2p3-goal-uncertain")).toBe("wait:goal-uncertain");
  });
  it("no variant opens the graph: zero openGraph dispatched, and the glance's native ceiling is rung 1", async () => {
    for (const id of IDS.filter((x) => x.startsWith("wildfire-a2p3"))) expect(run(id).dispatched.filter((a) => a.type === "openGraph")).toHaveLength(0);
    const { GUIDANCE_CATALOG } = await import("./catalog");
    const glance = GUIDANCE_CATALOG.moves.moves.find((m) => m.id === "glance-graph-tab")!.realizations[0]!;
    // Named edit (the owner, 2026-12-18: "use rung 2"; was nativeCeiling 1, whose glance could not be seen).
    expect(glance).toMatchObject({ channel: "wordless", nto: null, nativeCeiling: 2 });
  });
  it("the base case says why one glance could help: the evidence, the option, a single planned reservation", () => {
    const t = run("wildfire-a2p3-base");
    expect(t.steps[0]).toMatchObject({ owner: "local", code: "pick:glance-graph-tab", evidence: { boundary: "run-end", runs: 1, graphInspected: false, goal: "causal:drought" } });
    expect(t.steps[0]!.detected[0]).toMatchObject({ rule: "inspect", confidence: "confirmed" });
    expect(t.steps[0]!.offered).toEqual(["wait=wait", "glance-graph-tab=glance-graph-tab"]);
    expect(t.steps[1]!.presentation).toContain("planned only");
    expect(t.reservations).toBe(1);
  });
  it("a cancelled glance reserves nothing and writes one withdrawal", () => {
    const t = run("wildfire-a2p3-new-run");
    expect(t.reservations).toBe(0);
    expect(t.journal.filter((r) => r.payload.type === "withdrawal")).toHaveLength(1);
    expect(t.journal.filter((r) => r.payload.type === "reservation")).toHaveLength(0);
  });
});

describe("Flood storyboard", () => {
  const last = (id: string) => run(id).steps.at(-1)!.code;
  it("citing and explaining are different opportunities; the drawer alone shows neither", () => {
    expect(run("flood-storyboard-cite").steps[0]!.detected.map((d) => d.rule)).toEqual(["cite"]);
    expect(run("flood-storyboard-synthesize").steps[0]!.detected.map((d) => d.rule)).toEqual(["synthesize"]);
    expect(last("flood-storyboard-cite")).toBe("pick:indicate-evidence-shelf");
    expect(last("flood-storyboard-synthesize")).toBe("pick:invite-frame-comparison");
    expect(last("flood-storyboard-drawer-only")).toBe("wait:drawer-only");
  });
  it("a rewritten claim, detached evidence and typing each invalidate pending advice", () => {
    expect(last("flood-storyboard-claim-revised")).toBe("cancel:claim-revised");
    expect(last("flood-storyboard-evidence-detached")).toBe("cancel:evidence-detached");
    expect(last("flood-storyboard-editing")).toBe("cancel:editing");
    for (const id of ["flood-storyboard-claim-revised", "flood-storyboard-evidence-detached", "flood-storyboard-editing"]) expect(run(id).reservations).toBe(0);
  });
  it("no journal row carries the claim's words", () => {
    for (const id of IDS.filter((x) => x.startsWith("flood-"))) expect(JSON.stringify(run(id).journal)).not.toContain("SYNTHETIC CLAIM WORDS");
  });
});

describe("policy disagreement on the same wind-and-slope evidence", () => {
  it("under an isolation goal the local selector picks; under a deliberate optimization goal it waits", () => {
    expect(run("wind-slope-isolation").steps[0]!.code).toBe("pick:identify-extra-difference");
    expect(run("wind-slope-optimization").steps[0]!.code).toBe("wait:goal-optimization");
    // The same native entries in both.
    const a = json<ReplayFixture>("wind-slope-isolation.json").entries.map((e) => ({ ...e, at: 0 }));
    const b = json<ReplayFixture>("wind-slope-optimization.json").entries.map((e) => ({ ...e, at: 0 }));
    expect(a.map((e) => [e.seq, e.kind])).toEqual(b.map((e) => [e.seq, e.kind]));
  });
  it("the partner-led route is offered the boundary the local selector would skip, with the catalog's AP-expressible moves", () => {
    const t = run("wind-slope-partner");
    expect(t.steps[0]).toMatchObject({ owner: "partner", code: "route:partner", local: "wait:goal-optimization" });
    const partner = t.journal.find((r) => r.payload.type === "decision" && r.payload.source === "partner")!.payload as unknown as { passive: boolean; offered: string[]; omitted: { id: string; reason: string }[] };
    expect(partner.passive).toBe(false);
    expect(partner.offered).toEqual(expect.arrayContaining(["wait", "glance-graph-tab", "orient-to-a-control", "tutor-conversation"]));
    expect(partner.omitted.map((x) => x.reason)).toEqual(expect.arrayContaining(["not-representable-in-ap-v1"]));
    const local = t.journal.find((r) => r.payload.type === "decision" && r.payload.source === "local")!.payload as unknown as { passive: boolean };
    expect(local.passive).toBe(true);
  });
  it("two eligible sources make exactly one reservation, and the local one is the passive comparator", () => {
    const t = run("wind-slope-two-sources");
    expect(t.steps[0]).toMatchObject({ owner: "partner", local: "pick:identify-extra-difference" });
    expect(t.reservations).toBe(1);
    expect(t.journal.filter((r) => r.payload.type === "reservation")).toHaveLength(1);
    expect(t.journal.filter((r) => r.payload.type === "decision" && !r.payload.passive)).toHaveLength(1);
  });
});

describe("the trace keeps later work apart from what a decision knew", () => {
  it("later work is listed only after every decision, and comes from beyond the last cutoff", () => {
    const f = json<ReplayFixture>("wildfire-a2p3-new-run.json");
    const shortened: ReplayFixture = { ...f, steps: f.steps.slice(0, 1) };
    const t = replayFixture(shortened);
    expect(t.later.length).toBeGreaterThan(0);
    for (const l of t.later) expect(l.seq).toBeGreaterThan(shortened.steps[0]!.throughSeq);
    const text = renderTrace(t);
    expect(text.indexOf("LATER (")).toBeGreaterThan(text.lastIndexOf("  decision      "));
    // The decision at the first cutoff is the same whether or not the later entries exist.
    const cut: ReplayFixture = { ...shortened, entries: f.entries.filter((e) => e.seq <= shortened.steps[0]!.throughSeq) };
    expect(replayFixture(cut).steps).toEqual(t.steps);
  });
});
