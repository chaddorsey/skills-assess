// The evidence a record holds right now, as a flat list: what the activity page's evidence signal counts
// (features/evidence-signal.ts, through ./worker.ts) and what the summary page lists under "Just now" for a simulation
// that has no summary yet (../summary/main.ts). The owner, 2026-12-10: "whenever a student action generated useful
// evidence toward this dashboard, we want to make it evident in the activity ... on all places and activities:
// wildfire/flood/evolution/connectedbio."
//
// Reports only (a `reporting/` folder; sims/reporting-boundary.test.ts). Pure: no DOM, no clock, no storage.
//
// Two readings, and which one a simulation gets is stated in `interpreted`:
//  - a simulation with an extractor (wildfire, flood, Evolution Readiness): the extractor's items that bear on an
//    indicator of the framework with levels (critical thinking), each page read as the dashboard reads it
//    (../dashboard/pipeline.ts `runLive`). These are the items the summary and the dashboard show. No rule is applied
//    here and no level is computed.
//  - a simulation with NO extractor (Connected Bio, the Lab): nothing interprets its record yet, so the list is the
//    record's own entries that are a student's product (an answer, an idea, a saved run, an attachment, a question)
//    and the FIRST time each kind of student move is made on a page (Connected Bio's moves arrive already filtered to
//    an allow-list, sims/connected-bio-spaces/adapter.ts). `interpreted` is false and the words say only what the
//    entry is. Rejected: counting every student move (a card on every click says nothing); showing nothing for these
//    simulations (the owner asked for all four).
import type { EvidenceEntry } from "@hazbot/contracts";
import { FRAMEWORKS, descriptorById, readRecord, type Extractor } from "@hazbot/reporting";
import { upgradeEntry } from "../../evidence/upgrade";
import { erExtractor, ER_SIM } from "../../sims/evolution-readiness/reporting/extractor";
import { floodExtractor, FLOOD_SIM } from "../../sims/flooding-model/reporting/extractor";
import { wildfireExtractor, WILDFIRE_SIM } from "../../sims/wildfire-model/reporting/extractor";

export interface LiveEvidence {
  // Stable across re-reads of a growing record: an extractor item's id, or `entry:<seq>`.
  readonly id: string;
  // Milliseconds since the epoch: the latest entry the evidence rests on.
  readonly at: number;
  readonly page: string;
  // What was seen: the descriptor's own (teacher-facing) words, or what the entry is.
  readonly what: string;
  readonly interpreted: boolean;
}

const EXTRACTORS: { readonly [sim: string]: Extractor } = { [WILDFIRE_SIM]: wildfireExtractor, [FLOOD_SIM]: floodExtractor, [ER_SIM]: erExtractor };
export const hasExtractor = (sim: string): boolean => Object.hasOwn(EXTRACTORS, sim);

const LEVELLED = FRAMEWORKS.find((f) => f.hasLevels)!.id;
const LEARNER = "this-browser";

function pagesOf(entries: readonly EvidenceEntry[]): string[] {
  const out: string[] = [];
  for (const e of entries) if (typeof e.rung === "string" && !out.includes(e.rung)) out.push(e.rung);
  return out;
}

function extracted(entries: readonly EvidenceEntry[], sim: string): LiveEvidence[] {
  const sessions = entries.filter((e): e is Extract<EvidenceEntry, { kind: "session" }> => e.kind === "session");
  if (sessions.length === 0) return [];
  const map: Record<string, string> = {};
  for (const s of sessions) map[s.sessionId] = LEARNER;
  const out = new Map<string, LiveEvidence>();
  for (const page of pagesOf(entries)) {
    try {
      const read = readRecord(entries, sessions[0]!.sessionId, { sim, page } as Parameters<typeof readRecord>[2], map);
      for (const i of EXTRACTORS[sim]!.extract(read)) {
        if (!("bearsOn" in i) || !i.bearsOn?.some((r) => r.framework === LEVELLED)) continue;
        out.set(i.id, { id: i.id, at: i.at, page, what: descriptorById(i.descriptor)?.description ?? i.descriptor, interpreted: true });
      }
    } catch {
      // A page the record cannot be read on gives no evidence here; the dashboard states the problem.
    }
  }
  return [...out.values()];
}

// What a product entry is, in plain words (DRAFT wording, as all of the summary's).
const PRODUCT_WORDS: { readonly [kind: string]: string } = {
  thinking: "Wrote down an idea",
  statement: "Answered a statement",
  rationale: "Gave a reason",
  saved: "Saved a result",
  attachment: "Attached a result to an idea",
  "sub-question": "Wrote a question",
  "question-set": "Chose a question to investigate",
  note: "Wrote a note",
  "claim-attached": "Attached a claim",
};

function isProduct(e: EvidenceEntry): boolean {
  if (!Object.hasOwn(PRODUCT_WORDS, e.kind)) return false;
  if (e.kind === "statement") return e.response !== null;
  if (e.kind === "attachment") return e.op === "attach";
  if (e.kind === "question-set") return e.source === "written" || e.source === "chosen";
  if (e.kind === "thinking") return e.text.trim() !== "";
  return true;
}

// "Clade.setShowPopulation" -> "set show population".
function moveWords(name: string): string {
  const last = name.split(".").at(-1) ?? name;
  return last.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[-_]+/g, " ").toLowerCase().trim();
}

function recorded(entries: readonly EvidenceEntry[]): LiveEvidence[] {
  const out: LiveEvidence[] = [];
  const firsts = new Set<string>();
  for (const e of entries) {
    const page = typeof e.rung === "string" ? e.rung : "";
    if (isProduct(e)) out.push({ id: `entry:${e.seq}`, at: e.at, page, what: PRODUCT_WORDS[e.kind]!, interpreted: false });
    else if (e.kind === "student-event" && e.actor === "student") {
      const key = `${page}|${e.name}`;
      if (firsts.has(key)) continue;
      firsts.add(key);
      out.push({ id: `entry:${e.seq}`, at: e.at, page, what: `First time on this page: ${moveWords(e.name)}`, interpreted: false });
    }
  }
  return out;
}

// In time order, then id.
export function liveEvidence(rawEntries: readonly EvidenceEntry[], sim: string): LiveEvidence[] {
  const entries = rawEntries.map(upgradeEntry);
  const list = hasExtractor(sim) ? extracted(entries, sim) : recorded(entries);
  return list.sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

// The signal's bookkeeping, apart from the worker so that it can be tested: the first record seen is the baseline
// (evidence already in the record when the page opens is not announced); after that, each id not seen before is new.
// A record that got SHORTER was started over: its evidence becomes the new baseline, unannounced (entry numbers
// repeat after a "Start over", so an old id could otherwise hide new evidence, or new evidence be announced twice).
export function createEvidenceTracker(): (entries: readonly EvidenceEntry[], sim: string) => { fresh: number; total: number } {
  let known: Set<string> | null = null;
  let length = 0;
  return (entries, sim) => {
    const ids = liveEvidence(entries, sim).map((x) => x.id);
    if (known === null || entries.length < length) {
      known = new Set(ids);
      length = entries.length;
      return { fresh: 0, total: ids.length };
    }
    length = entries.length;
    let fresh = 0;
    for (const id of ids) {
      if (known.has(id)) continue;
      known.add(id);
      fresh++;
    }
    return { fresh, total: ids.length };
  };
}
