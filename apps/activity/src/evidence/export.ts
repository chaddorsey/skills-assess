import type { EvidenceEntry } from "@hazbot/contracts";
import { openingLinkProblem, openingProblem } from "./opening";
import { statementLinkProblem, statementProblem } from "./statement";
import { timeCourseLinkProblem, timeCourseProblem } from "./time-course";
import { upgradeEntry } from "./upgrade";

// One entry per line, trailing newline. An empty record is the empty string.
export function exportJsonl(entries: readonly EvidenceEntry[]): string {
  return entries.map((e) => JSON.stringify(e) + "\n").join("");
}

// Entries written before KE4 are upgraded as they are read (upgrade.ts), so
// parse-then-export of such a file adds the four fields to its stream events.
//
// A `statement` entry (plan 007, T2) is checked as it is read: a malformed
// one, or an answer whose `posedSeq` is not an earlier posing of the same
// statement in the file, throws, naming its line. Other kinds are not checked
// here and read exactly as before. Plan 010, C11: an `opening` entry is
// checked the same way (opening.ts), and so, plan 011 F7, is a `time-course`
// entry (time-course.ts). A file written before F7 holds none and reads as
// before.
export function parseJsonl(text: string): EvidenceEntry[] {
  const out: EvidenceEntry[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.trim() === "") continue;
    const entry = upgradeEntry(JSON.parse(line) as EvidenceEntry);
    const problem = statementProblem(entry) ?? statementLinkProblem(entry, out);
    if (problem !== null) throw new Error(`line ${i + 1}: statement entry refused: ${problem}`);
    const opening = openingProblem(entry) ?? openingLinkProblem(entry, out);
    if (opening !== null) throw new Error(`line ${i + 1}: opening entry refused: ${opening}`);
    const timeCourse = timeCourseProblem(entry) ?? timeCourseLinkProblem(entry, out);
    if (timeCourse !== null) throw new Error(`line ${i + 1}: time-course entry refused: ${timeCourse}`);
    out.push(entry);
  }
  return out;
}
