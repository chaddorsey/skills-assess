// Plan 031, unit Q (Q1; docs/completion/031-Q.md): the `tour-words` entry (contracts TourWordsEntry), its check, its key
// order, and the reader of what it records: the controls whose words a page tour has shown in this record.
//
// The check: `kind`, `anchor` (a non-blank string), `from` (contracts TOUR_WORDS_FROM) and `rows` (a non-empty list of
// wording row ids, WORDING_ROW_ID_PATTERN, no repeats), and no other field. No link to an earlier entry: words are
// shown by the page tour (features/tour-mount.ts), not answered.
import { TOUR_WORDS_FROM, WORDING_ROW_ID_PATTERN, type EvidenceDraft, type EvidenceEntry } from "@hazbot/contracts";

type TourWordsDraft = Extract<EvidenceDraft, { kind: "tour-words" }>;

const KEYS = ["kind", "anchor", "from", "rows"] as const;
const STAMPS = ["seq", "at", "rung"];
const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);

export function tourWordsProblem(x: unknown): string | null {
  if (!isRecord(x) || x.kind !== "tour-words") return null;
  const extra = Object.keys(x).find((k) => !(KEYS as readonly string[]).includes(k) && !STAMPS.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of a tour-words entry`;
  const missing = KEYS.find((k) => !(k in x));
  if (missing !== undefined) return `field "${missing}" is missing`;
  if (typeof x.anchor !== "string" || x.anchor.trim() === "") return "anchor is not a non-blank string";
  if (!(TOUR_WORDS_FROM as readonly unknown[]).includes(x.from)) return `from "${String(x.from)}" is not one of ${TOUR_WORDS_FROM.join(", ")}`;
  const rows = x.rows;
  if (!Array.isArray(rows) || rows.length === 0) return "rows is not a non-empty list";
  if (!rows.every((r) => typeof r === "string" && WORDING_ROW_ID_PATTERN.test(r))) return "a row is not a wording row id";
  if (new Set(rows).size !== rows.length) return "a row is repeated";
  return null;
}

export function orderedTourWords(x: TourWordsDraft): object {
  return { kind: x.kind, anchor: x.anchor, from: x.from, rows: [...x.rows] };
}

// The anchors (as the tours rang them) whose words a page tour has shown in this record, in the order first shown.
export function tourWordsShown(entries: readonly EvidenceEntry[]): readonly string[] {
  const out: string[] = [];
  for (const e of entries) if (e.kind === "tour-words" && !out.includes(e.anchor)) out.push(e.anchor);
  return out;
}
