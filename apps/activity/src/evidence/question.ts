import { QUESTION_MAX_CHARS, QUESTION_SOURCES, type EvidenceDraft, type EvidenceEntry, type QuestionSetEntry } from "@hazbot/contracts";

// Plan 020, unit CQ1 (docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md, section A): the
// `question-set` entry's runtime check, its key order, and the fold that gives the question in force on a page. Pure:
// no clock, no DOM. As note.ts checks its entry, a draft being appended (createRecord) and a record file being read
// (parseExport) are refused when malformed.
//
// What it requires (contracts evidence.ts, QuestionSetEntry):
//  - exactly its fields; `source` one of QUESTION_SOURCES;
//  - "activity" and "chosen": `activity` a<n>, `text` null (the approved words are the curriculum's);
//  - "written": `activity` null, `text` one line, trimmed, not blank, at most QUESTION_MAX_CHARS characters.
// Nothing links it to earlier entries: each change of the question appends one (the feature writes nothing when the
// question in force is already the same; features/question.ts).

type QuestionDraft = Extract<EvidenceDraft, { kind: "question-set" }>;

const KEYS = ["kind", "source", "activity", "text"] as const;
const STAMPS = ["seq", "at", "rung"];
const ACTIVITY = /^a\d+$/;

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const length = (s: string): number => [...s].length;

// What the student typed, as it is kept (the same rule as a note on a saved item, evidence/note.ts `noteText`): one
// line (any run of whitespace becomes one space), trimmed, cut to QUESTION_MAX_CHARS characters; null when nothing is
// left (an empty field sets nothing).
export function questionText(raw: string): string | null {
  const one = raw.replace(/\s+/g, " ").trim();
  if (one === "") return null;
  return [...one].slice(0, QUESTION_MAX_CHARS).join("").trim();
}

export function questionProblem(x: unknown): string | null {
  if (!isRecord(x) || x.kind !== "question-set") return null;
  const extra = Object.keys(x).find((k) => !(KEYS as readonly string[]).includes(k) && !STAMPS.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of a question-set entry`;
  const missing = KEYS.find((k) => !(k in x));
  if (missing !== undefined) return `field "${missing}" is missing`;
  if (!(QUESTION_SOURCES as readonly unknown[]).includes(x.source)) return `source "${String(x.source)}" is not one of ${QUESTION_SOURCES.join(", ")}`;
  if (x.source === "written") {
    if (x.activity !== null) return "a written question names no activity";
    if (typeof x.text !== "string" || x.text.trim() === "") return "a written question has no text";
    if (length(x.text) > QUESTION_MAX_CHARS) return `text is longer than ${QUESTION_MAX_CHARS} characters`;
    if (questionText(x.text) !== x.text) return "text is not one trimmed line";
    return null;
  }
  if (typeof x.activity !== "string" || !ACTIVITY.test(x.activity)) return "activity is not a<n>";
  if (x.text !== null) return "an activity's question carries no text (its words are the curriculum's)";
  return null;
}

// A checked draft rebuilt in its fixed key order (evidence.ts), so the exported bytes do not depend on the draft.
export function orderedQuestion(x: QuestionDraft): object {
  return { kind: x.kind, source: x.source, activity: x.activity, text: x.text };
}

// ---- The fold ---------------------------------------------------------------------------------------------------

// The question in force on `page`: its latest `question-set` entry written on that page (its `rung`), or null.
export function questionOf(entries: readonly EvidenceEntry[], page: string): QuestionSetEntry | null {
  let out: QuestionSetEntry | null = null;
  for (const e of entries) if (e.kind === "question-set" && e.rung === page) out = e;
  return out;
}

// Whether `draft` would change the question in force on the page (so the feature appends only a change).
export function questionChanges(now: QuestionSetEntry | null, draft: Pick<QuestionDraft, "source" | "activity" | "text">): boolean {
  return now === null || now.source !== draft.source || now.activity !== draft.activity || now.text !== draft.text;
}
