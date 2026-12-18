// The owl (docs/completion/034-OWL.md): the runtime check for `owl-response` entries (contracts evidence.ts
// OwlResponseEntry), modelled on cmm.ts: for entries read from a file (parseExport) and drafts appended
// (createRecord's append).
//
// What it requires:
//  - exactly its fields: kind, actor, askedSeq, question, text;
//  - `actor` "student"; `askedSeq` a seq; `question` a non-blank string;
//  - `text` the student's words: a trimmed, non-blank string of at most OWL_RESPONSE_MAX_CHARS characters;
//  - in the record: `askedSeq` names an earlier `action-dispatched` entry whose action is an `owlAsk` holding exactly
//    `question`, and no earlier `owl-response` names it (one question takes one response).
// Only `owl-response` entries are looked at; every other kind passes untouched.
import { OWL_RESPONSE_MAX_CHARS, type Action, type ActionOf, type EvidenceDraft, type EvidenceEntry } from "@hazbot/contracts";

type OwlResponseDraft = Extract<EvidenceDraft, { kind: "owl-response" }>;

const KEYS = ["kind", "actor", "askedSeq", "question", "text"] as const;
const STAMPS = ["seq", "at", "rung"];

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const isSeq = (x: unknown): boolean => Number.isInteger(x) && (x as number) >= 1;

export function owlResponseProblem(x: unknown): string | null {
  if (!isRecord(x) || x.kind !== "owl-response") return null;
  const extra = Object.keys(x).find((k) => !(KEYS as readonly string[]).includes(k) && !STAMPS.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of an owl-response`;
  const missing = KEYS.find((k) => !(k in x));
  if (missing !== undefined) return `field "${missing}" is missing`;
  if (x.actor !== "student") return "actor is not the student";
  if (!isSeq(x.askedSeq)) return "askedSeq is not a seq";
  if (typeof x.question !== "string" || x.question.trim() === "") return "question is missing or empty";
  if (typeof x.text !== "string" || x.text.trim() === "") return "text is missing or empty";
  if (x.text !== x.text.trim()) return "text is kept trimmed";
  if (x.text.length > OWL_RESPONSE_MAX_CHARS) return `text is longer than ${OWL_RESPONSE_MAX_CHARS} characters`;
  return null;
}

// Plan 033, unit O2: a question is put up by `owlAsk` or by `owlAskPicture` (the same question with a picture).
const isOwlAsk = (a: Action): a is ActionOf<"owlAsk"> | ActionOf<"owlAskPicture"> => a.type === "owlAsk" || a.type === "owlAskPicture";
const pictureOf = (a: ActionOf<"owlAsk"> | ActionOf<"owlAskPicture">): string | null => (a.type === "owlAskPicture" ? a.picture : null);

// A response must name an earlier `owlAsk` of the same question that has no response yet. Null when it does (or for
// another kind).
export function owlResponseLinkProblem(x: unknown, earlier: readonly EvidenceEntry[]): string | null {
  if (!isRecord(x) || x.kind !== "owl-response") return null;
  const asked = earlier.find((e) => e.seq === x.askedSeq);
  if (asked === undefined || asked.kind !== "action-dispatched" || !isOwlAsk(asked.action) || asked.action.text.trim() !== x.question) {
    return `askedSeq ${String(x.askedSeq)} is not an owlAsk of this question in the record`;
  }
  if (earlier.some((e) => e.kind === "owl-response" && e.askedSeq === x.askedSeq)) return `the question asked at #${String(x.askedSeq)} already has a response`;
  return null;
}

// A checked draft rebuilt in its fixed key order, so the exported bytes do not depend on how it was built.
export function orderedOwlResponse(x: OwlResponseDraft): object {
  return { kind: x.kind, actor: x.actor, askedSeq: x.askedSeq, question: x.question, text: x.text };
}

// ---- Reading the record ----------------------------------------------------------------------------------------------

export interface OwlQuestion {
  // The `owlAsk`'s `action-dispatched` seq, the page it was asked on, and the question as shown.
  readonly askedSeq: number;
  readonly page: string | null;
  readonly question: string;
  // Plan 033, unit O2: the allowlist ID of the picture shown with it (`owlAskPicture`), or null.
  readonly picture: string | null;
  // The student's response, or null while there is none.
  readonly response: { readonly seq: number; readonly text: string } | null;
}

// Every question the owl has asked, in order, each with its response when it has one.
export function owlQuestions(entries: readonly EvidenceEntry[]): OwlQuestion[] {
  const out: OwlQuestion[] = [];
  for (const e of entries) {
    if (e.kind === "action-dispatched" && isOwlAsk(e.action)) out.push({ askedSeq: e.seq, page: e.rung, question: e.action.text.trim(), picture: pictureOf(e.action), response: null });
    else if (e.kind === "owl-response") {
      const i = out.findIndex((q) => q.askedSeq === e.askedSeq);
      if (i >= 0) out[i] = { ...out[i]!, response: { seq: e.seq, text: e.text } };
    }
  }
  return out;
}

// The question to bring back after a reload: the page's last `owlAsk` when it has no response and nothing since has
// withdrawn it: a later `owlLeave`, or the page left (a `rung` entering ANOTHER page; a reload's own `rung` re-enters
// the same page and withdraws nothing, the convention of features/change-my-mind.ts `cmmRestorable`). Null otherwise.
export function owlOpenQuestion(entries: readonly EvidenceEntry[], page: string): OwlQuestion | null {
  let open: OwlQuestion | null = null;
  for (const e of entries) {
    if (e.kind === "action-dispatched" && isOwlAsk(e.action)) open = e.rung === page ? { askedSeq: e.seq, page: e.rung, question: e.action.text.trim(), picture: pictureOf(e.action), response: null } : null;
    else if (open === null) continue;
    else if (e.kind === "owl-response" && e.askedSeq === open.askedSeq) open = null;
    else if (e.kind === "action-dispatched" && e.action.type === "owlLeave") open = null;
    else if (e.kind === "rung" && e.enteredRung !== page) open = null;
  }
  return open;
}
