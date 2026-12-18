import { CONTENT_PIECES, type EvidenceEntry } from "@hazbot/contracts";
import { openingLinkProblem, openingProblem } from "./opening";
import { contextLinkProblem, contextProblem } from "./context";
import { cmmTurnLinkProblem, cmmTurnProblem } from "./cmm";
import { owlResponseLinkProblem, owlResponseProblem } from "./owl";
import { storyboardLinkProblem, storyboardProblem } from "./storyboard";
import type { ContentLine } from "./content";
import { noteLinkProblem, noteProblem } from "./note";
import { questionProblem } from "./question";
import { claimEntryLinkProblem, claimEntryProblem, thinkingClaimLinkProblem, thinkingClaimProblem } from "./claims";
import { rationaleLinkProblem, rationaleProblem } from "./rationale";
import { savedRunLinkProblem, savedRunProblem } from "./saved";
import { statementLinkProblem, statementProblem } from "./statement";
import { timeCourseLinkProblem, timeCourseProblem } from "./time-course";
import { upgradeEntry } from "./upgrade";
import { frameProblem } from "./frames";

// One entry per line, trailing newline. An empty record is the empty string.
export function exportJsonl(entries: readonly EvidenceEntry[]): string {
  return entries.map((e) => JSON.stringify(e) + "\n").join("");
}

// Plan 005, K14: the entries, then one line per content piece, each beginning
// with a `content` key (the item id) so it cannot be mistaken for an entry:
// `{"content": <item>, "piece": <piece>, "value": <value>}`. With no content
// this is exactly exportJsonl.
export function exportWithContent(entries: readonly EvidenceEntry[], content: readonly ContentLine[]): string {
  return exportJsonl(entries) + content.map((c) => JSON.stringify({ content: c.content, piece: c.piece, value: c.value }) + "\n").join("");
}

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);

// A parsed line is a content line when it is an object with a string
// `content` key and no `kind` (no record entry has a `content` key).
export const isContentLine = (x: unknown): boolean => isRecord(x) && typeof x.content === "string" && !("kind" in x);

function contentProblem(x: Record<string, unknown>): string | null {
  if (x.content === "") return "content names no item";
  if (typeof x.piece !== "string" || !(CONTENT_PIECES as readonly string[]).includes(x.piece)) return "piece is not a content piece";
  if (!("value" in x)) return "value is missing";
  const extra = Object.keys(x).find((k) => k !== "content" && k !== "piece" && k !== "value");
  if (extra !== undefined) return `field "${extra}" is not part of a content line`;
  return null;
}

// Entries written before KE4 are upgraded as they are read (upgrade.ts), so
// parse-then-export of such a file adds the four fields to its stream events.
//
// A `statement` entry (plan 007, T2) is checked as it is read: a malformed
// one, or an answer whose `posedSeq` is not an earlier posing of the same
// statement in the file, throws, naming its line. So are `saved`, `unsaved`
// and `attachment` entries (plan 005, V1; saved.ts). Plan 010, C11: an
// `opening` entry is checked the same way (opening.ts), and so, plan 011 F7,
// is a `time-course` entry (time-course.ts), and, plan 019 N1, a `note`
// entry (note.ts), and, plan 016 L3, a `frame` on a stream event (frames.ts). A file written before those
// holds none and reads as before. Other kinds are not checked here and read
// exactly as before.
//
// Content lines (plan 005, K14) are returned apart, in file order; a malformed
// one throws, naming its line. A file with none (every file written before
// plan 005) parses exactly as before.
export function parseExport(text: string): { entries: EvidenceEntry[]; content: ContentLine[] } {
  const out: EvidenceEntry[] = [];
  const content: ContentLine[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.trim() === "") continue;
    const parsed: unknown = JSON.parse(line);
    if (isContentLine(parsed)) {
      const x = parsed as Record<string, unknown>;
      const problem = contentProblem(x);
      if (problem !== null) throw new Error(`line ${i + 1}: content line refused: ${problem}`);
      content.push({ content: x.content as string, piece: x.piece as ContentLine["piece"], value: x.value });
      continue;
    }
    const entry = upgradeEntry(parsed as EvidenceEntry);
    const problem = statementProblem(entry) ?? statementLinkProblem(entry, out);
    if (problem !== null) throw new Error(`line ${i + 1}: statement entry refused: ${problem}`);
    const opening = openingProblem(entry) ?? openingLinkProblem(entry, out);
    if (opening !== null) throw new Error(`line ${i + 1}: opening entry refused: ${opening}`);
    // Plan 020, CX1: the context slides' entries (context.ts).
    const context = contextProblem(entry) ?? contextLinkProblem(entry, out);
    if (context !== null) throw new Error(`line ${i + 1}: context entry refused: ${context}`);
    const timeCourse = timeCourseProblem(entry) ?? timeCourseLinkProblem(entry, out);
    if (timeCourse !== null) throw new Error(`line ${i + 1}: time-course entry refused: ${timeCourse}`);
    // Plan 025, SB-R: a storyboard edit op (storyboard.ts). A record made without storyboard=1 holds none and reads as
    // before.
    const story = storyboardProblem(entry) ?? storyboardLinkProblem(entry, out);
    if (story !== null) throw new Error(`line ${i + 1}: storyboard entry refused: ${story}`);
    // Plan 024, CM1: a "Change my mind" turn (cmm.ts). A record made without cmm=1 holds none and reads as before.
    const cmm = cmmTurnProblem(entry) ?? cmmTurnLinkProblem(entry, out);
    if (cmm !== null) throw new Error(`line ${i + 1}: cmm-turn entry refused: ${cmm}`);
    // The owl (docs/completion/034-OWL.md): a response to the owl's question (owl.ts). A record made without owl=1
    // holds none and reads as before.
    const owl = owlResponseProblem(entry) ?? owlResponseLinkProblem(entry, out);
    if (owl !== null) throw new Error(`line ${i + 1}: owl-response entry refused: ${owl}`);
    // Plan 018, I1: a reply to "Why?" (rationale.ts).
    const rationale = rationaleProblem(entry) ?? rationaleLinkProblem(entry, out);
    if (rationale !== null) throw new Error(`line ${i + 1}: rationale entry refused: ${rationale}`);
    const savedProblem = savedRunProblem(entry) ?? savedRunLinkProblem(entry, out);
    if (savedProblem !== null) throw new Error(`line ${i + 1}: ${(entry as { kind: string }).kind} entry refused: ${savedProblem}`);
    // Plan 019, N1: a note on a saved item (note.ts).
    const note = noteProblem(entry) ?? noteLinkProblem(entry, out);
    if (note !== null) throw new Error(`line ${i + 1}: note entry refused: ${note}`);
    // Plan 020, CQ1: the central question (question.ts).
    const question = questionProblem(entry);
    if (question !== null) throw new Error(`line ${i + 1}: question-set entry refused: ${question}`);
    // Plan 020, CL1: a version of a statement, and the claim-attached, claim-detached and sub-question entries
    // (claims.ts). An entry written before CL1 holds none of them and reads as before.
    const thinkingClaim = thinkingClaimProblem(entry) ?? thinkingClaimLinkProblem(entry, out);
    if (thinkingClaim !== null) throw new Error(`line ${i + 1}: thinking entry refused: ${thinkingClaim}`);
    const claimEntry = claimEntryProblem(entry) ?? claimEntryLinkProblem(entry, out);
    if (claimEntry !== null) throw new Error(`line ${i + 1}: ${(entry as { kind: string }).kind} entry refused: ${claimEntry}`);
    // Plan 016, L3: a stream event's `frame` (the companion simulation's key; evidence/frames.ts). A `saved` entry's is
    // checked with the rest of it (saved.ts).
    if ((entry as { kind?: unknown }).kind === "student-event") {
      const frame = frameProblem(entry);
      if (frame !== null) throw new Error(`line ${i + 1}: student-event entry refused: ${frame}`);
    }
    out.push(entry);
  }
  return { entries: out, content };
}

// The entries of a file; its content lines, if any, are left out.
export function parseJsonl(text: string): EvidenceEntry[] {
  return parseExport(text).entries;
}
