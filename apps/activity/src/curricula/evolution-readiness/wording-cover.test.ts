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
//  - one context deck per real activity (plan 028 SQ; was one per investigation and one for the open pages);
//  - every student-facing string within 25 words and 118 characters (and scripts/pedagogy-reading.mjs agrees).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  CLAIM_CARD_WORDS,
  COMMON_SCAFFOLD_WORDS,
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
  EVO_TOUR_WORDS,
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
  // Plan 031, unit R (was: the table ended at glosses): the words at a control's first tour encounter (W-Q-E-*).
  tourWords: EVO_TOUR_WORDS,
};
const ALL_ROWS = Object.values(EVO_TABLES).flat();
const stringsOf = (rows: readonly ScaffoldWordRow[]): string[] => rows.flatMap((r) => [...(r.text === null ? [] : [r.text]), ...r.parts]);
const ids = (rows: readonly ScaffoldWordRow[]): string[] => rows.map((r) => r.id);
const COMMON = new Set([...ids(COMMON_SCAFFOLD_WORDS), ...ids(NOTEBOOK_WORDS), ...ids(CLAIM_CARD_WORDS)]);
const VARIABLES = ER_STARTER_VOCABULARY.variables.map((v) => v.id);

// Plan 026, unit S2 (the owner's decision of 2026-12-10; was: every row a draft): the rows the owner has approved, by
// id (each names its sheet in the store; scripts/pedagogy-scaffold-wording.mjs evoOwnerApproval checks it). Every
// other row is a draft.
// Plan 028, unit AP (named edit; was ["W16-film-time"]): + every row unit AP marked from the owner's answers of
// 2026-12-10 (docs/completion/028-AP-approved.json: the applied rows whose store row is a wording row), 76 in all.
const AP_APPROVED: readonly string[] = (JSON.parse(readFileSync(resolve(process.cwd(), "../../docs/completion/028-AP-approved.json"), "utf8")) as { rows: { apply: unknown; storeRow?: string }[] }).rows
  .filter((r) => r.apply === true && typeof r.storeRow === "string" && /^W/.test(r.storeRow)).map((r) => r.storeRow!);
// Plan 028, unit AP2 (named edit; was ["W16-film-time", ...AP_APPROVED], 76): + every wording row unit AP2 marked from
// the owner's round-2 answers (docs/completion/028-AP2-approved.json), counted once. Every row is approved but one: the
// alt text of slide a3-1's new photo (W-CX-a3-1-alt), a draft for the owner.
const AP2_APPROVED: readonly string[] = (JSON.parse(readFileSync(resolve(process.cwd(), "../../docs/completion/028-AP2-approved.json"), "utf8")) as { rows: { apply: unknown; storeRow?: string; store?: string }[] }).rows
  .filter((r) => r.apply === true && r.store === "wording").map((r) => r.storeRow!);
// Plan 028, unit AP2-approve (named edit; was [...AP2_APPROVED] only, every row approved but W-CX-a3-1-alt): + the wording
// rows of the owner's chat approval of 2026-12-11 ("I approve the alt text and page tours.", 028-AP3-approved.json): the
// one alt row, so every row is approved.
const AP3_APPROVED: readonly string[] = (JSON.parse(readFileSync(resolve(process.cwd(), "../../docs/completion/028-AP3-approved.json"), "utf8")) as { rows: { apply: unknown; storeRow?: string; store?: string }[] }).rows
  .filter((r) => r.apply === true && r.store === "wording").map((r) => r.storeRow!);
// Plan 031, unit G (named edit; was the set without G031_APPROVED): + the sixteen tour-gloss rows W4-E-tour-*, the
// owner's round-12 edits of 2026-12-15 (each marked in docs/completion/031-G.md, as evoOwnerApproval reads).
const G031_APPROVED: readonly string[] = EVO_GLOSS_WORDS.filter((r) => r.id.startsWith("W4-E-tour-")).map((r) => r.id);
// Plan 031, unit R (named edit; was the set without R031_APPROVED): + W-Q-E-tour-mountains, unit Q's draft, approved by
// the owner in chat on 2026-12-15 ("1) approve"; marked in docs/completion/031-R.md, as evoOwnerApproval reads).
const R031_APPROVED: readonly string[] = ["W-Q-E-tour-mountains"];
const OWNER_APPROVED: readonly string[] = [...new Set(["W16-film-time", ...AP_APPROVED, ...AP2_APPROVED, ...AP3_APPROVED, ...G031_APPROVED, ...R031_APPROVED])];
describe("every row is a draft (plan 023 D3), but those the owner has approved", () => {
  it("no row of any list has a status other than draft (or approved, in the list above), a statement, or a confirmed place", () => {
    expect(ALL_ROWS.length).toBeGreaterThan(90);
    for (const r of ALL_ROWS) expect([r.id, r.status, r.statement, r.placeConfirmed]).toEqual([r.id, OWNER_APPROVED.includes(r.id) ? "approved" : "draft", null, false]);
    expect(ids(ALL_ROWS.filter((r) => r.status !== "draft")).sort()).toEqual([...OWNER_APPROVED].sort());
    // Was (AP2): toHaveLength(ALL_ROWS.length - 1) and the one draft row ["W-CX-a3-1-alt"]; now none is a draft.
    expect(OWNER_APPROVED).toHaveLength(ALL_ROWS.length);
    expect(AP3_APPROVED).toEqual(["W-CX-a3-1-alt"]);
    expect(G031_APPROVED).toHaveLength(16);
    expect(ids(EVO_TOUR_WORDS)).toEqual(R031_APPROVED);
    expect(ids(ALL_ROWS.filter((r) => r.status === "draft"))).toEqual([]);
    expect(new Set(ids(ALL_ROWS)).size).toBe(ALL_ROWS.length);
  });
  // Plan 028, unit AP (named edit; was "... and each is in drafts", all five): starters and questions left drafts.
  // Plan 028, unit AP2 (named edit; was "wording, glosses and context are in drafts, starters and questions are not"):
  // none of the five is in drafts.
  it("the members the curriculum names are these tables; none of them is in drafts", () => {
    expect(erCurriculum.wording).toBe(EVO_SCAFFOLD_WORDS);
    expect(erCurriculum.starters).toEqual({ prefix: "W-ST-", rows: EVO_STARTER_WORDS });
    expect(erCurriculum.questions!.wording).toEqual({ prefix: "W-CQ-", rows: EVO_QUESTION_WORDS });
    expect(erCurriculum.context).toBe(ER_CONTEXT);
    expect(erCurriculum.glosses).toBe(ER_GLOSSES);
    for (const m of ["wording", "starters", "glosses", "questions", "context"] as const) expect([m, erCurriculum.drafts!.includes(m)]).toEqual([m, false]);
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
    // Plan 028, unit AP2 (named edit; was "draft"): the owner approved the cards and the note in round 2.
    for (const r of resourceRows) expect([r.id, COMMON_SCAFFOLD_WORDS.some((c) => c.id === r.id), r.status]).toEqual([r.id, false, "approved"]);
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
  // Plan 028, unit AP (named edit; was PROPOSED): every variable approved by the owner (rows QV-*), so the table is APPROVED.
  it("question-variables-evo: APPROVED, one entry per starter variable in its order, every stem lower-case words, none twice", () => {
    expect(EVO_QUESTION_VARIABLES.status).toBe("APPROVED");
    expect(EVO_QUESTION_VARIABLES.variables.map((v) => v.variable)).toEqual(VARIABLES);
    const stems = EVO_QUESTION_VARIABLES.variables.flatMap((v) => v.stems);
    for (const v of EVO_QUESTION_VARIABLES.variables) expect(v.stems.length).toBeGreaterThan(0);
    for (const s of stems) expect(s).toMatch(/^[a-z0-9]+( [a-z0-9]+)*$/);
    expect(new Set(stems).size).toBe(stems.length);
  });
});

// Plan 028, unit SQ: which rows and questions are the REAL Concord curriculum's words (the authored store's provenance,
// the rule of scripts/pedagogy-glosses.mjs `evoRealText`): those are not ours and are not counted for the gloss rule.
const ROOT = resolve(process.cwd(), "../..");
const authored = <T,>(f: string): T => JSON.parse(readFileSync(resolve(ROOT, "docs/pedagogy/store/authored", f), "utf8")) as T;
const REAL_SOURCE = /^docs\/(pedagogy|inputs\/teacher)\/evolution-readiness\//;
const isReal = (basis: unknown, source: unknown): boolean => (basis === "verbatim" || basis === "paraphrase") && typeof source === "string" && REAL_SOURCE.test(source);
// Plan 028, unit AP2 (named edit; was the `context` list only): every list the generator counts (scripts/pedagogy-
// glosses.mjs EVO_COUNTED_LISTS reads `rows` too), so the owner's round-2 edit of the card "passed-down" (row
// W5-evo-passed-down-1, a paraphrase of the real page A2P4, "inherited traits"; its gloss GL-E-inherited-trait approved
// in the same round) is the real curriculum's words, as the generator reads it.
const REAL_ROW_IDS = new Set(Object.values(authored<Record<string, unknown>>("scaffold-wording-evo.json")).filter((v): v is { id: string; basis?: string; realSource?: string }[] => Array.isArray(v)).flat().filter((r) => typeof r?.id === "string" && isReal(r.basis, r.realSource)).map((r) => r.id));
const REAL_QUESTION_IDS = new Set(authored<{ questions: { id: string; textBasis?: string; source?: string }[] }>("questions-evo.json").questions.filter((q) => isReal(q.textBasis, q.source)).map((q) => q.id));

describe("glosses: one per scientist's word that occurs in OUR words, and no other", () => {
  // The gloss rows themselves are left out of the count (a gloss's own words hold its word by design). Plan 028, unit
  // SQ: so are the real curriculum's own words (the ten real questions, the real deck rows), which the owner ruled
  // take precedence (plan 028 sections 8, 8a); they hold "offspring", "environment", "population", "predator" and "prey".
  const ourRows = Object.entries(EVO_TABLES).filter(([k]) => k !== "glosses").flatMap(([, rows]) => rows).filter((r) => !REAL_ROW_IDS.has(r.id));
  const read = [
    ...EVO_PROPOSED_STATEMENTS.map((s) => s.words),
    ...EVO_QUESTIONS.filter((q) => !REAL_QUESTION_IDS.has(q.id)).map((q) => q.text),
    ...stringsOf(ourRows),
  ];
  const occurs = (word: string): boolean => read.some((s) => new RegExp(`\\b${word}`, "i").test(s));
  // Plan 028, unit SQ (was "the 49 statements, the 4 questions and every wording row"): every question but CQ-E-a1 is
  // real verbatim text; CQ-E-a1's words are the owner's paraphrase of the real question, so they are counted.
  // Plan 028, unit AP (named edit; was 49): + ST-E-051.
  it("reads the 50 statements, the questions that are not the real text, and every wording row that is ours", () => {
    expect(EVO_PROPOSED_STATEMENTS).toHaveLength(50);
    expect(EVO_QUESTIONS).toHaveLength(10);
    expect(REAL_QUESTION_IDS.size).toBe(10); // a1's paraphrase is of the real text too (textBasis paraphrase, source the TE)
    // Plan 028, unit AP2 (named edit; was 96): + W5-evo-passed-down-1 (the owner's edit, a paraphrase of A2P4).
    // Plan 028, unit LO (named edit; was 97): + the 50 framing rows (the real pages' prompts, the store's `framing`, 46
    // verbatim and 4 paraphrases), which this count reads because it reads every list of the store. They are not in
    // EVO_TABLES, so `read` below is unchanged.
    expect(REAL_ROW_IDS.size).toBe(147); // 32 titles and 64 sentences of decks-real.json, one card line, 50 framing rows
    // Plan 028, unit LO (named edit; was `- REAL_ROW_IDS.size`): the real rows of EVO_TABLES only (the framing rows are not in it).
    expect(read.length).toBe(50 + 0 + stringsOf(ALL_ROWS).length - stringsOf(EVO_GLOSS_WORDS).length - stringsOf(ALL_ROWS.filter((r) => REAL_ROW_IDS.has(r.id))).length);
  });
  // Plan 031, unit G (named edits of the next two tests): the table also holds tour-only CONTROL glosses (`when:
  // { tour: true }`, the owner's round-12 words), which are not scientist's-word glosses; the rule reads the others.
  // Plan 031, unit K (K1; named edit; was `!("tour" in g.when)`): the round-12 control glosses are first-use glosses now
  // (an event trigger, as a word gloss would have); they are told apart by their id form, tour-<words> (the generator
  // requires it, scripts/pedagogy-glosses.mjs checkTourGlosses).
  const wordGlosses = ER_GLOSSES.filter((g) => !g.id.startsWith("tour-"));
  it("a gloss is present if and only if its word occurs", () => {
    const glossed = (word: string): boolean => wordGlosses.some((g) => g.lines.some((l) => new RegExp(`\\b${word}`, "i").test(EVO_GLOSS_WORDS.find((r) => r.id === l.row)?.text ?? "")));
    for (const w of SCIENTISTS_WORDS) expect([w, glossed(w)]).toEqual([w, occurs(w)]);
    // Every gloss is for a word of the list, and every gloss row belongs to a gloss.
    expect(wordGlosses.length).toBe(SCIENTISTS_WORDS.filter(occurs).length);
    expect([...new Set(ids(EVO_GLOSS_WORDS))].sort()).toEqual([...new Set(ER_GLOSSES.flatMap((g) => g.lines.map((l) => l.row)))].sort());
    // and no tour gloss's words hold a scientist's word
    for (const g of ER_GLOSSES) for (const l of g.lines) for (const w of SCIENTISTS_WORDS) expect(EVO_GLOSS_WORDS.find((r) => r.id === l.row)!.text!).not.toMatch(new RegExp(`\\b${w}`, "i"));
  });
  it("as counted today: none of the eight words occurs in our words, so there is no word gloss (only the tour glosses)", () => {
    expect(SCIENTISTS_WORDS.filter(occurs)).toEqual([]);
    expect(wordGlosses).toEqual([]);
    // Plan 031, unit K (K1; named edit; was every entry `"tour" in g.when`): every entry is a round-12 control gloss.
    expect(ER_GLOSSES.every((g) => g.id.startsWith("tour-"))).toBe(true);
    expect(ER_GLOSSES.map((g) => g.anchor)).not.toContain("mountains1");
  });
  // Plan 028, unit SQ: measured, so the owner sees it: the real words that hold a scientist's word (no gloss shows them).
  it("the real words that hold one of the eight words are named (unglossed; listed in docs/completion/028-SQ.md)", () => {
    const realStrings = [...EVO_QUESTIONS.filter((q) => REAL_QUESTION_IDS.has(q.id)).map((q) => q.text), ...stringsOf(ALL_ROWS.filter((r) => REAL_ROW_IDS.has(r.id)))];
    const found = SCIENTISTS_WORDS.filter((w) => realStrings.some((s) => new RegExp(`\\b${w}`, "i").test(s)));
    // Plan 028, unit AP2 (named edit; was the five without "trait"): + "trait", in the card line W5-evo-passed-down-1
    // ("inherited traits", the owner's round-2 edit); its gloss GL-E-inherited-trait is approved but not wired.
    expect(found).toEqual(["offspring", "environment", "population", "trait", "predator", "prey"]);
  });
  it("our words never say that one plant or animal evolves or adapts (BG8): the words are not used at all", () => {
    for (const s of stringsOf(ALL_ROWS)) expect(s).not.toMatch(/\b(evolv|adapt)/i);
  });
});

// Plan 028, unit SQ (docs/completion/028-SQ.md; was "context: one deck per investigation and one for the open pages",
// five decks er-i1 … er-i4 and er-open, every slide a model still): ten decks, one per real activity.
describe("context: one deck per real activity", () => {
  const pagesOf = (a: string): string[] => ER_PAGE_TABLE.filter((r) => `a${r.sourceActivity}` === a).map((r) => r.id);
  it("ten decks er-a1 … er-a10, each on its activity's first model page, re-openable on all of them, ending on its question", () => {
    const acts = Array.from({ length: 10 }, (_, i) => `a${i + 1}`);
    expect(ER_CONTEXT_DECKS.map((d) => [d.id, d.kind, d.question])).toEqual(acts.map((a) => [`er-${a}`, "activity", a]));
    for (const d of ER_CONTEXT_DECKS) {
      expect(d.page).toBe(pagesOf(d.question!)[0]);
      expect(d.reopenOn).toEqual(pagesOf(d.question!));
      expect(EVO_QUESTIONS.some((q) => q.activity === d.question)).toBe(true);
    }
    expect(ER_CONTEXT_DECKS.find((d) => d.id === "er-a10")!.reopenOn).toEqual(["a10p5", "a10p8", "a10p9"]);
    expect(new Set(ER_CONTEXT_DECKS.map((d) => d.page)).size).toBe(10);
    expect(ER_CONTEXT_DECKS.flatMap((d) => d.slides)).toHaveLength(32);
  });
  it("every slide's title, sentences and alt text are context rows, each shown once; every context row is shown or is a control", () => {
    const rows = new Set(ids(EVO_CONTEXT_WORDS));
    // Plan 028, unit PIC: each slide's alt text row (W-CX-<slide>-alt) is shown too, as its picture's alt.
    const shown = ER_CONTEXT_DECKS.flatMap((d) => d.slides.flatMap((s) => [s.title, ...s.sentences, ...(s.alt ? [s.alt] : [])]));
    for (const id of shown) expect([id, rows.has(id)]).toEqual([id, true]);
    expect(new Set(shown).size).toBe(shown.length);
    expect([...shown, ...Object.values(ER_CONTEXT.controls)].sort()).toEqual([...rows].sort());
  });
  // Plan 028, unit SQ (was: every slide a model still): 13 slides keep a still of the same model, 14 more got one in plan 028
  // unit PIC2-WIRE, 4 introduction slides hold one open public-domain photo alone, and 1 (a3-1) is text-only (picture null, needsPicture).
  // Plan 028, unit AP2 (named edit; was "4 photos ... 1 text-only slide", [27, 4, 1], a3-1 text-only): slide a3-1 shows the
  // open photo the owner approved (plan 028 section 8i, point 4), so no slide is text-only.
  it("pictures: 27 model stills, 5 photos alone on introduction slides, no text-only slide", () => {
    const slides = ER_CONTEXT_DECKS.flatMap((d) => d.slides);
    const model = slides.filter((s) => s.picture?.source === "model");
    const open = slides.filter((s) => s.picture?.source === "open");
    const none = slides.filter((s) => s.picture === null);
    expect([model.length, open.length, none.length]).toEqual([27, 5, 0]);
    for (const s of [...model, ...open]) {
      expect([s.id, s.alt, s.needsPicture, s.sentences.length > 0]).toEqual([s.id, `W-CX-${s.id}-alt`, undefined, true]);
      for (const src of s.picture!.images) expect(src).toMatch(/^\/context\/evolution-readiness\/[a-z0-9-]+\.jpg$/);
      expect(s.picture!.imageSources).toBeUndefined();
    }
    for (const s of model) for (const src of s.picture!.images) expect(src).not.toMatch(/-photo\.jpg$/);
    expect(open.map((s) => [s.id, s.picture!.images])).toEqual([
      ["a1-1", ["/context/evolution-readiness/i1-1-photo.jpg"]],
      ["a3-1", ["/context/evolution-readiness/a3-1-photo.jpg"]],
      ["a4-1", ["/context/evolution-readiness/i4-1-photo.jpg"]],
      ["a8-1", ["/context/evolution-readiness/i4-2-photo.jpg"]],
      ["a9-1", ["/context/evolution-readiness/i3-3-photo.jpg"]],
    ]);
    for (const s of open) expect(s.picture!.credit).toBeUndefined(); // all five are public domain (SOURCES.md)
    expect(none.map((s) => s.id)).toEqual([]);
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
