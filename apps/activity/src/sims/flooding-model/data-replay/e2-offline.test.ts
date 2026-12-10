import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  FLOOD_LIVE_PAGE_IDS,
  FLOOD_RETIRED_PAGES,
  FLOOD_STATEMENTS,
  FLOOD_STORM_LENGTHS,
  FLOOD_TRIAD_STATEMENTS,
  FLOOD_TRIADS,
  type AffordanceUseFacts,
  type ClaimEvidenceStates,
  type ClaimHeading,
  type ClaimRunPiece,
  type EvidenceEntry,
  type ExperienceFacts,
  type StudentEventEntry,
} from "@hazbot/contracts";
import { deriveAffordanceUse } from "../../../claims/affordances";
import { deriveExperiences } from "../../../claims/experiences";
import { deriveTransitionMenu } from "../../../claims/menu";
import { checkMomentPick, MOMENT_PAGE_REVEALS, type Carried, type PickCheck } from "../../../claims/pick";
import { deriveClaimsWithinReach } from "../../../claims/reach";
import { deriveClaimStates } from "../../../claims/state";
import { createFloodScaffold, type FloodDecision, type FloodResourceOffers } from "../../../engine/external/flood-scheduler";
import { isFloodStudentAct, type FloodCandidate, type FloodSituationFacts, type FloodSituationRowId } from "../../../engine/external/flood-situations";
import { parseExport } from "../../../evidence/export";
import { createResourceReader, FLOOD_RESOURCES } from "../../../features/resources";
import { deriveFloodFacts } from "../facts/fold";
import { createFloodRunTracker, floodRunLifecycle } from "../run-lifecycle";
import { deriveRunCores } from "../../../evidence/runs";

// Plan 015, unit E2: the OFFLINE CHECK of the flood engine design
// (docs/design/2026-12-05-flood-engine-and-scaffolding-design.md, as revised 2026-12-05 after the owner's answers,
// docs/completion/OWNER-ANSWERS-2026-12-05.md). The design's situations (section 7), its new triggers, the budget, the
// interface's "Why?" prompt and evidence request (answers e1, e2), the path positions (section 6), and plan 014's
// chooser check (the claims menu: reach, on the menu, usable now) are run over every converted cohort record (unit B0)
// with the coded answers (unit C1, as far as it went) standing in for stances. Method and results:
// docs/analysis/flood-data/E2-offline-check.md; the repository tables are written by tools/flood-data/e2-render.mjs.
//
// Gated, as units B0 to B2: runs only when HAZBOT_FLOOD_DATA names the data root
//   HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/e2-offline.test.ts
// Needs, on the data side: analysis/records/ (B0), analysis/b1-out/curves.json (B1), analysis/codes/merged/answer-codes.jsonl
// (C1 merge), analysis/c3-out/page-visits.csv (C3). Otherwise it reports itself skipped and reads and writes nothing.
//
// PRIVACY: records and codes are pseudonymous student data, read in place. Nothing is printed per student. It writes
// only under <root>/analysis/e2-out/: students.jsonl (per student, keyed by B0's opaque id) and e2-aggregates.json
// (counts only, no id). No answer text is read: only codes (claims, support, reports_observation, mechanism_stated).
//
// EVERYTHING HERE IS ANALYSIS ONLY. No product reader is changed. The new facts and triggers of the design are
// computed in this file from the record, using the product readers where they exist (the facts fold, the run
// lifecycle, claim state, experiences, affordance use, reach, the menu).

const ROOT = process.env.HAZBOT_FLOOD_DATA;
const REPO = fileURLToPath(new URL("../../../../../../", import.meta.url));
const MAP = FLOOD_CLAIM_MAP;
const PATHS = FLOOD_CLAIM_PATHS;
// Plan 020, unit PA3 (the page combines; docs/completion/020-PA3.md): a4p7 and a5p4 are retired into a4p5 and a5p5
// (contracts FLOOD_RETIRED_PAGES, the one alias table). The cohort's records were written on Concord's nine pages; the
// harness reads them as the product now serves them, on the seven pages: every page id it reads (the records' `rung`
// and `enteredRung`, C3's page visits, a rubric's page and placement, the saved answers' page) is read through the
// alias table at load (`servedPage`), so a visit to a4p7 is a visit to a4p5 and its runs join a4p5's lifecycle, as a
// student's would on the combined page. One exception: B1's curves are measured per page and run settings, so a run's
// curve is still looked up under the page it was run on (`ORIGINAL_RUNG`, by the start entry's seq): a5p4's runs had
// no levees, and B1 measured a5p4's own curves. Was: FLOOD_PAGE_IDS (the nine) and no alias.
const PAGES: readonly string[] = FLOOD_LIVE_PAGE_IDS;
const servedPage = <T extends string | null>(p: T): T => ((p !== null && (FLOOD_RETIRED_PAGES as Readonly<Record<string, string>>)[p]) || p) as T;
// The page each of the current record's entries was written on, by seq, where the alias changed it (PA3).
let ORIGINAL_RUNG: ReadonlyMap<number, string> = new Map();

// ---- Plan 018, unit H1: the nine fixes of E2's misfires as switches (docs/plans/2026-12-05-018-feat-flood-engine-
// and-scaffolding-build-plan.md, "The situations table, and the fix for each E2 misfire"). HAZBOT_E2_FIXES is a comma
// list of M1..M9, "all" (M1 to M9), and D7-signs (a separate switch: the owner's D7 note read as "prefer an approved
// sibling sign pair over the card where one exists for the claim on that page"; it only counts the S7 cards it would
// replace). Unset: E2's code path and E2's output directory, unchanged. Set (even to the empty string): output to
// analysis/e3-out/<fixes>/ ("none" for the empty list), never to e2-out/. With the empty list every rule is E2's and the
// aggregates are byte-identical to E2's. Each fix is the plan's rule, nothing more; results: docs/analysis/flood-data/E3-fixes.md.
const FIX_IDS = ["M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9"] as const;
// Orchestrator's amendment 2026-12-05 (H1): M9 is narrowing plus reach's page test; "M9-narrow" keeps the narrowing
// alone (the first reading) so the two components can be measured apart; "D8-strict" is the product's pause rule (C4
// with D8: a card at a pause only once the run is past the peak; a run left open counts as in progress), for H2.
const SWITCH_IDS = [...FIX_IDS, "D7-signs", "M9-narrow", "D8-strict"] as const;
const FIXES_RAW = process.env.HAZBOT_E2_FIXES;
const FIXES: ReadonlySet<string> = (() => {
  if (FIXES_RAW === undefined) return new Set<string>();
  const out = new Set<string>();
  for (const t of FIXES_RAW.split(",").map((s) => s.trim()).filter(Boolean)) {
    if (t === "all") for (const m of FIX_IDS) out.add(m);
    else if ((SWITCH_IDS as readonly string[]).includes(t)) out.add(t);
    else throw new Error(`HAZBOT_E2_FIXES: unknown switch ${t} (known: ${SWITCH_IDS.join(", ")}, all)`);
  }
  return out;
})();
const fix = (id: (typeof SWITCH_IDS)[number]): boolean => FIXES.has(id);
const FIXES_LABEL =
  FIXES_RAW === undefined ? null : FIXES.size === 0 ? "none" : FIX_IDS.every((m) => FIXES.has(m)) ? ["all", ...[...FIXES].filter((x) => !(FIX_IDS as readonly string[]).includes(x)).sort()].join("+") : [...FIXES].sort().join("+");
const FIXES_ON = FIXES.size > 0;
// ---- Plan 018, unit H2: HAZBOT_E2_PRODUCT=1 replaces the harness's own copies of the situations rows, the budget
// (scheduler) and the moment check by the product's: engine/external/flood-situations.ts and flood-scheduler.ts
// (createFloodScaffold, driven entry by entry) and claims/pick.ts checkMomentPick. Everything else (the facts: runs,
// pauses, seen-enough moments from B1's curves, stances from the codes, visits; the triggers, situations, positions,
// "Why?" and evidence tables; reach's check of non-moment picks; E2's hindsight priority variant) stays the harness's.
// The converted records hold no `time-course` and no `statement` entries, so the product is shown the record with
// synthetic entries carrying the harness's facts (see "H2: the product path" below). Needs HAZBOT_E2_FIXES; output
// to analysis/e3-out/<fixes>+product/ (the aggregates carry no mark of the switch, so the two runs can be compared
// byte for byte), plus h2-diag.json there (adapter counts only).
const PRODUCT = process.env.HAZBOT_E2_PRODUCT === "1";
if (PRODUCT && ROOT && FIXES_LABEL === null) throw new Error("HAZBOT_E2_PRODUCT=1 needs HAZBOT_E2_FIXES (plan 018 H2: all,D8-strict)");
// ---- Plan 018, unit RC1 (the measure, reported, not a gate): HAZBOT_E2_RESOURCES=1 (needs HAZBOT_E2_PRODUCT=1) also
// hands the product's scaffold the resource offers (features/resources.ts createResourceReader, one reader per module
// page, as the page mounts one; the flood-diamond card's "exposed" trigger is not fed: no exposed tier is derived here,
// so that card never falls due) as R-resource candidates under the scheduler's budget (flood-scheduler.ts; plan 018 RC2:
// a resource offer no longer counts against maxMoves, and the recurrence card is no longer offered). R-resource
// decisions are tallied apart (rc1-resources.json) and never enter the move tables, so e2-aggregates.json shows what
// the resource offers cost the statement moves. Output to analysis/e3-out/<fixes>+product+resources/ (a new directory:
// H2's pinned outputs are not touched). Without the switch nothing here changes.
const RESOURCES = process.env.HAZBOT_E2_RESOURCES === "1";
// Plan 018, unit RC2 (the owner: "yes to once per student and then remain in the tray"): with resource offers, each
// card and the note arrive once per student (the readers are given the student's arrivals, the R-resource deliveries);
// HAZBOT_E2_RESOURCES_PER_VISIT=1 reads P4 and RC1's rule instead (once per visit), for the measure's comparison, to
// its own output directory. rc1-resources.json gains "deliveriesPerStudent": students by their number of deliveries.
const RESOURCES_PER_VISIT = process.env.HAZBOT_E2_RESOURCES_PER_VISIT === "1";
if (RESOURCES && ROOT && !PRODUCT) throw new Error("HAZBOT_E2_RESOURCES=1 needs HAZBOT_E2_PRODUCT=1 (plan 018 RC1: the measure runs on the product path)");
// ---- Plan 018, unit FT2 (the measure, reported, not a gate): HAZBOT_E2_TRIADS=1 (needs HAZBOT_E2_PRODUCT=1) hands
// the product's scaffold the triad rule (flood-situations.ts FLOOD_TRIAD_ROW): `triadPoseable` as the page's poser
// decides it for a family of three (contracts FLOOD_TRIADS: the target a statement of the page; every sign in
// FLOOD_TRIAD_STATEMENTS; no more signs than three siblings), and the facts' claim rows gain the two reads the rule
// takes: `position.path` (the harness's own positionOf rules, with a moment counted once its time-course entry is in
// the entries shown, so "before the moment" is read by seq as the product reads it) for every claim the page can
// reveal, and `attested` (the harness's attestedBy). R-triad decisions are tallied apart (ft2-triads.json: raised,
// delivered, suppressed by reason, by situation and by triad; counts only, no id) and never enter the move tables,
// so e2-aggregates.json shows what the triads cost the other moves (a replaced R-card is not in the tables). Output
// to analysis/e3-out/<fixes>+product+triads/ (H2's pinned outputs are not touched). Without the switch nothing here
// changes.
const TRIADS = process.env.HAZBOT_E2_TRIADS === "1";
if (TRIADS && ROOT && !PRODUCT) throw new Error("HAZBOT_E2_TRIADS=1 needs HAZBOT_E2_PRODUCT=1 (plan 018 FT2: the measure runs on the product path)");
if (TRIADS && RESOURCES) throw new Error("HAZBOT_E2_TRIADS=1 is measured alone (without HAZBOT_E2_RESOURCES)");
// ---- Plan 018, unit SC1, G1-6 (the measure, reported, not a gate): HAZBOT_E2_FIRSTRUN=1 (needs HAZBOT_E2_PRODUCT=1)
// tallies the cards the product's scheduler delivers (R-card, R-revisit, R-suggest, and R-triad with
// HAZBOT_E2_TRIADS=1) by whether the record had a completed run then (evidence/runs.ts deriveRunCores, as plan 007
// amendment 11 reads it) and whether a run was open (flood's lifecycle): a card delivered before the first completed
// run while a run is open is one the live page refused by amendment 11 before G1-6 (the harness does not model the
// page's posing rules) and poses with situations=1 after it. Counts only, no id, to sc1-first-run.json; output to
// analysis/e3-out/<fixes>+product[+triads]+firstrun/. Without the switch nothing here changes.
const FIRSTRUN = process.env.HAZBOT_E2_FIRSTRUN === "1";
if (FIRSTRUN && ROOT && !PRODUCT) throw new Error("HAZBOT_E2_FIRSTRUN=1 needs HAZBOT_E2_PRODUCT=1 (plan 018 SC1: the measure runs on the product path)");
// The page's family in the measure: three siblings (family=1).
const FT2_FAMILY = 3;
const ft2TriadPoseable = (page: string, id: string): boolean => {
  const t = FLOOD_TRIADS.find((x) => x.id === id);
  if (!t || t.retired || t.signs.length > FT2_FAMILY) return false;
  const target = FLOOD_TRIAD_STATEMENTS.find((r) => r.id === t.target);
  if (!target || !(target.pages as readonly string[]).includes(page)) return false;
  return t.signs.every((x) => FLOOD_TRIAD_STATEMENTS.some((r) => r.id === x.ref));
};
// Reach's page fact depends only on the map and the page (reach.ts pageFact), so it is cached across students.
const PAGE_REVEAL = new Map<string, string>();

// ---- Seen-enough groups: B1's (b1-replay.test.ts CLAIM_SEEN; B1-replay.md section 2), unchanged, plus five.
// Plan 020, unit RS4 (the owner's decisions review, round 3, 2026-12-09, item CLAIM_SEEN: "add the five claims";
// docs/completion/020-RS4.md): + ST-F-012 E, ST-F-013 E, ST-F-016 A, ST-F-017 B, ST-F-033 B, the claim records unit
// CG2 entered, each with its reveal record's `seenEnough` (docs/pedagogy/store/authored/reveal-flood.json), derived as
// B1's were: from the record's `read` (ST-F-013 reads the gauges as ST-F-011 does: E; ST-F-033 reads one run's map past
// the peak while it floods, as ST-F-001: B) or, for a see-counterpart record, its counterpart's (ST-F-012 -> ST-F-013,
// ST-F-016 -> ST-F-014 A, ST-F-017 -> ST-F-033), as ST-F-002 takes ST-F-001's. Before RS4 the harness counted stances on
// them as "a claim no run here can show". scripts/pedagogy-seen-enough.test.mjs checks the table against the records.
type Group = "A" | "B" | "C" | "D" | "E";
const GROUPS: readonly Group[] = ["A", "B", "C", "D", "E"];
const CLAIM_SEEN: Readonly<Record<string, Group>> = {
  "ST-F-001": "B", "ST-F-002": "B", "ST-F-004": "A", "ST-F-005": "A", "ST-F-006": "A", "ST-F-008": "A",
  "ST-F-009": "C", "ST-F-010": "E", "ST-F-011": "E", "ST-F-012": "E", "ST-F-013": "E", "ST-F-014": "A",
  "ST-F-015": "D", "ST-F-016": "A", "ST-F-017": "B", "ST-F-019": "A", "ST-F-020": "E", "ST-F-021": "A",
  "ST-F-023": "A", "ST-F-026": "D", "ST-F-027": "A", "ST-F-028": "A", "ST-F-029": "E", "ST-F-030": "A",
  "ST-F-031": "A", "ST-F-032": "C", "ST-F-033": "B",
};
// A claim is revealable here when it has a seen-enough group. ST-F-034 to 036 have none the logs can show (the
// water-table line is not logged; runoff and the levee-as-bank are not modelled). Whether its produced heading can be
// derived is read from the readers themselves (B1 found ST-F-020 and ST-F-023 not derivable; unit 015-F1 f6, commit
// ebeb14a, made them derivable), so no list is kept here; a claim whose heading is not derivable simply has no moments.
const revealable = (c: string): boolean => CLAIM_SEEN[c] !== undefined;
const FLOODED_ACRES = 1;
const QUIET_MS = 20_000; // design section 7: a quiet interval of 20 s after any student act
const MAX_MOVES = 2; // at most two engine-initiated moves per page visit
const MAX_CARDS = 1; // at most one of them a card
const POINTER = new Set(["SimulationMouseEnter", "SimulationMouseLeave"]);
const RESETS = new Set(["SimulationRestarted", "SimulationReloaded", "TopBarReloadButtonClicked"]);

// Coding coverage (plan 015, "Coding held part-way"; tools/flood-data/c2-lib.mjs).
const FULLY = new Set(["22247", "22250", "22255", "22256", "22258", "22260", "22268", "22269", "22276", "22293", "22301", "22305", "22320", "22355", "22357", "22360", "22362"]);
const PARTLY = new Set(["22295", "22361", "22327", "22358", "22326", "22332", "22348", "22329", "22367", "22379", "22370", "22376", "22384", "22390", "22368", "22392", "22393", "22397", "22403"]);
const codingOf = (q: string): "fully" | "partly" | "other" => (FULLY.has(q) ? "fully" : PARTLY.has(q) ? "partly" : "other");

type Obj = Record<string, unknown>;
const outcomeOf = (e: StudentEventEntry | undefined): Obj | null => {
  const o = (e?.data as { outcome?: unknown } | undefined)?.outcome;
  return typeof o === "object" && o !== null ? (o as Obj) : null;
};
const numOf = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const strOf = (v: unknown): string | null => (typeof v === "string" ? v : null);
const stopHourOf = (days: number | null): number | null => (days === null ? null : (FLOOD_STORM_LENGTHS.find((l) => l.days === days)?.rainStopHour ?? null));
const pageEvents = (entries: readonly EvidenceEntry[], page: string) => entries.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === page);
const keyOf = (page: string, start: StudentEventEntry | undefined | null): string | null => {
  const d = (start?.data ?? null) as Obj | null;
  if (!d) return null;
  const r = strOf(d.rainIntensity);
  const s = numOf(d.stormDuration);
  const w = strOf(d.startingWaterLevel);
  // PA3: the curve of the page the run was run on (ORIGINAL_RUNG), not the page that now serves it.
  const runPage = start ? (ORIGINAL_RUNG.get(start.seq) ?? page) : page;
  return r === null || s === null || w === null ? null : `${runPage}|${r}|${s}|${w}`;
};
const settingsOf = (start: StudentEventEntry): [unknown, unknown, unknown] => {
  const d = (start.data ?? {}) as Obj;
  return [d.rainIntensity, d.stormDuration, d.startingWaterLevel];
};
const gaugeUp = (o: Obj | null): boolean => {
  if (!o) return false;
  const base = (o.baselineGaugeReadings as { gaugeIndex?: number; riverDepth?: number }[] | undefined) ?? [];
  const fin = (o.finalGaugeReadings as { gaugeIndex?: number; riverDepth?: number }[] | undefined) ?? [];
  return fin.some((f) => {
    const b = base.find((x) => x.gaugeIndex === f.gaugeIndex)?.riverDepth;
    return typeof f.riverDepth === "number" && typeof b === "number" && f.riverDepth > b;
  });
};

// ---- B1's curves (analysis/b1-out/curves.json) and its seen-enough test, unchanged.
interface Curve { readonly key: string; readonly peakHour: number; readonly peakArea: number; readonly bracketed: boolean }
function seenOf(o: Obj | null, key: string | null, stormDays: number | null, curves: ReadonlyMap<string, Curve>): Record<Group, boolean> {
  const none = { A: false, B: false, C: false, D: false, E: false };
  const h = numOf(o?.timeInHours);
  const area = numOf(o?.floodAreaAcres);
  if (!o || h === null || area === null) return none;
  const stop = stopHourOf(stormDays);
  const c = key === null ? undefined : curves.get(key);
  let past = false;
  if (c) {
    if (c.peakArea <= FLOODED_ACRES) past = stop !== null && h >= stop;
    else past = h >= (c.bracketed ? c.peakHour : Math.max(c.peakHour, stop ?? Number.POSITIVE_INFINITY));
  }
  const flooded = area > FLOODED_ACRES;
  return { A: past, B: past && flooded, C: stop !== null && h >= stop && flooded, D: past && !flooded && (c?.peakArea ?? 0) > FLOODED_ACRES, E: past && gaugeUp(o) };
}

// ---- Abandoned runs and their cut (B1's cutsOf, unchanged in substance).
interface Cut { readonly page: string; readonly startedSeq: number; readonly endedSeq: number; readonly outcome: Obj | null; readonly seen: Record<Group, boolean> }
function cutsOf(entries: readonly EvidenceEntry[], curves: ReadonlyMap<string, Curve>): Cut[] {
  const out: Cut[] = [];
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  for (const page of PAGES) {
    const events = pageEvents(entries, page);
    for (const ab of deriveFloodFacts(entries, page).abandoned) {
      const end = bySeq.get(ab.endedSeq) as StudentEventEntry;
      const start = bySeq.get(ab.startedSeq) as StudentEventEntry;
      let o = end.name === "SimulationEnded" ? outcomeOf(end) : null;
      if (!o) o = outcomeOf([...events].reverse().find((x) => x.seq > ab.startedSeq && x.seq < ab.endedSeq && x.name === "SimulationStopped"));
      const stormDays = numOf((start.data as Obj | undefined)?.stormDuration);
      out.push({ page, startedSeq: ab.startedSeq, endedSeq: ab.endedSeq, outcome: o, seen: seenOf(o, keyOf(page, start), stormDays, curves) });
    }
  }
  return out;
}
type Variant = "L1" | Group;
function lensEntries(entries: readonly EvidenceEntry[], cuts: readonly Cut[], v: Variant): EvidenceEntry[] {
  if (v === "L1") return [...entries];
  const before = new Map(cuts.filter((c) => c.outcome !== null && c.seen[v]).map((c) => [c.endedSeq, c.outcome!]));
  const out: EvidenceEntry[] = [];
  for (const e of entries) {
    if (e.kind === "abandoned") continue;
    const o = before.get(e.seq);
    if (o) out.push({ seq: 2 * e.seq - 1, at: e.at, rung: e.rung, kind: "student-event", name: "SimulationEnded", data: { reason: "ByItself", outcome: o }, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null } as unknown as EvidenceEntry);
    out.push({ ...e, seq: 2 * e.seq } as EvidenceEntry);
  }
  return out;
}
const runPieceRuns = (p: ClaimRunPiece) => (p.kind === "runs" ? [p.runs[0], p.runs[1]] : [p.run]);
const runPieceT = (p: ClaimRunPiece): number => Math.max(...runPieceRuns(p).map((r) => r.endedSeq));
const seqT = (p: { seq: number }) => p.seq;
const hAt = <P,>(h: ClaimHeading<P>, tOf: (p: P) => number, t: number): ClaimHeading<P> => (h.derivable ? { ...h, pieces: h.pieces.filter((p) => tOf(p) <= t) } : h);

// ---- The claims each page can reveal (the store's reveal `availableOn`, a misconception reading its counterpart's).
const claimRow = (id: string) => MAP.claims.find((c) => c.id === id);
function availableOn(id: string): string[] {
  let r = claimRow(id)?.reveal as { kind: string; counterpart?: string; availableOn?: { page: string }[] } | undefined;
  if (r?.kind === "see-counterpart") r = claimRow(r.counterpart!)?.reveal as typeof r;
  return r?.kind === "conditions" ? (r.availableOn ?? []).map((a) => a.page) : [];
}
const PAGE_CLAIMS: Readonly<Record<string, string[]>> = Object.fromEntries(PAGES.map((p) => [p, MAP.claims.map((c) => c.id).filter((id) => revealable(id) && availableOn(id).includes(p)).sort()]));
function displaysOf(id: string): string[] {
  let r = claimRow(id)!.reveal;
  if (r.kind === "see-counterpart") r = claimRow((r as { counterpart: string }).counterpart)!.reveal;
  return r.kind === "conditions" ? [...new Set(r.read.map((x) => x.display))].sort() : [];
}
// H1, M4: a claim and its counterpart (reveal see-counterpart) are one target. Both directions.
const COUNTERPART: ReadonlyMap<string, string> = new Map(
  MAP.claims.flatMap((c) => {
    const r = c.reveal as { kind: string; counterpart?: string };
    return r.kind === "see-counterpart" && r.counterpart ? [[c.id, r.counterpart] as const, [r.counterpart, c.id] as const] : [];
  }),
);
// H1, M4 (D7's reading): the card poses the knowledge side when both are poseable on the page (the statement's pages);
// otherwise the side that is poseable; with neither, the knowledge side.
const poseableOnPage = (id: string, page: string): boolean => (FLOOD_STATEMENTS as readonly { id: string; pages: readonly string[] }[]).find((s) => s.id === id)?.pages.includes(page) ?? false;
function pairCardClaim(a: string, b: string, page: string): string {
  const [k, m] = claimRow(a)?.nodeKind === "misconception" ? [b, a] : [a, b];
  if (poseableOnPage(k, page)) return k;
  if (poseableOnPage(m, page)) return m;
  return k;
}
const knowledgeSide = (a: string, b: string): string => (claimRow(a)?.nodeKind === "misconception" ? b : a);
// H1, M3: a claim a Flood Explorer run can bear on: a claim record whose reveal is not cannot-show.
const runCanBear = (c: string): boolean => {
  const r = claimRow(c);
  return r !== undefined && r.reveal.kind !== "cannot-show";
};
// H1, D7-signs: an approved sibling sign pair for a claim on a page: a triad not retired, serving the claim, offered on
// the page (its fits.pages), with at least two signs whose wording is approved (wordsInTable), one of them the claim.
const signPairFor = (claim: string, page: string): boolean =>
  PATHS.triads.some(
    (t) => !t.retired && t.serves.includes(claim) && t.fits.pages.includes(page) && t.positions.filter((p) => p.wordsInTable).length >= 2 && t.positions.some((p) => p.ref === claim && p.wordsInTable),
  );

// ---- Data-side inputs
const readJsonl = (f: string): Obj[] => readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Obj);
function readCsv(f: string): Record<string, string>[] {
  const [h, ...ls] = readFileSync(f, "utf8").trim().split("\n");
  const H = h!.split(",");
  return ls.map((l) => {
    const v = l.split(",");
    return Object.fromEntries(H.map((k, i) => [k, v[i] ?? ""]));
  });
}

// ---- Output shapes
type MoveKind = "pose-card-S7" | "revisit-S9b" | "suggest-S2" | "point-display-S4" | "point-slider-S1" | "offer-first-run-P0";
const CARD: ReadonlySet<MoveKind> = new Set(["pose-card-S7", "revisit-S9b", "suggest-S2"]);
// The menu move each kind would be carried as (plan 014's chooser), or null for a move the menu does not have yet.
const MENU_MOVE: Readonly<Record<MoveKind, string | null>> = {
  "pose-card-S7": "pose:flood-card",
  "point-display-S4": "attend:hazbot",
  "point-slider-S1": "attend:hazbot",
  "revisit-S9b": null,
  "suggest-S2": null,
  "offer-first-run-P0": null,
};
const PRIORITY: readonly MoveKind[] = ["revisit-S9b", "pose-card-S7", "suggest-S2", "point-display-S4", "point-slider-S1", "offer-first-run-P0"];
const POSITIONS = ["P0", "P1", "P2", "P3", "P4", "P5", "P6"] as const;
type Position = (typeof POSITIONS)[number];

interface Candidate {
  readonly kind: MoveKind;
  readonly claim: string | null;
  readonly at: number; // trigger time (client ms)
  readonly situation: string;
  readonly contradicted?: boolean;
}

const bump = (o: Record<string, number>, k: string, by = 1) => (o[k] = (o[k] ?? 0) + by);
const sorted = <T,>(o: Record<string, T>): Record<string, T> => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]!]));
const dist = (xs: readonly number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const q = (p: number) => (s.length === 0 ? null : s[Math.floor((s.length - 1) * p)]!);
  const hist: Record<string, number> = {};
  for (const x of s) bump(hist, String(Math.min(x, 5)));
  return { n: s.length, sum: s.reduce((a, b) => a + b, 0), q1: q(0.25), median: q(0.5), q3: q(0.75), max: s[s.length - 1] ?? null, hist };
};

describe.skipIf(!ROOT)("E2: offline check of the flood engine design over the converted records (HAZBOT_FLOOD_DATA)", () => {
  it("runs the situations, triggers, budget, interface prompts and the chooser check; writes on the data side only", () => {
    const AN = path.join(ROOT!, "analysis");
    const recDir = path.join(AN, "records");
    const outDir = FIXES_LABEL === null ? path.join(AN, "e2-out") : path.join(AN, "e3-out", PRODUCT ? `${FIXES_LABEL}+product${RESOURCES ? (RESOURCES_PER_VISIT ? "+resources+per-visit" : "+resources") : ""}${TRIADS ? "+triads" : ""}${FIRSTRUN ? "+firstrun" : ""}` : FIXES_LABEL);
    // FT2 only: the triads' tallies (counts, no id).
    const TR: Record<string, Record<string, number>> = {};
    // SC1 only: cards delivered, by the record's completed runs and an open run then (counts, no id).
    const FR: Record<string, Record<string, number>> = {};
    // RC1 only: the resource offers' tallies (counts, no id).
    const RC: Record<string, Record<string, number>> = {};
    // H2 only: what the adapter did (counts, no id), written beside the aggregates, never into them.
    const H2D: Record<string, number> = {};
    for (const f of [path.join(AN, "b1-out", "curves.json"), path.join(AN, "codes", "merged", "answer-codes.jsonl"), path.join(AN, "c3-out", "page-visits.csv")]) {
      if (!existsSync(f)) throw new Error(`E2 needs ${path.relative(ROOT!, f)} (run B1, the C1 merge and C3 first)`);
    }
    const curves = new Map((JSON.parse(readFileSync(path.join(AN, "b1-out", "curves.json"), "utf8")) as Curve[]).map((c) => [c.key, c]));

    // Student id <-> opaque id (B0's key; used only to join, never written).
    const keyRows = readCsv(path.join(recDir, "key.csv"));
    const opaqueOf = new Map(keyRows.map((r) => [r.student_id!, r.opaque!]));
    const opaques = [...new Set(keyRows.map((r) => r.opaque!))].sort();

    // Rubric candidate claims per question, aliases applied; the question's own page and placement.
    const aliases = (JSON.parse(readFileSync(path.join(REPO, "tools/flood-data/rubrics/prov-aliases.json"), "utf8")) as { aliases: Record<string, { id: string }> }).aliases;
    const alias = (id: string) => aliases[id]?.id ?? id;
    const rubricCache = new Map<string, { claims: string[]; page: string | null; placement: string | null } | null>();
    const rubric = (q: string) => {
      if (!rubricCache.has(q)) {
        const f = path.join(REPO, "tools/flood-data/rubrics", `managed_interactive_${q}.json`);
        if (!existsSync(f)) rubricCache.set(q, null);
        else {
          const j = JSON.parse(readFileSync(f, "utf8")) as { claims?: { id?: string; claim?: string }[]; page_id?: string; placement?: { page_id?: string } | null };
          // PA3: a rubric's page and placement read through the alias table (a question of a4p7 is a4p5's).
          rubricCache.set(q, { claims: (j.claims ?? []).map((c) => alias(String(c.id ?? c.claim))), page: servedPage(j.page_id ?? null), placement: servedPage(j.placement?.page_id ?? null) });
        }
      }
      return rubricCache.get(q)!;
    };
    const kinds = JSON.parse(readFileSync(path.join(REPO, "docs/pedagogy/store/authored/claim-kinds.json"), "utf8")) as { classified: Record<string, { kind: string }> };
    const kindOf = (c: string): string => (claimRow(c) as { claimKind?: string } | undefined)?.claimKind ?? kinds.classified[c]?.kind ?? "no kind (an about statement)";
    const isMisc = (c: string) => claimRow(c)?.nodeKind === "misconception";

    // Stances: settled coded answers (C1's settled episodes: typing in progress is not a stance), per student.
    interface Stance { readonly q: string; readonly t: number; readonly coding: string; readonly claims: Record<string, string>; readonly obs: boolean; readonly reason: boolean; readonly page: string | null; readonly placement: string | null }
    const stancesBy = new Map<string, Stance[]>();
    let settledRows = 0;
    let settledCoded = 0;
    for (const r of readJsonl(path.join(AN, "codes", "merged", "answer-codes.jsonl"))) {
      if (r.role !== "settled") continue;
      settledRows++;
      const src = String(r.code_source);
      const codes = r.codes as Obj | null;
      if (src === "missing" || !codes || src === "auto-blank" || src === "auto-image-text-absent") continue;
      if (codes.response_status !== "substantive") continue;
      settledCoded++;
      const q = String(r.question_id).replace("managed_interactive_", "");
      const rb = rubric(q);
      const claims: Record<string, string> = {};
      for (const [k, v] of Object.entries((codes.claims ?? {}) as Record<string, string>)) if (v !== "not-addressed") claims[alias(k)] = v;
      const support = String(codes.support ?? "none");
      const st: Stance = {
        q, t: Number(Date.parse(String(r.t))), coding: codingOf(q), claims, obs: codes.reports_observation === true,
        reason: ["cites-comparison", "cites-own-run", "cites-given-material", "mechanism-only"].includes(support) || codes.mechanism_stated === true,
        page: rb?.page ?? null, placement: rb?.placement ?? null,
      };
      const s = String(r.student_id);
      (stancesBy.get(s) ?? stancesBy.set(s, []).get(s)!).push(st);
    }
    const studentOfOpaque = new Map([...opaqueOf].map(([s, o]) => [o, s]));
    const visitsCsv = new Map<string, { page: string; t0: number; t1: number }[]>();
    for (const r of readCsv(path.join(AN, "c3-out", "page-visits.csv"))) {
      const l = visitsCsv.get(r.student_id!) ?? visitsCsv.set(r.student_id!, []).get(r.student_id!)!;
      l.push({ page: servedPage(r.page!), t0: Number(r.t0), t1: Number(r.t1) }); // PA3: through the alias table
    }
    for (const l of visitsCsv.values()) l.sort((a, b) => a.t0 - b.t0);

    // ---- Aggregates
    const A = {
      triggers: {} as Record<string, Record<string, { fires: number; visits: number; students: number }>>,
      situations: {} as Record<string, Record<string, { fires: number; visits: number; students: number }>>,
      visitsPerPage: {} as Record<string, number>,
      studentsPerPage: {} as Record<string, number>,
      candidatesPerVisit: [] as number[],
      deliveredPerVisit: [] as number[],
      deliveredPerVisitByPage: {} as Record<string, number[]>,
      candidates: {} as Record<string, Record<string, number>>, // kind -> outcome
      cardsDuringRun: 0,
      periodArmMoments: 0,
      priorityDelivered: {} as Record<string, Record<string, number>>,
      priorityPerVisit: [] as number[],
      chooser: {} as Record<string, Record<string, Record<string, number>>>, // lens -> kind -> result
      deliveredByKindClaimKind: {} as Record<string, Record<string, number>>,
      deliveredByKindPosition: {} as Record<string, Record<string, number>>,
      deliveredByClaim: {} as Record<string, Record<string, number>>,
      perStudent: { situations: [] as number[], delivered: [] as number[], why: [] as number[], evidence: [] as number[], whyFully: [] as number[] },
      why: {} as Record<string, Record<string, number>>,
      evidence: {} as Record<string, Record<string, number>>,
      positionsAtExit: {} as Record<string, Record<string, Record<string, number>>>, // page -> claim -> position
      statedNothing: {} as Record<string, Record<string, number>>, // page -> claim -> students
      kindPaths: {} as Record<string, Record<string, number>>,
      s4Variant: { proposed: { visits: 0, fires: 0 }, refined: { visits: 0, fires: 0 } },
      seenHow: {} as Record<string, Record<string, number>>,
      stanceCoverage: { settledRows: 0, settledCodedSubstantive: 0, stances: 0, stancesFully: 0, stancesPartly: 0, onPage: 0, offPage: 0 },
      studentsWithEvents: 0,
      records: 0,
      refusals: 0,
      // H1 only (written only when a fix is on): what each fix's regression check reads beyond E2's tables.
      h1: {
        deliveredBySituation: {} as Record<string, number>,
        pairBothAtOneMoment: { candidatesS7: 0, candidatesS4: 0, deliveredS7: 0, deliveredS4: 0 },
        cardsDeliveredAtAPause: { pastThePeak: 0, notPastThePeak: 0 },
        heldToTheNextEntry: 0,
        heldOfferedAtTheNextEntry: 0,
        noRunCanShowByClaim: {} as Record<string, Record<string, number>>,
        s2: { narrowRemoved: 0, narrowAdded: 0, pageTestOut: {} as Record<string, number> },
        signs: { s7Candidates: 0, s7CandidatesWithAPair: 0, s7Delivered: 0, s7DeliveredWithAPair: 0, byClaim: {} as Record<string, number> },
      },
    };
    const tally = (bag: Record<string, Record<string, { fires: number; visits: number; students: number }>>, page: string, name: string, fires: number, studentSet: Map<string, Set<string>>, o: string): void => {
      if (fires === 0) return;
      if (page !== "all") tally(bag, "all", name, fires, studentSet, o);
      const row = ((bag[page] ??= {})[name] ??= { fires: 0, visits: 0, students: 0 });
      row.fires += fires;
      row.visits += 1;
      const k = `${page}|${name}`;
      const set = studentSet.get(k) ?? studentSet.set(k, new Set()).get(k)!;
      if (!set.has(o)) {
        set.add(o);
        row.students += 1;
      }
    };
    const trigStudents = new Map<string, Set<string>>();
    const sitStudents = new Map<string, Set<string>>();
    const studentsLines: string[] = [];

    for (const o of opaques) {
      const file = path.join(recDir, o, "record.jsonl");
      if (!existsSync(file)) continue;
      const text = readFileSync(file, "utf8");
      if (text.trim() === "") continue;
      let entries: EvidenceEntry[];
      try {
        entries = [...parseExport(text).entries];
      } catch {
        A.refusals++;
        continue;
      }
      // PA3: the record read on the pages served (servedPage), remembering each changed entry's own page for B1's curves.
      {
        const orig = new Map<number, string>();
        entries = entries.map((e) => {
          const rung = e.rung === null ? null : servedPage(e.rung);
          const entered = e.kind === "rung" ? servedPage(e.enteredRung) : null;
          if (rung === e.rung && (e.kind !== "rung" || entered === e.enteredRung)) return e;
          if (e.rung !== null && rung !== e.rung) orig.set(e.seq, e.rung);
          return { ...e, rung, ...(e.kind === "rung" ? { enteredRung: entered } : {}) } as EvidenceEntry;
        });
        ORIGINAL_RUNG = orig;
      }
      A.records++;
      const student = studentOfOpaque.get(o)!;
      const bySeq = new Map(entries.map((e) => [e.seq, e]));
      const atOf = (seq: number) => bySeq.get(seq)?.at ?? 0;
      const seqAt = (t: number): number => {
        let s = 0;
        for (const e of entries) if (e.at <= t) s = e.seq;
        return s;
      };

      // Readers: L1 (as built) and L3 (B1's seen-enough lens).
      const cuts = cutsOf(entries, curves);
      const derived = new Map<Variant, ClaimEvidenceStates>();
      const variants = new Map<Variant, EvidenceEntry[]>();
      for (const v of ["L1", ...GROUPS] as Variant[]) {
        const le = lensEntries(entries, cuts, v);
        variants.set(v, le);
        derived.set(v, deriveClaimStates(le, MAP)!);
      }
      const l3States: ClaimEvidenceStates = { ...derived.get("A")!, claims: derived.get("A")!.claims.map((c) => (CLAIM_SEEN[c.id] ? { ...c, produced: derived.get(CLAIM_SEEN[c.id]!)!.claims.find((x) => x.id === c.id)!.produced } : c)) };
      const lens = {
        L1: { states: derived.get("L1")!, exps: deriveExperiences(variants.get("L1")!, MAP)!, aff: deriveAffordanceUse(variants.get("L1")!, "flooding-model"), scale: 1 },
        L3: { states: l3States, exps: deriveExperiences(variants.get("A")!, MAP)!, aff: deriveAffordanceUse(variants.get("A")!, "flooding-model"), scale: 2 },
      } as const;
      const pageRevealOf = (c: string, page: string): string => {
        const k = `${page}|${c}`;
        if (!PAGE_REVEAL.has(k)) for (const x of deriveClaimsWithinReach(MAP, PATHS, lens.L1.states, lens.L1.exps, page).claims) PAGE_REVEAL.set(`${page}|${x.id}`, x.page.reveals);
        return PAGE_REVEAL.get(k)!;
      };
      // The lens's states, experiences and affordance use as they stood at `seq`, and reach on the page then.
      const reachAt = (which: "L1" | "L3", page: string, seq: number) => {
        const L = lens[which];
        const t = seq * L.scale;
        const states: ClaimEvidenceStates = { ...L.states, claims: L.states.claims.map((c) => ({ ...c, predicted: hAt(c.predicted, seqT, t), produced: hAt(c.produced, runPieceT, t), consulted: hAt(c.consulted, seqT, t), stated: hAt(c.stated, seqT, t) })) };
        const exps: ExperienceFacts = { ...L.exps, experiences: L.exps.experiences.map((x) => (x.observable ? { ...x, pieces: x.pieces.filter((p) => Math.max(...p.seqs) <= t) } : x)), skills: L.exps.skills.map((x) => (x.observable ? { ...x, pieces: x.pieces.filter((p) => Math.max(...p.seqs) <= t) } : x)) };
        const aff: AffordanceUseFacts = { ...L.aff, affordances: L.aff.affordances.map((a) => (a.observable ? { ...a, pieces: a.pieces.filter((p) => p.seq <= t), used: a.pieces.some((p) => p.seq <= t) } : a)) };
        return { exps, aff, reach: deriveClaimsWithinReach(MAP, PATHS, states, exps, page) };
      };
      // H2: a pick at a moment, checked by the product's checkMomentPick (claims/pick.ts) on the same lens, page and
      // time as the harness's own check below, with the menu derived as the product derives a moment menu
      // (claims/snapshot-part.ts buildMomentMenus: option `atMoment`, only for a claim whose page reveals it in
      // full, in part or as a separate page piece). The menu options, moves table and channel are E2's chooser's
      // (plan 014: `floodProposals`, MOVES, channel `proposal`), so the E2.4 tables keep measuring the same chooser;
      // what is carried is the move's own form (a card: an intent naming the claim; a point: lookAt and pointAt,
      // with no targets, which pick.ts checks by action type alone). A move the harness's menu does not have
      // (MENU_MOVE null) is not checked, as in the harness. The product's answer is written in the harness's words.
      const momentCheckProduct = (which: "L1" | "L3", page: string, claim: string, move: string | null, seq: number, momentClaim: string): string => {
        const { exps, aff, reach } = reachAt(which, page, seq);
        const facts = reach.claims.find((x) => x.id === claim);
        if (!facts) return "moment: not a claim of the map";
        if (move === null) return MOMENT_PAGE_REVEALS.includes(facts.page.reveals) ? "new-move-at-moment" : `moment: page ${facts.page.reveals}`;
        const part = { sim: "flooding-model", page, reach: { claims: reach.claims.map((x) => ({ id: x.id, reveals: x.page.reveals, inReach: x.inReach, outOfReachBecause: x.outOfReachBecause })) }, menus: [], menusFor: [] } as unknown as Parameters<typeof checkMomentPick>[0];
        const menus = MOMENT_PAGE_REVEALS.includes(facts.page.reveals) ? [deriveTransitionMenu(MAP, PATHS, reach, claim, { affordanceUse: aff, experiences: exps, floodProposals: true, atMoment: true })] : [];
        const carried: Carried = move === "attend:hazbot" ? { form: "actions", types: ["lookAt", "pointAt"] } : { form: "intent", target: claim };
        const r: PickCheck = checkMomentPick(part, { claim, move }, carried, { claim: momentClaim }, menus, undefined, "proposal");
        if (r.ok) return "accepted";
        if (r.code === "pick-not-within-reach") {
          const pg = / page \S+ (\S+)$/.exec(r.reason);
          return r.reason.includes("is not a claim of the") ? "moment: not a claim of the map" : pg && r.reason.includes("at its moment") ? `moment: page ${pg[1]}` : `product: ${r.code} (not the moment's claim)`;
        }
        if (r.code === "pick-not-on-menu") return "not-on-menu";
        if (r.code === "pick-not-available") {
          const nn = /cannot be used now: (.+)$/.exec(r.reason);
          return nn ? `not-now:${nn[1]!.split(", ").sort().join("+")}` : `product: ${r.code} (channel)`;
        }
        return `product: ${r.code}`;
      };
      const chooserCheck = (which: "L1" | "L3", page: string, claim: string | null, move: string | null, seq: number, atMoment = false): string => {
        const { exps, aff, reach } = reachAt(which, page, seq);
        // H1, M1 (TD6, the owner's D3 (a)): a pick made at a seen-enough moment about that moment's claim is checked by
        // the moment check, not by reach: the page can reveal the claim (in-full, in-part-only or separate-page-piece),
        // the move is on a menu derived for it with reach's within-reach assertion skipped for that claim only, and the
        // channel and not-now rules are unchanged.
        if (atMoment && claim !== null) {
          const facts = reach.claims.find((x) => x.id === claim);
          if (!facts) return "moment: not a claim of the map";
          if (!["in-full", "in-part-only", "separate-page-piece"].includes(facts.page.reveals)) return `moment: page ${facts.page.reveals}`;
          if (move === null) return "new-move-at-moment";
          const patched = { ...reach, withinReach: reach.withinReach.includes(claim) ? reach.withinReach : [...reach.withinReach, claim], claims: reach.claims.map((x) => (x.id === claim ? { ...x, inReach: true, outOfReachBecause: [] } : x)) };
          const m = deriveTransitionMenu(MAP, PATHS, patched, claim, { affordanceUse: aff, experiences: exps, floodProposals: true });
          const item = m.items.find((i) => i.move === move);
          if (!item) return "not-on-menu";
          return item.notNow.length === 0 ? "accepted" : `not-now:${item.notNow.map((n) => n.kind).sort().join("+")}`;
        }
        const tryClaim = (c: string): string => {
          if (!reach.withinReach.includes(c)) {
            const why = reach.claims.find((x) => x.id === c)?.outOfReachBecause ?? [];
            return `not-within-reach: ${[...new Set(why.map((w) => w.kind))].sort().join("+") || "unknown"}`;
          }
          if (move === null) return "new-move-claim-in-reach";
          const m = deriveTransitionMenu(MAP, PATHS, reach, c, { affordanceUse: aff, experiences: exps, floodProposals: true });
          const item = m.items.find((i) => i.move === move);
          if (!item) return "not-on-menu";
          return item.notNow.length === 0 ? "accepted" : `not-now:${item.notNow.map((n) => n.kind).sort().join("+")}`;
        };
        if (claim !== null) return tryClaim(claim);
        // No claim named by the situation: the chooser could pick any claim the page can reveal.
        const results = PAGE_CLAIMS[page]!.map(tryClaim);
        if (results.includes("accepted")) return "accepted";
        if (results.includes("new-move-claim-in-reach")) return "new-move-claim-in-reach";
        return results.find((r) => !r.startsWith("not-within-reach")) ?? (results.length ? "not-within-reach: no page claim in reach" : "not-within-reach: the page reveals no claim");
      };

      // ---- Visits (B0's rung entries) and their leave time.
      interface Visit { page: string; startSeq: number; endSeq: number; startAt: number; lastAt: number; leaveAt: number; n: number }
      const visits: Visit[] = [];
      const pvRows = visitsCsv.get(student) ?? [];
      const nOf: Record<string, number> = {};
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i]!;
        if (e.kind !== "rung") continue;
        let j = i + 1;
        while (j < entries.length && entries[j]!.kind !== "rung") j++;
        const last = entries[j - 1]!;
        const page = e.enteredRung;
        if (!PAGES.includes(page)) continue;
        const nextRungAt = j < entries.length ? entries[j]!.at : Number.POSITIVE_INFINITY;
        const other = pvRows.find((r) => r.page !== page && r.t0 > last.at);
        const leaveAt = Math.min(nextRungAt, other?.t0 ?? last.at);
        visits.push({ page, startSeq: e.seq, endSeq: last.seq, startAt: e.at, lastAt: last.at, leaveAt: Math.max(leaveAt, last.at), n: (nOf[page] = (nOf[page] ?? 0) + 1) });
      }
      const visitOfSeq = (seq: number) => visits.find((v) => v.startSeq <= seq && seq <= v.endSeq) ?? null;
      const visitOfTime = (page: string, t: number) => visits.find((v) => v.page === page && v.startAt <= t && t < v.leaveAt) ?? null;

      // ---- Runs per page (the facts' rule: one lifecycle per page, across visits).
      interface Run { page: string; startedSeq: number; endSeq: number | null; how: "natural" | "cut" | "open"; settings: [unknown, unknown, unknown]; pastPeakPauseSeq: number | null; seenAtEndA: boolean }
      const runs: Run[] = [];
      const running: Record<string, { from: number; to: number }[]> = {};
      const pauses: { page: string; seq: number; runStart: number; seen: Record<Group, boolean> }[] = [];
      for (const page of PAGES) {
        const tr = createFloodRunTracker();
        let open: Run | null = null;
        let runAt: number | null = null;
        const iv = (running[page] = [] as { from: number; to: number }[]);
        for (const e of entries) {
          if (e.kind === "rung") {
            if (runAt !== null) iv.push({ from: runAt, to: e.at });
            runAt = null;
            continue;
          }
          if (e.kind !== "student-event" || e.rung !== page) continue;
          const t = tr.observe(e.name, e.data, e.seq);
          if (t.kind === "started") {
            open = { page, startedSeq: e.seq, endSeq: null, how: "open", settings: settingsOf(e), pastPeakPauseSeq: null, seenAtEndA: false };
            runs.push(open);
          }
          if (e.name === "SimulationStarted" && tr.openSeq !== null && runAt === null) runAt = e.at;
          if (e.name === "SimulationStopped" || e.name === "SimulationEnded" || RESETS.has(e.name)) {
            if (runAt !== null) iv.push({ from: runAt, to: e.at });
            runAt = null;
          }
          if (e.name === "SimulationStopped" && open && tr.openSeq === open.startedSeq) {
            const start = bySeq.get(open.startedSeq) as StudentEventEntry;
            const seen = seenOf(outcomeOf(e), keyOf(page, start), numOf((start.data as Obj | undefined)?.stormDuration), curves);
            pauses.push({ page, seq: e.seq, runStart: open.startedSeq, seen });
            if (seen.A && open.pastPeakPauseSeq === null) open.pastPeakPauseSeq = e.seq;
          }
          if (t.kind === "completed" && open) {
            open.endSeq = e.seq;
            open.how = "natural";
            open.seenAtEndA = true;
            open = null;
          } else if (t.kind === "abandoned" && open) {
            open.endSeq = e.seq;
            open.how = "cut";
            open.seenAtEndA = cuts.find((c) => c.startedSeq === open!.startedSeq)?.seen.A ?? false;
            open = null;
          }
        }
        if (runAt !== null) iv.push({ from: runAt, to: Number.POSITIVE_INFINITY });
      }
      const runningAt = (page: string, t: number) => (running[page] ?? []).some((r) => r.from <= t && t < r.to);
      // H1 amendment (D8-strict, for H2): the product's rule. A card waits while a run is running, and also while the
      // page's run is open but not running (a pause, or a run left open) unless that run was paused past the peak.
      const openRunAt = (page: string, t: number) => runs.find((r) => r.page === page && atOf(r.startedSeq) <= t && (r.endSeq === null || atOf(r.endSeq) > t));
      const cardBlocked = (page: string, t: number): boolean => {
        if (runningAt(page, t)) return true;
        if (!fix("D8-strict")) return false;
        const r = openRunAt(page, t);
        return !!r && !pauses.some((p) => p.runStart === r.startedSeq && p.seen.A && atOf(p.seq) <= t);
      };
      const pageTimes = new Map<string, number[]>();
      const nextUnblocked = (page: string, t: number): number => {
        if (!cardBlocked(page, t)) return t;
        let ts = pageTimes.get(page);
        if (!ts) pageTimes.set(page, (ts = [...new Set(entries.filter((e) => e.kind === "rung" || e.rung === page).map((e) => e.at))].sort((a, b) => a - b)));
        for (const x of ts) if (x > t && !cardBlocked(page, x)) return x;
        return Number.POSITIVE_INFINITY;
      };
      const nextNotRunning = (page: string, t: number) => (running[page] ?? []).find((r) => r.from <= t && t < r.to)?.to ?? t;

      // ---- Seen-enough moments: every L3 produced piece, timed at the first pause that met the claim's group
      // during its run(s), else the run's end or cut. One per claim per run.
      interface Moment { claim: string; page: string; seq: number; at: number; how: "pause" | "natural end" | "cut"; runStarts: number[]; lastStart: number; attended: boolean; attendedRefined: boolean }
      const moments: Moment[] = [];
      const seenKey = new Set<string>();
      for (const c of l3States.claims) {
        if (!revealable(c.id) || !c.produced.derivable) continue;
        const g = CLAIM_SEEN[c.id]!;
        // Answer f5 (unit 015-F1, commit 5ab4f59): a time-period piece is listed only once every arm has a run, but it
        // carries its own run's time. So such a moment is no earlier than the time the last arm was first met.
        const firstByArm = new Map<string, number>();
        for (const p of c.produced.pieces) {
          if (p.kind !== "separate-page-run") continue;
          const k = JSON.stringify((p as { arm?: unknown }).arm ?? null);
          const t = Math.ceil(p.run.endedSeq / 2);
          firstByArm.set(k, Math.min(firstByArm.get(k) ?? Number.POSITIVE_INFINITY, t));
        }
        const armsComplete = firstByArm.size > 0 ? Math.max(...firstByArm.values()) : 0;
        if (armsComplete > 0) A.periodArmMoments++;
        for (const p of c.produced.pieces) {
          const rs = runPieceRuns(p).map((r) => ({ page: r.page, start: Math.ceil(r.startedSeq / 2), end: Math.ceil(r.endedSeq / 2) }));
          let seq = 0;
          let how: Moment["how"] = "cut";
          for (const r of rs) {
            const pz = pauses.find((x) => x.page === r.page && x.runStart === r.start && x.seq < r.end && x.seen[g]);
            const endE = bySeq.get(r.end) as StudentEventEntry | undefined;
            const natural = endE?.name === "SimulationEnded" && (endE.data as Obj | undefined)?.reason === "ByItself";
            const s = pz ? pz.seq : r.end;
            if (s >= seq) {
              seq = s;
              how = pz ? "pause" : natural ? "natural end" : "cut";
            }
          }
          let collapsed = false;
          if (p.kind === "separate-page-run" && armsComplete > seq) {
            seq = armsComplete;
            collapsed = true;
            const endE = bySeq.get(armsComplete) as StudentEventEntry | undefined;
            how = endE?.name === "SimulationEnded" && (endE.data as Obj | undefined)?.reason === "ByItself" ? "natural end" : "cut";
          }
          const last = rs.reduce((a, b) => (b.end > a.end ? b : a));
          const k = collapsed ? `${c.id}|arms-complete` : `${c.id}|${last.start}`;
          if (seenKey.has(k)) continue;
          seenKey.add(k);
          // Attention before the moment within the run (B1's signals: the claim's display, the time slider, a pause
          // that met the group) and, refined, the claim's display already showing (the graph is open on load).
          const disp = displaysOf(c.id);
          let attended = false;
          let tab: string | null = null;
          const v = visitOfSeq(seq);
          for (const e of entries) {
            if (v && e.seq < v.startSeq) continue;
            if (e.seq > seq) break;
            if (e.kind !== "student-event" || e.rung !== last.page) continue;
            const value = (e.data as { value?: unknown } | null | undefined)?.value;
            if (e.name === "SidePanelTabChanged" && typeof value === "string") tab = value;
            if (e.seq <= last.start) continue;
            if (e.name === "SidePanelTabChanged" && typeof value === "string" && disp.includes(value)) attended = true;
            if (e.name === "MapLayerChanged" && disp.includes("maps")) attended = true;
            if (e.name === "TimeSliderChanged") attended = true;
            if (e.name === "SimulationStopped" && pauses.some((x) => x.seq === e.seq && x.seen[g])) attended = true;
          }
          const showing = tab ?? "graph";
          // The moment happens on the page where the last arm was completed when that is later than the piece's run.
          const momentPage = collapsed ? ((bySeq.get(seq)?.rung as string | null) ?? last.page) : last.page;
          moments.push({ claim: c.id, page: momentPage, seq, at: atOf(seq), how, runStarts: rs.map((r) => r.start), lastStart: last.start, attended, attendedRefined: attended || disp.includes(showing) });
        }
      }
      moments.sort((a, b) => a.seq - b.seq || a.claim.localeCompare(b.claim));
      for (const m of moments) bump((A.seenHow[m.page] ??= {}), m.how);
      const exposedBefore = (c: string, t: number) => moments.some((m) => m.claim === c && m.at <= t);

      // ---- Stances (coded settled answers), placed on the page visit they were saved in.
      const myStances = (stancesBy.get(student) ?? []).slice().sort((a, b) => a.t - b.t || a.q.localeCompare(b.q));
      interface PlacedStance extends Stance { visit: Visit | null }
      const placed: PlacedStance[] = myStances.map((s) => ({ ...s, visit: s.page && PAGES.includes(s.page) ? visitOfTime(s.page, s.t) : null }));
      const saves = readJsonl(path.join(recDir, o, "answers.jsonl")).map((s) => ({ at: Number(s.at), page: servedPage(strOf(s.page)) })); // PA3: alias

      // ---- Path position of a claim on a page at time t.
      const runsOn = (page: string, t: number) => runs.filter((r) => r.page === page && atOf(r.startedSeq) <= t);
      const severalTogether = (page: string, t: number): boolean => {
        const rs = runsOn(page, t);
        let several = false;
        let one = false;
        for (let i = 0; i < rs.length; i++)
          for (let j = i + 1; j < rs.length; j++) {
            const d = rs[i]!.settings.filter((x, k) => x !== rs[j]!.settings[k]).length;
            if (d === 1) one = true;
            if (d >= 2 && j === i + 1) several = true;
          }
        return several && !one;
      };
      const attestedBy = (c: string, t: number, page: string) =>
        placed.some((s) => s.claims[c] === "asserted" && s.obs && s.t <= t && (s.page === page || s.placement === page) && exposedBefore(c, s.t));
      const positionOf = (c: string, page: string, t: number, attestCutoff = t): Position => {
        if (attestedBy(c, attestCutoff, page)) return "P6";
        const ms = moments.filter((m) => m.claim === c && m.page === page && m.at <= t);
        if (ms.length > 0) return ms.some((m) => m.attended) ? "P5" : "P4";
        const rs = runsOn(page, t);
        if (rs.length === 0) return "P0";
        if (severalTogether(page, t)) return "P3";
        const anySeen = rs.some((r) => (r.endSeq !== null && atOf(r.endSeq) <= t && r.seenAtEndA) || (r.pastPeakPauseSeq !== null && atOf(r.pastPeakPauseSeq) <= t));
        return anySeen ? "P2" : "P1";
      };

      // ---- Interface prompts at every stance (answers e1, e2): "Why?" always; the evidence request after agree or
      // disagree. Not engine moves: they belong to the surface where the stance was taken.
      let whyN = 0;
      let whyFullyN = 0;
      let evidenceN = 0;
      for (const s of placed) {
        const ids = Object.keys(s.claims).sort();
        if (ids.length === 0) continue;
        A.stanceCoverage.stances += ids.length;
        if (s.coding === "fully") A.stanceCoverage.stancesFully += ids.length;
        if (s.coding === "partly") A.stanceCoverage.stancesPartly += ids.length;
        if (s.visit) A.stanceCoverage.onPage += 1;
        else A.stanceCoverage.offPage += 1;
        whyN += 1;
        if (s.coding === "fully") whyFullyN += 1;
        const w = (A.why[`answers|${s.coding}`] ??= {});
        bump(w, "answers");
        if (s.reason) bump(w, "alreadyGivesAReason");
        if (s.visit) bump(w, "onSimulationPage");
        for (const c of ids) {
          const v = s.claims[c]!;
          bump((A.why[`byKind|${s.coding}`] ??= {}), kindOf(c));
          bump((A.why[`byStance|${s.coding}`] ??= {}), v);
          bump((A.why[`byClaim|${s.coding}`] ??= {}), c);
          const onPage = s.page && PAGES.includes(s.page) ? s.page : s.placement && PAGES.includes(s.placement) ? s.placement : null;
          if (revealable(c) && onPage && PAGE_CLAIMS[onPage]!.includes(c)) bump((A.why[`byPosition|${s.coding}`] ??= {}), positionOf(c, onPage, s.t));
          else bump((A.why[`byPosition|${s.coding}`] ??= {}), "no page that can reveal it");
          if (v !== "asserted" && v !== "denied") continue;
          // H1, M3 (D6): the evidence request only after a stance on a claim a Flood Explorer run can bear on; for the
          // rest "Why?" (counted above) stands alone.
          if (fix("M3") && !runCanBear(c)) continue;
          evidenceN += 1;
          const ev = (A.evidence[s.coding] ??= {});
          bump(ev, "asked");
          bump((A.evidence[`byKind|${s.coding}`] ??= {}), kindOf(c));
          if (!revealable(c)) {
            bump(ev, "claimNoRunHereCanShow");
            // H1 amendment (M3): which claims the residual requests are about, so the check excluding ST-F-034 is mechanical.
            if (FIXES_ON) bump((A.h1.noRunCanShowByClaim[s.coding] ??= {}), c);
          }
          else if (exposedBefore(c, s.t)) {
            bump(ev, "exposedBefore");
            if (s.obs) bump(ev, "exposedBeforeAndReportsObservation");
          } else {
            bump(ev, "nothingBehindIt");
            if (onPage) {
              const pos = positionOf(c, onPage, s.t);
              bump((A.evidence[`nothingBehindIt|position|${s.coding}`] ??= {}), pos);
            }
          }
        }
      }
      A.perStudent.why.push(whyN);
      A.perStudent.whyFully.push(whyFullyN);
      A.perStudent.evidence.push(evidenceN);

      // ---- H2: the product path. The product's scaffold (createFloodScaffold: T1's trigger reader, S1's rows, S1's
      // scheduler with S2's additions, FLOOD_SCAFFOLD_DEFAULTS) is shown the record entry by entry, with synthetic
      // entries for what the converted records lack, all renumbered in record order:
      //  - a `time-course` entry right after each entry that anchors a read: every pause of an open run (readAt
      //    "pause"; its conditions are the harness's seenOf groups, so a pause meeting A fires `paused-past-peak`),
      //    every run end and cut (its series, so S1 and S2 are decided there; a natural end meets A, a cut the
      //    groups of its recorded outcome), and every harness moment (each moment is carried by the read at its
      //    entry, so the trigger reader fires `seen-enough` there; its run is the moment's last run, `with` the others);
      //  - a `statement` answer (agree for asserted, disagree for denied, wonder otherwise; rung null) for every
      //    coded stance with exactly one claim, placed immediately before the first run end or cut at or after its
      //    time and stamped with that entry's time (the harness's S2 reads `s.t <= run end`), so R-suggest reads the
      //    last card answer as M9 has it. Placed there because a statement answer is an act for the product
      //    (isFloodStudentAct) while the harness counts no answer save as an act unless the save names the visit's
      //    page; at a run end (itself an act at that time) it moves no quiet interval and no first act;
      //  - a `thinking` entry for every answer save the harness counts as an act (on the visit's page, inside the
      //    visit), placed after the entries at or before its time.
      // The facts the product reads are injected through the options S1 provides for this: `seenEnough` (reads,
      // moments, and each leave with a run open, its conditions met by reads before the leave, as F2 defines it),
      // `facts` (those, plus each claim's stances as of the entry's time: every coded stance, as the harness's
      // revisit reads them), `pageReveals` (the harness's reach page fact). Deliveries: before each entry every
      // candidate due before it is delivered (at or before it for an entry that is not an act, as
      // replayFloodScaffold does), but only before the harness's leave time of the visit (C3's page visits); at the
      // record's end a synthetic page leave decides what is still pending. Only candidates of the nine module pages
      // inside a harness visit are counted (the live scaffold mounts on those pages only).
      interface Decided { c: Candidate; delivered: boolean; why: string; T: number; momentClaim: string | null }
      const prod = new Map<number, { decided: Decided[]; heldOffered: number; held: number }>();
      if (PRODUCT) {
        const KIND: Readonly<Record<FloodSituationRowId, MoveKind>> = { "R-revisit": "revisit-S9b", "R-card": "pose-card-S7", "R-suggest": "suggest-S2", "R-display": "point-display-S4", "R-slider": "point-slider-S1", "R-first-run": "offer-first-run-P0" };
        const groupsOf = (seen: Record<Group, boolean>) => GROUPS.filter((g) => seen[g]);
        // Anchors: original seq -> page -> what its time-course carries.
        interface Anchor { page: string; read: { start: number; how: "pause" | "natural end" | "cut"; conditions: Group[] } | null; end: boolean; moments: Moment[] }
        const anchors = new Map<number, Map<string, Anchor>>();
        const anchorOf = (seq: number, page: string): Anchor => {
          const m = anchors.get(seq) ?? anchors.set(seq, new Map()).get(seq)!;
          return m.get(page) ?? m.set(page, { page, read: null, end: false, moments: [] }).get(page)!;
        };
        for (const p of pauses) anchorOf(p.seq, p.page).read = { start: p.runStart, how: "pause", conditions: groupsOf(p.seen) };
        for (const r of runs) {
          if (r.endSeq === null) continue;
          const a = anchorOf(r.endSeq, r.page);
          a.end = true;
          const cut = cuts.find((c) => c.startedSeq === r.startedSeq);
          a.read = { start: r.startedSeq, how: r.how === "natural" ? "natural end" : "cut", conditions: r.how === "natural" ? ["A"] : cut ? groupsOf(cut.seen) : [] };
        }
        for (const m of moments) anchorOf(m.seq, m.page).moments.push(m);
        // Injected stance answers and act saves, by time.
        const stmts = placed.filter((s) => Object.keys(s.claims).length === 1).map((s) => ({ t: s.t, claim: Object.keys(s.claims)[0]!, v: s.claims[Object.keys(s.claims)[0]!]! }));
        const actSaves = saves.filter((s) => visits.some((v) => s.page === v.page && s.at >= v.startAt && s.at < v.leaveAt)).map((s) => s.at).sort((a, b) => a - b);
        const aug: EvidenceEntry[] = [];
        const nseq = new Map<number, number>();
        const reads: { seq: number; courseSeq: number; startedSeq: number; how: "pause" | "natural end" | "cut"; hour: number; staleHours: null; conditions: Group[]; page: string }[] = [];
        const pendingMoments: { m: Moment; courseSeq: number; anchor: number }[] = [];
        const push = (e: Obj): number => {
          const seq = aug.length + 1;
          aug.push({ ...e, seq } as unknown as EvidenceEntry);
          return seq;
        };
        let si = 0;
        let ti = 0;
        const endSeqs = new Set(runs.flatMap((r) => (r.endSeq === null ? [] : [r.endSeq])));
        for (let i = 0; i < entries.length; i++) {
          const e = entries[i]!;
          if (endSeqs.has(e.seq)) {
            if (!isFloodStudentAct(e)) bump(H2D, "run ends that are not a student act");
            while (si < stmts.length && stmts[si]!.t <= e.at) {
              const s = stmts[si++]!;
              const response = s.v === "asserted" ? "agree" : s.v === "denied" ? "disagree" : "wonder";
              const seq = aug.length + 1;
              push({ at: e.at, rung: null, kind: "statement", statementId: s.claim, posedSeq: seq, response, actor: "student", assistance: "unaided", supportSeq: null, causeSeq: null });
              bump(H2D, "statements injected");
            }
          }
          const ns = push(e as unknown as Obj);
          nseq.set(e.seq, ns);
          for (const a of (anchors.get(e.seq) ?? new Map<string, Anchor>()).values()) {
            const readAt = a.read?.how === "pause" ? { readAt: "pause" } : a.read?.how === "cut" ? { readAt: "cut" } : {};
            const cs = push({ at: e.at, rung: a.page, kind: "time-course", endedSeq: ns, ...readAt, actor: "system", assistance: "unaided", supportSeq: null, causeSeq: null });
            bump(H2D, "time-course entries injected");
            if (a.read) reads.push({ seq: ns, courseSeq: cs, startedSeq: a.read.start, how: a.read.how, hour: 0, staleHours: null, conditions: a.read.conditions, page: a.page });
            for (const m of a.moments) pendingMoments.push({ m, courseSeq: cs, anchor: ns });
          }
          const nextAt = i + 1 < entries.length ? entries[i + 1]!.at : Number.POSITIVE_INFINITY;
          while (ti < actSaves.length && actSaves[ti]! < nextAt) {
            push({ at: actSaves[ti++]!, rung: null, kind: "thinking", actor: "student", assistance: "unaided", supportSeq: null, causeSeq: null });
            bump(H2D, "act saves injected");
          }
        }
        bump(H2D, "statements after the last run end (not injected: no close reads them)", stmts.length - si);
        // Stance answers the harness would not count as acts (outside every visit of their own page), for the note.
        // Read starts in the renumbered record (the run's start entry is an original entry).
        const rs = (seq: number) => nseq.get(seq)!;
        const productReads = reads.map((r) => ({ ...r, startedSeq: rs(r.startedSeq) }));
        const productMoments = pendingMoments.map(({ m, courseSeq, anchor }) => ({
          claim: m.claim, condition: CLAIM_SEEN[m.claim]!, startedSeq: rs(m.lastStart), run: null, seq: anchor, courseSeq, hour: 0, how: m.how, staleHours: null,
          with: m.runStarts.filter((x) => x !== m.lastStart).map(rs).sort((a, b) => a - b), page: m.page,
        }));
        // Leaves with a run open: the visit's next `rung` entry; conditions met by reads before the leave (F2).
        const leftOpen: { leftSeq: number; startedSeq: number; paused: boolean; conditionsMet: Group[] }[] = [];
        const endRung = aug.length + 1;
        for (const v of visits) {
          const idx = entries.findIndex((x) => x.seq === v.endSeq);
          const leftSeq = idx + 1 < entries.length ? nseq.get(entries[idx + 1]!.seq)! : endRung;
          const r = runs.find((x) => x.page === v.page && x.startedSeq <= v.endSeq && (x.endSeq === null || x.endSeq > v.endSeq));
          if (!r) continue;
          const met = pauses.some((p) => p.runStart === r.startedSeq && p.seen.A && p.seq <= v.endSeq);
          leftOpen.push({ leftSeq, startedSeq: rs(r.startedSeq), paused: false, conditionsMet: met ? ["A"] : [] });
        }
        const stanceRows = (t: number, page: string): FloodSituationFacts["claimTiers"] => {
          const rows = new Map<string, { seq: number; response: string }[]>();
          let n = 0;
          for (const s of placed) {
            if (s.t > t) continue;
            for (const c of Object.keys(s.claims)) (rows.get(c) ?? rows.set(c, []).get(c)!).push({ seq: -1e9 + n++, response: s.claims[c] === "asserted" ? "agree" : s.claims[c] === "denied" ? "disagree" : "wonder" });
          }
          if (TRIADS) return triadRows(rows, t, page);
          return { page, claims: [...rows].map(([id, stances]) => ({ id, stances, kind: null, position: { pageCanReveal: false, path: null, position: null } })) } as unknown as FloodSituationFacts["claimTiers"];
        };
        // FT2: the triads delivered to this student so far (see `triadsShown` below).
        const triadsDelivered = new Set<string>();
        // FT2: the rows the triad rule reads (see the switch's header). `lastSeqOf` is set by `facts` before each call.
        let lastSeqOf = 0;
        const triadPath = (c: string, page: string, t: number): Position => {
          if (attestedBy(c, t, page)) return "P6";
          const ms = pendingMoments.filter((x) => x.m.claim === c && x.m.page === page && x.courseSeq <= lastSeqOf);
          if (ms.length > 0) return ms.some((x) => x.m.attended) ? "P5" : "P4";
          const rs = runsOn(page, t);
          if (rs.length === 0) return "P0";
          if (severalTogether(page, t)) return "P3";
          const anySeen = rs.some((r) => (r.endSeq !== null && atOf(r.endSeq) <= t && r.seenAtEndA) || (r.pastPeakPauseSeq !== null && atOf(r.pastPeakPauseSeq) <= t));
          return anySeen ? "P2" : "P1";
        };
        const triadRows = (rows: Map<string, { seq: number; response: string }[]>, t: number, page: string): FloodSituationFacts["claimTiers"] => {
          const ids = [...new Set([...rows.keys(), ...MAP.claims.map((c) => c.id)])].sort();
          const canReveal = PAGE_CLAIMS[page] ?? [];
          return {
            page,
            claims: ids.map((id) => ({
              id,
              stances: rows.get(id) ?? [],
              kind: null,
              attested: PAGES.includes(page) && attestedBy(id, t, page) ? [{ harness: true }] : [],
              position: { pageCanReveal: canReveal.includes(id), path: canReveal.includes(id) ? triadPath(id, page, t) : null, position: null },
            })),
          } as unknown as FloodSituationFacts["claimTiers"];
        };
        const seenEnoughOf = (es: readonly EvidenceEntry[], page: string): FloodSituationFacts["seenEnough"] => {
          const last = es[es.length - 1]?.seq ?? 0;
          return {
            reads: productReads.filter((r) => r.courseSeq <= last && r.page === page),
            moments: productMoments.filter((m) => m.courseSeq <= last && m.page === page),
            visits: [],
            leftOpen: leftOpen.filter((l) => l.leftSeq <= last),
          } as unknown as FloodSituationFacts["seenEnough"];
        };
        // RC1: one resource reader per module page, as the page mounts one (its `entries` argument feeds only the
        // exposed trigger, which is not fed here).
        // RC2: the student's arrivals (delivered R-resource offers), so each card and the note arrive once per student.
        const arrivedS = new Set<string>();
        let deliveriesS = 0;
        const readers = RESOURCES ? PAGES.map((pg) => createResourceReader(pg, FLOOD_RESOURCES, { exposedOf: () => new Set(), arrived: () => arrivedS, once: RESOURCES_PER_VISIT ? "visit" : "student" })) : [];
        const resourceOffers: FloodResourceOffers = {
          observe(e) {
            const ids: string[] = [];
            for (const r of readers) {
              const got = r.observe(e, []);
              for (const d of got.due) {
                if (d.kind === "dispute") bump((RC.disputesRaised ??= {}), d.offer);
                else ids.push(d.offer);
              }
              for (const w of got.withheld) bump((RC.withheldAsContradicting ??= {}), w.offer);
            }
            return ids;
          },
        };
        const scaffold = createFloodScaffold({
          ...(RESOURCES ? { resources: resourceOffers } : {}),
          seenEnough: seenEnoughOf,
          facts: (es, page) => {
            lastSeqOf = es[es.length - 1]?.seq ?? 0;
            return { seenEnough: seenEnoughOf(es, page), claimTiers: stanceRows(es[es.length - 1]?.at ?? 0, page) };
          },
          // FT2: a delivered triad is put up on the live page (a showSigns in the record, which the rule reads as
          // shown: once per student); the converted records hold none, so the harness tells the rule what it delivered.
          ...(TRIADS ? { triadPoseable: ft2TriadPoseable, triadsShown: () => triadsDelivered } : {}),
          pageReveals: (page, claim) => pageRevealOf(claim, page) ?? null,
        });
        // Drive it; attribute decisions to harness visits.
        const visitOfRung = new Map(visits.map((v, i) => [nseq.get(v.startSeq)!, i]));
        let cur: number | null = null;
        const heldBy = new Map<string, number>();
        const slot = (i: number) => prod.get(i) ?? prod.set(i, { decided: [], heldOffered: 0, held: 0 }).get(i)!;
        // SC1 (HAZBOT_E2_FIRSTRUN=1): the record's first completed run (amendment 11's reading), and flood's run
        // lifecycle over the entries observed so far.
        const firstEnd = FIRSTRUN ? (deriveRunCores(aug, floodRunLifecycle)[0]?.core.endedSeq ?? null) : null;
        let completedSeen = false;
        const frTracker = floodRunLifecycle.create();
        const take = (ds: readonly FloodDecision[]) => {
          for (const d of ds) {
            const c: FloodCandidate = d.candidate;
            if (FIRSTRUN && c.card && d.outcome === "delivered" && cur !== null && PAGES.includes(c.page) && visits[cur]!.page === c.page) {
              const k = completedSeen ? "after a completed run" : frTracker.openSeq !== null ? "before any completed run, a run open (paused past the peak)" : "before any completed run, no run open";
              bump((FR[`delivered:${c.row}`] ??= {}), k);
              bump((FR.deliveredCards ??= {}), k);
            }
            if (c.row === "R-resource") {
              // RC1: tallied apart, never in the move tables.
              const inVisit = cur !== null && PAGES.includes(c.page) && visits[cur]!.page === c.page;
              const k = !inVisit ? "outside a harness visit (not counted)" : d.outcome === "delivered" ? "delivered" : `${d.outcome}: ${d.why ?? ""}`;
              bump((RC.resourceDecisions ??= {}), k);
              if (d.outcome === "delivered" && c.resource !== undefined) {
                arrivedS.add(c.resource);
                deliveriesS++;
              }
              if (inVisit) bump((RC[`offer:${c.resource}`] ??= {}), d.outcome === "delivered" ? "delivered" : `${d.outcome}: ${d.why ?? ""}`);
              continue;
            }
            if (c.row === "R-triad") {
              // FT2: tallied apart, never in the move tables.
              const inVisit = cur !== null && PAGES.includes(c.page) && visits[cur]!.page === c.page;
              const k = !inVisit ? "outside a harness visit (not counted)" : d.outcome === "delivered" ? "delivered" : `${d.outcome}: ${d.why ?? ""}`;
              bump((TR.triadDecisions ??= {}), k);
              if (inVisit) {
                bump((TR[`situation:${c.situation}`] ??= {}), d.outcome === "delivered" ? "delivered" : `${d.outcome}: ${d.why ?? ""}`);
                bump((TR[`triad:${c.triad}`] ??= {}), d.outcome === "delivered" ? "delivered" : `${d.outcome}: ${d.why ?? ""}`);
                if (d.outcome === "delivered") bump((TR.deliveredByPage ??= {}), c.page);
                if (d.outcome === "delivered" && c.triad !== undefined) triadsDelivered.add(c.triad);
              }
              continue;
            }
            if (cur === null || !PAGES.includes(c.page) || visits[cur]!.page !== c.page) {
              bump(H2D, "decisions outside a harness visit (not counted)");
              continue;
            }
            const why = d.outcome === "delivered" ? "" : d.why === "did it unaided first (a run started)" ? "student did it unaided first (a run started)" : d.why === "did it unaided first (looked)" ? "student did it unaided first (looked)" : (d.why ?? `product: ${d.outcome}`);
            if (d.why === "held: offered at the next entry") {
              slot(cur).held++;
              heldBy.set(c.page, (heldBy.get(c.page) ?? 0) + 1);
            }
            slot(cur).decided.push({ c: { kind: KIND[c.row as FloodSituationRowId], claim: c.claim, at: c.at, situation: c.situation }, delivered: d.outcome === "delivered", why, T: d.at, momentClaim: c.check === "moment" ? (c.moment?.claim ?? c.claim) : null });
          }
        };
        const deliverBefore = (e: { at: number } | null, act: boolean) => {
          const cap = cur === null ? Number.POSITIVE_INFINITY : visits[cur]!.leaveAt;
          for (let t = scaffold.nextDue(); t !== null && t < cap && (e === null || t < e.at || (!act && t <= e.at)); t = scaffold.nextDue()) take(scaffold.deliver(t));
        };
        for (const e of aug) {
          deliverBefore(e, isFloodStudentAct(e));
          const step = scaffold.observe(e);
          take(step.decisions);
          if (FIRSTRUN) {
            if (e.kind === "session") frTracker.observeSession?.(e.seq);
            else if (e.kind === "student-event") frTracker.observe(e.name, e.data, e.seq);
            if (e.seq === firstEnd) completedSeen = true;
          }
          if (e.kind === "rung") {
            cur = visitOfRung.get(e.seq) ?? null;
            if (cur !== null) {
              const page = visits[cur]!.page;
              slot(cur).heldOffered += heldBy.get(page) ?? 0;
              heldBy.delete(page);
            }
          }
        }
        deliverBefore(null, false);
        const lastAt = aug[aug.length - 1]?.at ?? 0;
        take(scaffold.observe({ seq: aug.length + 1, at: lastAt, rung: null, kind: "rung", enteredRung: "h2-end-of-record", actor: "system", assistance: "unaided", supportSeq: null, causeSeq: null } as unknown as EvidenceEntry).decisions);
        bump(H2D, "records driven");
        if (RESOURCES) bump((RC.deliveriesPerStudent ??= {}), String(deliveriesS));
      }

      // ---- Per visit: triggers, situations, candidate moves, the budget, the chooser.
      const studentLine: Obj = { opaque: o, visits: [] as Obj[] };
      let sitTotal = 0;
      let deliveredTotal = 0;
      const pagesSeen = new Set<string>();
      const heldForReturn = new Map<string, Candidate[]>(); // H1, M6: cards held by a run at leave, per page
      const leftOpenBefore = new Set<string>(); // pages left with a run open, not past the peak (S1 at the next entry)
      for (const [vi, v] of visits.entries()) {
        pagesSeen.add(v.page);
        const ev = entries.filter((e) => e.seq >= v.startSeq && e.seq <= v.endSeq);
        const studentEv = ev.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === v.page);
        const acts = [
          ...studentEv.filter((e) => !POINTER.has(e.name)).map((e) => e.at),
          ...saves.filter((s) => s.page === v.page && s.at >= v.startAt && s.at < v.leaveAt).map((s) => s.at),
        ].sort((a, b) => a - b);
        const trig: Record<string, number> = { "page-entered": 1, "page-left": 1 };
        if (v.n >= 2) trig.returned = 1;
        const vRuns = runs.filter((r) => r.page === v.page && r.startedSeq >= v.startSeq && r.startedSeq <= v.endSeq);
        trig["run-started"] = vRuns.length;
        const ended = runs.filter((r) => r.page === v.page && r.endSeq !== null && r.endSeq >= v.startSeq && r.endSeq <= v.endSeq);
        trig["run-ended"] = ended.filter((r) => r.how === "natural").length;
        const cutsHere = ended.filter((r) => r.how === "cut");
        trig["run-cut"] = cutsHere.length;
        trig["run-cut, a condition met"] = cutsHere.filter((r) => r.seenAtEndA || r.pastPeakPauseSeq !== null).length;
        trig["paused-past-peak"] = pauses.filter((p) => p.page === v.page && p.seq >= v.startSeq && p.seq <= v.endSeq && p.seen.A).length;
        const vMoments = moments.filter((m) => m.page === v.page && m.seq >= v.startSeq && m.seq <= v.endSeq);
        trig["seen-enough"] = vMoments.length;
        const vStances = placed.filter((s) => s.visit === v && Object.keys(s.claims).length > 0);
        trig["stance-given"] = vStances.reduce((n, s) => n + Object.keys(s.claims).length, 0);
        for (const [k, n] of Object.entries(trig)) tally(A.triggers, v.page, k, n, trigStudents, o);

        // Situations and the moves they propose (design section 7, narrowed to once per claim per visit).
        const sit: Record<string, number> = {};
        const cands: Candidate[] = [];
        const once = new Set<string>();
        const add = (c: Candidate) => {
          const k = `${c.kind}|${c.claim ?? ""}`;
          if (once.has(k)) return;
          once.add(k);
          cands.push(c);
        };
        const latestStance = (c: string, t: number) => [...placed].reverse().find((s) => s.t <= t && s.claims[c] !== undefined) ?? null;
        // H1, M6 (D8): cards held by a run when the student last left this page are offered at this entry (`returned`).
        for (const c of heldForReturn.get(v.page) ?? []) {
          if (!PRODUCT) A.h1.heldOfferedAtTheNextEntry++;
          add({ ...c, at: v.startAt });
        }
        heldForReturn.delete(v.page);
        // H1, M5: for S4 a display already showing counts as attention (TD7).
        const unattended = (m: Moment) => (fix("M5") ? !m.attendedRefined : !m.attended);
        const revisit = (m: Moment, st: Stance) => {
          const val = st.claims[m.claim]!;
          const contradicted = (!isMisc(m.claim) && val === "denied") || (isMisc(m.claim) && val === "asserted");
          bump(sit, "S9b");
          if (contradicted) bump(sit, "S9");
          // H1, M7: S9 folded into S9b (kept as a recorded fact above); the move names S9b.
          add({ kind: "revisit-S9b", claim: m.claim, at: m.at, situation: contradicted && !fix("M7") ? "S9" : "S9b", contradicted });
        };
        const pairDone = new Set<string>();
        for (const m of vMoments) {
          const cp = fix("M4") ? COUNTERPART.get(m.claim) : undefined;
          if (cp !== undefined) {
            // H1, M4 (D7's reading): the pair is one target: at most one card and one point per pair per moment.
            const k = `${m.seq}|${[m.claim, cp].sort().join("~")}`;
            if (pairDone.has(k)) continue;
            pairDone.add(k);
            const members = vMoments.filter((x) => x.seq === m.seq && (x.claim === m.claim || x.claim === cp));
            let stanced = false;
            for (const x of members) {
              const st = latestStance(x.claim, x.at);
              if (st) {
                stanced = true;
                revisit(x, st);
              }
            }
            if (!stanced && !latestStance(m.claim, m.at) && !latestStance(cp, m.at)) {
              bump(sit, "S7");
              add({ kind: "pose-card-S7", claim: pairCardClaim(m.claim, cp, v.page), at: m.at, situation: "S7" });
            }
            for (const x of members) {
              if (!x.attended) A.s4Variant.proposed.fires++;
              if (!x.attendedRefined) A.s4Variant.refined.fires++;
            }
            if (members.some(unattended)) {
              bump(sit, "S4");
              add({ kind: "point-display-S4", claim: knowledgeSide(m.claim, cp), at: m.at, situation: "S4" });
            }
            continue;
          }
          const st = latestStance(m.claim, m.at);
          if (st) revisit(m, st);
          else {
            bump(sit, "S7");
            add({ kind: "pose-card-S7", claim: m.claim, at: m.at, situation: "S7" });
          }
          if (!m.attended) A.s4Variant.proposed.fires++;
          if (unattended(m)) {
            bump(sit, "S4");
            add({ kind: "point-display-S4", claim: m.claim, at: m.at, situation: "S4" });
          }
          if (!m.attendedRefined) A.s4Variant.refined.fires++;
        }
        if (FIXES_ON) {
          // H1, M4's check: candidates (and below, delivered moves) for both members of a pair at one moment.
          for (const [kind, key] of [["pose-card-S7", "candidatesS7"], ["point-display-S4", "candidatesS4"]] as const) {
            // H2: the product's candidates of this visit in place of the harness's.
            const xs = (PRODUCT ? (prod.get(vi)?.decided ?? []).map((d) => d.c) : cands).filter((c) => c.kind === kind);
            if (xs.some((a) => COUNTERPART.has(a.claim ?? "") && xs.some((b) => b.claim === COUNTERPART.get(a.claim!) && b.at === a.at))) A.h1.pairBothAtOneMoment[key]++;
          }
        }
        if (vMoments.some((m) => !m.attended)) A.s4Variant.proposed.visits++;
        if (vMoments.some((m) => !m.attendedRefined)) A.s4Variant.refined.visits++;
        // S1: a run cut before any condition; or the page left last time with a run open, not past the peak.
        for (const r of cutsHere) {
          if (r.seenAtEndA || r.pastPeakPauseSeq !== null) continue;
          bump(sit, "S1");
          add({ kind: "point-slider-S1", claim: null, at: atOf(r.endSeq!), situation: "S1" });
        }
        if (leftOpenBefore.has(v.page)) {
          bump(sit, "S1 (left open, acted on at return)");
          add({ kind: "point-slider-S1", claim: null, at: v.startAt, situation: "S1" });
          leftOpenBefore.delete(v.page);
        }
        const openAtLeave = runs.find((r) => r.page === v.page && r.startedSeq <= v.endSeq && (r.endSeq === null || r.endSeq > v.endSeq));
        if (openAtLeave && openAtLeave.pastPeakPauseSeq === null) {
          bump(sit, "left a run open, not past the peak");
          leftOpenBefore.add(v.page);
        }
        // S2: a run ended or cut with no seen-enough moment for the claim the student last took a stance on.
        // H1, M9: S2 only after a single-statement stance (live: a card answer), about that statement's claim; the
        // stand-ins are restricted to answers coded with exactly one claim (M9 and M9-narrow).
        const s2Pick = (r: Run, narrow: boolean): string | null => {
          const t = atOf(r.endSeq!);
          const last = [...placed].reverse().find((s) => s.t <= t && (!narrow || Object.keys(s.claims).length === 1) && Object.keys(s.claims).some((c) => PAGE_CLAIMS[v.page]!.includes(c)));
          if (!last) return null;
          const c = Object.keys(last.claims).filter((x) => PAGE_CLAIMS[v.page]!.includes(x)).sort()[0]!;
          return moments.some((m) => m.claim === c && m.runStarts.includes(r.startedSeq)) ? null : c;
        };
        const narrowS2 = fix("M9") || fix("M9-narrow");
        if (narrowS2) {
          // The narrowing's own effect, as candidate claims per visit: E2's pick against the narrowed pick.
          const e2Set = new Set(ended.map((r) => s2Pick(r, false)).filter((c): c is string => c !== null));
          const nSet = new Set(ended.map((r) => s2Pick(r, true)).filter((c): c is string => c !== null));
          A.h1.s2.narrowRemoved += [...e2Set].filter((c) => !nSet.has(c)).length;
          A.h1.s2.narrowAdded += [...nSet].filter((c) => !e2Set.has(c)).length;
        }
        const pageOut = new Set<string>();
        for (const r of ended) {
          const t = atOf(r.endSeq!);
          const c = s2Pick(r, narrowS2);
          if (c === null) continue;
          // H1 amendment (M9): a candidate only for a claim that passes reach's page test as reach has it today
          // (in-full or separate-page-piece); in-part-only and instruction-cannot-reveal pages give no S2 candidate.
          if (fix("M9")) {
            const rv = pageRevealOf(c, v.page);
            if (rv !== "in-full" && rv !== "separate-page-piece") {
              if (!pageOut.has(c)) bump(A.h1.s2.pageTestOut, rv);
              pageOut.add(c);
              continue;
            }
          }
          bump(sit, "S2");
          add({ kind: "suggest-S2", claim: c, at: t, situation: "S2" });
        }
        // S5, S8, S6 at a stance on this visit (their move is the interface's evidence request: counted, not budgeted).
        for (const s of vStances) {
          for (const c of Object.keys(s.claims)) {
            const val = s.claims[c]!;
            if (val === "asserted" && !exposedBefore(c, s.t)) bump(sit, "S8");
            if (val === "asserted" && severalTogether(v.page, s.t) && ["effect", "condition"].includes(kindOf(c))) bump(sit, "S6");
          }
          if (runsOn(v.page, s.t).length === 0) bump(sit, "S5");
        }
        // S3: several settings moved together (recorded; no move).
        if (severalTogether(v.page, v.leaveAt)) bump(sit, "S3");
        // P0: no run on this page yet, at the student's first act: offer a first run (wordless).
        const runBefore = runs.some((r) => r.page === v.page && r.startedSeq < v.startSeq);
        if (!runBefore && acts.length > 0) {
          const firstRun = vRuns[0] ? atOf(vRuns[0].startedSeq) : Number.POSITIVE_INFINITY;
          if (acts[0]! < firstRun) {
            bump(sit, "P0 (no run yet, after a first act)");
            add({ kind: "offer-first-run-P0", claim: null, at: acts[0]!, situation: "P0" });
          }
        }
        for (const [k, n] of Object.entries(sit)) tally(A.situations, v.page, k, n, sitStudents, o);
        sitTotal += Object.entries(sit).filter(([k]) => /^S\d/.test(k)).reduce((s, [, n]) => s + n, 0);

        // The budget: each candidate waits for 20 s of quiet after any act; a card also waits for no run in progress;
        // a wordless point is dropped when the student does the thing (a run start for S1 and P0, a look for S4);
        // nothing is delivered after the student left. Then at most two a visit, at most one card, first come first.
        const timed: { c: Candidate; T: number | null; why: string }[] = [];
        for (const c of cands) {
          let T = c.at;
          let why = "";
          for (let guard = 0; guard < 1000; guard++) {
            const lastAct = acts.filter((a) => a <= T).pop() ?? v.startAt;
            if (T < lastAct + QUIET_MS) T = lastAct + QUIET_MS;
            if (acts.some((a) => a > lastAct && a <= T)) continue;
            if (CARD.has(c.kind) && cardBlocked(v.page, T)) {
              const nt = fix("D8-strict") ? nextUnblocked(v.page, T) : nextNotRunning(v.page, T);
              if (!Number.isFinite(nt)) {
                T = Number.POSITIVE_INFINITY;
                break;
              }
              T = nt;
              continue;
            }
            break;
          }
          const startsBetween = vRuns.some((r) => atOf(r.startedSeq) > c.at && atOf(r.startedSeq) <= Math.min(T, v.leaveAt));
          if ((c.kind === "point-slider-S1" || c.kind === "offer-first-run-P0") && startsBetween) why = "student did it unaided first (a run started)";
          else if (c.kind === "point-display-S4") {
            const disp = displaysOf(c.claim!);
            const looked = studentEv.some((e) => {
              if (e.at <= c.at || e.at > Math.min(T, v.leaveAt)) return false;
              const value = (e.data as { value?: unknown } | null | undefined)?.value;
              return (e.name === "SidePanelTabChanged" && typeof value === "string" && disp.includes(value)) || e.name === "TimeSliderChanged" || (e.name === "MapLayerChanged" && disp.includes("maps"));
            });
            if (looked) why = "student did it unaided first (looked)";
          }
          if (!why && !(T < v.leaveAt)) why = CARD.has(c.kind) && cardBlocked(v.page, Math.max(c.at, v.leaveAt - 1)) ? "a run in progress until the student left" : "no quiet moment before the student left";
          // H1, M6 (D8): a card still held by a run when the student leaves is offered at the next entry to the page.
          if (fix("M6") && why === "a run in progress until the student left" && visits.some((w) => w.page === v.page && w.startSeq > v.endSeq)) {
            why = "held: offered at the next entry";
            if (!PRODUCT) A.h1.heldToTheNextEntry++;
            (heldForReturn.get(v.page) ?? heldForReturn.set(v.page, []).get(v.page)!).push(c);
          }
          timed.push({ c, T: why ? null : T, why });
        }
        // Variant "priority" (not in the design; tested as a proposal): when the budget cannot take every candidate,
        // the order of preference is the PRIORITY list below, then time.
        {
          const ok = timed.filter((x) => x.T !== null).sort((a, b) => PRIORITY.indexOf(a.c.kind) - PRIORITY.indexOf(b.c.kind) || a.T! - b.T!);
          let d = 0;
          let k = 0;
          for (const x of ok) {
            if (d >= MAX_MOVES || (CARD.has(x.c.kind) && k >= MAX_CARDS)) continue;
            d++;
            if (CARD.has(x.c.kind)) k++;
            bump((A.priorityDelivered[x.c.kind] ??= {}), "delivered");
          }
          A.priorityPerVisit.push(d);
        }
        timed.sort((a, b) => (a.T ?? Infinity) - (b.T ?? Infinity) || a.c.at - b.c.at || a.c.kind.localeCompare(b.c.kind));
        // H1, M2 (D5): the budget admits candidates in the priority order, then time (the variant E2 ran beside it).
        if (fix("M2")) timed.sort((a, b) => PRIORITY.indexOf(a.c.kind) - PRIORITY.indexOf(b.c.kind) || (a.T ?? Infinity) - (b.T ?? Infinity));
        if (PRODUCT) {
          // H2: the product scheduler's decisions for this visit (in the order it took them), with the delivered
          // moves' effects counted exactly as below; the chooser's moment picks go to the product's moment check.
          const P = prod.get(vi) ?? { decided: [], heldOffered: 0, held: 0 };
          A.h1.heldOfferedAtTheNextEntry += P.heldOffered;
          A.h1.heldToTheNextEntry += P.held;
          let delivered = 0;
          const deliveredHere: Candidate[] = [];
          for (const x of P.decided) {
            const row = (A.candidates[x.c.kind] ??= {});
            bump(row, "candidates");
            if (!x.delivered) {
              // Plan 020, unit PA1: the product's per-run reasons get the harness's label form too.
              bump(row, `suppressed: ${x.why.replace(/^budget: two moves already this (visit|run)$/, "budget (two moves already this $1)").replace(/^budget: one card already this (visit|run)$/, "budget (one card already this $1)")}`);
              continue;
            }
            delivered++;
            bump(row, "delivered");
            if (CARD.has(x.c.kind) && runningAt(v.page, x.T)) A.cardsDuringRun++;
            const seq = Math.max(v.startSeq, Math.min(v.endSeq, seqAt(x.T)));
            for (const L of ["L1", "L3"] as const) {
              const r = x.momentClaim !== null && x.c.claim !== null ? momentCheckProduct(L, v.page, x.c.claim, MENU_MOVE[x.c.kind], seq, x.momentClaim) : chooserCheck(L, v.page, x.c.claim, MENU_MOVE[x.c.kind], seq, false);
              bump(((A.chooser[L] ??= {})[x.c.kind] ??= {}), r);
              // The same pick through the harness's own moment check, to separate the check from the scheduler.
              if (x.momentClaim !== null) bump(H2D, `moment picks, ${L}: harness's own check ${chooserCheck(L, v.page, x.c.claim, MENU_MOVE[x.c.kind], seq, true) === r ? "agrees" : "differs"}`);
            }
            deliveredHere.push(x.c);
            bump(A.h1.deliveredBySituation, x.c.situation);
            if (CARD.has(x.c.kind)) {
              const open = runs.find((r) => r.page === v.page && atOf(r.startedSeq) <= x.T && (r.endSeq === null || atOf(r.endSeq) > x.T));
              if (open && !runningAt(v.page, x.T)) {
                const past = pauses.some((p) => p.runStart === open.startedSeq && p.seen.A && atOf(p.seq) <= x.T);
                A.h1.cardsDeliveredAtAPause[past ? "pastThePeak" : "notPastThePeak"]++;
              }
            }
            if (x.c.kind === "pose-card-S7") {
              A.h1.signs.s7Delivered++;
              if (fix("D7-signs") && signPairFor(x.c.claim!, v.page)) {
                A.h1.signs.s7DeliveredWithAPair++;
                bump(A.h1.signs.byClaim, x.c.claim!);
              }
            }
            bump((A.deliveredByKindClaimKind[x.c.kind] ??= {}), x.c.claim ? kindOf(x.c.claim) : "no claim named");
            bump((A.deliveredByKindPosition[x.c.kind] ??= {}), x.c.claim ? positionOf(x.c.claim, v.page, x.T) : "no claim named");
            if (x.c.claim) bump((A.deliveredByClaim[x.c.kind] ??= {}), x.c.claim);
          }
          for (const [kind, key] of [["pose-card-S7", "deliveredS7"], ["point-display-S4", "deliveredS4"]] as const) {
            const xs = deliveredHere.filter((c) => c.kind === kind);
            if (xs.some((a) => COUNTERPART.has(a.claim ?? "") && xs.some((b) => b.claim === COUNTERPART.get(a.claim!) && b.at === a.at))) A.h1.pairBothAtOneMoment[key]++;
          }
          for (const x of P.decided.filter((d) => d.c.kind === "pose-card-S7")) {
            A.h1.signs.s7Candidates++;
            if (fix("D7-signs") && signPairFor(x.c.claim!, v.page)) A.h1.signs.s7CandidatesWithAPair++;
          }
          A.candidatesPerVisit.push(P.decided.length);
          A.deliveredPerVisit.push(delivered);
          (A.deliveredPerVisitByPage[v.page] ??= []).push(delivered);
          bump(A.visitsPerPage, v.page);
          deliveredTotal += delivered;
          (studentLine.visits as Obj[]).push({ page: v.page, n: v.n, trig, sit, delivered, timed: P.decided.map((x) => ({ kind: x.c.kind, claim: x.c.claim, situation: x.c.situation, delivered: x.delivered, why: x.why })) });
          continue;
        }
        let delivered = 0;
        let cards = 0;
        const deliveredHere: Candidate[] = [];
        for (const x of timed) {
          const row = (A.candidates[x.c.kind] ??= {});
          bump(row, "candidates");
          if (x.T === null) {
            bump(row, `suppressed: ${x.why}`);
            continue;
          }
          if (delivered >= MAX_MOVES) {
            bump(row, "suppressed: budget (two moves already this visit)");
            continue;
          }
          if (CARD.has(x.c.kind) && cards >= MAX_CARDS) {
            bump(row, "suppressed: budget (one card already this visit)");
            continue;
          }
          delivered++;
          if (CARD.has(x.c.kind)) cards++;
          bump(row, "delivered");
          if (CARD.has(x.c.kind) && runningAt(v.page, x.T)) A.cardsDuringRun++;
          const seq = Math.max(v.startSeq, Math.min(v.endSeq, seqAt(x.T)));
          const atMoment = fix("M1") && (x.c.kind === "pose-card-S7" || x.c.kind === "point-display-S4" || x.c.kind === "revisit-S9b");
          for (const L of ["L1", "L3"] as const) bump(((A.chooser[L] ??= {})[x.c.kind] ??= {}), chooserCheck(L, v.page, x.c.claim, MENU_MOVE[x.c.kind], seq, atMoment));
          if (FIXES_ON) {
            deliveredHere.push(x.c);
            bump(A.h1.deliveredBySituation, x.c.situation);
            if (CARD.has(x.c.kind)) {
              // A card shown while the page's run is open but not running (a pause): past the peak or not (C4, D8).
              const open = runs.find((r) => r.page === v.page && atOf(r.startedSeq) <= x.T! && (r.endSeq === null || atOf(r.endSeq) > x.T!));
              if (open && !runningAt(v.page, x.T)) {
                const past = pauses.some((p) => p.runStart === open.startedSeq && p.seen.A && atOf(p.seq) <= x.T!);
                A.h1.cardsDeliveredAtAPause[past ? "pastThePeak" : "notPastThePeak"]++;
              }
            }
            if (x.c.kind === "pose-card-S7") {
              A.h1.signs.s7Delivered++;
              if (fix("D7-signs") && signPairFor(x.c.claim!, v.page)) {
                A.h1.signs.s7DeliveredWithAPair++;
                bump(A.h1.signs.byClaim, x.c.claim!);
              }
            }
          }
          bump((A.deliveredByKindClaimKind[x.c.kind] ??= {}), x.c.claim ? kindOf(x.c.claim) : "no claim named");
          bump((A.deliveredByKindPosition[x.c.kind] ??= {}), x.c.claim ? positionOf(x.c.claim, v.page, x.T) : "no claim named");
          if (x.c.claim) bump((A.deliveredByClaim[x.c.kind] ??= {}), x.c.claim);
        }
        if (FIXES_ON) {
          for (const [kind, key] of [["pose-card-S7", "deliveredS7"], ["point-display-S4", "deliveredS4"]] as const) {
            const xs = deliveredHere.filter((c) => c.kind === kind);
            if (xs.some((a) => COUNTERPART.has(a.claim ?? "") && xs.some((b) => b.claim === COUNTERPART.get(a.claim!) && b.at === a.at))) A.h1.pairBothAtOneMoment[key]++;
          }
          for (const c of cands.filter((c) => c.kind === "pose-card-S7")) {
            A.h1.signs.s7Candidates++;
            if (fix("D7-signs") && signPairFor(c.claim!, v.page)) A.h1.signs.s7CandidatesWithAPair++;
          }
        }
        A.candidatesPerVisit.push(cands.length);
        A.deliveredPerVisit.push(delivered);
        (A.deliveredPerVisitByPage[v.page] ??= []).push(delivered);
        bump(A.visitsPerPage, v.page);
        deliveredTotal += delivered;
        (studentLine.visits as Obj[]).push({ page: v.page, n: v.n, trig, sit, delivered, timed: timed.map((x) => ({ kind: x.c.kind, claim: x.c.claim, situation: x.c.situation, delivered: x.T !== null, why: x.why })) });
      }
      for (const p of pagesSeen) bump(A.studentsPerPage, p);
      if (pagesSeen.size > 0) A.studentsWithEvents++;
      A.perStudent.situations.push(sitTotal);
      A.perStudent.delivered.push(deliveredTotal);

      // ---- Path positions at page exit (the end of the last visit to the page), and paths by claim kind.
      const kindBest: Record<string, Position> = {};
      for (const page of [...pagesSeen].sort()) {
        const lastV = visits.filter((v) => v.page === page).pop()!;
        for (const c of PAGE_CLAIMS[page]!) {
          const pos = positionOf(c, page, lastV.leaveAt, Number.POSITIVE_INFINITY);
          bump(((A.positionsAtExit[page] ??= {})[c] ??= {}), pos);
          const nothing = placed.some((s) => s.claims[c] === "asserted" && (s.page === page || s.placement === page) && !exposedBefore(c, s.t));
          if (nothing) bump((A.statedNothing[page] ??= {}), c);
          const k = kindOf(c);
          if (kindBest[k] === undefined || POSITIONS.indexOf(pos) > POSITIONS.indexOf(kindBest[k]!)) kindBest[k] = pos;
        }
      }
      for (const [k, pos] of Object.entries(kindBest)) bump((A.kindPaths[k] ??= {}), POSITIONS.indexOf(pos) >= 4 ? `followed (best ${pos})` : `left at ${pos}`);
      studentsLines.push(JSON.stringify(studentLine));
    }
    A.stanceCoverage.settledRows = settledRows;
    A.stanceCoverage.settledCodedSubstantive = settledCoded;

    const out = {
      unit: FIXES_ON ? "018-H1" : "015-E2",
      ...(FIXES_ON ? { fixes: [...FIXES].sort() } : {}),
      records: A.records,
      refusals: A.refusals,
      studentsWithEvents: A.studentsWithEvents,
      budget: { quietMs: QUIET_MS, maxMoves: MAX_MOVES, maxCards: MAX_CARDS },
      pageClaims: PAGE_CLAIMS,
      claimKinds: Object.fromEntries(MAP.claims.map((c) => [c.id, kindOf(c.id)])),
      visitsPerPage: sorted(A.visitsPerPage),
      studentsPerPage: sorted(A.studentsPerPage),
      triggers: sorted(A.triggers),
      situations: sorted(A.situations),
      seenHow: sorted(A.seenHow),
      s4Variant: A.s4Variant,
      candidatesPerVisit: dist(A.candidatesPerVisit),
      deliveredPerVisit: dist(A.deliveredPerVisit),
      deliveredPerVisitByPage: Object.fromEntries(Object.entries(A.deliveredPerVisitByPage).sort().map(([p, xs]) => [p, dist(xs)])),
      candidates: sorted(Object.fromEntries(Object.entries(A.candidates).map(([k, v]) => [k, sorted(v)]))),
      cardsDuringRun: A.cardsDuringRun,
      periodClaimsWithArms: A.periodArmMoments,
      priorityDelivered: sorted(A.priorityDelivered),
      priorityPerVisit: dist(A.priorityPerVisit),
      chooser: Object.fromEntries(Object.entries(A.chooser).sort().map(([l, v]) => [l, sorted(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sorted(x)])))])),
      deliveredByKindClaimKind: sorted(Object.fromEntries(Object.entries(A.deliveredByKindClaimKind).map(([k, v]) => [k, sorted(v)]))),
      deliveredByKindPosition: sorted(Object.fromEntries(Object.entries(A.deliveredByKindPosition).map(([k, v]) => [k, sorted(v)]))),
      deliveredByClaim: sorted(Object.fromEntries(Object.entries(A.deliveredByClaim).map(([k, v]) => [k, sorted(v)]))),
      perStudent: { situations: dist(A.perStudent.situations), delivered: dist(A.perStudent.delivered), why: dist(A.perStudent.why), whyFully: dist(A.perStudent.whyFully), evidence: dist(A.perStudent.evidence) },
      why: sorted(Object.fromEntries(Object.entries(A.why).map(([k, v]) => [k, sorted(v)]))),
      evidence: sorted(Object.fromEntries(Object.entries(A.evidence).map(([k, v]) => [k, sorted(v)]))),
      stanceCoverage: A.stanceCoverage,
      positionsAtExit: Object.fromEntries(Object.entries(A.positionsAtExit).sort().map(([p, v]) => [p, sorted(Object.fromEntries(Object.entries(v).map(([c, x]) => [c, sorted(x)])))])),
      statedNothing: sorted(Object.fromEntries(Object.entries(A.statedNothing).map(([k, v]) => [k, sorted(v)]))),
      kindPaths: sorted(Object.fromEntries(Object.entries(A.kindPaths).map(([k, v]) => [k, sorted(v)]))),
      ...(FIXES_ON ? { h1: { ...A.h1, deliveredBySituation: sorted(A.h1.deliveredBySituation), signs: { ...A.h1.signs, byClaim: sorted(A.h1.signs.byClaim) } } } : {}),
    };
    // The design's hard rule: never a card while a run is in progress. (H2: checked after writing, so that a product
    // run that breaks it still leaves its aggregates to compare.)
    if (!PRODUCT) expect(out.cardsDuringRun).toBe(0);
    expect(out.refusals).toBe(0);
    mkdirSync(outDir, { recursive: true });
    const agg = JSON.stringify(out, null, 2) + "\n";
    expect(agg).not.toMatch(/"opaque"|\b\d{6,7}\b/);
    writeFileSync(path.join(outDir, "e2-aggregates.json"), agg);
    const stu = studentsLines.join("\n") + "\n";
    writeFileSync(path.join(outDir, "students.jsonl"), stu);
    if (PRODUCT) {
      writeFileSync(path.join(outDir, "h2-diag.json"), JSON.stringify(sorted(H2D), null, 2) + "\n");
      if (FIRSTRUN) writeFileSync(path.join(outDir, "sc1-first-run.json"), JSON.stringify(sorted(Object.fromEntries(Object.entries(FR).map(([k, v]) => [k, sorted(v)]))), null, 2) + "\n");
      if (TRIADS) writeFileSync(path.join(outDir, "ft2-triads.json"), JSON.stringify(sorted(Object.fromEntries(Object.entries(TR).map(([k, v]) => [k, sorted(v)]))), null, 2) + "\n");
      if (RESOURCES) writeFileSync(path.join(outDir, "rc1-resources.json"), JSON.stringify(sorted(Object.fromEntries(Object.entries(RC).map(([k, v]) => [k, sorted(v)]))), null, 2) + "\n");
      expect(out.cardsDuringRun).toBe(0);
    }
    const sha = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);
    console.log(`[e2] records ${out.records}, refusals ${out.refusals}; sha256 aggregates ${sha(agg)}, students ${sha(stu)}`);
  }, 3_600_000);
});

describe.skipIf(!!ROOT)("E2: offline check of the flood engine design", () => {
  it("is skipped: HAZBOT_FLOOD_DATA is not set", () => {
    console.log("[e2] skipped: set HAZBOT_FLOOD_DATA to the flood data root to run it");
  });
});
