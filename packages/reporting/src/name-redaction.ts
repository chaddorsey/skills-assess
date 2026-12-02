// A best-effort, clearly limited detector of personal names in a student's typed
// text (plan 010 unit C14). Pure: no DOM, no network, no node:fs, no model. It is
// applied ONLY to what a scorer request carries (scorer.ts); local records are
// never altered.
//
// WHAT IT IS NOT. It is not name recognition. It is a list of 1,185 given names
// (name-list.generated.ts, from the operating system's /usr/share/dict/propernames,
// minus an explicit exclusion list) plus cue patterns plus a capitalisation rule.
// There is NO surname list: a surname is caught only by a cue ("Mr. Smith"), by
// two capitalised words together ("Maria Lopez"), or by the capitalisation rule
// (a capitalised word that is not the first of a sentence and is not vocabulary).
// A nickname, an uncommon name, a name in lower case, a misspelt name, a school or a
// town typed in lower case are NOT reliably caught. It is not sufficient by itself
// for sending text to a hosted model. It errs towards withholding, so it also hits
// words that are not names (a capitalised word mid-sentence that it does not know).
//
// THE RULES (every hit carries its rule id; `spans` are [start, end) offsets into
// the text, in UTF-16 code units). A "token" is a run of letters, with inner
// apostrophes and hyphens ("Jean-Pierre", "Maria's"); a trailing 's is dropped
// before any lookup. A token is "capitalised" when its first letter is upper case
// and it is not all upper case (a shouted word such as "WIND" is not treated as a
// name; a shouted word that IS a listed name still hits rule 1). A token is the
// "first of a sentence" when only spaces, quotes, brackets or list marks lie between
// it and the start of the text, a . ! ? or a line break.
//   allowed vocabulary: ALLOWED_WORDS below. A token in it is never a candidate for
//     rules 3 to 8, and never for rule 1 either (the exclusion list has already taken
//     collisions out of the name list, and a test asserts the two sets do not meet).
//   1 listed-name        a capitalised token whose lower case is in the name list.
//                        Position does not matter (the first word of a sentence counts).
//                        A lower-case listed token with no cue does NOT hit by itself.
//   2 cue-my-name-is     "my name is" or "my name's" (the phrase itself is the hit,
//                        and the word after it is part of the span).
//   3 cue-i-am           "I am" or "I'm" followed by a capitalised token that is not
//                        allowed, or by a listed token in ANY case ("I am tom").
//   4 cue-call-me        "call me" followed by the same kind of token.
//   5 cue-relation       "my friend / teacher / mom / dad / mother / father / brother /
//                        sister / cousin / neighbor / neighbour / uncle / aunt / grandma /
//                        grandpa" followed by the same kind of token.
//   6 cue-title          Mr / Mrs / Ms / Miss / Dr / Coach, capitalised, followed by the
//                        same kind of token.
//   7 capitalised-pair   two adjacent capitalised tokens (a single space or tab between
//                        them) that are both not allowed: "Maria Lopez", "Cedar Rapids".
//                        The first of a sentence counts.
//   8 capitalised-mid-sentence  a capitalised token that is not the first of a sentence
//                        and is not allowed.
// Not a rule: a lower-case listed name with no cue ("will", "mark", "rose" are
// written by students as ordinary words, so they are not withheld).

import { GIVEN_NAMES } from "./name-list.generated";
import {
  FLOOD_ANCHORS,
  FLOOD_GRAPH_SERIES,
  FLOOD_REGION_NAMES,
  FLOOD_STATEMENTS,
  CBIO_ANCHORS,
  WILDFIRE_STATEMENTS,
} from "@hazbot/contracts";

export const NAME_MARKER = "[name withheld]";

export const NAME_RULE_IDS = [
  "listed-name",
  "cue-my-name-is",
  "cue-i-am",
  "cue-call-me",
  "cue-relation",
  "cue-title",
  "capitalised-pair",
  "capitalised-mid-sentence",
] as const;
export type NameRuleId = (typeof NAME_RULE_IDS)[number];

export interface NameSpan {
  readonly rule: NameRuleId;
  readonly start: number;
  readonly end: number;
}
export interface NameDetection {
  readonly hits: readonly NameRuleId[];
  readonly spans: readonly NameSpan[];
}

// ---- The allowed vocabulary -------------------------------------------------------

// WRITTEN BY HAND (the wildfire simulation's data is not exported from the contracts
// package's index, and the display words are not data anywhere): the three
// activities' own terms as a student sees them, the four levels of the rubric,
// and place-type labels. It is a judgement, not an exhaustive list of every label.
const ACTIVITY_VOCABULARY = [
  "Hazbot", "Concord", "Wildfire", "Flood", "Flooding", "Explorer", "Connected", "Bio", "Spaces", "Simulation",
  "Zone", "Zones", "Drought", "Wind", "Terrain", "Vegetation", "Levee", "Levees", "Rainfall", "Rain", "Start", "Stop",
  "Graph", "Setup", "Spark", "Town", "Fireline", "Helitack", "Burned", "Burning", "Restart", "Reload", "Reset", "Clear",
  "Run", "Runs", "Gauge", "Maps", "Map", "Camera", "Zoom", "Time", "Slider", "Intensity", "Duration", "Starting", "Water",
  "Level", "Levels", "Fire", "Next", "Key", "Switch", "Panel", "Tab", "Backpack", "Sample", "Explore", "Breed",
  "Grass", "Shrub", "Shrubs", "Forest", "Foothills", "Plains", "Mountains", "Mountain", "Hills", "Valley", "River", "Lake", "Ocean",
  "Low", "Medium", "High", "Moderate", "Dry", "Moist", "Wet", "North", "South", "East", "West",
  "Exploring", "Analyzing", "Integrating", "Extending", "Rung", "Page", "Sign", "Family",
];

// Days, months, and a few proper words that are not personal: "I", "Earth", "United States".
const CALENDAR_AND_PLACES = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
  "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December",
  "Jan", "Feb", "Mar", "Apr", "Jun", "Jul", "Aug", "Sep", "Sept", "Oct", "Nov", "Dec",
  "I", "I'm", "I'll", "I've", "I'd", "Earth", "United", "States", "America", "American", "Sun", "Moon",
];

// Ordinary words: function words and the commonest words a student starts or
// continues a sentence with. They keep "I am Not sure" and "Then" mid-line from
// being taken for names.
const COMMON_WORDS = (
  "a an the and or but if then so because when while where what which who whom whose why how that this these those there here " +
  "it its he she they we you me my mine our your his her their them us is am are was were be been being do does did done have has had " +
  "not no yes can could will would shall should may might must also just very more most less much many some any all each every other " +
  "another both either neither one two three four five six first second third next last after before now again still only even about " +
  "above across against along among around at by down for from in into near of off on onto out over through to toward towards under " +
  "up upon with within without like as than though although however thus ok okay oh well maybe sure yes sometimes always never " +
  "when whenever since until unless once too really think thought see saw look looked noticed tried try made make got get put " +
  "did didn't don't doesn't can't won't isn't wasn't it's that's there's what's"
).split(/\s+/);

// Words of the approved statements (text a student may echo) and the flood and
// connected-bio vocabulary, read from the contracts data at MODULE LOAD, lower-cased.
function derivedWords(): string[] {
  const out: string[] = [];
  const add = (s: string): void => {
    for (const m of s.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []) out.push(m);
  };
  for (const s of WILDFIRE_STATEMENTS) add(s.words);
  for (const s of FLOOD_STATEMENTS) add(s.words);
  for (const k of Object.keys(FLOOD_ANCHORS)) add(k.replace(/-/g, " "));
  for (const k of Object.keys(CBIO_ANCHORS)) add(k.replace(/-/g, " "));
  for (const k of [...FLOOD_REGION_NAMES, ...FLOOD_GRAPH_SERIES]) add(k.replace(/-/g, " "));
  add("Maps Graph");
  return out;
}

export const ALLOWED_WORDS: ReadonlySet<string> = new Set(
  [...ACTIVITY_VOCABULARY, ...CALENDAR_AND_PLACES, ...COMMON_WORDS, ...derivedWords()].map((w) => w.toLowerCase().replace(/’/g, "'")),
);

const NAMES: ReadonlySet<string> = new Set(GIVEN_NAMES);

// Names that are also allowed vocabulary: expected to be empty (a test asserts it).
export function nameVocabularyOverlap(): string[] {
  return GIVEN_NAMES.filter((n) => ALLOWED_WORDS.has(n));
}

export const NAME_LIST_SIZE = GIVEN_NAMES.length;

// ---- Tokens -----------------------------------------------------------------------

interface Tok {
  readonly start: number;
  readonly end: number;
  readonly raw: string;
  readonly key: string; // lower case, apostrophes straightened, trailing 's dropped
  readonly cap: boolean; // first letter upper case, and not all upper case
  readonly shouted: boolean; // two or more letters, all upper case
  readonly firstOfSentence: boolean;
}

function tokenise(text: string): Tok[] {
  const toks: Tok[] = [];
  const re = /[A-Za-z][A-Za-z'’]*(?:-[A-Za-z][A-Za-z'’]*)*/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const raw = m[0];
    const letters = raw.replace(/[^A-Za-z]/g, "");
    const shouted = letters.length >= 2 && letters === letters.toUpperCase();
    const first = raw[0]!;
    const upperFirst = first === first.toUpperCase();
    // Sentence start: look back over spaces, quotes, brackets and list marks.
    let i = m.index - 1;
    let initial = true;
    while (i >= 0) {
      const c = text[i]!;
      if (c === "\n" || c === "\r") break;
      if (/[\s"'“”‘’([{*•-]/.test(c)) {
        i--;
        continue;
      }
      initial = /[.!?]/.test(c);
      break;
    }
    toks.push({
      start: m.index,
      end: m.index + raw.length,
      raw,
      key: raw.toLowerCase().replace(/’/g, "'").replace(/'s$/, ""),
      cap: upperFirst && !shouted,
      shouted: shouted && upperFirst,
      firstOfSentence: initial,
    });
  }
  return toks;
}

const rawKey = (t: Tok): string => t.raw.toLowerCase().replace(/’/g, "'");
const inNames = (t: Tok): boolean => NAMES.has(t.key) || (t.key.includes("-") && t.key.split("-").some((p) => NAMES.has(p)));
const allowed = (t: Tok): boolean => ALLOWED_WORDS.has(t.key) || ALLOWED_WORDS.has(rawKey(t));

// The token after a cue counts as a name when it is capitalised and not allowed, or
// listed in any case and not allowed.
const nameAfterCue = (t: Tok | undefined): t is Tok => t !== undefined && !allowed(t) && (t.cap || t.shouted || inNames(t));

const RELATIONS = new Set(["friend", "teacher", "mom", "dad", "mother", "father", "brother", "sister", "cousin", "neighbor", "neighbour", "uncle", "aunt", "grandma", "grandpa"]);
const TITLES = new Set(["Mr", "Mrs", "Ms", "Miss", "Dr", "Coach"]);

// ---- Detection --------------------------------------------------------------------

export function detectNames(text: string): NameDetection {
  const toks = tokenise(text);
  const spans: NameSpan[] = [];
  const add = (rule: NameRuleId, a: Tok, b: Tok = a): void => void spans.push({ rule, start: a.start, end: b.end });

  toks.forEach((t, i) => {
    const next = toks[i + 1];
    const k = rawKey(t);
    // 1
    if ((t.cap || t.shouted) && NAMES.has(t.key) && !allowed(t)) add("listed-name", t);
    else if ((t.cap || t.shouted) && t.key.includes("-") && inNames(t) && !allowed(t)) add("listed-name", t);
    // 2
    if (k === "my" && next !== undefined) {
      const n1 = rawKey(next);
      const n2 = toks[i + 2];
      if (n1 === "name's") add("cue-my-name-is", t, n2 ?? next);
      else if (n1 === "name" && n2 !== undefined && rawKey(n2) === "is") add("cue-my-name-is", t, toks[i + 3] ?? n2);
      // 5
      else if (RELATIONS.has(n1) && nameAfterCue(n2)) add("cue-relation", t, n2);
    }
    // 3
    if (k === "i" && next !== undefined && rawKey(next) === "am" && nameAfterCue(toks[i + 2])) add("cue-i-am", t, toks[i + 2]!);
    if ((k === "i'm") && nameAfterCue(next)) add("cue-i-am", t, next!);
    // 4
    if (k === "call" && next !== undefined && rawKey(next) === "me" && nameAfterCue(toks[i + 2])) add("cue-call-me", t, toks[i + 2]!);
    // 6
    if (TITLES.has(t.raw) && nameAfterCue(next)) add("cue-title", t, next!);
    // 7
    if (t.cap && !allowed(t) && next !== undefined && next.cap && !allowed(next) && /^[ \t]+$/.test(text.slice(t.end, next.start))) add("capitalised-pair", t, next);
    // 8
    if (t.cap && !t.firstOfSentence && !allowed(t)) add("capitalised-mid-sentence", t);
  });

  const hits = NAME_RULE_IDS.filter((id) => spans.some((s) => s.rule === id));
  spans.sort((a, b) => a.start - b.start || a.end - b.end || NAME_RULE_IDS.indexOf(a.rule) - NAME_RULE_IDS.indexOf(b.rule));
  return { hits, spans };
}

// The text with every detected span (overlapping or touching spans merged) replaced
// by `NAME_MARKER`. `spanCount` is the number of markers written.
export function redactNames(text: string): { text: string; spanCount: number; hits: readonly NameRuleId[] } {
  const { hits, spans } = detectNames(text);
  const merged: { start: number; end: number }[] = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (last !== undefined && s.start <= last.end + 1 && /^\s?$/.test(text.slice(last.end, s.start))) last.end = Math.max(last.end, s.end);
    else merged.push({ start: s.start, end: s.end });
  }
  let out = "";
  let at = 0;
  for (const m of merged) {
    out += text.slice(at, m.start) + NAME_MARKER;
    at = m.end;
  }
  return { text: out + text.slice(at), spanCount: merged.length, hits };
}
