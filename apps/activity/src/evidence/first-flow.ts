// Plan 031 iteration 3, unit F (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "iteration 3";
// docs/completion/031-F.md): the first-time flow's record readings for I3-F4 (the guided first attach-and-post), I3-F5
// (the first post) and I3-F6 (the storyboard nudge). Pure: the record and plain functions only. The presenter is
// features/first-flow.ts. Kept apart from evidence/intro-sequence.ts because these read evidence/claims.ts, which the
// situations under engine/external may not reach (actions/import-graph.test.ts).
import type { EvidenceEntry } from "@hazbot/contracts";
import { claimEvidence, claimRemoved, claimsOf, evidenceCount, isPinnedStatement, pinStance, type ClaimCard } from "./claims";
import { savedFrom, type IntroReader } from "./intro-sequence";

// ---- I3-F4. The DOM steps are the presenter's (features/first-flow.ts).

// The student's FIRST claim card (record order), or null. "First claim only": every later claim is never guided.
export function firstClaimOf(entries: readonly EvidenceEntry[]): ClaimCard | null {
  return claimsOf(entries)[0] ?? null;
}

// Whether any claim was ever posted (a version in the claim form, "I claim": evidence/claims.ts planMakeClaim, which
// "Post My Claim" writes). Older records' claims written directly in the claim form count too.
export function everPosted(entries: readonly EvidenceEntry[]): boolean {
  return entries.some((e) => e.kind === "thinking" && typeof e.claim === "string" && e.form === "claim");
}

// I3-F5: whether entry `e` (just appended) is the student's FIRST post: a claim-form version with no earlier one.
export function isFirstPost(entries: readonly EvidenceEntry[], e: EvidenceEntry): boolean {
  if (e.kind !== "thinking" || typeof e.claim !== "string" || e.form !== "claim") return false;
  return !entries.some((x) => x.seq < e.seq && x.kind === "thinking" && typeof x.claim === "string" && x.form === "claim");
}

// What the first claim needs, read from the record:
//  - "done": nothing more ever (no claim, the first claim discarded or removed, a claim already posted, or the first
//    claim was made on another page than `page`: leaving the page abandons the guide quietly);
//  - "no-reader": the claim is the student's own words, or its statement's truth is unknown (no reader can say a run
//    supports or discounts it): no ring at all (the conservative choice; row F-no-reader);
//  - "await-stance": a pinned statement not yet answered (its card is still open);
//  - "await-run": no SAVED run of the page qualifies yet;
//  - "guide": a saved run qualifies, or the claim already has evidence on it (the student attached one).
export type FirstAttachNeed = "done" | "no-reader" | "await-stance" | "await-run" | "guide";
export interface FirstAttachReading {
  readonly need: FirstAttachNeed;
  readonly claim: string | null;
  readonly statement: string | null;
}
// Whether a run that SHOWED statement `id` (the family reader's "shown enough": support for a true statement,
// discounting for a false one) qualifies for a claim taken with `stance`: Agree needs a true statement, Disagree a false
// one; Wonder takes any run that settles it (row F-wonder); anything else none.
export function runQualifies(stance: string | null, truth: boolean): boolean {
  if (stance === "agree") return truth;
  if (stance === "disagree") return !truth;
  return stance === "wonder";
}
export function firstAttachReading(o: {
  readonly entries: readonly EvidenceEntry[];
  readonly page: string;
  readonly reader: IntroReader;
  readonly truthOf: (id: string) => boolean | null;
}): FirstAttachReading {
  const { entries, page } = o;
  const card = firstClaimOf(entries);
  if (card === null) return { need: "done", claim: null, statement: null };
  if (claimRemoved(card) || everPosted(entries) || card.page !== page) return { need: "done", claim: card.claim, statement: null };
  const from = card.first.from;
  const statement = isPinnedStatement(card) && typeof from === "string" ? from : null;
  const truth = statement === null ? null : o.truthOf(statement);
  if (statement === null || truth === null) return { need: "no-reader", claim: card.claim, statement };
  if (evidenceCount(claimEvidence(entries, card.claim)) > 0) return { need: "guide", claim: card.claim, statement };
  const stance = pinStance(entries, card.claim);
  if (stance === null) return { need: "await-stance", claim: card.claim, statement };
  if (!runQualifies(stance, truth)) return { need: "await-run", claim: card.claim, statement };
  const ok = savedFrom(entries, page).some((s) => o.reader(entries, page, s.startedSeq, s.pausedSeq).includes(statement));
  return { need: ok ? "guide" : "await-run", claim: card.claim, statement };
}
// Whether the closed run started at `startedSeq` qualifies for the first claim (the save prompt of I3-F4: "if needed
// after a qualifying run is completed").
export function closedRunQualifies(o: { readonly entries: readonly EvidenceEntry[]; readonly page: string; readonly startedSeq: number; readonly reader: IntroReader; readonly truthOf: (id: string) => boolean | null; readonly statement: string; readonly claim: string }): boolean {
  const truth = o.truthOf(o.statement);
  if (truth === null || !runQualifies(pinStance(o.entries, o.claim), truth)) return false;
  return o.reader(o.entries, o.page, o.startedSeq, null).includes(o.statement);
}

// ---- Plan 031 iteration 3, I3-F6: the storyboard nudge's record readings (pure).
// The runs "in the drawer": the distinct saved items still kept, on any page (`saved` minus a later `unsaved`), together
// with the run items in the storyboard's drawer (record `storyboard` entries `drawer-add` / `drawer-remove` of kind run).
// One item counted once (a drawer run's ref is its saved item). Row F-drawer.
export function keptRunCount(entries: readonly EvidenceEntry[]): number {
  const removed = new Map<string, number>();
  for (const e of entries) if (e.kind === "unsaved") removed.set(e.item, e.seq);
  const kept = new Set<string>();
  for (const e of entries) if (e.kind === "saved" && !((removed.get(e.item) ?? -1) > e.seq)) kept.add(e.item);
  const drawer = new Set<string>();
  for (const e of entries) {
    if (e.kind !== "storyboard") continue;
    const op = e as unknown as { op?: string; item?: { kind?: string; ref?: string } };
    if (op.item?.kind !== "run" || typeof op.item.ref !== "string") continue;
    if (op.op === "drawer-add") drawer.add(op.item.ref);
    else if (op.op === "drawer-remove") drawer.delete(op.item.ref);
  }
  for (const r of drawer) kept.add(r);
  return kept.size;
}
export const STORYBOARD_NUDGE_RUNS = 3;
// Whether the record shows the storyboard was opened: a storyboard op only made with its panel open (anything but the
// document's creation and the drawer's own adds and removes, which the notebook's buttons make with it closed).
export function storyboardEditedInRecord(entries: readonly EvidenceEntry[]): boolean {
  return entries.some((e) => {
    if (e.kind !== "storyboard") return false;
    const op = (e as unknown as { op?: string }).op;
    return op !== "create" && op !== "drawer-add" && op !== "drawer-remove";
  });
}
