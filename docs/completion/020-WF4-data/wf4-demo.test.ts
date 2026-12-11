// Plan 020, unit WF4 (docs/completion/020-WF4.md): EVIDENCE ONLY, not a product test. It is outside every
// tsconfig `include` and outside apps/activity's vitest `include`, so neither tsc nor the activity suite sees it.
// Run it with its own config:
//   cd apps/activity && npx vitest run --config ../../docs/completion/020-WF4-data/vitest.config.mts
// It writes docs/completion/020-WF4-data/wf4-demo-output.txt (the transcript the note and the review sheet quote).
//
// What it does: feeds small synthetic records, written by the REAL record (fixtures/wildfire-model/engine/generate.ts
// `Session`) with the REAL claim-card plans (apps/activity/src/evidence/claims.ts), to the wildfire engine's REAL folds
// (deriveFacts, deriveState, the causal rows' `candidates`, `whyNot`, `statementSignals`, `decideStatement`), on the
// wind page a2p4, and prints what the engine concludes after each step. Nothing is asserted except that the
// transcript is produced; the findings are read off the transcript.
import { writeFileSync } from "node:fs";
import { describe, it } from "vitest";
import type { EvidenceEntry, ThinkingFrame } from "@hazbot/contracts";
import { DEFAULT_ZONE, RESULTS, Session, SPARK_A, SPARK_B } from "../../../fixtures/wildfire-model/engine/generate";
import { canMakeClaim, canStillInvestigate, claimEvidence, planClaimEdit, planMakeClaim, planNewClaim, planStillInvestigating } from "../../../apps/activity/src/evidence/claims";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../../../apps/activity/src/evidence/saved";
import { deriveFacts } from "../../../apps/activity/src/engine/facts/index";
import { deriveSavedFacts } from "../../../apps/activity/src/engine/facts/saved";
import { statementSignals } from "../../../apps/activity/src/engine/facts/statements";
import { candidates, decideStatement, policySignals, whyNot, WILDFIRE_STATEMENT_POLICY, type Decision } from "../../../apps/activity/src/engine/policy/causal";
import { deriveState } from "../../../apps/activity/src/engine/state/index";
import { acrossRunWordsFor } from "../../../apps/activity/src/features/engine-words";

const OUT = new URL("./wf4-demo-output.txt", import.meta.url);
const lines: string[] = [];
const log = (s = "") => lines.push(s);

const { FLAT_1, FLAT_2, MEDIUM } = RESULTS;
const A2P4 = "a2p4";
const SEARCH = "?page=a2p4&engine=causal&notebook=1";
const ZONES = [DEFAULT_ZONE, DEFAULT_ZONE];
const SPARKS = [SPARK_A, SPARK_B];

// The engine's reading of the page now.
function read(s: Session, page = A2P4) {
  const entries = s.entries();
  const facts = deriveFacts(entries, page);
  const state = deriveState(entries, facts, page, WILDFIRE_STATEMENT_POLICY.statements, WILDFIRE_STATEMENT_POLICY.nodes);
  const ctx = { now: entries.at(-1)!.at, signals: policySignals(entries, page), acrossRunWords: acrossRunWordsFor(SEARCH) };
  const decisions = candidates(facts, state, ctx);
  const signals = statementSignals(entries, page);
  const statement = decideStatement(facts, state, { table: WILDFIRE_STATEMENT_POLICY, signals });
  return { entries, facts, state, ctx, decisions, signals, statement };
}

const short = (ds: readonly Decision[]) => (ds.length === 0 ? "none" : ds.map((d) => `row ${d.row} ${d.intent} -> ${d.target} (trigger seq ${d.triggerSeq})`).join("; "));

function show(s: Session, label: string, page = A2P4) {
  const r = read(s, page);
  const c = r.state.claim;
  const think = r.entries.filter((e): e is Extract<EvidenceEntry, { kind: "thinking" }> => e.kind === "thinking" && e.box === "think" && e.rung === page);
  const ids = think.map((t) => `${t.claim ?? "(no id)"} v${t.version} ${t.form ?? (t.kept ? "kept" : "-")}`).join(", ");
  const arguing = r.state.process.phases.arguing.map((o) => o.fact).join(", ") || "none";
  const gaps = r.state.process.investigation?.gaps.map((g) => g.gap).join(", ") || "none";
  log(`  [${label}]`);
  log(`    think versions the engine reads on ${page}: ${ids || "none"}`);
  log(`    current claim: ${c === null ? "none" : `seq ${c.current.seq} v${c.current.version} "${c.current.text}" frame=${c.current.frame === null ? "null" : JSON.stringify(c.current.frame)} citedRuns=[${c.current.citedRuns.join(",")}]`}`);
  log(`    process (arguing): ${arguing}; gaps: ${gaps}`);
  log(`    rows deciding now: ${short(r.decisions)}`);
  for (const row of [5, 7] as const) {
    const why = whyNot(row, r.facts, r.state, r.ctx);
    log(`    row ${row}: ${why === null ? "WOULD FIRE" : `silent: ${why}`}`);
  }
  const dims = Object.entries(r.state.reasoning.dimensions).filter(([, d]) => d.by.some((b) => b.source.startsWith("frame-"))).map(([k]) => k);
  log(`    reasoning dimensions observed from a frame: ${dims.join(", ") || "none"}; wishToTestSeq: ${r.signals.wishToTestSeq ?? "null"}`);
  return r;
}

const add = (s: Session, d: unknown) => {
  if (d === null || d === undefined) throw new Error("the plan refused (null draft)");
  return s.record.append(d as Parameters<Session["record"]["append"]>[0]);
};
// The old box's entry (no claim id), as features/thinking.ts writes it.
const oldThink = (s: Session, text: string, frame: ThinkingFrame | null, kept = false) => {
  const prev = s.entries().filter((e): e is Extract<EvidenceEntry, { kind: "thinking" }> => e.kind === "thinking" && e.box === "think" && e.claim === undefined).at(-1);
  return s.record.append({ kind: "thinking", box: "think", version: (prev?.version ?? 0) + 1, previousSeq: prev?.seq ?? null, text, because: "", frame, evidence: [], ideaSource: "student", kept });
};
const oldMaybe = (s: Session, text: string) =>
  s.record.append({ kind: "thinking", box: "maybe", version: 1, previousSeq: null, text, because: "", frame: null, evidence: [], ideaSource: "student", kept: false });

// Run 1 at 0 mph, run 2 at 20 mph, the sparks in the same place: run 2 is the page's fair test (020-WF1).
function windRuns(s: Session) {
  s.sparks(SPARKS);
  s.run({ zones: ZONES, sparks: SPARKS, mph: 0 }, [FLAT_1, FLAT_2]);
  const run1Start = s.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1)!.seq;
  s.run({ zones: ZONES, sparks: SPARKS, mph: 20 }, [MEDIUM, MEDIUM]);
  const run2Start = s.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1)!.seq;
  s.ev("ChartTabShown");
  return { run1Start, run2Start };
}
const save = (s: Session, startedSeq: number) => {
  const id = itemOf(s.entries(), startedSeq, null)!;
  return add(s, { kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY });
};
const latestSeqOf = (s: Session, claim: string) =>
  s.entries().filter((e) => e.kind === "thinking" && (e as { claim?: string }).claim === claim).at(-1)!.seq;
const attach = (s: Session, claim: string, item: string, stance: "supports" | "against") =>
  add(s, { kind: "attachment", op: "attach", item, stance, thinkingSeq: latestSeqOf(s, claim) });

describe("WF4 evidence: how the wildfire engine reads claim cards on a2p4", () => {
  it("writes the transcript", () => {
    log("WF4 demonstration transcript (generated by docs/completion/020-WF4-data/wf4-demo.test.ts; synthetic records).");
    log("Page a2p4 (wind). Run 1: 0 mph; run 2: 20 mph, sparks unchanged = the fair test. Graph tab shown by the student after run 2.");
    log("");

    log("M1/M3. Two different claims on one page read as one; the second read as a revision.");
    {
      const s = new Session("wf4-m1", A2P4);
      add(s, planNewClaim(s.entries(), { text: "A stronger wind makes the fire spread faster.", evidence: [] }));
      windRuns(s);
      show(s, "claim-1 (wind) written before the runs; both runs done; graph seen");
      add(s, planNewClaim(s.entries(), { text: "Grass burns faster than shrub.", evidence: [] }));
      const r = show(s, "student then writes claim-2 (vegetation), never touching claim-1");
      log(`    claim history versions: [${r.state.claim!.history.map((v) => v.version).join(", ")}] (two version-1s: two statements folded into one chain)`);
    }
    {
      const s = new Session("wf4-m1-old", A2P4);
      oldThink(s, "A stronger wind makes the fire spread faster.", null);
      windRuns(s);
      oldMaybe(s, "Grass burns faster than shrub.");
      show(s, "SAME STORY IN THE OLD BOX: the second idea goes in the maybe box");
    }
    log("");

    log("M2a. \"Still investigating\" after a fair run.");
    {
      const s = new Session("wf4-m2a", A2P4);
      add(s, planNewClaim(s.entries(), { text: "Wind makes the fire bigger.", evidence: [] }));
      windRuns(s);
      show(s, "I claim (no evidence) before the runs; both runs; graph seen");
      add(s, planStillInvestigating(s.entries(), "claim-1"));
      show(s, "student presses Still investigating (form claim -> think, words unchanged)");
      log("    (row 7's follow-up is \"holdBack for the rest of the page\": policy/causal.ts row 7; pageHeld() then silences rows 1-8 and the statement row on a2p4)");
    }
    log("");

    log("M2b. \"Make this a Claim\" with the fair run attached, against the old \"I still think this\".");
    {
      const s = new Session("wf4-m2b", A2P4);
      add(s, planNewClaim(s.entries(), { text: "Wind makes the fire bigger.", evidence: [] }));
      add(s, planStillInvestigating(s.entries(), "claim-1"));
      const { run2Start } = windRuns(s);
      show(s, "I think (pinned) before the runs; both runs; graph seen");
      const saved = save(s, run2Start) as Extract<EvidenceEntry, { kind: "saved" }>;
      attach(s, "claim-1", saved.item, "supports");
      const r1 = show(s, `student saves run 2 (${saved.item}) and attaches it to claim-1, "supports it"`);
      log(`    claim-1's evidence as the card shows it: ${JSON.stringify(claimEvidence(r1.entries, "claim-1"))}`);
      add(s, planMakeClaim(s.entries(), "claim-1"));
      const r2 = show(s, "student presses Make this a Claim (think -> claim, words unchanged)");
      const sf = deriveSavedFacts(r2.entries);
      log(`    claim-1's evidence as the card shows it: ${JSON.stringify(claimEvidence(r2.entries, "claim-1"))}`);
      log(`    BUG CHECK, engine/facts/saved.ts (inspector only): current idea = ${JSON.stringify(sf.current)}`);
    }
    {
      const s = new Session("wf4-m2b-old", A2P4);
      oldThink(s, "Wind makes the fire bigger.", null);
      windRuns(s);
      oldThink(s, "Wind makes the fire bigger.", null, true);
      show(s, "SAME STORY IN THE OLD BOX: \"I still think this\" (kept: true) after the runs");
    }
    {
      const s = new Session("wf4-m2b-unfair", A2P4);
      add(s, planNewClaim(s.entries(), { text: "Wind makes the fire bigger.", evidence: [] }));
      add(s, planStillInvestigating(s.entries(), "claim-1"));
      const { run1Start } = windRuns(s);
      const saved = save(s, run1Start) as Extract<EvidenceEntry, { kind: "saved" }>;
      attach(s, "claim-1", saved.item, "against");
      add(s, planMakeClaim(s.entries(), "claim-1"));
      show(s, `VARIANT: the student attaches run 1 (0 mph only, not a test of wind) "goes against it", then Make this a Claim`);
    }
    log("");

    log("M5. Attached evidence: an \"I claim\" card with the fair run attached.");
    {
      const s = new Session("wf4-m5", A2P4);
      add(s, planNewClaim(s.entries(), { text: "A stronger wind makes the fire spread faster.", evidence: [] }));
      const { run2Start } = windRuns(s);
      const saved = save(s, run2Start) as Extract<EvidenceEntry, { kind: "saved" }>;
      attach(s, "claim-1", saved.item, "supports");
      const r = show(s, `I claim written before the runs; student saves run 2 and attaches it, "supports it"`);
      log(`    card controls now: Still investigating offered = ${canStillInvestigate(r.entries, "claim-1")}; Make this a Claim offered = ${canMakeClaim(r.entries, "claim-1")} (the only card act left that writes a version is an edit of the words)`);
    }
    log("");

    log("M4. No frame: row 5 accepts any fair run.");
    {
      const s = new Session("wf4-m4-old", A2P4);
      oldThink(s, "If I increase terrain steepness, then the fire's spread will increase.", { variable: "terrain", outcome: "spread", direction: "increase" });
      windRuns(s);
      show(s, "OLD BOX: a framed slope prediction, then the wind runs");
    }
    {
      const s = new Session("wf4-m4-old-wind", A2P4);
      oldThink(s, "If I increase wind speed, then the area burned will increase.", { variable: "wind-speed", outcome: "burned-area", direction: "increase" });
      windRuns(s);
      show(s, "OLD BOX: a framed wind prediction, then the wind runs");
    }
    {
      const s = new Session("wf4-m4-card", A2P4);
      add(s, planNewClaim(s.entries(), { text: "Steeper slopes make the fire spread faster.", evidence: [] }));
      windRuns(s);
      show(s, "CARD: the same slope idea in the student's words, then the wind runs");
    }
    log("");

    log("M6. A card from another page of the same activity (a2p3) touched on a2p4.");
    {
      const s = new Session("wf4-m6", "a2p3");
      add(s, planNewClaim(s.entries(), { text: "Drier land burns more.", evidence: [] }));
      add(s, planStillInvestigating(s.entries(), "claim-1"));
      s.run({ zones: [DEFAULT_ZONE, ["Plains", "Shrub", "Medium Drought"]], sparks: SPARKS }, [FLAT_1, MEDIUM]);
      const a2p3Start = s.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1)!.seq;
      const saved = save(s, a2p3Start) as Extract<EvidenceEntry, { kind: "saved" }>;
      attach(s, "claim-1", saved.item, "supports");
      s.record.setRung(A2P4);
      windRuns(s);
      show(s, "drought claim written and evidenced on a2p3; student moves to a2p4 and does both wind runs");
      add(s, planMakeClaim(s.entries(), "claim-1"));
      show(s, "on a2p4 the student presses Make this a Claim on the a2p3 drought card (shown there: same activity)");
    }
    {
      const s = new Session("wf4-m6-edit", A2P4);
      add(s, planNewClaim(s.entries(), { text: "Wind makes the fire bigger.", evidence: [] }));
      windRuns(s);
      add(s, planClaimEdit(s.entries(), "claim-1", { text: "Wind makes the fire biger.", evidence: [] }) ?? null);
      add(s, planClaimEdit(s.entries(), "claim-1", { text: "Wind makes the fire bigger.", evidence: [] }) ?? null);
      show(s, "CONTROL: a typo fixed and fixed back on claim-1 after the runs (an edit in place)");
    }

    writeFileSync(OUT, `${lines.join("\n")}\n`);
  });
});
