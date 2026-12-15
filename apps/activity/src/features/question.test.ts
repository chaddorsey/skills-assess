// @vitest-environment jsdom
// Plan 020, unit CQ1 (docs/completion/020-CQ1.md): the central question. The curriculum member (K16): every flood page
// maps to exactly one activity, the open page to none; the display on activity pages and its absence elsewhere; the
// open page's write (the default) and choose paths, each recorded as a `question-set` entry; absence without the
// switch (the module loaded only on demand; nothing reserved).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { FLOOD_PAGE_IDS, FLOOD_QUESTIONS, FLOOD_QUESTION_PAGES, type EvidenceEntry } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULTS_PROFILE } from "../defaults";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import type { EvidenceStore } from "../evidence/store";
import { floodCurriculum } from "../curricula/geo-flood-678/index";
import { labFace } from "../curricula/geo-flood-678/lab";
import { wildfireCurriculum } from "../curricula/wildfire-830/index";
import { cbioCurriculum } from "../curricula/connected-bio-573/index";
import { SIMS } from "../sims/index";
import { loadQuestion, QUESTION_PARAM, QUESTION_STYLE_ID, questionOn, questionPlace } from "./question-switch";
import { mountQuestion, placeOf } from "./question";

const APPROVED = {
  a1: "Why do some places along a river flood while others stay dry?",
  a2: "What causes floods to be different sizes?",
  a3: "What makes floods change as a town grows into a city?",
  a4: "What harm can floods do, and how can people reduce it?",
  a5: "How might flood risk for Silver City's people change in the next 100 years?",
};

let record: EvidenceRecord;
let root: HTMLElement;
const store = (): EvidenceStore => ({ persisted: true, load: () => [], append: () => undefined });
const newRecord = (rung: string): EvidenceRecord => {
  let clock = 1_000;
  const r = createRecord({ store: store(), now: () => (clock += 1000), sessionId: "s1" });
  r.setRung(rung);
  return r;
};
const mount = (page: string, search = "?question=1&drafts=1", curriculum = floodCurriculum as typeof floodCurriculum | undefined, debug: Record<string, unknown> = {}) => {
  record ??= newRecord(page);
  return { view: mountQuestion({ root, curriculum, record, page, search, debug }), debug };
};
const sets = (): EvidenceEntry[] => record.entries().filter((e) => e.kind === "question-set");
const q = (id: string): HTMLElement | null => document.querySelector(`[data-testid="${id}"]`);

beforeEach(() => {
  root = document.createElement("div");
  root.className = "surface";
  document.body.append(root);
  record = undefined as unknown as EvidenceRecord;
});
afterEach(() => {
  document.body.innerHTML = "";
  document.head.innerHTML = "";
});

describe("question=1: parsing; absent without the switch", () => {
  // Plan 020, unit PA2 (named edit; was "...and in no defaults profile", every profile without `question`): the owner's
  // fix 5 puts question=1 in flood's profile; wildfire's and the Lab's still do not list it.
  // Plan 028, unit AP2 (named edit; was "in flood's defaults profile only"): and Evolution Readiness's.
  // Plan 031, unit W2 (named edit; was "in flood's and Evolution Readiness's defaults profiles only"): and the Lab's.
  // Plan 031, unit W1 (named edit; was "... and the Lab's defaults profiles only", wildfire's not containing it): and wildfire's.
  it("on only for exactly question=1, and in flood's, Evolution Readiness's, the Lab's and wildfire's defaults profiles", () => {
    expect(QUESTION_PARAM).toBe("question");
    expect(questionOn("?question=1")).toBe(true);
    for (const s of ["", "?", "?question=0", "?question=", "?questions=1"]) expect(questionOn(s)).toBe(false);
    for (const [sim, rows] of Object.entries(DEFAULTS_PROFILE)) {
      if (sim === "flooding-model" || sim === "evolution-readiness" || sim === "lab" || sim === "wildfire-model") expect(rows.filter(([k]) => k === "question")).toEqual([["question", "1"]]);
      else expect(rows.map(([k]) => k), sim).not.toContain("question");
    }
  });
  it("the loader is not called without question=1", async () => {
    const load = vi.fn(async () => "loaded");
    expect(loadQuestion("?sim=flooding-model&page=a2p1", load)).toBeNull();
    expect(load).not.toHaveBeenCalled();
    await expect(loadQuestion("?question=1", load)).resolves.toBe("loaded");
  });
  it("main.ts imports the feature only on demand, and reserves the band only with the switch", () => {
    const main = readFileSync(resolve(process.cwd(), "src/main.ts"), "utf8");
    expect(main).not.toMatch(/^import .*["']\.\/features\/question["']/m);
    expect(main).toMatch(/loadQuestion\(search, \(\) => import\("\.\/features\/question"\)\)/);
    expect(main).toMatch(/if \(questionOn\(search\) && questionPlace\([^\n]*\)\.kind !== "none"\) reserveQuestionBand\(surface\.root\);/);
  });
  it("without the switch the page is byte-identical: no element, no style, no attribute, no entry", () => {
    const before = document.documentElement.outerHTML;
    record = newRecord("a2p1");
    const entries = record.entries().length;
    // What main.ts does without question=1: neither the reservation nor the loader runs.
    expect(questionOn("?sim=flooding-model&page=a2p1&statements=1")).toBe(false);
    expect(loadQuestion("?sim=flooding-model&page=a2p1&statements=1", async () => mountQuestion)).toBeNull();
    expect(document.documentElement.outerHTML).toBe(before);
    expect(root.dataset.question).toBeUndefined();
    expect(record.entries()).toHaveLength(entries);
  });
});

describe("the curriculum member (K16): page -> activity", () => {
  it("every flood curriculum page maps to exactly one activity, by its id; the open page to none", () => {
    for (const p of FLOOD_PAGE_IDS) {
      const holders = FLOOD_QUESTIONS.filter((r) => r.pages.includes(p));
      expect([p, holders.length]).toEqual([p, 1]);
      expect(FLOOD_QUESTION_PAGES[p]).toBe(holders[0]!.activity);
      expect(p.startsWith(`${holders[0]!.activity}p`)).toBe(true);
    }
    expect(Object.keys(FLOOD_QUESTION_PAGES).sort()).toEqual([...FLOOD_PAGE_IDS].sort());
    expect(FLOOD_QUESTION_PAGES.open).toBeUndefined();
    expect(floodCurriculum.questions!.open).toEqual(["open"]);
    expect(placeOf(floodCurriculum, "open")).toEqual({ kind: "open" });
  });
  it("one approved question per activity, in the owner's approved words", () => {
    expect(Object.fromEntries(FLOOD_QUESTIONS.map((r) => [r.activity, r.text]))).toEqual(APPROVED);
    for (const r of FLOOD_QUESTIONS) expect(r.status).toBe("approved");
    expect(placeOf(floodCurriculum, "a2p1")).toEqual({ kind: "activity", activity: "a2", id: "CQ-F-a2", text: APPROVED.a2 });
    expect(placeOf(floodCurriculum, "a5p4")).toMatchObject({ activity: "a5", text: APPROVED.a5 });
  });
  // Plan 031, unit W2 (named edit; was "(wildfire, the Lab, Connected Bio)" with labFace and "lab" in both lists): the Lab
  // face has flood's approved questions for activities 2 and 3 by reference (curricula/geo-flood-678/lab.ts LAB_QUESTIONS).
  // Plan 031, unit W1 (named edit; was "(wildfire, Connected Bio)" with wildfireCurriculum and "wildfire-model" in both
  // lists): wildfire has its PROPOSED CQ-W-a2 (shown only with drafts=1: features/w031-wildfire.test.ts).
  it("a curriculum without the member shows nothing, with a stated reason (Connected Bio)", () => {
    for (const c of [cbioCurriculum]) expect(c.questions).toBeUndefined();
    // Plan 031, unit G (named edit; was "proposed"): the owner approved CQ-W-a2 on 2026-12-15.
    expect(wildfireCurriculum.questions!.rows.map((r) => [r.id, r.status])).toEqual([["CQ-W-a2", "approved"]]);
    expect(labFace.questions!.rows.every((r) => floodCurriculum.questions!.rows.includes(r))).toBe(true);
    expect(questionPlace(undefined, "wildfire-830", "a2p5")).toEqual({ kind: "none", why: 'the curriculum "wildfire-830" has no questions member' });
    expect(questionPlace(undefined, null, "a2p5")).toMatchObject({ kind: "none" });
    expect(placeOf(floodCurriculum, "a9p1")).toMatchObject({ kind: "none", why: 'page a9p1 is in no activity of the curriculum "geo-flood-678"' });
    for (const key of ["connected-bio-spaces"]) expect(SIMS[key]!.curriculum?.questions).toBeUndefined();
    expect(SIMS["flooding-model"]!.curriculum?.questions).toBe(floodCurriculum.questions);
  });
});

describe("the display on activity pages", () => {
  it("a2p1 shows Activity 2's question, fixed, records it once, and leaves the attached-claims slot empty", () => {
    const { view } = mount("a2p1");
    expect(view).not.toBeNull();
    expect(q("cq-text")!.textContent).toBe(APPROVED.a2);
    expect(q("central-question")!.dataset.kind).toBe("activity");
    expect(root.dataset.question).toBe("on");
    expect(document.getElementById(QUESTION_STYLE_ID)).not.toBeNull();
    // Plan 020, unit PA2 (added): with the band, the saved-runs shelf's floor drops so the words box's Save stays in view.
    // Plan 020, round 3, SHELF (named edit; docs/completion/020-SM1.md; was 212px): the floor raised a little so an
    // opened run card fits the shelf (the owner: "raise the limit a little").
    expect(document.getElementById(QUESTION_STYLE_ID)!.textContent).toContain(".surface[data-question] .surface-left { --saved-min-height: 248px; }");
    expect(q("cq-attached")!.children).toHaveLength(0);
    // No editing on an activity page (the owner's Q-A2): no field, no list, no change control.
    for (const id of ["cq-input", "cq-choose-link", "cq-choices", "cq-change"]) expect(q(id)).toBeNull();
    expect(sets()).toEqual([expect.objectContaining({ kind: "question-set", source: "activity", activity: "a2", text: null, rung: "a2p1" })]);
    expect(view!.write("anything")).toBe(false);
    expect(view!.choose("a1")).toBe(false);
    expect(sets()).toHaveLength(1);
  });
  it("a reload of the same page writes no second entry; another page of the activity writes its own", () => {
    mount("a2p1");
    document.body.innerHTML = "";
    document.body.append(root);
    mount("a2p1");
    expect(sets()).toHaveLength(1);
    record.setRung("a2p6");
    mount("a2p6");
    expect(sets().map((e) => [e.rung, (e as { activity: string }).activity])).toEqual([["a2p1", "a2"], ["a2p6", "a2"]]);
  });
  it("a5p4 shows Activity 5's question", () => {
    mount("a5p4", "?question=1");
    expect(q("cq-text")!.textContent).toBe(APPROVED.a5);
  });
  // Plan 031, unit W1 (named edit; was wildfire's curriculum, refused with 'the curriculum "wildfire-830" has no questions
  // member'): wildfire now has a (proposed) question, so Connected Bio's curriculum is the one without the member.
  it("a curriculum without the member mounts nothing and reserves nothing", () => {
    const debug: Record<string, unknown> = {};
    const { view } = mount("a2p5", "?question=1", cbioCurriculum as never, debug);
    expect(view).toBeNull();
    expect(q("central-question")).toBeNull();
    expect(root.dataset.question).toBeUndefined();
    expect(document.getElementById(QUESTION_STYLE_ID)).toBeNull();
    expect(debug.questionRefused).toBe(`question=1 is refused: the curriculum "${cbioCurriculum.id}" has no questions member`);
    expect(sets()).toHaveLength(0);
  });
});

describe("the open page: write (the default) or choose", () => {
  it("opens on the field, prompted in the owner's words, with the link to the five questions (closed)", () => {
    mount("open");
    expect(q("central-question")!.dataset.kind).toBe("open");
    const input = q("cq-input") as HTMLInputElement;
    expect(input.placeholder).toBe("What question are you exploring?");
    expect(input.getAttribute("aria-label")).toBe("What question are you exploring?");
    expect(q("cq-choose-link")!.textContent).toBe("Not sure? Choose a question to investigate");
    expect(q("cq-choose-link")!.dataset.wording).toBeUndefined();
    expect(q("cq-choices")!.hidden).toBe(true);
    expect(q("cq-text")!.hidden).toBe(true);
    expect(sets()).toHaveLength(0);
  });
  it("Save or Enter records the student's own words", () => {
    mount("open");
    // Named edit (the owner, 2026-12-09: "I approve 1-3 so you can continue."): W-CQ-change is approved and W-CQ-save's place confirmed, so both show unmarked.
    // Was: "Save [draft]" (a reused word in a new place, before the owner confirmed it).
    expect(q("cq-save")!.textContent).toBe("Save");
    const input = q("cq-input") as HTMLInputElement;
    input.value = "  Does more   rain always mean a bigger flood? ";
    (q("cq-write") as HTMLFormElement).requestSubmit();
    expect(sets()).toEqual([expect.objectContaining({ source: "written", activity: null, text: "Does more rain always mean a bigger flood?", rung: "open" })]);
    expect(q("cq-text")!.textContent).toBe("Does more rain always mean a bigger flood?");
    expect(q("cq-text")!.hidden).toBe(false);
    expect(q("cq-write")!.hidden).toBe(true);
    // Was: "Change question [draft]".
    expect(q("cq-change")!.textContent).toBe("Change question");
  });
  it("an empty field sets nothing", () => {
    const { view } = mount("open");
    expect(view!.write("   ")).toBe(false);
    expect(sets()).toHaveLength(0);
  });
  it("the link expands one button per approved question; a click records the activity and shows its words", () => {
    mount("open");
    q("cq-choose-link")!.click();
    expect(q("cq-choices")!.hidden).toBe(false);
    expect(q("cq-choose-link")!.getAttribute("aria-expanded")).toBe("true");
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-testid="cq-choice"]')];
    expect(buttons.map((b) => b.textContent)).toEqual(Object.values(APPROVED));
    buttons[2]!.click();
    expect(sets()).toEqual([expect.objectContaining({ source: "chosen", activity: "a3", text: null })]);
    expect(q("cq-text")!.textContent).toBe(APPROVED.a3);
    expect(q("cq-choices")!.hidden).toBe(true);
  });
  it("changing the question appends a new entry each time; the same question again appends nothing", () => {
    const { view } = mount("open");
    view!.choose("a1");
    q("cq-change")!.click();
    expect(view!.status().editing).toBe(true);
    view!.choose("a1");
    expect(sets()).toHaveLength(1);
    view!.write("Where does the water go?");
    view!.choose("a4");
    expect(sets().map((e) => (e as { source: string }).source)).toEqual(["chosen", "written", "chosen"]);
    expect(view!.status()).toMatchObject({ source: "chosen", activity: "a4", text: APPROVED.a4, editing: false });
  });
  it("a reload shows the question in force", () => {
    mount("open").view!.write("Why does the river rise?");
    document.body.innerHTML = "";
    document.body.append(root);
    mount("open");
    expect(q("cq-text")!.textContent).toBe("Why does the river rise?");
    expect(q("cq-write")!.hidden).toBe(true);
  });
  it("without drafts=1 the approved Save and Change question are shown; Enter still sets it", () => {
    const { view } = mount("open", "?question=1");
    // Named edit (the owner, 2026-12-09: "I approve 1-3 so you can continue."): W-CQ-change is approved and W-CQ-save's place confirmed, so both show unmarked.
    // Was: both null without drafts=1 (they were a draft and an unconfirmed reuse).
    expect(q("cq-save")!.textContent).toBe("Save");
    expect(q("cq-choose-link")!.textContent).toBe("Not sure? Choose a question to investigate");
    expect(view!.write("Why?")).toBe(true);
    expect(q("cq-text")!.textContent).toBe("Why?");
    expect(q("cq-change")!.textContent).toBe("Change question");
  });
});
