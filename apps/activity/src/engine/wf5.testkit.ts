// Plan 020, unit WF5 (docs/completion/020-WF5.md): the six scenarios of unit WF4's study
// (docs/completion/020-WF4-data/wf4-demo.test.ts; the review sheet docs/pedagogy/review/wildfire-engine-claim-cards-2026-12-11.md,
// WE-1..WE-6) as record builders, shared by engine/wf5.test.ts (the engine's reading, switch on and off) and
// evidence/card-moves.test.ts (the common card-move fold and reporting's unchanged results).
//
// Each builder writes a synthetic a2p4 (wind page) record with the REAL record (fixtures/wildfire-model/engine/generate.ts
// `Session`) and the REAL claim-card plans (evidence/claims.ts), exactly as wf4-demo.test.ts does: run 1 at 0 mph, run 2
// at 20 mph with the sparks unchanged (the page's fair test, 020-WF1), then the student opens the graph. Test-only: no
// product module imports this file.
import type { EvidenceEntry } from "@hazbot/contracts";
import { DEFAULT_ZONE, RESULTS, Session, SPARK_A, SPARK_B } from "../../../../fixtures/wildfire-model/engine/generate";
import { planClaimEdit, planMakeClaim, planNewClaim, planStillInvestigating } from "../evidence/claims";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";

const { FLAT_1, FLAT_2, MEDIUM } = RESULTS;
export const A2P4 = "a2p4";
export const A2P3 = "a2p3";
const ZONES = [DEFAULT_ZONE, DEFAULT_ZONE];
const SPARKS = [SPARK_A, SPARK_B];

export const add = (s: Session, d: unknown): EvidenceEntry => {
  if (d === null || d === undefined) throw new Error("the plan refused (null draft)");
  return s.record.append(d as Parameters<Session["record"]["append"]>[0]);
};

const lastStart = (s: Session): number => s.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1)!.seq;

// Run 1 at 0 mph, run 2 at 20 mph, the sparks in the same place: run 2 is the page's fair test (020-WF1).
export function windRuns(s: Session): { run1Start: number; run2Start: number } {
  s.sparks(SPARKS);
  s.run({ zones: ZONES, sparks: SPARKS, mph: 0 }, [FLAT_1, FLAT_2]);
  const run1Start = lastStart(s);
  s.run({ zones: ZONES, sparks: SPARKS, mph: 20 }, [MEDIUM, MEDIUM]);
  const run2Start = lastStart(s);
  s.ev("ChartTabShown");
  return { run1Start, run2Start };
}

// The run started at `startedSeq`, saved to the shelf.
export function save(s: Session, startedSeq: number): Extract<EvidenceEntry, { kind: "saved" }> {
  const id = itemOf(s.entries(), startedSeq, null)!;
  return add(s, { kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY }) as Extract<EvidenceEntry, { kind: "saved" }>;
}

const latestSeqOf = (s: Session, claim: string): number =>
  s.entries().filter((e) => e.kind === "thinking" && (e as { claim?: string }).claim === claim).at(-1)!.seq;

// The saved item attached to the card's latest version, as the card's attach control writes it.
export const attach = (s: Session, claim: string, item: string, stance: "supports" | "against"): EvidenceEntry =>
  add(s, { kind: "attachment", op: "attach", item, stance, thinkingSeq: latestSeqOf(s, claim) });

// One step of a scenario: its label and the record up to the end of it (`n` entries).
export interface Step {
  readonly label: string;
  readonly n: number;
}
export interface Scenario {
  readonly name: string;
  readonly page: string;
  readonly entries: readonly EvidenceEntry[];
  readonly steps: readonly Step[];
}

function scenario(name: string, page: string, build: (s: Session, mark: (label: string) => void) => void, startPage = page): Scenario {
  const s = new Session(`wf5-${name}`, startPage);
  const steps: Step[] = [];
  build(s, (label) => steps.push({ label, n: s.entries().length }));
  return { name, page, entries: s.entries(), steps };
}

// M1/M3 (WE-1, WE-3): a wind card before the runs; after them, a vegetation card, the wind card untouched; then the wind
// card edited.
export const M1 = (): Scenario =>
  scenario("m1", A2P4, (s, mark) => {
    add(s, planNewClaim(s.entries(), { text: "A stronger wind makes the fire spread faster.", evidence: [] }));
    windRuns(s);
    mark("runs");
    add(s, planNewClaim(s.entries(), { text: "Grass burns faster than shrub.", evidence: [] }));
    mark("second card");
    add(s, planClaimEdit(s.entries(), "claim-1", { text: "A stronger wind makes the fire spread much faster.", evidence: [] }));
    mark("first card edited");
  });

// M2a (WE-2b): "I claim" (no evidence) before the runs; "Still investigating" after them.
export const M2A = (): Scenario =>
  scenario("m2a", A2P4, (s, mark) => {
    add(s, planNewClaim(s.entries(), { text: "Wind makes the fire bigger.", evidence: [] }));
    windRuns(s);
    mark("runs");
    add(s, planStillInvestigating(s.entries(), "claim-1"));
    mark("still investigating");
  });

// M2b (WE-2a, WE-5): "I think" before the runs; run 2 saved and attached "supports it"; then "Make this a Claim".
export const M2B = (): Scenario =>
  scenario("m2b", A2P4, (s, mark) => {
    add(s, planNewClaim(s.entries(), { text: "Wind makes the fire bigger.", evidence: [] }));
    add(s, planStillInvestigating(s.entries(), "claim-1"));
    const { run2Start } = windRuns(s);
    mark("runs");
    attach(s, "claim-1", save(s, run2Start).item, "supports");
    mark("fair run attached");
    add(s, planMakeClaim(s.entries(), "claim-1"));
    mark("make this a claim");
  });

// M2b, variant (WE-5's exact rule): run 1 (0 mph, not a test of wind) attached "goes against it"; then "Make this a Claim".
export const M2B_VARIANT = (): Scenario =>
  scenario("m2b-variant", A2P4, (s, mark) => {
    add(s, planNewClaim(s.entries(), { text: "Wind makes the fire bigger.", evidence: [] }));
    add(s, planStillInvestigating(s.entries(), "claim-1"));
    const { run1Start } = windRuns(s);
    mark("runs");
    attach(s, "claim-1", save(s, run1Start).item, "against");
    mark("run 1 attached");
    add(s, planMakeClaim(s.entries(), "claim-1"));
    mark("make this a claim");
  });

// M5 (WE-5): "I claim" before the runs; the fair run saved and attached "supports it".
export const M5 = (): Scenario =>
  scenario("m5", A2P4, (s, mark) => {
    add(s, planNewClaim(s.entries(), { text: "A stronger wind makes the fire spread faster.", evidence: [] }));
    const { run2Start } = windRuns(s);
    mark("runs");
    attach(s, "claim-1", save(s, run2Start).item, "supports");
    mark("fair run attached");
  });

// M4 (WE-4, NOT built): a free-text slope card, then the wind runs.
export const M4 = (): Scenario =>
  scenario("m4", A2P4, (s, mark) => {
    add(s, planNewClaim(s.entries(), { text: "Steeper slopes make the fire spread faster.", evidence: [] }));
    windRuns(s);
    mark("runs");
  });

// M6 (WE-6): a drought card written and evidenced on a2p3; on a2p4 the wind runs, then "Make this a Claim" on it.
export const M6 = (): Scenario =>
  scenario(
    "m6",
    A2P4,
    (s, mark) => {
      add(s, planNewClaim(s.entries(), { text: "Drier land burns more.", evidence: [] }));
      add(s, planStillInvestigating(s.entries(), "claim-1"));
      s.run({ zones: [DEFAULT_ZONE, ["Plains", "Shrub", "Medium Drought"]], sparks: SPARKS }, [FLAT_1, MEDIUM]);
      attach(s, "claim-1", save(s, lastStart(s)).item, "supports");
      s.record.setRung(A2P4);
      windRuns(s);
      mark("runs");
      add(s, planMakeClaim(s.entries(), "claim-1"));
      mark("make this a claim on the a2p3 card");
    },
    A2P3,
  );

// The control: a typo made and fixed on the card after the runs (two edits in place).
export const CONTROL = (): Scenario =>
  scenario("control", A2P4, (s, mark) => {
    add(s, planNewClaim(s.entries(), { text: "Wind makes the fire bigger.", evidence: [] }));
    windRuns(s);
    mark("runs");
    add(s, planClaimEdit(s.entries(), "claim-1", { text: "Wind makes the fire biger.", evidence: [] }));
    add(s, planClaimEdit(s.entries(), "claim-1", { text: "Wind makes the fire bigger.", evidence: [] }));
    mark("typo made and fixed");
  });

// A student with one idea and no card before the runs: the first card is written after the fair run (WE-1 B: "read as
// the old box read a first save after a run").
export const FIRST_AFTER = (): Scenario =>
  scenario("first-after", A2P4, (s, mark) => {
    windRuns(s);
    mark("runs");
    add(s, planNewClaim(s.entries(), { text: "More wind, more fire.", evidence: [] }));
    mark("first card after the runs");
  });

// A card written after the runs, the fair run attached to it, then its words edited: an edit after evidence was
// attached and after no run (reporting's `after: attached`).
export const EDIT_AFTER_ATTACH = (): Scenario =>
  scenario("edit-after-attach", A2P4, (s, mark) => {
    const { run2Start } = windRuns(s);
    mark("runs");
    add(s, planNewClaim(s.entries(), { text: "More wind, more fire.", evidence: [] }));
    mark("card after the runs");
    attach(s, "claim-1", save(s, run2Start).item, "supports");
    mark("fair run attached");
    add(s, planClaimEdit(s.entries(), "claim-1", { text: "More wind, a bigger fire.", evidence: [] }));
    mark("edited");
  });

export const SCENARIOS: readonly (() => Scenario)[] = [M1, M2A, M2B, M2B_VARIANT, M5, M4, M6, CONTROL, FIRST_AFTER, EDIT_AFTER_ATTACH];

export const upTo = (sc: Scenario, label: string): readonly EvidenceEntry[] => {
  const step = sc.steps.find((x) => x.label === label);
  if (!step) throw new Error(`${sc.name}: no step "${label}"`);
  return sc.entries.slice(0, step.n);
};
