import { CONTEXT_TRIGGERS, OPENING_FORMS, type EvidenceDraft, type EvidenceEntry } from "@hazbot/contracts";

type ContextDraft = Extract<EvidenceDraft, { kind: "context" }>;

// The runtime check for `context` entries (plan 020, unit CX1; contracts evidence.ts ContextEntry), modelled on
// opening.ts: for entries that arrive as data (a record file being read, parseJsonl) and a draft being appended
// (createRecord).
//
// What it requires:
//  - every entry: `deckId` a non-blank string, `phase` shown or dismissed, and no field outside its phase's shape (so
//    no score, verdict or rating can ride along);
//  - `shown`: `form` modal or beside; `trigger` entry or reopen;
//  - `dismissed`: `shownSeq` a seq naming an earlier `shown` entry of the same deck; `reached` and `of` whole numbers,
//    1 <= reached <= of.
// Only `context` entries are looked at; every other kind passes untouched.

const SHOWN_KEYS = ["kind", "deckId", "phase", "form", "trigger"] as const;
const DISMISSED_KEYS = ["kind", "deckId", "phase", "shownSeq", "reached", "of"] as const;
const STAMPS = ["seq", "at", "rung"];

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const isSeq = (x: unknown): boolean => Number.isInteger(x) && (x as number) >= 1;
const oneOf = (values: readonly string[], x: unknown): boolean => typeof x === "string" && values.includes(x);

export function contextProblem(x: unknown): string | null {
  if (!isRecord(x) || x.kind !== "context") return null;
  if (typeof x.deckId !== "string" || x.deckId.trim() === "") return "deckId is missing or empty";
  const allowed: readonly string[] | undefined = x.phase === "shown" ? SHOWN_KEYS : x.phase === "dismissed" ? DISMISSED_KEYS : undefined;
  if (allowed === undefined) return "phase is not shown or dismissed";
  const extra = Object.keys(x).find((k) => !allowed.includes(k) && !STAMPS.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of a context ${String(x.phase)} entry`;
  const missing = allowed.find((k) => !(k in x));
  if (missing !== undefined) return `field "${missing}" is missing`;
  if (x.phase === "shown") {
    if (!oneOf(OPENING_FORMS, x.form)) return "form is not modal or beside";
    return oneOf(CONTEXT_TRIGGERS, x.trigger) ? null : "trigger is not entry or reopen";
  }
  if (!isSeq(x.shownSeq)) return "shownSeq is not a seq";
  if (!Number.isInteger(x.of) || (x.of as number) < 1) return "of is not a whole number from 1";
  if (!Number.isInteger(x.reached) || (x.reached as number) < 1 || (x.reached as number) > (x.of as number)) return "reached is not a whole number from 1 to of";
  return null;
}

// A dismissal must name an earlier `shown` entry of the same deck. Null when it can (or for a `shown` entry, or
// another kind).
export function contextLinkProblem(x: unknown, earlier: readonly EvidenceEntry[]): string | null {
  if (!isRecord(x) || x.kind !== "context" || x.phase !== "dismissed") return null;
  const shown = earlier.find((e) => e.seq === x.shownSeq);
  if (shown === undefined || shown.kind !== "context" || shown.phase !== "shown" || shown.deckId !== x.deckId) {
    return `shownSeq ${String(x.shownSeq)} is not a showing of ${String(x.deckId)} in the record`;
  }
  return null;
}

// A checked context draft rebuilt in its fixed key order, so the exported bytes do not depend on how it was built.
export function orderedContext(x: ContextDraft): object {
  if (x.phase === "shown") return { kind: x.kind, deckId: x.deckId, phase: x.phase, form: x.form, trigger: x.trigger };
  return { kind: x.kind, deckId: x.deckId, phase: x.phase, shownSeq: x.shownSeq, reached: x.reached, of: x.of };
}
