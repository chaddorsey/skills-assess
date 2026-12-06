import { ASSISTANCE_STATES, type EvidenceDraft, type EvidenceEntry } from "@hazbot/contracts";

type RationaleDraft = Extract<EvidenceDraft, { kind: "rationale" }>;

// The runtime check for `rationale` entries (plan 018, unit I1; technical decision TD3), for entries read from a file
// (parseExport) and drafts appended (createRecord's append), as statement.ts and opening.ts check theirs.
//
// What it requires (evidence.ts, RationaleEntry):
//  - exactly its fields; `stanceSeq` a seq; `question` and `text` not blank (a skipped "Why?" writes nothing, so an
//    empty reply is never an entry); `version` an integer from 1; `previousSeq` null for version 1, else a seq;
//  - the stamp `prompted-neutral` with `supportSeq: null` (a question the activity asked that names no content);
//  - in the record: `stanceSeq` names an earlier statement ANSWER (any response) or an earlier opening ANSWER (the
//    shape allows it; by the owner's answer D16 nothing writes one today); a later version's `previousSeq` names the
//    rationale entry of the same stance with the version before.
// Only `rationale` entries are looked at; every other kind passes untouched.

const KEYS = ["kind", "stanceSeq", "question", "text", "version", "previousSeq", "assistance", "supportSeq"] as const;
const STAMPS = ["seq", "at", "rung"];

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const isSeq = (x: unknown): boolean => Number.isInteger(x) && (x as number) >= 1;
const isText = (x: unknown): boolean => typeof x === "string" && x.trim() !== "";

export function rationaleProblem(x: unknown): string | null {
  if (!isRecord(x) || x.kind !== "rationale") return null;
  const extra = Object.keys(x).find((k) => !(KEYS as readonly string[]).includes(k) && !STAMPS.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of a rationale`;
  const missing = KEYS.find((k) => !(k in x));
  if (missing !== undefined) return `field "${missing}" is missing`;
  if (!isSeq(x.stanceSeq)) return "stanceSeq is not a seq";
  if (!isText(x.question)) return "question is missing or empty";
  if (!isText(x.text)) return "text is missing or empty (a skipped Why? writes nothing)";
  if (!Number.isInteger(x.version) || (x.version as number) < 1) return "version is not an integer from 1";
  if (x.version === 1 ? x.previousSeq !== null : !isSeq(x.previousSeq)) return "previousSeq is null exactly for version 1, else a seq";
  if (typeof x.assistance !== "string" || !(ASSISTANCE_STATES as readonly string[]).includes(x.assistance)) return "assistance is not an assistance state";
  if (x.assistance !== "prompted-neutral" || x.supportSeq !== null) return "a rationale is stamped prompted-neutral with supportSeq null";
  return null;
}

export function rationaleLinkProblem(x: unknown, earlier: readonly EvidenceEntry[]): string | null {
  if (!isRecord(x) || x.kind !== "rationale") return null;
  const stance = earlier.find((e) => e.seq === x.stanceSeq);
  const isStance = stance !== undefined && ((stance.kind === "statement" && stance.response !== null) || (stance.kind === "opening" && stance.phase === "answer"));
  if (!isStance) return `stanceSeq ${String(x.stanceSeq)} is not a stance (a statement answer) or an opening answer in the record`;
  if (x.previousSeq !== null) {
    const prev = earlier.find((e) => e.seq === x.previousSeq);
    if (prev === undefined || prev.kind !== "rationale" || prev.stanceSeq !== x.stanceSeq || prev.version !== (x.version as number) - 1) {
      return `previousSeq ${String(x.previousSeq)} is not version ${(x.version as number) - 1} of the rationale for #${String(x.stanceSeq)}`;
    }
  }
  return null;
}

// A checked draft rebuilt in its fixed key order (evidence.ts), so the exported bytes do not depend on the draft.
export function orderedRationale(x: RationaleDraft): object {
  return {
    kind: x.kind,
    stanceSeq: x.stanceSeq,
    question: x.question,
    text: x.text,
    version: x.version,
    previousSeq: x.previousSeq,
    assistance: x.assistance,
    supportSeq: x.supportSeq,
  };
}
