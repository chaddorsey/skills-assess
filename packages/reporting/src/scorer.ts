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

// An excerpt is cut at this many characters (Unicode code points), counted on
// the words themselves; the cut marker is added after and is not counted.
export const MAX_EXCERPT_CHARS = 600;
export const CUT_MARKER = "[cut]";
export const WITHHELD_MARKER = "[withheld: possible personal detail]";

// ---- The redaction guard ----------------------------------------------------
//
// IMPORTANT, AND NOT TO BE OVERSTATED: this is NOT name detection. A student's
// own name typed into a thinking box is not detected (plan 003 amendment 55),
// and neither is a school, a town or any other personal detail that does not
// look like one of the three patterns below. It is NOT sufficient for sending
// text to a hosted model. It exists so that the limitation is visible in the
// request itself (`redaction.note`) and so that the most obvious identifiers
// do not pass silently. It errs towards withholding: a run of digits that is
// not a phone number (for example "10 20 30 40") is withheld too.
export const REDACTION_PATTERNS: readonly { readonly id: string; readonly pattern: RegExp }[] = [
  { id: "email-address", pattern: /[^\s@]+@[^\s@]+\.[^\s@]+/ },
  { id: "phone-like-digit-run", pattern: /(?:\+?\d[\s().-]*){7,}/ },
  { id: "line-begins-my-name-is", pattern: /^[ \t]*my name is\b/im },
];

export const REDACTION_NOTE =
  "Withheld excerpts matched a short list of patterns (an email address, a run of seven or more digits, a line beginning 'my name is'). " +
  "This is not name detection: a name typed by the student is not detected, and this guard is not sufficient for sending text to a hosted model.";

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
  if (e.kind === "statement" && e.response === "wonder") return { entryKind: "statement-prediction", text: e.prediction.text };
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
        excerpts.push({ ...base, text: WITHHELD_MARKER, cut: false, withheld: true });
      } else {
        const c = cut(w.text);
        excerpts.push({ ...base, text: c.text, cut: c.cut, withheld: false });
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
    schema: "hazbot-scorer-request/1",
    framework: framework as LevelledFrameworkId,
    indicator: indicator as IndicatorIdOf<LevelledFrameworkId>,
    learner: packet.learner.id,
    scope: scopeKey(packet.scope),
    rubric: cells,
    excerpts,
    excerptLimit: { maxChars: MAX_EXCERPT_CHARS, cutMarker: CUT_MARKER },
    redaction: { note: REDACTION_NOTE, withheldMarker: WITHHELD_MARKER, withheldCount },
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
