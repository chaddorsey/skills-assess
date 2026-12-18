// Plan 033, unit S1 (docs/completion/033-S1.md): the state packet `investigation.state.v1`, built from the committed
// replay fixtures (fixtures/guidance/*.json) through the real reader and the real journal fold.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { floodReading } from "./adapters/flood";
import { wildfireReading } from "./adapters/wildfire";
import { foldHistory, type History } from "./history";
import { createMemorySink } from "./journal";
import { readInvestigation } from "./read";
import { replayFixture, type ReplayFixture } from "./replay";
import { STATE_MAX_BYTES, STATE_VERSION, investigationState, stateBytes, stateJson } from "./state";
import { boundary, closure, cut, decision, delivery, header, reservation } from "./testkit";

const DIR = new URL("../../../../fixtures/guidance/", import.meta.url);
const load = (id: string): ReplayFixture => JSON.parse(readFileSync(new URL(`${id}.json`, DIR), "utf8")) as ReplayFixture;
const ALL = readdirSync(DIR)
  .filter((n) => n.endsWith(".json") && !n.endsWith(".expected.json") && !n.endsWith(".partner.json"))
  .map((n) => n.slice(0, -5))
  .sort();

// The reading and the history a decision maker had at one step of a fixture.
function at(f: ReplayFixture, stepIndex: number, entries: readonly EvidenceEntry[] = f.entries) {
  const s = f.steps[stepIndex]!;
  const prefix = entries.filter((e) => e.seq <= s.throughSeq);
  const inv = readInvestigation(prefix, { page: f.page, adapter: f.sim === "wildfire-model" ? wildfireReading : floodReading, ui: s.ui, capabilities: f.capabilities, ...(s.goal ? { goal: s.goal } : {}) });
  const history = foldHistory(replayFixture(f).journal, prefix, cut(s.throughSeq, Number.MAX_SAFE_INTEGER, s.ui.revision));
  return { inv, history, prefix };
}
const EMPTY: History = foldHistory([], [], cut(0, 0));

describe("investigation.state.v1", () => {
  it("Wildfire a2p3 after a drought contrast: the task, the run, what differs between its zones, the graph", () => {
    const { inv, history } = at(load("wildfire-a2p3-base"), 0);
    const s = investigationState(inv, history);
    expect(s.version).toBe(STATE_VERSION);
    expect(s.task).toEqual({ simulation: "wildfire-model", page: "a2p3", goal: { confirmed: true, kind: "causal", factor: "drought" } });
    expect(s.moment).toBe("run-end");
    expect(s.runs).toHaveLength(1);
    expect(s.runs[0]!.n).toBe(1);
    expect(s.runs[0]!.zonesDiffer).toEqual(["drought"]);
    expect(s.runs[0]!.changedSincePrevious).toBeNull();
    expect(s.runs[0]!.settings).toMatchObject({ "zone1.drought": expect.anything(), "zone2.drought": expect.anything() });
    expect(s.graph).toEqual({ available: true, lookedAtSinceLatestRun: "nobody" });
    expect(s.runInProgress).toBe(false);
    expect(s.claims).toEqual([]);
    expect(s.storyboard).toBeNull();
    // What this page cannot read is said, by code.
    expect(s.unknown).toEqual(expect.arrayContaining(["claims", "saved-runs", "storyboard"]));
  });

  it("Wildfire: a graph the student kept open across the run's end is the student's look; a second run names what changed", () => {
    const inspected = at(load("wildfire-a2p3-inspected"), 0);
    expect(investigationState(inspected.inv, inspected.history).graph.lookedAtSinceLatestRun).toBe("student");
    const two = at(load("wind-slope-isolation"), 0);
    const s = investigationState(two.inv, two.history);
    expect(s.runs.map((r) => r.n)).toEqual([1, 2]);
    expect(s.runs[1]!.changedSincePrevious).toEqual(expect.arrayContaining(["wind.speed", "zone1.terrain", "zone2.terrain"]));
    expect(s.runs[1]!.zonesDiffer).toEqual([]);
  });

  it("Flood with a storyboard: the claim by id and version, the frames in order, the shelf, and no graph signal", () => {
    const { inv, history } = at(load("flood-storyboard-synthesize"), 0);
    const s = investigationState(inv, history);
    expect(s.task).toEqual({ simulation: "flooding-model", page: "a2p1", goal: { confirmed: false, kind: null, factor: null } });
    expect(s.moment).toBe("story-review");
    expect(s.runs.map((r) => [r.n, r.settings?.rainIntensity, r.saved])).toEqual([[1, "heavy", "s1"], [2, "medium", "s2"]]);
    expect(s.runs[1]!.changedSincePrevious).toEqual(["rainIntensity"]);
    expect(s.runs[0]!.zonesDiffer).toBeNull();
    expect(s.claims).toEqual([{ id: "claim-1", version: 1, committed: true, citesRuns: [], citesSaved: [] }]);
    expect(s.storyboard!.frames).toEqual([
      { id: "f1", kind: "claim", claim: "claim-1", saved: ["s1", "s2"] },
      { id: "f2", kind: "run", claim: null, saved: ["s1"] },
      { id: "f3", kind: "run", claim: null, saved: ["s2"] },
    ]);
    expect(s.storyboard!.drawer).toEqual([]);
    expect(s.saved).toEqual([{ id: "s1", run: 1 }, { id: "s2", run: 2 }]);
    expect(s.graph).toEqual({ available: false, lookedAtSinceLatestRun: "unknown" });
    expect(s.unknown).toContain("graph-telemetry");
    // No native saved-item id (it holds a session id) is in the packet.
    expect(stateJson(s)).not.toContain("synthetic-g033");
  });

  it("Flood: what is still in the drawer; and, before any storyboard exists, a claim with the storyboard said to be not started", () => {
    const drawer = at(load("flood-storyboard-drawer-only"), 0);
    const d = investigationState(drawer.inv, drawer.history);
    expect(d.storyboard).toEqual({ frames: [], drawer: [{ kind: "run", ref: "s1" }, { kind: "run", ref: "s2" }, { kind: "claim", ref: "claim-1" }] });
    // The same record cut at the claim's commit: no storyboard entry is in the prefix yet.
    const f = load("flood-storyboard-cite");
    const claimSeq = f.entries.find((e) => e.kind === "thinking")!.seq;
    const before = at({ ...f, steps: [{ ...f.steps[0]!, throughSeq: claimSeq }] }, 0);
    const s = investigationState(before.inv, foldHistory([], before.prefix, cut(claimSeq, 0)));
    expect(s.moment).toBe("claim-commit");
    expect(s.storyboard).toBeNull();
    expect(s.unknown).toContain("storyboard-not-started");
    expect(s.claims).toEqual([{ id: "claim-1", version: 1, committed: true, citesRuns: [], citesSaved: [] }]);
  });

  it("prior help this visit: what was shown, by whom, how it ended", () => {
    const { inv, prefix } = at(load("wildfire-a2p3-base"), 0);
    const end = prefix.at(-1)!.seq;
    const sink = createMemorySink(header());
    for (const d of [boundary(end, 0), decision(end, 1, "pick:glance-graph-tab"), reservation(end), delivery(end, "ep-1"), closure(end, "ep-1", "expired")]) sink.append(d);
    sink.append({ ...boundary(end, 5, "opp-2"), eventId: "b-2" });
    sink.append({ atSeq: end, elapsedMs: 0, eventId: "v-2", opportunityId: "opp-2", episodeId: "ep-2", payload: { type: "delivery", realization: "ask-owl-q-w-a2p3-difference", presenter: "sibling", target: "owl-card", render: "unknown", step: null, nativeSeq: null } });
    const s = investigationState(inv, foldHistory(sink.rows(), prefix, cut(end, Number.MAX_SAFE_INTEGER)));
    expect(s.priorHelp).toEqual([
      { shown: "glance-graph-tab", by: "hazbot", ended: "expired" },
      { shown: "ask-owl-q-w-a2p3-difference", by: "owl", ended: "still-open" },
    ]);
  });

  it("a canary in a claim's text and in an owl response is absent; with claimText the claim's words are there and the owl response still is not", () => {
    const CLAIM = "CANARY-CLAIM-7f3a the heavy storm flooded more";
    const OWL = "CANARY-OWL-91bc because it rained harder";
    const f = load("flood-storyboard-synthesize");
    const through = f.steps[0]!.throughSeq;
    const entries = f.entries.map((e) => (e.kind === "thinking" ? ({ ...e, text: CLAIM } as EvidenceEntry) : e));
    // An owl question and the student's written response to it, inside the cutoff.
    const asked = { ...entries.at(-1)!, seq: through + 1, kind: "action-dispatched", source: "rules", action: { type: "owlAsk", presenter: "sibling", text: "A SYNTHETIC QUESTION" } } as unknown as EvidenceEntry;
    const answer = { seq: through + 2, at: entries.at(-1)!.at + 2000, rung: "a2p1", kind: "owl-response", actor: "student", askedSeq: through + 1, question: "A SYNTHETIC QUESTION", text: OWL } as unknown as EvidenceEntry;
    const withOwl = [...entries.filter((e) => e.seq <= through), asked, answer];
    const fx: ReplayFixture = { ...f, entries: withOwl, steps: [{ ...f.steps[0]!, throughSeq: through + 2 }] };
    const { inv, prefix } = at(fx, 0, withOwl);
    expect(JSON.stringify(prefix)).toContain(CLAIM);
    expect(JSON.stringify(prefix)).toContain(OWL);
    const history = foldHistory([], prefix, cut(through + 2, 0));
    const plain = stateJson(investigationState(inv, history));
    expect(plain).not.toContain("CANARY");
    expect(plain).not.toContain("SYNTHETIC QUESTION");
    const opted = investigationState(inv, history, { claimText: true, entries: prefix });
    expect(opted.claims[0]!.text).toBe(CLAIM);
    expect(stateJson(opted)).toContain(CLAIM);
    expect(stateJson(opted)).not.toContain("CANARY-OWL");
    expect(stateJson(opted)).not.toContain("SYNTHETIC QUESTION");
    // The opt-in without the record gives no words, and says so.
    const noRecord = investigationState(inv, history, { claimText: true });
    expect(stateJson(noRecord)).not.toContain("CANARY");
    expect(noRecord.unknown).toContain("claim-text-asked-for-without-the-record");
  });

  it.each(ALL)("%s: every step's packet is at most 6,000 UTF-8 bytes, and two builds are byte-identical", (id) => {
    const f = load(id);
    expect(f.steps.length).toBeGreaterThan(0);
    f.steps.forEach((_, i) => {
      const a = at(f, i);
      const b = at(f, i);
      const one = stateJson(investigationState(a.inv, a.history));
      expect(stateBytes(investigationState(a.inv, a.history))).toBeLessThanOrEqual(STATE_MAX_BYTES);
      expect(stateJson(investigationState(b.inv, b.history))).toBe(one);
      expect(JSON.parse(one).version).toBe(STATE_VERSION);
    });
  });

  it("the committed fixtures are all covered (at least one Wildfire and two Flood)", () => {
    expect(ALL.filter((n) => n.startsWith("wildfire-") || n.startsWith("wind-")).length).toBeGreaterThanOrEqual(1);
    expect(ALL.filter((n) => n.startsWith("flood-")).length).toBeGreaterThanOrEqual(2);
  });

  it("a long investigation stays under the limit: the oldest runs are left out, and the packet says how many", () => {
    const f = load("wind-slope-isolation");
    const { inv } = at(f, 0);
    const many = Array.from({ length: 60 }, (_, i) => ({ ...inv.runs[i % 2]!, n: i + 1, startedSeq: 1000 + i * 2, endedSeq: 1001 + i * 2 }));
    const s = investigationState({ ...inv, runs: many }, EMPTY);
    expect(stateBytes(s)).toBeLessThanOrEqual(STATE_MAX_BYTES);
    expect(s.runs.at(-1)!.n).toBe(60);
    expect(s.unknown.some((u) => u.startsWith("earlier-runs-left-out-"))).toBe(true);
  });
});

// `HAZBOT_STATE_SIZES=<file> npx vitest run src/guidance/state.test.ts` writes each fixture's largest packet to that
// file, for the completion note (numbers there come from this, never from a hand count).
describe.runIf(typeof process.env.HAZBOT_STATE_SIZES === "string" && process.env.HAZBOT_STATE_SIZES !== "")("sizes", () => {
  it("writes the largest packet of every fixture", () => {
    const rows = ALL.map((id) => {
      const f = load(id);
      return `${id}\t${Math.max(...f.steps.map((_, i) => { const a = at(f, i); return stateBytes(investigationState(a.inv, a.history)); }))}`;
    });
    writeFileSync(process.env.HAZBOT_STATE_SIZES!, `${rows.join("\n")}\nMAX\t${Math.max(...rows.map((r) => Number(r.split("\t")[1])))}\n`);
  });
});
