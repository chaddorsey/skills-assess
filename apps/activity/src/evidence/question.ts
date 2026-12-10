import { QUESTION_MAX_CHARS, QUESTION_MAX_VARIABLES, QUESTION_SOURCES, type EvidenceDraft, type EvidenceEntry, type QuestionSetEntry } from "@hazbot/contracts";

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
// Plan 021, unit OX3: an optional `variables` (OX-D4 (b), the variable chips the student confirmed), on a "written"
// entry only: a list of unique variable ids (lower-case words joined by "-"), at most QUESTION_MAX_VARIABLES, possibly
// empty (the student confirmed none). Absent, the entry is exactly as before (no key written, none required).

type QuestionDraft = Extract<EvidenceDraft, { kind: "question-set" }>;

const KEYS = ["kind", "source", "activity", "text"] as const;
const OPTIONAL = ["variables"];
const VARIABLE_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const STAMPS = ["seq", "at", "rung"];
const ACTIVITY = /^(a\d+|i[1-4])$/; // plan 028 QK (DEC-bg39): also Evolution Readiness's investigations i1 … i4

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
  const extra = Object.keys(x).find((k) => !(KEYS as readonly string[]).includes(k) && !STAMPS.includes(k) && !OPTIONAL.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of a question-set entry`;
  const missing = KEYS.find((k) => !(k in x));
  if (missing !== undefined) return `field "${missing}" is missing`;
  if (!(QUESTION_SOURCES as readonly unknown[]).includes(x.source)) return `source "${String(x.source)}" is not one of ${QUESTION_SOURCES.join(", ")}`;
  if ("variables" in x) {
    if (x.source !== "written") return "only a written question carries variables";
    const v = x.variables;
    if (!Array.isArray(v)) return "variables is not a list";
    if (v.length > QUESTION_MAX_VARIABLES) return `more than ${QUESTION_MAX_VARIABLES} variables`;
    if (!v.every((id) => typeof id === "string" && VARIABLE_ID.test(id))) return "a variable is not an id";
    if (new Set(v).size !== v.length) return "a variable is repeated";
  }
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
// `variables` is written last, and only when the draft has it (an entry without it has exactly the four keys).
export function orderedQuestion(x: QuestionDraft): object {
  const base = { kind: x.kind, source: x.source, activity: x.activity, text: x.text };
  return x.variables === undefined ? base : { ...base, variables: [...x.variables] };
}

// ---- The fold ---------------------------------------------------------------------------------------------------

// The question in force on `page`: its latest `question-set` entry written on that page (its `rung`), or null.
export function questionOf(entries: readonly EvidenceEntry[], page: string): QuestionSetEntry | null {
  let out: QuestionSetEntry | null = null;
  for (const e of entries) if (e.kind === "question-set" && e.rung === page) out = e;
  return out;
}

// Whether `draft` would change the question in force on the page (so the feature appends only a change). Plan 021,
// OX3: a draft that carries `variables` also changes it when its variables differ from the entry's (a confirmation of
// the chips); a draft without them compares exactly as before.
export function questionChanges(now: QuestionSetEntry | null, draft: Pick<QuestionDraft, "source" | "activity" | "text"> & { readonly variables?: readonly string[] }): boolean {
  if (!sameQuestion(now, draft)) return true;
  return draft.variables !== undefined && JSON.stringify(now!.variables ?? null) !== JSON.stringify(draft.variables);
}

// Plan 021, unit OX3: whether two question-set entries are the SAME question (source, activity and words), whatever
// their `variables`. A confirmation of the chips appends an entry that is the same question as the one before it, so
// a reader that asks "did the question change?" (plan 021 OX2's question in force, OX4's cap per question) should ask
// this, not compare entries.
export function sameQuestion(a: Pick<QuestionSetEntry, "source" | "activity" | "text"> | null, b: Pick<QuestionSetEntry, "source" | "activity" | "text"> | null): boolean {
  if (a === null || b === null) return a === b;
  return a.source === b.source && a.activity === b.activity && a.text === b.text;
}

// ---- The question in force at an entry (plan 021, unit OX2; OX-D3 best guess (a)) --------------------------------
//
// docs/plans/2026-12-09-021-feat-open-exploration-plan.md, section 3.2 G4 and OX-D3: a `claim-attached` entry's target
// "question" names no particular question, so after "Change question" on the open page every claim attached to the old
// question would show under the new one. Best guess (a), taken while the owner has not answered: each attachment and
// each sub-question belongs to the question in force at its seq on its page (the latest `question-set` before it there).
// Derived from the record's order alone: no new kind, no new field.

// The question in force on `page` just before `seq`: the latest `question-set` entry written on that page (its `rung`)
// with a smaller seq, or null.
export function questionInForceAt(entries: readonly EvidenceEntry[], page: string | null, seq: number): QuestionSetEntry | null {
  let out: QuestionSetEntry | null = null;
  for (const e of entries) if (e.kind === "question-set" && e.rung === page && e.seq < seq) out = e;
  return out;
}

// The question an entry written on `page` at `seq` belongs to: the question in force there at its seq; for an entry
// written before the page's first question (the open page lets a student attach before writing one), that first
// question, the one it was waiting for. Null only when the page has no question at all; such an entry belongs to
// whatever question is in force (OX2 best guess 2, docs/completion/021-OX2.md), so an older record reads as before.
export function questionBoundAt(entries: readonly EvidenceEntry[], page: string | null, seq: number): QuestionSetEntry | null {
  const before = questionInForceAt(entries, page, seq);
  if (before !== null) return before;
  for (const e of entries) if (e.kind === "question-set" && e.rung === page && e.seq > seq) return e;
  return null;
}

// Which question an entry is, for comparing two entries: an activity's question by its activity (an activity page writes
// its own entry for the same question, and the open page's "chosen" names the same activity), a written one by its
// words. Null for no question.
export function questionKey(q: Pick<QuestionSetEntry, "source" | "activity" | "text"> | null): string | null {
  if (q === null) return null;
  return q.activity !== null ? `activity:${q.activity}` : `written:${q.text ?? ""}`;
}
