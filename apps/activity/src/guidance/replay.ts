// Plan 033, unit G4 (docs/completion/033-G4.md): deterministic replay. A fixture (fixtures/guidance/<id>.json: native
// entries and steps) is run through the real reader, detectors, selector and coordinator with a memory journal and a
// clock taken from the entries' own stamps. The result is a TRACE: for each step, what was visible, what else it could
// have meant, what was excluded, what was on offer, who owned the decision, what was decided, and what was (planned
// to be) presented; then, kept visibly apart, what the learner did afterwards.
//
// Nothing here reads the fixture's expected file: a replay cannot see the answer. Nothing is dispatched; there is no
// dispatcher. Two replays of one fixture give identical bytes.
import { INTERACTION_SCHEMA, type DecisionCode, type EvidenceEntry, type GuidanceSession, type JournalHeader, type JournalRow, type PartnerOutcome } from "@hazbot/contracts";
import { floodReading } from "./adapters/flood";
import { wildfireReading } from "./adapters/wildfire";
import { GUIDANCE_CATALOG_DIGEST } from "./catalog";
import { createCoordinator } from "./coordinator";
import { createMemorySink } from "./journal";
import { resolveGuidance } from "./mode";
import type { Capabilities, StatedGoal, UiState } from "./read";

export interface ReplayFixture {
  readonly id: string;
  readonly about: string;
  readonly sim: "wildfire-model" | "flooding-model";
  readonly page: string;
  readonly mode: "shadow" | "local" | "partner" | "collaborative";
  readonly partner: string | null;
  readonly capabilities: Capabilities;
  readonly steps: readonly { readonly label: string; readonly throughSeq: number; readonly phase: "decide" | "recheck"; readonly ui: UiState; readonly goal: StatedGoal | null }[];
  readonly entries: readonly EvidenceEntry[];
  // Unit R1: draft questions may be asked in this scenario. Absent on every earlier fixture.
  readonly drafts?: true;
}
// A recorded partner's outcomes, by step label (the full exchange is unit F2's; here only its outcome is needed).
export interface RecordedOutcomes {
  readonly outcomes: { readonly [label: string]: PartnerOutcome };
}

export interface TraceStep {
  readonly label: string;
  readonly phase: "decide" | "recheck";
  readonly cutoff: { readonly throughSeq: number; readonly uiRevision: string };
  readonly evidence: { readonly boundary: string; readonly runs: number; readonly runOpen: boolean; readonly graphInspected: boolean; readonly claims: readonly string[]; readonly frames: number; readonly drawer: number; readonly goal: string };
  readonly detected: readonly { readonly rule: string; readonly focus: string; readonly confidence: string; readonly basis: readonly number[] }[];
  readonly alternatives: readonly string[];
  readonly exclusions: readonly string[];
  readonly owner: string;
  readonly offered: readonly string[];
  readonly omitted: readonly string[];
  readonly code: DecisionCode;
  readonly local: DecisionCode | null;
  readonly presentation: string;
}
export interface Trace {
  readonly fixture: string;
  readonly about: string;
  readonly session: Pick<GuidanceSession, "mode" | "owner" | "transport" | "condition" | "delivery" | "allowancePerVisit">;
  readonly steps: readonly TraceStep[];
  readonly reservations: number;
  // Actions dispatched to the page by the replay. Always empty: a replay has no dispatcher.
  readonly dispatched: readonly { readonly type: string }[];
  // What the learner did after the last step's cutoff, read only AFTER every decision was made.
  readonly later: readonly { readonly seq: number; readonly what: string }[];
  readonly journal: readonly JournalRow[];
}

export const sessionFor = (mode: ReplayFixture["mode"]): GuidanceSession => ({ ...resolveGuidance(`?guidance=${mode}${mode === "partner" || mode === "collaborative" ? "&guidance-transport=recorded" : ""}`).session, catalogDigest: GUIDANCE_CATALOG_DIGEST });

const partnerOffer = (rows: readonly JournalRow[], opportunityId: string | null): { offered: string[]; omitted: string[] } => {
  const row = rows.find((x) => x.opportunityId === opportunityId && x.payload.type === "decision" && x.payload.source === "partner");
  return row && row.payload.type === "decision" ? { offered: [...row.payload.offered], omitted: row.payload.omitted.map((x) => `${x.id}:${x.reason}`) } : { offered: [], omitted: [] };
};

const describe = (e: EvidenceEntry): string =>
  e.kind === "student-event" ? `${e.actor}:${e.name}` : e.kind === "thinking" ? `claim-version:${e.claim ?? "box"}` : e.kind === "storyboard" ? `storyboard:${e.op}` : e.kind;

export function replayFixture(f: ReplayFixture, recorded: RecordedOutcomes | null = null): Trace {
  const session = sessionFor(f.mode);
  const header: JournalHeader = { schema: INTERACTION_SCHEMA, generation: "gen-replay", visit: "visit-1", build: "replay", sim: f.sim, task: f.page, session, clock: "fake", observation: { renderCallbacks: "none" } };
  const sink = createMemorySink(header);
  const adapter = f.sim === "wildfire-model" ? wildfireReading : floodReading;
  // Unit R1: a fixture may allow draft questions and have the family on the page; the earlier fixtures do neither,
  // and their coordinator is built exactly as before.
  const coordinator = createCoordinator({ sink, session, adapter, page: f.page, capabilities: f.capabilities, ...(f.drafts === true ? { drafts: true } : {}), ...((f.capabilities.family ?? []).length > 0 ? { family: true } : {}) });
  const t0 = f.entries[0]?.at ?? 0;
  const steps: TraceStep[] = [];
  for (const s of f.steps) {
    const prefix = f.entries.filter((e) => e.seq <= s.throughSeq);
    const input = { prefix, ui: s.ui, goal: s.goal, elapsedMs: (prefix.at(-1)?.at ?? t0) - t0 };
    const before = coordinator.reservations();
    if (s.phase === "decide") {
      const r = coordinator.decide(input);
      const inv = r.reading;
      steps.push({
        label: s.label,
        phase: "decide",
        cutoff: { throughSeq: s.throughSeq, uiRevision: s.ui.revision },
        evidence: {
          boundary: inv.boundary.kind,
          runs: inv.runs.length,
          runOpen: inv.runOpen,
          graphInspected: inv.graph.studentInspected,
          claims: inv.claims.map((c) => `${c.id}@${c.versionSeq}${c.committed ? "" : ":draft"}:cites${c.citedRuns.length + c.citedItems.length}`),
          frames: inv.story?.frames.length ?? 0,
          drawer: inv.story?.drawer.length ?? 0,
          goal: inv.goal.status === "confirmed" ? `${inv.goal.kind}:${inv.goal.focal}` : "uncertain",
        },
        detected: r.decision.finding ? [{ rule: r.decision.finding.rule, focus: r.decision.finding.focus, confidence: r.decision.finding.confidence, basis: r.decision.finding.basis }] : [],
        alternatives: [...(r.decision.finding?.competing ? [r.decision.finding.competing] : []), ...r.decision.losing.map((x) => `also-found:${x}`)],
        exclusions: sink.rows().filter((x) => x.opportunityId === r.opportunityId && x.payload.type === "eligibility").flatMap((x) => (x.payload.type === "eligibility" ? x.payload.exclusions : [])),
        owner: r.owner,
        // The options the OWNER was offered: the partner's are the catalog's AP-expressible moves, not the local rule's.
        offered: r.owner === "partner" ? partnerOffer(sink.rows(), r.opportunityId).offered : r.decision.offer.offered.map((x) => `${x.move}=${x.realization}`),
        omitted: r.owner === "partner" ? partnerOffer(sink.rows(), r.opportunityId).omitted : r.decision.offer.omitted.map((x) => `${x.id}:${x.reason}`),
        code: r.code,
        local: r.owner === "local" ? null : r.local,
        presentation: "none",
      });
    } else {
      const outcome = recorded?.outcomes[s.label];
      const r = coordinator.recheck(input, outcome ? { outcome } : undefined);
      const reserved = coordinator.reservations() > before;
      steps.push({
        label: s.label,
        phase: "recheck",
        cutoff: { throughSeq: s.throughSeq, uiRevision: s.ui.revision },
        evidence: steps.at(-1)!.evidence,
        detected: [],
        alternatives: [],
        exclusions: [],
        owner: steps.at(-1)!.owner,
        offered: [],
        omitted: [],
        code: r?.code ?? "wait:no-opportunity",
        local: null,
        presentation: reserved ? (session.delivery ? "reserved" : "reserved; planned only (this session cannot deliver)") : "none",
      });
    }
  }
  const last = f.steps.at(-1)?.throughSeq ?? 0;
  return {
    fixture: f.id,
    about: f.about,
    session: { mode: session.mode, owner: session.owner, transport: session.transport, condition: session.condition, delivery: session.delivery, allowancePerVisit: session.allowancePerVisit },
    steps,
    reservations: coordinator.reservations(),
    dispatched: [],
    later: f.entries.filter((e) => e.seq > last).map((e) => ({ seq: e.seq, what: describe(e) })),
    journal: sink.rows(),
  };
}

// The trace as text, for a terminal and a completion note. The later work is printed after every decision, under its
// own heading, so it cannot be mistaken for something a decision knew.
export function renderTrace(t: Trace): string {
  const out: string[] = [];
  out.push(`FIXTURE  ${t.fixture}`, `         ${t.about}`, `SESSION  mode ${t.session.mode} · owner ${t.session.owner} · transport ${t.session.transport} · condition ${t.session.condition} · delivery ${t.session.delivery ? "on" : "off"} · allowance ${t.session.allowancePerVisit}/visit`, "");
  for (const s of t.steps) {
    out.push(`STEP     ${s.label}  (${s.phase}; native seq <= ${s.cutoff.throughSeq}; ui ${s.cutoff.uiRevision})`);
    if (s.phase === "decide") {
      const e = s.evidence;
      out.push(`  evidence      boundary ${e.boundary}; runs ${e.runs}${e.runOpen ? " (one in progress)" : ""}; graph inspected by student: ${e.graphInspected ? "yes" : "no"}; goal ${e.goal}`);
      if (e.claims.length > 0 || e.frames > 0 || e.drawer > 0) out.push(`                claims ${e.claims.join(", ") || "none"}; story frames ${e.frames}; drawer ${e.drawer}`);
      out.push(`  detected      ${s.detected.map((d) => `${d.rule} on ${d.focus} (${d.confidence}; rests on seqs ${d.basis.join(", ")})`).join("; ") || "nothing"}`);
      out.push(`  alternatives  ${s.alternatives.join("; ") || "none recorded"}`);
      out.push(`  hard checks   ${s.exclusions.length > 0 ? `excluded: ${s.exclusions.join(", ")}` : "passed"}`);
      out.push(`  options       ${s.offered.join(", ") || "wait only"}${s.omitted.length > 0 ? `   (left out: ${s.omitted.join(", ")})` : ""}`);
      out.push(`  owner         ${s.owner}`);
    }
    out.push(`  decision      ${s.code}${s.local !== null ? `   (local selector, passively, on the same reading: ${s.local})` : ""}`);
    out.push(`  presentation  ${s.presentation}`, "");
  }
  out.push(`RESERVATIONS ${t.reservations}    ACTIONS DISPATCHED ${t.dispatched.length}`, "");
  out.push("LATER (after the last cutoff; no decision above could see this)");
  out.push(...(t.later.length > 0 ? t.later.map((l) => `  seq ${l.seq}  ${l.what}`) : ["  nothing further in the record"]));
  return out.join("\n") + "\n";
}
