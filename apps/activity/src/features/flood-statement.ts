// Plan 010, unit C13: plan 007's statement card on flood pages, behind the
// page switch `statements=1` (off by default, in the style of `tour=1`,
// `inspect=1` and `certainty=1`). Without the switch nothing of this exists:
// no element, no debug entry, no CSS hook (main.ts calls `mountFloodStatement`,
// which returns at once). Full reasons in docs/completion/C13.md.
//
//  - The card is T3's card (features/statement.ts `createStatementCard`), its
//    reviewed strings unchanged, given flood's approved table
//    (FLOOD_STATEMENTS, packages/contracts/src/statements/flood.ts, unit C12)
//    and flood's completed runs for its picker.
//  - Where it sits: flood has no thinking box, so the page's thinking region
//    (the left column, `surface.thinking`, empty and hidden on flood until
//    now) holds the card alone. With the switch on, the left column widens as
//    it does under `engine=causal` and `opening=beside` (index.html,
//    `.surface[data-statements="flood"]`), from page load, so the simulation
//    is not resized when a card appears mid-session. The card is in our
//    page's column and never over the simulation frame.
//  - Completed runs: those flood's EXISTING run lifecycle recognises in the
//    record (sims/flooding-model/run-lifecycle.ts, plan 004 unit S5), through
//    the generic `deriveRunCores` (evidence/runs.ts), as the inspector's Runs
//    tab already lists them on flood pages. No new run derivation, no facts.
//    Numbered as the record numbers runs, so the reporting extractor
//    (sims/flooding-model/reporting/extractor.ts) reads the same run numbers.
//  - Who poses: nothing of ours decides when. Flood has no engine and no
//    policy row; a statement is posed only through the debug handle
//    (`window.__hazbot.statement.pose(id)`), as T3's spec posed on wildfire
//    before T5. WHEN a statement is posed on flood is undecided and is the
//    owner's. Plan 014, unit P1: or by the flood chooser (features/engine.ts
//    mountFloodChooser, behind `claims=1` with `model=recorded:<name>`), which
//    carries out a recorded file's `pose:flood-card` pick through `pose(id,
//    supportSeq)`, within the same rules; its file's triggers decide when.
//  - The page's own rules, which plan 007 put in the policy row but which are
//    about the page, not the engine, are checked at posing
//    (`floodPoseProblem`): the id is an approved flood statement; it is a
//    statement of THIS page (its `pages`); no run is in progress; and
//    (amendment 11) a run has been completed in the record, unless the
//    opening switch of amendment 19 (`opening=modal|beside`, unit C11) is on.
//  - The idea state: `ideaState` (engine/state/ideas.ts, unit T4) over this
//    page's entries with the flood table. Flood has no learner state (that
//    needs facts, which flood does not derive), so `ideas` is offered alone on
//    the debug handle; no `shown-by` items (they come from facts).
//  - Plan 018, unit I2 (docs/completion/018-I2.md): with `ask=1` as well, the card gets the evidence request's two
//    new choices and "Why?" after every answer (statement.ts `evidenceChoices`, `askWhy`), every new string through
//    `scaffoldWords` (drawn only when approved or with `drafts=1`); a statement no Flood Explorer run can bear on
//    (`floodBearsOnRuns`: no claim record, or its reveal cannot-show) gets no picker (M3, D6). D6's link to the
//    "about this model" note is not drawn: the note is unit P4's, and neither its wording row nor its target exists
//    yet. Without `ask=1` the flood card is exactly as before.
//  - Plan 018, unit I4 (docs/completion/018-I4.md; design section 5, "Bringing a claim back"): with `revisit=1` as
//    well, `revisit(id, runRef, supportSeq)` brings a claim back beside a later run: the card (statement.ts
//    `poseRevisit`) shows the student's earlier stance beside the new run (W3, drawn only when its words may be
//    shown), then the card's own answers, evidence request and "Why?" (with `ask=1`). It poses only when the page's
//    posing rules allow (`floodPoseProblem`, with D8's strict reading: a run that is open is no bar while it is paused
//    and the pause's read is past the flood's peak, condition A) AND the record holds the basis
//    (claims/stances.ts `revisitBasis`: a stance on the claim, then a seen-enough moment for it on this page) AND
//    `runRef` is the start seq of that moment's run. So every revisit posing yields a link in `deriveRevisits`. In this
//    unit a revisit is posed only through the debug handle (`window.__hazbot.statement.revisit(id, runRef)`); plan
//    018's S2 wires the flood external. Hazbot does nothing: a ring on the card is not possible, because `pulse` takes
//    only a simulation anchor and the card is on our own surface (no action type or target kind is added). Without
//    `revisit=1` nothing of this exists (no handle key, no method).
//  - Plan 018, unit S2 (docs/completion/018-S2.md): `pose` and `whyNot` take an optional `extra.pausedPastPeak` (D8's
//    strict reading, as `revisit` already uses it), set only by the flood situations table's cards (features/engine.ts
//    mountFloodChooser with situations=1). Absent, the page's posing rules are exactly as before; the debug handle
//    passes none.
//  - Plan 018, unit SC1, G1-6 (the owner: "yes"; docs/completion/018-SC1.md): with `situations=1` on the page, a card
//    asked for with `extra.pausedPastPeak` (the situations' cards and triads, and a revisit) while the open run is
//    paused past the peak is not refused by amendment 11 (`FloodPoseRules.pauseLiftsFirstRun`). Without
//    `situations=1`, or without the allowance (the debug handle, a recorded proposal, a sibling's posing), amendment 11
//    stands as above.
//  - Plan 018, unit FS1 (docs/completion/018-FS1.md; plan 018 "Amendment 2026-12-06", FS1): with `signs=1` AND a
//    family on the page (`family=`, at least one sibling), every flood statement the page poses (the debug handle, a
//    recorded proposal, the situations table) is posed by a sibling holding a sign, exactly as wildfire's family path
//    poses (statement-family.ts `createFamilyPoser`, given flood's table, `FLOOD_SIGN_WORDINGS` and `floodRunOpen`):
//    `familyEnter`, then `showSigns` with one sign through the page's dispatcher (source `rules`), then the posing
//    with `presenter: "sibling"`; the card opens when the student picks the sign. The page's posing rules are checked
//    first (`floodPoseProblem`, with no D8 pause allowance: nothing is posed while a run is open) and the run is
//    checked again once the sibling has entered. `bySibling` is the path; the debug handle's `pose(id)` then returns
//    a promise of the posing (as wildfire's `poseByFamily`), and `poseByFamily` is the same function. A brought-back
//    claim (`revisit`, unit I4) stays on the page's card. Without `signs=1`, or without a family, nothing of this
//    exists and the page is exactly as before. **A test switch only** (the owner, 2026-12-06: "right now, we only
//    offer sibling signs for triad disputes -- later soon we will offer a different single-sibling 'debate me'
//    option, but not yet"): one-sign posing on flood is never to become default-on; the product's family mode for
//    statements is the triad (unit FT1).
//  - Plan 018, unit FT1 (docs/completion/018-FT1.md): with `triads=1` AND a family, `window.__hazbot.triads.pose(id)`
//    puts a flood triad (contracts FLOOD_TRIADS) on the stage through statement-family.ts `createTriadPoser`, with
//    the card's own posing rule for each statement (`floodPoseProblem`, no D8 pause allowance) and flood's run
//    lifecycle; a pick opens this card. Only the debug handle until FT2. Without `triads=1`, nothing of it exists.
//  - Plan 018, unit FT2 (docs/completion/018-FT2.md): with `triads=1` and a family, the triad poser and this card take
//    the table FLOOD_TRIAD_STATEMENTS (the approved statements, then the triad bank's approved proposals PROP-F-O1, O2,
//    O3 and PROP-F-R1, the owner's answer 4 of 2026-12-06; the opinion answer on the three opinions); the page rule is
//    the owner's answer 1: the TARGET by `floodPoseProblem` (this page), every other sign by
//    `floodTriadSignProblem` (the same rules without the page: a rival's card opens here through the triad only).
//    `triads` (the poser) is handed to the flood chooser (features/engine.ts) for the situations' R-triad. The debug
//    handle `pose(id)` and `whyNot(id)` keep FLOOD_STATEMENTS: a proposal is posed only through a triad.
//  - Plan 016, unit L6c (b) (the owner, 2026-12-07: evidence pointing to a saved item; a short draft label for Lab runs;
//    docs/completion/016-L6d.md): on a page with a companion simulation (main.ts passes `companions` only with
//    companion=), the picker lists flood's completed runs exactly as before, then one choice per saved, completed run
//    of each companion (`companionItemChoices`), labelled by that simulation's member (`card.choiceLabel`: the Lab's
//    draft row W-CH-lab-run) and cited as `{kind: "item", item}`. A companion whose label may not be shown (a draft
//    without drafts=1) offers nothing. Without a companion the picker is flood's, unchanged.
//  - Plan 025, unit RP7 (plan 025 section 6, K4, K13): on a curriculum that asks for it
//    (the curriculum object's own property `statementAcceptsStopPoint`, read by `stopPointOf`; a member flag: Evolution
//    Readiness; the contracts `Curriculum` type is not changed), the open run's STOP POINT
//    (the run as far as the student's latest Stop of it) stands where amendment 11 asks for a completed run
//    (`firstRunRefusesBy`), and the picker offers it through the existing `unfinishedRun` option as one choice cited
//    `{kind: "runPoint", startedSeq, atSeq}` (`memberStopPointRun`). Old behaviour, kept for every curriculum without
//    the flag (flood, the Lab face): amendment 11 is met only by a completed run, and a member curriculum's picker
//    offers its completed runs only.
import { FLOOD_CLAIM_MAP, FLOOD_STATEMENTS, FLOOD_TRIAD_STATEMENTS, INTRO_STATEMENTS, type ClaimMap, type Curriculum, type EvidenceEntry, type SimRunLifecycle, type SimRunPhases } from "@hazbot/contracts";
import { deriveRunCores, shownCitedNumbers, startedRunNumbers } from "../evidence/runs";
import { setupsOf, setupView } from "../evidence/frames";
import { shelf } from "../evidence/saved";
import { runLifecycleOf, runRecordOf, type RunsSim } from "./run-record";
import type { EvidenceRecord } from "../evidence/record";
import { upgradeEntry } from "../evidence/upgrade";
import { ideaState, type Ideas } from "../engine/state/ideas";
import { floodRunData } from "../sims/flooding-model/run-data";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { floodPausedPastPeak } from "../sims/flooding-model/paused-past-peak";
import { floodRunOpen } from "../sims/flooding-model/run-open";
import { deriveRevisits, revisitBasis, type RevisitLink } from "../sims/flooding-model/facts/snapshot";
import type { FeatureContext } from "../main";
import { openingForm } from "./opening";
import { draftMembersRefusal, scaffoldWording, unfinishedRunLabel, type UnfinishedRunKind } from "./scaffold-words";
import { certaintyOn, type CardView, type RevisitView, type RunChoice, type StatementCard, type StatementFamily } from "./statement";
import { createFamilyPoser, createIntroTriadPoser, createTriadPoser, triadsDebug, triadsOn, type FamilyPosing, type IntroTriadPoser, type TriadPoser } from "./statement-family";
// Plan 030, unit U8: the intro switch.
import { introOn } from "../evidence/intro-sequence";
import { runLabel } from "./thinking";
import { bearsOnRunsIn, mountStatementCard, revisitProblem, revisitsOf, revisitViewOf, statementCurriculum, type RevisitRules } from "./statement-mount";
import { curriculumOf, resolveSim } from "../curricula/index";
import { triadBankOf } from "../curricula/hosted-triads";
import { engineFreeFacts } from "../curricula/parts";
import { onPage } from "../curricula/open-pages";
import type { OpenView } from "./open-statements";

// ---- Pure ---------------------------------------------------------------------------------

export const FLOOD_STATEMENTS_PARAM = "statements";
export const floodStatementsOn = (search: string): boolean => new URLSearchParams(search).get(FLOOD_STATEMENTS_PARAM) === "1";

// Plan 018, unit FS1: sibling signs on flood (TD4: one switch per feature, off by default; it needs `family=`).
// Plan 020, unit PA2 (fix 5; the owner, 2026-12-08: "And do 5's suggestions."; the path audit, section 8: `signs=1`
// "retire candidate ... superseded by `triads=1` (FT2)"): RETIRED. The switch is an inert no-op: `floodSignsOn` is
// false for every URL, so the sibling-sign path (FS1: `bySibling`, `signPoseable`, pose:sibling-sign) is never
// mounted. Its code is left in place, unreached, for a later removal; a URL that still names `signs=1` gets a stated
// note on `window.__hazbot.signsRefused`. Was: `new URLSearchParams(search).get(FLOOD_SIGNS_PARAM) === "1"`.
export const FLOOD_SIGNS_PARAM = "signs";
export const FLOOD_SIGNS_RETIRED = "signs=1 is retired (plan 020 PA2): the sibling sign is superseded by triads=1; the switch does nothing";
export const floodSignsOn = (_search: string): boolean => false;
// Whether the URL still names the retired switch (for the note only).
export const floodSignsNamed = (search: string): boolean => new URLSearchParams(search).get(FLOOD_SIGNS_PARAM) === "1";

// Plan 018, unit I2: the card's evidence request and "Why?" (TD4: one switch per feature, off by default).
export const FLOOD_ASK_PARAM = "ask";
export const floodAskOn = (search: string): boolean => new URLSearchParams(search).get(FLOOD_ASK_PARAM) === "1";

// Plan 018, unit I2 (M3, as amended 2026-12-05 (H1); D6): whether a Flood Explorer run can bear on the statement: it
// has a claim record whose reveal (its counterpart's, for a misconception that points at one) is not cannot-show.
export function floodBearsOnRuns(statementId: string): boolean {
  const byId = new Map(FLOOD_CLAIM_MAP.claims.map((c) => [c.id, c]));
  const rec = byId.get(statementId);
  if (!rec) return false;
  const reveal = rec.reveal.kind === "see-counterpart" ? byId.get(rec.reveal.counterpart)?.reveal : rec.reveal;
  return reveal !== undefined && reveal.kind !== "cannot-show";
}

// Plan 019, unit G2d: the card's "can a run bear on it" rule for a curriculum: over its claims map (the common rule,
// statement-mount.ts `bearsOnRunsIn`); a curriculum with no claims map, flood's map (`floodBearsOnRuns`), as before.
export function bearsOnRunsOf(curriculum: { readonly claims?: { readonly map: Pick<ClaimMap, "claims"> } | undefined }): (statementId: string) => boolean {
  const map = curriculum.claims?.map;
  return map === undefined || map === FLOOD_CLAIM_MAP ? floodBearsOnRuns : bearsOnRunsIn(map);
}

// The set-up of a run as the picker describes it: the inspector's own lines
// for flood (run-data.ts `format`), the set-up part only.
const SETUP_LINES = new Set(["rain", "storm", "starting water level", "time period", "levees at start"]);

// A run's set-up line, from its record (the inspector's lines, the set-up part only).
const setupLine = (run: Parameters<typeof floodRunData.format>[0]): string =>
  floodRunData
    .format(run)
    .filter((l) => SETUP_LINES.has(l.label))
    .map((l) => `${l.label} ${l.value}`)
    .join(", ");

// The completed flood runs in the record, as the card's picker offers them.
// Plan 020, unit PA4 ("3) number every started"): each label shows the run's STARTED number (evidence/runs.ts
// `startedRunNumbers`), so a cut run never shares a number with a completed one; `run` stays the record's number.
export function floodRunChoices(entries: readonly EvidenceEntry[]): RunChoice[] {
  const started = startedRunNumbers(entries, floodRunLifecycle);
  return deriveRunCores(entries, floodRunLifecycle).map(({ core, start, end }) => {
    const run = floodRunData.record(core, floodRunData.readSetup(start.data), floodRunData.readOutcome(end.data));
    const number = started.get(core.startedSeq) ?? core.run;
    return { run: core.run, label: runLabel(number), description: setupLine(run), number };
  });
}

// ---- Plan 020, unit PA4: the unfinished run that raised a card ------------------------------------------------------
// The owner's answer of 2026-12-08 ("1) agree", on the PA0 path audit's browser finding 1: "No run has finished yet, so
// there is no run to point to" on a card posed at a pause past the peak), read with plan 018 D2 (approved): the picker
// offers the paused or cut run that raised the card, labelled unfinished, cited as `runPoint` (contracts engine.ts).
// The run that raised the card is the run of the page's own simulation OPEN when the card was posed: the posing rules
// let a card come while a run is open only when it is paused past the peak (D8, `floodPoseProblem`), so that run is
// the paused one. Then, read over the whole record:
//  - it later completed: null (it is offered as a completed run, by its number, as before);
//  - it is still open (paused, or running again): "stopped" (W15-stopped), at the latest pause before the posing;
//  - it was cut (Restart, Reload, the top bar's reload, a load of the page): "ended early" (W15-ended-early), at the
//    entry that ended it; the day is that entry's `outcome.timeInDays`, or, when it carries none (a load), the pause's.
// No run open at the posing, or no pause of it before the posing (the debug handle can pose while a run is running):
// null. `n` is the run's STARTED number (the owner's "3) number every started"; evidence/runs.ts
// `startedRunNumbers`): the runs started before it, plus one. So a paused run that then completes keeps its number, and
// a cut run never shares one with a completed run. `length` is the run's `simulationLength`; the day is given to one decimal place;
// `setup` is the completed runs' set-up line. The words are the approved rows W15-stopped and W15-ended-early, through
// the page's curriculum (scaffold-words.ts `unfinishedRunLabel`); when they may not be shown, null. Entries of a
// companion's frame are not read.
export function floodUnfinishedRun(search: string, curriculum: Pick<Curriculum, "wording" | "wordingVariants">): (entries: readonly EvidenceEntry[], posedSeq: number) => RunChoice | null {
  return (entries, posedSeq) => {
    const tracker = floodRunLifecycle.create();
    let started = 0;
    let n = 0;
    let open: number | null = null;
    let start: Extract<EvidenceEntry, { kind: "student-event" }> | null = null;
    let stop: Extract<EvidenceEntry, { kind: "student-event" }> | null = null;
    let end: EvidenceEntry | null = null;
    for (const e of entries) {
      if (e.kind === "session") {
        const t = tracker.observeSession?.(e.seq);
        if (open === null || t?.kind !== "abandoned" || t.startedSeq !== open) continue;
        if (e.seq < posedSeq) {
          open = null;
          start = null;
          stop = null;
          continue;
        }
        end = e;
        break;
      }
      if (e.kind !== "student-event" || e.frame !== undefined) continue;
      const t = tracker.observe(e.name, e.data, e.seq);
      if (e.seq < posedSeq) {
        if (t.kind === "started") {
          open = t.startedSeq;
          start = e;
          stop = null;
          started++;
          n = started;
        }
        if ((t.kind === "completed" || t.kind === "abandoned") && t.startedSeq === open) {
          open = null;
          start = null;
          stop = null;
        }
        if (open !== null && e.name === "SimulationStopped") stop = e;
        continue;
      }
      if (open === null) return null;
      if (t.kind === "completed" && t.startedSeq === open) return null;
      if (t.kind === "abandoned" && t.startedSeq === open) {
        end = e;
        break;
      }
    }
    if (open === null || start === null || stop === null) return null;
    const setup = floodRunData.readSetup(start.data);
    const stopDay = floodRunData.readOutcome(stop.data).timeInDays;
    const endDay = end !== null && end.kind === "student-event" ? floodRunData.readOutcome(end.data).timeInDays : null;
    const kind: UnfinishedRunKind = end === null ? "stopped" : "ended-early";
    const at = kind === "stopped" ? stopDay : (endDay ?? stopDay);
    if (at === null || setup.simulationLength === null) return null;
    const record = floodRunData.record({ run: n, rung: start.rung, startedSeq: start.seq, endedSeq: (end ?? stop).seq, supports: [] }, setup, floodRunData.readOutcome(null));
    // The day to one decimal place (the record's `timeInDays` is a fraction of a day: 101 hours is 4.2083...).
    const w = unfinishedRunLabel(kind, { n, at: Math.round(at * 10) / 10, length: setup.simulationLength, setup: setupLine(record) }, search, curriculum);
    if (w === null) return null;
    return { run: n, number: n, label: w.draft ? `${w.text} [draft]` : w.text, description: "", point: { startedSeq: start.seq, atSeq: (end ?? stop).seq } };
  };
}

// Plan 016, unit L6c (b): a companion simulation on the page, as the picker reads it: its key (the `frame` its entries
// carry) and its adapter (run lifecycle and saved-runs member).
export interface CompanionSim {
  readonly sim: string;
  readonly adapter: RunsSim;
  // Plan 019, unit G4: the companion's pages the host page shows (the setups of `companion=<sim>:<page>`), when known.
  readonly pages?: readonly string[];
}

// ---- Plan 019, unit G4 (the owner's P3 (b), 2026-12-08: "P3 - b") --------------------------------------------------
// Hosted statements: on a page that hosts companions (the open flood page with companion=lab:…), the statements the
// card may pose through a companion. The rule, read from data only:
//  - for each companion simulation the page shows, its curriculum's statements (K2; the Lab face's, whose `pages` are
//    the Lab pages its reveal entry offers in full);
//  - each row on one of the companion pages the host shows (companion=lab:a2p5 -> a2p5);
//  - and placed on NO page by the host's own table (flood's `pages` empty: the Flood Explorer cannot test it).
// So with companion=lab:a2p5 the open page may pose ST-F-043 and ST-F-044 (the two statements P3 is about), and with
// lab:a3p2 nothing (ST-F-035 is a flood statement of a3p4, whose placement on the open page stays the host's rule:
// open-statements=1, unchanged). Rejected: giving ST-F-043/044 the flood page "open" (it would pose them without the
// Lab tab, and change flood's statement table); every companion statement (it would widen ST-F-010/034/035's posing
// on the open page beyond P3).
// The posing rules for a hosted statement are the card's, read over the companion's runs on the statement's pages:
// refused while a run of the host, or of that companion's setup of one of those pages, is open; by amendment 11,
// refused until a run of such a setup has completed (a Lab span closes completed at Reset, run-lifecycle.ts). A
// companion entry with no known setup (a record written without the tab row) counts for every page.
export interface HostedStatement {
  readonly companion: CompanionSim;
  // The companion pages the statement is on that the host shows.
  readonly pages: readonly string[];
}
export function hostedStatementSims(
  hostTable: readonly { readonly id: string; readonly pages: readonly string[] }[],
  companions: readonly CompanionSim[] | undefined,
  curriculumOfSim: (sim: string) => { readonly statements?: { readonly table: readonly { readonly id: string; readonly pages: readonly string[] }[] } } | null,
): ReadonlyMap<string, HostedStatement> {
  const out = new Map<string, HostedStatement>();
  for (const c of companions ?? []) {
    const shown = c.pages ?? [];
    const table = curriculumOfSim(c.sim)?.statements?.table ?? [];
    for (const row of table) {
      const pages = row.pages.filter((p) => shown.includes(p));
      if (out.has(row.id) || pages.length === 0) continue;
      const host = hostTable.find((s) => s.id === row.id);
      if (host !== undefined && host.pages.length === 0) out.set(row.id, { companion: c, pages });
    }
  }
  return out;
}

// Plan 019, unit G4: a companion's runs in the record, over each of its setups' own views (as companionItemChoices
// reads them): whether one is open now, and how many have completed.
export function companionRunState(entries: readonly EvidenceEntry[], c: CompanionSim, pages?: readonly string[]): { readonly open: boolean; readonly completed: number } {
  const lifecycle = runLifecycleOf(c.adapter);
  if (!lifecycle) return { open: false, completed: 0 };
  const setups = setupsOf(entries);
  const order: (string | null)[] = [];
  for (const e of entries) {
    if (e.kind === "student-event" && e.frame === c.sim) {
      const s = setups.get(e.seq) ?? null;
      if (!order.includes(s)) order.push(s);
    }
  }
  let open = false;
  let completed = 0;
  for (const setup of order) {
    // A setup is the tab id `<sim>:<page>` (evidence/frames.ts); null when the record names none.
    if (pages !== undefined && setup !== null && !pages.some((p) => setup === `${c.sim}:${p}`)) continue;
    const view = setupView(entries, c.sim, setup);
    completed += deriveRunCores(view, lifecycle).length;
    const tracker = lifecycle.create();
    for (const e of view) {
      if (e.kind === "session") tracker.observeSession?.(e.seq);
      if (e.kind === "student-event") tracker.observe(e.name, e.data, e.seq);
    }
    if (tracker.openSeq !== null) open = true;
  }
  return { open, completed };
}

// What `floodPoseProblem` needs to pose a hosted statement: the ids and their companion, and the record as it is
// (companion entries carry their frame).
export interface HostedRules {
  readonly sims: ReadonlyMap<string, HostedStatement>;
  readonly raw: () => readonly EvidenceEntry[];
}

// Plan 016, unit L6c (b): one choice per saved item of a companion that is a run completed in that companion's view of
// the record, in each companion's order, then by the run's ordinal there. The label is the member's `choiceLabel` of
// that ordinal; no description (OL7: a set-up line would be new words). A companion with no lifecycle, no member, no
// `choiceLabel`, or a label that may not be shown, offers nothing.
export function companionItemChoices(entries: readonly EvidenceEntry[], companions: readonly CompanionSim[]): RunChoice[] {
  const out: RunChoice[] = [];
  const onShelf = shelf(entries);
  for (const c of companions) {
    const label = runRecordOf(c.adapter)?.card.choiceLabel;
    const lifecycle = runLifecycleOf(c.adapter);
    if (!label || !lifecycle) continue;
    // Plan 019, unit G2b: each setup of the companion (evidence/frames.ts `setupsOf`) in the order first seen, its runs
    // over its own view, so two setups never share a span.
    const setups = setupsOf(entries);
    const order: (string | null)[] = [];
    for (const e of entries) {
      if ((e.kind === "student-event" || e.kind === "saved") && e.frame === c.sim) {
        const s = setups.get(e.seq) ?? null;
        if (!order.includes(s)) order.push(s);
      }
    }
    for (const setup of order) {
      const runs = deriveRunCores(setupView(entries, c.sim, setup), lifecycle);
      for (const { core } of runs) {
        const saved = onShelf.find((e) => e.frame === c.sim && e.itemKind === "run" && e.startedSeq === core.startedSeq);
        if (!saved) continue;
        const words = label(core.run);
        if (words === null) continue;
        out.push({ run: core.run, label: words, description: "", item: saved.item });
      }
    }
  }
  return out;
}

// Plan 016, unit L6c (b): flood's choices, then the companions' saved runs; without companions, `base` itself.
export function withCompanionChoices(base: (entries: readonly EvidenceEntry[]) => RunChoice[], companions: readonly CompanionSim[] | undefined): (entries: readonly EvidenceEntry[]) => RunChoice[] {
  if (!companions || companions.length === 0) return base;
  return (entries) => [...base(entries), ...companionItemChoices(entries, companions)];
}

// Whether a flood run is open now: sims/flooding-model/run-open.ts (moved there unchanged by plan 019 A6, re-exported).
export { floodRunOpen };

// Plan 018, unit I4: bringing a claim back (TD4: one switch per feature, off by default).
export const FLOOD_REVISIT_PARAM = "revisit";
export const floodRevisitOn = (search: string): boolean => new URLSearchParams(search).get(FLOOD_REVISIT_PARAM) === "1";

// Plan 018, D8 (strict reading): sims/flooding-model/paused-past-peak.ts (moved there by unit SC1, unchanged).
export { floodPausedPastPeak };

// Plan 018, unit S2's switch (features/engine.ts FLOOD_SITUATIONS_PARAM, which re-exports these): the situations table
// as the flood chooser's source. Defined here so the card's rules can read it (features/engine.ts imports this module).
export const FLOOD_SITUATIONS_PARAM = "situations";
export const floodSituationsOn = (search: string): boolean => new URLSearchParams(search).get(FLOOD_SITUATIONS_PARAM) === "1";

export interface FloodPoseRules {
  // Amendment 19: with the opening switch on, amendment 11 does not apply.
  // Plan 028, unit OG: the switch is the URL's `opening=modal|beside` only; the opening shown by default (no switch,
  // features/opening.ts `byDefault`) does not lift amendment 11, so posing is exactly as before that unit.
  readonly beforeFirstRun: boolean;
  // Plan 018, D8 (strict reading): an open run paused past the peak does not hold the card. Absent or false, any open
  // run holds it, as before. Only a revisit (unit I4) sets it today.
  readonly pausedPastPeak?: boolean;
  // Plan 018, unit SC1, G1-6 (the owner: "yes", the recommendation of docs/completion/018-G1.md item 6): with
  // `situations=1` on the page, D8's strict reading lifts amendment 11 too: a card asked for with `pausedPastPeak`
  // while the open run is paused past the peak is not refused for "no run has been completed yet". Set from the
  // page's switch only (mountFloodStatement); absent or false (no situations=1), amendment 11 stands.
  readonly pauseLiftsFirstRun?: boolean;
}

// Plan 018, SC1 (G1-6): whether amendment 11 refuses now: no completed run, the opening switch off, and not lifted by a
// run paused past the peak (situations=1 with D8 asked for).
function firstRunRefuses(entries: readonly EvidenceEntry[], rules: FloodPoseRules): boolean {
  if (rules.beforeFirstRun || deriveRunCores(entries, floodRunLifecycle).length > 0) return false;
  return !(rules.pauseLiftsFirstRun === true && rules.pausedPastPeak === true && floodPausedPastPeak(entries));
}

// Plan 016, unit L5: the card on a simulation other than flood (the Lab face's statements, on a guided Lab page) reads
// the same rules through that simulation's members: its curriculum's statement table, its facts member's `runOpen` (and
// `pausedPastPeak` where it has one: the Lab has no peak) and its run lifecycle (a completed run for amendment 11).
// Absent, the rules read flood's, exactly as before.
export interface PoseMembers {
  readonly table: readonly { readonly id: string; readonly pages: readonly string[] }[];
  readonly runOpen: (entries: readonly EvidenceEntry[]) => boolean;
  readonly pausedPastPeak?: (entries: readonly EvidenceEntry[]) => boolean;
  readonly runLifecycle: SimRunLifecycle;
  // Plan 025, unit RP7: the simulation's run phase (contracts `SimRunPhases`), present only when the page's curriculum
  // asks for stop points (its property `statementAcceptsStopPoint`, `stopPointOf`) and the adapter has a `runPhase`. Absent
  // (flood's table never builds PoseMembers; the Lab face sets no flag), the rules are exactly as before.
  readonly stopPoint?: SimRunPhases;
}

// Plan 025, unit RP7: what the stop point's picker label needs from the curriculum, declared here (plan 025 section 6
// names this file only; the contracts `Curriculum` type is not changed). `msPerTick`: model time per step in
// milliseconds (the stop's time is its entry's `data.tick` times this, shown as minutes and seconds, K13). `rows.timed`:
// a wording row with `{n}` (the run's started number) and `{time}`; `rows.untimed`: one with `{n}` only, for a stop
// whose entry carries no `tick`. Both rows are read as any card row is (the curriculum's table, then the common one; a
// draft only with drafts=1).
export interface CurriculumStopPoint {
  readonly msPerTick: number;
  readonly rows: { readonly timed: string; readonly untimed: string };
}

// Plan 025, unit RP7: the curriculum's stop-point flag: its optional property `statementAcceptsStopPoint` when that has
// the shape above, else null (flood's, the Lab face's and wildfire's curricula have none: the card is as before).
export function stopPointOf(curriculum: unknown): CurriculumStopPoint | null {
  if (typeof curriculum !== "object" || curriculum === null) return null;
  const v = (curriculum as { readonly statementAcceptsStopPoint?: unknown }).statementAcceptsStopPoint;
  if (typeof v !== "object" || v === null) return null;
  const { msPerTick, rows } = v as { readonly msPerTick?: unknown; readonly rows?: unknown };
  if (typeof msPerTick !== "number" || !Number.isFinite(msPerTick) || msPerTick <= 0 || typeof rows !== "object" || rows === null) return null;
  const { timed, untimed } = rows as { readonly timed?: unknown; readonly untimed?: unknown };
  return typeof timed === "string" && typeof untimed === "string" ? { msPerTick, rows: { timed, untimed } } : null;
}

// Plan 025, unit RP7 (K4: "the evidence unit is the stop point"): the open run's latest STOP, read through the
// simulation's run phase over the page's own entries before `beforeSeq` (companion frames are not read): the run that
// is open (running or paused) and the entry that began its latest pause (`SimRunPhase.pausedSeq`: a second stop while
// paused keeps the first). Null when no run is open, or the open run was never paused by the student. A run that
// ended (completed: it is offered as a completed run; abandoned: a load, a page change) has no open stop point.
export function openStopPoint(entries: readonly EvidenceEntry[], phases: SimRunPhases, beforeSeq: number = Number.POSITIVE_INFINITY): { readonly startedSeq: number; readonly atSeq: number } | null {
  const tracker = phases.create();
  let point: { startedSeq: number; atSeq: number } | null = null;
  for (const e of entries) {
    if (e.seq >= beforeSeq) break;
    if (e.kind === "session") {
      tracker.newSession();
      point = null;
      continue;
    }
    if (e.kind !== "student-event" || e.frame !== undefined) continue;
    const p = tracker.observe(e.name, e.data, e.seq);
    if (p.phase === "paused" && p.startedSeq !== null && p.pausedSeq !== null) point = { startedSeq: p.startedSeq, atSeq: p.pausedSeq };
    else if (p.phase !== "running" || (point !== null && p.startedSeq !== point.startedSeq)) point = null;
  }
  return point;
}

// Plan 025, unit RP7 (K13): elapsed model time as minutes and seconds ("m:ss"), from a step count and the model time
// per step. Whole seconds, rounded down.
export function stopPointTime(tick: number, msPerTick: number): string {
  const s = Math.floor((tick * msPerTick) / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// Plan 025, unit RP7 (K4, K13; section 6 of plan 025): the card's `unfinishedRun` option on a curriculum that accepts
// stop points: the run OPEN when the card was posed at `posedSeq`, as far as its latest Stop before the posing, as one
// choice cited `{kind: "runPoint", startedSeq, atSeq}` (atSeq: that Stop's entry). Null when there is none, or when
// that run has since completed (it is then offered as a completed run, by its number, as flood's `floodUnfinishedRun`
// does). `n` is the run's started number (evidence/runs.ts `startedRunNumbers`), as the completed runs' labels. The
// label is the curriculum's row `rows.timed` with `{time}` from the Stop entry's `data.tick` (`stopPointTime`), or
// `rows.untimed` when the entry carries no tick; null when the words may not be shown (a draft without drafts=1).
export function memberStopPointRun(
  search: string,
  curriculum: Pick<Curriculum, "wording">,
  stop: CurriculumStopPoint,
  runLifecycle: SimRunLifecycle,
  phases: SimRunPhases,
): (entries: readonly EvidenceEntry[], posedSeq: number) => RunChoice | null {
  return (entries, posedSeq) => {
    const point = openStopPoint(entries, phases, posedSeq);
    if (point === null) return null;
    if (deriveRunCores(entries, runLifecycle).some(({ core }) => core.startedSeq === point.startedSeq)) return null;
    const n = startedRunNumbers(entries, runLifecycle).get(point.startedSeq);
    if (n === undefined) return null;
    const at = entries.find((e) => e.seq === point.atSeq);
    const data = at !== undefined && at.kind === "student-event" ? at.data : null;
    const tick = typeof data === "object" && data !== null ? (data as { tick?: unknown }).tick : undefined;
    const timed = typeof tick === "number" && Number.isFinite(tick) && tick >= 0;
    const w = scaffoldWording(timed ? stop.rows.timed : stop.rows.untimed, search, curriculum.wording ?? null);
    if (w === null) return null;
    const text = w.text.replace(/\{(n|time)\}/g, (_, k: string) => (k === "n" ? String(n) : stopPointTime(tick as number, stop.msPerTick)));
    return { run: n, number: n, label: w.draft ? `${text} [draft]` : text, description: "", point };
  };
}

function firstRunRefusesBy(entries: readonly EvidenceEntry[], rules: FloodPoseRules, m: PoseMembers): boolean {
  if (rules.beforeFirstRun || deriveRunCores(entries, m.runLifecycle).length > 0) return false;
  // Plan 025, unit RP7 (K4): on a curriculum that accepts stop points (`m.stopPoint`), the open run's stop point stands
  // where amendment 11 asks for a completed run. Absent `m.stopPoint` (flood, the Lab face), this line does nothing and
  // the rule is exactly as before (was: the completed-run test above, then the pause allowance below, only).
  if (m.stopPoint !== undefined && openStopPoint(entries, m.stopPoint) !== null) return false;
  return !(rules.pauseLiftsFirstRun === true && rules.pausedPastPeak === true && m.pausedPastPeak?.(entries) === true);
}

// Why statement `id` may not be posed on flood page `page` now, or null when
// it may.
export function floodPoseProblem(entries: readonly EvidenceEntry[], id: unknown, page: string, rules: FloodPoseRules, members?: PoseMembers, hosted?: HostedRules): string | null {
  if (members !== undefined) {
    const row = typeof id === "string" ? members.table.find((s) => s.id === id) : undefined;
    if (row === undefined) return `${String(id)} is not an approved statement of this page's curriculum`;
    if (!onPage(row.pages, page)) return `${row.id} is not a statement of this page (${page})`;
    if (members.runOpen(entries) && !(rules.pausedPastPeak === true && members.pausedPastPeak?.(entries) === true)) return "a run is in progress";
    if (firstRunRefusesBy(entries, rules, members)) return "no run has been completed yet (plan 007 amendment 11)";
    return null;
  }
  const row = typeof id === "string" ? FLOOD_STATEMENTS.find((s) => s.id === id) : undefined;
  if (row === undefined) return `${String(id)} is not an approved flood statement`;
  // Plan 019, unit F5: on a view page of the open page, a statement of any page of its map (curricula/open-pages.ts).
  if (!onPage(row.pages, page)) {
    // Plan 019, unit G4 (P3 (b)): a statement the page hosts through a companion, under that companion's runs.
    const h = hosted?.sims.get(row.id);
    if (h === undefined) return `${row.id} is not a statement of this page (${page})`;
    const state = companionRunState(hosted!.raw(), h.companion, h.pages);
    if (floodRunOpen(entries) || state.open) return "a run is in progress";
    if (!rules.beforeFirstRun && state.completed === 0) return "no run has been completed yet (plan 007 amendment 11)";
    return null;
  }
  if (floodRunOpen(entries) && !(rules.pausedPastPeak === true && floodPausedPastPeak(entries))) return "a run is in progress";
  if (firstRunRefuses(entries, rules)) return "no run has been completed yet (plan 007 amendment 11)";
  return null;
}

// Plan 016, unit L5: the card's run choices on a simulation other than flood, from its run lifecycle: each completed
// run's label only. No set-up line: a description in words would be student-facing text the owner has not approved
// (OL7, the Lab's card lines, are the owner's alone).
export function memberRunChoices(runLifecycle: SimRunLifecycle): (entries: readonly EvidenceEntry[]) => RunChoice[] {
  // Plan 020, unit PA4: the label shows the started number, as flood's.
  return (entries) => {
    const started = startedRunNumbers(entries, runLifecycle);
    return deriveRunCores(entries, runLifecycle).map(({ core }) => {
      const number = started.get(core.startedSeq) ?? core.run;
      return { run: core.run, label: runLabel(number), description: "", number };
    });
  };
}

// Plan 030 round 4 (docs/completion/030-R4.md Part 2; the owner approved Q2-M1, M2, G1, G2, G3 on 2026-12-11, for intro
// triads): flood's INTRO-ONLY statements (contracts INTRO_STATEMENTS, generated from the intro-triads file's own
// statement table, rule IT16) as rows the intro poser and the card can hold. They are in NO ordinary table
// (FLOOD_STATEMENTS, FLOOD_TRIAD_STATEMENTS, the claims map, the approved sign words, "Test this"): only the intro poser
// (with intro=1) and the card it opens (with intro=1) see them, so nothing ordinary can pose them. No idea node and no
// claim record, as the approved proposals (PROP-F-*); a claim's responses (agree, disagree, wonder), as every flood
// claim's.
export const FLOOD_INTRO_STATEMENT_ROWS = INTRO_STATEMENTS.filter((s) => s.curriculum === "geo-flood-678").map((s) => ({
  id: s.id,
  words: s.words,
  nodeId: null,
  nodeKind: "intro" as const,
  pages: [] as readonly string[],
  responses: ["agree", "disagree", "wonder"] as const,
}));
export const FLOOD_INTRO_POSER_TABLE: readonly ((typeof FLOOD_TRIAD_STATEMENTS)[number] | (typeof FLOOD_INTRO_STATEMENT_ROWS)[number])[] = [...FLOOD_TRIAD_STATEMENTS, ...FLOOD_INTRO_STATEMENT_ROWS];
const isFloodIntroStatement = (id: string): boolean => FLOOD_INTRO_STATEMENT_ROWS.some((r) => r.id === id);

// Plan 018, unit FT2 (the owner's answer 1 of 2026-12-06): why a triad's sign other than its target may not be opened
// on a flood page now, or null: `floodPoseProblem`'s rules without the page, over FLOOD_TRIAD_STATEMENTS (the approved
// statements and proposals). A rival's card opens on a page outside its own `pages` only through a triad.
// Plan 028, unit FX: `table` is the curriculum's triad table (`statements.triadTable`); absent, FLOOD_TRIAD_STATEMENTS.
// Plan 030 round 4: the intro poser passes FLOOD_INTRO_POSER_TABLE, which adds the intro-only statements (below).
// (Merge of main into intro-triads: both sides had added the same `table` parameter; main's spelling kept.)
export function floodTriadSignProblem(
  entries: readonly EvidenceEntry[],
  id: unknown,
  rules: FloodPoseRules,
  members?: PoseMembers,
  table: readonly { readonly id: string }[] = FLOOD_TRIAD_STATEMENTS,
): string | null {
  const row = typeof id === "string" ? table.find((s) => s.id === id) : undefined;
  if (row === undefined) return `${String(id)} is not an approved flood statement or proposal`;
  // Plan 016, unit L5: on another simulation (the Lab face), its run and first-run rules (PoseMembers).
  if (members !== undefined) {
    if (members.runOpen(entries) && !(rules.pausedPastPeak === true && members.pausedPastPeak?.(entries) === true)) return "a run is in progress";
    if (firstRunRefusesBy(entries, rules, members)) return "no run has been completed yet (plan 007 amendment 11)";
    return null;
  }
  if (floodRunOpen(entries) && !(rules.pausedPastPeak === true && floodPausedPastPeak(entries))) return "a run is in progress";
  if (firstRunRefuses(entries, rules)) return "no run has been completed yet (plan 007 amendment 11)";
  return null;
}

// Plan 018, unit I4: why statement `id` may not be brought back beside the run that started at `runRef` on flood page
// `page` now, or null when it may. The posing rules with D8's strict reading, then the basis (claims/stances.ts).
export function floodRevisitProblem(entries: readonly EvidenceEntry[], id: unknown, runRef: unknown, page: string, rules: FloodPoseRules): string | null {
  const pose = floodPoseProblem(entries, id, page, { ...rules, pausedPastPeak: true });
  if (pose !== null) return pose;
  const claim = id as string;
  if (!FLOOD_CLAIM_MAP.claims.some((c) => c.id === claim)) return `${claim} has no claim record, so no run can bring it back`;
  if (!entries.some((e) => e.kind === "statement" && e.response !== null && e.statementId === claim)) return `there is no earlier stance on ${claim}`;
  const basis = revisitBasis(entries, claim, page, FLOOD_CLAIM_MAP);
  if (basis === null) return `no run on ${page} has met ${claim}'s seen-enough moment since the latest stance on it`;
  if (runRef !== basis.moment.startedSeq) return `the run that last met ${claim}'s seen-enough moment started at seq ${basis.moment.startedSeq}, not ${String(runRef)}`;
  return null;
}

// Plan 018, unit I4: what the brought-back card shows, from the record (the basis must hold).
export function floodRevisitView(entries: readonly EvidenceEntry[], id: string, page: string): RevisitView | null {
  const basis = revisitBasis(entries, id, page, FLOOD_CLAIM_MAP);
  if (basis === null) return null;
  const run = basis.moment.run;
  const newRun = run === null ? null : (floodRunChoices(entries).find((c) => c.run === run) ?? null);
  // Plan 020, unit PA4: the earlier answer's cited runs as the student sees them: their started numbers, an unfinished
  // run's (runPoint) too.
  const earlier = entries.find((e) => e.seq === basis.earlier.seq);
  const refs = earlier !== undefined && "evidence" in earlier ? earlier.evidence : [];
  return { earlier: { response: basis.earlier.response, citedRuns: shownCitedNumbers(entries, refs, floodRunLifecycle) }, newRun };
}

// The idea state of flood page `page`: plan 007's `ideas`, with the flood table.
export function floodIdeas(entries: readonly EvidenceEntry[], page: string): Ideas {
  return ideaState(
    entries.map(upgradeEntry).filter((e) => e.rung === page),
    FLOOD_STATEMENTS,
  );
}

// ---- Mount --------------------------------------------------------------------------------

// Plan 018, unit S2: what a caller may add to the page's posing rules for one posing (D8, strict reading).
export interface FloodPoseExtra {
  readonly pausedPastPeak?: boolean;
}

export interface FloodStatement {
  readonly card: StatementCard;
  // Poses `id` when the page's rules allow it; else records nothing and returns null.
  // Plan 014, unit P1: `supportSeq` is the flood chooser's `support` for the
  // posing (its answers then carry it); absent (the debug handle), none.
  // Plan 018, unit S2: `extra.pausedPastPeak` (D8's strict reading) is set only by the flood situations table's cards
  // (features/engine.ts mountFloodChooser with situations=1); absent, the page's rules are exactly as before.
  pose(id: unknown, supportSeq?: number | null, extra?: FloodPoseExtra): { readonly statementId: string; readonly posedSeq: number } | null;
  // Plan 014, unit P1: why `id` may not be posed now (floodPoseProblem), or null.
  whyNot(id: unknown, extra?: FloodPoseExtra): string | null;
  // Plan 018, unit I4, only with `revisit=1`: brings `id` back beside the run that started at `runRef`, when
  // `floodRevisitProblem` allows it; else records nothing and returns null.
  readonly revisit?: (id: unknown, runRef: unknown, supportSeq?: number | null) => { readonly statementId: string; readonly posedSeq: number } | null;
  readonly revisitWhyNot?: (id: unknown, runRef: unknown) => string | null;
  // Plan 018, unit FS1, only with `signs=1` and a family: poses `id` through a sibling on a sign when the page's rules
  // allow it (with no D8 pause allowance); resolves with the posing, or null when nothing was posed.
  readonly bySibling?: (id: unknown, supportSeq?: number | null) => Promise<FamilyPosing | null>;
  // Plan 018, unit FT2, only with `triads=1` and a family: the triad poser (the flood chooser's R-triad poses through it).
  readonly triads?: TriadPoser;
  // Plan 030, unit U8, only with `intro=1` and the triad poser: the intro poser (the same rules, an intro row adapted:
  // statement-family.ts createIntroTriadPoser), whether a statement may be its target here (a statement of this page),
  // and a statement's node kind (for the support's intent). The flood chooser's intro presenter poses through it.
  readonly intro?: { readonly poser: IntroTriadPoser; targetOk(id: string): boolean; nodeKindOf(id: string): string | null };
}

// Called from main.ts on every page. Returns null, and creates nothing, unless
// the URL carries `statements=1`; on a simulation that cannot run it the switch
// is refused with a stated reason (`window.__hazbot.statementsRefused`).
// Plan 019, unit A4: which simulation can run it is decided by members (statement-mount.ts `statementCurriculum`: no
// engine, and a curriculum whose statements reach the page), not by the key. The refusal keeps its words, which name
// flood: flood is the one simulation today whose members allow it (and features/flood-statement.test.ts pins them).
export function mountFloodStatement(
  ctx: Pick<FeatureContext, "sim" | "surface" | "debug">,
  record: EvidenceRecord,
  page: string,
  search: string,
  // Plan 018, unit FS1: the page's family (main.ts passes it only with `family=`). Used only with `signs=1`.
  family?: StatementFamily,
  // Plan 016, unit L6c (b): the page's companion simulations (main.ts passes them only with companion=).
  companions?: readonly CompanionSim[],
  // Plan 019, unit F5: on the open page with open-statements=1 (features/open-statements.ts), the posing rules read the
  // record through the open view: the page is the view page of the map in view (`open:past`, ...), and a statement is
  // of the page when it is of any curriculum page that uses that map. Absent (every other page), exactly as before.
  openView?: OpenView | null,
  // Plan 029, "Owner's answers (2026-12-11)", unit NB3: main.ts gives `savedWord` only while a demo user is only viewed
  // (the card's note, statement.ts StatementCardOptions.savedWord). Absent, exactly as before.
  viewing: { readonly savedWord?: string } = {},
): FloodStatement | null {
  if (!floodStatementsOn(search)) return null;
  const curriculum = statementCurriculum(ctx.sim);
  if (curriculum === null) {
    // Plan 019, unit F2b: a simulation with a facts member whose curriculum's statements an engine poses (wildfire's)
    // is refused for that, in those words (curricula/parts.ts `engineFreeFacts`); any other, in the words it had.
    const engineFree = engineFreeFacts(resolveSim(ctx.sim));
    const reason =
      engineFree.missing === "statements no engine poses"
        ? `statements=1 is refused: ${engineFree.why}`
        : `statements=1 is refused: it is flood's switch, and the simulation is "${ctx.sim.key}"`;
    ctx.debug.statementsRefused = reason;
    console.warn(reason);
    return null;
  }
  // Plan 016, unit L5: a curriculum whose statements are proposed (the Lab face's, OL13) shows them only with drafts=1.
  const draftRefusal = draftMembersRefusal(curriculum, ["statements"], search, "statements=1");
  if (draftRefusal !== null) {
    ctx.debug.statementsRefused = draftRefusal;
    console.warn(draftRefusal);
    return null;
  }
  ctx.surface.root.dataset.statements = "flood";
  const ask = floodAskOn(search);
  // Plan 018, FS1: sibling signs only with signs=1 and at least one sibling. Plan 020, unit PA2: signs=1 is retired
  // (floodSignsOn is always false), so `signs` is always false; a URL naming it gets the retirement note.
  const signs = floodSignsOn(search) && family !== undefined && family.siblings.length > 0;
  if (floodSignsNamed(search)) {
    ctx.debug.signsRefused = FLOOD_SIGNS_RETIRED;
    console.warn(FLOOD_SIGNS_RETIRED);
  }
  // Plan 018, FT2: with triads=1 and a family, the card's table holds the approved proposals too (a triad's pick opens
  // the card for one); otherwise exactly FLOOD_STATEMENTS.
  const triadsHere = triadsOn(search) && family !== undefined && family.siblings.length > 0;
  // Plan 019, unit A4: the curriculum's statements (K2) and triads (K3), through the one card mount.
  const statements = curriculum.statements!;
  // Plan 028, unit FX (D-fix-triads): the table a triad reads, the curriculum's own when it names one (Evolution
  // Readiness); flood and the Lab face name none and keep FLOOD_TRIAD_STATEMENTS, exactly as before.
  const triadTable = statements.triadTable ?? FLOOD_TRIAD_STATEMENTS;
  // Plan 019, unit A6: the simulation's facts member (statementCurriculum requires one): whether a run is open, and D8.
  // Unit F2b: read through the same predicate statementCurriculum asked (curricula/parts.ts `engineFreeFacts`).
  const adapter = resolveSim(ctx.sim)!;
  const facts = engineFreeFacts(adapter).facts!;
  // Plan 019, unit G2a: the page's triad bank: the curriculum's own (K3), plus, on a page that hosts a companion (the
  // open flood page), the companion curricula's triads whose authored pages name that host page (TR-F-L1, TR-F-L2:
  // curricula/hosted-triads.ts). Every other page: exactly `curriculum.triads`, as before.
  const triadBank = triadBankOf(curriculum, page, curriculumOf);
  // Plan 016, unit L5: on a curriculum whose statement table is not flood's (the Lab face), the posing rules and the
  // run choices read that simulation's members (PoseMembers); flood's table keeps flood's rules, unchanged.
  // Plan 025, unit RP7: with the curriculum's flag `statementAcceptsStopPoint` (Evolution Readiness only) and the
  // adapter's run phase, the members carry `stopPoint` (was: the object below without it, for every curriculum).
  const stopFlag = stopPointOf(curriculum);
  const members: PoseMembers | undefined =
    statements.table === FLOOD_STATEMENTS || adapter.runLifecycle === undefined
      ? undefined
      : { table: statements.table, runOpen: facts.runOpen, ...(facts.pausedPastPeak ? { pausedPastPeak: facts.pausedPastPeak } : {}), runLifecycle: adapter.runLifecycle, ...(stopFlag !== null && adapter.runPhase !== undefined ? { stopPoint: adapter.runPhase } : {}) };
  const runChoices = withCompanionChoices(members ? memberRunChoices(members.runLifecycle) : floodRunChoices, companions);
  // Plan 030 round 4: with intro=1 (and the triads' table), the card can also open an intro-only statement picked from an
  // intro triad's sign (FLOOD_INTRO_POSER_TABLE); otherwise exactly as before.
  // Merge of main (plan 028 FX's `triadTable`): only on flood's own triad table. A curriculum that names its own
  // (Evolution Readiness) has no intro rows and keeps main's table exactly.
  const introTables = introOn(search) && triadTable === FLOOD_TRIAD_STATEMENTS;
  const cardTable = triadsHere ? (introTables ? FLOOD_INTRO_POSER_TABLE : triadTable) : statements.table;
  const card = mountStatementCard(ctx.surface.thinking, record, cardTable, {
    certainty: certaintyOn(search),
    runChoices,
    // Plan 020, unit PA4: the paused or cut run that raised the card, on flood's own table (not the Lab face's: its
    // members give no run length or pause day, and its cards are not posed at a pause).
    // Plan 025, unit RP7 (was: `...(members === undefined ? { unfinishedRun: floodUnfinishedRun(search, curriculum) } :
    // {})`): on a curriculum that accepts stop points, the open run as far as its latest Stop (`memberStopPointRun`).
    ...(members === undefined
      ? { unfinishedRun: floodUnfinishedRun(search, curriculum) }
      : members.stopPoint !== undefined && stopFlag !== null
        ? { unfinishedRun: memberStopPointRun(search, curriculum, stopFlag, members.runLifecycle, members.stopPoint) }
        : {}),
    // Plan 018, I2: only with ask=1.
    // Plan 019, unit G2d (the common-framework rule): whether a run can bear on the statement is read over the page's
    // curriculum's claims map (statement-mount.ts `bearsOnRunsIn`), so the Lab face's card reads the Lab's map (where
    // ST-F-035 is revealed by a Lab run) and not flood's (where it is cannot-show). Flood's curriculum's map is
    // FLOOD_CLAIM_MAP itself, so flood's card answers exactly as `floodBearsOnRuns` did.
    // Plan 030 BR (the first browser run, docs/completion/030-BR.md): an intro-only statement (ST-FI-*, in no claims map)
    // is read off ONE run by its reader (intro-reader.ts), so a run bears on it: its card offers the run picker, to cite
    // the saved run, instead of recording "cannot-show" with no picker (as `bearsOnRunsOf` alone said, since the
    // statement is in no claims map). Only with intro=1 on flood's own triad table; otherwise exactly as before.
    ...(ask ? { evidenceChoices: { search, bearsOnRuns: introTables ? (id: string) => isFloodIntroStatement(id) || bearsOnRunsOf(curriculum)(id) : bearsOnRunsOf(curriculum) }, askWhy: { search } } : {}),
    // Plan 018, I4: only with revisit=1.
    ...(floodRevisitOn(search) ? { revisit: { search } } : {}),
    // Plan 018, FS1: only with signs=1 and a family (a sibling's posing shows flood's sign wording on its sign).
    ...(signs ? { signWordings: statements.signWordings } : {}),
    // Plan 029, unit NB3: only while a demo user is only viewed.
    ...(viewing.savedWord !== undefined ? { savedWord: viewing.savedWord } : {}),
  });
  const form = openingForm(search);
  // Plan 018, SC1 (G1-6): with situations=1, a run paused past the peak lifts amendment 11 for the rules' cards.
  const rules: FloodPoseRules = { beforeFirstRun: form === "modal" || form === "beside", ...(floodSituationsOn(search) ? { pauseLiftsFirstRun: true } : {}) };
  // Plan 019, unit F5: the entries and page the rules read (the open view's, with open-statements=1; else the record's).
  const view = openView ?? null;
  const rulesEntries = (): readonly EvidenceEntry[] => (view === null ? record.entries() : view.entries(record.entries()));
  const rulesPage = (): string => (view === null ? page : view.page(record.entries()));
  // Plan 019, unit G4 (P3 (b)): the statements this page hosts through its companions (none without companion=).
  const hostedSims = members === undefined ? hostedStatementSims(statements.table, companions, curriculumOf) : new Map<string, HostedStatement>();
  const hosted: HostedRules | undefined = hostedSims.size > 0 ? { sims: hostedSims, raw: () => record.entries() } : undefined;
  const whyNot = (id: unknown, extra?: FloodPoseExtra): string | null =>
    floodPoseProblem(rulesEntries(), id, rulesPage(), extra?.pausedPastPeak === true ? { ...rules, pausedPastPeak: true } : rules, members, hosted);
  const pose = (id: unknown, supportSeq: number | null = null, extra?: FloodPoseExtra) => (whyNot(id, extra) === null ? card.pose(id as string, supportSeq) : null);
  // Plan 018, FS1: the sibling path (only with signs=1 and a family).
  const poser = signs
    ? createFamilyPoser({ record, dispatch: family!.dispatch, siblings: family!.siblings, table: statements.table, signWordings: statements.signWordings, runOpen: facts.runOpen })
    : null;
  const bySibling = poser
    ? async (id: unknown, supportSeq: number | null = null): Promise<FamilyPosing | null> => (whyNot(id) === null ? poser.pose(id as string, supportSeq) : null)
    : null;
  ctx.debug.statement = {
    // One argument, as before plan 014: the debug handle poses with no support.
    // Plan 018, FS1: with signs=1 and a family, through a sibling (a promise of the posing).
    pose: bySibling ? (id: unknown) => bySibling(id) : (id: unknown) => pose(id),
    ...(bySibling ? { poseByFamily: (id: unknown) => bySibling(id) } : {}),
    whyNot: (id: unknown) => whyNot(id),
    card: () => JSON.parse(JSON.stringify(card.shown())) as CardView | null,
    ideas: () => JSON.parse(JSON.stringify(floodIdeas(record.entries(), page))) as Ideas,
    runs: () => runChoices(record.entries()),
  };
  // Plan 018, FT1: the triad poser, only with triads=1 and a family.
  let triadPoser: TriadPoser | null = null;
  // Plan 030, unit U8.
  let introPoser: FloodStatement["intro"] | null = null;
  // Plan 016, unit L5: a curriculum whose triads are proposed (the Lab face's, OL13) poses them only with drafts=1.
  const triadsDraftRefusal = triadsOn(search) ? draftMembersRefusal(curriculum, ["triads"], search, "triads=1") : null;
  if (triadsDraftRefusal !== null) {
    ctx.debug.triadsRefused = triadsDraftRefusal;
    console.warn(triadsDraftRefusal);
  } else if (triadsOn(search)) {
    if (family === undefined || family.siblings.length === 0) {
      const reason = "triads=1 is refused: it needs a family on the page (family=)";
      ctx.debug.triadsRefused = reason;
      console.warn(reason);
    } else {
      const base: Omit<Parameters<typeof createTriadPoser>[0], "triads"> & { targetOnPage: (id: string) => boolean } = {
        record,
        dispatch: family.dispatch,
        siblings: family.siblings,
        // Plan 018, FT2: the approved statements and proposals (answer 4).
        table: triadTable,
        signWordings: statements.signWordings,
        runOpen: facts.runOpen,
        // Plan 018, SC1: a rule's triad at a pause past the peak (D8, strict), as a card's (`extra.pausedPastPeak`).
        pausedPastPeak: facts.pausedPastPeak ?? floodPausedPastPeak,
        whyNot: (id, extra) => floodPoseProblem(rulesEntries(), id, rulesPage(), extra?.pausedPastPeak === true ? { ...rules, pausedPastPeak: true } : rules, members),
        // Plan 018, FT2 (answer 1): a rival opens on this page through the triad only.
        rivalWhyNot: (id, extra) => floodTriadSignProblem(rulesEntries(), id, extra?.pausedPastPeak === true ? { ...rules, pausedPastPeak: true } : rules, members, triadTable),
        targetOnPage: (id: string) => {
          const pages = statements.table.find((s) => s.id === id)?.pages;
          return pages !== undefined && onPage(pages, rulesPage());
        },
      };
      // Plan 030, unit U8 (was: these options given to createTriadPoser directly, with `triads: triadBank`).
      const triads = createTriadPoser({ ...base, triads: triadBank });
      triadPoser = triads;
      // Plan 030, unit U8: the intro poser, only with intro=1.
      // Plan 030 round 4: over FLOOD_INTRO_POSER_TABLE. An intro-only statement is posed only through its intro row (whose
      // generated `pages` are where the row is offered and achievable): as a target, the page's run rules without the
      // page (as a rival's); every other statement exactly as before.
      if (introTables) {
        const introRules = (id: string, extra?: { readonly pausedPastPeak?: boolean }) => floodTriadSignProblem(rulesEntries(), id, extra?.pausedPastPeak === true ? { ...rules, pausedPastPeak: true } : rules, members, FLOOD_INTRO_POSER_TABLE);
        const introBase = {
          ...base,
          table: FLOOD_INTRO_POSER_TABLE,
          whyNot: (id: string, extra?: { readonly pausedPastPeak?: boolean }) => (isFloodIntroStatement(id) ? introRules(id, extra) : base.whyNot(id, extra)),
          rivalWhyNot: introRules,
          targetOnPage: (id: string) => isFloodIntroStatement(id) || base.targetOnPage(id),
        };
        introPoser = { poser: createIntroTriadPoser(introBase), targetOk: introBase.targetOnPage, nodeKindOf: (id) => FLOOD_INTRO_POSER_TABLE.find((x) => x.id === id)?.nodeKind ?? null };
      } else if (introOn(search) && (curriculum.introTriads?.length ?? 0) > 0) {
        // Plan 030 EP (the owner's round-4 BR4-E-mechanism = port): on another curriculum with intro rows (Evolution
        // Readiness), the intro poser is the same adapter over the page's own triad poser options (its table, sign
        // wordings and rules), family-neutral: no intro-only statements there. Without intro=1 nothing here exists.
        introPoser = { poser: createIntroTriadPoser(base), targetOk: base.targetOnPage, nodeKindOf: (id) => triadTable.find((x) => x.id === id)?.nodeKind ?? null };
      }
      ctx.debug.triads = triadsDebug(triads, triadBank);
    }
  }
  const sib = { ...(bySibling ? { bySibling } : {}), ...(triadPoser ? { triads: triadPoser } : {}), ...(introPoser ? { intro: introPoser } : {}) };
  if (!floodRevisitOn(search)) return { card, pose, whyNot, ...sib };
  // Plan 019, unit G2d: on a curriculum whose statement table is not flood's (the Lab face; `members`), bringing a claim
  // back reads that curriculum and simulation (the common rule, statement-mount.ts `revisitProblem`, as wildfire's
  // card): its statements, its claims map, its facts member's `runOpen` and seen-enough `moments` (the Lab's:
  // sims/lab/facts/fold.ts `labSeenEnoughMoments`), and the card's own run choices. Before G2d the Lab's card read
  // flood's rule here (flood's table, flood's map, flood's moments), so every revisit on a Lab page was refused ("not a
  // statement of this page"). A simulation with no such moments brings nothing back (no debug handle; nothing refused).
  if (members !== undefined) {
    const moments = (facts as { readonly seenEnough?: { readonly moments?: unknown } }).seenEnough?.moments;
    const map = curriculum.claims?.map;
    if (typeof moments !== "function" || map === undefined) return { card, pose, whyNot, ...sib };
    const rules: RevisitRules<string, string> = {
      table: statements.table,
      map,
      runOpen: facts.runOpen,
      moments: (entries) => (moments as (e: readonly EvidenceEntry[], m: typeof map) => ReturnType<RevisitRules<string, string>["moments"]>)(entries, map),
    };
    const revisitWhyNot = (id: unknown, runRef: unknown): string | null => revisitProblem(rulesEntries(), id, runRef, rulesPage(), rules);
    const revisit = (id: unknown, runRef: unknown, supportSeq: number | null = null) => {
      if (revisitWhyNot(id, runRef) !== null) return null;
      const shown = revisitViewOf(rulesEntries(), id as string, rulesPage(), rules, runChoices);
      return shown === null ? null : card.poseRevisit(id as string, shown, supportSeq);
    };
    Object.assign(ctx.debug.statement as object, {
      revisit: (id: unknown, runRef: unknown) => revisit(id, runRef),
      revisitWhyNot,
      revisits: () => JSON.parse(JSON.stringify(revisitsOf(record.entries(), rules))) as unknown,
    });
    return { card, pose, whyNot, revisit, revisitWhyNot, ...sib };
  }
  // Plan 018, unit I4: bringing a claim back, behind revisit=1.
  const revisitWhyNot = (id: unknown, runRef: unknown): string | null => floodRevisitProblem(rulesEntries(), id, runRef, rulesPage(), rules);
  const revisit = (id: unknown, runRef: unknown, supportSeq: number | null = null) => {
    if (revisitWhyNot(id, runRef) !== null) return null;
    const shown = floodRevisitView(rulesEntries(), id as string, rulesPage());
    return shown === null ? null : card.poseRevisit(id as string, shown, supportSeq);
  };
  Object.assign(ctx.debug.statement as object, {
    revisit: (id: unknown, runRef: unknown) => revisit(id, runRef),
    revisitWhyNot,
    revisits: (): RevisitLink[] => JSON.parse(JSON.stringify(deriveRevisits(record.entries(), FLOOD_CLAIM_MAP))) as RevisitLink[],
  });
  return { card, pose, whyNot, revisit, revisitWhyNot, ...sib };
}
