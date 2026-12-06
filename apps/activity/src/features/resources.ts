// Plan 018, unit P4 (answers c3, c4, c7, d1, d3, d5; design section 6a, "Openable resource cards", "An 'about this
// model' note", "The recurrence strand", and section 11, the family's new roles): resource cards, the "about this
// model" note, and the risk and recurrence claims raised by the family, behind a NEW page switch `resources=1` (off by
// default). Without the switch nothing of this exists: main.ts calls `mountResources`, which returns at once. On
// another simulation the switch is refused with a stated reason (`window.__hazbot.resourcesRefused`).
//
// PLAN 018, UNIT RC1 CHANGED WHO PRESENTS AND WHERE (docs/completion/018-RC1.md; "The page" below): cards and the
// note are presented by the interface in a TRAY on the side of the simulation opposite our column, a card opens in a
// larger view only on the student's click, Hazbot ushers wordlessly (looks and points at the card), and the family no
// longer looks at cards or the note. Where this header says "column" or "the family looks", read "tray" and "Hazbot
// points"; the when (the reader) and the words are P4's, unchanged.
//
// What is offered (the table FLOOD_RESOURCES below; docs/completion/018-P4.md lists every row with its licence):
//  - CARDS (P4: in our page's column; RC1: in the tray), each openable (title, then its text when
//    opened), offered when the student's path reaches its idea: a first act in the visit (the water-table card at the
//    first gauge tab or Starting Water Level change; the levees card at the Levee button), two of the four factor
//    claims each exposed (the four names as labels, W11, answer d3), a Wonder on a claim the card explains, or
//    together with the family's recurrence claims (the real-data card, answers c7 and d5);
//  - the "ABOUT THIS MODEL" NOTE, openable in the column from the start (answer c4: "the student can open"), which the
//    family looks at after an agree or disagree on a statement no Flood Explorer run can bear on (D6, read exactly as
//    unit I2 reads it: `floodBearsOnRuns` false);
//  - two family DISPUTES, raised as sibling claims with their rivals, never as testable by a run: risk, ST-F-013
//    against ST-F-012 and ST-F-016 (d1), and recurrence, ST-F-037 against ST-F-038 (c7, d5). Each sibling holds one
//    approved statement on a sign (`showSigns`, stagger layout, the statement table's words); no card is posed and
//    nothing asks the student to test it. ST-F-040 is never named (held, answer f2).
//
// The rules (plan 018 P4 and the brief; RC1 where marked):
//  - P4: never Hazbot. RC1 reverses this for cards and the note only (the owner, 2026-12-06): Hazbot looks and points
//    at the arriving card, wordless (no `say`, no `setPrompt`). The family only holds signs (indicate and edit tiers,
//    source `rules`, through the page's single gate, the dispatcher); nothing operates or touches the simulation.
//  - Never a correction: an offer is withheld while the student's latest agree or disagree on a statement the card
//    contradicts is the contradicted answer (`contradicts`; the recurrence card contradicts an agree with ST-F-038 and
//    a disagree with ST-F-037). A card with no `contradicts` row bears on no stance.
//  - Only after its trigger, at most once per page visit (a visit runs from the page's `rung` entry to the next, as the
//    facts and the glosses read visits). An offer whose trigger falls while a run is open (started, not ended, cut or
//    reset; a pause is still open, plan 018 C4) waits for the visit's first entry at which no run is open: the family
//    never raises anything mid-run, as no card is posed mid-run.
//  - Words only through the wording table (features/scaffold-words.ts, TD5): every W5, W6, W11 and W13 row is a draft
//    or an unconfirmed reuse today, so WITHOUT `drafts=1` NOTHING RENDERS AND THE FAMILY DOES NOTHING. With
//    `drafts=1` each drafted line carries `data-wording="draft"` and a visible "[draft]"; a dispute's signs (drawn by
//    the stage, which cannot carry the mark) are matched by a "[draft]" marker in the column naming their rows.
//  - No picture is shown. The module's pictures are not in the repository and nothing is fetched (no network); every
//    W5 row whose picture's licence is not established (E1b Part 5, P3) is built only where the row itself defines a
//    text-only card, and not built otherwise (the impacts gallery, the warming graph, the three risk words with a
//    picture each). See NOT_BUILT.
//  - Nothing is written to the record but the dispatcher's own entries for the family's actions. An offer is derived
//    from the record by the pure reader (`resourcesDue`); opening a card is not recorded (it would need a new entry
//    kind, as unit R1 found for glosses).
//
// How the card is pointed at: P4 had a sibling look at the column's centre (`surface: thinking`), which landed beside
// the card (018-P4.md). RC1 adds one surface id to the vocabulary, `tray-card` (the ushered item), so Hazbot's point
// lands on the card itself. No action type or target kind is added.
//
// PLAN 018, UNIT RC2 (the plan's amendment "(owner's answers on triad pages, budget, re-pin, recurrence, tray polish;
// units FT2, RC2)"; docs/completion/018-RC2.md):
//  - RECURRENCE REMOVED (answer 4): the `recurrence-claims` dispute and the `recurrence` (Elkader) card are no longer
//    in FLOOD_RESOURCES; they are in NOT_BUILT with the owner's ruling. Their W5 and W13 rows stay in the wording
//    store, unused; ST-F-037, 038, 039 and 041 stay in the statement table. Where this header names the recurrence
//    claims, the recurrence card or its `contradicts` rows, read "removed by RC2". The risk dispute and the note are
//    unchanged.
//  - HAZBOT WALKS TO THE TRAY (answer 5): an usher is `lookAt`, `moveTo` (Hazbot stands beside the tray: the walk L2's
//    rung 3 uses, the existing action, with RC1's `tray-card` target; features/actions.ts has the standing spot),
//    `pointAt`; Hazbot goes home (`goHome`) at the student's next act (a tray item's click, or a student act in the
//    record) or USHER_HOLD_MS after the point, whichever comes first.
//  - THE LARGER VIEW IS A LARGE MODAL (answer 5): centred over the page, 80% of the viewport's width and height
//    (index.html `.resource-view`), its text at a reading size from the top (title 32 px, lines 23 px, about 70
//    characters a line; the orchestrator's RC2 review: "scaled to fill" was meant for pictures, and no card has one).
//    Still opened only by the student's click.
//
// The Lab model route (design 6a, "effect → mechanism") is not offered: plan 016's `companion=lab:<page>` does not
// exist yet (plan 018, "Plan 016": "P4 offers the Lab model only when companion=lab:<page> exists").
import {
  FLOOD_SCAFFOLD_WORDS,
  FLOOD_STATEMENTS,
  type ActionRequest,
  type EvidenceEntry,
  type ScaffoldWordRow,
  type SiblingId,
  type StatementResponse,
} from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import type { FeatureContext } from "../main";
import { floodBearsOnRuns } from "./flood-statement";
import { shownAs } from "./scaffold-words";

export const RESOURCES_PARAM = "resources";
export const resourcesOn = (search: string): boolean => new URLSearchParams(search).get(RESOURCES_PARAM) === "1";

const FLOOD_KEY = "flooding-model";

// ---- The table ---------------------------------------------------------------------------------------------------

export type ResourceTrigger =
  // The first student event of this name in the visit (optionally with one of these `value`s).
  | { readonly event: string; readonly values?: readonly string[] }
  // A student answer with one of these responses on one of these statements.
  | { readonly answer: { readonly statements: readonly string[]; readonly responses: readonly StatementResponse[] } }
  // An agree or disagree on a statement no Flood Explorer run can bear on (plan 018 D6, `floodBearsOnRuns`).
  | { readonly stanceNoRunCanShow: true }
  // A posing (the card put up, by the page or the chooser) of one of these statements.
  | { readonly posed: readonly string[] }
  // At least `atLeast` of these claims each have an exposed piece (plan 018 F3's exposed tier, from the flood
  // snapshot's `claimTiers` part), read at the entries that can add one (a time-course read, a run's end).
  | { readonly exposed: { readonly claims: readonly string[]; readonly atLeast: number } };

export interface PictureNote {
  // The module's picture id and credit, as the W5 row's source cell names it.
  readonly ref: string;
  // Its licence as E1b Part 5 P3 and the W5 row's source cell give it.
  readonly licence: string;
  readonly established: boolean;
}

export interface ResourceCard {
  readonly kind: "card";
  readonly id: string;
  // Title: part 0 of this row; text: part 1 of it, then each further row's one string (W11's labels).
  readonly titleRow: string;
  readonly textRows: readonly string[];
  readonly pictures: readonly PictureNote[];
  // Why it is built text only (no picture is ever shown here).
  readonly textOnlyBecause: string;
  readonly triggers: readonly ResourceTrigger[];
  // Answers the card contradicts: while the student's latest agree or disagree on `statement` is `response`, the card
  // is not offered.
  readonly contradicts: readonly { readonly statement: string; readonly response: "agree" | "disagree" }[];
}

export interface ResourceNoteSpec {
  readonly kind: "note";
  readonly id: string;
  readonly titleRow: string;
  readonly lineRows: readonly string[];
  // When the family looks at it (the note itself is in the column from the start).
  readonly triggers: readonly ResourceTrigger[];
  readonly contradicts: readonly { readonly statement: string; readonly response: "agree" | "disagree" }[];
}

export interface ResourceDispute {
  readonly kind: "dispute";
  readonly id: string;
  // One sibling per sign, in this order: the first is the claim the dispute is about, the rest its rivals. A sign
  // with `pages` is held only on those pages.
  readonly signs: readonly { readonly statement: string; readonly row: string; readonly pages?: readonly string[] }[];
  readonly triggers: readonly ResourceTrigger[];
  // A card offered with the dispute (under the card's own rules), looked at by a sibling who holds no sign.
  readonly card: string | null;
}

export type ResourceOffer = ResourceCard | ResourceNoteSpec | ResourceDispute;

// The four factor claims (plan 018 D19: "the four factor claims (ST-F-001, 008, 011, 014)").
export const FACTOR_CLAIMS = ["ST-F-001", "ST-F-008", "ST-F-011", "ST-F-014"] as const;
const RISK_STATEMENTS = ["ST-F-012", "ST-F-013", "ST-F-016"] as const;
const ST_F_016_PAGES = FLOOD_STATEMENTS.find((s) => s.id === "ST-F-016")!.pages as readonly string[];

export const FLOOD_RESOURCES: readonly ResourceOffer[] = [
  {
    kind: "card",
    id: "water-table",
    titleRow: "W5-water-table",
    textRows: ["W5-water-table"],
    pictures: [{ ref: "CI-a2p5-22294 (watertablediagram.png, credit The Concord Consortium)", licence: "module's own, non-commercial attribution (CC BY-NC 4.0)", established: true }],
    textOnlyBecause: "the picture's licence is established, but the file is not in the repository and nothing is fetched",
    triggers: [
      { event: "SidePanelTabChanged", values: ["gauge1", "gauge2", "gauge3"] },
      { event: "StartingWaterLevelUpdated" },
      { answer: { statements: ["ST-F-011", "ST-F-034"], responses: ["wonder"] } },
    ],
    contradicts: [],
  },
  {
    kind: "card",
    id: "levees",
    titleRow: "W5-levees",
    textRows: ["W5-levees"],
    pictures: [
      { ref: "CI-a4p4-22352 (credit Roy Arrigo, Greater Greater Washington)", licence: "third-party: not established", established: false },
      { ref: "CI-a4p4-22353 (credit Army Corps of Engineers)", licence: "third-party: not established", established: false },
    ],
    textOnlyBecause: "no picture's licence is established; the row says \"Without an established licence the card is text only\"",
    // The row's second trigger, "a stance on a levee claim", is not built: which levee stances the card's second
    // sentence bears against is a reading of content, and the card must never be offered in reply to one.
    triggers: [{ event: "AddRemoveLeveeModeEnabled" }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "flood-diamond",
    titleRow: "W5-flood-diamond",
    textRows: ["W5-flood-diamond", "W11-precipitation", "W11-topography", "W11-permeability", "W11-water-table"],
    pictures: [{ ref: "CI-a1p4-22235 (flood-diamond.png, credit Ethan McElroy)", licence: "third-party: not established", established: false }],
    textOnlyBecause: "the picture's licence is not established; the row says \"The card works without it\"",
    triggers: [{ exposed: { claims: FACTOR_CLAIMS, atLeast: 2 } }],
    contradicts: [],
  },
  {
    kind: "dispute",
    id: "risk-claims",
    signs: [
      { statement: "ST-F-013", row: "W13-risk-013" },
      { statement: "ST-F-012", row: "W13-risk-012" },
      { statement: "ST-F-016", row: "W13-risk-016", pages: ST_F_016_PAGES },
    ],
    // "When the student's path reaches risk (first risk card)" (W13-risk-013's where).
    triggers: [{ posed: RISK_STATEMENTS }],
    card: null,
  },
  // Last, so that at one entry the family raises a dispute before it looks at the note.
  {
    kind: "note",
    id: "about-model",
    titleRow: "W6-title",
    lineRows: ["W6-intro", "W6-no-damage", "W6-levees-hold", "W6-no-rain-on-land", "W6-no-upstream", "W6-one-storm"],
    triggers: [{ stanceNoRunCanShow: true }],
    contradicts: [],
  },
];

// W rows of section W5, W9 and W13 that are not built, each with its reason (docs/completion/018-P4.md).
export const NOT_BUILT: readonly { readonly row: string; readonly why: string }[] = [
  { row: "W5-impacts", why: "its pictures (NWS, weather.gov) are third-party, licence not established, and the row defines no text-only card (E1b: \"a small openable gallery of the module's photos\")" },
  { row: "W5-warming", why: "its pictures (Climate Central, NASA) are not established; its row is flagged \"claim (for the owner: fact or claim)\" and its alternative is \"Do not build this card\"" },
  { row: "W5-upstream", why: "not drafted (a claim; its only picture is stock video, not established)" },
  { row: "W9-hazard", why: "answer d1 gives the three words \"with a picture each\"; none of the three pictures' licences is established" },
  { row: "W9-impact", why: "as W9-hazard" },
  { row: "W9-risk", why: "as W9-hazard (its picture, a still of the simulation's map, is not established)" },
  { row: "W9-hazard-near-people", why: "not drafted (how hazard and risk combine is the claim d1 leaves to the family)" },
  { row: "W13-vulnerability", why: "a value sign in new words, not an approved statement; not one of P4's disputes (risk and recurrence)" },
  // Plan 018, unit RC2: recurrence removed by the owner (answer 4 of 2026-12-06, "4) Yes": "remove recurrence: P4's
  // `recurrence-claims` dispute and the `recurrence` (Elkader) card; ST-F-037, 038, 039, 041 stay in the store,
  // unposed"). The rows stay in the wording store, unused; the four statements stay in the statement table.
  { row: "W5-recurrence", why: "the recurrence (Elkader) card was removed by the owner's ruling of 2026-12-06 (plan 018, answer 4: \"remove recurrence\"); the row stays in the wording store, unused" },
  { row: "W13-recurrence-037", why: "the recurrence-claims dispute (ST-F-037 against ST-F-038) was removed by the owner's ruling of 2026-12-06 (plan 018, answer 4: \"remove recurrence\"); the row stays in the wording store, unused" },
  { row: "W13-recurrence-038", why: "as W13-recurrence-037 (removed by the owner's ruling of 2026-12-06)" },
  { row: "W13-recurrence-039", why: "optional third sign of the recurrence dispute, which the owner's ruling of 2026-12-06 removed (plan 018, answer 4); before it: not built, the dispute was ST-F-037 against ST-F-038 (d5)" },
  { row: "W13-recurrence-041", why: "optional, later on the strand; the recurrence strand was removed by the owner's ruling of 2026-12-06 (plan 018, answer 4)" },
];

// ---- When: the pure reader ---------------------------------------------------------------------------------------

export interface ResourceDue {
  readonly offer: string;
  readonly kind: ResourceOffer["kind"];
  // The entry it is offered at, and the entry that triggered it (later when a run was open at the trigger).
  readonly seq: number;
  readonly triggerSeq: number;
}

export interface ResourceWithheld {
  readonly offer: string;
  readonly seq: number;
  readonly why: string;
}

// Exposed claims, from the record (tests may pass their own). The claims maps know only the nine module pages (plan
// 018, Amendment (P2) item 5): on another page this throws and is read as nothing exposed.
export type ExposedOf = (entries: readonly EvidenceEntry[], page: string) => ReadonlySet<string>;
const exposedFromSnapshot: ExposedOf = (entries, page) => {
  const part = buildFloodSnapshot(entries, page, undefined, { claimTiers: true }).claimTiers;
  return new Set((part?.claims ?? []).filter((c) => c.exposed.length > 0).map((c) => c.id));
};

export interface ResourceReaderOptions {
  readonly exposedOf?: ExposedOf;
  readonly bearsOnRuns?: (statementId: string) => boolean;
  // Plan 018, unit RC2 (the owner, 2026-12-06, verbatim: "yes to once per student and then remain in the tray"): the
  // cards and the note that have already ARRIVED for this student (on any page, in any session of the record). With
  // `once` "student" (the default) such an offer is never due again; a dispute is not affected. Absent: none arrived
  // (so `resourcesDue` over a record, with no arrivals given, reads each visit as P4 and RC1 did).
  readonly arrived?: () => ReadonlySet<string>;
  // "student" (RC2, default): a card or the note arrives once per student. "visit": P4 and RC1's rule (at most once per
  // page visit, again in every visit), kept for the measure's comparison.
  readonly once?: "student" | "visit";
}

export interface ResourceReader {
  // The offers that fall due, and those withheld, at this entry (the record's newest; `entries` the record so far).
  observe(entry: EvidenceEntry, entries: readonly EvidenceEntry[]): { readonly due: ResourceDue[]; readonly withheld: ResourceWithheld[] };
}

const valueOf = (data: unknown): string | null => {
  const v = (data as { value?: unknown } | null | undefined)?.value;
  return typeof v === "string" ? v : null;
};

const isAnswer = (e: EvidenceEntry): e is Extract<EvidenceEntry, { kind: "statement" }> & { response: StatementResponse } =>
  e.kind === "statement" && e.response !== null;

export function createResourceReader(page: string, table: readonly ResourceOffer[] = FLOOD_RESOURCES, opts: ResourceReaderOptions = {}): ResourceReader {
  const exposedOf = opts.exposedOf ?? exposedFromSnapshot;
  const bearsOnRuns = opts.bearsOnRuns ?? floodBearsOnRuns;
  // RC2: an offer that has arrived for the student is never due again (cards and the note only).
  const none: ReadonlySet<string> = new Set();
  const hasArrived = (o: ResourceOffer): boolean => o.kind !== "dispute" && opts.once !== "visit" && (opts.arrived?.() ?? none).has(o.id);
  const byId = new Map(table.map((o) => [o.id, o]));
  if (byId.size !== table.length) throw new Error("resources: offer ids must be unique");
  let active = true;
  let offered = new Set<string>();
  // Offers triggered while a run was open: id -> trigger seq.
  let pending = new Map<string, number>();
  let run = floodRunLifecycle.create();
  // The student's latest agree or disagree per statement (the whole record, every page).
  const latest = new Map<string, "agree" | "disagree">();

  const contradiction = (o: ResourceOffer): string | null => {
    if (o.kind === "dispute") return null;
    for (const c of o.contradicts) if (latest.get(c.statement) === c.response) return `the student's latest answer on ${c.statement} is ${c.response}, which this card contradicts`;
    return null;
  };

  const fires = (t: ResourceTrigger, entry: EvidenceEntry, exposed: () => ReadonlySet<string>): boolean => {
    if ("event" in t) {
      if (entry.kind !== "student-event" || entry.actor !== "student" || entry.name !== t.event) return false;
      if (entry.rung !== null && entry.rung !== page) return false;
      return t.values === undefined || (valueOf(entry.data) !== null && t.values.includes(valueOf(entry.data)!));
    }
    if ("answer" in t) return isAnswer(entry) && t.answer.statements.includes(entry.statementId) && t.answer.responses.includes(entry.response);
    if ("stanceNoRunCanShow" in t) return isAnswer(entry) && (entry.response === "agree" || entry.response === "disagree") && !bearsOnRuns(entry.statementId);
    if ("posed" in t) return entry.kind === "statement" && entry.response === null && t.posed.includes(entry.statementId);
    const reads = entry.kind === "time-course" || (entry.kind === "student-event" && entry.name === "SimulationEnded");
    if (!reads) return false;
    const got = exposed();
    return t.exposed.claims.filter((c) => got.has(c)).length >= t.exposed.atLeast;
  };

  return {
    observe(entry, entries) {
      if (entry.kind === "rung") {
        active = entry.enteredRung === page;
        offered = new Set();
        pending = new Map();
        run = floodRunLifecycle.create();
        return { due: [], withheld: [] };
      }
      if (entry.kind === "student-event") run.observe(entry.name, entry.data, entry.seq);
      // An answer read before this entry's triggers: a card is never offered in reply to the answer it contradicts.
      if (isAnswer(entry) && (entry.response === "agree" || entry.response === "disagree")) latest.set(entry.statementId, entry.response);
      if (!active) return { due: [], withheld: [] };

      let exposedMemo: ReadonlySet<string> | null = null;
      const exposed = (): ReadonlySet<string> => {
        if (exposedMemo === null) {
          try {
            exposedMemo = exposedOf(entries, page);
          } catch {
            exposedMemo = new Set();
          }
        }
        return exposedMemo;
      };
      for (const o of table) {
        if (offered.has(o.id) || pending.has(o.id) || hasArrived(o)) continue;
        if (o.triggers.some((t) => fires(t, entry, exposed))) pending.set(o.id, entry.seq);
      }
      const due: ResourceDue[] = [];
      const withheld: ResourceWithheld[] = [];
      if (run.openSeq !== null || pending.size === 0) return { due, withheld };
      const offer = (o: ResourceOffer, triggerSeq: number): void => {
        if (hasArrived(o)) return;
        const why = contradiction(o);
        if (why !== null) return void withheld.push({ offer: o.id, seq: entry.seq, why });
        offered.add(o.id);
        due.push({ offer: o.id, kind: o.kind, seq: entry.seq, triggerSeq });
      };
      for (const [id, triggerSeq] of pending) {
        const o = byId.get(id)!;
        offer(o, triggerSeq);
        if (o.kind === "dispute" && o.card !== null && !offered.has(o.card) && !due.some((d) => d.offer === o.card)) {
          const c = byId.get(o.card);
          if (c) offer(c, triggerSeq);
        }
      }
      pending = new Map();
      return { due, withheld };
    },
  };
}

// Every offer that falls due over a record, in order (each at most once per visit), and every one withheld.
export function resourcesDue(
  entries: readonly EvidenceEntry[],
  page: string,
  table: readonly ResourceOffer[] = FLOOD_RESOURCES,
  opts: ResourceReaderOptions = {},
): { readonly due: ResourceDue[]; readonly withheld: ResourceWithheld[] } {
  const reader = createResourceReader(page, table, opts);
  const due: ResourceDue[] = [];
  const withheld: ResourceWithheld[] = [];
  entries.forEach((e, i) => {
    const r = reader.observe(e, entries.slice(0, i + 1));
    due.push(...r.due);
    withheld.push(...r.withheld);
  });
  return { due, withheld };
}

// Plan 018, unit RC2: the cards and the note that have ARRIVED for the student, in arrival order, read from the record
// (which persists across pages and reloads). Nothing new is written to the record: an arrival is read as an usher,
// Hazbot's `lookAt` at `surface: tray-card` from source rules (features/resources.ts is the only thing that dispatches
// at that target). In each visit the k-th usher is matched to the k-th card or note that fell due in that visit
// (each page's reader, given the arrivals so far). That matching is exact on P4's timing (every due offer arrives,
// in order) and under the scheduler with maxResources 1 (one arrival a visit, the first due: R-resource candidates
// share one priority and no drop rule, so the first raised is the first delivered). Assumptions, listed in
// docs/completion/018-RC2.md: maxResources above 1 with suppressions between arrivals could mismatch; an usher
// whose lookAt was rejected leaves no trace, so that arrival is not read back; without a gate (no dispatch) no
// arrival is recorded.
export function resourcesArrived(entries: readonly EvidenceEntry[], table: readonly ResourceOffer[] = FLOOD_RESOURCES, opts: ResourceReaderOptions = {}): string[] {
  const arrived = new Set<string>();
  const readers = new Map<string, ResourceReader>();
  const ropts: ResourceReaderOptions = { ...opts, once: "student", arrived: () => arrived };
  let due: string[] = [];
  let ushers = 0;
  const close = (): void => {
    for (const id of due.slice(0, ushers)) arrived.add(id);
    due = [];
    ushers = 0;
  };
  const seen: EvidenceEntry[] = [];
  for (const e of entries) {
    seen.push(e);
    if (e.kind === "rung") {
      close();
      if (!readers.has(e.enteredRung)) readers.set(e.enteredRung, createResourceReader(e.enteredRung, table, ropts));
    }
    if (e.kind === "action-dispatched" && e.source === "rules" && e.action.type === "lookAt" && e.action.target.kind === "surface" && e.action.target.id === USHER_TARGET.id) ushers++;
    for (const r of readers.values()) for (const d of r.observe(e, seen).due) if (d.kind !== "dispute" && !due.includes(d.offer)) due.push(d.offer);
  }
  close();
  return [...arrived];
}

// ---- What: the words ---------------------------------------------------------------------------------------------

export interface ResourceLine {
  readonly row: string;
  readonly text: string;
  readonly draft: boolean;
}

const ROWS: ReadonlyMap<string, ScaffoldWordRow> = new Map(FLOOD_SCAFFOLD_WORDS.map((r) => [r.id, r]));
const rowOf = (id: string): ScaffoldWordRow => {
  const r = ROWS.get(id);
  if (!r) throw new Error(`resources: no wording row ${id}`);
  return r;
};
const line = (r: ScaffoldWordRow, text: string | undefined | null, search: string): ResourceLine | null => {
  const as = shownAs(r, search);
  return as === null || text === undefined || text === null ? null : { row: r.id, text, draft: as === "draft" };
};

// A card's title and text lines, or null when its title or any line may not be shown (a card is shown whole or not
// at all, TD5: "a feature whose wording is not approved is invisible, not half-shown").
export function cardLines(c: ResourceCard, search: string): { readonly title: ResourceLine; readonly lines: readonly ResourceLine[] } | null {
  const t = rowOf(c.titleRow);
  const title = line(t, t.parts[0], search);
  if (title === null) return null;
  const lines: ResourceLine[] = [];
  c.textRows.forEach((id, i) => {
    const r = rowOf(id);
    const l = i === 0 && id === c.titleRow ? line(r, r.parts[1], search) : line(r, r.text, search);
    if (l !== null) lines.push(l);
  });
  return lines.length === c.textRows.length ? { title, lines } : null;
}

// The note's title and lines, or null when any may not be shown.
export function noteLines(n: ResourceNoteSpec, search: string): { readonly title: ResourceLine; readonly lines: readonly ResourceLine[] } | null {
  const t = rowOf(n.titleRow);
  const title = line(t, t.text, search);
  if (title === null) return null;
  const lines = n.lineRows.map((id) => line(rowOf(id), rowOf(id).text, search));
  return lines.every((l) => l !== null) ? { title, lines: lines as ResourceLine[] } : null;
}

// A dispute's signs on `page` for these siblings: each sign's statement words (an approved statement, never copied
// into the wording table), only when its W13 row may be shown; null when fewer than two signs can be held (a dispute
// needs a rival) or the first (the claim the dispute is about) cannot.
export function disputeSigns(
  d: ResourceDispute,
  page: string,
  siblings: readonly SiblingId[],
  search: string,
): { readonly signs: readonly { readonly sibling: SiblingId; readonly idea: string; readonly text: string; readonly row: string; readonly draft: boolean }[]; readonly spare: SiblingId | null } | null {
  const usable = d.signs.filter((s) => s.pages === undefined || s.pages.includes(page));
  const shown = usable.flatMap((s) => {
    const as = shownAs(rowOf(s.row), search);
    const words = FLOOD_STATEMENTS.find((r) => r.id === s.statement)?.words;
    return as === null || words === undefined ? [] : [{ statement: s.statement, row: s.row, text: words, draft: as === "draft" }];
  });
  if (shown.length < 2 || shown[0]!.statement !== usable[0]?.statement || siblings.length < 2) return null;
  const held = shown.slice(0, siblings.length);
  return {
    signs: held.map((s, i) => ({ sibling: siblings[i]!, idea: s.statement, text: s.text, row: s.row, draft: s.draft })),
    spare: siblings.length > held.length ? siblings[held.length]! : null,
  };
}

// ---- The page ----------------------------------------------------------------------------------------------------
//
// Plan 018, unit RC1 (the plan's amendments "(resource cards: who presents them)" and "(resource cards: placement and
// budget; unit RC1)"; the owner's option 3): the INTERFACE presents cards and the note, Hazbot USHERS them wordlessly,
// and the family presents claims only.
//  - THE TRAY: an `aside` on the side of the simulation opposite our column (a third grid column, index.html
//    `.surface[data-tray="flood"]`), created only when something may be shown in it. A card arrives in it as its title
//    (a button; no picture exists, no licence established, P4); the "about this model" note is in it from the start.
//  - THE LARGER VIEW: a dialog over the simulation, opened ONLY by the student's click on a tray item (the item's click
//    handler is the one place that opens it) and closed by the student: the view's title (a disclosure toggle, as a
//    card's title was in P4's openable box, so no new word is needed), Escape, or a click outside it. Nothing else
//    opens it and nothing else covers the simulation.
//  - HAZBOT: when a card arrives, and when the note is relevant (P4's trigger: an agree or disagree on a statement no
//    run can bear on), the item is marked as ushered and Hazbot looks and points at it (`lookAt`, `pointAt`, target
//    `{ kind: "surface", id: "tray-card" }`, source `rules`, through the single gate): wordless, no `say`, no
//    `setPrompt`. A ring (`pulse`) takes a simulation anchor, so on our own surface Hazbot points only.
//  - THE FAMILY: no longer looks at cards or the note; P4's risk dispute stays as built (signs). (RC1: "and the
//    recurrence dispute's card arrives through the tray"; RC2 removed the recurrence dispute and its card.)
//  - WHEN: with the situations table on the page (situations=1, features/engine.ts mountFloodSituations), the offers
//    that fall due are handed to its scheduler as R-resource candidates (`offers`, engine/external/flood-scheduler.ts:
//    its own limit maxResources 1, quietMs, never during a run, a statement card first; RC1 counted it against maxMoves,
//    RC2 does not, the owner's answer 2),
//    and a card arrives when the scheduler delivers it. Without it, P4's own timing stands: a card arrives when it falls
//    due. "Never as a correction" (`contradicts`) stands either way.
//  - Words only through the wording table, as P4: without drafts=1 (every row a draft) nothing renders, no tray is
//    made and Hazbot does nothing.
// RC1: the offers as the flood scheduler's candidates. The same shape as engine/external/flood-situations-source.ts
// FloodResourcePresenter (only features/engine.ts may import engine/external, actions/import-graph.test.ts), which
// features/engine.ts accepts.
export interface ResourceOffersPort {
  // Called once by the situations source when it is created: the offers are scheduled from then on.
  connect(): void;
  // The ids of the cards and notes that fall due at this entry (each read once).
  observe(e: EvidenceEntry): readonly string[];
  // Carries a delivered offer out: the card arrives in the tray (or the note is ushered) and Hazbot points.
  present(offer: string, decisionKey: string): boolean;
}

export type ResourceDispatch = (request: ActionRequest) => { readonly accepted: Promise<{ readonly ok: boolean; readonly seq: number }>; readonly completed: Promise<{ readonly ok: boolean; readonly seq: number }> };

export type ResourceLogLine =
  | { readonly offer: string; readonly seq: number; readonly shown: true; readonly rows: readonly string[]; readonly who: string; readonly decisionKey?: string }
  | { readonly offer: string; readonly seq: number; readonly shown: false; readonly why: string };

export interface TrayItem {
  readonly id: string;
  readonly kind: "card" | "note";
  readonly ushered: boolean;
}

export interface ResourcesHandle {
  log(): ResourceLogLine[];
  // The offers in the tray now (cards, the note) and the disputes raised this visit.
  showing(): { readonly cards: readonly string[]; readonly note: boolean; readonly disputes: readonly string[] };
  // Every offer due over the record so far, and every one withheld (the pure reader).
  due(): { readonly due: ResourceDue[]; readonly withheld: ResourceWithheld[] };
  // Settles when every act queued so far (Hazbot's, the family's) has finished (tests).
  idle(): Promise<void>;
  // RC1: the tray's items in order and which is ushered; the offer whose larger view is open (null when none); whether
  // the offers are scheduled by the situations table (true once `offers.connect()` was called).
  tray(): { readonly items: readonly TrayItem[]; readonly view: string | null; readonly scheduled: boolean };
  // RC1: the offers as the flood scheduler's candidates (features/engine.ts hands it to the situations source).
  readonly offers: ResourceOffersPort;
}

export interface ResourcesOptions extends ResourceReaderOptions {
  // The page's family (`family=`); without it no dispute is raised.
  readonly siblings?: readonly SiblingId[];
  // The single gate, for Hazbot's usher and the family's signs; without it nothing is dispatched (cards still arrive).
  readonly dispatch?: ResourceDispatch | null;
}

// RC1: the vocabulary's one target for the ushered tray card (packages/contracts SURFACE_IDS).
export const USHER_TARGET = { kind: "surface", id: "tray-card" } as const;
// RC2: how long Hazbot stays beside the tray, pointing, when the student does nothing: L2's ring is cleared at the
// student's next act or 10 s later (engine/external/flood.ts, LADDER_WAIT_MS[2]); the usher's return home is the same.
export const USHER_HOLD_MS = 10_000;
export function mountResources(
  ctx: Pick<FeatureContext, "sim" | "debug" | "surface">,
  record: Pick<EvidenceRecord, "entries" | "subscribe">,
  page: string,
  search: string,
  opts: ResourcesOptions = {},
): ResourcesHandle | null {
  if (!resourcesOn(search)) return null;
  if (ctx.sim.key !== FLOOD_KEY) {
    const reason = `resources=1 is refused: it is flood's switch, and the simulation is "${ctx.sim.key}"`;
    ctx.debug.resourcesRefused = reason;
    console.warn(reason);
    return null;
  }
  const readerOpts: ResourceReaderOptions = { ...(opts.exposedOf ? { exposedOf: opts.exposedOf } : {}), ...(opts.bearsOnRuns ? { bearsOnRuns: opts.bearsOnRuns } : {}) };
  const siblings = opts.siblings ?? [];
  const dispatch = opts.dispatch ?? null;
  const log: ResourceLogLine[] = [];
  // RC2: the cards and the note already arrived for this student, read from the record; added to as they arrive.
  const arrived = new Set<string>(resourcesArrived(record.entries(), FLOOD_RESOURCES, readerOpts));
  const reader = createResourceReader(page, FLOOD_RESOURCES, { ...readerOpts, once: "student", arrived: () => arrived });
  // The record as it stands at mount belongs to earlier visits (or this one's start): read, never shown.
  let handledSeq = 0;
  {
    const seen: EvidenceEntry[] = [];
    for (const e of record.entries()) {
      seen.push(e);
      reader.observe(e, seen);
      handledSeq = e.seq;
    }
  }
  const offerOf = (id: string): ResourceOffer => FLOOD_RESOURCES.find((o) => o.id === id)!;
  const textOf = (l: ResourceLine): string => (l.draft ? `${l.text} [draft]` : l.text);
  const wordsOf = (o: ResourceOffer) => (o.kind === "card" ? cardLines(o, search) : o.kind === "note" ? noteLines(o, search) : null);

  // ---- The tray.
  let tray: HTMLElement | null = null;
  const ensureTray = (): HTMLElement => {
    if (tray !== null) return tray;
    tray = document.createElement("aside");
    tray.className = "surface-tray";
    tray.dataset.testid = "resource-tray";
    ctx.surface.root.dataset.tray = "flood";
    ctx.surface.root.appendChild(tray);
    return tray;
  };
  const trayItem = (testId: "resource-card" | "resource-note", o: ResourceCard | ResourceNoteSpec, title: ResourceLine): HTMLButtonElement => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tray-item";
    b.dataset.testid = testId;
    if (o.kind === "card") b.dataset.card = o.id;
    else b.dataset.note = o.id;
    b.dataset.row = title.row;
    if (title.draft) b.dataset.wording = "draft";
    b.textContent = textOf(title);
    b.setAttribute("aria-haspopup", "dialog");
    b.setAttribute("aria-expanded", "false");
    // The ONE place the larger view is opened: the student's click on the item.
    b.addEventListener("click", () => {
      // RC2: the student's click is their next act: Hazbot goes home.
      sendHome();
      openView(o, b);
    });
    return b;
  };

  // ---- The larger view: opened only from a tray item's click handler, closed by the student.
  let view: { readonly el: HTMLDialogElement; readonly offer: string; readonly opener: HTMLElement } | null = null;
  const closeView = (): void => {
    if (view === null) return;
    const v = view;
    view = null;
    if (v.el.open && typeof v.el.close === "function") v.el.close();
    v.el.remove();
    v.opener.setAttribute("aria-expanded", "false");
    if (v.opener.isConnected) v.opener.focus();
  };
  const openView = (o: ResourceCard | ResourceNoteSpec, opener: HTMLElement): void => {
    const words = wordsOf(o);
    if (words === null) return;
    closeView();
    const d = document.createElement("dialog");
    d.className = "resource-view";
    d.dataset.testid = "resource-view";
    d.dataset.offer = o.id;
    d.setAttribute("aria-labelledby", "resource-view-title");
    const body = document.createElement("div");
    body.className = "resource-view-body";
    const h = document.createElement("h2");
    const t = document.createElement("button");
    t.type = "button";
    t.id = "resource-view-title";
    t.className = "resource-view-title";
    t.dataset.testid = "resource-view-title";
    t.dataset.row = words.title.row;
    if (words.title.draft) t.dataset.wording = "draft";
    t.setAttribute("aria-expanded", "true");
    t.textContent = textOf(words.title);
    t.addEventListener("click", () => closeView());
    h.appendChild(t);
    body.appendChild(h);
    for (const l of words.lines) {
      const p = document.createElement("p");
      p.textContent = textOf(l);
      p.dataset.row = l.row;
      if (l.draft) p.dataset.wording = "draft";
      body.appendChild(p);
    }
    d.appendChild(body);
    // A click outside the body is on the dialog itself (its backdrop): close. Escape closes it natively.
    d.addEventListener("click", (ev) => {
      if (ev.target === d) closeView();
    });
    d.addEventListener("close", () => {
      if (view !== null && view.el === d) closeView();
    });
    // RC2: a large modal over the page (index.html `.resource-view`: 80% of the viewport's width and height, centred;
    // RC1's was a 560 px dialog over the simulation), its text at a reading size (index.html).
    ctx.surface.root.appendChild(d);
    view = { el: d, offer: o.id, opener };
    opener.setAttribute("aria-expanded", "true");
    if (typeof d.showModal === "function") d.showModal();
    else d.setAttribute("open", "");
    t.focus();
  };

  // ---- The note: in the tray from the start, when its words may be shown.
  const noteSpec = FLOOD_RESOURCES.find((o): o is ResourceNoteSpec => o.kind === "note")!;
  const noteWords = noteLines(noteSpec, search);
  let note: HTMLElement | null = null;
  if (noteWords !== null) {
    note = trayItem("resource-note", noteSpec, noteWords.title);
    ensureTray().appendChild(note);
  }
  const cards = new Map<string, HTMLElement>();
  let disputes: string[] = [];
  let markers: HTMLElement[] = [];
  // RC2 ("…and then remain in the tray"): a card that has arrived for the student is in the tray on every page where
  // the tray shows, openable, newest first, and is not ushered again.
  const placeCard = (el: HTMLElement): void => {
    const t = ensureTray();
    const first = t.querySelector('[data-testid="resource-card"]');
    if (first !== null) t.insertBefore(el, first);
    else if (markers.length > 0) t.insertBefore(el, markers[0]!);
    else t.appendChild(el);
  };
  for (const id of arrived) {
    const o = FLOOD_RESOURCES.find((x) => x.id === id);
    if (o === undefined || o.kind !== "card") continue;
    const words = cardLines(o, search);
    if (words === null) continue;
    const el = trayItem("resource-card", o, words.title);
    placeCard(el);
    cards.set(id, el);
  }

  // ---- Acts through the gate, one after another.
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (f: () => Promise<void>): void => {
    queue = queue.then(f).catch((e: unknown) => console.warn("resources: an act failed:", e));
  };
  // RC2: Hazbot is away from home (beside the tray) from an usher until it is sent home, once: at the student's next
  // act or USHER_HOLD_MS after its point. `goHome` is queued behind the usher's own acts.
  let away = false;
  let homeTimer: ReturnType<typeof setTimeout> | null = null;
  const sendHome = (): void => {
    if (homeTimer !== null) clearTimeout(homeTimer);
    homeTimer = null;
    if (!away || dispatch === null) return;
    away = false;
    enqueue(async () => {
      await dispatch({ source: "rules", action: { type: "goHome" } }).completed;
    });
  };
  // Hazbot ushers: the item is marked (the `tray-card` target), then Hazbot looks at it, walks to stand beside the
  // tray (RC2), and points at it. Wordless.
  const usher = (el: HTMLElement): string => {
    for (const x of ensureTray().querySelectorAll("[data-ushered]")) x.removeAttribute("data-ushered");
    el.dataset.ushered = "";
    el.classList.remove("tray-arrived");
    void el.offsetWidth;
    el.classList.add("tray-arrived");
    if (dispatch === null) return "no gate on the page: nobody points";
    away = true;
    enqueue(async () => {
      const look = await dispatch({ source: "rules", action: { type: "lookAt", target: USHER_TARGET } }).completed;
      if (!look.ok) return;
      await dispatch({ source: "rules", action: { type: "moveTo", target: USHER_TARGET } }).completed;
      await dispatch({ source: "rules", action: { type: "pointAt", target: USHER_TARGET } }).completed;
      if (!away) return;
      if (homeTimer !== null) clearTimeout(homeTimer);
      homeTimer = setTimeout(sendHome, USHER_HOLD_MS);
    });
    return "Hazbot walks beside the tray and points at it";
  };

  // A card arrives in the tray, or the note is ushered. False when it cannot be shown.
  const present = (id: string, seq: number, decisionKey: string | null): boolean => {
    const o = offerOf(id);
    if (o.kind === "dispute") return false;
    let el: HTMLElement;
    let rows: string[];
    if (o.kind === "card") {
      const words = cardLines(o, search);
      if (words === null || cards.has(id)) return false;
      el = trayItem("resource-card", o, words.title);
      // Newest first, under the note.
      placeCard(el);
      cards.set(id, el);
      rows = [words.title.row, ...words.lines.map((l) => l.row)];
    } else {
      if (note === null) return false;
      el = note;
      rows = [o.titleRow, ...o.lineRows];
    }
    // RC2: arrived for the student, once.
    arrived.add(id);
    const who = usher(el);
    log.push({ offer: id, seq, shown: true, rows, who, ...(decisionKey !== null ? { decisionKey } : {}) });
    return true;
  };

  const raise = (d: ResourceDispute, seq: number): void => {
    const held = disputeSigns(d, page, siblings, search);
    if (dispatch === null || held === null) {
      log.push({ offer: d.id, seq, shown: false, why: dispatch === null || siblings.length < 2 ? "a dispute needs a family of two or more on the page" : "no words of its sign rows may be shown (TD5)" });
      return;
    }
    disputes.push(d.id);
    const ids = held.signs.map((s) => s.sibling);
    enqueue(async () => {
      const enter = await dispatch({ source: "rules", action: { type: "familyEnter", siblings: ids } }).completed;
      if (!enter.ok) return;
      await dispatch({
        source: "rules",
        action: { type: "showSigns", presenter: "sibling", signs: held.signs.map(({ sibling, idea, text }) => ({ sibling, idea, text })), layout: "stagger" },
      }).accepted;
    });
    const drafted = held.signs.filter((s) => s.draft);
    if (drafted.length > 0) {
      const m = document.createElement("p");
      m.dataset.testid = "resource-dispute";
      m.dataset.dispute = d.id;
      m.dataset.wording = "draft";
      m.dataset.rows = drafted.map((s) => s.row).join(" ");
      m.textContent = "[draft]";
      m.className = "tray-dispute";
      ensureTray().appendChild(m);
      markers.push(m);
    }
    log.push({ offer: d.id, seq, shown: true, rows: held.signs.map((s) => s.row), who: `${held.signs.map((s) => `${s.sibling} holds ${s.idea}`).join(", ")}` });
  };

  // ---- When. Each entry is handled once (by this feature's own subscription, or first by the scheduler's `observe`,
  // whichever comes first). Scheduled: a due card or note waits in `waiting` for the scaffold to read it at its entry.
  let scheduled = false;
  const waiting = new Map<number, string[]>();
  const dueSeq = new Map<string, number>();
  const handle = (entry: EvidenceEntry): void => {
    if (entry.seq <= handledSeq) return;
    handledSeq = entry.seq;
    // RC2: the student's next act sends Hazbot home from beside the tray (flood.ts `studentActed`'s reading).
    if (away && (entry.kind === "rung" || entry.kind === "thinking" || (entry.kind === "student-event" && entry.actor === "student") || (entry.kind === "statement" && entry.response !== null))) sendHome();
    if (entry.kind === "rung") {
      closeView();
      // RC2: the arrived cards remain in the tray (RC1 emptied it of cards at each new visit); the usher's mark goes.
      for (const el of cards.values()) el.removeAttribute("data-ushered");
      for (const m of markers) m.remove();
      markers = [];
      disputes = [];
      waiting.clear();
      note?.removeAttribute("data-ushered");
    }
    const all = record.entries();
    const upTo = all.length > 0 && all[all.length - 1]!.seq === entry.seq ? all : all.filter((x) => x.seq <= entry.seq);
    const { due, withheld } = reader.observe(entry, upTo);
    for (const w of withheld) log.push({ offer: w.offer, seq: w.seq, shown: false, why: w.why });
    for (const d of due) {
      const o = offerOf(d.offer);
      if (o.kind === "dispute") {
        raise(o, d.seq);
        continue;
      }
      if (wordsOf(o) === null) {
        log.push({ offer: o.id, seq: d.seq, shown: false, why: "no words of its rows may be shown (TD5)" });
        continue;
      }
      if (scheduled) {
        dueSeq.set(o.id, d.seq);
        (waiting.get(entry.seq) ?? waiting.set(entry.seq, []).get(entry.seq)!).push(o.id);
      } else present(o.id, d.seq, null);
    }
  };
  record.subscribe(handle);

  const offers: ResourceOffersPort = {
    connect() {
      scheduled = true;
    },
    observe(e) {
      handle(e);
      const ids = waiting.get(e.seq) ?? [];
      for (const k of [...waiting.keys()]) if (k <= e.seq) waiting.delete(k);
      return ids;
    },
    present(offer, decisionKey) {
      return present(offer, dueSeq.get(offer) ?? -1, decisionKey);
    },
  };

  const handleOut: ResourcesHandle = {
    log: () => JSON.parse(JSON.stringify(log)) as ResourceLogLine[],
    showing: () => ({ cards: [...cards.keys()], note: note !== null, disputes: [...disputes] }),
    due: () => resourcesDue(record.entries(), page, FLOOD_RESOURCES, readerOpts),
    idle: () => queue,
    tray: () => ({
      items:
        tray === null
          ? []
          : [...tray.querySelectorAll<HTMLElement>(".tray-item")].map((el) => ({ id: el.dataset.card ?? el.dataset.note ?? "", kind: el.dataset.card !== undefined ? ("card" as const) : ("note" as const), ushered: el.dataset.ushered !== undefined })),
      view: view === null ? null : view.offer,
      scheduled,
    }),
    offers,
  };
  ctx.debug.resources = handleOut;
  return handleOut;
}
