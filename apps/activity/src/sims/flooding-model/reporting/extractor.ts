// Flood's extractor (plan 010, unit C4): one record in, evidence items out.
// Pure: no DOM, no clock, no randomness. For reports only: nothing in the
// page, the engine, the record or the learner state imports it
// (sims/reporting-boundary.test.ts).
//
// Designed from the systems lens and limited to what flood's record holds
// (docs/completion/C1.md, "Flood"): the set-ups of completed runs (the
// existing lifecycle and run data, sims/flooding-model/run-lifecycle.ts and
// run-data.ts; no new derivation), and the student's own events for gauges,
// tabs, the time slider, map layers and levees. A display counts only when an
// event shows the student opened or moved it (actor "student"), never because
// it was on screen. A run's outcome is not read as a result: the record holds
// only the end state (C1, needs:flood-time-course); only the levees present at
// the end are read, as part of the run's set-up (plan 011 F3, decision D3). Statement answers (plan 010 C13) go
// through the shared statement helper.
//
// Plan 018, unit R1 (design section 10; docs/completion/018-R1.md): four items
// from the flood stance surface, made by `stanceSurfaceDrafts` below from the
// record alone. This file imports nothing that reaches a JSON module (the
// replay, and so apps/activity/e2e/ct-report.spec.ts under Playwright, loads
// it): the claim maps come from the contracts' generated tables. The linked
// stance pairs (unit I4's `deriveRevisits`, claims/stances.ts) are not imported
// here: src/claims/unchanged.test.ts pins which modules outside src/claims may
// import from it, so they come in through `createFloodExtractor({ revisits })`
// (see `RevisitSource`). A "Why?" reply's text is never read.

import {
  FLOOD_IDEA_NODES,
  FLOOD_STATEMENTS,
  type AssistanceState,
  type EvidenceEntry,
  type StatementAnsweredEntry,
  type StudentEventEntry,
} from "@hazbot/contracts";
import {
  bearsOnClaimKind,
  itemsFromDrafts,
  linkedPieceDrafts,
  notebookDrafts,
  openingDrafts,
  opinionDrafts,
  runSetDrafts,
  runsCanShowClaim,
  statementDrafts,
  summarise,
  thinkingDrafts,
  valuesComparator,
  type CompletedRunRef,
  type EvidenceItem,
  type Extractor,
  type ItemDraft,
  type LinkedPieceRow,
  type RecordRead,
  type RunView,
} from "@hazbot/reporting";
import { FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, LAB_CLAIM_MAP } from "@hazbot/contracts";
import { linkedPieces } from "../../../claims/linked";
import { deriveRevisits } from "../../../claims/stances";
import { deriveRunCores } from "../../../evidence/runs";
import { upgradeEntry } from "../../../evidence/upgrade";
import { attachmentsOf } from "../../../evidence/saved";
import { createFloodRunTracker, floodRunLifecycle } from "../run-lifecycle";
import { FLOOD_SETTINGS, floodCase, floodDimensionOf, floodRunCase, type FloodCase } from "../facts/settings";

export { floodCase };

export const FLOOD_SIM = "flooding-model";

// Plan 011, F2: a run's case (its set-up as five strings) comes from the
// page-side module. Plan 011, F3 (the owner, 2026-12-02: "yes - same rule for
// the reports"): levees follow decision D3, as the page-side difference does:
// the Start list plus any levee present at the run's end (floodRunCase), so a
// levee placed mid-run IS a levee difference between two runs here too.
export const FLOOD_RUN_COMPARATOR = valuesComparator(FLOOD_SETTINGS);

// The parts ST-F-028 names that a student can set: the rain (amount or length),
// the water already in the ground, and the land (the time period's map).
const WHOLE_PARTS: readonly (readonly string[])[] = [["rain-amount", "storm-length"], ["starting-water-level"], ["time-period"]];

const MISCONCEPTION_STATEMENTS = new Set<string>(FLOOD_STATEMENTS.filter((s) => s.nodeKind === "misconception").map((s) => s.id));

// Which flood statements compete: their nodes are joined by `competes-with` in
// the store (packages/contracts/src/statements/flood-nodes.ts, plan 012 G5).
// Reports only: no page or chooser reads this.
const NODE_OF = new Map<string, string>(FLOOD_STATEMENTS.map((s) => [s.id, s.nodeId]));
const COMPETES = new Map<string, readonly string[]>(FLOOD_IDEA_NODES.map((n) => [n.nodeId, n.competesWith]));
export function floodStatementsCompete(a: string, b: string): boolean {
  const na = NODE_OF.get(a);
  const nb = NODE_OF.get(b);
  if (na === undefined || nb === undefined || na === nb) return false;
  return (COMPETES.get(na) ?? []).includes(nb) || (COMPETES.get(nb) ?? []).includes(na);
}

interface FloodRun extends RunView<FloodCase>, CompletedRunRef {}

const GAUGE = /^gauge\d+$/;
const TIME_COURSE_TABS = new Set(["graph"]);

function extract(record: RecordRead, revisits: RevisitSource, linked: LinkedSource): EvidenceItem[] {
  const page = record.activity.page;
  const entries: EvidenceEntry[] = record.entries.map(upgradeEntry);
  const runs: FloodRun[] = deriveRunCores(entries, floodRunLifecycle).map(({ core, start, end }) => ({
    run: core.run,
    startedSeq: core.startedSeq,
    endedSeq: core.endedSeq,
    page: core.rung,
    setup: floodRunCase(start.data, end.data),
  }));
  const pageRuns = runs.filter((r) => r.page === page);
  const drafts: ItemDraft[] = [];

  drafts.push(...runSetDrafts(pageRuns, FLOOD_RUN_COMPARATOR, { dimensionOf: floodDimensionOf }));

  // S5: the first run by which the rain, the starting water level and the
  // land have each taken two values among the page's runs.
  const seen = new Map<string, Set<string>>(FLOOD_SETTINGS.map((s) => [s, new Set<string>()]));
  for (let k = 0; k < pageRuns.length; k++) {
    for (const s of FLOOD_SETTINGS) seen.get(s)!.add(pageRuns[k]!.setup[s]!);
    const varied = (s: string) => seen.get(s)!.size > 1;
    if (WHOLE_PARTS.every((part) => part.some(varied))) {
      const rs = pageRuns.slice(0, k + 1);
      drafts.push({
        descriptor: "varied-rain-ground-water-and-land-across-runs",
        seqs: rs.flatMap((r) => [r.startedSeq, r.endedSeq]),
        act: pageRuns[k]!.startedSeq,
        facets: { settings: FLOOD_SETTINGS.filter(varied) },
      });
      break;
    }
  }

  // Displays and places the student opened, moved or clicked. The run tracker
  // is replayed over the whole record so a pause is known to fall inside a run.
  const tracker = createFloodRunTracker();
  let tab: string | null = null;
  let firstGauge: { name: string; seq: number } | null = null;
  let secondGaugeSeen = false;
  // Seqs of the student's events that consulted a time course (graph, gauge, slider).
  const timeCourse: number[] = [];
  for (const e of entries) {
    if (e.kind === "session") tracker.observeSession?.(e.seq); // plan 018, X1 Defect 1 (run-lifecycle.ts)
    if (e.kind !== "student-event") continue;
    const openSeq = tracker.openSeq;
    tracker.observe(e.name, e.data, e.seq);
    if (e.rung !== page) continue;
    const ev = e as StudentEventEntry;
    const student = ev.actor === "student";
    const value = (ev.data as { value?: unknown } | null | undefined)?.value;
    switch (ev.name) {
      case "SidePanelTabChanged": {
        const v = typeof value === "string" ? value : null;
        if (student && v !== null && v !== tab) {
          if (TIME_COURSE_TABS.has(v)) {
            drafts.push({ descriptor: "opened-the-graph", seqs: [ev.seq], act: ev.seq, facets: { dimension: ["time"] } });
            timeCourse.push(ev.seq);
          } else if (GAUGE.test(v)) {
            drafts.push({ descriptor: "opened-a-gauge", seqs: [ev.seq], act: ev.seq, facets: { dimension: ["space"], gauge: [v] } });
            timeCourse.push(ev.seq);
            if (firstGauge === null) firstGauge = { name: v, seq: ev.seq };
            else if (!secondGaugeSeen && firstGauge.name !== v) {
              secondGaugeSeen = true;
              drafts.push({
                descriptor: "opened-a-second-gauge",
                seqs: [firstGauge.seq, ev.seq],
                act: ev.seq,
                facets: { dimension: ["space"], gauge: [firstGauge.name, v] },
              });
            }
          }
        }
        if (v !== null) tab = v;
        break;
      }
      case "TimeSliderChanged":
        if (student) {
          drafts.push({ descriptor: "moved-the-time-slider", seqs: [ev.seq], act: ev.seq, facets: { dimension: ["time"] } });
          timeCourse.push(ev.seq);
        }
        break;
      case "SimulationStopped":
        if (student && openSeq !== null) drafts.push({ descriptor: "paused-a-run-midway", seqs: [openSeq, ev.seq], act: ev.seq });
        break;
      case "LeveeAdded":
      case "LeveeRemoved":
        if (student) drafts.push({ descriptor: "placed-or-removed-a-levee", seqs: [ev.seq], act: ev.seq, facets: { dimension: ["space"] } });
        break;
      case "SimulationClicked":
        if (student) drafts.push({ descriptor: "clicked-a-place-on-the-map", seqs: [ev.seq], act: ev.seq, facets: { dimension: ["space"] } });
        break;
      case "MapLayerChanged":
        if (student && value === "permeability") {
          drafts.push({ descriptor: "opened-the-permeability-layer", seqs: [ev.seq], act: ev.seq, facets: { dimension: ["materials"] } });
        } else if (student && typeof value === "string" && value !== "") {
          drafts.push({ descriptor: "opened-a-map-layer", seqs: [ev.seq], act: ev.seq, facets: { layer: [value] } });
        }
        break;
      case "PlacesLayerShow":
      case "POILayerShown":
        if (student) drafts.push({ descriptor: "opened-a-map-layer", seqs: [ev.seq], act: ev.seq, facets: { layer: [ev.name === "PlacesLayerShow" ? "places" : "points-of-interest"] } });
        break;
    }
  }

  // Statements through the shared helper. Which flood statements compete is
  // read from FLOOD_IDEA_NODES (plan 012, G5).
  // Plan 020, unit PA4: set-ups by start seq, so an unfinished run an answer cites (a `runPoint`, reporting's
  // CompletedRunRef with `unfinished`) is read too: from its start entry and its cited point's entry.
  const setupOf = new Map(runs.map((r) => [r.startedSeq, r.setup]));
  const dataAt = (seq: number): unknown => {
    const e = entries.find((x) => x.seq === seq);
    return e !== undefined && e.kind === "student-event" ? e.data : null;
  };
  const setupFor = (r: CompletedRunRef) => setupOf.get(r.startedSeq) ?? floodRunCase(dataAt(r.startedSeq), dataAt(r.endedSeq));
  const ctx = {
    page,
    runs,
    competes: floodStatementsCompete,
    isMisconception: (id: string) => MISCONCEPTION_STATEMENTS.has(id),
    bears: (kind: Parameters<typeof bearsOnClaimKind>[0], rs: readonly CompletedRunRef[], untilSeq: number) => {
      const seenOverTime = rs.some((r) => timeCourse.some((s) => s > r.startedSeq && s < untilSeq));
      return bearsOnClaimKind(kind, [summarise(rs.map(setupFor), FLOOD_RUN_COMPARATOR)], seenOverTime);
    },
  };
  drafts.push(...statementDrafts(entries, ctx), ...thinkingDrafts(entries, ctx));

  // Plan 010, C11: the opening's answers (shared helper), each marked whether
  // it was given before any run; bearing on no indicator.
  drafts.push(...openingDrafts(entries, { page, runs }));

  // Plan 012, G15b (the owner's ruling 10 of 2026-12-04): each opinion answer
  // ("Can't test -- this statement is an opinion."), described with no score,
  // bearing on no indicator.
  drafts.push(...opinionDrafts(entries, { page }));

  // Plan 018, R1: the stance surface's four items.
  drafts.push(...stanceSurfaceDrafts(entries, page, pageRuns, revisits));

  // Plan 019, G2c: one item per idea that links a companion's mechanism to the
  // effect it explains here (the shared helper; the pieces come from `linked`).
  drafts.push(...linkedPieceDrafts(entries, linked(entries), { page }));

  // Plan 020, unit RP1: items of the DRAFT descriptors (proposed, not approved; bearing on no indicator) from the
  // question, sub-questions, claims as cards and the counterclaim card (the shared helper, reporting's notebook.ts).
  // A record without those kinds and fields gives none, so older records' items are unchanged.
  drafts.push(...notebookDrafts(entries, { page, runs, attachmentsAt: attachmentsOf }));

  return itemsFromDrafts(record, drafts).map(stampCued);
}

// ---- Plan 018, unit R1: the stance surface (design section 10) -------------------
//
//  - gave-a-reason-for-a-stance (E5, recorded only): one item per `rationale`
//    entry (unit I1) whose stance is a statement answer on this page; it rests
//    on the stance and the reply, and its stamp is the reply's (`prompted-neutral`).
//    A reply is attributed to its stance's page. Its text is never read; a
//    skipped "Why?" writes no entry and so makes no item (ruling S4).
//  - ran-after-saying-not-seen-yet (E4): an uncited answer "I haven't seen it
//    yet" (`noEvidence: "not-seen-yet"`) on a statement a run can show, then the
//    first run on this page started after it and completed (a run cut short is
//    not a completed run, as for every run descriptor here). The item's stamp
//    is `cued`, derived here from the record (the orchestrator's ruling in plan
//    018, "Amendment 2026-12-05 (R1 bail-out)", item 4): nothing writes it live.
//  - revised-a-stance-after-a-run (E6): one item per linked stance pair that
//    the `revisits` source returns (unit I4's `deriveRevisits`: a claim brought
//    back beside a later run), whatever the two answers are (I4: "agree after
//    agree is linked exactly as disagree after agree is"; the facets `from` and
//    `to` name both, and nothing judges them). It rests on the earlier answer,
//    the posing, the reply, and the run's start and the moment's read; its stamp
//    is the reply's. Only when the reply is on this page.
//  - said-not-seen-yet-on-a-claim-no-run-can-show (E3, S6): "I haven't seen it
//    yet" on a statement whose claim no run can show (`runsCanShowClaim` false).
//    The card as built (unit I2, D6) offers no picker there, so it does not arise
//    live today; built and tested on synthetic records. The card's own
//    `cannot-show` reason (written by the card, not chosen) makes no item.
// Every item names its statement in the facet `statement`.

const NOT_SEEN_YET_RUN = "ran-after-saying-not-seen-yet";
const isAnswer = (e: EvidenceEntry): e is StatementAnsweredEntry => e.kind === "statement" && e.response !== null;
const noEvidenceOf = (a: StatementAnsweredEntry): string | null => ("noEvidence" in a && typeof a.noEvidence === "string" ? a.noEvidence : null);

function stanceSurfaceDrafts(entries: readonly EvidenceEntry[], page: string, pageRuns: readonly FloodRun[], revisits: RevisitSource): ItemDraft[] {
  const out: ItemDraft[] = [];
  const bySeq = new Map<number, EvidenceEntry>(entries.map((e) => [e.seq, e]));
  const posed = (a: StatementAnsweredEntry): number[] => (a.posedSeq !== null && bySeq.has(a.posedSeq) ? [a.posedSeq] : []);
  const answersHere = entries.filter(isAnswer).filter((a) => a.rung === page);

  for (const e of entries) {
    if (e.kind !== "rationale") continue;
    const stance = bySeq.get(e.stanceSeq);
    if (stance === undefined || !isAnswer(stance) || stance.rung !== page) continue;
    out.push({ descriptor: "gave-a-reason-for-a-stance", seqs: [stance.seq, e.seq], act: e.seq, facets: { statement: [stance.statementId] } });
  }

  for (const a of answersHere) {
    if (noEvidenceOf(a) !== "not-seen-yet") continue;
    const shows = runsCanShowClaim(a.statementId);
    if (shows === false) {
      out.push({ descriptor: "said-not-seen-yet-on-a-claim-no-run-can-show", seqs: [...posed(a), a.seq], act: a.seq, facets: { statement: [a.statementId] } });
    } else if (shows === true) {
      const r = pageRuns.find((x) => x.startedSeq > a.seq);
      if (r !== undefined) {
        out.push({ descriptor: NOT_SEEN_YET_RUN, seqs: [...posed(a), a.seq, r.startedSeq, r.endedSeq], act: r.startedSeq, facets: { statement: [a.statementId] } });
      }
    }
  }

  for (const l of revisits(entries)) {
    const earlier = bySeq.get(l.earlierSeq);
    const reply = bySeq.get(l.seq);
    if (earlier === undefined || reply === undefined || !isAnswer(earlier) || !isAnswer(reply) || reply.rung !== page) continue;
    out.push({
      descriptor: "revised-a-stance-after-a-run",
      seqs: [l.earlierSeq, l.posedSeq, l.seq, l.startedSeq, l.momentSeq],
      act: l.seq,
      facets: { statement: [l.claim], from: [earlier.response], to: [reply.response] },
    });
  }
  return out;
}

// Where the linked stance pairs come from: unit I4's `deriveRevisits(entries,
// FLOOD_CLAIM_MAP)` (apps/activity/src/claims/stances.ts on branch flood-engine)
// returns rows of this shape (the fields E6 reads; its own rows carry
// `condition` and `how` too). It cannot be imported here: a link needs the
// claim's seen-enough moments, made through claims/seen-enough-moments.ts and
// claims/reveal.ts, and src/claims/unchanged.test.ts pins the modules outside
// src/claims that import from it (this one is not listed; editing that pin is
// the orchestrator's call, docs/completion/018-R1.md). The default source gives
// no pair, so `floodExtractor` (and the replay) make no E6 item until a caller
// passes the source: `createFloodExtractor({ revisits: (e) => deriveRevisits(e, FLOOD_CLAIM_MAP) })`.
export interface RevisitLinkRow {
  readonly claim: string;
  readonly earlierSeq: number;
  readonly seq: number;
  readonly posedSeq: number;
  readonly startedSeq: number;
  readonly momentSeq: number;
}
export type RevisitSource = (entries: readonly EvidenceEntry[]) => readonly RevisitLinkRow[];
const NO_REVISITS: RevisitSource = () => [];

// The request's `cued` on the testing run's item. A stronger stamp the run's
// Start already carries (the ladder's `revealed`, `prompted-*` or `told`) is
// kept; `unaided` and `unaided-after-support` become `cued`.
const STRONGER_THAN_CUED: ReadonlySet<AssistanceState> = new Set(["revealed", "prompted-neutral", "prompted-content", "told"]);
function stampCued(item: EvidenceItem): EvidenceItem {
  if (item.descriptor !== NOT_SEEN_YET_RUN || item.assistance === "cued" || STRONGER_THAN_CUED.has(item.assistance)) return item;
  return { ...item, assistance: "cued" } as EvidenceItem;
}

// ---- Plan 019, unit G2c: linked pieces ---------------------------------------------
//
// Where the linked pieces come from: plan 016's fold `linkedPieces(entries,
// links)` (apps/activity/src/claims/linked.ts), turned into rows by
// `linkedPieceRows` below. Like the revisits, it cannot be imported here
// without a line in src/claims/unchanged.test.ts's pinned list (the
// orchestrator's or owner's call, as for R1's line), so it comes in through
// `createFloodExtractor({ linked })`. The default gives none.
export type LinkedSource = (entries: readonly EvidenceEntry[]) => readonly LinkedPieceRow[];
const NO_LINKED: LinkedSource = () => [];

// The fields of claims/linked.ts `LinkedPiece` read here (a structural subset,
// so this module needs no import from src/claims).
export interface LinkedPieceLike {
  readonly source: "idea" | "card";
  readonly seq: number;
  readonly pair: { readonly mechanism: string; readonly effect: string; readonly mechanismSim: string; readonly effectSim: string };
  readonly mechanismItems: readonly { readonly kind: "saved" | "run"; readonly ref: string | number }[];
  readonly effectItems: readonly { readonly kind: "saved" | "run"; readonly ref: string | number }[];
}

// Pieces to rows, for any host and companion: each saved item rests on its
// `saved` entry (the last one with that id, as the fold reads it) and, for an
// idea, the `attachment` entry that tied it to the idea (evidence/saved.ts
// `attachmentsOf`). A card's cited run number rests on nothing here (the shared
// helper makes no item for a card piece).
export function linkedPieceRows(entries0: readonly EvidenceEntry[], pieces: readonly LinkedPieceLike[]): LinkedPieceRow[] {
  const entries = entries0.map(upgradeEntry);
  const savedSeq = new Map<string, number>();
  for (const e of entries) if (e.kind === "saved") savedSeq.set(e.item, e.seq);
  return pieces.map((p) => {
    const attached = p.source === "idea" ? new Map(attachmentsOf(entries, p.seq).map((a) => [a.item, a.seq])) : new Map<string, number>();
    const seqsOf = (items: LinkedPieceLike["mechanismItems"]): number[] =>
      items.flatMap((i) => (i.kind !== "saved" ? [] : [savedSeq.get(String(i.ref)), attached.get(String(i.ref))].filter((s): s is number => s !== undefined)));
    return {
      source: p.source,
      seq: p.seq,
      mechanism: p.pair.mechanism,
      effect: p.pair.effect,
      mechanismSim: p.pair.mechanismSim,
      effectSim: p.pair.effectSim,
      mechanismSeqs: seqsOf(p.mechanismItems),
      effectSeqs: seqsOf(p.effectItems),
    };
  });
}

export function createFloodExtractor(o: { readonly revisits?: RevisitSource; readonly linked?: LinkedSource } = {}): Extractor {
  const revisits = o.revisits ?? NO_REVISITS;
  const linked = o.linked ?? NO_LINKED;
  return { sim: FLOOD_SIM, extract: (record) => extract(record, revisits, linked) };
}

// Plan 018, R1 merge (the owner allowed this module to import claims/stances,
// 2026-12-05): the extractor reports use takes unit I4's linked stance pairs, so
// E6 reaches reports. Tests may still pass their own source.
// Plan 019, unit G2c (docs/completion/019-G2c-wiring.patch, applied by unit G2e on the owner's "build it now",
// 2026-12-07, item 1, with its line in claims/unchanged.test.ts): plan 016's linked pieces for the flood page with the Lab beside it,
// built from the contracts' generated tables (equal to curricula/geo-flood-678/lab.ts FLOOD_LAB_LINKS, which this
// module does not import: it reaches the curriculum).
const FLOOD_LAB_LINK_OPTIONS = {
  host: { sim: FLOOD_CLAIM_MAP.sim, map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS },
  companions: [{ sim: LAB_CLAIM_MAP.sim, frame: LAB_CLAIM_MAP.sim, map: LAB_CLAIM_MAP }],
};
export const floodExtractor: Extractor = createFloodExtractor({
  revisits: (e) => deriveRevisits(e, FLOOD_CLAIM_MAP),
  linked: (e) => linkedPieceRows(e, linkedPieces(e, FLOOD_LAB_LINK_OPTIONS)),
});
