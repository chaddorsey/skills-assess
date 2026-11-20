// Plan amendment 39, as changed by amendments 46 and 47: every sentence the
// engine can show is in words.ts and obeys the rules checked here.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TEXT_MAX_LENGTH } from "@hazbot/contracts";
import { allSentences, CARD_WORDS, SENTENCE_MAX_LENGTH, SOMETHING_ELSE, WORDS } from "./words";

const sentences = allSentences();

// Verdicts and praise of the person. Matched case-insensitively, as substrings
// of the sentence with punctuation collapsed to spaces.
const BANNED_PHRASES = [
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
];

// Amendment 47: not before the student has set up a comparison of their own
// — and, as written, nowhere. "controls" (the simulation's buttons, in the
// owner's own statement "Try out the controls") is not "control" in the sense
// of controlling a variable and is allowed.
const STEERING = /\b(test\w*|compar\w*|experiment\w*|variable\w*|control(?!s\b)\w*)\b/i;

// "Never the answer: never state what drought or slope does." The check: a
// sentence that names one of the things a page asks about (ANSWER_TERMS) must
// not also contain a word that says what it does to a fire (EFFECT_WORDS). A
// sentence may name a term ("drought") or an effect ("faster"), never both.
const ANSWER_TERMS =
  /\b(drought|dry|drier|driest|wet|wetter|moist\w*|slope\w*|steep\w*|uphill|downhill|mountain\w*|hill\w*|terrain|plains?|wind\w*|vegetation|grass\w*|shrubs?|forest\w*|trees?|fuel)\b/i;
const EFFECT_WORDS =
  /\b(fast\w*|slow\w*|quick\w*|more|less|bigger|smaller|larger|further|farther|hotter|increase\w*|decrease\w*|spreads?|burns?|causes?|makes?|leads?|because|speeds?|worse|stronger|weaker)\b/i;

const flat = (s: string) => s.toLowerCase().replace(/[^a-z']+/g, " ").trim();

describe("words.ts", () => {
  it("lists every string in WORDS and CARD_WORDS exactly once", () => {
    const strings: string[] = [];
    const walk = (x: unknown): void => {
      if (typeof x === "string") strings.push(x);
      else if (Array.isArray(x)) x.forEach(walk);
      else if (x && typeof x === "object") Object.entries(x).forEach(([k, v]) => (k === "id" ? undefined : walk(v)));
    };
    walk(WORDS);
    walk(CARD_WORDS);
    expect(sentences.map((s) => s.text).sort()).toEqual(strings.sort());
    expect(new Set(sentences.map((s) => s.id)).size).toBe(sentences.length);
    expect(sentences.length).toBe(27);
  });

  for (const s of sentences) {
    describe(`${s.id}: "${s.text}"`, () => {
      it(`is at most ${SENTENCE_MAX_LENGTH} characters, and not empty`, () => {
        expect(s.text.trim()).toBe(s.text);
        expect(s.text.length).toBeGreaterThan(0);
        expect(s.text.length).toBeLessThanOrEqual(SENTENCE_MAX_LENGTH);
        expect(SENTENCE_MAX_LENGTH).toBeLessThanOrEqual(TEXT_MAX_LENGTH);
      });
      it("gives no verdict and no praise of the person", () => {
        const f = ` ${flat(s.text)} `;
        for (const phrase of BANNED_PHRASES) expect(f.includes(` ${phrase} `), phrase).toBe(false);
      });
      it("does not steer: no test / compare / experiment / control / variable (amendment 47)", () => {
        expect(STEERING.exec(s.text)?.[0] ?? null).toBeNull();
      });
      it("does not say what a condition does to a fire", () => {
        const names = ANSWER_TERMS.exec(s.text)?.[0] ?? null;
        const effect = EFFECT_WORDS.exec(s.text)?.[0] ?? null;
        expect(names !== null && effect !== null ? `${names} + ${effect}` : null).toBeNull();
      });
    });
  }

  it("the checks bite", () => {
    const f = (t: string) => ` ${flat(t)} `;
    expect(f("That's correct!").includes(" correct ")).toBe(true);
    expect(STEERING.test("Try a fair test")).toBe(true);
    expect(STEERING.test("Compare the two zones")).toBe(true);
    expect(STEERING.test("control the other variable")).toBe(true);
    expect(STEERING.test("Try out the controls")).toBe(false);
    expect(ANSWER_TERMS.test("Drier plants burn faster") && EFFECT_WORDS.test("Drier plants burn faster")).toBe(true);
    expect(ANSWER_TERMS.test("Fire climbs a slope quickly") && EFFECT_WORDS.test("Fire climbs a slope quickly")).toBe(true);
  });

  it("every early sentence (rows 1, 2, 6 and the card's controls) is marked early, and they pass the steering check", () => {
    for (const s of sentences) {
      if (s.row === 1 || s.row === 2 || s.row === 6 || s.row === null) expect(s.early, s.id).toBe(true);
    }
    expect(sentences.filter((s) => s.early).every((s) => !STEERING.test(s.text))).toBe(true);
  });

  it("the first question is the owner's (amendment 47): neutral statements, 'Something else' last", () => {
    const q = WORDS.row2.question;
    expect(q.text).toBe("What were you trying to find out?");
    expect(q.options.map((o) => o.label)).toEqual([
      "Explore what the fire does",
      "Try out the controls",
      "Find out what changes how a fire spreads",
      "Something else…",
    ]);
    expect(q.options.at(-1)!.id).toBe(SOMETHING_ELSE);
  });

  it("every question has two to four statements, the last being 'Something else'", () => {
    for (const q of [WORDS.row2.question, WORDS.row6.question]) {
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.options.length).toBeLessThanOrEqual(4);
      expect(q.options.at(-1)!.id).toBe(SOMETHING_ELSE);
      expect(new Set(q.options.map((o) => o.id)).size).toBe(q.options.length);
    }
  });

  it("row 8's question is the plan's (amendment 44)", () => {
    expect(WORDS.row8.ask).toBe("Fires can turn out differently each time. Would another run make you surer?");
  });

  it("no sentence is written anywhere else in the engine: Hazbot says nothing (amendment 46)", () => {
    for (const file of ["./causal.ts", "../index.ts", "../../features/engine.ts"]) {
      const code = readFileSync(new URL(file, import.meta.url), "utf8")
        .replace(/\/\*[^]*?\*\//g, "")
        .replace(/(^|[^:"'])\/\/.*$/gm, "$1");
      expect(/presenter:\s*"hazbot"/.test(code), `${file} uses presenter hazbot`).toBe(false);
      expect(/type:\s*"say"/.test(code), `${file} dispatches say`).toBe(false);
      expect(/setPrompt/.test(code), `${file} uses the prompt area`).toBe(false);
    }
  });
});
