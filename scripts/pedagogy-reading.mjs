#!/usr/bin/env node
// Plan 023, unit EC2 (docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md, decision D9): the reading
// check. No reading check existed in the repo; this one has a bar fixed from values on disk.
//
//   node scripts/pedagogy-reading.mjs [--max-words N] [--max-chars N] [--max-mean X] [--json] <file>...
//
// Reads a list of strings from each file and reports, for each string, its words (split on whitespace) and characters
// (UTF-16 length, as JavaScript counts them), and for the whole list the mean of the readability index
//
//     4.71 x (letters and digits / words) + 0.5 x (words / sentences) - 21.43
//
// a sentence being a run ending in `.`, `!` or `?` followed by a space or the end (at least 1 per string). Letters and
// digits are the characters of Unicode classes L and N. No syllable counting, so two implementations agree.
// Exits 1 if any string has more words than --max-words or more characters than --max-chars, or the list's mean index
// is above --max-mean (a bar not given is not checked); exits 2 on a usage error or a file that holds no list.
//
// What a file may be:
//  - `.json`: an array of strings; or an object whose `statements`, `questions`, `rows`, `wordings` or `strings` list
//    holds strings or records with a `text`, `words` or `wording` field (every list present is read, in that order);
//    plan 023, unit EC8: also a wording document's lists `starters`, `questionWords`, `notebook`, `claimCards`,
//    `prove`, `context` and `glosses`, and each wording row's `parts`;
//    plan 023, unit EC6: also a triad file's `signWordings` and `proposals` (their `words`);
//  - `.ts`: every `words: "<string literal>"` (the generated statement tables, e.g. packages/contracts/src/statements/
//    wildfire.ts and flood.ts);
//  - anything else: one string per non-empty line.
// Several files are one list.
//
// Measured with this formula at 30e055d (plan 023 D9; asserted by scripts/pedagogy-reading.test.mjs):
// statements/wildfire.ts 53 strings, mean 5.73, at most 25 words and 118 characters; statements/flood.ts 47 strings,
// mean 4.74, at most 23 words and 111 characters. Evolution Readiness's bar: each string <= 25 words and <= 118
// characters; the statement table's mean <= 4.74.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const words = (s) => String(s).trim().split(/\s+/).filter(Boolean);
export const lettersAndDigits = (s) => (String(s).match(/[\p{L}\p{N}]/gu) || []).length;
export const sentences = (s) => Math.max(1, (String(s).match(/[.!?](?=\s|$)/g) || []).length);

// One string's measures. A string with no words has index 0 (it adds nothing a reader must read).
export function measure(s) {
  const w = words(s).length;
  const index = w === 0 ? 0 : 4.71 * (lettersAndDigits(s) / w) + 0.5 * (w / sentences(s)) - 21.43;
  return { text: String(s), words: w, chars: String(s).length, index };
}

// The list's measures: each string's, the maxima and the mean index (null for an empty list).
export function measureList(strings) {
  const rows = strings.map(measure);
  const n = rows.length;
  return {
    rows,
    count: n,
    maxWords: n ? Math.max(...rows.map((r) => r.words)) : 0,
    maxChars: n ? Math.max(...rows.map((r) => r.chars)) : 0,
    mean: n ? rows.reduce((a, r) => a + r.index, 0) / n : null,
  };
}

// Problems against a bar ({maxWords, maxChars, maxMean}; a bar left undefined is not checked). An empty list passes.
export function checkList(strings, bar = {}) {
  const m = measureList(strings);
  const errs = [];
  for (const r of m.rows) {
    if (bar.maxWords != null && r.words > bar.maxWords) errs.push(`${r.words} words (more than ${bar.maxWords}): "${r.text.slice(0, 90)}"`);
    if (bar.maxChars != null && r.chars > bar.maxChars) errs.push(`${r.chars} characters (more than ${bar.maxChars}): "${r.text.slice(0, 90)}"`);
  }
  if (bar.maxMean != null && m.mean != null && Number(m.mean.toFixed(2)) > bar.maxMean) errs.push(`mean readability index ${m.mean.toFixed(2)} is above ${bar.maxMean}`);
  return { ...m, errs };
}

// Plan 023, unit EC8: a scaffold wording document's other lists (was: the first five keys), so the check reads every
// student-facing string of docs/pedagogy/store/authored/scaffold-wording-evo.json; and a wording row's `parts`.
// Plan 023, unit EC6 (was: the list ended at 'glosses'): a triad file's sign wordings and proposals.
// Plan 031, unit R (was: without 'tourWords'): scaffold-wording-evo.json's words at a control's first tour encounter.
const LIST_KEYS = ['statements', 'questions', 'rows', 'wordings', 'strings', 'starters', 'questionWords', 'notebook', 'claimCards', 'prove', 'context', 'glosses', 'tourWords', 'signWordings', 'proposals'];
const textOf = (x) => (typeof x === 'string' ? x : x && typeof x === 'object' ? (x.text ?? x.words ?? x.wording ?? null) : null);
const partsOf = (x) => (x && typeof x === 'object' && Array.isArray(x.parts) ? x.parts.filter((p) => typeof p === 'string') : []);

// The strings of one file's text (see the header). Throws when a JSON file holds no list.
export function stringsOf(name, text) {
  if (name.endsWith('.ts')) return [...text.matchAll(/\bwords:\s*("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]));
  if (name.endsWith('.json')) {
    const j = JSON.parse(text);
    if (Array.isArray(j)) return j.map(textOf).filter((s) => typeof s === 'string');
    const lists = LIST_KEYS.filter((k) => Array.isArray(j?.[k]));
    if (!lists.length) throw new Error(`${name}: no list of strings (an array, or ${LIST_KEYS.join(', ')})`);
    return lists.flatMap((k) => j[k].flatMap((x) => [textOf(x), ...partsOf(x)]).filter((s) => typeof s === 'string'));
  }
  return text.split('\n').map((l) => l.trim()).filter(Boolean);
}

function parseArgs(argv) {
  const bar = {}; const files = []; let json = false;
  const num = (flag, v) => { const n = Number(v); if (v === undefined || !Number.isFinite(n)) throw new Error(`${flag} needs a number`); return n; };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--max-words') bar.maxWords = num(a, argv[++i]);
    else if (a === '--max-chars') bar.maxChars = num(a, argv[++i]);
    else if (a === '--max-mean') bar.maxMean = num(a, argv[++i]);
    else if (a === '--json') json = true;
    else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
    else files.push(a);
  }
  if (!files.length) throw new Error('no file given');
  return { bar, files, json };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let args, strings;
  try {
    args = parseArgs(process.argv.slice(2));
    strings = args.files.flatMap((f) => stringsOf(f, readFileSync(f, 'utf8')));
  } catch (e) {
    console.error(`pedagogy-reading: ${e.message}`);
    process.exit(2);
  }
  const r = checkList(strings, args.bar);
  if (args.json) console.log(JSON.stringify({ count: r.count, maxWords: r.maxWords, maxChars: r.maxChars, mean: r.mean, errs: r.errs }, null, 1));
  else {
    for (const x of r.rows) console.log(`${String(x.words).padStart(3)} w ${String(x.chars).padStart(4)} c ${x.index.toFixed(2).padStart(6)}  ${x.text}`);
    console.log(`${r.count} string(s); at most ${r.maxWords} words and ${r.maxChars} characters; mean index ${r.mean == null ? '-' : r.mean.toFixed(2)}`);
    for (const e of r.errs) console.error(e);
  }
  process.exit(r.errs.length ? 1 : 0);
}
