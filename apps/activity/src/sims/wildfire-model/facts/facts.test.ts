// Plan 019, unit F2: wildfire's facts (sims/wildfire-model/facts/index.ts): the runs and settings through the existing
// `deriveRuns`, whether a run is open through the existing run tracker, and OD9's provisional seen-enough moments.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WILDFIRE_CLAIM_MAP, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { deriveRuns } from "../run-data";
import { deriveWildfireSeenEnough, fireStoppedSpreading, wildfireFacts, WILDFIRE_SEEN_ENOUGH_CONDITION } from "./index";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../../..");
const FIXTURE = readFileSync(path.join(ROOT, "fixtures/wildfire-model/evidence-statement.jsonl"), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as EvidenceEntry);
const payload = (name: string): unknown => {
  const e = FIXTURE.find((x) => x.kind === "student-event" && x.name === name);
  if (!e || e.kind !== "student-event") throw new Error(`no ${name} in the fixture`);
  return e.data;
};
const STARTED = payload("SimulationStarted");
const ENDED = payload("SimulationEnded");
const zone = (zoneIndex: number, burnedAcres: number, burnRates: number[]) => ({ zoneIndex, burnPercentage: 1, burnedAcres, burnRates, maxBurnRate: 0, timeOfMaxBurnRate: 0 });
const stopped = (...zones: ReturnType<typeof zone>[]) => ({ outcome: { durationMinutes: 300, durationHours: 5, zones, towns: [] } });

let clock = 1_000;
const newRecord = (page = "a2p5"): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore(), now: () => (clock += 1000), sessionId: "f2-facts" });
  r.setRung(page);
  return r;
};
const ev = (r: EvidenceRecord, name: string, data: unknown = null) => r.appendStreamEvent({ name, data, at: clock });
const offeredOnA2p5 = WILDFIRE_CLAIM_MAP.claims.filter((c) => {
  const rev = c.reveal.kind === "see-counterpart" ? WILDFIRE_CLAIM_MAP.claims.find((x) => x.id === (c.reveal as { counterpart: string }).counterpart)!.reveal : c.reveal;
  return rev.kind === "conditions" && rev.availableOn.some((o) => o.page === "a2p5");
});

describe("wildfire's facts member (plan 019 F2)", () => {
  it("folds the page's completed runs through deriveRuns, and reads an open run with the run tracker", () => {
    const r = newRecord();
    expect(wildfireFacts.runOpen(r.entries())).toBe(false);
    ev(r, "SimulationStarted", STARTED);
    expect(wildfireFacts.runOpen(r.entries())).toBe(true);
    ev(r, "SimulationEnded", ENDED);
    expect(wildfireFacts.runOpen(r.entries())).toBe(false);
    const fold = wildfireFacts.fold(r.entries(), "a2p5");
    expect(fold.runs).toEqual(deriveRuns(r.entries()));
    expect(fold.runs).toHaveLength(1);
    expect(wildfireFacts.fold(r.entries(), "a2p3").runs).toEqual([]);
    // No pause-past-peak and no series reader; the seen-enough guess is labelled provisional (OD9).
    expect(wildfireFacts.pausedPastPeak).toBeUndefined();
    expect(wildfireFacts.series).toBeUndefined();
    expect(wildfireFacts.seenEnough.provisional).toBe(true);
  });

  it("OD9 (provisional): a natural end meets every claim the page's claims map offers, once per run; a cannot-show claim never", () => {
    const r = newRecord();
    ev(r, "SimulationStarted", STARTED);
    const end = r.appendStreamEvent({ name: "SimulationEnded", data: ENDED, at: clock });
    const startSeq = r.entries().find((e) => e.kind === "student-event" && e.name === "SimulationStarted")!.seq;
    const moments = deriveWildfireSeenEnough(r.entries(), WILDFIRE_CLAIM_MAP);
    expect(moments.map((m) => m.claim)).toEqual(offeredOnA2p5.map((c) => c.id));
    expect(moments.length).toBeGreaterThan(0);
    expect(moments.every((m) => m.how === "natural end" && m.condition === WILDFIRE_SEEN_ENOUGH_CONDITION && m.run === 1 && m.startedSeq === startSeq && m.page === "a2p5")).toBe(true);
    expect(moments.every((m) => m.seq === end!.seq && m.courseSeq === end!.seq)).toBe(true);
    expect(moments.some((m) => m.claim === "ST-W-007")).toBe(false);
    expect(moments.some((m) => m.claim === "ST-W-012")).toBe(true);
  });

  it("OD9 (provisional): a pause meets the moment only when every zone's last burn rate is 0 and something burned; a restart is no moment", () => {
    expect(fireStoppedSpreading(stopped(zone(0, 10, [0.1, 0]), zone(1, 0, [0])))).toBe(true);
    expect(fireStoppedSpreading(stopped(zone(0, 10, [0.1, 0.02]), zone(1, 5, [0])))).toBe(false);
    expect(fireStoppedSpreading(stopped(zone(0, 0, [0]), zone(1, 0, [0])))).toBe(false);
    expect(fireStoppedSpreading(stopped(zone(0, 10, []), zone(1, 5, [0])))).toBe(false);
    expect(fireStoppedSpreading(null)).toBe(false);
    const r = newRecord();
    ev(r, "SimulationStarted", STARTED);
    ev(r, "SimulationStopped", stopped(zone(0, 10, [0.1, 0.05]), zone(1, 5, [0.1])));
    expect(deriveWildfireSeenEnough(r.entries(), WILDFIRE_CLAIM_MAP)).toEqual([]);
    ev(r, "SimulationStarted", STARTED);
    const pause = r.appendStreamEvent({ name: "SimulationStopped", data: stopped(zone(0, 10, [0.1, 0]), zone(1, 5, [0])), at: clock });
    const moments = deriveWildfireSeenEnough(r.entries(), WILDFIRE_CLAIM_MAP);
    expect(moments).toHaveLength(offeredOnA2p5.length);
    expect(moments.every((m) => m.how === "pause" && m.run === null && m.seq === pause!.seq)).toBe(true);
    // The same run's natural end later adds nothing (one moment per claim per run), but the run's number is read then.
    ev(r, "SimulationStarted", STARTED);
    ev(r, "SimulationEnded", ENDED);
    const after = deriveWildfireSeenEnough(r.entries(), WILDFIRE_CLAIM_MAP);
    expect(after.map((m) => [m.how, m.run, m.seq])).toEqual(moments.map((m) => ["pause", 1, pause!.seq]));
    // A restarted run is abandoned: no moment.
    const r2 = newRecord();
    ev(r2, "SimulationStarted", STARTED);
    ev(r2, "SimulationRestarted");
    expect(deriveWildfireSeenEnough(r2.entries(), WILDFIRE_CLAIM_MAP)).toEqual([]);
  });

  it("reads neither the causal engine nor a feature (the engine's facts stay its own: plan 019 F2's bail-out)", () => {
    const src = readFileSync(new URL("./index.ts", import.meta.url), "utf8");
    const imports = [...src.matchAll(/from "([^"]+)"/g)].map((m) => m[1]);
    expect(imports).toEqual(["@hazbot/contracts", "../../../evidence/runs", "../run-data"]);
    expect(src).toContain("PROVISIONAL");
  });
});
