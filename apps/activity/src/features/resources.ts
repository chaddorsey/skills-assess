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
// PLAN 019, UNIT R2 (docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md, "R2"; plan 018's amendment
// "(owner: flood's module pictures for internal testing; the held flood cards built)"; docs/completion/019-R2.md):
//  - ONE MECHANISM FOR EVERY CURRICULUM: the page reads the curriculum's `resources` member (flood's, and now
//    wildfire's: curricula/wildfire-830/resources.ts) and its `wording` member (the rows are looked up there, then in
//    the common table), and the simulation's own run lifecycle (`runLifecycle`; flood's when a test gives none). The
//    facts member is needed only by a table whose triggers read facts (`exposed`, `stanceNoRunCanShow`); wildfire's
//    reads none. The tray's name (`data-tray`) is the note's `tray`.
//  - TWO TRIGGERS: an event's data `field` other than `value`, and `runCompleted` (a natural run end on the page).
//  - PICTURES, INTERNAL TESTING ONLY: with the NEW page switch `pictures=1` (in no defaults profile), a card shows its
//    `media` (the module's pictures and the matchstick video): a thumbnail on its tray item and the pictures in its
//    larger view, after its words, each `alt=""` (an alt text would be new words no wording row holds) and marked
//    `data-licence` and `data-internal-test-only`. A file that does not load is removed: the card keeps its words and
//    says nothing about the picture. The files are never committed (scripts/copy-resource-media.mjs) and a production
//    build drops them (vite.config.ts). A card marked `onlyWithPictures` (flood's three risk words and impacts gallery,
//    wildfire's matchstick card) is never due without pictures=1, so without the switch the page is as before.
//
// PLAN 019, UNIT AM1 (the plan's last section, "Amendment (the owner, 2026-12-11): the "About this model" modals"; the
// owner, verbatim: "Also, the About this model modals can be smaller but they need images."; docs/completion/019-AM1.md):
//  - PICTURES BY DEFAULT: the owner cleared the module's pictures for product use (2026-12-08, recorded in plan 020), so
//    `pictures=1` is in flood's and wildfire's defaults profiles (src/defaults.ts; not the Lab's or Evolution
//    Readiness's) and keeps its meaning as a switch (`pictures=` or `pictures=0` in the URL turns it off). The files are
//    COMMITTED under apps/activity/public/resource-media/ with SOURCES.md, and the production build keeps them
//    (vite.config.ts's "no-resource-media-in-build" plugin is removed). No picture is internal-test-only now. Where R2
//    above says "internal testing only", "never committed" or "a production build drops them", read this.
//  - THE NOTE HAS PICTURES: a note's `media` is shown in its view after the title and before its lines (a card's stay
//    after its words); the note gets no tray thumbnail. A picture's alt text is its `alt` wording row, shown as the
//    wording rules allow (`altOf` below); otherwise alt="" as R2 had it.
//  - THE NOTE'S VIEW IS SMALLER: the dialog carries `data-kind` ("note" or "card"); index.html sizes the note's view to
//    at most 600 px wide, its height by its content up to a maximum, scrolling inside, text at the same size. A card's
//    view keeps RC2's large modal (the owner's answer 5 of plan 018 chose it for the cards).
//
// PLAN 019, UNIT AM2 (the plan's section "The owner's answers on AM1 (2026-12-11, verbatim)": "The alt texts are fine
// and the re-encoded matchstick video is okay to use. Cards can shrink to their content. And find a picture for the
// risk word."; docs/completion/019-AM2.md):
//  - CARDS SHRINK TO THEIR CONTENT: a card's view takes the note's sizing rule (index.html `.resource-view`): a capped
//    width, its height by its content up to min(760px, 100vh - 48px), scrolling inside when taller, the text at the same
//    size. Words only: at most 600 px wide, as the note; with its pictures or video in the view: at most 880 px
//    (`.resource-view[data-kind="card"]:has(.resource-view-media)`). This replaces RC2's large modal, 80% of the
//    viewport's width and height (answer 5 of plan 018); where RC2 above says "large modal" or "80%", read this.
//  - THE ALT TEXTS: W6-W-picture-alt is approved; flood's reuse of W-CX-a2p1-4-alt on the note has its place confirmed
//    (the row's placesConfirmed), so the flood note's `alt.reuse` is dropped and both show without drafts=1.
//  - Flood's risk-word card has a picture (our capture of the model's street map in the rain), with an alt text drafted
//    by AM2, W-CX-risk-word-alt, approved by the owner on 2026-12-11 ("1-4 are okay", item 1; plan 020, "The owner's
//    answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11, verbatim)"; unit CG3), so it shows without
//    drafts=1. When the card is due does not change: `onlyWithPictures` reads the pictures switch, not `media`.
//
// The Lab model route (design 6a, "effect → mechanism") is not offered: plan 016's `companion=lab:<page>` does not
// exist yet (plan 018, "Plan 016": "P4 offers the Lab model only when companion=lab:<page> exists").
import { isSeriesTimeCourse } from "../evidence/time-course";
import { introShown } from "../evidence/intro-sequence";
import {
  FLOOD_SCAFFOLD_WORDS,
  FLOOD_STATEMENTS,
  type ActionRequest,
  type EvidenceEntry,
  type ScaffoldWordRow,
  type SiblingId,
  type SimRunLifecycle,
  type StatementResponse,
} from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import type { FeatureContext } from "../main";
import { floodBearsOnRuns } from "./flood-statement";
import { shownAs, wordingRow, type WordingTable } from "./scaffold-words";
import { curriculumFor, resolveSim } from "../curricula/index";

export const RESOURCES_PARAM = "resources";
export const resourcesOn = (search: string): boolean => new URLSearchParams(search).get(RESOURCES_PARAM) === "1";
// Plan 019, unit R2: the module's pictures on the cards (see the header). Plan 019, unit AM1: now in flood's and
// wildfire's defaults profiles (src/defaults.ts). Was: "for internal testing only ... In no defaults profile".
export const PICTURES_PARAM = "pictures";
export const picturesOn = (search: string): boolean => new URLSearchParams(search).get(PICTURES_PARAM) === "1";
// Where the page finds the pictures (apps/activity/public/resource-media/, committed since plan 019 unit AM1, with
// SOURCES.md; was gitignored).
export const RESOURCE_MEDIA_BASE = "/resource-media/";

// ---- The table ---------------------------------------------------------------------------------------------------

// Plan 019, unit A7: the table and its types are the flood curriculum's (curricula/geo-flood-678/resources.ts, moved
// there verbatim); re-exported here unchanged. The page reads the curriculum's `resources` member.
import {
  FACTOR_CLAIMS,
  FLOOD_RESOURCES,
  type PictureNote,
  type ResourceCard,
  type ResourceDispute,
  type ResourceMedia,
  type ResourceNoteSpec,
  type ResourceOffer,
  type ResourceTrigger,
} from "../curricula/geo-flood-678/resources";
export { FACTOR_CLAIMS, FLOOD_RESOURCES, type PictureNote, type ResourceCard, type ResourceDispute, type ResourceMedia, type ResourceNoteSpec, type ResourceOffer, type ResourceTrigger };

// W rows of section W5, W9 and W13 that are not built, each with its reason (docs/completion/018-P4.md). Plan 019,
// unit R2 built W5-impacts, W9-hazard, W9-impact and W9-risk (cards offered only with pictures=1, FLOOD_RESOURCES) and
// removed them from this list (plan 018's amendment "(owner: flood's module pictures for internal testing; the held
// flood cards built)").
export const NOT_BUILT: readonly { readonly row: string; readonly why: string }[] = [
  { row: "W5-warming", why: "the owner chose B, \"Do not build this card\", and confirmed it 2026-12-06: \"don't build the warming card\" (docs/completion/018-W1-marks.md; the row is withdrawn)" },
  { row: "W5-upstream", why: "not drafted (a claim; its only picture is stock video, not established)" },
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
  // Plan 019, unit R2: the simulation's run lifecycle (absent: flood's, as before R2).
  readonly lifecycle?: SimRunLifecycle;
  // Plan 019, unit R2: pictures=1 is on, so a card marked `onlyWithPictures` may fall due (absent or false: never).
  readonly pictures?: boolean;
  // Plan 031, unit V (V3): the curriculum's intro rows (K18 `introTriads`), read by a card's `holdUntil`
  // "intro-triad-pinned-run". Absent or empty: such a card never falls due (its hold can never be met).
  readonly introRows?: readonly { readonly id: string; readonly signs: readonly string[] }[];
}

// Plan 031, unit V (V3, the owner's amendment of 2026-12-16: "Fire triangle after the triads and a pinned claim have
// resulted in at least one run."): whether the record shows (1) an intro triad of `introRows` put up (evidence/
// intro-sequence.ts introShown: a showSigns of exactly a row's signs), (2) a claim card on the board: a `thinking` entry with
// a `claim` whose latest version is not removed or discarded (`removed`; the reading introHasClaim uses), and (3) a run
// STARTED, by the simulation's run lifecycle (a resume is not a new run), after the earliest first version of such a claim:
// "resulted in a run" read as a run started after the claim was pinned (docs/completion/031-V-rows.json, V-fire-triangle).
export function introTriadPinnedRun(
  entries: readonly EvidenceEntry[],
  introRows: readonly { readonly id: string; readonly signs: readonly string[] }[],
  lifecycle: SimRunLifecycle,
): boolean {
  if (introRows.length === 0 || introShown(entries, introRows).size === 0) return false;
  const pinned = new Map<string, number>();
  const removed = new Map<string, boolean>();
  for (const e of entries) {
    if (e.kind !== "thinking" || typeof e.claim !== "string") continue;
    if (!pinned.has(e.claim)) pinned.set(e.claim, e.seq);
    removed.set(e.claim, e.removed === true);
  }
  const pins = [...pinned].filter(([c]) => removed.get(c) !== true).map(([, seq]) => seq);
  if (pins.length === 0) return false;
  const pin = Math.min(...pins);
  const t = lifecycle.create();
  for (const e of entries) {
    if (e.kind !== "student-event" || (e as { frame?: unknown }).frame !== undefined) continue;
    if (t.observe(e.name, e.data, e.seq).kind === "started" && e.seq > pin) return true;
  }
  return false;
}

export interface ResourceReader {
  // The offers that fall due, and those withheld, at this entry (the record's newest; `entries` the record so far).
  observe(entry: EvidenceEntry, entries: readonly EvidenceEntry[]): { readonly due: ResourceDue[]; readonly withheld: ResourceWithheld[] };
}

const valueOf = (data: unknown, field = "value"): string | null => {
  const v = (data as Record<string, unknown> | null | undefined)?.[field];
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
  const lifecycle = opts.lifecycle ?? floodRunLifecycle;
  let run = lifecycle.create();
  // R2: the run transition at the entry being read (for `runCompleted`).
  let completedHere = false;
  // R2: a card that needs its pictures is never due without pictures=1.
  const usable = (o: ResourceOffer): boolean => !(o.kind === "card" && o.onlyWithPictures === true && opts.pictures !== true);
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
      const v = valueOf(entry.data, t.field);
      return t.values === undefined || (v !== null && t.values.includes(v));
    }
    if ("runCompleted" in t) return completedHere && (t.runCompleted.pages === undefined || t.runCompleted.pages.includes(page));
    if ("answer" in t) return isAnswer(entry) && t.answer.statements.includes(entry.statementId) && t.answer.responses.includes(entry.response);
    if ("stanceNoRunCanShow" in t) return isAnswer(entry) && (entry.response === "agree" || entry.response === "disagree") && !bearsOnRuns(entry.statementId);
    if ("posed" in t) return entry.kind === "statement" && entry.response === null && t.posed.includes(entry.statementId);
    const reads = isSeriesTimeCourse(entry) || (entry.kind === "student-event" && entry.name === "SimulationEnded");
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
        run = lifecycle.create();
        return { due: [], withheld: [] };
      }
      completedHere = entry.kind === "student-event" && run.observe(entry.name, entry.data, entry.seq).kind === "completed";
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
        if (offered.has(o.id) || pending.has(o.id) || hasArrived(o) || !usable(o)) continue;
        if (!o.triggers.some((t) => fires(t, entry, exposed))) continue;
        // Plan 031, unit V (V3): a card held until the intro triad, a pinned claim and a run after it: its trigger here is
        // not counted (a later one may be).
        if (o.kind === "card" && o.holdUntil === "intro-triad-pinned-run" && !introTriadPinnedRun(entries, opts.introRows ?? [], lifecycle)) continue;
        pending.set(o.id, entry.seq);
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

// Plan 019, unit R2: a row is read from the curriculum's wording table (then the common one, scaffold-words'
// `wordingRow`); absent, flood's, as before R2.
const rowOf = (id: string, table: WordingTable = FLOOD_SCAFFOLD_WORDS): ScaffoldWordRow => {
  try {
    return wordingRow(id, table);
  } catch {
    throw new Error(`resources: no wording row ${id}`);
  }
};
const line = (r: ScaffoldWordRow, text: string | undefined | null, search: string): ResourceLine | null => {
  const as = shownAs(r, search);
  return as === null || text === undefined || text === null ? null : { row: r.id, text, draft: as === "draft" };
};

// A card's title and text lines, or null when its title or any line may not be shown (a card is shown whole or not
// at all, TD5: "a feature whose wording is not approved is invisible, not half-shown").
// R2: a title row with no parts (W9-hazard, W9-impact: one string each) is its one string.
// Unit M1 (the owner's G2 mark 10a, 2026-12-07): `tray`, present only when the offer names a `trayRow`, is that row's
// one string, the tray item's short label (the larger view keeps the title); when it may not be shown, neither may the
// card.
export interface ResourceWords {
  readonly title: ResourceLine;
  readonly lines: readonly ResourceLine[];
  readonly tray?: ResourceLine;
}
const withTray = (o: { readonly trayRow?: string }, w: Omit<ResourceWords, "tray">, search: string, table: WordingTable): ResourceWords | null => {
  if (o.trayRow === undefined) return w;
  const r = rowOf(o.trayRow, table);
  const tray = line(r, r.text, search);
  return tray === null ? null : { ...w, tray };
};
export function cardLines(c: ResourceCard, search: string, table: WordingTable = FLOOD_SCAFFOLD_WORDS): ResourceWords | null {
  const t = rowOf(c.titleRow, table);
  const title = line(t, t.parts[0] ?? t.text, search);
  if (title === null) return null;
  const lines: ResourceLine[] = [];
  c.textRows.forEach((id, i) => {
    const r = rowOf(id, table);
    const l = i === 0 && id === c.titleRow ? line(r, r.parts[1], search) : line(r, r.text, search);
    if (l !== null) lines.push(l);
  });
  return lines.length === c.textRows.length ? withTray(c, { title, lines }, search, table) : null;
}

// The note's title and lines, or null when any may not be shown.
export function noteLines(n: ResourceNoteSpec, search: string, table: WordingTable = FLOOD_SCAFFOLD_WORDS): ResourceWords | null {
  const t = rowOf(n.titleRow, table);
  const title = line(t, t.text, search);
  if (title === null) return null;
  const lines = n.lineRows.map((id) => line(rowOf(id, table), rowOf(id, table).text, search));
  return lines.every((l) => l !== null) ? withTray(n, { title, lines: lines as ResourceLine[] }, search, table) : null;
}

// A dispute's signs on `page` for these siblings: each sign's statement words (an approved statement, never copied
// into the wording table), only when its W13 row may be shown; null when fewer than two signs can be held (a dispute
// needs a rival) or the first (the claim the dispute is about) cannot.
export function disputeSigns(
  d: ResourceDispute,
  page: string,
  siblings: readonly SiblingId[],
  search: string,
  table: WordingTable = FLOOD_SCAFFOLD_WORDS,
): { readonly signs: readonly { readonly sibling: SiblingId; readonly idea: string; readonly text: string; readonly row: string; readonly draft: boolean }[]; readonly spare: SiblingId | null } | null {
  const usable = d.signs.filter((s) => s.pages === undefined || s.pages.includes(page));
  const shown = usable.flatMap((s) => {
    const as = shownAs(rowOf(s.row, table), search);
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
  // Plan 019, unit A7: decided by members (the curriculum's `resources` and the simulation's facts, which the triggers
  // are read with), not by the key. The refusal keeps its words, which name flood (resources.test.ts pins them).
  const curriculum = curriculumFor(ctx.sim);
  const table = curriculum?.resources as readonly ResourceOffer[] | undefined;
  const adapter = resolveSim(ctx.sim);
  // R2: the facts member only where the table's triggers read facts; the run lifecycle always (a run's end).
  const readsFacts = (table ?? []).some((o) => o.triggers.some((t) => "exposed" in t || "stanceNoRunCanShow" in t));
  if (table === undefined || adapter?.runLifecycle === undefined || (readsFacts && adapter.facts === undefined)) {
    const reason = `resources=1 is refused: it is flood's switch, and the simulation is "${ctx.sim.key}"`;
    ctx.debug.resourcesRefused = reason;
    console.warn(reason);
    return null;
  }
  const pictures = picturesOn(search);
  const wording: WordingTable = curriculum?.wording ?? null;
  const readerOpts: ResourceReaderOptions = {
    ...(opts.exposedOf ? { exposedOf: opts.exposedOf } : {}),
    ...(opts.bearsOnRuns ? { bearsOnRuns: opts.bearsOnRuns } : {}),
    lifecycle: adapter.runLifecycle,
    pictures,
    // Plan 031, unit V (V3): the intro rows a card's `holdUntil` reads.
    ...(curriculum?.introTriads ? { introRows: curriculum.introTriads } : {}),
  };
  const siblings = opts.siblings ?? [];
  const dispatch = opts.dispatch ?? null;
  const log: ResourceLogLine[] = [];
  // RC2: the cards and the note already arrived for this student, read from the record; added to as they arrive.
  const arrived = new Set<string>(resourcesArrived(record.entries(), table, readerOpts));
  const reader = createResourceReader(page, table, { ...readerOpts, once: "student", arrived: () => arrived });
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
  const offerOf = (id: string): ResourceOffer => table.find((o) => o.id === id)!;
  const textOf = (l: ResourceLine): string => (l.draft ? `${l.text} [draft]` : l.text);
  const wordsOf = (o: ResourceOffer) => (o.kind === "card" ? cardLines(o, search, wording) : o.kind === "note" ? noteLines(o, search, wording) : null);
  const noteSpec = table.find((o): o is ResourceNoteSpec => o.kind === "note")!;

  // ---- R2: the pictures (pictures=1 only). Each element is removed if its file does not load, so a missing file
  // leaves the card's words alone and says nothing. AM1: a note's pictures too.
  const mediaOf = (o: ResourceCard | ResourceNoteSpec): readonly ResourceMedia[] => (pictures ? (o.media ?? []) : []);
  // AM1: a picture's alt text, from its `alt` row (the curriculum's wording, the common table, then the curriculum's
  // context wording), as the wording rules allow; a reused row is an approved-reuse whose place is not confirmed.
  const contextRows = curriculum?.context?.wording ?? [];
  const altOf = (m: ResourceMedia): ResourceLine | null => {
    if (m.alt === undefined) return null;
    const id = m.alt.row;
    const found = contextRows.find((r) => r.id === id && !(wording ?? []).some((w) => w.id === id)) ?? rowOf(id, wording);
    const row: ScaffoldWordRow = m.alt.reuse ? { ...found, status: "approved-reuse", placeConfirmed: false } : found;
    const as = shownAs(row, search);
    return as === null || row.text === null ? null : { text: row.text, row: row.id, draft: as === "draft" };
  };
  const mediaEl = (m: ResourceMedia, thumb: boolean): HTMLElement => {
    const el = m.kind === "video" ? document.createElement("video") : document.createElement("img");
    el.dataset.ref = m.ref;
    el.dataset.licence = m.licence;
    if (m.internalTestOnly) el.dataset.internalTestOnly = "";
    const drop = (): void => {
      const box = el.parentElement;
      el.remove();
      if (box !== null && box.dataset.testid === "resource-view-media" && box.childElementCount === 0) box.remove();
    };
    el.addEventListener("error", drop);
    if (el instanceof HTMLVideoElement) {
      el.controls = true;
      el.preload = "metadata";
      el.muted = true;
      el.playsInline = true;
      el.className = "resource-view-video";
      el.dataset.testid = "resource-view-video";
      // A <video>'s own error event does not fire for a failed source in every browser; its source's does.
      const src = document.createElement("source");
      src.src = `${RESOURCE_MEDIA_BASE}${m.src}`;
      src.addEventListener("error", drop);
      el.appendChild(src);
    } else {
      // AM1: the alt row's words where they may be shown (a draft marked as the page marks drafts); else "".
      const alt = thumb ? null : altOf(m);
      el.alt = alt === null ? "" : textOf(alt);
      if (alt !== null) el.dataset.row = alt.row;
      if (alt?.draft) el.dataset.wording = "draft";
      el.decoding = "async";
      // Hidden until its file has loaded (index.html), so a slow or missing file never shows an empty box.
      el.addEventListener("load", () => {
        el.dataset.loaded = "";
      });
      el.className = thumb ? "tray-thumb" : "resource-view-picture";
      el.dataset.testid = thumb ? "resource-thumb" : "resource-view-picture";
      el.src = `${RESOURCE_MEDIA_BASE}${m.src}`;
    }
    return el;
  };

  // ---- The tray.
  let tray: HTMLElement | null = null;
  const ensureTray = (): HTMLElement => {
    if (tray !== null) return tray;
    tray = document.createElement("aside");
    tray.className = "surface-tray";
    tray.dataset.testid = "resource-tray";
    // R2: the note's tray name (flood's "flood", wildfire's "wildfire"; index.html lays out each).
    ctx.surface.root.dataset.tray = noteSpec.tray ?? "flood";
    ctx.surface.root.appendChild(tray);
    return tray;
  };
  // Unit M1: `title` is the tray item's words: the offer's short label (`words.tray`) when it names one, else its title.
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
    // No thumbnail in the tray (the owner, 2026-12-11, verbatim: "the About this model cards should only show the image
    // when opened -- otherwise they should be the same text chip as before so they're not distracting"; plan 019, the
    // owner's answer on AM2). A tray item is its words only, for a card and for the note; the pictures are in the opened
    // view. Was (R2, AM1): a card's first picture as a thumbnail after its title.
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
    // AM1: "note" or "card"; index.html sizes the note's view smaller.
    d.dataset.kind = o.kind;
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
    // R2: the pictures (pictures=1 only). AM1: a note's come after its title, before its lines; a card's after its words.
    const shown = mediaOf(o);
    const box = shown.length > 0 ? document.createElement("div") : null;
    if (box !== null) {
      box.className = "resource-view-media";
      box.dataset.testid = "resource-view-media";
      for (const m of shown) box.appendChild(mediaEl(m, false));
      if (o.kind === "note") body.appendChild(box);
    }
    for (const l of words.lines) {
      const p = document.createElement("p");
      p.textContent = textOf(l);
      p.dataset.row = l.row;
      if (l.draft) p.dataset.wording = "draft";
      body.appendChild(p);
    }
    // R2: the card's pictures after its words (pictures=1 only).
    if (box !== null && o.kind === "card") body.appendChild(box);
    d.appendChild(body);
    // A click outside the body is on the dialog itself (its backdrop): close. Escape closes it natively.
    d.addEventListener("click", (ev) => {
      if (ev.target === d) closeView();
    });
    d.addEventListener("close", () => {
      if (view !== null && view.el === d) closeView();
    });
    // RC2: a modal over the page, centred (RC1's was a 560 px dialog over the simulation), its text at a reading size
    // (index.html). AM2 (the owner: "Cards can shrink to their content."): sized by its content, at most 600 px wide (880
    // with pictures); was RC2's 80% of the viewport's width and height.
    ctx.surface.root.appendChild(d);
    view = { el: d, offer: o.id, opener };
    opener.setAttribute("aria-expanded", "true");
    if (typeof d.showModal === "function") d.showModal();
    else d.setAttribute("open", "");
    t.focus();
  };

  // ---- The note: in the tray from the start, when its words may be shown.
  const noteWords = noteLines(noteSpec, search, wording);
  let note: HTMLElement | null = null;
  if (noteWords !== null) {
    note = trayItem("resource-note", noteSpec, noteWords.tray ?? noteWords.title);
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
    const o = table.find((x) => x.id === id);
    if (o === undefined || o.kind !== "card") continue;
    const words = cardLines(o, search, wording);
    if (words === null) continue;
    const el = trayItem("resource-card", o, words.tray ?? words.title);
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
      const words = cardLines(o, search, wording);
      if (words === null || cards.has(id)) return false;
      el = trayItem("resource-card", o, words.tray ?? words.title);
      // Newest first, under the note.
      placeCard(el);
      cards.set(id, el);
      // Unit M1: a short tray label's row is listed last (absent for every offer without one, so their logs are as before).
      rows = [words.title.row, ...words.lines.map((l) => l.row), ...(words.tray ? [words.tray.row] : [])];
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
    const held = disputeSigns(d, page, siblings, search, wording);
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
    due: () => resourcesDue(record.entries(), page, table, readerOpts),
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
