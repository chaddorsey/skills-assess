// Items from statement and thinking entries (plan 010, unit C4), for any
// simulation whose record holds them. Simulation-agnostic: the simulation
// supplies its completed runs, which statements compete, which state a
// misconception, and what a set of cited runs shows (for design rule 2).
//
// Read: which statement, the response, the posing it answers, the cited runs,
// the assistance stamp, the order of entries, and a thinking entry's frame and
// evidence slots. NEVER read: a thinking entry's `text` or `because`, or a
// prediction's `text`. A prediction's presence is read (a Wonder always has
// one); whether it "came true" is not computed.
//
// Plan 012, unit G15: an `opinion` answer ("Can't test -- this statement is an
// opinion.") makes NO item here, and is never one side of a pair: it is not
// counted as an answer for or against anything, cites no run, and the
// descriptor vocabulary (descriptors.ts, the rules files) has no entry for it.
// So choosing it, or not choosing it, changes no item and no score made here.
// Plan 012, G15b (the owner's ruling 10 of 2026-12-04): it is described,
// unscored, by opinion.ts (recorded descriptor `chose-the-opinion-answer`).

import type { EvidenceEntry, StatementAnsweredEntry, StatementOpinionEntry, StatementPosedEntry, ThinkingEntry } from "@hazbot/contracts";
import { STATEMENT_KINDS, type StatementKindRow } from "./claim-kinds.generated";
import type { ItemDraft } from "./extract";
import type { ClaimKind } from "./frameworks";
import type { ItemClaim } from "./items";

// A completed run, numbered as the record's run citations number it (1-based,
// in order of completion over the whole record).
// Plan 020, unit PA4 (the owner's answer of 2026-12-08, "2) agree - count and unfinished"): an answer may also cite an
// UNFINISHED run (contracts EvidenceRef `runPoint`: a paused or cut run). Here it is a ref with `run` 0 (no record
// number: run numbers are 1-based), `endedSeq` the cited point's seq (`atSeq`), its page the rung of its start, and
// `unfinished: true`. A simulation's `bears` reads a run's set-up by `startedSeq`, so it reads this one too.
export interface CompletedRunRef {
  readonly run: number;
  readonly startedSeq: number;
  readonly endedSeq: number;
  readonly page: string | null;
  readonly unfinished?: true;
}

export interface StatementContext {
  // The page whose entries are read (the record's activity page).
  readonly page: string;
  readonly runs: readonly CompletedRunRef[];
  // The claim kind or "about" label of a statement; undefined when unknown.
  readonly kindOf?: (statementId: string) => StatementKindRow | undefined;
  // Whether the ideas two statements are about compete (plan 006's competes-with).
  readonly competes: (a: string, b: string) => boolean;
  // Whether a statement states a misconception (its node's kind).
  readonly isMisconception: (statementId: string) => boolean;
  // Whether runs bear on a kind of claim (design rule 2), given what the
  // record shows up to `untilSeq` (the answer's seq): the simulation compares
  // the runs' set-ups and says whether the student opened a display of change
  // over time during or after them before that seq.
  readonly bears: (kind: ClaimKind, runs: readonly CompletedRunRef[], untilSeq: number) => boolean;
}

export const kindOfStatement = (id: string): StatementKindRow | undefined =>
  Object.prototype.hasOwnProperty.call(STATEMENT_KINDS, id) ? STATEMENT_KINDS[id] : undefined;

// Plan 012, G15: an opinion answer is left out (see the head of the file).
type Answer = Exclude<StatementAnsweredEntry, StatementOpinionEntry>;
const isPosing = (e: EvidenceEntry): e is StatementPosedEntry => e.kind === "statement" && e.response === null;
const isAnswer = (e: EvidenceEntry): e is Answer => e.kind === "statement" && e.response !== null && e.response !== "opinion";
// Plan 016, unit L6c (b): only `run` references are run numbers. An `item` reference names a saved item (a companion
// simulation's run on the companion page), not a run of the page's simulation, so it is not counted here (and no
// descriptor reads it yet); `runPoint`, `graph` and `snapshot` are reserved and carry no run.
const citedRunNumbers = (a: Answer): number[] =>
  [...new Set(a.evidence.flatMap((r) => (r.kind === "run" ? [r.run] : [])))].sort((x, y) => x - y);
// Plan 020, unit PA4: the unfinished runs an answer cites (`runPoint`), as refs (see CompletedRunRef), by start seq.
const citedPoints = (a: Answer, rungOf: (seq: number) => string | null): CompletedRunRef[] => {
  const seen = new Set<number>();
  const out: CompletedRunRef[] = [];
  for (const r of a.evidence) {
    if (r.kind !== "runPoint" || seen.has(r.startedSeq)) continue;
    seen.add(r.startedSeq);
    out.push({ run: 0, startedSeq: r.startedSeq, endedSeq: r.atSeq, page: rungOf(r.startedSeq), unfinished: true });
  }
  return out.sort((x, y) => x.startedSeq - y.startedSeq);
};
// Plan 020, unit PA4: the facet that marks an item resting on an unfinished run ("runs: unfinished"); absent otherwise.
const UNFINISHED_FACETS = { runs: ["unfinished"] } as const;

// The claim an item is offered for, with design rule 2's flag for a claim kind
// and none for an "about" label (the owner's ruling on C1's 48 statements).
function claimOf(ctx: StatementContext, statementId: string, runs: readonly CompletedRunRef[], untilSeq: number): ItemClaim | undefined {
  const row = (ctx.kindOf ?? kindOfStatement)(statementId);
  if (row === undefined) return undefined;
  if ("about" in row) return { statementId, about: row.about };
  return { statementId, claimKind: row.claim, bearsOnClaim: ctx.bears(row.claim, runs, untilSeq) };
}

const runSeqs = (rs: readonly CompletedRunRef[]): number[] => rs.flatMap((r) => [r.startedSeq, r.endedSeq]);

export function statementDrafts(entries: readonly EvidenceEntry[], ctx: StatementContext): ItemDraft[] {
  const out: ItemDraft[] = [];
  const mine = entries.filter((e) => e.rung === ctx.page);
  const posings = new Map<number, StatementPosedEntry>();
  for (const e of entries) if (isPosing(e)) posings.set(e.seq, e);
  const pageRuns = ctx.runs.filter((r) => r.page === ctx.page);
  const runByNumber = new Map(ctx.runs.map((r) => [r.run, r]));
  const answers = mine.filter(isAnswer);
  const rungBySeq = new Map(entries.map((e) => [e.seq, e.rung]));
  const rungOf = (seq: number): string | null => rungBySeq.get(seq) ?? null;
  // The first completed run on the page that starts after `seq` (and, when
  // given, ends before `before`).
  const firstRunAfter = (seq: number, before = Infinity): CompletedRunRef | undefined =>
    pageRuns.find((r) => r.startedSeq > seq && r.endedSeq < before);

  for (const a of answers) {
    const posedSeqs = posings.has(a.posedSeq) ? [a.posedSeq] : [];
    const kind = (ctx.kindOf ?? kindOfStatement)(a.statementId);

    if (a.response === "wonder") {
      out.push({ descriptor: "wondered-about-a-statement", seqs: [...posedSeqs, a.seq], act: a.seq });
      const r = firstRunAfter(a.seq);
      if (r) out.push({ descriptor: "ran-after-wondering", seqs: [...posedSeqs, a.seq, ...runSeqs([r])], act: r.startedSeq });
    } else {
      const completedCited = citedRunNumbers(a)
        .map((n) => runByNumber.get(n))
        .filter((r): r is CompletedRunRef => r !== undefined);
      // Plan 020, unit PA4 ("2) agree - count and unfinished"): an unfinished run cited counts wherever a completed run
      // cited counts, and every item resting on one carries the facet "runs: unfinished". With none cited, exactly as
      // before (no facet).
      const points = citedPoints(a, rungOf);
      const cited = [...completedCited, ...points];
      const unfinished = points.length > 0 ? { facets: UNFINISHED_FACETS } : {};
      if (cited.length > 0) {
        const claim = claimOf(ctx, a.statementId, cited, a.seq);
        const seqs = [...posedSeqs, ...runSeqs(cited), a.seq];
        out.push({ descriptor: "cited-runs-for-a-statement", seqs, act: a.seq, ...(claim ? { claim } : {}), ...unfinished });
        if (claim && claim.bearsOnClaim === true) out.push({ descriptor: "cited-run-bearing-on-claim", seqs, act: a.seq, claim, ...unfinished });
        if (a.response === "disagree" && ctx.isMisconception(a.statementId)) {
          out.push({ descriptor: "disagreed-with-a-misconception-citing-a-run", seqs, act: a.seq, ...(claim ? { claim } : {}), ...unfinished });
        }
        // A run that was not the latest completed one when the student answered. Plan 020, PA4: an unfinished run is
        // earlier when it started before that latest completed run.
        const latest = ctx.runs.filter((r) => r.endedSeq < a.seq).at(-1);
        for (const r of cited) {
          const earlier = r.unfinished === true ? latest !== undefined && r.startedSeq < latest.startedSeq : latest !== undefined && r.run !== latest.run;
          if (earlier) {
            out.push({
              descriptor: "cited-an-earlier-run",
              seqs: [...posedSeqs, ...runSeqs([r]), a.seq],
              act: a.seq,
              ...(claim ? { claim } : {}),
              ...(r.unfinished === true ? { facets: UNFINISHED_FACETS } : {}),
            });
          }
        }
      }
      // Wonder, then a run, then this answer, on the same posing: the latest
      // Wonder before it, and the runs between (those cited, else the first).
      const wonder = answers.filter((w) => w.response === "wonder" && w.posedSeq === a.posedSeq && w.seq < a.seq).at(-1);
      if (wonder) {
        const between = pageRuns.filter((r) => r.startedSeq > wonder.seq && r.endedSeq < a.seq);
        const citedBetween = between.filter((r) => cited.some((c) => c.run === r.run));
        const chain = citedBetween.length > 0 ? citedBetween : between.slice(0, 1);
        if (chain.length > 0) {
          const claim = claimOf(ctx, a.statementId, chain, a.seq);
          out.push({
            descriptor: "tested-statement-before-answering",
            seqs: [...posedSeqs, wonder.seq, ...runSeqs(chain), a.seq],
            // The owner's ruling (docs/completion/C5.md, "Two further rulings on
            // version 2": "if the learner tested it's okay"): the chain carries the
            // stamp of the learner's own run (the Start of its first run), not of
            // the answer, which plan 007's card always stamps prompted-content.
            // A run that was itself cued or prompted keeps that stamp.
            act: chain[0]!.startedSeq,
            ...(claim ? { claim } : {}),
          });
        }
      }
    }

    if (kind !== undefined && "about" in kind && kind.about === "model-limits") {
      out.push({
        descriptor: "answered-a-statement-about-model-limits",
        seqs: [...posedSeqs, a.seq],
        act: a.seq,
        claim: { statementId: a.statementId, about: "model-limits" },
      });
    }

    // Answers to two statements whose ideas compete: this answer and the
    // latest earlier answer to each competing statement.
    const earlier = new Map<string, Answer>();
    for (const b of answers) {
      if (b.seq >= a.seq || b.statementId === a.statementId) continue;
      if (ctx.competes(b.statementId, a.statementId)) earlier.set(b.statementId, b);
    }
    for (const [other, b] of [...earlier.entries()].sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0))) {
      const bPosed = posings.has(b.posedSeq) ? [b.posedSeq] : [];
      out.push({
        descriptor: "answered-competing-statements",
        seqs: [...bPosed, b.seq, ...posedSeqs, a.seq],
        act: a.seq,
        key: other,
      });
    }
  }
  return out;
}

// Items from the thinking box: a framed idea followed by a run (a prediction
// tied to the run that tests it), and a run cited in the box's evidence slot.
export function thinkingDrafts(entries: readonly EvidenceEntry[], ctx: Pick<StatementContext, "page" | "runs">): ItemDraft[] {
  const out: ItemDraft[] = [];
  const pageRuns = ctx.runs.filter((r) => r.page === ctx.page);
  const runByNumber = new Map(ctx.runs.map((r) => [r.run, r]));
  for (const e of entries) {
    if (e.kind !== "thinking" || e.rung !== ctx.page) continue;
    const t = e as ThinkingEntry;
    if (t.frame !== null) {
      const r = pageRuns.find((x) => x.startedSeq > t.seq);
      if (r) out.push({ descriptor: "ran-after-framing-an-idea", seqs: [t.seq, r.startedSeq, r.endedSeq], act: r.startedSeq });
    }
    // Run references only (plan 016, unit L6c (b): the think box writes no `item` reference; one would not be a run).
    const cited = [...new Set(t.evidence.flatMap((x) => (x.kind === "run" ? [x.run] : [])))]
      .map((n) => runByNumber.get(n))
      .filter((r): r is CompletedRunRef => r !== undefined);
    if (cited.length > 0) out.push({ descriptor: "cited-a-run-in-the-thinking-box", seqs: [...runSeqs(cited), t.seq], act: t.seq });
  }
  return out;
}
