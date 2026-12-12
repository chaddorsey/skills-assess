// Plan 019, unit G2d (docs/completion/019-G2d.md, task 2): the reader of the Lab face's situations rows (plan 016 L8,
// PROPOSED: curricula/geo-flood-678/situations.ts LAB_SITUATION_ROWS), for the common source
// (engine/external/rows-situations.ts). Everything that decides WHAT a row raises is unit L8's pure code, unchanged
// (claims/lab-situations.ts: `deriveLabCandidates`, `labProposalOf`, `checkLabCandidate`); this module only hands it to
// the common scheduler entry by entry and says how a delivered candidate is carried out. Pure: no DOM, no clock, no
// timer, no words.
//
//  - Triggers, by the Lab's own run lifecycle (sims/lab/run-lifecycle.ts: Start opens or resumes a span, Reset or a
//    template change completes it, a page load abandons it): page-left and page-entered at a `rung` entry; run-started,
//    run-ended (completed) and run-cut (abandoned); stance-given at an answer. The Lab has no peak, so no
//    paused-past-peak: a card waits until the span closes (the Lab card's own rule refuses an open span too, unit L5).
//  - Candidates: at each entry, the candidates `deriveLabCandidates` raises over the record so far whose trigger is that
//    entry (R-lab-card at a Lab seen-enough moment's read; R-lab-tour at a span's close).
//  - A card (R-lab-card) is carried as an intent on the claim (`labProposalOf`: rival for a misconception, compare for
//    knowledge, the ask rung); a tour (R-lab-tour) as the affordance's own wordless tour (contracts LAB_AFFORDANCES
//    `tour`), its `wait` lines kept as the waits between steps.
//  - The pick is held to the Lab's claims part now (`checkLabCandidate` over the whole record: the moment check for a
//    card, checkPick for a tour, channel `rule`).
//  - Plan 030 LB: the Lab's run CLOSES (`introCloses`, the common rows source's watcher of a family's closes, read by
//    the arc's rows, engine/external/arc-situations.ts, and only with the arc option, i.e. intro on): a span completed
//    (Reset or a template change) or abandoned (a page load), on the page its Start was on. Only the Lab's own events
//    (a companion frame's entries are another simulation's). Without the arc option nothing reads it.
//  - A tour is stale when the student used its affordance on the page after it was raised (the row's `dropWhen: "used"`,
//    which the common scheduler does not read: it knows flood's "looked" and "run-started").
import { LAB_AFFORDANCES, type Action, type EvidenceEntry } from "@hazbot/contracts";
import { checkLabCandidate, deriveLabCandidates, labProposalOf, type LabCandidate } from "../../claims/lab-situations";
import type { FloodCandidateRowId, FloodSituationRow } from "../../curricula/geo-flood-678/situations";
import type { LabSituationRow } from "../../curricula/geo-flood-678/situations";
import { createLabRunTracker } from "../../sims/lab/run-lifecycle";
import type { FloodCandidate } from "./flood-situations";
import type { FloodTriggerFired } from "./flood-triggers";
import type { RowsPlan, SituationsReader } from "./rows-situations";
import type { IntroClose } from "./intro-situations";

// A Lab row as the common scheduler reads it: its priority, whether it is a card, and nothing it drops (see the header).
// The ids are the Lab's (LabSituationRowId); the scheduler only compares them, so the cast names no flood row.
export function schedulerRowOf(r: LabSituationRow): FloodSituationRow {
  return {
    id: r.id as unknown as FloodCandidateRowId,
    situation: r.situation as unknown as FloodSituationRow["situation"],
    folds: [],
    when: r.when,
    move: r.move,
    card: r.card,
    priority: r.priority,
    check: r.check === "moment" ? "moment" : "reach",
    dropWhen: null,
    newMove: false,
  };
}

export function createLabTriggerReader(): { readAll(e: EvidenceEntry): FloodTriggerFired[] } {
  const tracker = createLabRunTracker();
  let page: string | null = null;
  const visits = new Map<string, number>();
  const run = (t: ReturnType<typeof tracker.observe>, seq: number): FloodTriggerFired[] =>
    t.kind === "started"
      ? [{ trigger: "run-started", seq }]
      : t.kind === "completed"
        ? [{ trigger: "run-ended", seq }]
        : t.kind === "abandoned"
          ? [{ trigger: "run-cut", seq, startedSeq: t.startedSeq, conditionsMet: [] }]
          : [];
  return {
    readAll(e) {
      if (e.kind === "session") return run(tracker.observeSession?.(e.seq) ?? { kind: "none" }, e.seq);
      if (e.kind === "rung") {
        const out: FloodTriggerFired[] = [];
        if (page !== null) out.push({ trigger: "page-left", seq: e.seq, page, visit: null, leftOpen: null });
        page = e.enteredRung;
        const n = (visits.get(page) ?? 0) + 1;
        visits.set(page, n);
        out.push({ trigger: "page-entered", seq: e.seq, page, visit: n });
        return out;
      }
      // Only the Lab's own events (a companion frame's entries are another simulation's).
      if (e.kind === "student-event" && (e as { frame?: string }).frame === undefined) return run(tracker.observe(e.name, e.data, e.seq), e.seq);
      if (e.kind === "statement" && e.response !== null) {
        return [{ trigger: "stance-given", seq: e.seq, source: "statement", statementId: e.statementId, posedSeq: e.posedSeq, response: e.response }];
      }
      return [];
    },
  };
}

const labOf = (c: FloodCandidate): LabCandidate => ({
  row: c.row as unknown as LabCandidate["row"],
  situation: c.situation as unknown as LabCandidate["situation"],
  move: c.move as LabCandidate["move"],
  claim: c.claim ?? "",
  page: c.page,
  triggerSeq: c.triggerSeq,
  at: c.at,
  card: c.card,
  check: c.check,
  moment: c.moment,
  points: c.points,
});

// The tour script's lines as timed steps: actions until a `wait <n>s` line, then the next step after n seconds.
export function tourSteps(script: string, actions: readonly Action[]): { readonly waitMs: number; readonly actions: readonly Action[] }[] {
  const steps: { waitMs: number; actions: Action[] }[] = [{ waitMs: 0, actions: [] }];
  let i = 0;
  for (const line of script.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [verb, arg] = line.split(/\s+/);
    if (verb === "wait") {
      const s = /^(\d+(?:\.\d+)?)s$/.exec(arg ?? "");
      steps.push({ waitMs: s ? Math.round(Number(s[1]) * 1000) : 0, actions: [] });
      continue;
    }
    steps.at(-1)!.actions.push(actions[i++]!);
  }
  return steps.filter((s) => s.actions.length > 0);
}

export function createLabSituationsReader(rows: readonly LabSituationRow[]): SituationsReader {
  return {
    name: "lab",
    rows: rows.map(schedulerRowOf),
    triggers: createLabTriggerReader,
    // Plan 030 LB: see the header.
    introCloses() {
      const tracker = createLabRunTracker();
      const pageOf = new Map<number, string>();
      return {
        observe(e): IntroClose[] {
          let t: ReturnType<typeof tracker.observe>;
          if (e.kind === "session") t = tracker.observeSession?.(e.seq) ?? { kind: "none" };
          else if (e.kind === "student-event" && (e as { frame?: string }).frame === undefined) t = tracker.observe(e.name, e.data, e.seq);
          else return [];
          if (t.kind === "started" && e.rung !== null) pageOf.set(t.startedSeq, e.rung);
          if (t.kind !== "completed" && t.kind !== "abandoned") return [];
          const page = pageOf.get(t.startedSeq);
          return page === undefined ? [] : [{ page, startedSeq: t.startedSeq, run: `lab:${t.startedSeq}` }];
        },
      };
    },
    candidates() {
      const seen: EvidenceEntry[] = [];
      return {
        observe(e) {
          seen.push(e);
          // Only a Lab read or a student-event can raise a Lab row (deriveLabCandidates' two triggers).
          if (!(e.kind === "time-course" || e.kind === "student-event")) return [];
          return deriveLabCandidates(seen, rows)
            .filter((c) => c.triggerSeq === e.seq)
            .map((c): FloodCandidate => ({ ...c, folded: null, signPair: null, row: c.row as unknown as FloodCandidate["row"], situation: c.situation as unknown as FloodCandidate["situation"], claim: c.claim }));
        },
      };
    },
    plan(c): RowsPlan {
      const p = labProposalOf(labOf(c));
      if ("intent" in p) {
        if (p.intent.name === "notice") throw new Error("lab-situations-reader: a ladder pick is not carried here (no Lab ladder is mounted)");
        return { kind: "card", pick: p.pick, intent: { name: p.intent.name, target: p.intent.target, rung: p.intent.rung } };
      }
      const tour = LAB_AFFORDANCES.find((a) => a.id === c.points[0])?.tour ?? "";
      return { kind: "actions", pick: p.pick, steps: tourSteps(tour, p.actions) };
    },
    check(entries, c) {
      const r = checkLabCandidate(entries, { ...labOf(c), triggerSeq: Number.POSITIVE_INFINITY });
      return r.ok ? { ok: true } : { ok: false, code: r.code, reason: r.reason };
    },
    stale(entries, c) {
      if (c.move !== "tour:affordance") return null;
      const a = LAB_AFFORDANCES.find((x) => x.id === c.points[0]);
      if (a === undefined || a.use.kind !== "student-event") return null;
      const event = a.use.event;
      const used = entries.some((e) => e.seq > c.triggerSeq && e.kind === "student-event" && e.actor === "student" && e.rung === c.page && e.name === event);
      return used ? `the student used ${a.id} on ${c.page} after the tour was raised` : null;
    },
  };
}
