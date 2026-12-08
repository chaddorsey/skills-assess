// Plan 016, unit L5 (section 6b.3, K4): the "lab-fold" reading set over a Lab record. It reads a record's completed
// observation spans in the Lab's vocabulary (docs/pedagogy/store/authored/reveal-lab.json), and the claims machinery
// (states, experiences, reach) runs over it. Node environment: the a2p5 capture (fixtures/lab/log-stream-a2p5.jsonl)
// is read by file URL, which jsdom refuses. Every claim is PROPOSED (OL13).
import { LAB_CLAIM_MAP, LAB_CLAIM_PATHS, type StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { labStream, ROOT } from "../evidence/frames.testkit";
import { readFileSync } from "node:fs";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";
import { readRecord } from "./runs";
import { deriveClaimStates } from "./state";
import { deriveExperiences } from "./experiences";
import { deriveClaimsWithinReach } from "./reach";

const LAB_A3P2_STREAM = new URL("fixtures/lab/log-stream-a3p2.jsonl", ROOT);
const streamOf = (u: URL): StreamEvent[] =>
  readFileSync(u, "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as StreamEvent);
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
function labRecord(page: string): EvidenceRecord {
  let t = 1796700000000;
  const r = createRecord({ store: createMemoryStore([], "lab"), now: () => ++t, sessionId: "lab-fold-test", runLifecycle: labRunLifecycle });
  r.setRung(page);
  return r;
}

describe("the lab-fold reading set (plan 016, unit L5)", () => {
  it("the lab-fold set reads the a2p5 capture's two completed spans in the Lab's vocabulary; states, experiences and reach run", () => {
    const r = labRecord("a2p5");
    for (const e of labStream()) r.appendStreamEvent(e);
    const read = readRecord("lab", r.entries());
    expect(read.pages.map((p) => p.page)).toEqual(["a2p5"]);
    expect(read.pages[0]!.runs.map((x) => [x.ref.run, Object.fromEntries(x.global)])).toEqual([
      [1, { "starting-water-level": "low", rain: 0.5 }],
      [2, { "starting-water-level": "high", rain: 1 }],
    ]);
    const states = deriveClaimStates(r.entries(), LAB_CLAIM_MAP)!;
    // The two spans differ in rain as well as the starting level, so no comparison holds the rain: nothing produced.
    expect(states.claims.map((c) => [c.id, c.produced.derivable && c.produced.pieces.length])).toEqual([
      ["ST-F-010", 0],
      ["ST-F-034", 0],
      ["ST-F-035", 0],
      // Unit G4 (owner, 2026-12-08, P1 (a); docs/completion/019-G4.md; was without it): ST-F-044, a within-run read of one span, is produced by each completed a2p5 span.
      // Unit G4 (owner, 2026-12-08, P2 (a); docs/completion/019-G4.md; was without it): ST-F-043, a within-run read of one span, as ST-F-044.
      ["ST-F-043", 2],
      ["ST-F-044", 2],
    ]);
    const exp = deriveExperiences(r.entries(), LAB_CLAIM_MAP)!;
    expect(Object.fromEntries(exp.experiences.map((x) => [x.id, x.observable ? x.pieces.length : null]))).toEqual({
      "EXP-F-lab-ran": 2,
      "EXP-F-lab-changed-start-level": 0,
      "EXP-F-lab-followed-droplet": 1,
      "EXP-F-lab-saw-water-table-at-surface": 0,
      "EXP-F-lab-saw-pavement-standing": 0,
    });
    const reach = deriveClaimsWithinReach(LAB_CLAIM_MAP, LAB_CLAIM_PATHS, states, exp, "a2p5");
    // Unit G4 (owner, 2026-12-08, P1 (a); docs/completion/019-G4.md; was without ST-F-044).
    // Unit G4 (owner, 2026-12-08, P2 (a); docs/completion/019-G4.md; was without ST-F-043).
    expect(reach.claims.map((c) => c.id)).toEqual(["ST-F-010", "ST-F-034", "ST-F-035", "ST-F-043", "ST-F-044"]);
  });

  it("a low and a high span with the same rain produce ST-F-034's and ST-F-010's comparison", () => {
    const r = labRecord("a2p5");
    const LOW = "state/low-res/water-table-low.json";
    const HIGH = "state/low-res/water-table-high.json";
    r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: LOW }));
    r.appendStreamEvent(ev("ReloadedModel", { rainProbability: 0.5, template: HIGH }));
    r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: HIGH }));
    r.appendStreamEvent(ev("ReloadedModel", { rainProbability: 0.5, template: HIGH }));
    const states = deriveClaimStates(r.entries(), LAB_CLAIM_MAP)!;
    const produced = (id: string) => {
      const p = states.claims.find((c) => c.id === id)!.produced;
      return p.derivable ? p.pieces.length : null;
    };
    expect([produced("ST-F-010"), produced("ST-F-034"), produced("ST-F-035")]).toEqual([1, 1, 0]);
  });

  it("page-scoped: the a3p2 capture's span, once Reset, produces ST-F-035's within-run piece; an a2p5 span does not (pageScoped)", () => {
    const count = (r: EvidenceRecord, id: string) => {
      const p = deriveClaimStates(r.entries(), LAB_CLAIM_MAP)!.claims.find((c) => c.id === id)!.produced;
      return p.derivable ? p.pieces.length : null;
    };
    const a3 = labRecord("a3p2");
    for (const e of streamOf(LAB_A3P2_STREAM)) a3.appendStreamEvent(e);
    // The capture ends Stopped, not Reset: its span is still open (run-lifecycle.ts: Reset completes), so not a run.
    expect(count(a3, "ST-F-035")).toBe(0);
    a3.appendStreamEvent(ev("ReloadedModel", { rainProbability: 0.5 }));
    expect(count(a3, "ST-F-035")).toBe(1);
    const a2 = labRecord("a2p5");
    a2.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: "state/low-res/water-table-low.json" }));
    a2.appendStreamEvent(ev("ReloadedModel", { rainProbability: 0.5, template: "state/low-res/water-table-low.json" }));
    expect(count(a2, "ST-F-035")).toBe(0);
  });
});
