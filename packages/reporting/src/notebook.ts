// Plan 020, unit RP1: items of the descriptors of the evidence plan 020 added,
// for any simulation whose record holds it. Proposed on
// docs/pedagogy/review/reporting-020-evidence-2026-12-09.md; plan 020, unit RS3:
// APPROVED by the owner's decisions review, round 2 (2026-12-09), so they are now
// rows of DESCRIPTORS (weighed by rule set 3) or, for RP-2 and half of RP-6, of
// RECORDED_DESCRIPTORS (descriptors.ts). RP-6 is split here: a detach with a
// completed run or evidence against in between is
// `detached-a-claim-after-new-evidence`; any other is `detached-a-claim`.
// Simulation-agnostic: the simulation
// supplies its completed runs and, optionally, how saved items attach to a
// version of a statement (apps/activity/src/evidence/saved.ts `attachmentsOf`,
// which this package may not import).
//
// Read: the kinds `question-set` (source only), `sub-question` (that it exists),
// `claim-attached` and `claim-detached` (claim, target, the evidence they name),
// a `thinking` entry's `claim`, `form`, `evidence` and seq, `attachment` entries'
// op, stance and version, a statement answer's response and evidence, its
// posing's support's decision key, and whether a `rationale` names the answer.
// NEVER read: any text (a written question, a sub-question, a statement's words,
// a reason). A record without these kinds and fields gives no item here, so an
// older record's items are byte-identical.
//
// One item per match, all on the record's activity page (the entry's `rung`):
//  - wrote-own-question / chose-a-question-to-investigate: a `question-set` with
//    source `written` / `chosen`. Source `activity` (the page showing its own
//    question) is the page's act, not the student's: no item.
//  - wrote-a-sub-question: each `sub-question` entry.
//  - attached-a-claim-with-evidence: each `claim-attached`; facets `target`
//    (question or sub-question), `evidence` (run, saved-item), `stance` (the
//    stances of attached saved items, when any). Rests on the entry, the
//    statement's version it names, the cited completed runs' start and end, and
//    the `attachment` entries of the saved items it names (when the simulation
//    gives `attachmentsAt`).
//  - attached-a-claim-resting-on-two-or-more-pieces: the same, when the entry
//    names two or more pieces (runs plus saved items).
//  - detached-a-claim-after-new-evidence / detached-a-claim: each `claim-detached`
//    (the first when `since` names run-completed or evidence-against, else the
//    second: plan 020 RS3, RP-6); facets `target`, `evidenceThen`
//    (none when it named no evidence: the detach CL1 writes itself once a claim's
//    last evidence is removed), and `since`: what came between the latest attach
//    of that claim to that target and the detach (new-version, run-completed,
//    evidence-against), absent when nothing did.
//  - made-a-claim-after-investigating / marked-a-claim-still-investigating: a
//    statement's version whose form is `claim` / `think` while its previous
//    version's was the other (a change of form only, as CL1 writes it).
//  - revised-a-claim-after-new-evidence: a statement's version in the same form
//    as its previous one (an edit), with a run of the page completed, or a saved
//    item attached to the statement, between the two versions (facet `after`).
//  - disagreed-with-a-counterclaim-citing-a-run: a disagree citing a run (a
//    completed run, or an unfinished one, PA4's `runPoint`) whose posing's support
//    carries a decision key starting `R-prove:` (apps/activity/src/evidence/prove.ts);
//    facets `statement`, `reason` (given, when a `rationale` names the answer),
//    and `runs` (unfinished, when a cited run is unfinished, as statements.ts marks it).

import type {
  ClaimAttachedEntry,
  EvidenceEntry,
  StatementAnsweredEntry,
  StatementOpinionEntry,
  ThinkingEntry,
} from "@hazbot/contracts";
import { cardMoveDescriptor, cardMoveKind, isCardVersion, newEvidenceBetween, REVISED_AFTER_NEW_EVIDENCE } from "./card-moves";
import type { ItemDraft } from "./extract";
import type { CompletedRunRef } from "./statements";

// The key prefix of a counterclaim card's support (apps/activity/src/evidence/prove.ts PROVE_KEY_PREFIX).
export const COUNTERCLAIM_KEY_PREFIX = "R-prove:";

// The saved items attached to the wording of the statement version `thinkingSeq`, folded over `entries`
// (apps/activity/src/evidence/saved.ts `attachmentsOf` has this shape).
export type AttachmentsAt = (entries: readonly EvidenceEntry[], thinkingSeq: number) => readonly { readonly item: string; readonly stance: string; readonly seq: number }[];

export interface NotebookContext {
  readonly page: string;
  // Every completed run of the record, numbered as citations number them.
  readonly runs: readonly CompletedRunRef[];
  // When absent, an item rests on no `attachment` entry (it still names the saved items' presence in its facets).
  readonly attachmentsAt?: AttachmentsAt;
}

// Plan 020, unit WF5: a card version and the kinds of move are defined once, in card-moves.ts (shared with the activity's
// card-move fold, apps/activity/src/evidence/claims.ts `cardMoves`); this file's results are unchanged by it.
type Version = ThinkingEntry & { readonly claim: string; readonly form: "think" | "claim" };
const isVersion: (e: EvidenceEntry) => e is Version = isCardVersion;
const runSeqs = (rs: readonly CompletedRunRef[]): number[] => rs.flatMap((r) => [r.startedSeq, r.endedSeq]);
const targetKind = (t: string): string => (t === "question" ? "question" : "sub-question");
const sorted = (xs: Iterable<string>): string[] => [...new Set(xs)].sort();

export function notebookDrafts(entries: readonly EvidenceEntry[], ctx: NotebookContext): ItemDraft[] {
  const out: ItemDraft[] = [];
  const bySeq = new Map<number, EvidenceEntry>(entries.map((e) => [e.seq, e]));
  const runByNumber = new Map(ctx.runs.map((r) => [r.run, r]));
  const pageRuns = ctx.runs.filter((r) => r.page === ctx.page);
  const before = (seq: number): EvidenceEntry[] => entries.filter((e) => e.seq <= seq);
  const attachmentSeqs = (upTo: number, thinkingSeq: number, items: readonly string[]): number[] => {
    if (ctx.attachmentsAt === undefined || items.length === 0) return [];
    return ctx.attachmentsAt(before(upTo), thinkingSeq)
      .filter((a) => items.includes(a.item) && bySeq.has(a.seq))
      .map((a) => a.seq);
  };
  const versions = entries.filter(isVersion);
  const versionSeqsOf = (claim: string): Set<number> => new Set(versions.filter((v) => v.claim === claim).map((v) => v.seq));

  for (const e of entries) {
    if (e.rung !== ctx.page) continue;

    if (e.kind === "question-set") {
      if (e.source === "written") out.push({ descriptor: "wrote-own-question", seqs: [e.seq], act: e.seq });
      else if (e.source === "chosen") out.push({ descriptor: "chose-a-question-to-investigate", seqs: [e.seq], act: e.seq, ...(e.activity !== null ? { facets: { activity: [e.activity] } } : {}) });
      continue;
    }

    if (e.kind === "sub-question") {
      out.push({ descriptor: "wrote-a-sub-question", seqs: [e.seq], act: e.seq });
      continue;
    }

    if (e.kind === "claim-attached") {
      const runs = [...new Set(e.runs)].map((n) => runByNumber.get(n)).filter((r): r is CompletedRunRef => r !== undefined);
      const seqs = [e.seq, ...(bySeq.has(e.thinkingSeq) ? [e.thinkingSeq] : []), ...runSeqs(runs), ...attachmentSeqs(e.seq, e.thinkingSeq, e.items.map((i) => i.item))];
      const evidence = [...(e.runs.length > 0 ? ["run"] : []), ...(e.items.length > 0 ? ["saved-item"] : [])];
      const stances = sorted(e.items.map((i) => i.stance));
      const facets = { target: [targetKind(e.target)], evidence, ...(stances.length > 0 ? { stance: stances } : {}) };
      out.push({ descriptor: "attached-a-claim-with-evidence", seqs, act: e.seq, key: e.target, facets });
      if (new Set(e.runs).size + new Set(e.items.map((i) => i.item)).size >= 2) {
        out.push({ descriptor: "attached-a-claim-resting-on-two-or-more-pieces", seqs, act: e.seq, key: e.target, facets });
      }
      continue;
    }

    if (e.kind === "claim-detached") {
      const attach = entries.filter((x): x is ClaimAttachedEntry => x.kind === "claim-attached" && x.claim === e.claim && x.target === e.target && x.seq < e.seq).at(-1);
      const evidenceThen = [...(e.runs.length > 0 ? ["run"] : []), ...(e.items.length > 0 ? ["saved-item"] : [])];
      const since: string[] = [];
      if (attach !== undefined) {
        const mine = versionSeqsOf(e.claim);
        const between = (s: number): boolean => s > attach.seq && s < e.seq;
        if (versions.some((v) => v.claim === e.claim && between(v.seq))) since.push("new-version");
        if (pageRuns.some((r) => between(r.endedSeq))) since.push("run-completed");
        if (entries.some((x) => x.kind === "attachment" && x.op !== "detach" && x.stance === "against" && mine.has(x.thinkingSeq) && between(x.seq))) since.push("evidence-against");
      }
      out.push({
        descriptor: since.includes("run-completed") || since.includes("evidence-against") ? "detached-a-claim-after-new-evidence" : "detached-a-claim",
        seqs: [...(attach !== undefined ? [attach.seq] : []), e.seq],
        act: e.seq,
        key: e.target,
        facets: { target: [targetKind(e.target)], evidenceThen: evidenceThen.length > 0 ? evidenceThen : ["none"], ...(since.length > 0 ? { since } : {}) },
      });
      continue;
    }

    if (isVersion(e) && e.previousSeq !== null) {
      const prev = bySeq.get(e.previousSeq);
      const kind = cardMoveKind(e, prev);
      if (kind === null || kind === "new-card" || prev === undefined || !isVersion(prev)) continue;
      if (kind === "make-claim") {
        const cited = [...new Set(e.evidence.flatMap((r) => (r.kind === "run" ? [r.run] : [])))].map((n) => runByNumber.get(n)).filter((r): r is CompletedRunRef => r !== undefined);
        const attached = ctx.attachmentsAt !== undefined ? ctx.attachmentsAt(before(e.seq), e.seq).filter((a) => bySeq.has(a.seq)) : [];
        const evidence = [...(cited.length > 0 ? ["run"] : []), ...(attached.length > 0 ? ["saved-item"] : [])];
        out.push({
          descriptor: cardMoveDescriptor(kind, null)!,
          seqs: [prev.seq, e.seq, ...runSeqs(cited), ...attached.map((a) => a.seq)],
          act: e.seq,
          ...(evidence.length > 0 ? { facets: { evidence } } : {}),
        });
      } else if (kind === "still-investigating") {
        out.push({ descriptor: cardMoveDescriptor(kind, null)!, seqs: [prev.seq, e.seq], act: e.seq });
      } else {
        const found = newEvidenceBetween(entries, prev, e, pageRuns);
        if (cardMoveDescriptor(kind, found) !== REVISED_AFTER_NEW_EVIDENCE) continue;
        const { runs, attachments } = found;
        out.push({
          descriptor: REVISED_AFTER_NEW_EVIDENCE,
          seqs: [prev.seq, e.seq, ...runSeqs(runs), ...attachments.map((x) => x.seq)],
          act: e.seq,
          facets: { after: [...(runs.length > 0 ? ["run-completed"] : []), ...(attachments.length > 0 ? ["attached"] : [])], form: [e.form] },
        });
      }
      continue;
    }

    if (e.kind === "statement" && e.response === "disagree") {
      const a = e as Exclude<StatementAnsweredEntry, StatementOpinionEntry>;
      const posing = bySeq.get(a.posedSeq);
      if (posing === undefined || posing.kind !== "statement" || posing.response !== null || posing.supportSeq === null) continue;
      const support = bySeq.get(posing.supportSeq);
      if (support === undefined || support.kind !== "support" || typeof support.decisionKey !== "string" || !support.decisionKey.startsWith(COUNTERCLAIM_KEY_PREFIX)) continue;
      const completed = [...new Set(a.evidence.flatMap((r) => (r.kind === "run" ? [r.run] : [])))].map((n) => runByNumber.get(n)).filter((r): r is CompletedRunRef => r !== undefined);
      const points = a.evidence.flatMap((r) => (r.kind === "runPoint" && bySeq.has(r.startedSeq) && bySeq.has(r.atSeq) ? [r.startedSeq, r.atSeq] : []));
      if (completed.length === 0 && points.length === 0) continue;
      const reasons = entries.filter((x) => x.kind === "rationale" && x.stanceSeq === a.seq).map((x) => x.seq);
      out.push({
        descriptor: "disagreed-with-a-counterclaim-citing-a-run",
        seqs: [support.seq, posing.seq, ...runSeqs(completed), ...points, a.seq, ...reasons],
        act: a.seq,
        facets: { statement: [a.statementId], ...(reasons.length > 0 ? { reason: ["given"] } : {}), ...(points.length > 0 ? { runs: ["unfinished"] } : {}) },
      });
    }
  }
  return out;
}
