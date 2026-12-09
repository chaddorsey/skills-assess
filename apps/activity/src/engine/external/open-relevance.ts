// Plan 021, unit OX3 (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, section 4.3 "Which claims are relevant
// to the student's question (no model)"; OX-D4 best guess (b), OX-D5 best guess (a), both taken by the owner on
// 2026-12-09; docs/completion/021-OX3.md): which flood claims are relevant to the question in force on the open page.
// Pure: no DOM, no clock, no model. OX3 builds the reading only; OX4 makes the scheduler read it (D5 (a): relevant
// claims first, an unrelated one only when no relevant claim is due at that run).
//
//  1. A CHOSEN question (`question-set` source "chosen", activity a<n>): the statements whose `pages` meet that
//     activity's pages (contracts FLOOD_STATEMENTS, FLOOD_QUESTION_PAGES). Exact.
//  2. A WRITTEN question: a set of variable ids (the starter vocabulary, which is also the claim map's `causes` ids):
//     the `variables` the student confirmed in the chips (features/question.ts) when the entry has them (an empty list
//     is the student's "none"), else what the PROPOSED keyword table names (FLOOD_QUESTION_VARIABLES,
//     `questionVariables`). Relevant claims: the claim map's claims (contracts FLOOD_CLAIM_MAP) whose `causes` meet the
//     set.
//  3. WIDENING: the variables of the student's own starter-made claims attached to the question on this page join the
//     set (FD1's reading of a statement: its latest version's starter, engine/external/flood-fade.ts `heldStarters`; a
//     hand edit that dropped the starter gives nothing). For a chosen question they add the claims whose `causes` meet
//     them to the activity's statements.
//  4. EMPTY: no question, or nothing named and nothing widened: `null`, the caller's fallback to today's behaviour
//     (every claim of the map in view).
//  5. Outcomes are not read (the starter's `flooded-area` / `river-stage` differ from the map's `flood-area`); causes
//     only, as the plan says. No second matcher: the only reading of a student's claim is FD1's.
//
// Lives in engine/external/ (not features/, as the plan's file list says) because OX4's scheduler reads it and the
// import guard (src/actions/import-graph.test.ts) lets only features/engine.ts import engine/external.
//
// Which question is "in force": OX2's questionInForceAt (evidence/question.ts) at a seq (plan 021 OX4; was questionOf,
// the page's latest entry, which is the same reading at the end of the record). A confirmation of the chips appends an entry that is the SAME question (evidence/question.ts
// `sameQuestion`).
import {
  FLOOD_CLAIM_MAP,
  FLOOD_QUESTION_PAGES,
  FLOOD_QUESTION_VARIABLES,
  FLOOD_STATEMENTS,
  type EvidenceEntry,
  type QuestionSetEntry,
  type QuestionVariablesTable,
} from "@hazbot/contracts";
import { FLOOD_FADE_VARIABLES, heldStarters } from "./flood-fade";
import { questionInForceAt } from "../../evidence/question";
import { questionVariables as tableVariables } from "../../evidence/question-variables";

// The variables the PROPOSED keyword table names in a written question (evidence/question-variables.ts, the rule).
export function questionVariables(text: string, table: QuestionVariablesTable = FLOOD_QUESTION_VARIABLES): string[] {
  return tableVariables(text, table);
}

// ---- The claims a set names ---------------------------------------------------------------------------------------

// A chosen question: the statements whose pages meet the activity's pages, in FLOOD_STATEMENTS's order.
export function activityStatements(activity: string): string[] {
  const pages = new Set(Object.entries(FLOOD_QUESTION_PAGES).filter(([, a]) => a === activity).map(([p]) => p));
  return FLOOD_STATEMENTS.filter((s) => s.pages.some((p) => pages.has(p))).map((s) => s.id);
}

// The claim map's claims whose causes meet the variables, in the map's order.
export function claimsOfVariables(variables: readonly string[]): string[] {
  const set = new Set(variables);
  return FLOOD_CLAIM_MAP.claims.filter((c) => c.causes.some((x) => set.has(x))).map((c) => c.id);
}

// ---- The student's own claims (section 4.3 item 3) ----------------------------------------------------------------

// The statements first written on `page` and attached to its question now, in the order attached. The same reading as
// CL1's folds (evidence/claims.ts `claimsOf` for a statement's page, `attachedTo(entries, "question")`), written here
// because evidence/claims.ts reaches evidence/saved.ts, which touches the DOM, and engine/external may not
// (src/actions/import-graph.test.ts). open-relevance.test.ts asserts the two readings agree.
export function attachedHere(entries: readonly EvidenceEntry[], page: string): string[] {
  const firstPage = new Map<string, string | null>();
  for (const e of entries) if (e.kind === "thinking" && e.claim !== undefined && !firstPage.has(e.claim)) firstPage.set(e.claim, e.rung ?? null);
  const on: string[] = [];
  for (const e of entries) {
    if ((e.kind !== "claim-attached" && e.kind !== "claim-detached") || e.target !== QUESTION_TARGET) continue;
    const i = on.indexOf(e.claim);
    if (i >= 0) on.splice(i, 1);
    if (e.kind === "claim-attached") on.push(e.claim);
  }
  return on.filter((c) => firstPage.get(c) === page);
}
const QUESTION_TARGET = "question";

// The variables of the student's own starter-made statements attached to the question now, among those first written
// on `page` (the question's page), by FD1's reading; in the starter vocabulary's order.
export function ownClaimVariables(entries: readonly EvidenceEntry[], page: string): string[] {
  const attached = new Set(attachedHere(entries, page));
  if (attached.size === 0) return [];
  const theirs = entries.filter((e) => e.kind === "thinking" && e.claim !== undefined && attached.has(e.claim));
  const named = new Set(heldStarters(theirs).map((s) => s.variable));
  return FLOOD_FADE_VARIABLES.filter((v) => named.has(v));
}

// ---- Relevance ----------------------------------------------------------------------------------------------------

export type RelevanceQuestion = Pick<QuestionSetEntry, "source" | "activity" | "text"> & { readonly variables?: readonly string[] };

// The variable set of a written question: the confirmed chips, else the keyword table's reading; then widened.
export function relevanceVariables(question: RelevanceQuestion | null, own: readonly string[] = []): string[] {
  const named = new Set<string>(own);
  if (question?.source === "written" && question.text !== null) for (const v of question.variables ?? questionVariables(question.text)) named.add(v);
  return FLOOD_FADE_VARIABLES.filter((v) => named.has(v));
}

// The relevant claims (sorted ids, unique), or null when the set is empty (the caller falls back to today's behaviour).
// `own`: the variables of the student's own attached claims (ownClaimVariables).
export function relevantClaims(question: RelevanceQuestion | null, own: readonly string[] = []): string[] | null {
  const out = new Set<string>();
  if (question?.source === "chosen" && question.activity !== null) for (const s of activityStatements(question.activity)) out.add(s);
  for (const c of claimsOfVariables(relevanceVariables(question?.source === "chosen" ? null : question, own))) out.add(c);
  return out.size === 0 ? null : [...out].sort();
}

// The relevant claims for the question in force on `page`, widened by the student's own attached claims there.
// Plan 021, unit OX4 (OX3's note, "Not done"): read AT `seq` (default: after every entry): the question in force is
// OX2's `questionInForceAt` (the latest `question-set` on the page with a smaller seq), and the student's own claims are
// those attached before `seq`. Without `seq` this reads exactly as OX3 built it (questionOf = questionInForceAt at
// Infinity).
export function openRelevance(entries: readonly EvidenceEntry[], page: string, seq: number = Infinity): string[] | null {
  const before = seq === Infinity ? entries : entries.filter((e) => e.seq < seq);
  return relevantClaims(questionInForceAt(before, page, seq), ownClaimVariables(before, page));
}
