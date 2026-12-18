// Plan 033: shared pieces for the guidance tests. Test-only: no product module imports this file.
import type { Cutoff, EvidenceEntry, GuidanceSession, JournalDraft, JournalHeader } from "@hazbot/contracts";
import { INTERACTION_SCHEMA } from "@hazbot/contracts";

export const SESSION: GuidanceSession = { mode: "shadow", owner: "none", transport: "none", condition: "observe", delivery: false, allowancePerVisit: 1, catalogDigest: "test" };
export const header = (over: Partial<JournalHeader> = {}): JournalHeader => ({
  schema: INTERACTION_SCHEMA,
  generation: "gen-1",
  visit: "visit-1",
  build: "test",
  sim: "wildfire-model",
  task: "a2p3",
  session: SESSION,
  clock: "fake",
  observation: { renderCallbacks: "none" },
  ...over,
});
export const cut = (throughSeq: number, throughJournalIndex: number, uiRevision = "ui-1"): Cutoff => ({ throughSeq, throughJournalIndex, uiRevision });

// Minimal native entries: only `seq` matters to the fold.
export const evidence = (n: number): EvidenceEntry[] =>
  Array.from({ length: n }, (_, i) => ({ seq: i + 1, at: 1000 + i, rung: "a2p3", kind: "student-event", name: "E", data: {}, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null }) as unknown as EvidenceEntry);

const OPP = "opp-1";
export const boundary = (atSeq: number, j: number, opportunityId = OPP): JournalDraft => ({ atSeq, elapsedMs: atSeq * 10, eventId: `b-${opportunityId}-${j}`, opportunityId, payload: { type: "boundary", trigger: "run-end", actor: "student", cutoff: cut(atSeq, j - 1) } });
export const detected = (atSeq: number, basis: number[], opportunityId = OPP, progressKey = "pk-1"): JournalDraft => ({
  atSeq,
  elapsedMs: atSeq * 10,
  eventId: `d-${opportunityId}-${progressKey}`,
  opportunityId,
  payload: { type: "detected", rule: "inspect", binding: "B-W-inspect-a2p3", shape: "overlooking-available-evidence", focus: "run:2", basis, confidence: "confirmed", competing: null, progressKey, missing: [] },
});
export const decision = (atSeq: number, j: number, code: JournalDraft["payload"] extends infer P ? (P extends { type: "decision"; code: infer C } ? C : never) : never, opportunityId = OPP, decisionId = "dec-1", passive = false): JournalDraft => ({
  atSeq,
  elapsedMs: atSeq * 10,
  eventId: `c-${decisionId}`,
  opportunityId,
  decisionId,
  payload: { type: "decision", source: "local", code, passive, legal: ["wait", "glance-graph-tab"], offered: ["wait", "glance-graph-tab"], omitted: [], nto: null, cutoff: cut(atSeq, j - 1) },
});
export const reservation = (atSeq: number, held = true, opportunityId = OPP): JournalDraft => ({ atSeq, elapsedMs: atSeq * 10, eventId: `r-${opportunityId}`, opportunityId, payload: { type: "reservation", held, reason: null } });
export const delivery = (atSeq: number, episodeId = "ep-1", render: "confirmed" | "unknown" | "absent" = "unknown", opportunityId = OPP): JournalDraft => ({
  atSeq,
  elapsedMs: atSeq * 10,
  eventId: `v-${episodeId}`,
  opportunityId,
  episodeId,
  payload: { type: "delivery", realization: "glance-graph-tab", presenter: "hazbot", target: "graph-tab", render, step: null, nativeSeq: null },
});
export const closure = (atSeq: number, episodeId = "ep-1", cause: "student-acted" | "declined" | "target-removed" | "ambiguous" | "withdrawn" | "expired" | "unknown" = "student-acted", eventId = `x-${episodeId}`, opportunityId = OPP): JournalDraft => ({ atSeq, elapsedMs: atSeq * 10, eventId, opportunityId, episodeId, payload: { type: "closure", cause } });
