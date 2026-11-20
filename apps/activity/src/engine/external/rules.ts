// The rules for words an external proposer supplies with an intent (plan Unit
// E8, amendments 39, 46, 47): the SAME rules the policy's own sentences obey,
// which policy/words.test.ts checks. They are restated here as code because
// the policy's sentences are authored and tested, while a proposal's words
// arrive at run time and must be checked before the page shows them.
// external.test.ts holds a parity test: every sentence the policy can show
// passes this check, and every list below is the same list as in
// policy/words.test.ts (read from its source).
//
//   empty      the words are not empty, and have no leading or trailing space
//   length     at most SENTENCE_MAX_LENGTH (140) characters
//   verdict    no verdict of correct or incorrect, no praise of the person
//   steering   (amendment 47) no "test", "compare", "experiment", "control",
//              "variable" — applied only BEFORE the student has set up a
//              comparison of their own (no completed run has varied the page's
//              variable). The plural noun "controls" (the simulation's
//              buttons) is allowed.
//   answer     never the answer: a sentence that names a condition a page
//              asks about must not also say what that condition does
//
// The words are shown BY THE PAGE, in its card (amendment 46); never by Hazbot.
import type { WordsRule } from "@hazbot/contracts";
import { SENTENCE_MAX_LENGTH } from "../policy/words";

export const BANNED_PHRASES = [
  "correct",
  "incorrect",
  "wrong",
  "right answer",
  "the answer",
  "good job",
  "great job",
  "well done",
  "nice work",
  "good work",
  "you got it",
  "that's right",
  "that is right",
  "exactly right",
  "mistake",
  "error",
  "oops",
  "should have",
  "you need to",
  "you must",
  "i'm out of ideas",
  "smart",
] as const;

export const STEERING = /\b(test\w*|compar\w*|experiment\w*|variable\w*|control(?!s\b)\w*)\b/i;
export const ANSWER_TERMS =
  /\b(drought|dry|drier|driest|wet|wetter|moist\w*|slope\w*|steep\w*|uphill|downhill|mountain\w*|hill\w*|terrain|plains?|wind\w*|vegetation|grass\w*|shrubs?|forest\w*|trees?|fuel)\b/i;
export const EFFECT_WORDS =
  /\b(fast\w*|slow\w*|quick\w*|more|less|bigger|smaller|larger|further|farther|hotter|increase\w*|decrease\w*|spreads?|burns?|causes?|makes?|leads?|because|speeds?|worse|stronger|weaker)\b/i;

const flat = (s: string) => s.toLowerCase().replace(/[^a-z']+/g, " ").trim();

export type WordsCheck = { readonly ok: true } | { readonly ok: false; readonly rule: WordsRule; readonly detail: string };

// `steering`: whether the steering ban applies (true unless the student has
// already varied the page's variable in a completed run).
export function checkWords(text: unknown, opts: { readonly steering: boolean }): WordsCheck {
  if (typeof text !== "string") return { ok: false, rule: "empty", detail: "words must be text" };
  if (text.length === 0 || text.trim() !== text) {
    return { ok: false, rule: "empty", detail: "words must be non-empty, with no leading or trailing space" };
  }
  if (text.length > SENTENCE_MAX_LENGTH) {
    return { ok: false, rule: "length", detail: `${text.length} characters; the limit is ${SENTENCE_MAX_LENGTH}` };
  }
  const f = ` ${flat(text)} `;
  for (const phrase of BANNED_PHRASES) {
    if (f.includes(` ${phrase} `)) return { ok: false, rule: "verdict", detail: `uses "${phrase}"` };
  }
  if (opts.steering) {
    const m = STEERING.exec(text);
    if (m) return { ok: false, rule: "steering", detail: `uses "${m[0].toLowerCase()}" before the student has varied anything` };
  }
  const names = ANSWER_TERMS.exec(text);
  const effect = EFFECT_WORDS.exec(text);
  if (names && effect) {
    return { ok: false, rule: "answer", detail: `names "${names[0].toLowerCase()}" and says what it does ("${effect[0].toLowerCase()}")` };
  }
  return { ok: true };
}
