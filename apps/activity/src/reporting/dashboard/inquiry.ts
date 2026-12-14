// Plan 021, unit OX7 (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, sections 6.3 and 8; OX-D15 best guess
// (a), "yes, display only"; docs/completion/021-OX7.md): the dashboard's Inquiry section, its pure part. One record in,
// what the learner asked and claimed out: the questions in record order, each with its sub-questions and the claims
// attached under it (their evidence and their versions, "I think" -> "I claim"), the answers to "Prove me wrong"
// counterclaims, and the revisions.
//
// DISPLAY ONLY. Nothing here is a level, a rating, a count toward a level or a judgement of words: no rule reads it and
// no descriptor fires from it (RP1's draft descriptors are listed elsewhere on the dashboard and are not approved).
// Every text a student wrote (a question, a sub-question, a statement's words, a reason) passes through the report's
// name redaction (`redactNames`) before it leaves this module.
//
// Any simulation: it reads only the record kinds plan 020 added (question-set, sub-question, claim-attached,
// claim-detached, a thinking entry's claim and form, attachment, statement, rationale, support) through the record's own
// pure folds (evidence/claims.ts, evidence/question.ts, evidence/saved.ts, evidence/prove.ts). The simulation supplies,
// optionally, its curriculum's page -> activity map and the approved words of an activity's question; without them a
// page is its own group and an activity's question is shown by its id. Flood records exercise it today.
//
// Which question a claim or sub-question belongs to is OX2's derivation (OX-D3 best guess (a); docs/completion/021-OX2.md):
// the question in force on its page at its seq (`questionBoundAt`), the same fold the student's notebook reads.
import type { ClaimForm, EvidenceEntry, EvidenceRef, QuestionSetEntry, StatementAnsweredEntry, StatementPosedEntry, ThinkingEntry } from "@hazbot/contracts";
import { redactNames } from "@hazbot/reporting";
import { attachedTargets, attachedTo, claimEvidence, claimsOf, claimVersions, questionAttachments, QUESTION_TARGET, subQuestionsOf } from "../../evidence/claims";
import { isProvePosing } from "../../evidence/prove";
import { questionBoundAt, questionKey } from "../../evidence/question";

// ---- Words (researcher-facing labels, not student wording) ------------------------------------------------------

export const INQUIRY_NOTE =
  "What the learner asked and claimed, in record order: each question with its sub-questions and the claims attached under it, their evidence and how each claim's form changed; the answers to \"Prove me wrong\"; the revisions. Display only: no level, no rating, and no rule reads any of it (plan 021, OX-D15). The learner's words are shown with names withheld.";
export const FORM_WORDS: { readonly [F in ClaimForm]: string } = { think: "I think", claim: "I claim" };
export const SOURCE_WORDS: { readonly [S in QuestionSetEntry["source"] | "none"]: string } = {
  written: "written",
  chosen: "chosen",
  activity: "the page's own question",
  none: "no question recorded on the page",
};

const CLIP = 300;
const clip = (s: string): string => (s.length <= CLIP ? s : `${s.slice(0, CLIP - 1)}…`);
const words = (s: string): string => clip(redactNames(s).text);

// ---- The view ------------------------------------------------------------------------------------------------------

export interface InquiryVersion {
  readonly seq: number;
  readonly at: number;
  readonly page: string | null;
  readonly form: ClaimForm;
  readonly text: string;
  // Its evidence refs, as words ("run 2", "unfinished run (started #14)", "saved item item-3").
  readonly evidence: readonly string[];
  // "I still think this": the same wording kept.
  readonly kept: boolean;
}

export interface InquiryClaim {
  readonly claim: string;
  readonly page: string | null;
  readonly form: ClaimForm;
  readonly text: string;
  // Its evidence now: the runs the latest version names and the saved items attached to it, with their stance.
  readonly runs: readonly number[];
  readonly items: readonly { readonly item: string; readonly stance: string }[];
  // Each version's form, consecutive repeats folded ("I think" -> "I claim").
  readonly forms: readonly ClaimForm[];
  readonly versions: readonly InquiryVersion[];
}

export interface InquirySubQuestion {
  readonly id: string;
  readonly seq: number;
  readonly page: string | null;
  readonly text: string;
  readonly claims: readonly InquiryClaim[];
}

export interface InquiryQuestion {
  // `<group>|<questionKey>` (the group is the page's activity, or the page), or `none|<page>`.
  readonly id: string;
  readonly source: QuestionSetEntry["source"] | "none";
  readonly page: string | null;
  readonly activity: string | null;
  // The learner's words (redacted) for a written question; else null.
  readonly text: string | null;
  // The curriculum's approved words for an activity's question, when the simulation gives them; else null.
  readonly approved: string | null;
  // The variables the learner confirmed (the latest entry of this question that carries them); null when never.
  readonly variables: readonly string[] | null;
  // Every question-set entry of this question, in record order (a re-set or a confirmation of the chips adds one).
  readonly seqs: readonly number[];
  readonly at: number | null;
  readonly claims: readonly InquiryClaim[];
  readonly subQuestions: readonly InquirySubQuestion[];
}

export interface InquiryAnswer {
  readonly seq: number;
  readonly at: number;
  readonly page: string | null;
  readonly response: StatementAnsweredEntry["response"];
  readonly evidence: readonly string[];
  readonly noEvidence: string | null;
  // The latest reason the learner gave for this answer (redacted); null when none.
  readonly reason: string | null;
}

export interface InquiryRefutation {
  readonly posedSeq: number;
  readonly at: number;
  readonly page: string | null;
  readonly statement: string;
  // The words posed, frozen as posed (the curriculum's approved statement words).
  readonly words: string;
  readonly answers: readonly InquiryAnswer[];
}

export type RevisionKind = "edit" | "to-claim" | "to-think" | "detached";
export const REVISION_WORDS: { readonly [K in RevisionKind]: string } = {
  edit: "edited",
  "to-claim": "I think → I claim",
  "to-think": "I claim → I think",
  detached: "detached",
};

export interface InquiryRevision {
  readonly seq: number;
  readonly at: number;
  readonly page: string | null;
  readonly claim: string;
  readonly kind: RevisionKind;
  readonly fromSeq: number | null;
  readonly before: string | null;
  readonly after: string | null;
  readonly kept: boolean;
  // For a detach: what it was detached from ("the question", or a sub-question's id).
  readonly target: string | null;
  // Completed runs whose end lies between the earlier version (or the attach) and this entry; saved items attached to
  // the claim in that span. Facts of order, never a verdict.
  readonly runsBetween: readonly number[];
  readonly itemsAttachedBetween: number;
}

export interface InquiryView {
  readonly questions: readonly InquiryQuestion[];
  // Claims attached to nothing now.
  readonly unattached: readonly InquiryClaim[];
  readonly refutations: readonly InquiryRefutation[];
  readonly revisions: readonly InquiryRevision[];
  // Whether the record holds any of it (the dashboard leaves the section out when not).
  readonly any: boolean;
}

export interface InquiryContext {
  // The page's activity (the curriculum's `questions.pages`), or the page itself; default: the page itself.
  readonly activityOf?: (page: string) => string;
  // The approved words of an activity's question (the curriculum's `questions.rows`), or null.
  readonly questionWords?: (activity: string) => string | null;
  // The record's completed runs (number, page, end seq), for "runs between".
  readonly runs?: readonly { readonly run: number; readonly page: string | null; readonly endedSeq: number }[];
}

type Version = ThinkingEntry & { claim: string; form: ClaimForm };

function refWords(r: EvidenceRef): string {
  switch (r.kind) {
    case "run":
      return `run ${r.run}`;
    case "runPoint":
      return `unfinished run (started #${r.startedSeq})`;
    case "item":
      return `saved item ${r.item}`;
    default:
      return r.kind;
  }
}

const foldRepeats = <T>(xs: readonly T[]): T[] => xs.filter((x, i) => i === 0 || xs[i - 1] !== x);

export function inquiryView(entries: readonly EvidenceEntry[], ctx: InquiryContext = {}): InquiryView {
  const activityOf = ctx.activityOf ?? ((p: string) => p);
  const groupOf = (page: string | null): string => (page === null ? "" : activityOf(page));
  const idOf = (q: QuestionSetEntry | null, page: string | null): string => (q === null ? `none|${page ?? ""}` : `${groupOf(q.rung)}|${questionKey(q)}`);
  const runs = ctx.runs ?? [];
  const runsBetween = (a: number, b: number): number[] => runs.filter((r) => r.endedSeq > a && r.endedSeq < b).map((r) => r.run);

  // Each claim, as shown.
  const cards = claimsOf(entries);
  const claimCache = new Map<string, InquiryClaim>();
  const claimOf = (claim: string): InquiryClaim => {
    const got = claimCache.get(claim);
    if (got) return got;
    const vs = claimVersions(entries, claim);
    const card = cards.find((c) => c.claim === claim);
    const ev = claimEvidence(entries, claim);
    const latest = vs[vs.length - 1];
    const out: InquiryClaim = {
      claim,
      page: card?.page ?? null,
      form: latest?.form ?? "think",
      text: latest ? words(latest.text) : "",
      runs: ev.runs,
      items: ev.items.map((i) => ({ item: i.item, stance: i.stance })),
      forms: foldRepeats(vs.map((v) => v.form)),
      versions: vs.map((v) => ({ seq: v.seq, at: v.at, page: v.rung, form: v.form, text: words(v.text), evidence: v.evidence.map(refWords), kept: v.kept })),
    };
    claimCache.set(claim, out);
    return out;
  };

  // The questions, in the order each was first set; a re-set (or a confirmation of the chips) joins its first.
  const questions = new Map<string, { first: QuestionSetEntry; seqs: number[]; variables: readonly string[] | null; claims: string[]; subs: InquirySubQuestion[] }>();
  const none = new Map<string, { page: string | null; seq: number; at: number; claims: string[]; subs: InquirySubQuestion[] }>();
  for (const e of entries) {
    if (e.kind !== "question-set") continue;
    const id = idOf(e, e.rung);
    const got = questions.get(id);
    if (got) {
      got.seqs.push(e.seq);
      if (e.variables !== undefined) got.variables = e.variables;
    } else questions.set(id, { first: e, seqs: [e.seq], variables: e.variables ?? null, claims: [], subs: [] });
  }
  const bucket = (page: string | null, seq: number, at: number): { claims: string[]; subs: InquirySubQuestion[] } => {
    const q = questionBoundAt(entries, page, seq);
    if (q !== null) return questions.get(idOf(q, page))!;
    const id = idOf(null, page);
    const got = none.get(id);
    if (got) return got;
    const made = { page, seq, at, claims: [], subs: [] };
    none.set(id, made);
    return made;
  };
  for (const a of questionAttachments(entries)) bucket(a.rung, a.seq, a.at).claims.push(a.claim);
  for (const s of subQuestionsOf(entries)) {
    const at = entries.find((e) => e.seq === s.seq)?.at ?? 0;
    bucket(s.page, s.seq, at).subs.push({ id: s.subQuestion, seq: s.seq, page: s.page, text: words(s.text), claims: attachedTo(entries, s.subQuestion).map(claimOf) });
  }

  // The page's own question (source "activity": the page showed it, the learner did not pose it) is shown only as the
  // parent of something the learner attached or wrote under it.
  const shown: (InquiryQuestion & { order: number })[] = [];
  for (const [id, q] of questions) {
    const f = q.first;
    if (f.source === "activity" && q.claims.length === 0 && q.subs.length === 0) continue;
    shown.push({
      order: f.seq,
      id,
      source: f.source,
      page: f.rung,
      activity: f.activity,
      text: f.source === "written" && f.text !== null ? words(f.text) : null,
      approved: f.activity !== null ? (ctx.questionWords?.(f.activity) ?? null) : null,
      variables: q.variables,
      seqs: q.seqs,
      at: f.at,
      claims: q.claims.map(claimOf),
      subQuestions: q.subs,
    });
  }
  for (const [id, n] of none) {
    shown.push({ order: n.seq, id, source: "none", page: n.page, activity: null, text: null, approved: null, variables: null, seqs: [], at: null, claims: n.claims.map(claimOf), subQuestions: n.subs });
  }
  shown.sort((a, b) => a.order - b.order);

  const unattached = cards.filter((c) => attachedTargets(entries, c.claim).length === 0).map((c) => claimOf(c.claim));

  // "Prove me wrong": each counterclaim posed in the card, with every answer to it.
  const refutations: InquiryRefutation[] = [];
  for (const p of entries) {
    if (p.kind !== "statement" || p.response !== null || !isProvePosing(entries, p)) continue;
    const posing = p as StatementPosedEntry;
    const answers: InquiryAnswer[] = [];
    for (const e of entries) {
      if (e.kind !== "statement" || e.response === null) continue;
      const a = e as StatementAnsweredEntry;
      if (a.posedSeq !== posing.seq) continue;
      const reasons = entries.filter((x) => x.kind === "rationale" && x.stanceSeq === a.seq);
      const reason = reasons.at(-1);
      answers.push({
        seq: a.seq,
        at: a.at,
        page: a.rung,
        response: a.response,
        evidence: "evidence" in a ? a.evidence.map(refWords) : [],
        noEvidence: "noEvidence" in a ? a.noEvidence : null,
        reason: reason !== undefined && reason.kind === "rationale" ? words(reason.text) : null,
      });
    }
    refutations.push({ posedSeq: posing.seq, at: posing.at, page: posing.rung, statement: posing.statementId, words: posing.words, answers });
  }

  // Revisions: every later version of a claim (an edit, or a change of form), and every detach.
  const revisions: InquiryRevision[] = [];
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  const versionSeqs = new Map<string, Set<number>>();
  for (const c of cards) versionSeqs.set(c.claim, new Set(claimVersions(entries, c.claim).map((v) => v.seq)));
  const itemsBetween = (claim: string, a: number, b: number): number =>
    entries.filter((x) => x.kind === "attachment" && x.op === "attach" && x.seq > a && x.seq < b && (versionSeqs.get(claim)?.has(x.thinkingSeq) ?? false)).length;
  for (const e of entries) {
    // Plan 031 unit N: a "Remove" version (`removed`, on a pinned "I wonder" card) is not a revision.
    if (e.kind === "thinking" && typeof e.claim === "string" && e.form !== undefined && e.previousSeq !== null && e.removed !== true) {
      const prev = bySeq.get(e.previousSeq);
      if (prev === undefined || prev.kind !== "thinking" || prev.claim !== e.claim || prev.form === undefined) continue;
      const v = e as Version;
      const kind: RevisionKind = prev.form === v.form ? "edit" : v.form === "claim" ? "to-claim" : "to-think";
      revisions.push({
        seq: v.seq,
        at: v.at,
        page: v.rung,
        claim: v.claim,
        kind,
        fromSeq: prev.seq,
        before: words(prev.text),
        after: words(v.text),
        kept: v.kept,
        target: null,
        runsBetween: runsBetween(prev.seq, v.seq),
        itemsAttachedBetween: itemsBetween(v.claim, prev.seq, v.seq),
      });
    } else if (e.kind === "claim-detached") {
      const attach = entries.filter((x) => x.kind === "claim-attached" && x.claim === e.claim && x.target === e.target && x.seq < e.seq).at(-1);
      const from = attach?.seq ?? null;
      revisions.push({
        seq: e.seq,
        at: e.at,
        page: e.rung,
        claim: e.claim,
        kind: "detached",
        fromSeq: from,
        before: null,
        after: null,
        kept: false,
        target: e.target === QUESTION_TARGET ? "the question" : e.target,
        runsBetween: from === null ? [] : runsBetween(from, e.seq),
        itemsAttachedBetween: from === null ? 0 : itemsBetween(e.claim, from, e.seq),
      });
    }
  }

  const questionsOut = shown.map(({ order: _order, ...q }) => q);
  return {
    questions: questionsOut,
    unattached,
    refutations,
    revisions,
    any: questionsOut.length > 0 || cards.length > 0 || refutations.length > 0,
  };
}
