// Plan 023, unit EC3 ("Done when", section 8): coverage of the Evolution Readiness statement bank, read from the
// authored stores (docs/pedagogy/store/authored/*-evo.json, lesson-evolution-readiness.json). PROPOSED content: this
// test checks shape and coverage, never wording quality.
//
//  - every statement record: id ST-E-nnn, exactly one node (knowledge K-LP-… or misconception MC-E-… / MC-X-…),
//    pages within the 21 curriculum pages, responses, poser, basis, source, inferred_from;
//  - each of the 21 pages is in the pages of at least 2 statements;
//  - each LP-E- learning point has at least 1 statement; each MC-E- node has at least 1 statement and cites an entry
//    id of docs/pedagogy/misconceptions/natural-selection.md or inheritance.md, or carries basis "inferred";
//  - at least 1 misconception statement on each real activity's pages and on the open pages (plan 028 SQ; was "each
//    investigation's pages");
//  - at most 56 statements (the size of statements-wildfire.json);
//  - questions-evo.json: CQ-E-a1 … CQ-E-a10 (plan 028 SQ; was CQ-E-i1 … CQ-E-i4), PROPOSED, the 19 ordered pages each in
//    exactly one activity's question, the open pages a10p8 and a10p9;
//  - no statement or question text matches BANNED (plan 023 BG8: one plant or animal does not evolve).
import { ER_CURRICULUM_PAGE_IDS, ER_OPEN_PAGE_IDS, ER_PAGE_ORDER, ER_PAGE_TABLE } from "@hazbot/contracts";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../..");
const AUTHORED = "docs/pedagogy/store/authored";
const read = (file: string): string => readFileSync(resolve(ROOT, file), "utf8");
const json = <T>(file: string): T => JSON.parse(read(file)) as T;

interface Statement { id: string; text: string; knowledge?: string; misconception?: string; pages: string[]; responses: string[]; poser: string; basis: string; source: string; inferred_from: string }
interface McNode { id: string; literature?: string[]; basis: string; inferred_from?: string }
interface Question { id: string; activity: string; text: string; status: string; pages: string[] }

const statements = json<{ status: string; statements: Statement[] }>(`${AUTHORED}/statements-evo.json`);
const misconceptions = json<{ status: string; nodes: McNode[] }>(`${AUTHORED}/misconceptions-evo.json`);
const lesson = json<{ learning_points: { id: string }[] }>(`${AUTHORED}/lesson-evolution-readiness.json`);
const questions = json<{ status: string; questions: Question[]; open: { pages: string[] } }>(`${AUTHORED}/questions-evo.json`);
const sharedMisconceptions = json<{ nodes: { id: string }[] }>("docs/pedagogy/store/misconceptions.json");
const sharedKnowledge = json<{ nodes: { id: string }[] }>("docs/pedagogy/store/knowledge.json");

// Plan 023, section 8, EC3: exactly this one regex.
export const BANNED = [/\b(it|the plant|the rabbit|the hawk|a plant|a rabbit) (evolves|evolved|adapts|adapted)\b/i];

const pageOf = (p: string): string => p.replace(/^lesson:E:/, "");
const PAGES: readonly string[] = ER_CURRICULUM_PAGE_IDS;
const rows = statements.statements;

describe("Evolution Readiness: the statement bank's shape (plan 023, EC3)", () => {
  it("the bank is PROPOSED, not empty, and at most 56 statements", () => {
    expect(statements.status).toBe("PROPOSED");
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThanOrEqual(56);
    expect(new Set(rows.map((s) => s.id)).size).toBe(rows.length);
  });

  it("every record has an ST-E id, exactly one node, pages within the 21, and its other fields", () => {
    const knowledgeIds = new Set(sharedKnowledge.nodes.map((n) => n.id));
    const lpNodes = new Set(lesson.learning_points.map((p) => `K-${p.id}`));
    const mcIds = new Set([...misconceptions.nodes.map((n) => n.id), ...sharedMisconceptions.nodes.map((n) => n.id)]);
    for (const s of rows) {
      expect(s.id, s.id).toMatch(/^ST-E-\d{3}$/);
      expect([s.knowledge, s.misconception].filter((x) => x !== undefined).length, `${s.id}: exactly one node`).toBe(1);
      if (s.knowledge !== undefined) {
        expect(s.knowledge, s.id).toMatch(/^K-LP-/);
        expect(lpNodes.has(s.knowledge) || knowledgeIds.has(s.knowledge), `${s.id}: ${s.knowledge} exists`).toBe(true);
      }
      if (s.misconception !== undefined) {
        expect(s.misconception, s.id).toMatch(/^MC-(E|X)-/);
        expect(mcIds.has(s.misconception), `${s.id}: ${s.misconception} exists`).toBe(true);
      }
      expect(s.pages.length, `${s.id}: pages`).toBeGreaterThan(0);
      for (const p of s.pages) expect(PAGES, `${s.id}: ${p}`).toContain(pageOf(p));
      expect(s.responses.length, `${s.id}: responses`).toBeGreaterThan(0);
      for (const field of ["text", "poser", "basis", "source", "inferred_from"] as const) {
        expect(typeof s[field], `${s.id}: ${field}`).toBe("string");
        expect(s[field].length, `${s.id}: ${field}`).toBeGreaterThan(0);
      }
    }
  });
});

describe("Evolution Readiness: coverage (plan 023, EC3)", () => {
  it("there are 21 curriculum pages and each is in the pages of at least 2 statements", () => {
    expect(PAGES.length).toBe(21);
    for (const page of PAGES) {
      const n = rows.filter((s) => s.pages.map(pageOf).includes(page)).length;
      expect(n, `${page} is in ${n} statement(s)`).toBeGreaterThanOrEqual(2);
    }
  });

  // Plan 028 SQ (docs/completion/028-SQ.md, part 4; was: every point has a statement): the lesson file is unit RC's
  // rebuild on the real big ideas. Every point kept from plan 023 has a statement; RC's nine new points have none yet
  // (the statements unit writes them; this list is what it owes, and shrinks as it does).
  it("each LP-E- learning point kept from plan 023 has at least 1 statement; the new ones without are named", () => {
    expect(lesson.learning_points.length).toBe(26);
    for (const lp of lesson.learning_points) expect(lp.id).toMatch(/^LP-E-/);
    const without = lesson.learning_points.filter((lp) => !rows.some((s) => s.knowledge === `K-${lp.id}`)).map((lp) => lp.id);
    expect(without).toEqual(["LP-E-C16", "LP-E-C17", "LP-E-C18", "LP-E-C19", "LP-E-C20", "LP-E-C21", "LP-E-C22", "LP-E-C23", "LP-E-R2"]);
  });

  // Plan 028 SQ: every one of the 21 pages serves at least one point; LP-E-C16 and LP-E-C19 are taught off-screen and
  // serve no page; LP-E-P2 is kept as ours; LP-E-P1 is dropped.
  it("every page serves a learning point; C16 and C19 are taught off-screen; P2 kept, P1 dropped", () => {
    const full = lesson as unknown as { learning_points: { id: string; taughtOffScreen?: boolean }[]; pages: Record<string, { learning_points: string[] }>; dropped: { id: string }[] };
    expect(Object.keys(full.pages).sort()).toEqual([...ER_CURRICULUM_PAGE_IDS].sort());
    for (const [page, p] of Object.entries(full.pages)) expect([page, p.learning_points.length > 0]).toEqual([page, true]);
    const served = new Set(Object.values(full.pages).flatMap((p) => p.learning_points));
    expect(full.learning_points.filter((l) => !served.has(l.id)).map((l) => l.id)).toEqual(["LP-E-C16", "LP-E-C19"]);
    expect(full.learning_points.filter((l) => l.taughtOffScreen).map((l) => l.id)).toEqual(["LP-E-C16", "LP-E-C19"]);
    expect(full.learning_points.some((l) => l.id === "LP-E-P2")).toBe(true);
    expect(full.dropped.map((d) => d.id)).toEqual(["LP-E-P1"]);
  });

  it("each MC-E- node has at least 1 statement and cites a literature entry or is inferred", () => {
    const entryIds = new Set<string>();
    for (const file of ["docs/pedagogy/misconceptions/natural-selection.md", "docs/pedagogy/misconceptions/inheritance.md"]) {
      for (const m of read(file).matchAll(/^### (M[A-Z]-\d{2})\b/gm)) entryIds.add(m[1]!);
    }
    expect(entryIds.size).toBeGreaterThan(0);
    expect(misconceptions.nodes.length).toBeGreaterThan(0);
    for (const node of misconceptions.nodes) {
      expect(node.id).toMatch(/^MC-E-/);
      expect(rows.some((s) => s.misconception === node.id), `${node.id} has a statement`).toBe(true);
      const cited = (node.literature ?? []).filter((id) => entryIds.has(id));
      const allCitedExist = (node.literature ?? []).every((id) => entryIds.has(id));
      expect(allCitedExist, `${node.id}: every literature id is an entry of the two topic files`).toBe(true);
      expect(cited.length > 0 || node.basis === "inferred", `${node.id}: cites an entry or is inferred`).toBe(true);
    }
  });

  // Plan 028, unit SQ (was "... on each investigation's pages", groups i1 … i4 and open): the investigations are
  // withdrawn; the groups are now the ten real activities' fixed-question pages and the open pages.
  it("at least 1 misconception statement on each real activity's pages, and on the open pages", () => {
    const groups = [...new Set(ER_PAGE_TABLE.filter((r) => !r.open).map((r) => `a${r.sourceActivity}`)), "open"];
    for (const group of groups) {
      const pages = ER_PAGE_TABLE.filter((r) => (group === "open" ? r.open : !r.open && `a${r.sourceActivity}` === group)).map((r) => r.id as string);
      expect(pages.length, group).toBeGreaterThan(0);
      const n = rows.filter((s) => s.misconception !== undefined && s.pages.map(pageOf).some((p) => pages.includes(p))).length;
      expect(n, `${group}: misconception statements`).toBeGreaterThanOrEqual(1);
    }
  });
});

// Plan 028, unit SQ (docs/completion/028-SQ.md; was "the four central questions", CQ-E-i1 … CQ-E-i4, 18 ordered pages,
// open pages a10p5, a10p8, a10p9): the ten real questions, one per real activity.
describe("Evolution Readiness: the ten real central questions (plan 028 SQ)", () => {
  // Plan 028, unit AP (named edit; was "PROPOSED", every row "proposed"): the file stays PROPOSED; every row is
  // approved with the owner's mark (rulings of plan 028 sections 8a, 8b; the record sheet names each row).
  it("CQ-E-a1 … CQ-E-a10, approved by the owner, each ordered page in exactly one activity's question, the two open pages", () => {
    expect(questions.status).toBe("PROPOSED");
    expect(questions.questions.map((q) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `CQ-E-a${i + 1}`));
    for (const q of questions.questions) expect([q.id, q.status, (q as { approvedBy?: { sheet: string } }).approvedBy?.sheet]).toEqual([q.id, "approved", "docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md"]);
    for (const page of ER_PAGE_ORDER) {
      expect(questions.questions.filter((q) => q.pages.includes(page)).length, page).toBe(1);
    }
    // Plan 028, unit AP (named edit; was 19, 19 and the open pages a10p8, a10p9): a10p8 carries CQ-E-a10.
    expect(ER_PAGE_ORDER.length).toBe(20); // plan 028 SQ: 19; was 18 (plan 028 RN: was 19 before that)
    expect(questions.questions.flatMap((q) => q.pages).length).toBe(20);
    expect(questions.questions.find((q) => q.id === "CQ-E-a10")!.pages).toEqual(["a10p5", "a10p8"]);
    expect(questions.open.pages).toEqual(["a10p9"]);
    expect([...ER_OPEN_PAGE_IDS]).toEqual(["a10p9"]);
  });
});

describe("Evolution Readiness: one plant or animal does not evolve (plan 023, BG8)", () => {
  it("BANNED is exactly the one regex of the plan", () => {
    expect(BANNED.map(String)).toEqual([String(/\b(it|the plant|the rabbit|the hawk|a plant|a rabbit) (evolves|evolved|adapts|adapted)\b/i)]);
  });
  it("no statement or question text matches BANNED", () => {
    for (const s of rows) for (const re of BANNED) expect(s.text, s.id).not.toMatch(re);
    for (const q of questions.questions) for (const re of BANNED) expect(q.text, q.id).not.toMatch(re);
  });
});
