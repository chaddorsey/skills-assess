// Plan 024, unit CM1 (CM-D8; docs/completion/024-CM1.md): the runtime check for `cmm-turn` entries (contracts
// evidence.ts CmmTurnEntry), modelled on context.ts and rationale.ts: for entries read from a file (parseExport) and
// drafts appended (createRecord's append).
//
// What it requires:
//  - exactly its fields: kind, posedSeq, statementId, who, move, text, cited;
//  - `posedSeq` a seq; `statementId` a non-blank string; `who` "student" or one of SIBLINGS;
//  - a student turn: `move` null or "close"; `text` null or a trimmed, non-blank string of at most CMM_TEXT_MAX_CHARS
//    characters; `cited` a list of at most CMM_MAX_CITED references, each `{kind: "run", run}` (a whole number from 1)
//    or `{kind: "item", item}` (a non-blank string), no two alike; and the turn says something (text, a cited run, or
//    the close);
//  - a sibling turn: `move` one of CMM_MOVES, `text` null, `cited` empty;
//  - plan 024, unit CM2 (round 4, CM-Q3): the optional `said`, a sibling turn's own words as its responder wrote them.
//    Its TYPE only is checked: a string, on a sibling turn (a student's words are its `text`). Its content is never
//    checked, filtered or cut (the owner: "no gating in our code"). Kept after `cited`; absent when the responder gave
//    only a move, so such a turn's bytes are CM1's;
//  - in the record: `posedSeq` names an earlier posing (a statement entry with response null) of the same statement
//    that was a counterclaim's (its support's decision key starts "R-prove:", evidence/prove.ts isProvePosing).
// Only `cmm-turn` entries are looked at; every other kind passes untouched.
import { CMM_MAX_CITED, CMM_MOVES, CMM_TEXT_MAX_CHARS, SIBLINGS, type EvidenceDraft, type EvidenceEntry } from "@hazbot/contracts";
import { isProvePosing } from "./prove";

type CmmTurnDraft = Extract<EvidenceDraft, { kind: "cmm-turn" }>;

const KEYS = ["kind", "posedSeq", "statementId", "who", "move", "text", "cited"] as const;
// Plan 024, CM2: may be absent.
const OPTIONAL = ["said"];
const STAMPS = ["seq", "at", "rung"];

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const isSeq = (x: unknown): boolean => Number.isInteger(x) && (x as number) >= 1;
const oneOf = (values: readonly string[], x: unknown): boolean => typeof x === "string" && values.includes(x);

function citedProblem(cited: unknown): string | null {
  if (!Array.isArray(cited)) return "cited is not a list";
  if (cited.length > CMM_MAX_CITED) return `cited holds more than ${CMM_MAX_CITED} references`;
  const seen = new Set<string>();
  for (const r of cited) {
    if (!isRecord(r)) return "a cited reference is not an object";
    if (r.kind === "run") {
      if (Object.keys(r).some((k) => k !== "kind" && k !== "run") || !isSeq(r.run)) return "a cited run is not {kind: \"run\", run: <whole number from 1>}";
    } else if (r.kind === "item") {
      if (Object.keys(r).some((k) => k !== "kind" && k !== "item") || typeof r.item !== "string" || r.item.trim() === "") return "a cited item is not {kind: \"item\", item: <id>}";
    } else return "a cited reference is not a run or a saved item";
    const key = JSON.stringify([r.kind, r.run ?? r.item]);
    if (seen.has(key)) return "a reference is cited twice";
    seen.add(key);
  }
  return null;
}

export function cmmTurnProblem(x: unknown): string | null {
  if (!isRecord(x) || x.kind !== "cmm-turn") return null;
  const extra = Object.keys(x).find((k) => !(KEYS as readonly string[]).includes(k) && !OPTIONAL.includes(k) && !STAMPS.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of a cmm-turn`;
  const missing = KEYS.find((k) => !(k in x));
  if (missing !== undefined) return `field "${missing}" is missing`;
  if (!isSeq(x.posedSeq)) return "posedSeq is not a seq";
  if (typeof x.statementId !== "string" || x.statementId.trim() === "") return "statementId is missing or empty";
  if (x.who === "student") {
    if ("said" in x) return "a student turn has no said (the student's words are its text)";
    if (x.move !== null && x.move !== "close") return "a student turn's move is null or close";
    if (x.text !== null) {
      if (typeof x.text !== "string" || x.text.trim() === "") return "a student turn's text is null or words";
      if (x.text !== x.text.trim()) return "a student turn's text is kept trimmed";
      if (x.text.length > CMM_TEXT_MAX_CHARS) return `a student turn's text is longer than ${CMM_TEXT_MAX_CHARS} characters`;
    }
    const c = citedProblem(x.cited);
    if (c !== null) return c;
    if (x.text === null && (x.cited as unknown[]).length === 0 && x.move === null) return "a student turn says nothing (no text, no cited run, not a close)";
    return null;
  }
  if (!oneOf(SIBLINGS, x.who)) return "who is not the student or one of the siblings";
  if (!oneOf(CMM_MOVES, x.move)) return "a sibling turn's move is not one of the menu's moves";
  if (x.text !== null) return "a sibling turn records no text (its words are the move's word row)";
  if (!Array.isArray(x.cited) || x.cited.length !== 0) return "a sibling turn cites nothing";
  if ("said" in x && typeof x.said !== "string") return "a sibling turn's said is a string when present";
  return null;
}

// A turn must name an earlier counterclaim posing of the same statement. Null when it does (or for another kind).
export function cmmTurnLinkProblem(x: unknown, earlier: readonly EvidenceEntry[]): string | null {
  if (!isRecord(x) || x.kind !== "cmm-turn") return null;
  const p = earlier.find((e) => e.seq === x.posedSeq);
  if (p === undefined || p.kind !== "statement" || p.response !== null || p.statementId !== x.statementId || !isProvePosing(earlier, p)) {
    return `posedSeq ${String(x.posedSeq)} is not a counterclaim posing of ${String(x.statementId)} in the record`;
  }
  return null;
}

// A checked draft rebuilt in its fixed key order, so the exported bytes do not depend on how it was built.
export function orderedCmmTurn(x: CmmTurnDraft): object {
  return {
    kind: x.kind,
    posedSeq: x.posedSeq,
    statementId: x.statementId,
    who: x.who,
    move: x.move,
    text: x.text,
    cited: x.cited.map((r) => (r.kind === "run" ? { kind: r.kind, run: r.run } : r.kind === "item" ? { kind: r.kind, item: r.item } : r)),
    // Plan 024, CM2: verbatim, last, only when present.
    ...(x.said !== undefined ? { said: x.said } : {}),
  };
}
