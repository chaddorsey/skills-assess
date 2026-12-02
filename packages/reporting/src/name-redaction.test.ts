// Unit C14: the name redactor. Every sentence below is INVENTED; no student text.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CRITICAL_THINKING_RUBRIC, FLOOD_STATEMENTS, WILDFIRE_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { GIVEN_NAMES, NAME_LIST_EXCLUDED, NAME_LIST_SOURCE } from "./name-list.generated";
import { ALLOWED_WORDS, NAME_MARKER, NAME_RULE_IDS, detectNames, nameVocabularyOverlap, redactNames } from "./name-redaction";
import { WITHHELD_MARKER, buildScorerRequest } from "./scorer";
import { scorerRequestJson } from "./scorer-fs";
import type { EvidenceItem, Packet } from "./index";

const hit = (t: string): string[] => [...detectNames(t).hits];
const clean = (t: string): void => expect(detectNames(t).hits, t).toEqual([]);

describe("the name list", () => {
  it("is the committed generated module: sorted, lower case, no duplicates, source stated", () => {
    expect(NAME_LIST_SOURCE).toMatchObject({ path: "/usr/share/dict/propernames", entries: 1308 });
    expect(GIVEN_NAMES.length).toBe(1185);
    expect([...GIVEN_NAMES]).toEqual([...GIVEN_NAMES].sort());
    expect(new Set(GIVEN_NAMES).size).toBe(GIVEN_NAMES.length);
    expect(GIVEN_NAMES.every((n) => n === n.toLowerCase())).toBe(true);
    expect(NAME_LIST_EXCLUDED.flatMap((g) => g.words).length).toBe(1308 - 1185);
  });
  it("holds none of the excluded ordinary words, and none of the allowed vocabulary", () => {
    for (const w of ["will", "mark", "bill", "rich", "grant", "page", "major", "miles", "art", "dale", "glen", "cliff", "clay", "hazel", "heather", "dawn", "june", "drew"]) expect(GIVEN_NAMES).not.toContain(w);
    expect(nameVocabularyOverlap()).toEqual([]);
  });
  it("holds ordinary given names", () => {
    for (const w of ["maria", "sam", "alexander", "emily", "jean-pierre"]) expect(GIVEN_NAMES).toContain(w);
  });
});

describe("each rule", () => {
  it("1 listed-name: a capitalised listed name is hit, anywhere in the sentence", () => {
    expect(hit("Maria burned the grass zone first.")).toContain("listed-name");
    expect(hit("I think that Sam was right about the wind.")).toContain("listed-name");
    expect(hit("it was Emily who ran it")).toContain("listed-name");
    expect(hit("Maria's run was faster.")).toContain("listed-name");
    expect(hit("Jean-Pierre tried the levee.")).toContain("listed-name");
  });
  it("1 listed-name: the same word in lower case with no lead-in phrase is NOT hit by itself", () => {
    clean("i think sam and maria ran it twice");
    clean("will the fire reach the town? the mark on the graph says so");
    clean("the rose bushes burned and i may try again in may");
    clean("rose and mark and will and may are words too");
  });
  it("2 my name is / my name's", () => {
    expect(hit("My name is Dana and I did two runs.")).toContain("cue-my-name-is");
    expect(hit("my name is zxq and I did two runs")).toContain("cue-my-name-is");
    expect(hit("My name's Lee.")).toContain("cue-my-name-is");
  });
  it("3 I am / I'm followed by a capitalised word, or a listed word in any case", () => {
    expect(hit("I am Zyxwv and I like the Graph.")).toContain("cue-i-am");
    expect(hit("I'm Qwerty, nice to meet you")).toContain("cue-i-am");
    expect(hit("i am tom and i went first")).toContain("cue-i-am");
    clean("I am sure that the wind mattered. I'm done with run 1.");
    clean("I am Not sure about it");
  });
  it("4 call me", () => {
    expect(hit("You can call me Zyxwv.")).toContain("cue-call-me");
    expect(hit("call me ben")).toContain("cue-call-me");
    clean("please call me back when the run ends");
  });
  it("5 my friend / teacher / ... followed by a capitalised or listed word", () => {
    for (const rel of ["friend", "teacher", "mom", "dad", "brother", "sister", "cousin", "neighbor", "neighbour", "uncle", "aunt", "grandma", "grandpa"]) {
      expect(hit(`yesterday my ${rel} Zyxwv watched the run`), rel).toContain("cue-relation");
    }
    expect(hit("my friend ben said so")).toContain("cue-relation");
    clean("my friend said the wind mattered and my teacher agreed");
  });
  it("6 Mr / Mrs / Ms / Miss / Dr / Coach followed by a capitalised word", () => {
    for (const t of ["Mr.", "Mrs.", "Ms.", "Miss", "Dr.", "Coach"]) expect(hit(`The notes from ${t} Zyxwv helped.`), t).toContain("cue-title");
    clean("I miss the map and the coach said to run it again");
  });
  it("7 two capitalised words together that are not vocabulary (a likely full name or place)", () => {
    expect(hit("Zyxwv Qwerty ran it.")).toContain("capitalised-pair");
    expect(hit("It was in Cedar Rapids last year.")).toContain("capitalised-pair");
    clean("Drought Level and Wind Speed settings changed. The Zone Graph showed it.");
  });
  it("8 a capitalised word that is not the first of a sentence and not vocabulary", () => {
    expect(hit("We went to Lincoln for it.")).toContain("capitalised-mid-sentence");
    expect(hit("it burned. Then Zyxwv said no")).toContain("capitalised-mid-sentence");
    clean("It burned. Then the fire stopped!\nThe next run was slower? Yes it was.");
  });
  it("reports the span and the rule, so a test can see why", () => {
    const text = "The notes from Mr. Zyxwv helped.";
    const d = detectNames(text);
    expect(d.spans.map((s) => [s.rule, text.slice(s.start, s.end)])).toContainEqual(["cue-title", "Mr. Zyxwv"]);
    expect(NAME_RULE_IDS.length).toBe(8);
  });
});

describe("the activities' own vocabulary is never hit", () => {
  const sentences = [
    "Drought changed how the fire went.",
    "I set Zone 1 to Drought and Zone 2 to moist, then started it.",
    "The Wind was strong so I opened the Terrain panel and checked Vegetation.",
    "I put a Levee next to the river and the Rainfall was high.",
    "First I pressed Start, then I looked at the Graph and Setup.",
    "I changed Wind and Terrain and Vegetation and Drought and Zone and Levee and Rainfall at once, and then Graph, Start, Setup.",
    "On Monday in January I used the Wildfire and Flood simulations, and Earth is round. The United States is large.",
    "Hazbot said the Foothills and Plains and Mountains and Grass and Shrub and Forest differ.",
    "I compared Exploring and Analyzing in the Connected Bio spaces.",
  ];
  for (const s of sentences) it(`"${s.slice(0, 50)}..."`, () => clean(s));
  it("a sentence-initial ordinary word is not hit", () => {
    clean("The fire spread east. It was faster. Because the wind was strong. When I changed it. Then I ran it. But it stopped. So I tried again.");
  });
});

describe("redactNames", () => {
  it("replaces only the detected span and merges touching spans", () => {
    expect(redactNames("my name is Zyxwv Qwerty and the dry zone burned").text).toBe(`${NAME_MARKER} and the dry zone burned`);
    expect(redactNames("The dry zone burned first.")).toMatchObject({ text: "The dry zone burned first.", spanCount: 0 });
    expect(redactNames("Maria and Sam ran it").spanCount).toBe(2);
  });
  it("is deterministic", () => {
    const t = "My friend Zyxwv and Mr. Qwerty met Maria Lopez in Cedar Rapids.";
    expect(redactNames(t)).toEqual(redactNames(t));
  });
});

// ---- The scorer request ----------------------------------------------------------------
const SESSION = "sess-c14";
const ent = (x: Record<string, unknown>): EvidenceEntry => ({ at: 1000, rung: "rung-1", ...x }) as unknown as EvidenceEntry;
const record = (t3: string): EvidenceEntry[] => [
  ent({ seq: 1, kind: "session", sessionId: SESSION }),
  ent({ seq: 3, kind: "thinking", box: "notes", version: 1, text: t3, because: "" }),
];
const item = (seqs: [number, ...number[]]): EvidenceItem =>
  ({ id: "a", learner: { id: "learner-a" }, activity: { sim: "wildfire-model", page: "rung-1" }, sessionId: SESSION, seqs, kind: "tried", descriptor: "d", assistance: "unaided", at: 1000, bearsOn: [{ framework: "critical-thinking", indicator: "2.1" }] }) as unknown as EvidenceItem;
const packet: Packet = {
  learner: { id: "learner-a" },
  scope: { kind: "activity", activity: { sim: "wildfire-model", page: "rung-1" } },
  indicator: { framework: "critical-thinking", indicator: "2.1" },
  items: [item([3])],
};
const build = (t: string) => buildScorerRequest(packet, [{ sessionId: SESSION, entries: record(t) }], CRITICAL_THINKING_RUBRIC);

describe("the scorer request", () => {
  it("carries the marker and not the name, serialised", () => {
    const r = build("Maria said the Drought zone burned first. Then Zyxwv Qwerty agreed.");
    const json = scorerRequestJson(r);
    expect(json).toContain(NAME_MARKER);
    for (const n of ["Maria", "Zyxwv", "Qwerty"]) expect(json).not.toContain(n);
    expect(json).toContain("Drought zone burned first");
    expect(r.schema).toBe("hazbot-scorer-request/2");
    expect(r.excerpts[0]).toMatchObject({ withheld: false, nameSpans: 2 });
    expect(r.redaction).toMatchObject({ nameMarker: NAME_MARKER, nameSpanCount: 2, withheldCount: 0 });
  });
  it("still withholds a whole excerpt on a pattern hit, and counts both", () => {
    const r = build("Maria wrote to kim@example.org about it");
    expect(r.excerpts[0]).toMatchObject({ text: WITHHELD_MARKER, withheld: true, nameSpans: 0 });
    expect(r.redaction).toMatchObject({ withheldCount: 1, nameSpanCount: 0 });
    expect(scorerRequestJson(r)).not.toContain("Maria");
  });
  it("is byte-identical on two builds", () => {
    const t = "My friend Zyxwv and Maria Lopez ran it in Cedar Rapids.";
    expect(scorerRequestJson(build(t))).toBe(scorerRequestJson(build(t)));
  });
  it("does not alter the record it was built from", () => {
    const recs = [{ sessionId: SESSION, entries: record("Maria ran it") }];
    const before = JSON.stringify(recs);
    buildScorerRequest(packet, recs, CRITICAL_THINKING_RUBRIC);
    expect(JSON.stringify(recs)).toBe(before);
  });
  it("says what is and is not caught", () => {
    const n = build("x").redaction.note;
    for (const re of [/surnames/, /nicknames/, /uncommon names/, /lower case/, /misspelt/, /not sufficient by itself for sending text to a hosted model/, /1,185/]) expect(n).toMatch(re);
  });
});

describe("the module is pure", () => {
  it("name-redaction.ts and the generated list import no node module", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    for (const f of ["name-redaction.ts", "name-list.generated.ts"]) expect(readFileSync(join(here, f), "utf8")).not.toMatch(/from\s*["']node:/);
  });
});

// ---- A measured false-positive check -----------------------------------------------------
// The wording of every approved statement (text a student might echo back) goes through the
// detector. The number is pinned; docs/completion/C14.md lists any that are not zero.
describe("false positives over the approved statements' own wording", () => {
  const all = [...WILDFIRE_STATEMENTS, ...FLOOD_STATEMENTS];
  const flagged = all
    .map((s) => ({ id: s.id, hits: detectNames(s.words).hits, shown: detectNames(s.words).spans.map((p) => s.words.slice(p.start, p.end)) }))
    .filter((x) => x.hits.length > 0);
  it("counts the statements that would have something withheld", () => {
    if (flagged.length > 0) console.log(JSON.stringify(flagged));
    expect({ statements: all.length, withSomethingWithheld: flagged.length }).toEqual({ statements: all.length, withSomethingWithheld: 0 });
  });
  it("the allowed vocabulary is built at module load from the contracts data", () => {
    expect(ALLOWED_WORDS.has("levee")).toBe(true);
    expect(ALLOWED_WORDS.size).toBeGreaterThan(300);
  });
});
