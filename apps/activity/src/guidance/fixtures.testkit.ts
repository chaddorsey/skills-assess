// Plan 033, units G3 and G4: the synthetic investigations under fixtures/guidance/. Test-only: no product module
// imports this file. Every fixture is INVENTED here: invented ids, invented words, no field data. Wildfire records are
// written by the real record through the repository's fixture `Session` (fixtures/wildfire-model/engine/generate.ts);
// Flood records are plain entries in the shapes the record writes (the model is
// fixtures/storyboard/flood-a2p1-storyboard.jsonl).
//
// A fixture is what a decision maker may see: the native entries, and STEPS. Each step is a cutoff with the interface
// and the stated goal as they stood then; `phase` says whether the coordinator decides there or rechecks, just before
// an effect, a decision it already made. What each step should come to is NOT in the fixture: it is in the separate
// `<id>.expected.json` (EXPECTED below), so no decision maker is ever handed the answer.
//
// `HAZBOT_WRITE_FIXTURES=1 npx vitest run src/guidance/fixtures.test.ts` rewrites the files; without it the test
// fails when a committed file is not what this builds.
import type { EvidenceEntry } from "@hazbot/contracts";
import { DEFAULT_ZONE, MOUNTAIN_ZONE, RESULTS, Session, SPARK_A, SPARK_B, endPayload, startPayload, type Zone } from "../../../../fixtures/wildfire-model/engine/generate";
import type { Capabilities, StatedGoal, UiState } from "./read";
import { UI_AT_REST } from "./read";

export interface FixtureStep {
  readonly label: string;
  readonly throughSeq: number;
  readonly phase: "decide" | "recheck";
  readonly ui: UiState;
  readonly goal: StatedGoal | null;
}
export interface GuidanceFixture {
  readonly id: string;
  readonly synthetic: true;
  readonly about: string;
  readonly sim: "wildfire-model" | "flooding-model";
  readonly page: string;
  // The guidance mode the scenario is replayed under (guidance/mode.ts), and a recorded partner file when it has one.
  readonly mode: "shadow" | "local" | "partner" | "collaborative";
  readonly partner: string | null;
  readonly capabilities: Capabilities;
  readonly steps: readonly FixtureStep[];
  readonly entries: readonly EvidenceEntry[];
  // Unit R1: draft questions may be asked in this scenario (the reviewer build). Absent on every earlier fixture.
  readonly drafts?: true;
}
export interface FixtureExpected {
  readonly id: string;
  // One per step, in order: the decision code the owner of the step's decision comes to.
  readonly steps: readonly { readonly label: string; readonly code: string }[];
  // The local selector's own code at the first step, when another owner decides (the passive comparison).
  readonly localAtFirstStep?: string;
  // How many reservations the coordinator makes over the whole fixture.
  readonly reservations: number;
}

const MEDIUM_ZONE: Zone = ["Plains", "Shrub", "Medium Drought"];
const SPARKS = [SPARK_A, SPARK_B];
const WF_CAPS: Capabilities = { graph: true, graphTelemetry: true, claims: false, savedRuns: false, storyboard: false };
const FLOOD_CAPS: Capabilities = { graph: false, graphTelemetry: false, claims: true, savedRuns: true, storyboard: true };
const DROUGHT: StatedGoal = { status: "confirmed", kind: "causal", focal: "drought", revision: "goal-1" };
const WIND: StatedGoal = { status: "confirmed", kind: "causal", focal: "wind", revision: "goal-1" };
const WIND_OPTIMIZE: StatedGoal = { status: "confirmed", kind: "optimization", focal: "wind", revision: "goal-1" };
const ui = (over: Partial<UiState> = {}): UiState => ({ ...UI_AT_REST, ...over });
const plain = (entries: readonly EvidenceEntry[]): EvidenceEntry[] => JSON.parse(JSON.stringify(entries)) as EvidenceEntry[];
const lastSeq = (entries: readonly EvidenceEntry[]): number => entries.at(-1)!.seq;

// ---- Wildfire A2P3: a drought comparison between two zones of one run ----------------------------------------------------
function droughtRun(name: string, before: (s: Session) => void = () => {}): Session {
  const s = new Session(`guidance-${name}`, "a2p3");
  s.sparks(SPARKS);
  s.ev("SimulationStarted", startOf({ zones: [DEFAULT_ZONE, MEDIUM_ZONE] }));
  before(s);
  s.ev("SimulationEnded", endOf());
  return s;
}
// The start and end payloads the fixture Session's `run` would write, split so something can happen during the run.
const startOf = (o: { zones: readonly Zone[]; mph?: number }) => startPayload({ zones: o.zones, sparks: SPARKS, ...(o.mph !== undefined ? { mph: o.mph } : {}) });
const endOf = () => endPayload([RESULTS.FLAT_1, RESULTS.MEDIUM]);

function wildfire(id: string, about: string, s: Session, steps: readonly (Omit<FixtureStep, "ui" | "goal"> & { ui?: UiState; goal?: StatedGoal | null })[], mode: GuidanceFixture["mode"] = "local", partner: string | null = null): GuidanceFixture {
  return { id, synthetic: true, about, sim: "wildfire-model", page: "a2p3", mode, partner, capabilities: WF_CAPS, steps: steps.map((x) => ({ label: x.label, throughSeq: x.throughSeq, phase: x.phase, ui: x.ui ?? ui(), goal: x.goal === undefined ? DROUGHT : x.goal })), entries: plain(s.entries()) };
}

function wildfireFixtures(): [GuidanceFixture, FixtureExpected][] {
  const out: [GuidanceFixture, FixtureExpected][] = [];
  {
    const s = droughtRun("base");
    const end = lastSeq(s.entries());
    out.push([
      wildfire("wildfire-a2p3-base", "A confirmed drought investigation; two zones of one run differ only in drought; the run has ended; the graph is available and the student has not looked at it.", s, [
        { label: "run-ended", throughSeq: end, phase: "decide" },
        { label: "before-the-glance", throughSeq: end, phase: "recheck" },
      ]),
      { id: "wildfire-a2p3-base", steps: [{ label: "run-ended", code: "pick:glance-graph-tab" }, { label: "before-the-glance", code: "pick:glance-graph-tab" }], reservations: 1 },
    ]);
  }
  {
    const s = droughtRun("inspected", (x) => x.ev("ChartTabShown"));
    out.push([
      wildfire("wildfire-a2p3-inspected", "The same comparison, but the student opened the graph during the run and it is still open when the run ends.", s, [{ label: "run-ended", throughSeq: lastSeq(s.entries()), phase: "decide" }]),
      { id: "wildfire-a2p3-inspected", steps: [{ label: "run-ended", code: "wait:already-inspected" }], reservations: 0 },
    ]);
  }
  {
    const s = droughtRun("new-run");
    const end = lastSeq(s.entries());
    s.ev("SimulationRestarted");
    s.ev("SimulationStarted", startOf({ zones: [DEFAULT_ZONE, MEDIUM_ZONE] }));
    out.push([
      wildfire("wildfire-a2p3-new-run", "The glance is chosen at the run's end; before it can be shown the student starts another run.", s, [
        { label: "run-ended", throughSeq: end, phase: "decide" },
        { label: "new-run-started", throughSeq: lastSeq(s.entries()), phase: "recheck" },
      ]),
      { id: "wildfire-a2p3-new-run", steps: [{ label: "run-ended", code: "pick:glance-graph-tab" }, { label: "new-run-started", code: "cancel:new-run" }], reservations: 0 },
    ]);
  }
  {
    const s = droughtRun("alternative");
    out.push([
      wildfire("wildfire-a2p3-alternative", "The same comparison; the student is looking at the result another way (the replay viewer is open).", s, [{ label: "run-ended", throughSeq: lastSeq(s.entries()), phase: "decide", ui: ui({ revision: "ui-1", alternativeView: "replay" }) }]),
      { id: "wildfire-a2p3-alternative", steps: [{ label: "run-ended", code: "wait:alternative-representation" }], reservations: 0 },
    ]);
  }
  {
    const s = droughtRun("goal-uncertain");
    out.push([
      wildfire("wildfire-a2p3-goal-uncertain", "The same events with no stated purpose: the student may be exploring.", s, [{ label: "run-ended", throughSeq: lastSeq(s.entries()), phase: "decide", goal: null }]),
      { id: "wildfire-a2p3-goal-uncertain", steps: [{ label: "run-ended", code: "wait:goal-uncertain" }], reservations: 0 },
    ]);
  }
  // Wind and slope: two runs that differ in wind AND terrain.
  const windSlope = (name: string): Session => {
    const s = new Session(`guidance-${name}`, "a2p3");
    s.sparks(SPARKS);
    s.run({ zones: [DEFAULT_ZONE, DEFAULT_ZONE], sparks: SPARKS, mph: 0 }, [RESULTS.FLAT_1, RESULTS.FLAT_2]);
    s.ev("SimulationRestarted");
    s.run({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: SPARKS, mph: 20 }, [RESULTS.MEDIUM, RESULTS.MEDIUM]);
    return s;
  };
  {
    const s = windSlope("wind-slope-isolation");
    const end = lastSeq(s.entries());
    out.push([
      wildfire("wind-slope-isolation", "Two runs differ in wind and in terrain. The student is trying to find out what wind does (a causal goal).", s, [
        { label: "second-run-ended", throughSeq: end, phase: "decide", goal: WIND },
        { label: "before-the-move", throughSeq: end, phase: "recheck", goal: WIND },
      ]),
      { id: "wind-slope-isolation", steps: [{ label: "second-run-ended", code: "pick:identify-extra-difference" }, { label: "before-the-move", code: "pick:identify-extra-difference" }], reservations: 1 },
    ]);
  }
  {
    const s = windSlope("wind-slope-optimization");
    out.push([
      wildfire("wind-slope-optimization", "The same two runs. The student is deliberately looking for the worst case (an optimization goal): changing two things at once is legitimate.", s, [{ label: "second-run-ended", throughSeq: lastSeq(s.entries()), phase: "decide", goal: WIND_OPTIMIZE }]),
      { id: "wind-slope-optimization", steps: [{ label: "second-run-ended", code: "wait:goal-optimization" }], reservations: 0 },
    ]);
  }
  {
    const s = windSlope("wind-slope-goal-uncertain");
    out.push([
      wildfire("wind-slope-goal-uncertain", "The same two runs with no stated purpose.", s, [{ label: "second-run-ended", throughSeq: lastSeq(s.entries()), phase: "decide", goal: null }]),
      { id: "wind-slope-goal-uncertain", steps: [{ label: "second-run-ended", code: "wait:goal-uncertain" }], reservations: 0 },
    ]);
  }
  {
    const s = windSlope("wind-slope-new-test");
    const end = lastSeq(s.entries());
    s.ev("SimulationRestarted");
    s.ev("SimulationStarted", startOf({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], mph: 0 }));
    out.push([
      wildfire("wind-slope-new-test", "Under the causal goal a move is chosen; before it can be shown the student starts a run that changes only the wind: the discriminating test, begun unprompted.", s, [
        { label: "second-run-ended", throughSeq: end, phase: "decide", goal: WIND },
        { label: "new-test-started", throughSeq: lastSeq(s.entries()), phase: "recheck", goal: WIND },
      ]),
      { id: "wind-slope-new-test", steps: [{ label: "second-run-ended", code: "pick:identify-extra-difference" }, { label: "new-test-started", code: "cancel:new-run" }], reservations: 0 },
    ]);
  }
  {
    // The same two runs as a BURST: a slider sweep before each run, and everything inside 1.4 seconds of record time.
    // It is the stress case for compact evidence (unit F1): what a three-second forwarding window keeps of it.
    const s = new Session("guidance-wind-slope-burst", "a2p3");
    s.sparks(SPARKS);
    s.setup([{ zone: 0, moisture: "Mild Drought" }, { zone: 1, moisture: "Mild Drought" }], { mph: 10 });
    s.ev("WindUpdated", { speed: 0 });
    s.run({ zones: [DEFAULT_ZONE, DEFAULT_ZONE], sparks: SPARKS, mph: 0 }, [RESULTS.FLAT_1, RESULTS.FLAT_2]);
    s.ev("SimulationRestarted");
    s.setup([{ zone: 0, terrain: "Mountains" }, { zone: 1, terrain: "Mountains" }], { mph: 20 });
    s.run({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: SPARKS, mph: 20 }, [RESULTS.MEDIUM, RESULTS.MEDIUM]);
    const entries = plain(s.entries());
    const t0 = entries[0]!.at;
    const burst = entries.map((e, i) => ({ ...e, at: t0 + Math.round((1400 * i) / (entries.length - 1)) })) as EvidenceEntry[];
    const f = wildfire("wind-slope-burst", "Two runs that differ in wind and terrain, with slider changes before each, all inside 1.4 seconds of record time. Under the causal goal.", s, [{ label: "second-run-ended", throughSeq: lastSeq(burst), phase: "decide", goal: WIND }]);
    out.push([{ ...f, entries: burst }, { id: "wind-slope-burst", steps: [{ label: "second-run-ended", code: "pick:identify-extra-difference" }], reservations: 0 }]);
  }
  {
    const s = windSlope("wind-slope-partner");
    out.push([
      wildfire(
        "wind-slope-partner",
        "The same two runs under the optimization goal, in the partner-led mode: the local selector would wait, and the boundary is still offered to the recorded partner, which owns the decision.",
        s,
        [{ label: "second-run-ended", throughSeq: lastSeq(s.entries()), phase: "decide", goal: WIND_OPTIMIZE }],
        "partner",
        "wind-slope-partner.partner.json",
      ),
      { id: "wind-slope-partner", steps: [{ label: "second-run-ended", code: "route:partner" }], localAtFirstStep: "wait:goal-optimization", reservations: 0 },
    ]);
  }
  {
    const s = windSlope("wind-slope-partner-new-run");
    const end = lastSeq(s.entries());
    s.ev("SimulationRestarted");
    s.ev("SimulationStarted", startOf({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], mph: 0 }));
    out.push([
      wildfire(
        "wind-slope-partner-new-run",
        "The partner-led boundary of wind-slope-partner, and then the student starts another run while the partner's answer is still awaited (the recorded exchanges of unit F2 replay against this).",
        s,
        [
          { label: "second-run-ended", throughSeq: end, phase: "decide", goal: WIND_OPTIMIZE },
          { label: "new-run-started", throughSeq: lastSeq(s.entries()), phase: "recheck", goal: WIND_OPTIMIZE },
        ],
        "partner",
        null,
      ),
      { id: "wind-slope-partner-new-run", steps: [{ label: "second-run-ended", code: "route:partner" }, { label: "new-run-started", code: "cancel:new-run" }], localAtFirstStep: "wait:goal-optimization", reservations: 0 },
    ]);
  }
  {
    const s = windSlope("wind-slope-two-sources");
    const end = lastSeq(s.entries());
    out.push([
      wildfire(
        "wind-slope-two-sources",
        "The same two runs under the causal goal, in the collaborative mode: the local selector and the recorded partner are both eligible for this boundary. One owner is assigned before anything is sent; there is one reservation.",
        s,
        [
          { label: "second-run-ended", throughSeq: end, phase: "decide", goal: WIND },
          { label: "before-the-move", throughSeq: end, phase: "recheck", goal: WIND },
        ],
        "collaborative",
        "wind-slope-partner.partner.json",
      ),
      { id: "wind-slope-two-sources", steps: [{ label: "second-run-ended", code: "route:partner" }, { label: "before-the-move", code: "partner:reply" }], localAtFirstStep: "pick:identify-extra-difference", reservations: 1 },
    ]);
  }
  return out;
}

// ---- Flood: a claim, two saved runs, a storyboard ------------------------------------------------------------------------
const CURRICULUM = "geo-flood-678";
const SESSION = "synthetic-g033";
const RUN_1 = `run:${SESSION}:3`;
const RUN_2 = `run:${SESSION}:7`;
class Flood {
  readonly entries: EvidenceEntry[] = [];
  private at = 1_796_084_131_000;
  constructor() {
    this.add({ rung: null, kind: "session", sessionId: SESSION, persisted: false, sim: "flooding-model" });
    this.add({ kind: "rung", enteredRung: "a2p1" });
    this.run("heavy", RUN_1, 3);
    this.run("medium", RUN_2, 7);
  }
  add(e: Record<string, unknown>): number {
    const seq = this.entries.length + 1;
    this.entries.push({ seq, at: (this.at += 1000), rung: "a2p1", ...e } as unknown as EvidenceEntry);
    return seq;
  }
  private student(name: string, data: unknown): number {
    return this.add({ kind: "student-event", name, data, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null });
  }
  private run(rain: string, item: string, startedSeq: number): void {
    const s = this.student("SimulationStarted", { rainIntensity: rain, stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
    if (s !== startedSeq) throw new Error(`fixture: run started at ${s}, expected ${startedSeq}`);
    this.student("SimulationEnded", { reason: "ByItself" });
    this.student("SimulationRestarted", {});
    this.add({ kind: "saved", item, itemKind: "run", sessionId: SESSION, startedSeq, pausedSeq: null, page: "a2p1", pieces: ["picture"], reproducible: false, reason: "saved before replay existed", assistance: "unaided", supportSeq: null });
  }
  // A claim card's version. The words are invented and never leave the native record.
  claim(version: number, previousSeq: number | null, runs: number[] = [], words = "SYNTHETIC CLAIM WORDS (rain and flood size)"): number {
    return this.add({ kind: "thinking", box: "think", version, previousSeq, text: words, because: "", frame: null, evidence: runs.map((run) => ({ kind: "run", run })), ideaSource: "student", claim: "claim-1", form: "claim", kept: false, assistance: "unaided", supportSeq: null });
  }
  story(op: Record<string, unknown>): number {
    return this.add({ kind: "storyboard", curriculum: CURRICULUM, ...op });
  }
  create(): this {
    this.story({ op: "create", doc: { version: 1, pages: [{ id: "page-1", title: "", blocks: [] }], active: "page-1", drawer: [] } });
    return this;
  }
  drawer(kind: "run" | "claim", ref: string, index: number): this {
    this.story({ op: "drawer-add", item: { kind, ref }, index });
    return this;
  }
  claimFrame(index: number): this {
    this.story({ op: "block-insert", page: "page-1", index, block: { id: "claim-card-1", kind: "claim", claim: "claim-1", expanded: false, runs: [] }, via: "drawer" });
    return this;
  }
  select(runs: string[]): number {
    return this.story({ op: "claim", block: "claim-card-1", expanded: true, runs });
  }
  runFrame(id: string, item: string, index: number): this {
    this.story({ op: "block-insert", page: "page-1", index, block: { id, kind: "run", item }, via: "drawer" });
    return this;
  }
}

function flood(id: string, about: string, f: Flood, steps: readonly (Omit<FixtureStep, "ui" | "goal"> & { ui?: UiState })[]): GuidanceFixture {
  return { id, synthetic: true, about, sim: "flooding-model", page: "a2p1", mode: "local", partner: null, capabilities: FLOOD_CAPS, steps: steps.map((x) => ({ label: x.label, throughSeq: x.throughSeq, phase: x.phase, ui: x.ui ?? ui(), goal: null })), entries: plain(f.entries) };
}
// A committed claim on the story with both runs selected and shown as frames (a real claim-run link).
function linkedStory(): Flood {
  const f = new Flood();
  f.claim(1, null);
  f.create().claimFrame(0);
  f.select([RUN_1, RUN_2]);
  f.runFrame("run-card-1", RUN_1, 1).runFrame("run-card-2", RUN_2, 2);
  return f;
}

function floodFixtures(): [GuidanceFixture, FixtureExpected][] {
  const out: [GuidanceFixture, FixtureExpected][] = [];
  {
    const f = new Flood();
    f.claim(1, null);
    f.create().claimFrame(0);
    const end = lastSeq(f.entries);
    out.push([
      flood("flood-storyboard-cite", "A committed claim is on the story. Two runs are saved. The claim cites nothing and has selected no frame.", f, [
        { label: "story-reviewed", throughSeq: end, phase: "decide" },
        { label: "before-the-move", throughSeq: end, phase: "recheck" },
      ]),
      { id: "flood-storyboard-cite", steps: [{ label: "story-reviewed", code: "pick:indicate-evidence-shelf" }, { label: "before-the-move", code: "pick:indicate-evidence-shelf" }], reservations: 1 },
    ]);
  }
  {
    const f = linkedStory();
    const end = lastSeq(f.entries);
    out.push([
      flood("flood-storyboard-synthesize", "The claim on the story has selected both runs, and both are frames on the paper: a heavy storm and a medium one. Citing is done; whether the difference is explained is not something the record shows.", f, [
        { label: "story-reviewed", throughSeq: end, phase: "decide" },
        { label: "before-the-move", throughSeq: end, phase: "recheck" },
      ]),
      { id: "flood-storyboard-synthesize", steps: [{ label: "story-reviewed", code: "pick:invite-frame-comparison" }, { label: "before-the-move", code: "pick:invite-frame-comparison" }], reservations: 1 },
    ]);
  }
  {
    const f = new Flood();
    f.claim(1, null);
    f.create().drawer("run", RUN_1, 0).drawer("run", RUN_2, 1).drawer("claim", "claim-1", 2);
    out.push([
      flood("flood-storyboard-drawer-only", "The claim and both runs are in the storyboard's drawer and nothing is on the paper. Drawer contents alone show neither citing nor explaining.", f, [{ label: "story-reviewed", throughSeq: lastSeq(f.entries), phase: "decide" }]),
      { id: "flood-storyboard-drawer-only", steps: [{ label: "story-reviewed", code: "wait:drawer-only" }], reservations: 0 },
    ]);
  }
  {
    const f = new Flood();
    f.create().runFrame("run-card-1", RUN_1, 0).runFrame("run-card-2", RUN_2, 1);
    out.push([
      flood("flood-storyboard-no-claim", "Both runs are frames on the paper and there is no claim at all.", f, [{ label: "story-reviewed", throughSeq: lastSeq(f.entries), phase: "decide" }]),
      { id: "flood-storyboard-no-claim", steps: [{ label: "story-reviewed", code: "wait:no-claim" }], reservations: 0 },
    ]);
  }
  {
    const f = linkedStory();
    const decided = lastSeq(f.entries);
    const first = f.entries.find((e) => e.kind === "thinking")!.seq;
    f.claim(2, first, [], "SYNTHETIC CLAIM WORDS, REVISED");
    out.push([
      flood("flood-storyboard-claim-revised", "Advice about the story is pending when the student rewrites the claim.", f, [
        { label: "story-reviewed", throughSeq: decided, phase: "decide" },
        { label: "claim-rewritten", throughSeq: lastSeq(f.entries), phase: "recheck" },
      ]),
      { id: "flood-storyboard-claim-revised", steps: [{ label: "story-reviewed", code: "pick:invite-frame-comparison" }, { label: "claim-rewritten", code: "cancel:claim-revised" }], reservations: 0 },
    ]);
  }
  {
    const f = linkedStory();
    const decided = lastSeq(f.entries);
    f.select([]);
    f.story({ op: "block-remove", block: "run-card-2" });
    out.push([
      flood("flood-storyboard-evidence-detached", "Advice about the story is pending when the student takes the runs off the claim and removes a frame.", f, [
        { label: "story-reviewed", throughSeq: decided, phase: "decide" },
        { label: "runs-detached", throughSeq: lastSeq(f.entries), phase: "recheck" },
      ]),
      { id: "flood-storyboard-evidence-detached", steps: [{ label: "story-reviewed", code: "pick:invite-frame-comparison" }, { label: "runs-detached", code: "cancel:evidence-detached" }], reservations: 0 },
    ]);
  }
  {
    const f = linkedStory();
    const end = lastSeq(f.entries);
    out.push([
      flood("flood-storyboard-editing", "Advice about the story is pending when the student begins to type in it.", f, [
        { label: "story-reviewed", throughSeq: end, phase: "decide" },
        { label: "typing-began", throughSeq: end, phase: "recheck", ui: ui({ revision: "ui-1", editing: true }) },
      ]),
      { id: "flood-storyboard-editing", steps: [{ label: "story-reviewed", code: "pick:invite-frame-comparison" }, { label: "typing-began", code: "cancel:editing" }], reservations: 0 },
    ]);
  }
  {
    // The claim selects two runs, but one of them was run in a session whose events are not in this record.
    const f = new Flood();
    f.claim(1, null);
    f.create().claimFrame(0);
    f.select([RUN_1, "run:another-session:3"]);
    f.runFrame("run-card-1", RUN_1, 1);
    out.push([
      flood("flood-storyboard-missing-frames", "The claim has selected two runs, and the events of one of them are not in the record: whether the frames contrast cannot be read.", f, [{ label: "story-reviewed", throughSeq: lastSeq(f.entries), phase: "decide" }]),
      { id: "flood-storyboard-missing-frames", steps: [{ label: "story-reviewed", code: "wait:missing-evidence" }], reservations: 0 },
    ]);
  }
  return out;
}

// ---- Plan 033, unit R1 (docs/completion/033-R1.md): six investigations in which a claim or a storyboard matters ---------
// Frozen moments for comparing choosers. Each page has the owl and the family unless it says otherwise, and draft
// questions may be asked, so the local selector's whole repertoire is in play: a rule's move, then a question, then a
// family move. Every pick is followed by a recheck at the same cutoff (its reservation), so the next boundary is free.
const R1_FAMILY = ["chick", "crocodile", "rabbit"] as const;
const R1_WF_CAPS: Capabilities = { graph: true, graphTelemetry: true, claims: true, savedRuns: true, storyboard: false, owl: true, family: R1_FAMILY };
const R1_FLOOD_CAPS: Capabilities = { ...FLOOD_CAPS, owl: true, family: R1_FAMILY };
const SEVERE_ZONE: Zone = ["Plains", "Shrub", "Severe Drought"];
type R1Step = { label: string; throughSeq: number; pick?: boolean; ui?: UiState };
// A decide step, and after a pick the recheck that reserves it.
const r1Steps = (steps: readonly R1Step[], goal: StatedGoal | null): FixtureStep[] =>
  steps.flatMap((x) => [
    { label: x.label, throughSeq: x.throughSeq, phase: "decide" as const, ui: x.ui ?? ui(), goal },
    ...(x.pick ? [{ label: `${x.label}/before-the-move`, throughSeq: x.throughSeq, phase: "recheck" as const, ui: x.ui ?? ui(), goal }] : []),
  ]);
const wildfireClaim = (s: Session, version: number, previousSeq: number | null, words: string): number =>
  s.record.append({ kind: "thinking", box: "think", version, previousSeq, text: words, because: "", frame: null, evidence: [], ideaSource: "student", claim: "claim-1", form: "claim", kept: false } as never).seq;

function r1Fixtures(): [GuidanceFixture, FixtureExpected][] {
  const out: [GuidanceFixture, FixtureExpected][] = [];
  const push = (f: GuidanceFixture, codes: readonly string[], reservations: number): void => {
    const decide = f.steps.filter((x) => x.phase === "decide");
    if (decide.length !== codes.length) throw new Error(`fixture ${f.id}: ${decide.length} decide steps, ${codes.length} codes`);
    let i = 0;
    out.push([f, { id: f.id, steps: f.steps.map((x) => ({ label: x.label, code: x.phase === "decide" ? codes[i++]! : codes[i - 1]! })), reservations }]);
  };
  {
    // Wildfire, with the owl: a drought contrast, the graph looked at, a claim committed, then a second contrast.
    const s = new Session("guidance-r1-wildfire-claim-then-contrast", "a2p3");
    s.sparks(SPARKS);
    s.run({ zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: SPARKS }, [RESULTS.FLAT_1, RESULTS.MEDIUM]);
    const run1 = lastSeq(s.entries());
    const opened = s.ev("ChartTabShown").seq;
    const claim = wildfireClaim(s, 1, null, "SYNTHETIC CLAIM WORDS (the drier zone burned more)");
    s.ev("SimulationRestarted");
    s.run({ zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: SPARKS }, [RESULTS.FLAT_1, RESULTS.MEDIUM]);
    const run2 = lastSeq(s.entries());
    const f: GuidanceFixture = {
      id: "wildfire-claim-then-contrast",
      synthetic: true,
      about: "Wildfire a2p3 with the owl and the family. A drought contrast ends; the student opens the graph; commits a claim; then runs the same contrast again with the graph still open.",
      sim: "wildfire-model",
      page: "a2p3",
      mode: "local",
      partner: null,
      capabilities: R1_WF_CAPS,
      steps: r1Steps([{ label: "first-run-ended", throughSeq: run1, pick: true }, { label: "graph-opened", throughSeq: opened, pick: true }, { label: "claim-committed", throughSeq: claim }, { label: "second-run-ended", throughSeq: run2, pick: true }], DROUGHT),
      entries: plain(s.entries()),
      drafts: true,
    };
    push(f, ["pick:glance-graph-tab", "pick:ask-owl-q-w-a2p3-difference", "wait:no-opportunity", "pick:ask-owl-q-w-a2p3-moisture"], 3);
  }
  {
    // Wildfire, with the family and no owl: the same start; the graph is shut again; a claim; then a run that changes
    // the drought AND the wind since the run before.
    const s = new Session("guidance-r1-wildfire-claim-two-factors", "a2p3");
    s.sparks(SPARKS);
    s.run({ zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: SPARKS, mph: 0 }, [RESULTS.FLAT_1, RESULTS.MEDIUM]);
    const run1 = lastSeq(s.entries());
    const opened = s.ev("ChartTabShown").seq;
    s.ev("ChartTabHidden");
    const claim = wildfireClaim(s, 1, null, "SYNTHETIC CLAIM WORDS (drought makes the fire spread faster)");
    s.ev("SimulationRestarted");
    s.run({ zones: [DEFAULT_ZONE, SEVERE_ZONE], sparks: SPARKS, mph: 20 }, [RESULTS.FLAT_1, RESULTS.MEDIUM]);
    const run2 = lastSeq(s.entries());
    const { owl: _owl, ...noOwl } = R1_WF_CAPS;
    const f: GuidanceFixture = {
      id: "wildfire-claim-two-factors",
      synthetic: true,
      about: "Wildfire a2p3 with the family and no owl. A drought contrast ends; the student opens the graph and shuts it; commits a claim; then a run that changes both the drought and the wind since the run before.",
      sim: "wildfire-model",
      page: "a2p3",
      mode: "local",
      partner: null,
      capabilities: noOwl,
      steps: r1Steps([{ label: "first-run-ended", throughSeq: run1, pick: true }, { label: "graph-opened", throughSeq: opened, pick: true }, { label: "claim-committed", throughSeq: claim }, { label: "second-run-ended", throughSeq: run2, pick: true }], DROUGHT),
      entries: plain(s.entries()),
      drafts: true,
    };
    push(f, ["pick:glance-graph-tab", "pick:show-sign-w-a2p3-two-factors", "wait:no-opportunity", "pick:glance-graph-tab"], 3);
  }
  const r1Flood = (id: string, about: string, f: Flood, steps: readonly R1Step[]): GuidanceFixture => ({ id, synthetic: true, about, sim: "flooding-model", page: "a2p1", mode: "local", partner: null, capabilities: R1_FLOOD_CAPS, steps: r1Steps(steps, null), entries: plain(f.entries), drafts: true });
  {
    // Flood: two runs and no claim yet; then a claim that cites nothing; then the claim put on a new storyboard.
    const f = new Flood();
    const claim = f.claim(1, null);
    f.create().claimFrame(0);
    push(
      r1Flood("flood-story-before-claim", "Flood a2p1 with the owl and the family. Two runs are saved and there is no claim yet; then a claim is committed that cites nothing; then the claim is put on a new storyboard.", f, [
        { label: "second-run-ended", throughSeq: 8, pick: true },
        { label: "claim-committed", throughSeq: claim, pick: true },
        { label: "claim-on-story", throughSeq: lastSeq(f.entries) },
      ]),
      // The claim on the story is the same claim with the same shelf: the same opportunity, already decided on. The
      // coordinator writes nothing and gives the same code again; there is no second reservation.
      ["pick:show-triad-f-a2p1-tr03", "pick:indicate-evidence-shelf", "pick:indicate-evidence-shelf"],
      2,
    );
  }
  {
    // Flood: a claim that cites a run; a storyboard with the claim and both runs as frames; then the claim rewritten.
    const f = new Flood();
    const claim = f.claim(1, null, [3]);
    f.create().claimFrame(0);
    f.select([RUN_1, RUN_2]);
    f.runFrame("run-card-1", RUN_1, 1).runFrame("run-card-2", RUN_2, 2);
    const frames = lastSeq(f.entries);
    const revised = f.claim(2, claim, [3], "SYNTHETIC CLAIM WORDS, REVISED (longer storms flood more)");
    push(
      r1Flood("flood-story-cited-frames", "Flood a2p1 with the owl and the family. A claim is committed citing one run; the claim and both runs become frames of a storyboard; then the claim is rewritten, still citing the run.", f, [
        { label: "claim-committed", throughSeq: claim, pick: true },
        { label: "frames-on-story", throughSeq: frames, pick: true },
        { label: "claim-rewritten", throughSeq: revised, pick: true },
      ]),
      ["pick:ask-owl-q-f-a2p1-together", "pick:invite-frame-comparison", "pick:show-sign-f-a2p1-heavy-rain"],
      3,
    );
  }
  {
    // Flood: everything in the storyboard's drawer; then the claim on the paper; then the runs selected and shown.
    const f = new Flood();
    f.claim(1, null);
    f.create().drawer("run", RUN_1, 0).drawer("run", RUN_2, 1).drawer("claim", "claim-1", 2);
    const drawer = lastSeq(f.entries);
    f.claimFrame(0);
    const onPaper = lastSeq(f.entries);
    f.select([RUN_1, RUN_2]);
    f.runFrame("run-card-1", RUN_1, 1).runFrame("run-card-2", RUN_2, 2);
    push(
      r1Flood("flood-story-drawer-to-paper", "Flood a2p1 with the owl and the family. A claim and two runs sit in the storyboard's drawer; then the claim is put on the paper; then both runs are selected for it and shown as frames.", f, [
        { label: "all-in-drawer", throughSeq: drawer },
        { label: "claim-on-paper", throughSeq: onPaper, pick: true },
        { label: "frames-on-paper", throughSeq: lastSeq(f.entries), pick: true },
      ]),
      ["wait:drawer-only", "pick:indicate-evidence-shelf", "pick:invite-frame-comparison"],
      2,
    );
  }
  {
    // Flood: the same linked story, reviewed first with the student's quiet setting on; then, with it off, the claim
    // is rewritten and its runs selected again (a changed target: an unchanged one is never reconsidered).
    const f = linkedStory();
    const first = lastSeq(f.entries);
    const claimSeq = f.entries.find((e) => e.kind === "thinking")!.seq;
    f.claim(2, claimSeq, [], "SYNTHETIC CLAIM WORDS, REVISED (the heavy storm flooded more)");
    f.select([RUN_1, RUN_2]);
    push(
      r1Flood("flood-story-quiet-then-not", "Flood a2p1 with the owl and the family. A claim on the story has selected both runs, shown as frames. The story is reviewed with the student's quiet setting on; then, with the setting off, the claim is rewritten and its runs are selected again.", f, [
        { label: "story-reviewed-quiet", throughSeq: first, ui: ui({ revision: "ui-quiet", quiet: true }) },
        { label: "claim-rewritten-on-story", throughSeq: lastSeq(f.entries), pick: true },
      ]),
      ["wait:quiet", "pick:invite-frame-comparison"],
      1,
    );
  }
  return out;
}

export function buildFixtures(): [GuidanceFixture, FixtureExpected][] {
  return [...wildfireFixtures(), ...floodFixtures(), ...r1Fixtures()];
}
export const R1_FIXTURE_IDS = ["wildfire-claim-then-contrast", "wildfire-claim-two-factors", "flood-story-before-claim", "flood-story-cited-frames", "flood-story-drawer-to-paper", "flood-story-quiet-then-not"] as const;
export const fixtureJson = (x: unknown): string => JSON.stringify(x, null, 2) + "\n";
