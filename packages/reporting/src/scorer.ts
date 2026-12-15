// The request a scorer is sent, the redaction guard, and the recorded scorer
// (plan 010 unit C6). Pure: no DOM, no network, no node:fs (the written-to-disk
// form is in scorer-fs.ts). No model is called here: `createRecordedScorer`
// reads canned results. The hosted scorer is unit C7 and is not built.
//
// WHICH ENTRIES MAY CONTRIBUTE TEXT. Exactly two kinds, and only when an item
// of the packet rests on the entry's sequence number:
//   - a `thinking` entry: its `text` (not `because`, not the frame);
//   - a `statement` entry answered "wonder": its `prediction.text`.
// Nothing else of the record is read: no stream event, no simulation log, no
// run data, no session entry (so no session id), no other thinking entry.

import type { EvidenceEntry } from "@hazbot/contracts";
import { frameworkById, type IndicatorIdOf, type LevelOf, type LevelledFrameworkId } from "./frameworks";
import {
  NOT_ENOUGH_EVIDENCE,
  scorerResultProblem,
  type RubricCellText,
  type Scorer,
  type ScorerExcerpt,
  type ScorerRequest,
  type ScorerResult,
} from "./interfaces";
import { scopeKey, type Packet } from "./items";
import { NAME_LIST_SIZE, NAME_MARKER, redactNames } from "./name-redaction";

// An excerpt is cut at this many characters (Unicode code points), counted on
// the words themselves; the cut marker is added after and is not counted.
export const MAX_EXCERPT_CHARS = 600;
export const CUT_MARKER = "[cut]";
export const WITHHELD_MARKER = "[withheld: possible personal detail]";

// ---- The redaction guard ----------------------------------------------------
//
// Two guards, applied to the words only (never to the local record):
//   1. Three patterns (below). A hit WITHHOLDS THE WHOLE EXCERPT (the marker
//      replaces it). Kept from unit C6.
//   2. The name redactor (name-redaction.ts, unit C14): a bundled list of given
//      names, cue phrases and a capitalisation rule. A hit REPLACES ONLY THE
//      DETECTED SPAN with `NAME_MARKER`; the rest of the excerpt is sent. Why spans
//      and not the whole excerpt: the capitalisation rule errs towards hits, and
//      withholding a whole excerpt for one unknown capitalised word would discard
//      the student's reasoning, which is the evidence; a span costs only the
//      words that look like a name. An excerpt with a pattern hit is still withheld whole.
//
// IMPORTANT, AND NOT TO BE OVERSTATED: this is best-effort detection, not
// recognition of names. See REDACTION_NOTE for what it does and does not catch. It
// is NOT sufficient by itself for sending text to a hosted model.
export const REDACTION_PATTERNS: readonly { readonly id: string; readonly pattern: RegExp }[] = [
  { id: "email-address", pattern: /[^\s@]+@[^\s@]+\.[^\s@]+/ },
  { id: "phone-like-digit-run", pattern: /(?:\+?\d[\s().-]*){7,}/ },
  { id: "line-begins-my-name-is", pattern: /^[ \t]*my name is\b/im },
];

export const REDACTION_NOTE =
  `Whole excerpts are withheld when they match a short list of patterns (an email address, a run of seven or more digits, a line beginning 'my name is'). ` +
  `Likely personal names are replaced by '${NAME_MARKER}' (only the detected words): given names from a bundled list of ${NAME_LIST_SIZE.toLocaleString("en-US")} (about 1,300 names from an operating-system word list, less ordinary words; found when capitalised, or after a lead-in phrase such as 'my name is', 'I am', 'call me', 'my friend', 'Mr.'), ` +
  `two capitalised words together, and a capitalised word that is not the first of a sentence and not one of the activities' own terms. ` +
  `NOT reliably caught: surnames (there is no surname list; only lead-in phrases, capitalisation and pairs catch them), nicknames, uncommon names, names in lower case without a lead-in phrase, ` +
  `schools and towns written in lower case, anything misspelt, and any other personal detail. ` +
  `It also replaces some words that are not names. This is not sufficient by itself for sending text to a hosted model.`;

// The ids of the patterns the words match (empty: nothing looks like a personal identifier).
export function redactionHits(text: string): string[] {
  return REDACTION_PATTERNS.filter((p) => p.pattern.test(text)).map((p) => p.id);
}

// ---- The request --------------------------------------------------------------

// The part of the rubric table the builder needs; the generated
// CRITICAL_THINKING_RUBRIC has this shape.
export interface RubricSource {
  readonly framework: string;
  readonly parts: readonly { readonly id: string; readonly indicator: string }[];
  readonly cells: readonly { readonly part: string; readonly level: string; readonly text: string }[];
}

// One record's entries, with its session id used only to match the packet's
// items to the entries (it never reaches the request). `RecordRead` fits.
export interface RecordEntries {
  readonly sessionId: string;
  readonly entries: readonly EvidenceEntry[];
}

function cut(text: string): { text: string; cut: boolean } {
  const points = Array.from(text);
  if (points.length <= MAX_EXCERPT_CHARS) return { text, cut: false };
  return { text: points.slice(0, MAX_EXCERPT_CHARS).join("") + CUT_MARKER, cut: true };
}

function wordsOf(e: EvidenceEntry): { entryKind: ScorerExcerpt["entryKind"]; box?: string; text: string } | null {
  if (e.kind === "thinking") return { entryKind: "thinking", box: e.box, text: e.text };
  // Plan 031 unit H (H1): a card-flow Wonder (`prediction: null`) has no words of the student's.
  if (e.kind === "statement" && e.response === "wonder" && e.prediction !== null) return { entryKind: "statement-prediction", text: e.prediction.text };
  return null;
}

// For ONE indicator, one learner and one scope (the packet). Throws for a
// framework with no levels (the systems profile is never given a level), and
// for a rubric of another framework. Deterministic: same inputs, same bytes.
export function buildScorerRequest(packet: Packet, records: readonly RecordEntries[], rubric: RubricSource): ScorerRequest {
  const framework = packet.indicator.framework;
  const f = frameworkById(framework);
  if (f === undefined || !f.hasLevels) throw new Error(`framework "${framework}" has no levels: nothing to score`);
  if (rubric.framework !== framework) throw new Error(`rubric is of "${rubric.framework}", not "${framework}"`);
  const indicator = packet.indicator.indicator;

  // Which records the packet's items name, numbered by first appearance.
  const order: string[] = [];
  const seqsOf = new Map<string, Set<number>>();
  for (const item of packet.items) {
    if (!seqsOf.has(item.sessionId)) {
      order.push(item.sessionId);
      seqsOf.set(item.sessionId, new Set());
    }
    for (const s of item.seqs) seqsOf.get(item.sessionId)!.add(s);
  }

  const excerpts: ScorerExcerpt[] = [];
  let withheldCount = 0;
  let nameSpanCount = 0;
  order.forEach((sessionId, i) => {
    const rec = records.find((r) => r.sessionId === sessionId);
    if (rec === undefined) return;
    const wanted = seqsOf.get(sessionId)!;
    const entries = rec.entries.filter((e) => wanted.has(e.seq)).sort((a, b) => a.seq - b.seq);
    const seen = new Set<number>();
    for (const e of entries) {
      if (seen.has(e.seq)) continue;
      seen.add(e.seq);
      const w = wordsOf(e);
      if (w === null) continue;
      const base = { record: i + 1, seq: e.seq, entryKind: w.entryKind, ...(w.box !== undefined ? { box: w.box } : {}) };
      if (redactionHits(w.text).length > 0) {
        withheldCount++;
        excerpts.push({ ...base, text: WITHHELD_MARKER, cut: false, withheld: true, nameSpans: 0 });
      } else {
        // Names are replaced before the cut, so a name is never half-cut into the request.
        const red = redactNames(w.text);
        nameSpanCount += red.spanCount;
        const c = cut(red.text);
        excerpts.push({ ...base, text: c.text, cut: c.cut, withheld: false, nameSpans: red.spanCount });
      }
    }
  });

  const parts = rubric.parts.filter((p) => p.indicator === indicator).map((p) => p.id);
  const cells: RubricCellText[] = [];
  for (const part of parts) {
    for (const c of rubric.cells) if (c.part === part) cells.push({ part: c.part, level: c.level as LevelOf<LevelledFrameworkId>, text: c.text });
  }
  if (cells.length === 0) throw new Error(`rubric has no cells for indicator ${indicator}`);

  return {
    schema: "hazbot-scorer-request/2",
    framework: framework as LevelledFrameworkId,
    indicator: indicator as IndicatorIdOf<LevelledFrameworkId>,
    learner: packet.learner.id,
    scope: scopeKey(packet.scope),
    rubric: cells,
    excerpts,
    excerptLimit: { maxChars: MAX_EXCERPT_CHARS, cutMarker: CUT_MARKER },
    redaction: { note: REDACTION_NOTE, withheldMarker: WITHHELD_MARKER, withheldCount, nameMarker: NAME_MARKER, nameSpanCount },
    ask: {
      levels: [...f.levels] as LevelOf<LevelledFrameworkId>[],
      orElse: NOT_ENOUGH_EVIDENCE,
      justification:
        "Return exactly one of the levels above, or 'not-enough-evidence' when the excerpts give too little to go on, and a justification that quotes " +
        "or points to the excerpts by record and sequence number. Judge only from the excerpts and the rubric text. A missing or blank justification is refused.",
    },
  };
}

// ---- The recorded scorer -------------------------------------------------------

// The key a canned result is looked up by: framework, indicator, learner id and
// the excerpts' record and sequence numbers.
export function scorerRequestKey(r: { framework: string; indicator: string; learner: string; excerpts: readonly { record: number; seq: number }[] }): string {
  return `${r.framework}|${r.indicator}|${r.learner}|${r.excerpts.map((e) => `${e.record}:${e.seq}`).join(",")}`;
}

// One canned result, as a fixture file holds it.
export interface RecordedFixture {
  readonly framework: string;
  readonly indicator: string;
  readonly learner: string;
  readonly excerpts: readonly { readonly record: number; readonly seq: number }[];
  readonly result: { readonly level: string; readonly justification: string };
}

// Reads canned results; calls no model and makes no request of any kind. Throws
// when a fixture's result is refused by `scorerResultProblem` (no or blank
// justification, a level the framework does not have, a framework without
// levels), or when two fixtures share a key.
export function createRecordedScorer(fixtures: readonly RecordedFixture[]): Scorer {
  const byKey = new Map<string, ScorerResult>();
  for (const fx of fixtures) {
    const fw = frameworkById(fx.framework);
    if (fw === undefined || !fw.hasLevels) throw new Error(`fixture for ${fx.framework} ${fx.indicator}: framework "${fx.framework}" has no levels to score`);
    const problem = scorerResultProblem(fx.framework as LevelledFrameworkId, fx.result);
    if (problem !== null) throw new Error(`fixture for ${fx.framework} ${fx.indicator} (${fx.learner}): ${problem}`);
    const key = scorerRequestKey(fx);
    if (byKey.has(key)) throw new Error(`two fixtures share the key ${key}`);
    byKey.set(key, { level: fx.result.level as ScorerResult["level"], justification: fx.result.justification });
  }
  return {
    id: "recorded",
    async score<F extends LevelledFrameworkId>(request: ScorerRequest<F>): Promise<ScorerResult<F>> {
      const fw = frameworkById(request.framework);
      if (fw === undefined || !fw.hasLevels) throw new Error(`framework "${request.framework}" has no levels: a scorer gives no level to it`);
      const hit = byKey.get(scorerRequestKey(request));
      if (hit === undefined) {
        return { level: NOT_ENOUGH_EVIDENCE, justification: "No recorded result exists for this request; no level is given." };
      }
      return hit as unknown as ScorerResult<F>;
    },
  };
}
