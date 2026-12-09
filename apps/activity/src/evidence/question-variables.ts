// Plan 021, unit OX3 (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, section 4.3 item 2 (a);
// docs/completion/021-OX3.md): the keyword table's rule, which reads the variables a written question names. Pure: no
// DOM, no clock, no model. Read by features/question.ts (to pre-select the variable chips) and by
// engine/external/open-relevance.ts (a written question with no confirmed chips). Kept here, outside features/ and
// engine/external/, because the import guard (src/actions/import-graph.test.ts) lets only features/engine.ts import
// engine/external and forbids engine/external from importing a feature.
//
// The rule (the authored table docs/pedagogy/store/authored/question-variables-flood.json, `rule`): the question is
// lower-cased and split into words at every character that is not a letter or a digit; a one-word stem matches a word
// that BEGINS with it; a stem of several words matches that many consecutive words, each beginning with its part; a
// variable is named when any of its stems matches; the variables are returned in the table's order. No fuzzy matching.
import type { QuestionVariablesTable } from "@hazbot/contracts";

// The question's words: lower-cased, split at every character that is not a letter or a digit.
export function questionWordsOf(text: string): string[] {
  return text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w !== "");
}

// Whether a stem (one or more words separated by one space) matches at some position.
export function stemMatches(words: readonly string[], stem: string): boolean {
  const parts = stem.split(" ");
  for (let i = 0; i + parts.length <= words.length; i++) if (parts.every((p, j) => words[i + j]!.startsWith(p))) return true;
  return false;
}

// The variables the keyword table names in a written question, in the table's order.
export function questionVariables(text: string, table: QuestionVariablesTable): string[] {
  const words = questionWordsOf(text);
  return table.variables.filter((v) => v.stems.some((s) => stemMatches(words, s))).map((v) => v.variable);
}
