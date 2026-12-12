// Plan 030 LB (docs/completion/030-LB.md): the Lab's per-run readers (./arc-reader.ts) on REAL browser-recorded Lab runs,
// written by apps/activity/e2e/lb1-lab-arc.spec.ts with HAZBOT_LB_WRITE=1 only (2026-12-11, queue label lb2):
//  - fixtures/lab/lb-a3p2.json: a3p2, two runs (each paused, advanced 295 model steps by the model's own animator, then run
//    until the page's periodic read recorded a moment), the card's two answers to ST-F-035 and the adapt point;
//  - fixtures/lab/lb-a2p5.json: a2p5, a Low run (real time until bank rain reached the river at tick 214, then advanced to
//    about 1,200 ticks: read at 1,286 with no standing water) ended by the Starting Water Level menu set to High, and a
//    High run of the same rain (advanced 1,100 steps: water standing on 122 bank columns at tick 1,142).
// Each reader is asserted on the real reads, then on a copy of the record with ONE value moved across its threshold
// (the mutation check). The arc's rows (engine/external/arc-situations.ts, "answer" mode as the Lab's port sets it) are
// replayed over the a3p2 record: R-adapt is raised at the second answer, as the page raised it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { labFace } from "../../../curricula/geo-flood-678/lab";
import { LAB_SITUATION_ROWS } from "../../../curricula/geo-flood-678/situations";
import { introScopeListOf } from "../../../curricula/index";
import { arcStagesOf } from "../../../evidence/arc-stages";
import { testFromIdsOf } from "../../../evidence/claims";
import { createArcRaiser } from "../../../engine/external/arc-situations";
import { createLabSituationsReader } from "../../../engine/external/lab-situations-reader";
import { INTRO_PORTS } from "../../intro-ports";
import { deriveLabFacts } from "./fold";
import { labRunShown } from "./arc-reader";

const ROOT = join(__dirname, "..", "..", "..", "..", "..", "..");
const load = (name: string): EvidenceEntry[] => JSON.parse(readFileSync(join(ROOT, "fixtures", "lab", name), "utf8")).entries;
const A3P2 = load("lb-a3p2.json");
const A2P5 = load("lb-a2p5.json");
// A copy of the record with entry `seq`'s fields changed.
const mutate = (es: readonly EvidenceEntry[], seq: number, change: Record<string, unknown>): EvidenceEntry[] => es.map((e) => (e.seq === seq ? ({ ...e, ...change } as EvidenceEntry) : e));
const shownBySpan = (es: readonly EvidenceEntry[], page: string) => deriveLabFacts(es, page).spans.map((s) => [s.startedSeq, [...labRunShown(es, page, s.startedSeq)].sort()]);

describe("plan 030 LB: the Lab's readers on real recorded runs", () => {
  it("a3p2: both runs showed ST-F-035 (pavement over farm at their moment, pause and cut reads); the ordinary card's moment is the first only", () => {
    expect(shownBySpan(A3P2, "a3p2")).toEqual([
      [3, ["ST-F-035"]],
      [16, ["ST-F-035"]],
    ]);
    expect(deriveLabFacts(A3P2, "a3p2").moments.map((m) => [m.claim, m.startedSeq])).toEqual([["ST-F-035", 3]]);
  });

  it("a3p2 mutation: run 2's three holding reads set to equal farm and pavement -> run 2 no longer shows it", () => {
    let m = A3P2;
    for (const seq of [20, 22, 24]) m = mutate(m, seq, { farmStanding: 40, pavementStanding: 40 });
    expect(shownBySpan(m, "a3p2")).toEqual([
      [3, ["ST-F-035"]],
      [16, []],
    ]);
  });

  it("a2p5: the Low run showed ST-F-043 (bank rain in the river); the High run showed ST-F-034 and ST-F-044 (water at the surface) and, after the Low run of the same rain, ST-F-010", () => {
    expect(shownBySpan(A2P5, "a2p5")).toEqual([
      [3, ["ST-F-043"]],
      [13, ["ST-F-010", "ST-F-034", "ST-F-044"]],
    ]);
  });

  it("a2p5 mutations: the Low run's reads at 1,286 ticks wet -> no ST-F-010; its bank rain 0 -> no ST-F-043; the High run's standing 0 -> neither ST-F-034/044 nor ST-F-010", () => {
    const wetLow = mutate(mutate(A2P5, 9, { standingBankColumns: 1 }), 11, { standingBankColumns: 1 });
    expect(labRunShown(wetLow, "a2p5", 13).has("ST-F-010")).toBe(false);
    let noRain = A2P5;
    for (const seq of [4, 6, 9, 11]) noRain = mutate(noRain, seq, { bankRainInRiver: 0 });
    expect(labRunShown(noRain, "a2p5", 3).has("ST-F-043")).toBe(false);
    let dryHigh = A2P5;
    for (const seq of [17, 19, 21]) dryHigh = mutate(dryHigh, seq, { standingBankColumns: 0 });
    expect([...labRunShown(dryHigh, "a2p5", 13)]).toEqual([]);
  });

  // Plan 030 LB2 (named edit; was "(the Lab's port: answer mode): R-adapt for ST-F-035 at the second answer (seq 26)"):
  // the Lab's port is run-close now (the owner's LB-bring-back = run-end). Over the same real record the port raises it
  // at run 2's Reset (seq 23), before the second answer that LB's browser run made by the card's debug handle; the
  // "answer" option, which no port uses since LB2, still raises it at seq 26, as LB's page did.
  it("the arc's rows over the a3p2 record: the Lab's port (run-close) raises R-adapt for ST-F-035 at run 2's Reset (seq 23); the \"answer\" option at the second answer (seq 26)", () => {
    const port = INTRO_PORTS.lab!;
    expect(port.arcAdaptAt).toBe("run-close");
    const raise = (adaptAt: "run-close" | "answer" | undefined) => {
      const raiser = createArcRaiser({ pageOrder: introScopeListOf(labFace)!, stages: arcStagesOf(labFace), testFromIds: testFromIdsOf(labFace.statements), reader: port.arcReader!, ...(adaptAt !== undefined ? { adaptAt } : {}) });
      const closes = createLabSituationsReader(LAB_SITUATION_ROWS).introCloses!();
      return A3P2.flatMap((e) => raiser.observe(e, closes.observe(e)).map((c) => [c.row, c.claim, c.triggerSeq, c.points]));
    };
    expect(A3P2.find((e) => e.seq === 23)).toMatchObject({ kind: "student-event", name: "ReloadedModel" });
    expect(raise(port.arcAdaptAt)).toEqual([["R-adapt", "ST-F-035", 23, ["page:test-this"]]]);
    expect(raise("answer")).toEqual([["R-adapt", "ST-F-035", 26, ["page:test-this"]]]);
    // LB's page made the point after its second answer (the record's own dispatches).
    expect(A3P2.filter((e) => e.kind === "action-dispatched").map((e) => (e as { seq: number }).seq)).toEqual([27, 28, 29]);
  });
});
