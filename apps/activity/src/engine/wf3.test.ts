// Plan 020, unit WF3 (docs/completion/020-WF3.md, "The engine"): how wildfire's rules (engine=causal) read the entries
// the claim cards write. The finding, pinned here on synthetic a2p3 records:
//  1. The claim id and form are read by NO wildfire rule: the learner state, the rows' decisions and the statement row's
//     signals over a record with claim cards are exactly those over the same record with `claim` and `form` removed.
//  2. What changes is what gets written. Every card entry is a `think` version on the page, so the rules read the cards
//     as ONE standing claim, the latest card entry being the current one: a "Still investigating" or "Make this a Claim"
//     press (a form-only version) after a fair run counts as the claim written after it (row 7 affirms; row 5 clears),
//     and a second statement after a run counts as a revision. Card entries carry no frame, so row 5 accepts any fair
//     run (as for free text) and no framed prediction signals a wish to test.
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { planMakeClaim, planNewClaim, planStillInvestigating } from "../evidence/claims";
import { DEFAULT_ZONE, RESULTS, RUNG_1, Session, SPARK_A, SPARK_B } from "../../../../fixtures/wildfire-model/engine/generate";
import { deriveFacts } from "./facts/index";
import { statementSignals } from "./facts/statements";
import { candidates, policySignals, WILDFIRE_STATEMENT_POLICY, type Decision } from "./policy/causal";
import { deriveState } from "./state/index";

const { FLAT_1, MEDIUM } = RESULTS;
const FAIR = { zones: [DEFAULT_ZONE, ["Plains", "Shrub", "Medium Drought"] as const], sparks: [SPARK_A, SPARK_B] };
type Short = [row: number, intent: string, target: string, startRung: number | null];
const short = (ds: readonly Decision[]): Short[] => ds.map((d) => [d.row, d.intent, d.target, d.startRung]);

function read(entries: readonly EvidenceEntry[], rung: string) {
  const facts = deriveFacts(entries, rung);
  const state = deriveState(entries, facts, rung, WILDFIRE_STATEMENT_POLICY.statements, WILDFIRE_STATEMENT_POLICY.nodes);
  const decisions = candidates(facts, state, { now: entries.at(-1)!.at, signals: policySignals(entries, rung) });
  return { facts, state, decisions, statement: statementSignals(entries, rung) };
}
// The same record with the claim cards' two fields removed (an old box's entries).
const bare = (entries: readonly EvidenceEntry[]): EvidenceEntry[] =>
  entries.map((e) => {
    if (e.kind !== "thinking") return e;
    const { claim: _c, form: _f, ...rest } = e as typeof e & { claim?: string; form?: string };
    return rest as EvidenceEntry;
  });
const add = (s: Session, d: ReturnType<typeof planNewClaim>) => s.record.append(d!);

describe("WF3: the claim id and form change no wildfire rule's reading", () => {
  it("state, decisions and statement signals over a record with cards equal those over the bare record, at every entry", () => {
    const s = new Session("wf3-ids", RUNG_1);
    add(s, planNewClaim(s.entries(), { text: "Drier land burns more.", evidence: [] }));
    s.run(FAIR, [FLAT_1, MEDIUM]);
    s.ev("ChartTabShown");
    add(s, planStillInvestigating(s.entries(), "claim-1"));
    add(s, planNewClaim(s.entries(), { text: "Wind matters too.", evidence: [] }));
    s.run(FAIR, [FLAT_1, MEDIUM]);
    add(s, planMakeClaim(s.entries(), "claim-1") ?? planStillInvestigating(s.entries(), "claim-2"));
    const all = s.entries();
    expect(all.filter((e) => e.kind === "thinking" && (e as { claim?: string }).claim !== undefined).length).toBeGreaterThanOrEqual(4);
    for (let n = 1; n <= all.length; n++) {
      const withIds = read(all.slice(0, n), RUNG_1);
      const without = read(bare(all.slice(0, n)), RUNG_1);
      expect(JSON.stringify(withIds), `after entry ${n}`).toBe(JSON.stringify(without));
    }
  });
});

describe("WF3: what the cards' entries mean to the rules (read as the page's one standing claim)", () => {
  it("row 5 asks after a fair run; a form-only version (Still investigating) clears it and row 7 affirms, as a written or kept version does", () => {
    const s = new Session("wf3-r5", RUNG_1);
    add(s, planNewClaim(s.entries(), { text: "more drought, more fire", evidence: [] }));
    s.run(FAIR, [FLAT_1, MEDIUM]);
    s.ev("ChartTabShown");
    expect(short(read(s.entries(), RUNG_1).decisions)).toEqual([[5, "notice", "thinking-box", 1]]);
    const still = add(s, planStillInvestigating(s.entries(), "claim-1"));
    const r = read(s.entries(), RUNG_1);
    expect(short(r.decisions)).toEqual([[7, "affirm", "thinking-box", 7]]);
    expect(r.decisions[0]!.triggerSeq).toBe(still.seq);
    expect(r.state.claim!.current).toMatchObject({ seq: still.seq, version: 2, frame: null });
  });

  it("a second statement after a run is the current claim, and counts as a revision after a run", () => {
    const s = new Session("wf3-rev", RUNG_1);
    add(s, planNewClaim(s.entries(), { text: "Drier land burns more.", evidence: [] }));
    s.run(FAIR, [FLAT_1, MEDIUM]);
    const second = add(s, planNewClaim(s.entries(), { text: "Wind matters too.", evidence: [] }));
    const r = read(s.entries(), RUNG_1);
    expect(r.state.claim!.current).toMatchObject({ seq: second.seq, version: 1, text: "Wind matters too." });
    expect(r.state.claim!.history.map((v) => v.version)).toEqual([1, 1]);
    expect(r.state.process.phases.arguing.map((o) => o.fact)).toContain("claim-revised-after-run");
  });
});
