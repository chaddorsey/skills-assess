// Plan 023, unit EC8 ("EC8 — the words of the scaffolding", "Done when"): the curriculum's words cover what flood's
// did, and nothing a student reads is approved or above the reading bar.
//
//  - every row is a draft;
//  - for every row id of flood's wording file AT B0 (0007ba9; the lists below are
//    `git show 0007ba9:docs/pedagogy/store/authored/scaffold-wording-flood.json`, groups questionWords, notebook,
//    claimCards and prove, in the file's order) there is a row with the same id here, or a common table supplies it.
//    "A common table" (best guess, docs/completion/023-EC8.md): a generated table no curriculum owns, which its
//    feature reads for every simulation: COMMON_SCAFFOLD_WORDS, NOTEBOOK_WORDS (features/notebook.ts,
//    features/run-cards.ts) and CLAIM_CARD_WORDS (features/claim-cards.ts). A flood id W-CQ-vars-<flood variable> is
//    the chip of one variable: its cover is one chip row for every variable of THIS curriculum (the same best guess);
//  - a starter row for every id of EC7's starter vocabulary and for no other id; one keyword-table entry per starter
//    variable, every stem lower-case words;
//  - a gloss if and only if its word occurs in a statement, a question or a wording row (the list is the plan's);
//  - one context deck per investigation and one for the open pages;
//  - every student-facing string within 25 words and 118 characters (and scripts/pedagogy-reading.mjs agrees).
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import {
  CLAIM_CARD_WORDS,
  COMMON_SCAFFOLD_WORDS,
  ER_INVESTIGATION_IDS,
  ER_OPEN_PAGE_IDS,
  ER_PAGE_ORDER,
  ER_PAGE_TABLE,
  EVO_CLAIM_CARD_WORDS,
  EVO_CONTEXT_WORDS,
  EVO_GLOSS_WORDS,
  EVO_NOTEBOOK_WORDS,
  EVO_PROPOSED_STATEMENTS,
  EVO_PROVE_WORDS,
  EVO_QUESTION_VARIABLES,
  EVO_QUESTION_WORDS,
  EVO_QUESTIONS,
  EVO_SCAFFOLD_WORDS,
  EVO_STARTER_WORDS,
  FLOOD_QUESTION_VARIABLES,
  NOTEBOOK_WORDS,
  type ScaffoldWordRow,
} from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { ER_STARTER_VOCABULARY } from "../../sims/evolution-readiness/starter-vocabulary";
import { ER_CONTEXT, ER_CONTEXT_DECKS } from "./context";
import { ER_GLOSSES } from "./glosses";
import { erCurriculum } from "./index";

// Flood's ids at B0 (0007ba9), by group.
const FLOOD_AT_B0: Readonly<Record<"questionWords" | "notebook" | "claimCards" | "prove", readonly string[]>> = {
  questionWords: [
    "W-CQ-write", "W-CQ-choose-link", "W-CQ-save", "W-CQ-change", "W-CQ-earlier", "W-CQ-vars-prompt",
    "W-CQ-vars-rain-amount", "W-CQ-vars-storm-length", "W-CQ-vars-starting-water-level", "W-CQ-vars-levees",
    "W-CQ-vars-time-period", "W-CQ-vars-save",
  ],
  notebook: [
    "W-NB-tab-claims", "W-NB-tab-runs", "W-NB-expand", "W-NB-collapse", "W-NB-rc-graph-area", "W-NB-rc-graph-gauge",
    "W-NB-rc-unit-acres", "W-NB-rc-unit-feet", "W-NB-rc-pic-peak", "W-NB-rc-pic-end", "W-NB-rc-pic-pause",
    "W-NB-rc-rain", "W-NB-rc-storm", "W-NB-rc-water", "W-NB-rc-map", "W-NB-rc-levees", "W-NB-rc-v-light",
    "W-NB-rc-v-medium", "W-NB-rc-v-heavy", "W-NB-rc-v-extreme", "W-NB-rc-v-short", "W-NB-rc-v-long",
    "W-NB-rc-v-very-long", "W-NB-rc-v-low", "W-NB-rc-v-high", "W-NB-rc-v-past", "W-NB-rc-v-present",
    "W-NB-rc-v-future", "W-NB-rc-sort", "W-NB-rc-sort-when", "W-NB-rc-sort-peak", "W-NB-rc-sort-days",
    "W-NB-rc-reverse", "W-NB-rc-any", "W-NB-rc-kind", "W-NB-rc-kind-run", "W-NB-rc-kind-moment", "W-NB-rc-claim",
    "W-NB-rc-claim-yes", "W-NB-rc-claim-no", "W-NB-rc-none",
  ],
  claimCards: [
    "W-CL-claim", "W-CL-think", "W-CL-still", "W-CL-make-claim", "W-CL-edit", "W-CL-edit-save", "W-CL-edit-cancel",
    "W-CL-attach-question", "W-CL-attach-to", "W-CL-target-question", "W-CL-attach", "W-CL-need-evidence",
    "W-CL-on-question", "W-CL-on", "W-CL-detach", "W-CL-subq-add", "W-CL-subq-prompt", "W-CL-subq-save",
    "W-CL-evidence", "W-CL-past",
  ],
  prove: ["W-PW-heading", "W-PW-evidence-heading"],
};
// The plan's list of scientist's words (section 2.3; unit EC8's "Done when").
const SCIENTISTS_WORDS = ["species", "offspring", "extinct", "environment", "population", "trait", "predator", "prey"];

const EVO_TABLES: Readonly<Record<string, readonly ScaffoldWordRow[]>> = {
  rows: EVO_SCAFFOLD_WORDS,
  starters: EVO_STARTER_WORDS,
  questionWords: EVO_QUESTION_WORDS,
  notebook: EVO_NOTEBOOK_WORDS,
  claimCards: EVO_CLAIM_CARD_WORDS,
  prove: EVO_PROVE_WORDS,
  context: EVO_CONTEXT_WORDS,
  glosses: EVO_GLOSS_WORDS,
};
const ALL_ROWS = Object.values(EVO_TABLES).flat();
const stringsOf = (rows: readonly ScaffoldWordRow[]): string[] => rows.flatMap((r) => [...(r.text === null ? [] : [r.text]), ...r.parts]);
const ids = (rows: readonly ScaffoldWordRow[]): string[] => rows.map((r) => r.id);
const COMMON = new Set([...ids(COMMON_SCAFFOLD_WORDS), ...ids(NOTEBOOK_WORDS), ...ids(CLAIM_CARD_WORDS)]);
const VARIABLES = ER_STARTER_VOCABULARY.variables.map((v) => v.id);

// Plan 026, unit S2 (the owner's decision of 2026-12-10; was: every row a draft): the rows the owner has approved, by
// id (each names its sheet in the store; scripts/pedagogy-scaffold-wording.mjs evoOwnerApproval checks it). Every
// other row is a draft.
const OWNER_APPROVED: readonly string[] = ["W16-film-time"];
describe("every row is a draft (plan 023 D3), but those the owner has approved", () => {
  it("no row of any list has a status other than draft (or approved, in the list above), a statement, or a confirmed place", () => {
    expect(ALL_ROWS.length).toBeGreaterThan(90);
    for (const r of ALL_ROWS) expect([r.id, r.status, r.statement, r.placeConfirmed]).toEqual([r.id, OWNER_APPROVED.includes(r.id) ? "approved" : "draft", null, false]);
    expect(ids(ALL_ROWS.filter((r) => r.status !== "draft"))).toEqual(OWNER_APPROVED);
    expect(new Set(ids(ALL_ROWS)).size).toBe(ALL_ROWS.length);
  });
  it("the members the curriculum names are these tables, and each is in drafts", () => {
    expect(erCurriculum.wording).toBe(EVO_SCAFFOLD_WORDS);
    expect(erCurriculum.starters).toEqual({ prefix: "W-ST-", rows: EVO_STARTER_WORDS });
    expect(erCurriculum.questions!.wording).toEqual({ prefix: "W-CQ-", rows: EVO_QUESTION_WORDS });
    expect(erCurriculum.context).toBe(ER_CONTEXT);
    expect(erCurriculum.glosses).toBe(ER_GLOSSES);
    for (const m of ["wording", "starters", "glosses", "questions", "context"] as const) expect([m, erCurriculum.drafts!.includes(m)]).toEqual([m, true]);
  });
});

describe("flood's row ids at B0 (0007ba9) are covered: the same id here, or a common table", () => {
  const floodVariables = FLOOD_QUESTION_VARIABLES.variables.map((v) => `W-CQ-vars-${v.variable}`);
  const here = new Set(ids(ALL_ROWS));
  it("the lists hold flood's 12, 41, 20 and 2 ids", () => {
    expect(Object.values(FLOOD_AT_B0).map((l) => l.length)).toEqual([12, 41, 20, 2]);
  });
  it("every id is a row here or in a common table; the five per-variable chip ids are covered by this curriculum's chips", () => {
    const uncovered = Object.values(FLOOD_AT_B0).flat().filter((id) => !here.has(id) && !COMMON.has(id));
    // What is left is exactly flood's chips for flood's variables that are not variables here ("rain" is one here too).
    expect(uncovered).toEqual(floodVariables.filter((id) => !here.has(id)));
    expect(floodVariables.every((id) => FLOOD_AT_B0.questionWords.includes(id))).toBe(true);
    for (const v of VARIABLES) expect([v, here.has(`W-CQ-vars-${v}`)]).toEqual([v, true]);
    expect(ids(EVO_QUESTION_WORDS).filter((id) => id.startsWith("W-CQ-vars-"))).toEqual(["W-CQ-vars-prompt", ...VARIABLES.map((v) => `W-CQ-vars-${v}`), "W-CQ-vars-save"]);
  });
  it("by group: the question controls and the prove card have rows here; the notebook and the claim cards are the common tables'", () => {
    for (const id of FLOOD_AT_B0.questionWords.filter((x) => !floodVariables.includes(x))) expect([id, here.has(id)]).toEqual([id, true]);
    for (const id of FLOOD_AT_B0.prove) expect([id, here.has(id)]).toEqual([id, true]);
    for (const id of FLOOD_AT_B0.notebook) expect([id, NOTEBOOK_WORDS.some((r) => r.id === id)]).toEqual([id, true]);
    for (const id of FLOOD_AT_B0.claimCards) expect([id, CLAIM_CARD_WORDS.some((r) => r.id === id)]).toEqual([id, true]);
    expect(EVO_NOTEBOOK_WORDS).toEqual([]);
    expect(EVO_CLAIM_CARD_WORDS).toEqual([]);
  });
  // Plan 025, unit RP6 (was: `expect(ids(EVO_SCAFFOLD_WORDS)).toEqual(["W15-stopped", "W15-ended-early"])` and the loop
  // over every row): the K5 list also holds the five W16-* draft rows of a saved run's card and titles (plan 025 BG1,
  // BG2, K14), which stand in for no common row (they are read by sims/evolution-readiness/run-record.ts, or, the two
  // titles, by nothing yet). The W15 rows are checked as before.
  // Plan 026, unit S2 (was the list without "W16-film-time"): the film's position words (run-record.ts erPositionWords).
  // Plan 025, unit RP7 (was the list without "W16-stopped-no-time"): the picker's stop-point label reads
  // W16-title-stopped, or W16-stopped-no-time for a Stop with no tick (features/flood-statement.ts memberStopPointRun).
  // Plan 028, unit SI (was the list ending at "W16-film-time"): + the nudges' words, W17-* (none a common row's id).
  const W17 = ["W17-first-run", "W17-question", "W17-revisit", "W17-suggest", "W17-display", "W17-control-mountains", "W17-control-steer", "W17-control-rain", "W17-control-dam-build", "W17-control-dam-remove", "W17-control-remove"];
  it("the curriculum's own K5 rows stand in for common rows only (the two that count days); the W16 rows are a saved run's card", () => {
    // Plan 028, unit RC (named edit; was the whole list): the resource rows W5-evo-* and W6-evo-* (./resources.ts) stand
    // in for no common row and are set aside here; ./resources.test.ts checks them.
    // Plan 028, unit INT2 (merge of RC and SI): SI's list (+ ...W17) applied to the rows RC keeps.
    const resourceRows = EVO_SCAFFOLD_WORDS.filter((r) => /^W[56]-evo-/.test(r.id));
    expect(resourceRows).toHaveLength(53);
    for (const r of resourceRows) expect([r.id, COMMON_SCAFFOLD_WORDS.some((c) => c.id === r.id), r.status]).toEqual([r.id, false, "draft"]);
    expect(ids(EVO_SCAFFOLD_WORDS.filter((r) => !/^W[56]-evo-/.test(r.id)))).toEqual(["W15-stopped", "W15-ended-early", "W16-start-field", "W16-start-settings", "W16-stop-counts", "W16-title-stopped", "W16-stopped-no-time", "W16-title-run", "W16-film-time", ...W17]);
    for (const r of EVO_SCAFFOLD_WORDS.filter((x) => x.id.startsWith("W16-") || x.id.startsWith("W17-"))) expect([r.id, COMMON_SCAFFOLD_WORDS.some((c) => c.id === r.id)]).toEqual([r.id, false]);
    for (const r of EVO_SCAFFOLD_WORDS.filter((x) => x.id.startsWith("W15-"))) {
      expect(COMMON_SCAFFOLD_WORDS.some((c) => c.id === r.id)).toBe(true);
      expect(r.text).not.toMatch(/\bday\b/);
      expect(r.text).toMatch(/\{n\}.*\{setup\}/);
    }
  });
});

describe("the sentence starter and the keyword table follow EC7's starter vocabulary", () => {
  const BOX = ["legend", "choose", "slot-variable", "slot-outcome", "slot-direction", "sentence"];
  it("a starter row for every id of the vocabulary and for no other id", () => {
    const want = [
      ...BOX,
      ...VARIABLES.map((v) => `variable-${v}`),
      ...ER_STARTER_VOCABULARY.outcomes.map((o) => `outcome-${o}`),
      ...ER_STARTER_VOCABULARY.directions.map((d) => `direction-${d}`),
    ].map((n) => `W-ST-${n}`);
    expect(ids(EVO_STARTER_WORDS)).toEqual(want);
    expect(VARIABLES).toHaveLength(12);
    expect(ER_STARTER_VOCABULARY.outcomes).toHaveLength(7);
    expect(EVO_STARTER_WORDS.find((r) => r.id === "W-ST-sentence")!.text).toMatch(/\{variable\}.*\{outcome\}.*\{direction\}/);
  });
  it("question-variables-evo: PROPOSED, one entry per starter variable in its order, every stem lower-case words, none twice", () => {
    expect(EVO_QUESTION_VARIABLES.status).toBe("PROPOSED");
    expect(EVO_QUESTION_VARIABLES.variables.map((v) => v.variable)).toEqual(VARIABLES);
    const stems = EVO_QUESTION_VARIABLES.variables.flatMap((v) => v.stems);
    for (const v of EVO_QUESTION_VARIABLES.variables) expect(v.stems.length).toBeGreaterThan(0);
    for (const s of stems) expect(s).toMatch(/^[a-z0-9]+( [a-z0-9]+)*$/);
    expect(new Set(stems).size).toBe(stems.length);
  });
});

describe("glosses: one per scientist's word that occurs, and no other", () => {
  // The gloss rows themselves are left out of the count (a gloss's own words hold its word by design).
  const read = [
    ...EVO_PROPOSED_STATEMENTS.map((s) => s.words),
    ...EVO_QUESTIONS.map((q) => q.text),
    ...stringsOf(Object.entries(EVO_TABLES).filter(([k]) => k !== "glosses").flatMap(([, rows]) => rows)),
  ];
  const occurs = (word: string): boolean => read.some((s) => new RegExp(`\\b${word}`, "i").test(s));
  it("reads the 49 statements, the 4 questions and every wording row", () => {
    expect(EVO_PROPOSED_STATEMENTS).toHaveLength(49);
    expect(EVO_QUESTIONS).toHaveLength(4);
    expect(read.length).toBe(49 + 4 + stringsOf(ALL_ROWS).length - stringsOf(EVO_GLOSS_WORDS).length);
  });
  it("a gloss is present if and only if its word occurs", () => {
    const glossed = (word: string): boolean => ER_GLOSSES.some((g) => g.lines.some((l) => new RegExp(`\\b${word}`, "i").test(EVO_GLOSS_WORDS.find((r) => r.id === l.row)?.text ?? "")));
    for (const w of SCIENTISTS_WORDS) expect([w, glossed(w)]).toEqual([w, occurs(w)]);
    // Every gloss is for a word of the list, and every gloss row belongs to a gloss.
    expect(ER_GLOSSES.length).toBe(SCIENTISTS_WORDS.filter(occurs).length);
    expect(ids(EVO_GLOSS_WORDS).sort()).toEqual(ER_GLOSSES.flatMap((g) => g.lines.map((l) => l.row)).sort());
  });
  it("as counted today: none of the eight words occurs, so there is no gloss", () => {
    expect(SCIENTISTS_WORDS.filter(occurs)).toEqual([]);
    expect(ER_GLOSSES).toEqual([]);
  });
  it("our words never say that one plant or animal evolves or adapts (BG8): the words are not used at all", () => {
    for (const s of stringsOf(ALL_ROWS)) expect(s).not.toMatch(/\b(evolv|adapt)/i);
  });
});

describe("context: one deck per investigation and one for the open pages", () => {
  const pagesOf = (inv: string): string[] => ER_PAGE_TABLE.filter((r) => r.investigation === inv).map((r) => r.id);
  it("five decks: i1 to i4, each on its investigation's first page in the page order, and the open deck", () => {
    expect(ER_CONTEXT_DECKS.map((d) => [d.id, d.kind, d.question])).toEqual([
      ["er-i1", "activity", "i1"],
      ["er-i2", "activity", "i2"],
      ["er-i3", "activity", "i3"],
      ["er-i4", "activity", "i4"],
      ["er-open", "open", null],
    ]);
    expect(ER_CONTEXT_DECKS.filter((d) => d.kind === "activity").map((d) => d.question)).toEqual([...ER_INVESTIGATION_IDS]);
    for (const d of ER_CONTEXT_DECKS.filter((x) => x.kind === "activity")) {
      expect(d.page).toBe(ER_PAGE_ORDER.find((p) => pagesOf(d.question!).includes(p)));
      expect(d.reopenOn).toEqual(pagesOf(d.question!));
    }
    const open = ER_CONTEXT_DECKS.at(-1)!;
    expect(ER_OPEN_PAGE_IDS).toContain(open.page);
    expect(open.reopenOn).toEqual([...ER_OPEN_PAGE_IDS]);
    expect(new Set(ER_CONTEXT_DECKS.map((d) => d.page)).size).toBe(5);
  });
  it("every slide's title, sentences and alt text are context rows, each shown once; every slide has a model still; every context row is shown or is a control", () => {
    const rows = new Set(ids(EVO_CONTEXT_WORDS));
    // Plan 028, unit PIC: each slide's alt text row (W-CX-<slide>-alt) is shown too, as its picture's alt.
    const shown = ER_CONTEXT_DECKS.flatMap((d) => d.slides.flatMap((s) => [s.title, ...s.sentences, ...(s.alt ? [s.alt] : [])]));
    for (const id of shown) expect([id, rows.has(id)]).toEqual([id, true]);
    expect(new Set(shown).size).toBe(shown.length);
    expect([...shown, ...Object.values(ER_CONTEXT.controls)].sort()).toEqual([...rows].sort());
    // Plan 028, unit PIC (was: every slide's picture null): every slide holds a still of the model, under
    // /context/evolution-readiness/, with its own alt row and no needsPicture.
    for (const d of ER_CONTEXT_DECKS) {
      for (const s of d.slides) {
        expect([s.id, s.picture?.source, s.alt, s.needsPicture, s.sentences.length > 0]).toEqual([s.id, "model", `W-CX-${s.id}-alt`, undefined, true]);
        for (const src of s.picture!.images) expect(src).toMatch(/^\/context\/evolution-readiness\/[a-z0-9-]+\.jpg$/);
      }
    }
  });
});

describe("the reading bar (plan 023 D9): at most 25 words and 118 characters", () => {
  it("every student-facing string of every list is within it", () => {
    const strings = stringsOf(ALL_ROWS);
    expect(strings.length).toBe(ALL_ROWS.length);
    for (const s of strings) {
      expect([s, s.trim().split(/\s+/).length <= 25, s.length <= 118]).toEqual([s, true, true]);
    }
  });
  it("scripts/pedagogy-reading.mjs --max-words 25 --max-chars 118 exits 0 on the authored file and reads every string", () => {
    const root = resolve(process.cwd(), "../..");
    const out = execFileSync(process.execPath, ["scripts/pedagogy-reading.mjs", "--max-words", "25", "--max-chars", "118", "--json", "docs/pedagogy/store/authored/scaffold-wording-evo.json"], { cwd: root, encoding: "utf8" });
    const r = JSON.parse(out) as { count: number; maxWords: number; maxChars: number; errs: string[] };
    expect(r.errs).toEqual([]);
    expect(r.count).toBe(stringsOf(ALL_ROWS).length);
    expect(r.maxWords).toBeLessThanOrEqual(25);
    expect(r.maxChars).toBeLessThanOrEqual(118);
  });
});
