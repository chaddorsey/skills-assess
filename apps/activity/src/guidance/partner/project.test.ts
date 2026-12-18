// Plan 033, unit F1: compact evidence and the partner projection, offline. The pinned limits, the two windows, the
// loss accounting, acknowledgement, and the packet against the pinned partner schema.
import Ajv from "ajv";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { wildfireReading } from "../adapters/wildfire";
import { floodReading } from "../adapters/flood";
import { AP_WINDOW_MS, CONTEXT_MAX_BYTES, INTERVAL_MAX_EVENTS, advanceAck, apWindow, fitInterval, lossOf, normalize, scopedWindow, utf8Bytes, type Observation } from "../compact";
import { SYNTHETIC_ASSIGNMENT, compareFixture } from "../compare";
import { guardNetwork } from "../../engine/external/world.testkit";
import { readInvestigation } from "../read";
import type { ReplayFixture } from "../replay";
import { clipFeedback, projectContext, type ProjectInput } from "./project";
import { createReceiptLedger } from "./receipts";
import { AP_LIMITS } from "./types";

guardNetwork();

const ROOT = new URL("../../../../../", import.meta.url);
const fixture = (id: string): ReplayFixture => JSON.parse(readFileSync(new URL(`fixtures/guidance/${id}.json`, ROOT), "utf8")) as ReplayFixture;
// The plan's own stress rows (docs/design/guidance-v1/mode-trials.json): [ms, name, run, zone, field, value].
const TRIALS = (JSON.parse(readFileSync(new URL("docs/design/guidance-v1/mode-trials.json", ROOT), "utf8")) as { events: [number, string, string, string | null, string | null, string | number | null][] }).events;
const rows = (xs: typeof TRIALS): Observation[] => xs.map(([ms, name, run, zone, field, value], i) => ({ seq: i + 1, ms, name, actor: "student", run, zone, field, value }));

function input(id: string, over: Partial<ProjectInput> = {}, entries?: readonly EvidenceEntry[]): ProjectInput {
  const f = fixture(id);
  const step = f.steps[0]!;
  const prefix = (entries ?? f.entries).filter((e) => e.seq <= step.throughSeq);
  const inv = readInvestigation(prefix, { page: f.page, adapter: f.sim === "wildfire-model" ? wildfireReading : floodReading, ui: step.ui, capabilities: f.capabilities, ...(step.goal ? { goal: step.goal } : {}) });
  return { inv, events: scopedWindow(normalize(prefix, f.page)), assignment: SYNTHETIC_ASSIGNMENT, visit: "visit-1", epoch: "epoch-1", fromRevision: 0, turn: 1, opportunityId: "opportunity-1", t0: 1_795_154_100_000, targets: ["graph-tab", "setup-button"], operations: ["highlight", "focus", "tour"], flags: { learnerRequestActive: false, typing: false, guidanceActive: false }, capture: "synthetic", ...over };
}
const ok = (p: ReturnType<typeof projectContext>) => {
  if (!p.ok) throw new Error(`projection unsupported: ${p.unsupported}`);
  return p;
};

describe("the three-second forwarding window (Activity Player compatibility)", () => {
  it("is fixed from the first event: a later event of the same action does not move the deadline", () => {
    expect(AP_WINDOW_MS).toBe(3000);
    const same = [0, 2999, 3001].map((ms) => [ms, ...TRIALS[0]!.slice(1)] as (typeof TRIALS)[number]);
    expect(apWindow(rows(same)).map((x) => x.ms)).toEqual([2999, 3001]);
    expect(apWindow(rows(same))[0]!.source).toEqual([1, 2]);
  });
  it("keeps the latest payload per action name, so a two-run burst loses a completion", () => {
    const burst = rows(TRIALS.slice(0, 10));
    const base = apWindow(burst);
    expect(base).toHaveLength(4);
    expect(base.filter((e) => e.name === "SimulationEnded")).toHaveLength(1);
    expect(lossOf("ap-window", burst, base)).toMatchObject({ source: 10, kept: 4, replaced: 6, runCompletionsSource: 2, runCompletionsKept: 1 });
  });
});

describe("the Hazbot scoped profile", () => {
  const burst = rows(TRIALS.slice(0, 10));
  const rich = scopedWindow(burst);
  it("a two-run burst inside three seconds keeps both completions, in source order", () => {
    expect(rich.filter((e) => e.name === "SimulationEnded")).toHaveLength(2);
    expect(rich.map((x) => x.seq)).toEqual([3, 4, 5, 6, 7, 8, 9, 10]);
    expect(lossOf("hazbot-scoped", burst, rich)).toMatchObject({ kept: 8, replaced: 2, runCompletionsKept: 2, foldedSeqs: [1, 2] });
  });
  it("identical actions in two zones stay distinct; a slider sweep keeps its last value, its first and its source seqs", () => {
    const wind = rich.filter((e) => e.name === "WindUpdated" && e.run === "A");
    expect(wind.map((e) => [e.zone, e.value])).toEqual([["west", 5], ["east", 0]]);
    expect(wind[1]).toMatchObject({ source: [1, 2, 4], first: 0, value: 0 });
  });
  it("commitments are never merged: two claim commits and an attachment all survive", () => {
    expect(scopedWindow(rows(TRIALS)).slice(-3).map((x) => [x.name, x.value])).toEqual([["ClaimCommitted", 1], ["EvidenceAttached", 1], ["ClaimCommitted", 2]]);
  });
  it("native entries normalize with run aliases and never read learner writing", () => {
    const f = fixture("wind-slope-burst");
    const obs = normalize(f.entries, f.page);
    expect(obs.filter((o) => o.name === "SimulationEnded").map((o) => o.run)).toEqual(["A", "B"]);
    expect(new Set(obs.map((o) => o.actor))).toEqual(new Set(["student"]));
    expect(obs.at(-1)!.ms).toBeLessThanOrEqual(1400);
  });
});

describe("the bounded interval and the acknowledged cursor", () => {
  it("keeps at most twelve events, folding the oldest settings first, then other logs, then run completions; the opportunity stays last", () => {
    expect(INTERVAL_MAX_EVENTS).toBe(12);
    const opportunity = { name: "APOpportunityObserved" };
    const events = [...scopedWindow(rows(TRIALS.slice(0, 10))), ...Array.from({ length: 8 }, () => ({ name: "Sample" })), opportunity];
    const fit = fitInterval(events)!;
    expect(fit.keep).toHaveLength(12);
    expect(fit.folded.slice(0, 4).map((x) => x.name)).toEqual(["WindUpdated", "WindUpdated", "WindUpdated", "ZoneUpdated"]);
    expect(fit.keep.filter((x) => x.name === "SimulationEnded")).toHaveLength(2);
    expect(fit.keep.at(-1)).toBe(opportunity);
  });
  it("a byte limit folds too, and a turn that cannot fit at all is not grounded (null)", () => {
    const events = [{ name: "WindUpdated", pad: "x".repeat(50) }, { name: "SimulationEnded" }, { name: "APOpportunityObserved" }];
    expect(fitInterval(events, utf8Bytes(events) - 1)!.folded).toHaveLength(1);
    expect(fitInterval(events, 1)).toBeNull();
  });
  it("the cursor advances only on a matched acceptance in the same epoch, forward, never beyond what was sent", () => {
    for (const [epoch, to, outcome, expected] of [["a", 9, "suppressed", 9], ["a", 9, "no_reply", 9], ["b", 9, "reply", 3], ["a", 10, "reply", 3], ["a", 2, "reply", 3], ["a", 9, "failure", 3], ["a", 6, "reply", 6], ["a", 9, "unknown", 3]] as const) {
      expect(advanceAck("a", 3, 9, { epoch, to, outcome }), `${epoch} ${to} ${outcome}`).toBe(expected);
    }
    expect(advanceAck("a", 3, 9, null)).toBe(3);
  });
});

describe("the partner packet", () => {
  it("validates against the pinned ap.context.v1 schema", () => {
    const dir = new URL("fixtures/guidance/partner/schemas/", ROOT);
    expect(existsSync(new URL("ap.context.v1.schema.json", dir))).toBe(true);
    const check = new Ajv({ allErrors: true }).compile(JSON.parse(readFileSync(new URL("ap.context.v1.schema.json", dir), "utf8")) as object);
    for (const id of ["wildfire-a2p3-base", "wind-slope-isolation", "wind-slope-burst"]) {
      const p = ok(projectContext(input(id)));
      expect(check(p.packet), `${id}: ${JSON.stringify(check.errors)}`).toBe(true);
    }
  });
  it("holds at most twelve scalar snapshot fields and says which were dropped", () => {
    const p = ok(projectContext(input("wind-slope-isolation")));
    expect(Object.keys(p.packet.interactive_context.snapshot)).toHaveLength(AP_LIMITS.snapshotFields);
    expect(p.loss.snapshotFieldsDropped).toEqual(["goalKind", "goalFocal"]);
    for (const v of Object.values(p.packet.interactive_context.snapshot)) expect(v === null || ["string", "number", "boolean"].includes(typeof v)).toBe(true);
    expect(p.packet.interactive_context.snapshot).toMatchObject({ runA: "A", runB: "B", completedRuns: 2, windChanged: true, slopeChanged: true, otherSettingsMatched: true });
  });
  it("cuts strings at 64 characters, counted in characters, and reports each one", () => {
    const f = fixture("wind-slope-isolation");
    const long = "山".repeat(80);
    const entries = [...f.entries.slice(0, -1), { ...f.entries.at(-2)!, seq: 900, name: "ZoneUpdated", data: { zone: 0, terrain: long } }, { ...f.entries.at(-1)!, seq: 901 }] as EvidenceEntry[];
    const p = ok(projectContext({ ...input("wind-slope-isolation"), events: scopedWindow(normalize(entries, f.page)) }));
    const detail = p.packet.between_turn_activity.events.find((e) => e.event_id === "obs-900")!.details.terrain as string;
    expect([...detail]).toHaveLength(64);
    expect(p.loss.stringsTruncated).toEqual(["event.900.terrain"]);
  });
  it("declares at most sixteen targets and only the three operations", () => {
    const p = ok(projectContext(input("wildfire-a2p3-base", { targets: Array.from({ length: 20 }, (_, i) => `target-${i}`) })));
    expect(p.packet.interactive_context.capabilities.target_ids).toHaveLength(16);
    expect(p.loss.targetsDropped).toBe(4);
    expect(p.packet.interactive_context.capabilities.operations).toEqual(["highlight", "focus", "tour"]);
  });
  it("feedback is at most four items of 512 characters (and this prototype sends none)", () => {
    expect(clipFeedback(Array.from({ length: 6 }, () => "y".repeat(600)))).toMatchObject({ dropped: 2, truncated: 4 });
    expect(clipFeedback(["a".repeat(600)]).kept[0]!.text).toHaveLength(512);
    expect(ok(projectContext(input("wildfire-a2p3-base"))).packet.feedback_context).toEqual([]);
  });
  it("measures the packet in UTF-8 bytes, and a packet over the limit is not sent", () => {
    expect(utf8Bytes("🔥")).toBe(4);
    expect(utf8Bytes("🔥".repeat(6200))).toBeGreaterThan(CONTEXT_MAX_BYTES);
    const p = ok(projectContext(input("wind-slope-burst")));
    expect(p.loss.bytes).toBe(utf8Bytes(p.packet));
    expect(p.loss.bytes).toBeLessThanOrEqual(AP_LIMITS.contextBytes);
    const huge = projectContext({ ...input("wildfire-a2p3-base"), assignment: { ...SYNTHETIC_ASSIGNMENT, task_prompt: "🔥".repeat(7000) } });
    expect(huge).toEqual({ ok: false, unsupported: "cannot-fit" });
  });
  it("lost facts become explicit unknowns (null) and are counted, never guessed", () => {
    const f = fixture("wildfire-a2p3-base");
    const blind = readInvestigation(f.entries, { page: f.page, adapter: wildfireReading, ui: f.steps[0]!.ui, capabilities: { ...f.capabilities, graphTelemetry: false, graph: false }, goal: f.steps[0]!.goal! });
    const p = ok(projectContext({ ...input("wildfire-a2p3-base"), inv: blind }));
    expect(p.packet.interactive_context.snapshot).toMatchObject({ comparisonInspected: null, comparisonAvailable: null, runA: null });
    expect(p.loss.unknownFacts).toEqual(expect.arrayContaining(["comparisonInspected", "comparisonAvailable", "runA", "windChanged"]));
  });
  it("the interval folds past twelve events with the opportunity last, and counts what it folded", () => {
    const p = ok(projectContext(input("wind-slope-burst")));
    const events = p.packet.between_turn_activity.events;
    expect(events).toHaveLength(12);
    expect(events.at(-1)).toMatchObject({ name: "APOpportunityObserved", actor: "system", details: { completed_run: true, typing: false } });
    expect(events.filter((e) => e.name === "SimulationEnded")).toHaveLength(2);
    expect(p.loss.eventsFolded).toBe(15);
    expect(p.packet.between_turn_activity.completeness.dropped).toBe(15);
    expect(p.packet.between_turn_activity.to_revision).toBe("12");
    expect(events.map((e) => Number(e.observation_cursor))).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
  });
  it("an empty prompt, origin activity_player, reason run_completed, a stable opportunity id", () => {
    const p = ok(projectContext(input("wildfire-a2p3-base")));
    expect(p.packet.trigger).toEqual({ kind: "system_event", origin: "activity_player", opportunity_id: "opportunity-1", reason: "run_completed" });
    expect(JSON.stringify(p.packet)).not.toContain("learner_text");
  });
  it("is not built without an assignment, or for a boundary the contract does not carry (a storyboard review is never disguised as a run)", () => {
    expect(projectContext(input("wildfire-a2p3-base", { assignment: null }))).toEqual({ ok: false, unsupported: "unknown-assignment" });
    expect(projectContext(input("flood-storyboard-synthesize"))).toEqual({ ok: false, unsupported: "boundary-not-a-completed-run" });
  });
  it("carries nothing a learner wrote, no session id and no item id", () => {
    const f = fixture("wind-slope-isolation");
    const planted = [...f.entries.slice(0, 3), { seq: 3.5, at: f.entries[2]!.at, rung: f.page, kind: "thinking", box: "think", version: 1, previousSeq: null, text: "CANARY-LEARNER-TEXT-7f3a", because: "CANARY-LEARNER-TEXT-7f3a", frame: null, evidence: [], ideaSource: "student", claim: "claim-1", form: "claim", kept: false }, ...f.entries.slice(3)] as EvidenceEntry[];
    const text = JSON.stringify(ok(projectContext(input("wind-slope-isolation", {}, planted))).packet);
    expect(text).not.toContain("CANARY");
    expect(text).not.toContain("fixture-guidance");
    expect(text).not.toContain("claim-1");
  });
});

describe("retry, duplicate receipts, session rotation", () => {
  it("retry: projecting the same frozen state again gives the same body and fingerprint (the original body is what is resent)", () => {
    const a = ok(projectContext(input("wind-slope-isolation")));
    const b = ok(projectContext(input("wind-slope-isolation")));
    expect(JSON.stringify(b.packet)).toBe(JSON.stringify(a.packet));
    expect(b.fingerprint).toBe(a.fingerprint);
    expect(ok(projectContext(input("wind-slope-isolation", { turn: 2 }))).fingerprint).not.toBe(a.fingerprint);
  });
  it("duplicate receipt: the same receipt twice changes nothing; a different status for a recorded phase is a conflict", () => {
    const ledger = createReceiptLedger();
    const r = { exchangeId: "x1", component: "message", step: "", phase: "final", status: "rendered", atMs: 10 } as const;
    expect(ledger.record({ ...r, phase: "reserved", status: "ok" })).toBe("recorded");
    expect(ledger.unsettled()).toHaveLength(1);
    expect(ledger.record(r)).toBe("recorded");
    expect(ledger.record(r)).toBe("duplicate");
    expect(ledger.record({ ...r, status: "stale" })).toBe("conflict");
    expect(ledger.finalOf("x1", "message")).toBe("rendered");
    expect(ledger.all()).toHaveLength(2);
    expect(ledger.unsettled()).toEqual([]);
    // Restored after a reload: the same ledger, and still one presentation.
    expect(createReceiptLedger(ledger.all()).record(r)).toBe("duplicate");
  });
  it("session rotation: a new capture epoch starts its own cursor, and an old epoch's receipt does not advance it", () => {
    const first = ok(projectContext(input("wind-slope-isolation", { epoch: "epoch-1" })));
    const rotated = ok(projectContext(input("wind-slope-isolation", { epoch: "epoch-2", fromRevision: 0 })));
    expect(rotated.packet.between_turn_activity.capture_epoch).toBe("epoch-2");
    expect(rotated.packet.envelope.trace.investigation_id).not.toBe(first.packet.envelope.trace.investigation_id);
    const sentTo = Number(rotated.packet.between_turn_activity.to_revision);
    expect(advanceAck("epoch-2", 0, sentTo, { epoch: "epoch-1", to: sentTo, outcome: "reply" })).toBe(0);
    expect(advanceAck("epoch-2", 0, sentTo, { epoch: "epoch-2", to: sentTo, outcome: "reply" })).toBe(sentTo);
  });
});

describe("local full, local compact, partner compact", () => {
  it("on a burst the AP-style window changes the LOCAL decision and the scoped profile does not: the difference is information loss", () => {
    const c = compareFixture(fixture("wind-slope-burst"), null);
    expect(c).toMatchObject({ localFull: "pick:identify-extra-difference", localCompactAp: "wait:no-opportunity", localCompactScoped: "pick:identify-extra-difference" });
    expect(c.loss.ap).toMatchObject({ runCompletionsSource: 2, runCompletionsKept: 1 });
    expect(c.loss.scoped).toMatchObject({ runCompletionsKept: 2 });
  });
  it("at an ordinary pace both windows keep what the decision needs; an unsupported boundary is reported as unsupported, not as silence", () => {
    expect(compareFixture(fixture("wind-slope-isolation"), null)).toMatchObject({ localFull: "pick:identify-extra-difference", localCompactAp: "pick:identify-extra-difference", localCompactScoped: "pick:identify-extra-difference" });
    expect(compareFixture(fixture("flood-storyboard-cite"), null).partnerCompact).toBe("unsupported:boundary-not-a-completed-run");
    const recorded = JSON.parse(readFileSync(new URL("fixtures/guidance/wind-slope-partner.partner.json", ROOT), "utf8"));
    expect(compareFixture(fixture("wind-slope-partner"), recorded)).toMatchObject({ localFull: "wait:goal-optimization", partnerCompact: "partner:reply" });
  });
});
