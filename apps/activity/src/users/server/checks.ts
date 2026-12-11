// Plan 029, unit DU2 (docs/completion/029-DU2.md, "Validation"): the record's own validation, for the shared backing's
// server (users/server/api.ts). The dev server loads this module through its own module graph (users/server/plugin.ts,
// ssrLoadModule), because it imports the record's code (TypeScript, and @hazbot/contracts as TypeScript source).
//
// One more entry is checked as a reader of the record checks it: export.ts parseExport over the stored record plus the
// new line (the same chain of checks that reads an exported file: statement, opening, context, time-course,
// storyboard, Change my mind, rationale, saved runs, notes, the question, claims, frames). The record's code is not
// changed; this only calls it.
import { parseExport } from "../../evidence/export";

export function entryProblem(priorText: string, line: string): string | null {
  try {
    const { entries, content } = parseExport(`${priorText}${line}\n`);
    if (content.length > 0) return "a content line is not an entry";
    if (entries.length === 0) return "no entry";
    return null;
  } catch (e) {
    return String((e as Error)?.message ?? e);
  }
}
