import { NOTE_MAX_CHARS, type EvidenceDraft, type EvidenceEntry } from "@hazbot/contracts";

// Plan 019, unit N1 (the owner, 2026-12-06: "The student should be able to annotate run cards with a brief text
// note"): the `note` entry's runtime check, its key order, and the fold that gives an item's note. Pure: no clock, no
// DOM, no content store. As saved.ts and rationale.ts check theirs, a draft being appended (createRecord) and a record
// file being read (parseExport) are refused when malformed or not linked to the record they join.
//
// What it requires (contracts evidence.ts, NoteEntry):
//  - exactly its fields; `item` not blank; `text` null (the note removed) or one line, trimmed, not blank, at most
//    NOTE_MAX_CHARS characters (code points);
//  - in the record: the item was saved earlier, and the entry changes the item's note (a removal follows a note).
// Only `note` entries are looked at; every other kind passes untouched.

type NoteDraft = Extract<EvidenceDraft, { kind: "note" }>;

const KEYS = ["kind", "item", "text"] as const;
const STAMPS = ["seq", "at", "rung"];

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const isText = (x: unknown): x is string => typeof x === "string" && x.trim() !== "";
const length = (s: string): number => [...s].length;

// What the student typed, as it is kept: one line (any run of whitespace, line breaks included, becomes one space),
// trimmed, cut to NOTE_MAX_CHARS characters; null when nothing is left (an empty note removes the note).
export function noteText(raw: string): string | null {
  const one = raw.replace(/\s+/g, " ").trim();
  if (one === "") return null;
  return [...one].slice(0, NOTE_MAX_CHARS).join("").trim();
}

export function noteProblem(x: unknown): string | null {
  if (!isRecord(x) || x.kind !== "note") return null;
  // Plan 031 iteration 3 (I3-N7): the optional `field`, only "title" (the item's title, not its note).
  if ("field" in x && x.field !== "title") return 'field is "title" or absent';
  const extra = Object.keys(x).find((k) => !(KEYS as readonly string[]).includes(k) && k !== "field" && !STAMPS.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of a note entry`;
  const missing = KEYS.find((k) => !(k in x));
  if (missing !== undefined) return `field "${missing}" is missing`;
  if (!isText(x.item)) return "item is missing or empty";
  if (x.text === null) return null;
  if (!isText(x.text)) return "text is neither null nor words (an empty note is written as null)";
  if (noteText(x.text) !== x.text) return "text is not one trimmed line";
  if (length(x.text) > NOTE_MAX_CHARS) return `text is longer than ${NOTE_MAX_CHARS} characters`;
  return null;
}

export function noteLinkProblem(x: unknown, earlier: readonly EvidenceEntry[]): string | null {
  if (!isRecord(x) || x.kind !== "note") return null;
  if (!earlier.some((e) => e.kind === "saved" && e.item === x.item)) return `item ${String(x.item)} was never saved`;
  const title = x.field === "title";
  const now = title ? titleOf(earlier, x.item as string) : noteOf(earlier, x.item as string);
  if (x.text === now) return x.text === null ? `item ${String(x.item)} has no ${title ? "title" : "note"} to remove` : `the ${title ? "title" : "note"} is unchanged`;
  return null;
}

// A checked draft rebuilt in its fixed key order (evidence.ts), so the exported bytes do not depend on the draft.
export function orderedNote(x: NoteDraft): object {
  return x.field === "title" ? { kind: x.kind, item: x.item, text: x.text, field: x.field } : { kind: x.kind, item: x.item, text: x.text };
}

// ---- The fold ---------------------------------------------------------------------------------------------------

// The item's note: the text of its latest `note` entry; null when it has none (never written, or emptied).
export function noteOf(entries: readonly EvidenceEntry[], item: string): string | null {
  let text: string | null = null;
  for (const e of entries) if (e.kind === "note" && e.item === item && e.field === undefined) text = e.text;
  return text;
}

// Plan 031 iteration 3 (I3-N7): the title the student gave the item (its latest `field: "title"` entry), or null (none,
// or set back to the generated title).
export function titleOf(entries: readonly EvidenceEntry[], item: string): string | null {
  let text: string | null = null;
  for (const e of entries) if (e.kind === "note" && e.item === item && e.field === "title") text = e.text;
  return text;
}

// Every item's note, by item (items whose note was emptied are left out).
export function notesOf(entries: readonly EvidenceEntry[]): ReadonlyMap<string, string> {
  const out = new Map<string, string>();
  for (const e of entries) {
    if (e.kind !== "note" || e.field !== undefined) continue;
    if (e.text === null) out.delete(e.item);
    else out.set(e.item, e.text);
  }
  return out;
}
