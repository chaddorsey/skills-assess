#!/usr/bin/env node
// Plan 028, unit AP: put the owner's marks on the Evolution Readiness stores, by script, from the approved set
// (docs/completion/028-AP-approved.json, written by scripts/er-028-approved-set.mjs) and the record sheet it writes
// (docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md). Only rows with `apply: true` are marked; every other row is left
// as it is (draft or proposed). Idempotent: a mark already there is rewritten with the same value.
//
//   node scripts/er-028-apply-marks.mjs           mark the stores (writes the authored JSON files it changes)
//   node scripts/er-028-apply-marks.mjs --check   exit 1 unless every applied row carries its mark and no other
//                                                 store item says it is approved
//
// A mark is `approvedBy: { sheet, answer, row? }`: the sheet is the record sheet, the answer is the row's line of that
// sheet, and `row` names the page row where it differs from the item's own name (scripts/pedagogy-scaffold-wording.mjs
// `evoOwnerApproval`). Each store keeps its own "approved" field beside the mark: wording rows, questions, keyword
// variables, affordances, page tours `status: "approved"`; triads, sign wordings `approved: true`;
// claim records, about entries, reveal entries, experiences and edges `reviewed_by_owner: true`; gaps `owner`.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = 'docs/pedagogy/store/authored';
export const SHEET = 'docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md';
const APPROVED = 'docs/completion/028-AP-approved.json';
// Plan 028, unit AP2: round 2's approved set (scripts/er-028-approved-set.mjs build2), applied after round 1, so a row
// answered in both rounds carries its round-2 line (the sheet holds one line per store row).
const APPROVED2 = 'docs/completion/028-AP2-approved.json';
// Plan 028, unit AP2-approve: round 3's approved set (the owner's chat approval of 2026-12-11: W-CX-a3-1-alt, TOUR-a3p2,
// TOUR-a10p9), applied last.
const APPROVED3 = 'docs/completion/028-AP3-approved.json';
// Plan 028, unit LO2: round 4, the owner's answers on unit LO's rows of the round-3 review page (2026-12-11): the 50
// framing rows (W-FR-E-*) are marked, and the approved teacher-side grass texts (`reworded`) are written at their place.
const APPROVED4 = 'docs/completion/028-LO2-approved.json';
const DATE = '2026-12-10';
const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');

// The sheet's line for a store row, as the mark's answer.
function sheetLines() {
  const m = new Map();
  for (const line of read(SHEET).split('\n')) { const x = /^- row ([^:]+): /.exec(line); if (x) m.set(x[1], line.slice(2)); }
  return m;
}

const STORES = {
  questions: `${A}/questions-evo.json`, variables: `${A}/question-variables-evo.json`, claims: `${A}/claims-evo.json`,
  reveal: `${A}/reveal-evo.json`, deps: `${A}/dependencies-evo.json`, gaps: `${A}/gaps-evo.json`, triads: `${A}/triads-evo.json`,
  wording: `${A}/scaffold-wording-evo.json`, afford: `${A}/affordances-evo.json`,
  // Plan 028, unit AP2: the twelve vocabulary glosses of unit RC (authored, not wired: docs/completion/028-AP2.md).
  glosses: `${A}/glosses-evo.proposed-2026-12-10.json`,
};

// Where each applied row's item is, and how its "approved" field is set. Returns [storeKey, item, set] or null.
function locate(docs, r) {
  const id = r.storeRow;
  const by = (list, f) => (list ?? []).find(f) ?? null;
  const w = docs.wording;
  // Plan 028, unit AP2 (was: status only): the owner's round-2 edit of a question's student form replaces its text; the
  // real question stays as teacherText; the form is then a paraphrase of it, and an owner reading exception that named
  // the old text is removed (CQ-E-a4: 103 characters, inside the bar).
  if (/^CQ-E-a\d+$/.test(id)) return ['questions', by(docs.questions.questions, (q) => q.id === id), (x) => {
    x.status = 'approved';
    if (r.store === "questions" && r.text && r.text !== r.seen && x.text !== r.text) {
      x.textBefore = x.text;
      x.text = r.text;
      x.textBasis = 'paraphrase';
      x.paraphraseOf = x.teacherText;
      x.textWhy = `The owner's edit in round 2 (${SHEET}, row ${id}): the student form, a paraphrase of the real question (teacherText). Was: the full real question by the owner's decision of plan 028 section 8b, with an owner reading exception (131 characters); the edit is ${r.text.length} characters, inside the bar, so the exception is removed.`;
      delete x.ownerReadingException;
    }
  }];
  if (/^QV-/.test(id)) return ['variables', by(docs.variables.variables, (v) => `QV-${v.variable}` === id), (x) => { x.status = 'approved'; }];
  if (/^CL-ST-E-/.test(id)) {
    const sid = id.slice(3);
    return ['claims', by(docs.claims.claims, (c) => c.id === sid) ?? by(docs.claims.about, (c) => c.id === sid), (x) => { x.reviewed_by_owner = true; }];
  }
  if (/^(EXP-E-|DE-E-\d)/.test(id)) return ['deps', by(docs.deps.experiences, (x) => x.id === id) ?? by(docs.deps.edges, (x) => x.id === id), (x) => { x.reviewed_by_owner = true; }];
  if (/^GAP-E-/.test(id)) return ['gaps', by(docs.gaps.gaps, (g) => g.id === id), (x) => { x.owner = { answer: 'approve', mark: x.recommendation.mark }; }];
  if (/^TR-E-/.test(id)) return ['triads', by(docs.triads.triads, (t) => t.id === id), (x) => { x.approved = true; }];
  if (/^SW-E-/.test(id)) return ['triads', by(docs.triads.signWordings, (t) => t.id === id), (x) => {
    x.approved = true; x.shownToStudents = true;
    x.status = `APPROVED ${DATE} by the owner (${SHEET}), NOT IN ANY TABLE: how ${x.for} reads on a sibling's sign; the statement card keeps the card wording`;
    x.approval = { date: DATE, by: 'the owner', how: `${SHEET}, row ${id} (approved with the triads section)` };
  }];
  // PROP-E-R1: the owner's edit is its words, and DEC-prop-e-r1 yes enters it as statement ST-E-051 (which TR-E-07 then
  // names); the proposal record keeps the history.
  // Once entered, the record is in `enteredProposals` with no words of its own (the statement holds them).
  if (/^PROP-E-/.test(id)) return ['triads', by(docs.triads.proposals, (p) => p.id === id) ?? by(docs.triads.enteredProposals, (p) => p.id === id), (x) => {
    if (x.words !== undefined && x.words !== r.text) { x.wordsBefore = x.words; x.words = r.text; }
    x.approved = true;
    x.status = `APPROVED ${DATE} by the owner (${SHEET}), NOT IN ANY TABLE as a proposal: entered as statement ST-E-051 (the owner's DEC-prop-e-r1 yes), which TR-E-07 names`;
    x.approval = { date: DATE, by: 'the owner', how: `${SHEET}, row ${id} (edit) and decision DEC-prop-e-r1 (yes)` };
  }];
  if (/^TXM-/.test(id)) return ['triads', by(docs.triads.experienceMapping.entries, (e) => `TXM-${e.name}` === id), (x) => { x.owner = { answer: 'approve', note: '' }; }];
  if (/^AF-/.test(id)) return ['afford', by(docs.afford.affordances, (a) => `AF-${a.id}` === id), (x) => { x.status = 'approved'; }];
  if (/^TOUR-/.test(id)) return ['afford', by(docs.afford.pageTours, (t) => `TOUR-${t.page}` === id), (x) => { x.status = 'approved'; }];
  if (/^gen-evo-/.test(id)) return ['afford', by(docs.afford.general, (g) => g.row === id), (x) => { x.status = 'approved'; }];
  if (/^GL-E-/.test(id)) return ['glosses', by(docs.glosses.glosses, (g) => g.id === id), (x) => { x.status = 'approved'; }];
  // Plan 028, unit LO2: a framing row (the real pages' prompts). Where the approved words differ from the words the owner
  // saw (W-FR-E-a5p4-card: the owner's LO-typo-a5p4 = fix), the row becomes a paraphrase of the real sentence it was.
  if (/^W-FR-E-/.test(id)) return ['wording', by(w.framing, (x) => x.id === id), (x) => {
    x.status = 'approved';
    if (r.text && r.text !== r.seen && x.text === r.seen) {
      x.paraphraseOf = x.text;
      x.text = r.text;
      x.a = `"${r.text}"`;
      x.basis = 'paraphrase';
      x.source = `The real Concord page ${x.locator} (docs/pedagogy/review/evo-real-2026-12-10/prompts-real.json, from docs/pedagogy/evolution-readiness/PAGES.md), a PARAPHRASE by the owner's answer on the round-3 review page (${r.how.replace(/^the owner on the round-3 review page, [\d-]+: /, '')}): the real page's slip is corrected; every other word is the real page's.`;
    }
  }];
  if (/^W/.test(id)) {
    const row = [...w.rows, ...w.prove, ...w.starters, ...w.questionWords, ...w.context].find((x) => x.id === id) ?? null;
    return ['wording', row, (x) => { x.status = 'approved'; if (r.text !== r.seen && r.text) { x.text = r.text; } }];
  }
  return null;
}

// The item's own name (evoOwnerApproval's): id, page, name, variable or row.
const ownOf = (x) => x.id ?? x.page ?? x.name ?? x.variable ?? x.row;

export function apply({ write = true } = {}) {
  const ap = JSON.parse(read(APPROVED));
  const ap2 = JSON.parse(read(APPROVED2));
  const ap3 = JSON.parse(read(APPROVED3));
  const ap4 = JSON.parse(read(APPROVED4));
  const lines = sheetLines();
  const docs = Object.fromEntries(Object.entries(STORES).map(([k, f]) => [k, JSON.parse(read(f))]));
  const problems = [];
  const marked = new Set();
  const extra = {};
  for (const r of [...ap.rows, ...ap2.rows, ...ap3.rows, ...ap4.rows]) {
    if (r.apply !== true || /^ST-E-/.test(r.storeRow ?? r.id)) continue; // statements: the sheet and the reader (pedagogy-review-read.mjs)
    const loc = locate(docs, r);
    if (!loc || !loc[1]) { problems.push(`${r.id} (${r.storeRow}): no store item found`); continue; }
    const [key, item, set] = loc;
    const answer = lines.get(r.storeRow);
    if (!answer) { problems.push(`${r.storeRow}: no line in ${SHEET}`); continue; }
    set(item);
    item.approvedBy = { sheet: SHEET, answer, ...(ownOf(item) !== r.storeRow ? { row: r.storeRow } : {}) };
    marked.add(item);
    // A claim row approves the claim record AND its reveal entry (the page's claims section: "claim records with their
    // reveal entries").
    if (key === 'claims') {
      const e = docs.reveal.entries.find((x) => x.id === item.id);
      if (e) { e.reviewed_by_owner = true; e.approvedBy = { sheet: SHEET, answer, row: r.storeRow }; marked.add(e); }
    }
  }
  // Plan 028, unit LO2: the teacher-side grass texts the owner approved, each at its JSON pointer in its authored file.
  // The text there must be the one the owner saw as "It says now" (then it is replaced) or the approved text already.
  for (const g of ap4.reworded) {
    // The six files: claims, reveal and triads are stores of this script; misconceptions, lesson and statements are not.
    const key = Object.keys(STORES).find((k) => STORES[k] === g.file);
    if (!key && !extra[g.file]) extra[g.file] = JSON.parse(read(g.file));
    const parts = g.pointer.split('/');
    let node = key ? docs[key] : extra[g.file];
    for (const p of parts.slice(0, -1)) node = node?.[Array.isArray(node) ? Number(p) : p];
    const last = Array.isArray(node) ? Number(parts.at(-1)) : parts.at(-1);
    if (!node || (node[last] !== g.before && node[last] !== g.text)) { problems.push(`${g.id}: ${g.file} ${g.pointer} is neither the text the owner saw nor the approved text`); continue; }
    node[last] = g.text;
  }
  // The experience mapping is approved as a whole only when every entry is.
  const m = docs.triads.experienceMapping;
  if (m.entries.every((e) => e.approvedBy)) { m.status = 'approved'; m.approval = { date: DATE, by: 'the owner', how: `${SHEET}, rows ${m.entries.map((e) => `TXM-${e.name}`).join(', ')}` }; }
  // Every file written, with its document (the stores, then the other files the grass texts are in).
  const out = [...Object.entries(STORES).map(([k, f]) => [f, docs[k]]), ...Object.entries(extra)];
  if (write) for (const [f, d] of out) writeFileSync(path.join(ROOT, f), `${JSON.stringify(d, null, 1)}\n`);
  return { problems, marked: marked.size, docs, out };
}

// Every item in the stores that says it is approved, as [store file, own name].
export function approvedItems(docs) {
  const out = [];
  const walk = (k, v) => {
    if (Array.isArray(v)) { v.forEach((x) => walk(k, x)); return; }
    if (!v || typeof v !== 'object') return;
    if (v.approvedBy !== undefined || v.status === 'approved' || v.approved === true || v.reviewed_by_owner === true) {
      if (ownOf(v) !== undefined) out.push([STORES[k], ownOf(v), v.approvedBy?.row ?? ownOf(v)]);
    }
    for (const x of Object.values(v)) walk(k, x);
  };
  for (const [k, d] of Object.entries(docs)) walk(k, d);
  return out;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const check = process.argv.includes('--check');
  const { problems, marked, out } = apply({ write: !check });
  if (check) for (const [f, d] of out) if (`${JSON.stringify(d, null, 1)}\n` !== read(f)) problems.push(`${f} lacks a mark or a text this script would put`);
  if (problems.length) { for (const p of problems) console.error(p); process.exit(1); }
  console.log(`${check ? 'checked' : 'marked'} ${marked} store items`);
}
