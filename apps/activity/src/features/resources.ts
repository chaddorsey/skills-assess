// Plan 018, unit P4 (answers c3, c4, c7, d1, d3, d5; design section 6a, "Openable resource cards", "An 'about this
// model' note", "The recurrence strand", and section 11, the family's new roles): resource cards, the "about this
// model" note, and the risk and recurrence claims raised by the family, behind a NEW page switch `resources=1` (off by
// default). Without the switch nothing of this exists: main.ts calls `mountResources`, which returns at once. On
// another simulation the switch is refused with a stated reason (`window.__hazbot.resourcesRefused`).
//
// What is offered (the table FLOOD_RESOURCES below; docs/completion/018-P4.md lists every row with its licence):
//  - CARDS in our page's column (`surface.thinking`, flood's column), each an openable box (title, then its text when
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
// The rules (plan 018 P4 and the brief):
//  - Never Hazbot: nothing here dispatches a Hazbot action, `say` or `setPrompt`. The family only looks and holds
//    signs (indicate and edit tiers, source `rules`, through the page's single gate, the dispatcher); nothing operates
//    or touches the simulation.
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
// How a sibling points (the bail-out of plan 018 P4 does not apply): `siblingLookAt` with the existing target
// `{ kind: "surface", id: "thinking" }`, our page's column, which holds the cards and the note. The vocabulary has no
// target for one element inside the column; the look lands on the column's centre (measured in
// e2e/flood-resources.spec.ts and reported in the completion note). No action type or target kind is added.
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
const RECURRENCE_STATEMENTS = ["ST-F-037", "ST-F-038", "ST-F-039", "ST-F-041"] as const;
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
    kind: "card",
    id: "recurrence",
    titleRow: "W5-recurrence",
    textRows: ["W5-recurrence"],
    pictures: [{ ref: "CI-a2p2-22270, CI-a2p2-22271 (IFIS maps)", licence: "third-party: not established", established: false }],
    textOnlyBecause: "no picture's licence is established; the row says \"Text only\"",
    // Also with the recurrence dispute (its `card`). A stance on a recurrence statement can arise only where one is
    // posed; no flood page poses them today (their `pages` are empty).
    triggers: [{ answer: { statements: RECURRENCE_STATEMENTS, responses: ["agree", "disagree", "wonder", "opinion"] } }],
    // Five 500-year floods in 25 years bears against "another one cannot come soon" and against disagreeing that "two
    // can come close together".
    contradicts: [
      { statement: "ST-F-038", response: "agree" },
      { statement: "ST-F-037", response: "disagree" },
    ],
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
  {
    kind: "dispute",
    id: "recurrence-claims",
    signs: [
      { statement: "ST-F-037", row: "W13-recurrence-037" },
      { statement: "ST-F-038", row: "W13-recurrence-038" },
    ],
    // "At the route's end" (E1b, CN-F-recurrence-interval), read as the end of the risk route: the student's first
    // answer on a risk statement card (risk is "where a flood is likely", ST-F-013). A reading, listed for the
    // orchestrator in docs/completion/018-P4.md; a Wonder "about how often floods come" is free text and unread.
    triggers: [{ answer: { statements: RISK_STATEMENTS, responses: ["agree", "disagree", "wonder", "opinion"] } }],
    card: "recurrence",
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
  { row: "W13-recurrence-039", why: "optional third sign; the recurrence dispute is ST-F-037 against ST-F-038 (d5: \"siblings hold the two readings\")" },
  { row: "W13-recurrence-041", why: "optional, later on the strand; not one of the two readings" },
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
        if (offered.has(o.id) || pending.has(o.id)) continue;
        if (o.triggers.some((t) => fires(t, entry, exposed))) pending.set(o.id, entry.seq);
      }
      const due: ResourceDue[] = [];
      const withheld: ResourceWithheld[] = [];
      if (run.openSeq !== null || pending.size === 0) return { due, withheld };
      const offer = (o: ResourceOffer, triggerSeq: number): void => {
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

export type ResourceDispatch = (request: ActionRequest) => { readonly accepted: Promise<{ readonly ok: boolean; readonly seq: number }>; readonly completed: Promise<{ readonly ok: boolean; readonly seq: number }> };

export type ResourceLogLine =
  | { readonly offer: string; readonly seq: number; readonly shown: true; readonly rows: readonly string[]; readonly family: string }
  | { readonly offer: string; readonly seq: number; readonly shown: false; readonly why: string };

export interface ResourcesHandle {
  log(): ResourceLogLine[];
  // The offers in the column now (cards, the note) and the disputes raised this visit.
  showing(): { readonly cards: readonly string[]; readonly note: boolean; readonly disputes: readonly string[] };
  // Every offer due over the record so far, and every one withheld (the pure reader).
  due(): { readonly due: ResourceDue[]; readonly withheld: ResourceWithheld[] };
  // Settles when every family act queued so far has finished (tests).
  idle(): Promise<void>;
}

export interface ResourcesOptions extends ResourceReaderOptions {
  // The page's family (`family=`) and the single gate; without them the family does nothing and cards still appear.
  readonly siblings?: readonly SiblingId[];
  readonly dispatch?: ResourceDispatch | null;
}

const LOOK_TARGET = { kind: "surface", id: "thinking" } as const;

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
  const reader = createResourceReader(page, FLOOD_RESOURCES, readerOpts);
  // The record as it stands at mount belongs to earlier visits (or this one's start): read, never shown.
  {
    const seen: EvidenceEntry[] = [];
    for (const e of record.entries()) {
      seen.push(e);
      reader.observe(e, seen);
    }
  }

  let panel: HTMLElement | null = null;
  const ensurePanel = (): HTMLElement => {
    if (panel !== null) return panel;
    panel = document.createElement("section");
    panel.className = "resources";
    panel.dataset.testid = "resources";
    Object.assign(panel.style, { margin: "8px 0 0", display: "grid", gap: "6px" });
    ctx.surface.root.dataset.resources = "flood";
    ctx.surface.thinking.appendChild(panel);
    return panel;
  };
  const textOf = (l: ResourceLine): string => (l.draft ? `${l.text} [draft]` : l.text);
  const para = (l: ResourceLine, tag: "p" | "summary" = "p"): HTMLElement => {
    const el = document.createElement(tag);
    el.textContent = textOf(l);
    el.dataset.row = l.row;
    if (l.draft) el.dataset.wording = "draft";
    if (tag === "p") el.style.margin = "4px 0 0";
    return el;
  };
  const box = (testId: string, title: ResourceLine, lines: readonly ResourceLine[]): HTMLDetailsElement => {
    const d = document.createElement("details");
    d.dataset.testid = testId;
    Object.assign(d.style, { padding: "6px 8px", background: "#fff", border: "1px solid rgba(52,44,34,0.18)", borderRadius: "6px" });
    const s = para(title, "summary");
    s.style.fontWeight = "600";
    s.style.cursor = "pointer";
    d.appendChild(s);
    for (const l of lines) d.appendChild(para(l));
    return d;
  };

  // The note: in the column from the start, when its words may be shown.
  const noteSpec = FLOOD_RESOURCES.find((o): o is ResourceNoteSpec => o.kind === "note")!;
  const noteWords = noteLines(noteSpec, search);
  let note: HTMLElement | null = null;
  if (noteWords !== null) {
    note = box("resource-note", noteWords.title, noteWords.lines);
    note.dataset.note = noteSpec.id;
    ensurePanel().appendChild(note);
  }
  const cards = new Map<string, HTMLElement>();
  let disputes: string[] = [];
  let markers: HTMLElement[] = [];

  // The family's acts, one after another.
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (f: () => Promise<void>): void => {
    queue = queue.then(f).catch((e: unknown) => console.warn("resources: a family act failed:", e));
  };
  const look = (sibling: SiblingId): void => {
    if (dispatch === null) return;
    enqueue(async () => {
      const enter = await dispatch({ source: "rules", action: { type: "familyEnter", siblings: [sibling] } }).completed;
      if (!enter.ok) return;
      await dispatch({ source: "rules", action: { type: "siblingLookAt", sibling, target: LOOK_TARGET } }).completed;
    });
  };
  const familyLine = (what: string): string => (dispatch === null || siblings.length === 0 ? "no family on the page" : what);

  const showCard = (id: string, seq: number, lookBy: SiblingId | null): void => {
    const c = FLOOD_RESOURCES.find((o): o is ResourceCard => o.kind === "card" && o.id === id)!;
    const words = cardLines(c, search);
    if (words === null) return void log.push({ offer: id, seq, shown: false, why: "no words of its rows may be shown (TD5)" });
    const el = box("resource-card", words.title, words.lines);
    el.dataset.card = id;
    ensurePanel().appendChild(el);
    cards.set(id, el);
    if (lookBy !== null) look(lookBy);
    log.push({ offer: id, seq, shown: true, rows: [words.title.row, ...words.lines.map((l) => l.row)], family: lookBy === null ? familyLine("no sibling free to look") : `${lookBy} looks at the column` });
  };

  const raise = (d: ResourceDispute, seq: number, cardDue: boolean): void => {
    const held = disputeSigns(d, page, siblings, search);
    if (dispatch === null || held === null) {
      log.push({ offer: d.id, seq, shown: false, why: dispatch === null || siblings.length < 2 ? "a dispute needs a family of two or more on the page" : "no words of its sign rows may be shown (TD5)" });
      if (cardDue && d.card !== null) showCard(d.card, seq, null);
      return;
    }
    disputes.push(d.id);
    const ids = [...new Set([...held.signs.map((s) => s.sibling), ...(held.spare ? [held.spare] : [])])];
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
      Object.assign(m.style, { margin: "0", fontSize: "12px", color: "#6b5d48" });
      ensurePanel().appendChild(m);
      markers.push(m);
    }
    log.push({ offer: d.id, seq, shown: true, rows: held.signs.map((s) => s.row), family: `${held.signs.map((s) => `${s.sibling} holds ${s.idea}`).join(", ")}` });
    if (cardDue && d.card !== null) showCard(d.card, seq, held.spare);
  };

  record.subscribe((entry) => {
    if (entry.kind === "rung") {
      for (const el of cards.values()) el.remove();
      for (const m of markers) m.remove();
      cards.clear();
      markers = [];
      disputes = [];
    }
    const { due, withheld } = reader.observe(entry, record.entries());
    for (const w of withheld) log.push({ offer: w.offer, seq: w.seq, shown: false, why: w.why });
    for (const d of due) {
      const o = FLOOD_RESOURCES.find((x) => x.id === d.offer)!;
      if (o.kind === "dispute") {
        raise(o, d.seq, due.some((x) => x.offer === o.card));
      } else if (o.kind === "card") {
        // A dispute's card is shown by `raise`, looked at by its spare sibling.
        if (due.some((x) => x.kind === "dispute" && (FLOOD_RESOURCES.find((y) => y.id === x.offer) as ResourceDispute).card === o.id)) continue;
        showCard(o.id, d.seq, siblings[0] ?? null);
      } else {
        if (note === null) {
          log.push({ offer: o.id, seq: d.seq, shown: false, why: "no words of its rows may be shown (TD5)" });
          continue;
        }
        const by = siblings[0] ?? null;
        if (by !== null) look(by);
        log.push({ offer: o.id, seq: d.seq, shown: true, rows: [o.titleRow, ...o.lineRows], family: by === null ? familyLine("no sibling") : `${by} looks at the column` });
      }
    }
  });

  const handle: ResourcesHandle = {
    log: () => JSON.parse(JSON.stringify(log)) as ResourceLogLine[],
    showing: () => ({ cards: [...cards.keys()], note: note !== null, disputes: [...disputes] }),
    due: () => resourcesDue(record.entries(), page, FLOOD_RESOURCES, readerOpts),
    idle: () => queue,
  };
  ctx.debug.resources = handle;
  return handle;
}
