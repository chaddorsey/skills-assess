// Plan 019, unit G6 (the owner's "yes, build the researcher dashboard; teachers and researchers only",
// docs/completion/REVIEW-GUIDE-2026-12-08.md, last section; docs/completion/019-G6.md): the reporting pipeline run
// over ONE live record, all of its simulation's pages, as ONE learner.
//
// Reports only. This file is in a `reporting/` folder, so sims/reporting-boundary.test.ts keeps every page module
// from importing it. Only the dashboard page (apps/activity/dashboard.html) loads it.
//
// The same functions as the offline replay (sims/reporting-replay/replay.ts) and the report: `readRecord`, each
// simulation's extractor, each simulation's activity offer, and `rate` under the rule set passed in. Two differences,
// both forced by the live record and both stated in the completion note:
//  - One record holds every page of its simulation under one session id (the store is per simulation, not per page).
//    So the record is read once per page it has entries on (`readRecord(entries, sid, {sim, page})`: the extractors
//    keep to `record.activity.page`), all as the same learner. `assembleReport` is NOT called: it refuses two records
//    with one session id, which is exactly this shape. The dashboard shows `rate`'s ratings and profile and the
//    extractors' items directly; the report's sections are only a regrouping of those.
//  - A page with no activity offer written has its items extracted and shown, but is left out of `rate`: no opportunity
//    and no level is claimed for it. (`floodOffer` threw for every flood page but a2p1, a4p5 and open until unit G7,
//    which drafts the other seven curriculum pages' offers, docs/completion/019-G7.md; it now throws only for a page
//    that is neither a curriculum page nor open.)
//
// Pure: no DOM, no clock, no storage. Its output is a function of the entries and the rule set.

import type { EvidenceEntry } from "@hazbot/contracts";
import { COUNTERCLAIM_KEY_PREFIX, descriptorById, rate, readRecord, type ActivityOffer, type CtRuleSet, type EvidenceItem, type Extractor, type ProfileEntry, type Rating, type RecordRead } from "@hazbot/reporting";
import { floodExtractor, FLOOD_SIM } from "../../sims/flooding-model/reporting/extractor";
import { floodOffer, type FloodOfferSwitches } from "../../sims/flooding-model/reporting/offers";
import { wildfireExtractor, WILDFIRE_SIM } from "../../sims/wildfire-model/reporting/extractor";
import { wildfireOffer } from "../../sims/wildfire-model/reporting/offers";
import { erExtractor, ER_SIM } from "../../sims/evolution-readiness/reporting/extractor";
import { erOffer } from "../../sims/evolution-readiness/reporting/offers";

// The one learner a browser's record stands for. Not a real learner id and not the session id (K5: there is no
// learner id in a record; this page never maps one).
export const DASHBOARD_LEARNER = "this-browser";

// The simulations the reporting layer has an extractor for, in the order the dashboard lists them.
// Plan 028, unit DB (the owner's D-dashboard = "first: a first version now", docs/completion/028-OWNER-ANSWERS-2026-12-10.md;
// docs/completion/028-DB.md): Evolution Readiness added (was `[WILDFIRE_SIM, FLOOD_SIM]`). Its items are extracted
// and shown, never weighed: see `offerFor` and `ER_NOT_WEIGHED`.
export const DASHBOARD_SIMS = [WILDFIRE_SIM, FLOOD_SIM, ER_SIM] as const;
export type DashboardSim = (typeof DASHBOARD_SIMS)[number];
export const isDashboardSim = (s: string): s is DashboardSim => (DASHBOARD_SIMS as readonly string[]).includes(s);
// Plan 028, unit DB: the simulations whose records the rules weigh. Evolution Readiness is not one (docs/completion/
// 023-EC10.md, "Measured"). Plan 028, unit AP2 (the owner's DB-2 "Apply all as they are" and DB-1 "Not yet: bring me a
// list"): six shared descriptors now name it in `sims` (packages/reporting descriptors.ts), but no activity offer is
// built for it, so the dashboard still weighs none of its items. Was: "no reporting descriptor is registered for this
// simulation (packages/reporting descriptors.ts `sims`), so the rules would refuse its items".
// Plan 028, unit SB (docs/completion/028-SB.md; plan 028 section 9, "an evo dashboard offer and the per-descriptor list
// (DB-1)"): Evolution Readiness is weighed now, through its activity offer (`offerFor` below, `erOffer`), by the six
// descriptors the owner applied to it (DB-2) and by no other (DB-1: `erWeighable`). Was `[WILDFIRE_SIM, FLOOD_SIM]`.
export const WEIGHED_SIMS: readonly DashboardSim[] = [WILDFIRE_SIM, FLOOD_SIM, ER_SIM];
export const isWeighed = (sim: DashboardSim): boolean => WEIGHED_SIMS.includes(sim);
// Plan 028, unit SB: no longer given by `offerFor` (every Evolution Readiness page now has an offer). Kept, with its
// words, for the first version's record (docs/completion/028-DB.md) and the tests that name it.
export const ER_NOT_WEIGHED =
  "Evolution Readiness is not weighed yet: shared reporting descriptors are registered for it (six in round 2, 27 more in round 3) (packages/reporting descriptors.ts `sims`), but no activity offer is built for it, so the rules weigh none of its items";
// Plan 028, unit SB (the owner's DB-1 = "Not yet: bring me a list"): an Evolution Readiness item is weighed only when its
// descriptor names Evolution Readiness in `sims` (the six of DB-2), or is a recorded or draft descriptor (which bear on
// no level). Any other item the shared helpers make for it (a run pair, an opening answer, ...) is shown and NOT
// weighed: weighing it would apply a descriptor the owner has not applied (its indicator may have an opportunity
// through one of the six, so `rate` would count it rather than refuse it). The per-descriptor list for the owner is
// docs/completion/028-SB-rows.json (rows DB1-*). Wildfire's and flood's items are all weighed, as before.
// Plan 028, unit SB2: the owner applied all 27 DB1-* descriptors ("apply-as-it-is"), so their items are weighed now;
// what is left unweighed is an item of a descriptor that still does not name Evolution Readiness (the check stays so
// that a descriptor added later is not weighed before it is applied).
export function erWeighable(item: EvidenceItem): boolean {
  const d = descriptorById(item.descriptor);
  return d === undefined || (d.sims as readonly string[]).includes(ER_SIM);
}
// Plan 028, unit SB2 (was "... (the owner's DB-1: a per-descriptor list first, docs/completion/028-SB-rows.json)"):
// the list was answered in round 3.
export const ER_UNWEIGHED_ITEM =
  "not weighed: its descriptor is not applied to Evolution Readiness (the owner applied six in round 2, DB-2, and the 27 of the per-descriptor list in round 3, DB1-*)";

const EXTRACTORS: Readonly<Record<DashboardSim, Extractor>> = { [WILDFIRE_SIM]: wildfireExtractor, [FLOOD_SIM]: floodExtractor, [ER_SIM]: erExtractor };

// The page's offer. Flood's depends on the page switch `statements=1`, which the record does not name; best guess
// (docs/completion/019-G6.md): the card was on the page when the record holds a `statement` entry on that page.
// Plan 019, unit G7 (the owner's C1 (c), 2026-12-08; docs/completion/019-G7.md): likewise the words box (`facts=1`):
// on when the record holds a `thinking` entry on that page.
// Wildfire's offer is the replay's (the page as recorded with `engine=causal`).
// Plan 028, unit SB (was, unit DB: "throws ER_NOT_WEIGHED: its pages take the path of a page with no offer"):
// Evolution Readiness's offer is the one written for its reports (sims/evolution-readiness/reporting/offers.ts
// `erOffer`, plan 023 EC10), as wildfire's is the replay's. It needs no switch guessed from the record: `erOffer` gives
// the notebook's thinking box on every page and the graph display where the page's model has a graph. Its possible
// descriptors are the six registered for it (packages/reporting descriptors.ts; extractor.test.ts measures this).
// Plan 028, unit SB2 (the owner's round-3 DB1-* rows, all "apply-as-it-is"; docs/completion/028-SB2.md): 33 descriptors
// name Evolution Readiness now. The nine notebook descriptors' rows said applying them "also needs that guess for evo,
// or the rules would refuse a record that has such an item", so Evolution Readiness's offer takes flood's
// question/notebook/counterclaim guess from the record (`plan020Switches`, unchanged). A record with no question-set,
// sub-question, claim attach/detach, claim card or counterclaim on the page (the evo test record included) gives
// exactly `erOffer(page)`. Was `return erOffer(page);`.
export function offerFor(sim: DashboardSim, page: string, entries: readonly EvidenceEntry[]): ActivityOffer {
  if (sim === ER_SIM) return { ...erOffer(page), ...plan020Switches(page, entries) };
  if (sim === FLOOD_SIM) return floodOffer(page, floodSwitchesOf(page, entries));
  return wildfireOffer(page);
}

// Plan 020, unit RS4 (the owner's "RS3-limits: fix both as a small unit", decisions review round 3, 2026-12-09;
// docs/completion/020-RS4.md): the flood page switches the record shows, as one function, so that the offline replay
// (sims/reporting-replay/replay.ts) reads a record exactly as the dashboard does.
export function floodSwitchesOf(page: string, entries: readonly EvidenceEntry[]): FloodOfferSwitches {
  const on = (kind: EvidenceEntry["kind"]) => entries.some((e) => e.kind === kind && e.rung === page);
  return { statements: on("statement"), thinking: on("thinking"), ...plan020Switches(page, entries) };
}

// Plan 020, unit RS4: the switches of several records on one page, as one offer (the replay keeps one offer per
// activity): a switch is on when any record shows it; the question is "open" when any record's is, else "fixed" when
// any record's is; the counterclaims are the union, sorted. Absent stays absent, so records with no switch on (every
// replay fixture) give exactly `floodOffer(page)`.
export function mergeFloodSwitches(all: readonly FloodOfferSwitches[]): FloodOfferSwitches {
  const any = (k: "statements" | "thinking" | "notebook") => all.some((s) => s[k] === true);
  const question = all.some((s) => s.question === "open") ? "open" : all.some((s) => s.question === "fixed") ? "fixed" : undefined;
  const counterclaims = [...new Set(all.flatMap((s) => s.counterclaims ?? []))].sort();
  return {
    ...(any("statements") ? { statements: true } : {}),
    ...(any("thinking") ? { thinking: true } : {}),
    ...(question !== undefined ? { question } : {}),
    ...(any("notebook") ? { notebook: true } : {}),
    ...(counterclaims.length > 0 ? { counterclaims } : {}),
  };
}

// Plan 020, unit RS3 (the owner's decisions review, round 2, 2026-12-09; the "dashboard" proposal on
// docs/pedagogy/review/reporting-020-evidence-2026-12-09.md): the question, notebook and counterclaim switches, which
// the record does not name either, guessed from the record as `statements` is:
//  - question: "open" when a `question-set` on the page was written or chosen by the student; else "fixed" when any
//    `question-set` (the page's own question), `sub-question` or claim attach/detach is on the page; else none;
//  - notebook: when a `thinking` entry with `claim` (a claim card), a `sub-question` or a claim attach/detach is on it;
//  - counterclaims: the statements posed on the page by a support whose key starts `R-prove:` (the counterclaim card).
// Every replay fixture and every record written before plan 020 holds none of these, so their offers are unchanged.
export function plan020Switches(page: string, entries: readonly EvidenceEntry[]): { question?: "fixed" | "open"; notebook?: boolean; counterclaims?: string[] } {
  const here = entries.filter((e) => e.rung === page);
  const notebookKinds = here.some((e) => e.kind === "sub-question" || e.kind === "claim-attached" || e.kind === "claim-detached");
  const question = here.some((e) => e.kind === "question-set" && (e.source === "written" || e.source === "chosen"))
    ? "open"
    : here.some((e) => e.kind === "question-set") || notebookKinds
      ? "fixed"
      : undefined;
  const notebook = notebookKinds || here.some((e) => e.kind === "thinking" && typeof e.claim === "string");
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  const counterclaims = [
    ...new Set(
      here.flatMap((e) => {
        if (e.kind !== "statement" || e.response !== null || e.supportSeq === null) return [];
        const sup = bySeq.get(e.supportSeq);
        return sup?.kind === "support" && typeof sup.decisionKey === "string" && sup.decisionKey.startsWith(COUNTERCLAIM_KEY_PREFIX) ? [e.statementId] : [];
      }),
    ),
  ].sort();
  return {
    ...(question !== undefined ? { question } : {}),
    ...(notebook ? { notebook: true } : {}),
    ...(counterclaims.length > 0 ? { counterclaims } : {}),
  };
}

// The pages a record has entries on, in order of first appearance.
export function pagesOf(entries: readonly EvidenceEntry[]): string[] {
  const out: string[] = [];
  for (const e of entries) if (typeof e.rung === "string" && !out.includes(e.rung)) out.push(e.rung);
  return out;
}

export interface PageResult {
  readonly page: string;
  readonly items: readonly EvidenceItem[];
  // Null when no offer is written for the page; then `offerProblem` says why and the page is not rated.
  readonly offer: ActivityOffer | null;
  readonly offerProblem: string | null;
  // Set when the extractor itself failed on this page (its items are then empty).
  readonly extractProblem: string | null;
}

export interface LiveResult {
  readonly sim: DashboardSim;
  // The session id the record is read under (its first session entry's); null with no session entry.
  readonly sessionId: string | null;
  readonly pages: readonly PageResult[];
  // Every page's items, in time order then id.
  readonly items: readonly EvidenceItem[];
  // `rate`'s output over the pages that have an offer (empty when none has, or when `problem` is set).
  readonly ratings: readonly Rating[];
  readonly profile: readonly ProfileEntry[];
  // Why the record could not be read or rated at all; null when it could.
  readonly problem: string | null;
}

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));

export function runLive(entries: readonly EvidenceEntry[], sim: DashboardSim, ruleSet: CtRuleSet): LiveResult {
  const empty = (sessionId: string | null, problem: string | null, pages: PageResult[] = []): LiveResult => ({
    sim,
    sessionId,
    pages,
    items: pages.flatMap((p) => p.items),
    ratings: [],
    profile: [],
    problem,
  });
  const sessions = entries.filter((e): e is Extract<EvidenceEntry, { kind: "session" }> => e.kind === "session");
  if (entries.length === 0) return empty(null, null);
  if (sessions.length === 0) return empty(null, "the record has no session entry, so it cannot be read as a record");
  const sessionId = sessions[0]!.sessionId;
  // Every session of this browser's record is the same learner.
  const map: Record<string, string> = {};
  for (const s of sessions) map[s.sessionId] = DASHBOARD_LEARNER;

  const reads: RecordRead[] = [];
  const pages: PageResult[] = [];
  for (const page of pagesOf(entries)) {
    let read: RecordRead;
    try {
      read = readRecord(entries, sessionId, { sim, page }, map);
    } catch (e) {
      return empty(sessionId, message(e), pages);
    }
    let items: readonly EvidenceItem[] = [];
    let extractProblem: string | null = null;
    try {
      items = EXTRACTORS[sim].extract(read);
    } catch (e) {
      extractProblem = message(e);
    }
    let offer: ActivityOffer | null = null;
    let offerProblem: string | null = null;
    try {
      offer = offerFor(sim, page, entries);
    } catch (e) {
      offerProblem = message(e);
    }
    if (offer !== null && extractProblem === null) reads.push(read);
    pages.push({ page, items, offer, offerProblem, extractProblem });
  }
  const items = pages.flatMap((p) => p.items).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (reads.length === 0) return { sim, sessionId, pages, items, ratings: [], profile: [], problem: null };
  const rated = new Set(reads.map((r) => r.activity.page));
  try {
    const { ratings, profile } = rate(ruleSet, {
      offers: pages.filter((p) => rated.has(p.page)).map((p) => p.offer!),
      records: reads,
      // Plan 028, unit SB: for Evolution Readiness, only the items of the descriptors applied to it (`erWeighable`).
      items: items.filter((i) => rated.has(i.activity.page) && (sim !== ER_SIM || erWeighable(i))),
    });
    return { sim, sessionId, pages, items, ratings, profile, problem: null };
  } catch (e) {
    return { sim, sessionId, pages, items, ratings: [], profile: [], problem: `the rules could not be applied: ${message(e)}` };
  }
}
