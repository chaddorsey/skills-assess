// Plan 020, unit CL1, "claims as cards" (docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md, "Owner: a
// saved claim becomes a card" and the owner's follow-ups; docs/completion/020-CL1.md). Pure: no clock, no DOM.
//
// What it holds:
//  - the runtime checks of the record's CL1 fields and kinds (as note.ts and question.ts check theirs): a `thinking`
//    entry's optional `claim` and `form`; the `claim-attached`, `claim-detached` and `sub-question` entries. A draft
//    being appended (createRecord) and a record file being read (parseExport) are refused when malformed or unlinked;
//  - the folds the notebook's claim cards read: the statements of a record (`claimsOf`), each statement's own view of
//    the record (`claimView`, so the thinking box's pure functions and the attach control work per statement), its
//    evidence, where it is attached, the sub-questions;
//  - the plans the cards append: a new statement, an edit, "Still investigating", "Make this a Claim", attach and detach;
//    and (plan 021, unit OX9) "Test this": a new "I think" statement linked to an answered pushed card by `from`.
//
// A `thinking` entry with no `claim` is the page's single idea, exactly as before CL1: nothing here reads it as a
// statement, and every reader that read it before reads it unchanged.
import {
  ATTACHMENT_STANCES,
  CLAIM_FORMS,
  EVO_PROPOSED_STATEMENTS,
  FLOOD_TRIAD_STATEMENTS,
  INTRO_STATEMENTS,
  QUESTION_MAX_CHARS,
  WILDFIRE_STATEMENTS,
  type AttachmentStance,
  type ClaimAttachEntry,
  type ClaimForm,
  type EvidenceDraft,
  type EvidenceEntry,
  type EvidenceRef,
  type QuestionSetEntry,
  type SubQuestionEntry,
  type ThinkingEntry,
  type ThinkingStarter,
} from "@hazbot/contracts";
import { questionBoundAt, questionKey, questionOf } from "./question";
import { attachmentsOf } from "./saved";

export const CLAIM_ID = /^claim-[1-9]\d*$/;
export const SUB_QUESTION_ID = /^subq-[1-9]\d*$/;
// The central question as a target; any other target is a sub-question's id.
export const QUESTION_TARGET = "question";

type ThinkingDraft = Extract<EvidenceDraft, { kind: "thinking" }>;
export type ClaimAttachDraft = Extract<EvidenceDraft, { kind: "claim-attached" | "claim-detached" }>;
export type SubQuestionDraft = Extract<EvidenceDraft, { kind: "sub-question" }>;

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const isSeq = (x: unknown): x is number => typeof x === "number" && Number.isInteger(x) && x > 0;
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

// ---- Folds ----------------------------------------------------------------------------------------------------------

const isClaimVersion = (e: EvidenceEntry): e is ThinkingEntry & { claim: string; form: ClaimForm } => e.kind === "thinking" && typeof e.claim === "string";

// The versions of one statement, in record order.
export function claimVersions(entries: readonly EvidenceEntry[], claim: string): (ThinkingEntry & { claim: string; form: ClaimForm })[] {
  return entries.filter((e): e is ThinkingEntry & { claim: string; form: ClaimForm } => isClaimVersion(e) && e.claim === claim);
}

export interface ClaimCard {
  readonly claim: string;
  // The page its first version was written on.
  readonly page: string | null;
  readonly first: ThinkingEntry;
  readonly latest: ThinkingEntry & { claim: string; form: ClaimForm };
  readonly form: ClaimForm;
  readonly versions: number;
}

// Every statement in the record, in the order each was first saved.
export function claimsOf(entries: readonly EvidenceEntry[]): ClaimCard[] {
  const by = new Map<string, { first: ThinkingEntry; latest: ThinkingEntry & { claim: string; form: ClaimForm }; versions: number }>();
  for (const e of entries) {
    if (!isClaimVersion(e)) continue;
    const got = by.get(e.claim);
    if (got) by.set(e.claim, { first: got.first, latest: e, versions: got.versions + 1 });
    else by.set(e.claim, { first: e, latest: e, versions: 1 });
  }
  return [...by.entries()].map(([claim, x]) => ({ claim, page: x.first.rung, first: x.first, latest: x.latest, form: x.latest.form, versions: x.versions }));
}

const nextId = (ids: readonly string[], prefix: string): string => `${prefix}-${ids.reduce((m, id) => Math.max(m, Number(id.slice(prefix.length + 1)) || 0), 0) + 1}`;

// The id a new statement takes: one more than the highest in the record (`claim-1` first).
export function nextClaimId(entries: readonly EvidenceEntry[]): string {
  return nextId(claimsOf(entries).map((c) => c.claim), "claim");
}

// The record as one statement sees it (as attach-control.ts `boxView` is a page's): that statement's versions and the
// `attachment` entries tied to them; every other entry but other thinking versions and their attachments. The thinking
// box's pure functions (features/thinking.ts `planSave`, `attachTarget`, `planAttach`, ...) then work per statement.
export function claimView(entries: readonly EvidenceEntry[], claim: string): EvidenceEntry[] {
  const mine = new Set(claimVersions(entries, claim).map((e) => e.seq));
  return entries.filter((e) => (e.kind !== "thinking" && e.kind !== "attachment") || (e.kind === "thinking" ? mine.has(e.seq) : mine.has(e.thinkingSeq)));
}

export interface ClaimEvidence {
  // The runs its run slot names (the latest version's evidence refs of kind run).
  readonly runs: readonly number[];
  // The saved items attached to it now.
  readonly items: readonly { readonly item: string; readonly stance: AttachmentStance }[];
}

export function claimEvidence(entries: readonly EvidenceEntry[], claim: string): ClaimEvidence {
  const vs = claimVersions(entries, claim);
  const latest = vs[vs.length - 1];
  if (!latest) return { runs: [], items: [] };
  const runs = [...new Set(latest.evidence.flatMap((r) => (r.kind === "run" ? [r.run] : [])))];
  const items = attachmentsOf(entries, latest.seq).map((a) => ({ item: a.item, stance: a.stance }));
  return { runs, items };
}
export const evidenceCount = (ev: ClaimEvidence): number => ev.runs.length + ev.items.length;

// The targets a statement is attached to now, in the order attached.
export function attachedTargets(entries: readonly EvidenceEntry[], claim: string): string[] {
  const on: string[] = [];
  for (const e of entries) {
    if ((e.kind !== "claim-attached" && e.kind !== "claim-detached") || e.claim !== claim) continue;
    const i = on.indexOf(e.target);
    if (i >= 0) on.splice(i, 1);
    if (e.kind === "claim-attached") on.push(e.target);
  }
  return on;
}

// The statements attached to `target` now, in the order attached.
export function attachedTo(entries: readonly EvidenceEntry[], target: string): string[] {
  const on: string[] = [];
  for (const e of entries) {
    if ((e.kind !== "claim-attached" && e.kind !== "claim-detached") || e.target !== target) continue;
    const i = on.indexOf(e.claim);
    if (i >= 0) on.splice(i, 1);
    if (e.kind === "claim-attached") on.push(e.claim);
  }
  return on;
}

export interface SubQuestion {
  readonly subQuestion: string;
  readonly text: string;
  readonly page: string | null;
  readonly seq: number;
}

// The sub-questions in the record (each id's latest words; its page is its first entry's), in the order written.
export function subQuestionsOf(entries: readonly EvidenceEntry[]): SubQuestion[] {
  const by = new Map<string, SubQuestion>();
  for (const e of entries) {
    if (e.kind !== "sub-question") continue;
    const got = by.get(e.subQuestion);
    by.set(e.subQuestion, { subQuestion: e.subQuestion, text: e.text, page: got ? got.page : e.rung, seq: got ? got.seq : e.seq });
  }
  return [...by.values()];
}

export function nextSubQuestionId(entries: readonly EvidenceEntry[]): string {
  return nextId(subQuestionsOf(entries).map((s) => s.subQuestion), "subq");
}

// ---- The question in force (plan 021, unit OX2; OX-D3 best guess (a); docs/completion/021-OX2.md) -------------------
//
// Each attachment to the question, and each sub-question, belongs to the question in force at its seq on its page
// (evidence/question.ts `questionBoundAt`). The band shows only the claims of the question in force now; the earlier
// questions keep theirs, with their sub-questions. Nothing is written: a question change leaves every attachment as it
// was (rejected: detaching on a change, which writes entries the student did not make; a `question` field on
// `claim-attached`, which the record's order already gives; plan 021 section 11).

// The `claim-attached` entry (target the question) each claim attached to the question now stands on, in attach order.
export function questionAttachments(entries: readonly EvidenceEntry[]): ClaimAttachEntry[] {
  const by = new Map<string, ClaimAttachEntry>();
  for (const e of entries) {
    if ((e.kind !== "claim-attached" && e.kind !== "claim-detached") || e.target !== QUESTION_TARGET) continue;
    by.delete(e.claim);
    if (e.kind === "claim-attached") by.set(e.claim, e);
  }
  return [...by.values()];
}

export interface QuestionGroup {
  // The question (its first entry in this activity's pages), and its key (evidence/question.ts `questionKey`).
  readonly key: string;
  readonly question: QuestionSetEntry;
  // The claims attached to it now, in attach order.
  readonly claims: readonly string[];
  // Its sub-questions, each with the claims attached to it now.
  readonly subQuestions: readonly (SubQuestion & { readonly claims: readonly string[] })[];
}

export interface QuestionHistory {
  // The question in force on the page now (its latest question-set entry), or null.
  readonly current: QuestionSetEntry | null;
  // The claims of this page's activity attached to the question now and belonging to the question in force (all of
  // them when no question is in force, or when an attachment's page never had a question).
  readonly underQuestion: readonly string[];
  // This activity's sub-questions belonging to the question in force (the same rule).
  readonly subQuestions: readonly SubQuestion[];
  // Every other question set on this activity's pages, in the order first set, with what belongs to it.
  readonly earlier: readonly QuestionGroup[];
}

// The page's question history. `activityOf` maps a page to its activity, or to the page itself where the curriculum has
// none (the open page is its own group, 020-CL1 item 7). On an activity page every entry is that activity's question, so
// nothing is earlier and everything reads as before OX2.
export function questionHistory(entries: readonly EvidenceEntry[], page: string, activityOf: (page: string) => string): QuestionHistory {
  const here = activityOf(page);
  const inGroup = (p: string | null): boolean => p !== null && activityOf(p) === here;
  const current = questionOf(entries, page);
  const now = questionKey(current);
  const keyAt = (p: string | null, seq: number): string | null => questionKey(questionBoundAt(entries, p, seq));
  const belongsNow = (k: string | null): boolean => now === null || k === null || k === now;
  const claimPage = new Map(claimsOf(entries).map((c) => [c.claim, c.page]));

  const attached = questionAttachments(entries)
    .filter((a) => inGroup(claimPage.get(a.claim) ?? null))
    .map((a) => ({ claim: a.claim, key: keyAt(a.rung, a.seq) }));
  const subs = subQuestionsOf(entries)
    .filter((s) => inGroup(s.page))
    .map((s) => ({ s, key: keyAt(s.page, s.seq) }));

  const earlier: QuestionGroup[] = [];
  if (now !== null) {
    const seen = new Set<string>([now]);
    for (const e of entries) {
      if (e.kind !== "question-set" || !inGroup(e.rung)) continue;
      const k = questionKey(e)!;
      if (seen.has(k)) continue;
      seen.add(k);
      earlier.push({
        key: k,
        question: e,
        claims: attached.filter((a) => a.key === k).map((a) => a.claim),
        subQuestions: subs.filter((x) => x.key === k).map((x) => ({ ...x.s, claims: attachedTo(entries, x.s.subQuestion) })),
      });
    }
  }
  return {
    current,
    underQuestion: attached.filter((a) => belongsNow(a.key)).map((a) => a.claim),
    subQuestions: subs.filter((x) => belongsNow(x.key)).map((x) => x.s),
    earlier,
  };
}

// The question a claim's attachment to the question belongs to, when that is not the question in force on `page` (the
// card's mark then names it); null when it belongs to the question in force, or is not attached to the question.
export function earlierQuestionOf(entries: readonly EvidenceEntry[], page: string, claim: string): QuestionSetEntry | null {
  const a = questionAttachments(entries).find((x) => x.claim === claim);
  if (!a) return null;
  const now = questionKey(questionOf(entries, page));
  const q = questionBoundAt(entries, a.rung, a.seq);
  const k = questionKey(q);
  return now === null || k === null || k === now ? null : q;
}

// ---- Plans ------------------------------------------------------------------------------------------------------------

export interface ClaimContent {
  readonly text: string;
  readonly evidence: readonly EvidenceRef[];
  readonly starter?: ThinkingStarter | null;
}

// Free text as a version keeps it (thinking.ts `normalise` for the think box: trimmed).
const textOf = (raw: string): string => raw.trim();

// A new statement from the words box: version 1 of a new id, in the claim form ("I claim"). Null for blank words.
// Best guess (docs/completion/020-CL1.md): every new statement starts as "I claim", with or without a run; "Still
// investigating" is what turns one with no evidence into "I think" (the owner's words: "I should be able to say "Still
// investigating" on a claim I don't have a run for yet and have it turn into an "I think" statement").
// Plan 031 unit N (N5, the owner 2026-12-14: "The Investigate button automatically adds the claim as a pinned claim and
// collapses the claim-making UI again. That way, the default is to always be investigating a claim."): `form`, the
// form version 1 takes; the claim cards' "Investigate my claim" passes "think" (pinned, under investigation). Default
// "claim", as before.
export function planNewClaim(entries: readonly EvidenceEntry[], c: ClaimContent, form: ClaimForm = "claim"): ThinkingDraft | null {
  const text = textOf(c.text);
  if (text === "") return null;
  return {
    kind: "thinking",
    box: "think",
    version: 1,
    previousSeq: null,
    text,
    because: "",
    frame: null,
    evidence: c.evidence.map((e) => ({ ...e })),
    ideaSource: "student",
    kept: false,
    ...(c.starter ? { starter: { variable: c.starter.variable, outcome: c.starter.outcome, direction: c.starter.direction } } : {}),
    claim: nextClaimId(entries),
    form,
  };
}

// ---- "Test this" (plan 021, unit OX9; docs/completion/021-OX9.md) -----------------------------------------------------
//
// The owner (OX-D13, 2026-12-09, verbatim): "Pushed cards should be able to be testable as well -- a student may wonder
// or not know about a pushed claim and want/need to test it out." An answered pushed card offers "Test this"; the student
// writes the idea in their own words and it is saved as a new "I think" statement whose version 1 carries
// `from: <statement id>`. The statement's approved words are shown beside the box but never written (CQ1's rule): only
// the student's words and the id are recorded. Later versions do not repeat `from`; the link is the statement's first
// version's (`claimFrom`).

// The statements a pushed card can pose (the approved tables: flood's statements and its triads' approved proposals,
// wildfire's statements), by id: what a `from` other than claim-<n> may name.
export const TEST_FROM_IDS: ReadonlySet<string> = new Set<string>([...FLOOD_TRIAD_STATEMENTS, ...WILDFIRE_STATEMENTS].map((r) => r.id));

// Plan 030, Part C, unit C-U2 (docs/plans/2026-12-10-030-intro-triads-investigation.md C1 "Test this", C3 C-U2 "TEST_FROM_IDS
// from the curriculum's statement table (= round 1 U10b)"): "Test this" reads the CURRICULUM's own statements, so every
// family with a statement card can use it. The ids a page's "Test this" may take up: the curriculum's K2 statement ids,
// together with TEST_FROM_IDS (so flood's approved triad proposals, which are posable by its triads but not in its K2
// table, stay takeable exactly as before). For flood and wildfire the result is TEST_FROM_IDS itself (their K2 ids are
// already in it: pinned by evidence/claims-arc.test.ts), so their "Test this" is byte-identical.
export function testFromIdsOf(statements: { readonly ids: readonly string[] } | null | undefined): ReadonlySet<string> {
  if (statements === null || statements === undefined || statements.ids.every((id) => TEST_FROM_IDS.has(id))) return TEST_FROM_IDS;
  return new Set<string>([...TEST_FROM_IDS, ...statements.ids]);
}

// C-U2: what a recorded `from` may name (the record's own check, fromProblem below, which has no curriculum in hand): an
// id of ANY curriculum's statement table in contracts (flood's with its approved proposals, wildfire's, Evolution
// Readiness's, PROPOSED). A curriculum whose statements are not in one of these tables would have its adaptations refused
// by the record: evidence/claims-arc.test.ts pins that every registered curriculum's K2 ids are here. The Lab face's
// statements are flood's; Connected Bio has none (plan 019 OD12). Widened only by evo's ids: every flood and wildfire id
// is accepted and refused exactly as before.
// Plan 031 iteration 3 (I3-N1; the owner's bug: "I chose a claim from a card, then attached a run and clicked Test this
// claim, but the claim did not appear in the pinboard"): and the approved INTRO statements (contracts INTRO_STATEMENTS:
// an intro triad's signs), which were missing, so a claim picked from an intro triad could not
// be pinned (planPinStatement refused it, and the record would have refused its `from`). Every id accepted before is
// accepted exactly as before.
export const STATEMENT_FROM_IDS: ReadonlySet<string> = new Set<string>([...TEST_FROM_IDS, ...EVO_PROPOSED_STATEMENTS.map((r) => r.id), ...INTRO_STATEMENTS.map((r) => r.id)]);

export interface TestContent {
  // The student's own words.
  readonly text: string;
  // The id of the answered statement the card was taken up from.
  readonly from: string;
}

// A new "I think" statement from "Test this": version 1 of a new id, in the think form, with `from`, no evidence and no
// starter (the box is free text). Null for blank words or a blank id.
// C-U2: `ids`, the page's takeable statements (testFromIdsOf(curriculum.statements)); default TEST_FROM_IDS, as before.
export function planTestClaim(entries: readonly EvidenceEntry[], c: TestContent, ids: ReadonlySet<string> = TEST_FROM_IDS): ThinkingDraft | null {
  const text = textOf(c.text);
  if (text === "" || !ids.has(c.from) || !STATEMENT_FROM_IDS.has(c.from)) return null;
  return {
    kind: "thinking",
    box: "think",
    version: 1,
    previousSeq: null,
    text,
    because: "",
    frame: null,
    evidence: [],
    ideaSource: "student",
    kept: false,
    claim: nextClaimId(entries),
    form: "think",
    from: c.from,
  };
}

// The statement id a student's statement was taken up from by "Test this" (its first version's `from`), or null.
export function claimFrom(entries: readonly EvidenceEntry[], claim: string): string | null {
  const first = claimVersions(entries, claim)[0];
  return first?.from ?? null;
}

// Whether the record holds an answer to a posing of statement `id` (any response: Agree, Disagree, Wonder, the opinion
// answer, an uncited one). "Test this" is offered only on an answered card, and a `from` must name such a statement.
export function statementAnswered(entries: readonly EvidenceEntry[], id: string): boolean {
  return entries.some((e) => e.kind === "statement" && e.statementId === id && e.response !== null);
}

// Plan 031 unit N: whether the record holds a posing of statement `id` (a pinned statement's `from` needs one).
export function statementPosed(entries: readonly EvidenceEntry[], id: string): boolean {
  return entries.some((e) => e.kind === "statement" && e.statementId === id && e.response === null);
}

const latestOf = (entries: readonly EvidenceEntry[], claim: string): (ThinkingEntry & { claim: string; form: ClaimForm }) | null => {
  const vs = claimVersions(entries, claim);
  return vs[vs.length - 1] ?? null;
};

const nextVersion = (latest: ThinkingEntry & { claim: string; form: ClaimForm }, over: Partial<Pick<ThinkingEntry, "text" | "evidence">> & { form?: ClaimForm }): ThinkingDraft => ({
  kind: "thinking",
  box: "think",
  version: latest.version + 1,
  previousSeq: latest.seq,
  text: over.text ?? latest.text,
  because: "",
  frame: null,
  evidence: (over.evidence ?? latest.evidence).map((e) => ({ ...e })),
  ideaSource: "student",
  kept: false,
  // An edit by hand drops the starter (as the words box drops it); a change of form keeps it.
  ...(latest.starter && over.text === undefined && over.evidence === undefined ? { starter: { ...latest.starter } } : {}),
  claim: latest.claim,
  form: over.form ?? latest.form,
});

// An edit in place: a new version of the same statement, in its form, when the words or the run slot changed.
export function planClaimEdit(entries: readonly EvidenceEntry[], claim: string, c: ClaimContent): ThinkingDraft | null {
  const latest = latestOf(entries, claim);
  const text = textOf(c.text);
  if (!latest || text === "") return null;
  if (latest.text === text && same(latest.evidence, c.evidence)) return null;
  return nextVersion(latest, { text, evidence: c.evidence });
}

// Whether a statement is attached anywhere now.
const attachedAnywhere = (entries: readonly EvidenceEntry[], claim: string): boolean => attachedTargets(entries, claim).length > 0;

// "Still investigating": offered on an "I claim" statement with no evidence yet (no run in its slot, nothing attached),
// not attached anywhere. It makes a new version in the think form ("I think"), the words unchanged.
export function canStillInvestigate(entries: readonly EvidenceEntry[], claim: string): boolean {
  const latest = latestOf(entries, claim);
  return latest !== null && latest.form === "claim" && evidenceCount(claimEvidence(entries, claim)) === 0 && !attachedAnywhere(entries, claim);
}
export function planStillInvestigating(entries: readonly EvidenceEntry[], claim: string): ThinkingDraft | null {
  return canStillInvestigate(entries, claim) ? nextVersion(latestOf(entries, claim)!, { form: "think" }) : null;
}

// "Make this a Claim": offered on an "I think" statement as soon as it has evidence (the owner: "There should be a Make
// this a Claim button as soon as evidence is attached, so it's a conscious act"). Only the press converts it; the
// "I think" versions stay in the record as its earlier versions.
export function canMakeClaim(entries: readonly EvidenceEntry[], claim: string): boolean {
  const latest = latestOf(entries, claim);
  return latest !== null && latest.form === "think" && evidenceCount(claimEvidence(entries, claim)) > 0;
}
export function planMakeClaim(entries: readonly EvidenceEntry[], claim: string): ThinkingDraft | null {
  return canMakeClaim(entries, claim) ? nextVersion(latestOf(entries, claim)!, { form: "claim" }) : null;
}

// ---- "Bring here" (plan 021, unit OX6; OX-D8 best guess (b); docs/completion/021-OX6.md) ---------------------------
//
// On the open page a past activity's statement can be brought here: version 1 of a new statement, in the think form
// ("I think", pinned, to be tested on this page), with the past statement's latest words and `from` naming it. No
// evidence comes with it: its runs and saved items belong to their own page (OX-D9 best guess (a): runs from other
// pages are not evidence here). The past statement is not changed. Rejected: attaching the past claim directly (OX-D8
// (c), which would mix another page's evidence into this one).

// The statements brought from `claim`, in the order brought.
export function broughtFrom(entries: readonly EvidenceEntry[], claim: string): string[] {
  return claimsOf(entries)
    .filter((c) => c.first.from === claim)
    .map((c) => c.claim);
}

// Whether `claim` can be brought to `page`: a statement of another activity (by `activityOf`), not already brought to
// this page's activity. Once brought, the past card offers it no more (the new card is the place to work on it).
export function canBringHere(entries: readonly EvidenceEntry[], page: string, activityOf: (page: string) => string, claim: string): boolean {
  const here = activityOf(page);
  const cards = claimsOf(entries);
  const card = cards.find((c) => c.claim === claim);
  if (!card || claimActivity(card, activityOf) === here) return false;
  return !cards.some((c) => c.first.from === claim && claimActivity(c, activityOf) === here);
}

export function planBringHere(entries: readonly EvidenceEntry[], page: string, activityOf: (page: string) => string, claim: string): ThinkingDraft | null {
  if (!canBringHere(entries, page, activityOf, claim)) return null;
  const source = latestOf(entries, claim)!;
  return {
    kind: "thinking",
    box: "think",
    version: 1,
    previousSeq: null,
    text: source.text,
    because: "",
    frame: null,
    evidence: [],
    ideaSource: "student",
    kept: false,
    // The words are the past statement's, so the starter they were built with (ids, never words) comes with them.
    ...(source.starter ? { starter: { ...source.starter } } : {}),
    claim: nextClaimId(entries),
    form: "think",
    from: claim,
  };
}

// Whether a statement can be attached to `target`: in the claim form, with at least one piece of evidence (the owner:
// "Only claims with at least one piece of evidence can be attached to the question"), not attached there already, and
// the target the question or a sub-question in the record.
export function canAttach(entries: readonly EvidenceEntry[], claim: string, target: string): boolean {
  const latest = latestOf(entries, claim);
  if (!latest || latest.form !== "claim") return false;
  if (evidenceCount(claimEvidence(entries, claim)) === 0) return false;
  if (attachedTargets(entries, claim).includes(target)) return false;
  return target === QUESTION_TARGET || subQuestionsOf(entries).some((s) => s.subQuestion === target);
}

const attachDraft = (entries: readonly EvidenceEntry[], kind: "claim-attached" | "claim-detached", claim: string, target: string): ClaimAttachDraft => {
  const ev = claimEvidence(entries, claim);
  return { kind, claim, target, thinkingSeq: latestOf(entries, claim)!.seq, runs: [...ev.runs], items: ev.items.map((i) => ({ ...i })) } as ClaimAttachDraft;
};
export function planClaimAttach(entries: readonly EvidenceEntry[], claim: string, target: string): ClaimAttachDraft | null {
  return canAttach(entries, claim, target) ? attachDraft(entries, "claim-attached", claim, target) : null;
}
// Detaching is allowed whenever it is attached there (the owner's Q-C1 answer: detach yes).
export function planClaimDetach(entries: readonly EvidenceEntry[], claim: string, target: string): ClaimAttachDraft | null {
  return latestOf(entries, claim) !== null && attachedTargets(entries, claim).includes(target) ? attachDraft(entries, "claim-detached", claim, target) : null;
}

// The owner, 2026-12-09 ("I approve 1-3 so you can continue.", item 1: a claim that loses all its evidence is detached
// from the question automatically; plan 020): one detach draft for every place a claim is attached to while it has no
// evidence left (an edit that cleared its run slot, an attachment taken off, a saved item removed). Empty when every
// attached claim still has evidence, so a caller can run it after any change without effect.
export function planBareDetaches(entries: readonly EvidenceEntry[]): ClaimAttachDraft[] {
  const claims = new Set<string>();
  for (const e of entries) if (e.kind === "thinking" && typeof (e as { claim?: unknown }).claim === "string") claims.add((e as unknown as { claim: string }).claim);
  const out: ClaimAttachDraft[] = [];
  for (const claim of claims) {
    const targets = attachedTargets(entries, claim);
    if (targets.length === 0 || evidenceCount(claimEvidence(entries, claim)) > 0) continue;
    for (const t of targets) {
      const d = planClaimDetach(entries, claim, t);
      if (d) out.push(d);
    }
  }
  return out;
}

// What the student typed for a sub-question, kept as the central question's typed text is (evidence/question.ts
// `questionText`: one line, trimmed, at most QUESTION_MAX_CHARS characters); null when nothing is left.
export function subQuestionText(raw: string): string | null {
  const one = raw.replace(/\s+/g, " ").trim();
  if (one === "") return null;
  return [...one].slice(0, QUESTION_MAX_CHARS).join("").trim();
}
export function planSubQuestion(entries: readonly EvidenceEntry[], raw: string): SubQuestionDraft | null {
  const text = subQuestionText(raw);
  return text === null ? null : { kind: "sub-question", subQuestion: nextSubQuestionId(entries), text };
}

// ---- Plan 031, unit N: pinned statements, "I wonder", Remove, a run added -------------------------------------------
//
// docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md N5-N8, N10; docs/completion/031-N.md. The
// owner, 2026-12-14, verbatim: "When a statement card is offered and The student agrees or disagrees, the statement
// should automatically become another pinned claim under investigation. If the student clicks Wonder, the card should be
// added to the pinned claims, but with a pastel blue card backgrond and "I wonder" instead of "I think" at the top. It
// should have a Remove link, and also when a run is added, it should change to an I think statement with a yellow card."
// "Once the student has chosen a sign, it should directly become a pinned claim at the top of the stack."
//
// A pinned statement is a statement whose first version has `from` an approved statement id and no words (contracts
// ThinkingEntry, plan 031). Its words are the posing's (`statementWords`); its stance is the latest answer to that
// statement (`pinStance`); it reads "I wonder" while that answer is Wonder and nothing has ever been cited or attached
// to it (`isWonderCard`). Nothing here writes a statement's approved words into the record.

const isStatementId = (from: unknown): from is string => typeof from === "string" && !CLAIM_ID.test(from);

// Whether `card` is a pinned statement (its first version: `from` a statement id, no words).
export const isPinnedStatement = (card: Pick<ClaimCard, "first">): boolean => isStatementId(card.first.from) && card.first.text === "";

// Whether the statement's latest version is a "Remove".
export const claimRemoved = (card: Pick<ClaimCard, "latest">): boolean => card.latest.removed === true;

// The words of statement `id` as the record holds them: its latest posing's `words` (the words shown), or null.
export function statementWords(entries: readonly EvidenceEntry[], id: string): string | null {
  let words: string | null = null;
  for (const e of entries) if (e.kind === "statement" && e.response === null && e.statementId === id) words = e.words;
  return words;
}

// The latest answer to a pinned statement's statement (Agree, Disagree, Wonder or the opinion answer), or null.
export function pinStance(entries: readonly EvidenceEntry[], claim: string): "agree" | "disagree" | "wonder" | "opinion" | null {
  const from = claimFrom(entries, claim);
  if (!isStatementId(from)) return null;
  let stance: "agree" | "disagree" | "wonder" | "opinion" | null = null;
  for (const e of entries) if (e.kind === "statement" && e.statementId === from && e.response !== null) stance = e.response;
  return stance;
}

// Whether anything has ever been cited (a run in a version) or attached (an `attachment` op attach) to the statement.
export function everHadEvidence(entries: readonly EvidenceEntry[], claim: string): boolean {
  const vs = claimVersions(entries, claim);
  if (vs.some((v) => v.evidence.length > 0)) return true;
  const mine = new Set(vs.map((v) => v.seq));
  return entries.some((e) => e.kind === "attachment" && e.op === "attach" && mine.has(e.thinkingSeq));
}

// An "I wonder" card: a pinned statement in the think form whose stance is Wonder and that has never had evidence.
export function isWonderCard(entries: readonly EvidenceEntry[], claim: string): boolean {
  const card = claimsOf(entries).find((c) => c.claim === claim);
  if (!card || !isPinnedStatement(card) || card.form !== "think" || claimRemoved(card)) return false;
  return pinStance(entries, claim) === "wonder" && !everHadEvidence(entries, claim);
}

// A pinned statement for statement `id`, unless the page's activity already has a card from it that has not been
// removed (one card per statement per activity: a second answer, or the answer after a triad's pick, adds nothing).
// Null also when the record holds no posing of `id`, or `id` is not an approved statement id.
export function planPinStatement(entries: readonly EvidenceEntry[], id: string, page: string, activityOf: (page: string) => string): ThinkingDraft | null {
  if (!isStatementId(id) || !STATEMENT_FROM_IDS.has(id) || !statementPosed(entries, id)) return null;
  const here = activityOf(page);
  if (claimsOf(entries).some((c) => c.first.from === id && claimActivity(c, activityOf) === here && !claimRemoved(c))) return null;
  return {
    kind: "thinking",
    box: "think",
    version: 1,
    previousSeq: null,
    text: "",
    because: "",
    frame: null,
    evidence: [],
    ideaSource: "student",
    kept: false,
    claim: nextClaimId(entries),
    form: "think",
    from: id,
  };
}

// "Remove": offered on an "I wonder" card only.
export const canRemove = (entries: readonly EvidenceEntry[], claim: string): boolean => isWonderCard(entries, claim);
export function planRemove(entries: readonly EvidenceEntry[], claim: string): ThinkingDraft | null {
  if (!canRemove(entries, claim)) return null;
  return { ...nextVersion(latestOf(entries, claim)!, {}), removed: true };
}

// Plan 031 iteration 2 (I2-N1, I2-N3; the owner: "a subtle garbage can link in the lower right corner of pinned claims
// that sends them to a "Discarded" portion"): DISCARD a pinned claim (the think form), from its garbage can or from
// "Dismiss" on the statement card it was pinned from. The same record shape as "Remove": a later version with
// `removed: true` (contracts ThinkingEntry), so nothing new is written; the card is then listed under "Discarded".
export function canDiscard(entries: readonly EvidenceEntry[], claim: string): boolean {
  const latest = latestOf(entries, claim);
  return latest !== null && latest.removed !== true && latest.form === "think";
}
export function planDiscard(entries: readonly EvidenceEntry[], claim: string): ThinkingDraft | null {
  if (!canDiscard(entries, claim)) return null;
  return { ...nextVersion(latestOf(entries, claim)!, {}), removed: true };
}

// The card pinned from statement `id` in this page's activity and not discarded (the one "Test this claim" and
// "Dismiss" act on), or null.
export function activePinFrom(entries: readonly EvidenceEntry[], id: string, page: string, activityOf: (page: string) => string): string | null {
  const here = activityOf(page);
  return claimsOf(entries).find((c) => c.first.from === id && claimActivity(c, activityOf) === here && !claimRemoved(c))?.claim ?? null;
}

// The words a card shows: its latest words, or, for a pinned statement the student has not put in words, the
// statement's words as posed. Never written to the record.
export function cardWords(entries: readonly EvidenceEntry[], card: ClaimCard): string {
  return card.latest.text === "" && isPinnedStatement(card) ? (statementWords(entries, card.first.from!) ?? "") : card.latest.text;
}

// "Add a run that shows it" on a card: a new version citing run `run` beside the runs it cites already (its words, form
// and starter kept). Null when it already cites that run, or for a removed statement.
export function planClaimRun(entries: readonly EvidenceEntry[], claim: string, run: number): ThinkingDraft | null {
  const latest = latestOf(entries, claim);
  if (!latest || latest.removed === true || !Number.isInteger(run) || run <= 0) return null;
  if (latest.evidence.some((r) => r.kind === "run" && r.run === run)) return null;
  const v = nextVersion(latest, { evidence: [...latest.evidence, { kind: "run", run }] });
  return latest.starter ? { ...v, starter: { ...latest.starter } } : v;
}

// ---- Checks ----------------------------------------------------------------------------------------------------------

// A `thinking` entry's CL1 fields: both or neither; `claim` of the form claim-<n>; `form` one of CLAIM_FORMS; only on
// the think box. Null for an entry without them (every entry written before CL1) and for any other kind.
export function thinkingClaimProblem(x: unknown): string | null {
  if (!isRecord(x) || x.kind !== "thinking") return null;
  const has = "claim" in x;
  const hasForm = "form" in x;
  if (!has && !hasForm) return "from" in x ? "from names no claim" : null;
  if (!has) return "a form names no claim";
  if (!hasForm) return "a claim has no form";
  if (typeof x.claim !== "string" || !CLAIM_ID.test(x.claim)) return "claim is not claim-<n>";
  if (!(CLAIM_FORMS as readonly unknown[]).includes(x.form)) return `form "${String(x.form)}" is not one of ${CLAIM_FORMS.join(", ")}`;
  if (x.box !== "think") return "a claim is a version of the think box";
  // Plan 031 unit N: `removed` is true only, on a later version ("Remove" on a pinned "I wonder" card).
  if ("removed" in x && (x.removed !== true || x.previousSeq === null)) return "removed is true, and only on a later version";
  // Plan 031 unit N: a first version with no words is a pinned statement: its `from` names an approved statement.
  if (x.version === 1 && x.text === "" && !(typeof x.from === "string" && !CLAIM_ID.test(x.from))) return "a statement with no words is a pinned statement, from an approved statement";
  return "from" in x ? fromProblem(x) : null;
}

// Plan 021, unit OX6: a version's optional `from` (OX-D8 best guess (b)): claim-<n>, not the statement itself, only on
// version 1, in the think form, with no evidence (the past statement's evidence does not come with it; OX-D9).
// Plan 021, unit OX9 ("Test this"): widened to also take the id of an approved statement (TEST_FROM_IDS), on the same
// terms (version 1, think form, no evidence). OX6's message is kept for a value that is neither, so its tests read
// unedited.
function fromProblem(x: Record<string, unknown>): string | null {
  // Plan 030 C-U2: any curriculum's statement (STATEMENT_FROM_IDS; was TEST_FROM_IDS, flood's and wildfire's only).
  if (typeof x.from !== "string" || !(CLAIM_ID.test(x.from) || STATEMENT_FROM_IDS.has(x.from))) return "from is not claim-<n>";
  if (x.from === x.claim) return "a statement is not brought from itself";
  if (x.version !== 1 || x.previousSeq !== null) return "from is only on a statement's first version";
  if (x.form !== "think") return "a statement brought from another is in the think form";
  if (!Array.isArray(x.evidence) || x.evidence.length !== 0) return "a statement brought from another carries no evidence";
  return null;
}

// Its links: the first version of a new id is version 1 with no previous; a later one follows that statement's latest.
export function thinkingClaimLinkProblem(x: unknown, earlier: readonly EvidenceEntry[]): string | null {
  if (!isRecord(x) || x.kind !== "thinking" || typeof x.claim !== "string") return null;
  const latest = latestOf(earlier, x.claim);
  if (latest === null) {
    if (x.version !== 1 || x.previousSeq !== null) return `${x.claim} has no earlier version`;
    // Plan 021, unit OX6: the statement it was brought from is an earlier statement in the record.
    if (typeof x.from === "string" && CLAIM_ID.test(x.from) && latestOf(earlier, x.from) === null) return `from: ${x.from} is not a statement in the record`;
    // Plan 021, unit OX9: a statement id names one the student has answered earlier in the record.
    // Plan 031 unit N: a PINNED statement (no words of the student's) needs only a posing of it (a triad's pick posts the
    // posing before any answer); an adaptation keeps OX9's rule.
    if (typeof x.from === "string" && !CLAIM_ID.test(x.from) && !statementAnswered(earlier, x.from) && !(x.text === "" && statementPosed(earlier, x.from))) return `from: ${x.from} has no answer in the record`;
    return null;
  }
  if (x.previousSeq !== latest.seq || x.version !== latest.version + 1) return `a version of ${x.claim} does not follow its latest (#${latest.seq})`;
  return null;
}

const ATTACH_KEYS = ["kind", "claim", "target", "thinkingSeq", "runs", "items"] as const;
const SUB_KEYS = ["kind", "subQuestion", "text"] as const;
const STAMPS = ["seq", "at", "rung"];

const keyProblem = (x: Record<string, unknown>, keys: readonly string[], kind: string): string | null => {
  const extra = Object.keys(x).find((k) => !keys.includes(k) && !STAMPS.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of a ${kind} entry`;
  const missing = keys.find((k) => !(k in x));
  return missing !== undefined ? `field "${missing}" is missing` : null;
};

// A `claim-attached`, `claim-detached` or `sub-question` entry's shape. Null for any other kind.
export function claimEntryProblem(x: unknown): string | null {
  if (!isRecord(x)) return null;
  if (x.kind === "claim-attached" || x.kind === "claim-detached") {
    const k = keyProblem(x, ATTACH_KEYS, x.kind);
    if (k !== null) return k;
    if (typeof x.claim !== "string" || !CLAIM_ID.test(x.claim)) return "claim is not claim-<n>";
    if (typeof x.target !== "string" || (x.target !== QUESTION_TARGET && !SUB_QUESTION_ID.test(x.target))) return `target is not "${QUESTION_TARGET}" or subq-<n>`;
    if (!isSeq(x.thinkingSeq)) return "thinkingSeq is not a seq";
    if (!Array.isArray(x.runs) || !x.runs.every((r) => Number.isInteger(r) && (r as number) > 0)) return "runs is not a list of run numbers";
    if (!Array.isArray(x.items)) return "items is not a list";
    for (const i of x.items) {
      if (!isRecord(i) || Object.keys(i).length !== 2 || typeof i.item !== "string" || i.item === "" || !(ATTACHMENT_STANCES as readonly unknown[]).includes(i.stance)) return "an item is not {item, stance}";
    }
    return null;
  }
  if (x.kind === "sub-question") {
    const k = keyProblem(x, SUB_KEYS, "sub-question");
    if (k !== null) return k;
    if (typeof x.subQuestion !== "string" || !SUB_QUESTION_ID.test(x.subQuestion)) return "subQuestion is not subq-<n>";
    if (typeof x.text !== "string" || subQuestionText(x.text) !== x.text) return "text is not one trimmed, non-blank line";
    if ([...x.text].length > QUESTION_MAX_CHARS) return `text is longer than ${QUESTION_MAX_CHARS} characters`;
    return null;
  }
  return null;
}

// Its links: an attach names the statement's latest version and its evidence at that moment, and passes `canAttach`; a
// detach names a statement attached to that target now, and its latest version and evidence.
export function claimEntryLinkProblem(x: unknown, earlier: readonly EvidenceEntry[]): string | null {
  if (!isRecord(x) || (x.kind !== "claim-attached" && x.kind !== "claim-detached")) return null;
  const e = x as unknown as ClaimAttachEntry;
  const latest = latestOf(earlier, e.claim);
  if (latest === null) return `${e.claim} is not a statement in the record`;
  if (e.thinkingSeq !== latest.seq) return `thinkingSeq is not ${e.claim}'s latest version (#${latest.seq})`;
  const ev = claimEvidence(earlier, e.claim);
  if (!same(ev.runs, e.runs) || !same(ev.items, e.items)) return `runs and items are not ${e.claim}'s evidence at that moment`;
  if (e.kind === "claim-attached") {
    if (latest.form !== "claim") return `${e.claim} is not in the claim form`;
    if (evidenceCount(ev) === 0) return `${e.claim} has no evidence`;
    if (attachedTargets(earlier, e.claim).includes(e.target)) return `${e.claim} is already attached to ${e.target}`;
    if (e.target !== QUESTION_TARGET && !subQuestionsOf(earlier).some((s) => s.subQuestion === e.target)) return `${e.target} is not a sub-question in the record`;
    return null;
  }
  return attachedTargets(earlier, e.claim).includes(e.target) ? null : `${e.claim} is not attached to ${e.target}`;
}

// A checked draft rebuilt in its fixed key order (evidence.ts), so the exported bytes do not depend on the draft.
export function orderedClaimEntry(x: ClaimAttachDraft | SubQuestionDraft): object {
  if (x.kind === "sub-question") return { kind: x.kind, subQuestion: x.subQuestion, text: x.text };
  return { kind: x.kind, claim: x.claim, target: x.target, thinkingSeq: x.thinkingSeq, runs: [...x.runs], items: x.items.map((i) => ({ item: i.item, stance: i.stance })) };
}

// The statement's activity: the activity of the page its first version was written on (`activityOf` maps a page to
// its activity, or to the page itself where the curriculum has none).
export function claimActivity(card: Pick<ClaimCard, "page">, activityOf: (page: string) => string): string | null {
  return card.page === null ? null : activityOf(card.page);
}

// ---- The common card-move fold (plan 020, unit WF5) ------------------------------------------------------------------
// In evidence/card-moves.ts, re-exported here: the engine's state reads it, and the import guard
// (actions/import-graph.test.ts) keeps engine/state's closure off this file's imports (saved.ts names a document).
export { cardMoves, type CardMove } from "./card-moves";

export type { SubQuestionEntry };
