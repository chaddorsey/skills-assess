#!/usr/bin/env node
// Plan 028, unit AP: the set of Evolution Readiness ("evo") rows the owner approved on 2026-12-10, built by script from
// the owner's record, never by hand, and compared with the stores as unit AP found them.
//
//   node scripts/er-028-approved-set.mjs          writes docs/completion/028-AP-approved.json
//   node scripts/er-028-approved-set.mjs --check  exits 1 unless that file is what this script writes
//
// Inputs (all committed):
//  - docs/pedagogy/review/answers-2026-12-10-evo/responses.json: the owner's 161 answers (`answers`).
//  - docs/pedagogy/review/evo-out-of-draft-2026-12-10/items.json and extra-sections.json: every row as the owner saw it
//    (text, section, flag); extra-sections.json `addFlags` adds flags to some items.json rows and is applied first.
//  - The page's own rule for a row's answer (page/template.html `effective`): the row's own `choice` if set; else, if
//    the row has no flag and no `choices` and its section's document `section--<id>` is `approve-unflagged`, approve
//    (inherited); else no answer.
//  - The owner's chat rulings quoted in docs/plans/2026-12-10-028-feat-evolution-readiness-parity-plan.md sections 8a,
//    8b and 8e (the real curriculum's questions; ST-E-038 and ST-E-040 in unit RC's short/medium/tall wordings).
//  - The stores AS UNIT AP FOUND THEM: read with `git show <BASE>:<path>` (BASE = er-028 at 84d38e37, the end of unit
//    SQ), so the comparison is the same on every run, before and after unit AP edits the stores.
//
// Output: { base, rows: [{ id, section, how, seen, text, flag?, current: { state, text?, note? } }], notApproved: [...],
// superseded: [...] }. `seen` is the text the owner saw; `text` is the text the owner approved (the edit, or `seen`).
// `current.state`: "identical" (byte-identical today), "identical-after-rename" (identical once the page-id mapping of
// docs/sims/evolution-readiness/PAGE-IDS.json is applied to `seen`), "differs" (with today's text), "gone" (no such row
// today), "not-comparable" (no store text; `note` says what was checked instead).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BASE = '84d38e37';
// The commit the owner's page (items.json) was built from (APPLY.md: main at 9d9d44df).
export const SEEN_AT = '9d9d44df';
export const OUT = 'docs/completion/028-AP-approved.json';
const REVIEW = 'docs/pedagogy/review/evo-out-of-draft-2026-12-10';
const A = 'docs/pedagogy/store/authored';

const disk = (f) => JSON.parse(readFileSync(path.join(ROOT, f), 'utf8'));
const atBase = (f) => JSON.parse(execFileSync('git', ['show', `${BASE}:${f}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }));
const bytesAtBase = (f) => execFileSync('git', ['show', `${BASE}:${f}`], { cwd: ROOT, maxBuffer: 64 << 20 });
const sha1 = (b) => createHash('sha1').update(b).digest('hex');

// ---- the page-id rename (PAGE-IDS.json `mapping`, one simultaneous pass; a dropped page is not a pure rename) ----
const PAGE_IDS = atBase('docs/sims/evolution-readiness/PAGE-IDS.json');
const ID_RE = /\ba\d+p\d+\b/g;
export function renamePages(text) {
  let pure = true;
  const out = text.replace(ID_RE, (m) => {
    if (Object.hasOwn(PAGE_IDS.mapping, m)) return PAGE_IDS.mapping[m];
    if (Object.hasOwn(PAGE_IDS.dropped, m)) pure = false;
    return m;
  });
  return { text: out, pure };
}

// ---- the owner's record ----
export function ownerRows() {
  const items = disk(`${REVIEW}/items.json`);
  const extra = disk(`${REVIEW}/extra-sections.json`);
  const answers = disk('docs/pedagogy/review/answers-2026-12-10-evo/responses.json').answers;
  const sections = [...extra.first, ...items.sections, ...extra.sections];
  const rows = [];
  for (const s of sections) {
    const sec = answers[`section--${s.id}`]?.choice ?? null;
    for (const r of s.rows) {
      const flag = r.flag ?? extra.addFlags?.[r.id] ?? null;
      const own = answers[r.id] ?? null;
      let choice = null, how = null;
      if (own) { choice = own.choice; how = `own answer: ${own.choice}`; }
      else if (!flag && !r.choices && sec === 'approve-unflagged') { choice = 'approve'; how = 'inherited: section approve-unflagged'; }
      rows.push({ id: r.id, section: s.id, seen: r.text, flag, choices: r.choices ?? null, choice, how, edit: own?.edit ?? null, note: own?.note ?? null });
    }
  }
  return { rows, answers };
}

// Rows whose owner's "edit" is an instruction, not a wording: the row is not approved by it.
const INSTRUCTION = /^Curriculum resources found/;
// Decision and plan rows: answers that steer the work; they approve no store row.
const isDecision = (r) => r.section === 'plan' || r.section === 'decisions' || r.section === 'downloads' || r.section === 'real' || r.section === 'sequence';

// ---- today's text of a row (the stores at BASE), section by section, as build-items.mjs derived it ----
function currentTexts() {
  const st = atBase(`${A}/statements-evo.json`).statements;
  const q = atBase(`${A}/questions-evo.json`);
  const qv = atBase(`${A}/question-variables-evo.json`);
  const claims = atBase(`${A}/claims-evo.json`);
  const deps = atBase(`${A}/dependencies-evo.json`);
  const gaps = atBase(`${A}/gaps-evo.json`);
  const triads = atBase(`${A}/triads-evo.json`);
  const w = atBase(`${A}/scaffold-wording-evo.json`);
  const af = atBase(`${A}/affordances-evo.json`);
  const lesson = atBase(`${A}/lesson-evolution-readiness.json`);
  const mcs = atBase(`${A}/misconceptions-evo.json`);
  const ke = atBase(`${A}/knowledge-edges-evo.json`);
  const textOf = Object.fromEntries(st.map((s) => [s.id, s.text]));
  const m = new Map();
  for (const s of st) m.set(s.id, s.text);
  for (const v of qv.variables) m.set(`QV-${v.variable}`, `Chip "${v.variable}" is named when a question contains: ${v.stems.join(', ')}`);
  m.set('CQ-E-open', `Open pages ${q.open.pages.join(', ')}: no fixed question; the student writes a question (the default) or chooses one of the four above.`);
  for (const c of claims.claims) m.set(`CL-${c.id}`, `${c.relation.plain} (${c.trueInModel ? 'TRUE' : 'FALSE'} in the model)`);
  for (const a of claims.about) m.set(`CL-${a.id}`, `${a.id} is about ${a.about}, not a claim: no claim record, no reveal entry.`);
  for (const e of deps.experiences) m.set(e.id, `Experience ${e.id}: ${e.plain}`);
  for (const e of deps.edges) m.set(e.id, `${e.from} comes after ${e.to} (${e.strength}).`);
  deps.notPushedDown.forEach((n, i) => m.set(`DE-E-ND${i + 1}`, `Learning-point edge "${n.lpEdge}" is not carried down to claims.`));
  for (const g of gaps.gaps) m.set(g.id, `${g.missing}`);
  const posText = (p) => { const id = p.statement ?? p.proposal; const words = textOf[id] ?? (triads.proposals.find((x) => x.id === id)?.words ?? ''); return `${p.stance}: ${id} "${words}"`; };
  for (const t of triads.triads) m.set(t.id, t.positions.map(posText).join(' | '));
  for (const x of triads.signWordings) m.set(x.id, x.words);
  for (const p of triads.proposals) m.set(p.id, p.words);
  for (const e of triads.experienceMapping.entries) m.set(`TXM-${e.name}`, e.targets ? `Triad experience "${e.name}" is ${e.targets.join(', ')}.` : `Triad experience "${e.name}" has no counterpart yet.`);
  for (const list of [w.rows, w.prove, w.starters, w.questionWords, w.context]) for (const r of list) m.set(r.id, r.text);
  for (const a of af.affordances) m.set(`AF-${a.id}`, `${a.name}: ${a.noTour ? 'no tour' : `tour ${a.options.find((o) => o.id === a.bestGuess)?.what ?? ''}`}`);
  for (const t of af.pageTours) m.set(`TOUR-${t.page}`, `Page tour on ${t.page}: ${t.plain}`);
  for (const g of af.general) m.set(g.row, g.question);
  for (const p of lesson.learning_points) m.set(p.id, p.text);
  for (const n of mcs.nodes) m.set(n.id, n.text);
  const keTriples = new Set(ke.edges.map((e) => `${e.from} ${e.type} ${e.to}`));
  return { m, keTriples, lesson, w };
}

// The pictures the owner approved (row PIC-<slide>: the still or stills and the alt text): the sha1 of each image the
// page showed, and today's slide that carries the alt row under `oldRowId`.
function pictureCheck(row, w) {
  const items = disk(`${REVIEW}/extra-sections.json`).sections.find((s) => s.id === 'pictures').rows.find((r) => r.id === row.id);
  const seenShas = items.images.map((u) => sha1(Buffer.from(u.split(',')[1], 'base64')));
  const oldAlt = `W-CX-${row.id.replace(/^PIC-/, '').replace(/-v2$/, '')}-alt`;
  const carried = w.context.find((r) => r.oldRowId === oldAlt);
  if (!carried) return { state: 'gone', note: `no row today carries oldRowId ${oldAlt}` };
  const slide = w.contextDecks.flatMap((d) => d.slides).find((s) => s.alt === carried.id);
  const files = slide?.picture?.images ?? [];
  const nowShas = files.map((f) => sha1(bytesAtBase(`apps/activity/public${f}`)));
  const samePicture = nowShas.length === seenShas.length && nowShas.every((s, i) => s === seenShas[i]);
  const sameText = carried.text === row.seen;
  return {
    state: sameText && samePicture ? 'identical' : 'differs',
    text: carried.text,
    row: carried.id,
    note: `alt row ${carried.id} (oldRowId ${oldAlt}) on slide ${slide?.id ?? '?'}; picture ${files.join(' + ')} ${samePicture ? 'is byte-identical to' : 'DIFFERS from'} the still the owner saw (sha1 ${seenShas.map((s) => s.slice(0, 10)).join(', ')})`,
  };
}

// Rows the owner approved on the page that a later ruling of the owner's replaced (plan 028 section 8a).
const SUPERSEDED = {
  'CQ-E-i1': 'withdrawn by the owner\'s ruling of plan 028 section 8a point 2 (the ten real questions CQ-E-a1 … a10 replace the four investigations\' questions); unit SQ removed the row',
  'CQ-E-i2': 'as CQ-E-i1', 'CQ-E-i3': 'as CQ-E-i1', 'CQ-E-i4': 'as CQ-E-i1',
  'CQ-E-open': 'plan 028 section 8a point 2: CQ-E-open stays only if activity 10 has no discovery question of its own; it has one (CQ-E-a10). The open pages keep write/choose; the row\'s text ("one of the four above") no longer describes them',
  'D-opening-know': 'plan 028 section 8a point 5: the real unit\'s wonder questions replace the approved know and wonder questions (unit SQ part 3)',
  'D-opening-wonder': 'as D-opening-know',
  'GL-none': 'unit AP\'s brief, step 5: glosses are not approved by this unit (the real curriculum\'s glosses, unit RC, replace this section, plan 028 section 8a point 6)',
};
// The real curriculum's questions (plan 028 sections 8a, 8b): approved by the owner's chat rulings, not on the page.
const RULED = [
  ...['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10'].map((a) => ({ id: `CQ-E-${a}`, section: 'questions', how: 'the owner\'s chat rulings: plan 028 section 8a point 2 (the real discovery questions are the central questions) and section 8b (the student forms of a1 to a5: "The five sentences as posed by your suggestions are good."; a4 the full real question)' })),
];
// Statement wordings set by the owner's Concord-precedence ruling instead of the page's answer (plan 028 8a, 8e).
export const RULED_STATEMENTS = {
  'ST-E-038': { text: 'In the model, a short grass plant changes into tall grass when the water in the ground changes.', why: 'plan 028 section 8a point 3 and section 8e ("ST-E-038 and ST-E-040 take unit RC\'s short/medium/tall wordings"); docs/completion/028-RC.md section D' },
  'ST-E-040': { text: 'When the water comes back, short and medium grass grow below the dam again.', why: 'as ST-E-038' },
};

export function build() {
  const { rows } = ownerRows();
  const { m, keTriples, lesson, w } = currentTexts();
  const out = [], notApproved = [], superseded = [];
  for (const r of rows) {
    if (r.choice === null) { if (!isDecision(r)) notApproved.push({ id: r.id, section: r.section, why: r.flag ? 'flagged, and no answer of its own' : 'no answer' }); continue; }
    if (SUPERSEDED[r.id]) { superseded.push({ id: r.id, section: r.section, how: r.how, seen: r.seen, why: SUPERSEDED[r.id] }); continue; }
    if (isDecision(r)) continue;
    if (r.choice === 'reject') { notApproved.push({ id: r.id, section: r.section, why: `rejected by the owner (${r.how})` }); continue; }
    if (r.choice === 'edit' && INSTRUCTION.test(r.edit ?? '')) { notApproved.push({ id: r.id, section: r.section, why: `the owner's edit is an instruction, not a wording: "${r.edit}"`, seen: r.seen }); continue; }
    const ruled = RULED_STATEMENTS[r.id];
    const entry = { id: r.id, section: r.section, how: ruled ? `${r.how}; wording set by the owner's Concord-precedence ruling (${ruled.why})` : r.how, seen: r.seen, text: ruled ? ruled.text : (r.choice === 'edit' ? r.edit : r.seen) };
    if (r.flag) entry.flag = r.flag;
    // today's text
    let current;
    if (r.section === 'pictures') current = pictureCheck(r, w);
    else if (/^KE-E-\d+$/.test(r.id)) {
      const triple = r.seen;
      current = keTriples.has(triple) ? { state: 'identical', note: 'the same edge (from, type, to) is in knowledge-edges-evo.json; KE-E ids are positions and are not stable' } : { state: 'gone', note: 'no edge with these ends and type today' };
    } else if (r.id === 'LESSON-pages') {
      // The row's words name only the count; what it approved is the page entries, as they stood when the owner saw
      // them (main at 9d9d44df, the commit items.json was built from). Compared after the page-id rename.
      const now = `Accept the lesson file's ${Object.keys(lesson.pages).length} page entries (each page's inquiry type and reason, learning points and background).`;
      const then = JSON.parse(execFileSync('git', ['show', `${SEEN_AT}:${A}/lesson-evolution-readiness.json`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 })).pages;
      const renamed = JSON.parse(renamePages(JSON.stringify(then)).text);
      const same = (k) => JSON.stringify(renamed[k]) === JSON.stringify(lesson.pages[k]);
      const changed = Object.keys(lesson.pages).filter((k) => !same(k));
      current = changed.length === 0 && now === r.seen ? { state: 'identical', text: now } : { state: 'differs', text: now, note: `the words are the same but ${changed.length} of the ${Object.keys(lesson.pages).length} page entries differ from what the owner approved (rebuilt by unit RC on the real pages, swapped in by unit SQ part 4): ${changed.join(', ')}` };
    } else if (r.id === 'CL-map-paths') current = { state: 'not-comparable', note: 'derived: the generated EVO_CLAIM_MAP and EVO_CLAIM_PATHS follow the claim, reveal, dependency and triad rows' };
    else if (r.section === 'situations') current = { state: 'not-comparable', note: 'no store text: apps/activity/src/curricula/evolution-readiness/situations.ts (R-er-card in ER_SITUATION_ROWS; ER_SCAFFOLD_DEFAULTS = FLOOD_SCAFFOLD_DEFAULTS), checked by reading the code' };
    else if (r.id.startsWith('CXD-')) current = { state: 'gone', note: 'unit SQ replaced the five decks with ten real decks (er-a1 … er-a10)' };
    else if (r.id.startsWith('TOUR-')) {
      const old = r.id.slice(5);
      if (Object.hasOwn(PAGE_IDS.dropped, old)) current = { state: 'gone', note: `old page ${old} was dropped (PAGE-IDS.json dropped: its records re-homed to ${PAGE_IDS.dropped[old]})` };
      else {
        const neu = PAGE_IDS.mapping[old];
        const now = m.get(`TOUR-${neu}`);
        const ren = renamePages(r.seen);
        current = now === undefined ? { state: 'gone' } : now === r.seen ? { state: 'identical', text: now } : (ren.pure && ren.text === now) ? { state: 'identical-after-rename', text: now, row: `TOUR-${neu}` } : { state: 'differs', text: now, row: `TOUR-${neu}` };
      }
    } else {
      const now = m.get(r.id);
      if (now === undefined) current = { state: 'gone' };
      else if (now === r.seen) current = { state: 'identical', text: now };
      else if (r.choice === 'edit' && now === r.edit) current = { state: 'identical', text: now, note: 'today\'s text is the owner\'s edit' };
      else { const ren = renamePages(r.seen); current = ren.pure && ren.text === now ? { state: 'identical-after-rename', text: now } : { state: 'differs', text: now }; }
    }
    entry.current = current;
    out.push(entry);
  }
  const qs = atBase(`${A}/questions-evo.json`).questions;
  for (const x of RULED) {
    const q = qs.find((y) => y.id === x.id);
    out.push({ ...x, seen: null, text: q?.text ?? null, current: q ? { state: 'identical', text: q.text, note: `questions-evo.json as unit SQ wrote it: textBasis ${q.textBasis}, teacherText basis ${q.basis} (${q.locator})` } : { state: 'gone' } });
  }
  // PROP-E-R1 entered as statement ST-E-051 (the owner's DEC-prop-e-r1 yes and edit of PROP-E-R1; plan 028 section 8
  // point 7). The new statement carries the owner's wording.
  const prop = out.find((r) => r.id === 'PROP-E-R1');
  if (prop) out.push({ id: 'ST-E-051', section: 'statements', how: 'entered from row PROP-E-R1 (own answer: edit) by row DEC-prop-e-r1 (own answer: yes)', seen: null, text: prop.text, current: { state: 'not-comparable', note: 'a new statement; unit AP enters it' } });
  for (const r of out) Object.assign(r, applyOf(r));
  return { base: BASE, seenAt: SEEN_AT, generatedBy: 'scripts/er-028-approved-set.mjs', rows: out, notApproved, superseded };
}

// Whether unit AP applies an approved row, and the store row that carries the mark. Rows whose text is today's (or
// today's after the page-id rename) are applied, with the exceptions below; every other row stays draft or proposed.
const NOT_APPLIED = {
  'SW-E-036': 'the owner edited its statement ST-E-036 ("In this model, each rabbit eats only the grass that matches its size."); this sign wording restates the OLD wording, so its meaning is no longer its statement\'s (the row\'s own flag: "If edited, sign wording SW-E-036 must follow")',
  'R-er-card': null, 'R-er-parameters': null, // applied as a record only; see applyOf
  'CL-ST-E-021': 'the owner\'s edit (reveal-evo.json ST-E-021: comparison "runs", minimumRuns 2, one run with the mountains raised slowly and one fast) cannot be entered as data: an Evolution Readiness "runs" comparison must vary a setting of ER_SETTING_IDS (scripts/pedagogy-reveal.mjs checkEvoReveal: "compares runs and varies nothing"), and no setting records how fast the mountains rose (`mountain-height` is the last height chosen; apps/activity/src/sims/evolution-readiness/facts/settings.ts). Entering it needs a new reader (a "how fast the mountains rose" setting), which is new work for the owner to order; the record and its reveal entry stay proposed',
};
function applyOf(r) {
  if (Object.hasOwn(NOT_APPLIED, r.id) && NOT_APPLIED[r.id]) return { apply: false, why: NOT_APPLIED[r.id] };
  if (/^KE-E-\d+$/.test(r.id)) return { apply: false, why: 'knowledge edges carry no row id to mark (KE-E-nn are positions in the list, and the list was re-derived by unit SQ part 4); several join learning points unit RC rebuilt (C5, C6, C9, C11, C14, R1), so what an edge means is not what the owner approved' };
  if (/^LP-E-/.test(r.id)) return r.current.state === 'identical' ? { apply: false, why: 'the owner\'s ruling (plan 028 section 8a point 6) replaced the learning points with the real curriculum\'s; unit AP approves only points whose text is verbatim from the real big ideas (basis verbatim), and this point\'s basis is not verbatim (unit RC\'s rebuild: paraphrase or ours)' } : { apply: false, why: `text differs from what the owner approved (${r.current.state})` };
  if (r.section === 'situations') return { apply: 'record', storeRow: r.id, why: 'applied as a record only (the sheet and the header of situations.ts): the situations member also holds unit SI\'s six nudge rows, which the owner has not seen, so the member stays in drafts' };
  if (/^MC-E-/.test(r.id) && (r.current.state === 'identical' || r.current.state === 'identical-after-rename')) return { apply: 'record', storeRow: r.id, why: 'a record only: scripts/pedagogy-graphs.mjs copies every misconception node whole into the shared generated store docs/pedagogy/store/misconceptions.json, so a mark on the node would change that shared file; no runtime code reads a misconception\'s status' };
  if (r.id === 'DE-E-ND1') return { apply: 'record', storeRow: r.id, why: 'a record only: dependencies-evo.json `notPushedDown` items carry no id and are checked whole against the derivation (scripts/pedagogy-dependencies.mjs checkEvoDependencies), so no mark can be put on the item' };
  if (r.id === 'CL-map-paths') return { apply: 'record', storeRow: r.id, why: 'the generated map and paths follow the rows; recorded in the sheet and the generated headers' };
  const s = r.current.state;
  if (s === 'identical' || s === 'identical-after-rename' || (s === 'not-comparable' && r.id === 'ST-E-051')) {
    const storeRow = r.current.row ?? r.id;
    return { apply: true, storeRow };
  }
  if (s === 'gone') return { apply: false, why: r.current.note ?? 'no such row today' };
  return { apply: false, why: `today's text differs from what the owner approved${r.current.note ? ` (${r.current.note})` : ''}` };
}

// The record sheet (plan 023 D3, the owner's DEC-record-sheet yes): one line `- row <id>: …` per store row unit AP
// marks approved, which is what scripts/pedagogy-scaffold-wording.mjs `evoOwnerApproval` reads. Rows not applied are
// listed WITHOUT the "row <id>:" form, so no mark can cite them.
export const SHEET = 'docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md';
export function sheet(b, b2 = null, b3 = null, b4 = null) {
  const { answers } = ownerRows();
  const L = [];
  // Plan 028, unit AP2: a store row answered in both rounds has one line, in the round-2 part (was: round 1 only).
  const again = new Set((b2?.rows ?? []).filter((r) => r.apply !== false).map((r) => r.storeRow));
  L.push('# Evolution Readiness: the owner\'s approvals of 2026-12-10, as unit AP of plan 028 applied them', '');
  L.push('GENERATED by `node scripts/er-028-approved-set.mjs` from the owner\'s record; do not edit by hand. Recorded by unit AP of plan 028 (Claude Opus 5.5) on 2026-12-10.', '');
  L.push('**The owner\'s record.** `docs/pedagogy/review/answers-2026-12-10-evo/responses.json` (all 161 answers, read by the orchestrator from the owner\'s review page after 23:56 UTC on 2026-12-10); the rows as the owner saw them in `docs/pedagogy/review/evo-out-of-draft-2026-12-10/items.json` and `extra-sections.json`. A section document `approve-unflagged` approves every row of that section with no flag, no choices and no answer of its own (marked "(approved with the section)").', '');
  L.push('**The owner in chat (2026-12-10), quoted in `docs/plans/2026-12-10-028-feat-evolution-readiness-parity-plan.md`:** "Approved the rest of the sign-off document. The documents and curriculum from the Concord site take precedence; in any cases where they augment or clarify, use the responses from that HTML page." (section 8); "Go with the overall curriculum\'s resources over my suggestions." (section 8a); "The five sentences as posed by your suggestions are good." (section 8b); "Do what\'s best -- your judgment on whatever works so we get finished most efficiently." (section 8e).', '');
  L.push('**The decisions that allow this sheet and the guard edits:** row DEC-record-sheet: yes; row DEC-guards: yes; row DEC-drafts-guards: yes; row DEC-prop-e-r1: yes; row DEC-sign-wordings: yes; row DEC-state-layer: no — note: "I think a reader is being or has been built -- compute these." (unit CR built the readers, `docs/completion/028-CR.md`).', '');
  L.push('## Decisions (no store row carries these)', '');
  for (const [id, a] of Object.entries(answers)) if (/^(DEC|D)-/.test(id)) L.push(`- ${id}: ${a.choice}${a.note ? ` — note: "${a.note}"` : ''}`);
  L.push('', '## Rows marked approved (one line per store row; the form `evoOwnerApproval` reads)', '');
  for (const r of b.rows) {
    if (r.apply === false) continue;
    if (again.has(r.storeRow)) { L.push(`- ${r.storeRow}: approved in round 1 (${r.how}); its line is in the round-2 part below`); continue; }
    const ans = answers[r.id];
    // PROP-E-R1's words are statement ST-E-051's: the triad file may not copy a statement's words (pedagogy-triads.mjs),
    // and its mark quotes this line, so the line names the statement instead of quoting them.
    const how = r.how.startsWith('inherited') ? 'approve (approved with the section)' : r.id === 'PROP-E-R1' ? 'edit (the owner\'s words, entered as statement ST-E-051: see row ST-E-051)' : ans ? `${ans.choice}${ans.edit ? `, "${ans.edit}"` : ''}` : r.how;
    // The owner's page row by its old page id is written "for provisional <id>" (scripts/er-028-rename-pages.mjs skips
    // an id after the word "provisional"; the marks quote these lines into evo stores it checks).
    const pageRow = /^TOUR-/.test(r.id) ? `TOUR for provisional ${r.id.slice(5)}` : r.id;
    const page = r.storeRow && r.storeRow !== r.id ? ` — the owner's page row ${pageRow}, ${r.current.state === 'identical-after-rename' ? 'page id renamed (PAGE-IDS.json)' : r.section === 'pictures' ? 'picture and alt text carried unchanged to this row by unit SQ (oldRowId)' : 'same item'}` : '';
    const ruled = RULED_STATEMENTS[r.id] ? ` — approved; wording set by the owner's Concord-precedence ruling of 2026-12-10, shown to the owner on the next review page: "${r.text}"` : '';
    const rec = r.apply === 'record' ? ' — a record only (no store field)' : '';
    L.push(`- row ${r.storeRow}: ${how}${ruled}${page}${rec} (2026-12-10)`);
  }
  L.push('', '## Approved by the owner, NOT applied by unit AP (each stays draft or proposed; the reason is in `docs/completion/028-AP-approved.json`)', '');
  for (const r of b.rows) if (r.apply === false) L.push(`- ${r.id} (${r.section}): ${r.why}`);
  L.push('', '## Rejected or not approved', '');
  for (const r of b.notApproved) L.push(`- ${r.id} (${r.section}): ${r.why}`);
  L.push('', '## Approved on the page, then replaced by a ruling of the owner', '');
  for (const r of b.superseded) L.push(`- ${r.id} (${r.section}): ${r.why}`);
  if (b2) L.push(...sheet2Lines(b2));
  // Plan 028, unit AP2-approve (named edit; was both rounds): round 3, the owner's chat approval of 2026-12-11.
  if (b3) L.push(...sheet3Lines(b3));
  // Plan 028, unit LO2 (named edit; was three rounds): round 4, the owner's answers on unit LO's rows of 2026-12-11.
  if (b4) L.push(...sheet4Lines(b4));
  return `${L.join('\n')}\n`;
}

// Plan 028, unit AP: fill the owner's statement sheet (docs/pedagogy/review/evo-statements.md, generated blank by plan
// 023 and never regenerated over) from the approved set: the Date line, and per row the decision (`approve`, or `edit`
// with the owner's words or the ruling's), and the reviewer (the owner, as the flood sheet names him). Run once with
// --fill-statements; it refuses a sheet that is already filled.
export const EVO_SHEET = 'docs/pedagogy/review/evo-statements.md';
export const REVIEWER = 'Chad Dorsey';
export function fillStatements(b, text) {
  if (!/^Date: *$/m.test(text)) throw new Error(`${EVO_SHEET}: the Date line is already filled`);
  const by = new Map(b.rows.filter((r) => /^ST-E-\d{3}$/.test(r.id)).map((r) => [r.id, r]));
  let n = 0;
  const out = text.replace(/^Date: *$/m, 'Date: 2026-12-10').split('\n').map((line) => {
    const m = /^\| (ST-E-\d{3}) \|/.exec(line);
    if (!m) return line;
    const r = by.get(m[1]);
    if (!r || r.apply !== true) throw new Error(`${m[1]}: in the sheet but not applied by unit AP`);
    if (!line.endsWith('|  |  |  |')) throw new Error(`${m[1]}: the decision cells are not blank`);
    const edit = r.text !== r.seen;
    n++;
    return `${line.slice(0, -'|  |  |  |'.length)}| ${edit ? 'edit' : 'approve'} | ${edit ? r.text.replace(/\|/g, '\\|') : ''} | ${REVIEWER} |`;
  });
  return { text: out.join('\n'), n };
}


// ==== Plan 028, unit AP2: the owner's ROUND-2 answers (2026-12-10 about 23:45 EST) ================================
// Inputs (committed by unit AP2):
//  - docs/pedagogy/review/answers-2026-12-10-evo-round-2/responses.json: the owner's 109 round-2 answers.
//  - docs/pedagogy/review/evo-round-2-2026-12-10/extra-sections.json: the 270 rows as the owner saw them (`first`, the
//    four decision sections, and `sections`); the same page rule (template.html `effective`): the row's own choice,
//    else approve when the row has no flag and no choices and its section's document is `approve-unflagged`.
//  - The owner's chat rulings after reading round 2, quoted in plan 028 section 8i (RULED2 below).
//  - The stores AS UNIT AP2 FOUND THEM: `git show <BASE2>:<path>` (BASE2 = er-028 at c7f7f461, the head unit AP2 started
//    from; the stores are unchanged by the merge of main that AP2 made first), so the output is the same before and
//    after AP2 edits the stores.
// A row is applied only when its store text at BASE2 is byte-identical to the text the owner saw (or is the owner's
// own edit); a picture only when each image the owner saw is byte-identical (sha1) to today's file on its slide.
// Output: docs/completion/028-AP2-approved.json, one entry per STORE ROW (a resource card is several rows).
export const BASE2 = 'c7f7f461';
export const OUT2 = 'docs/completion/028-AP2-approved.json';
const REVIEW2 = 'docs/pedagogy/review/evo-round-2-2026-12-10';
const ANSWERS2 = 'docs/pedagogy/review/answers-2026-12-10-evo-round-2/responses.json';
const atBase2 = (f) => JSON.parse(execFileSync('git', ['show', `${BASE2}:${f}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }));
const bytesAtBase2 = (f) => execFileSync('git', ['show', `${BASE2}:${f}`], { cwd: ROOT, maxBuffer: 64 << 20 });
const PLAN = 'docs/plans/2026-12-10-028-feat-evolution-readiness-parity-plan.md';

// The four decision sections and the flood intro-triad rows: answers that steer work; they approve no evo store row.
const DECISION_SECTIONS2 = new Set(['calls', 'open', 'dashboard', 'intro-triads']);
// The words a student sees for the three grass kinds, read from the model (unit AP2): the bar charts of the grass page
// a7p3 (grass-variation: title "Grass", axis "Grass types") and of both dam pages a8p4 and a8p6 (dam-plants-rabbits,
// dam-plants-rabbits-reverse: axis "Organisms") label the three kinds "Small", "Medium", "Big"
// (upstream/evolution-readiness/interactives/models/grass-variation.coffee and dam-plants-rabbits-reverse.coffee
// `addRows [["Small", …], ["Medium", …], ["Big", …]]`; the built bundle apps/activity/public/sim/evolution-readiness/
// models/*.js the same; our redrawn charts.js prints the model's own row labels; committed stills
// apps/activity/public/context/evolution-readiness/i4-2.jpg (a8p4) and a7-3.jpg (a7p3) show them).
export const LEGEND_038 = 'In the model, a small grass plant changes into big grass when the water in the ground changes.';
// The owner's chat rulings after round 2 (plan 028 section 8i, verbatim there).
export const RULED2 = {
  'W-CX-a4-3-s2': { choice: 'approve', why: `the owner in chat after round 2 (${PLAN} section 8i, point 2): "That was a slip." (the rejection of W-CX-a4-3-s2, noted "Find an image", was a slip)` },
  'OPQ-know': { choice: 'approve', why: `the owner in chat after round 2 (${PLAN} section 8i): "the third answer box should not happen if it changes a shared convention; make this whatever is shared across all." So the opening keeps the shared two boxes, the first holding the first real question (O-opening-slots "three" withdrawn)` },
  'AP-ST-E-038': { choice: 'approve', text: LEGEND_038, why: `the owner in chat after round 2 (${PLAN} section 8i, point 3, on ST-E-038's short/tall words against the charts' Small/Medium/Big): "Make it match the legend/provided text to avoid confusion." The words are the model's chart labels (LEGEND_038 in scripts/er-028-approved-set.mjs), as the owner's own edit of ST-E-040 uses them ("small and medium grass")` },
};
const PICTURE_RULING = `the owner rejected each "(no picture)" row with the note "Find an image", and in chat (${PLAN} section 8i, point 4, of slide a3-1): "Find an image for that one too." Read (sections 8h, 8i): no slide stays text-only. Fourteen of these slides show the stills of section stills-2 (approved); slide a3-1 shows the open photo unit AP2 placed, the one file the owner approved (plan 028 section 8i), with a DRAFT alt row`;
// card:passed-down's edit is the row's `suggested` first line ("the first line could read the suggested words", the
// row's own flag): it replaces line 1 (W5-evo-passed-down-1); the title and line 2 are approved as they are.
const CARD_EDIT_ROW = { 'card:passed-down': 'W5-evo-passed-down-1' };
// Rows approved as a record only (no store field to mark), each with why.
const RECORD2 = {
  'CLIP-evo-opening': 'the clip is code and media (packages/contracts/src/opening.ts EVO_OPENING, apps/activity/public/opening/), no store row; recorded here',
  'OPQ-know': 'the opening\'s questions are contracts code (EVO_OPENING), no store row; recorded here',
  'OPQ-wonder': 'as OPQ-know',
  'W-paused': 'a literal of apps/activity/src/features/saved-runs.ts (SAVED_RUNS_WORDS.paused), no store row; recorded here',
  'AP-a10p8-ordered': 'a structure call already built by unit AP (the page table); recorded here',
  'AP-LESSON-pages': 'a record only, as round 1\'s misconception nodes: scripts/pedagogy-lesson.mjs copies the authored lesson whole into the shared generated docs/pedagogy/store/lesson.json, and no student-facing member reads a page entry\'s or a learning point\'s approval',
};
const isPicture2 = (id) => /^a\d+-\d+-picture$/.test(id);

export function ownerRows2() {
  const extra = disk(`${REVIEW2}/extra-sections.json`);
  const answers = disk(ANSWERS2).answers;
  const rows = [];
  for (const s of [...extra.first, ...extra.sections]) {
    const sec = answers[`section--${s.id}`]?.choice ?? null;
    for (const r of s.rows) {
      const own = answers[r.id] ?? null;
      let choice = null, how = null;
      if (own && own.choice) { choice = own.choice; how = `own answer: ${own.choice}`; }
      else if (!own && !r.flag && !r.choices && sec === 'approve-unflagged') { choice = 'approve'; how = 'inherited: section approve-unflagged'; }
      const images = (r.images ?? []).map((u) => sha1(Buffer.from(u.split(',')[1], 'base64')));
      rows.push({ id: r.id, section: s.id, seen: r.text, flag: r.flag ?? null, choices: r.choices ?? null, choice, how, edit: own?.edit ?? null, note: own?.note ?? null, suggested: r.suggested ?? null, images });
    }
  }
  return { rows, answers };
}

function stores2() {
  const w = atBase2(`${A}/scaffold-wording-evo.json`);
  const wording = new Map([...w.rows, ...w.prove, ...w.starters, ...w.questionWords, ...w.context].map((r) => [r.id, r]));
  const slides = w.contextDecks.flatMap((d) => d.slides);
  return {
    w, wording, slides,
    questions: new Map(atBase2(`${A}/questions-evo.json`).questions.map((q) => [q.id, q])),
    glosses: new Map(atBase2(`${A}/glosses-evo.proposed-2026-12-10.json`).glosses.map((g) => [g.id, g])),
    lesson: atBase2(`${A}/lesson-evolution-readiness.json`),
    statements: new Map(atBase2('docs/pedagogy/store/approved-statements-evo.json').rows.map((r) => [r.id, r.decision === 'edit' ? r.new_wording : r.original])),
    claims: atBase2(`${A}/claims-evo.json`),
    triads: atBase2(`${A}/triads-evo.json`),
    gaps: atBase2(`${A}/gaps-evo.json`),
    mcs: atBase2(`${A}/misconceptions-evo.json`),
  };
}

// The picture on the slide whose alt row is `altId`: sha1 of each file today, against what the owner saw.
function pictureState2(st, altId, seenShas) {
  const slide = st.slides.find((x) => x.alt === altId);
  if (!slide || !slide.picture) return { same: false, note: `no slide carries alt row ${altId} with a picture` };
  const files = slide.picture.images;
  const now = files.map((f) => sha1(bytesAtBase2(`apps/activity/public${f}`)));
  const same = now.length === seenShas.length && now.every((x, i) => x === seenShas[i]);
  return { same, note: `slide ${slide.id}: ${files.join(' + ')} ${same ? 'byte-identical to' : 'DIFFERS from'} the picture the owner saw (sha1 ${seenShas.map((x) => x.slice(0, 10)).join(', ')})` };
}

// One owner row -> the store rows it reaches: [{ storeRow, store, seen, now, text, record? }].
function targets2(r, st) {
  const id = r.id;
  const one = (store, storeRow, now, extra = {}) => [{ storeRow, store, seen: r.seen, now, ...extra }];
  if (/^CQ-E-a\d+$/.test(id)) return one('questions', id, st.questions.get(id)?.text);
  if (/^(W-CX-|W17-|W-CQ-)/.test(id)) return one('wording', id, st.wording.get(id)?.text, r.images.length ? { picture: pictureState2(st, id, r.images) } : {});
  if (/^PIC2-/.test(id)) { const alt = `W-CX-${id.slice(5)}-alt`; return one('wording', alt, st.wording.get(alt)?.text, { picture: pictureState2(st, alt, r.images) }); }
  if (/^card:/.test(id)) {
    const name = id.slice(5);
    const parts = st.w.rows.filter((q) => q.id.startsWith(`W5-evo-${name}-`));
    const title = parts.find((q) => q.id.endsWith('-title'));
    const lines = parts.filter((q) => q !== title);
    const whole = `${title.text}. ${lines.map((q) => q.text).join(' ')}`;
    return parts.map((q) => ({ storeRow: q.id, store: 'wording', seen: q.text, now: q.text, whole, wholeSame: whole === r.seen }));
  }
  if (id === 'note:about-model') {
    const parts = st.w.rows.filter((q) => q.section === 'W6');
    const whole = `${parts[0].text} ${parts.slice(1).map((q) => q.text).join(' ')}`;
    return parts.map((q) => ({ storeRow: q.id, store: 'wording', seen: q.text, now: q.text, whole, wholeSame: whole === r.seen }));
  }
  if (/^gloss:/.test(id)) { const g = `GL-E-${id.slice(6)}`; return one('glosses', g, st.glosses.get(g)?.text); }
  const ap = id.startsWith('AP-') ? id.slice(3) : null;
  if (ap && /^ST-E-\d{3}$/.test(ap)) return one('statements', ap, st.statements.get(ap));
  if (ap && /^CL-ST-E-/.test(ap)) { const c = st.claims.claims.find((x) => x.id === ap.slice(3)); return one('claims', ap, c ? `${c.relation.plain} (${c.trueInModel ? 'TRUE' : 'FALSE'} in the model)` : undefined); }
  if (ap && /^TR-E-/.test(ap)) { const t = st.triads.triads.find((x) => x.id === ap); return one('triads', ap, t ? t.positions.map((p) => `${p.stance}: ${p.statement ?? p.proposal}`).join(' | ') : undefined); }
  if (ap && /^GAP-E-/.test(ap)) return one('gaps', ap, st.gaps.gaps.find((g) => g.id === ap)?.missing);
  if (ap && /^MC-E-/.test(ap)) return one('misconceptions', ap, st.mcs.nodes.find((n) => n.id === ap)?.text, { record: 'a record only, as round 1\'s misconception nodes: scripts/pedagogy-graphs.mjs copies each node whole into the shared generated docs/pedagogy/store/misconceptions.json, and no runtime code reads a node\'s status' });
  const lp = ap && /^LP-E-/.test(ap) ? ap : /^LP-E-/.test(id) ? id : null;
  if (lp) {
    const now = st.lesson.learning_points.find((x) => x.id === lp)?.text ?? st.lesson.dropped?.find((x) => x.id === lp)?.text;
    return one('lesson', lp, now, { record: st.lesson.dropped?.some((x) => x.id === lp) ? 'a record only: the owner approved the DROP of this point (it is in the lesson file\'s `dropped` list)' : RECORD2['AP-LESSON-pages'] });
  }
  if (RECORD2[id]) return one('record', ap ?? id, r.seen, { record: RECORD2[id] });
  return null;
}

export function build2() {
  const { rows } = ownerRows2();
  const st = stores2();
  const out = [], notApproved = [], decisions = [], handedOff = [];
  for (const r of rows) {
    if (DECISION_SECTIONS2.has(r.section)) { decisions.push({ id: r.id, section: r.section, choice: r.choice, note: r.note }); continue; }
    if (r.section === 'intro-triads-flood') { handedOff.push({ id: r.id, section: r.section, choice: r.choice, note: r.note, why: 'flood\'s intro triads (plan 029, docs/plans/2026-12-10-030-intro-triads-investigation.md): not an Evolution Readiness store row; the flood intro-triad unit applies them' }); continue; }
    if (isPicture2(r.id)) { notApproved.push({ id: r.id, section: r.section, why: `rejected by the owner (${r.how}; note "${r.note}"): ${PICTURE_RULING}` }); continue; }
    const ruled = RULED2[r.id] ?? null;
    const choice = ruled?.choice ?? r.choice;
    if (choice === null) { notApproved.push({ id: r.id, section: r.section, why: r.flag ? 'flagged, and no answer of its own' : 'no answer' }); continue; }
    if (choice === 'reject') {
      const action = r.id === 'AP-SW-E-036' ? 'withdrawn: sign wording SW-E-036 removed from triads-evo.json; TR-E-22\'s ST-E-036 position reads the table (its card wording)' : r.id === 'AP-DE-E-15' ? 'dropped: dependency edge DE-E-15 (K-LP-E-C15 requires K-LP-E-C11 carried down) is no longer derived; dependencies-evo.json `ownerDropped`' : null;
      notApproved.push({ id: r.id, section: r.section, why: `rejected by the owner (${r.how})`, ...(action ? { action } : {}) });
      continue;
    }
    if (choice === 'keep' && r.section === 'photos') { out.push({ id: r.id, section: r.section, how: r.how, storeRow: r.id, seen: r.seen, text: r.seen, current: { state: 'not-comparable', note: 'a placement: the photo stays on its slide (028-SQ.md part 2); its alt row is in that deck\'s section' }, apply: 'record', why: 'a placement decision, recorded here' }); continue; }
    const how = ruled ? `${r.how ?? 'no choice'}; ${ruled.why}` : r.how;
    const ts = targets2(r, st);
    if (ts === null) { notApproved.push({ id: r.id, section: r.section, why: `approved (${how}) but no Evolution Readiness store row was found for it` }); continue; }
    for (const t of ts) {
      let text = t.seen;
      if (ruled?.text) text = ruled.text;
      else if (r.choice === 'edit') {
        if (CARD_EDIT_ROW[r.id]) { if (r.edit !== r.suggested) throw new Error(`${r.id}: the edit is not the row's suggested first line`); if (t.storeRow === CARD_EDIT_ROW[r.id]) text = r.edit; }
        else text = r.edit;
      }
      let state;
      if (t.now === undefined) state = 'gone';
      else if (t.wholeSame === false) state = 'differs';
      else if (t.now === t.seen || (r.choice === 'edit' && t.now === text)) state = 'identical';
      else state = 'differs';
      if (state === 'identical' && t.picture && !t.picture.same) state = 'differs';
      const current = { state, ...(t.now !== undefined ? { text: t.now } : {}), ...(t.picture ? { note: t.picture.note } : t.whole !== undefined ? { note: `the card as shown: ${t.wholeSame ? 'byte-identical to' : 'DIFFERS from'} the rows joined (title + ". " + lines)` } : {}) };
      const entry = { id: r.id, section: r.section, how, storeRow: t.storeRow, store: t.store, seen: t.seen, text, current };
      if (r.flag) entry.flag = r.flag;
      if (state !== 'identical') Object.assign(entry, { apply: false, why: state === 'gone' ? 'no such row today' : `today's text or picture differs from what the owner saw${current.note ? ` (${current.note})` : ''}` });
      else if (t.record) Object.assign(entry, { apply: 'record', why: t.record });
      else Object.assign(entry, { apply: true });
      out.push(entry);
    }
  }
  return { base: BASE2, generatedBy: 'scripts/er-028-approved-set.mjs (round 2)', rows: out, notApproved, decisions, handedOff };
}

// The round-2 part of the record sheet (one `- row <id>:` line per store row marked; the form evoOwnerApproval reads).
export function sheet2Lines(b2) {
  const { answers } = ownerRows2();
  const L = [];
  L.push('', '## Round 2 (the owner\'s answers read 2026-12-10 about 23:45 EST; applied by unit AP2 of plan 028, 2026-12-11)', '');
  L.push('**The owner\'s record.** `docs/pedagogy/review/answers-2026-12-10-evo-round-2/responses.json` (all 109 answers); the rows as the owner saw them in `docs/pedagogy/review/evo-round-2-2026-12-10/extra-sections.json`. A row is applied only when its store text (at er-028 `c7f7f461`) is byte-identical to what the owner saw, or is the owner\'s own edit. Where a row was answered in both rounds, its line is here.', '');
  L.push(`**The owner in chat after round 2 (${PLAN} section 8i), verbatim:** "Wait -- the third answer box should not happen if it changes a shared convention; make this whatever is shared across all. 1) Both if they can't be shown -- we want intro triads to be achievable. [...] 2) That was a slip. 3) Make it match the legend/provided text to avoid confusion. 4) Find an image for that one too."`, '');
  L.push('### Decisions (no store row carries these)', '');
  for (const d of b2.decisions) L.push(`- ${d.id}: ${d.choice ?? '(no choice)'}${d.note ? ` — note: "${d.note}"` : ''}`);
  for (const d of b2.handedOff) L.push(`- ${d.id}: ${d.choice ?? '(no choice)'}${d.note ? ` — note: "${d.note}"` : ''} (${d.why})`);
  L.push('', '### Rows marked approved in round 2 (one line per store row)', '');
  // A store row reached by two page rows (a learning point in "learning-points" and again in unit AP's section) has one
  // line, naming both page rows.
  const pageRows = new Map();
  for (const r of b2.rows) if (r.apply !== false) pageRows.set(r.storeRow, [...(pageRows.get(r.storeRow) ?? []), r.id]);
  const done = new Set();
  for (const r of b2.rows) {
    if (r.apply === false || done.has(r.storeRow)) continue;
    done.add(r.storeRow);
    const also = pageRows.get(r.storeRow).filter((x) => x !== r.id);
    const ans = answers[r.id];
    const how = RULED2[r.id] ? `approve — ${RULED2[r.id].why}` : r.how?.startsWith('inherited') ? 'approve (approved with the section)' : ans?.choice === 'edit' ? (r.text === ans.edit ? `edit, "${ans.edit}"` : `approve (the owner edited another row of ${r.id}; this row's words are unchanged)`) : ans?.choice ?? r.how;
    const page = (r.storeRow !== r.id ? ` — the owner's page row ${r.id}` : '') + (also.length ? `; also page row ${also.join(', ')} (${also.map((x) => answers[x]?.choice ?? 'approve (approved with the section)').join(', ')})` : '');
    const words = r.text !== r.seen && RULED2[r.id]?.text ? ` — the words now: "${r.text}"` : '';
    const rec = r.apply === 'record' ? ' — a record only (no store field)' : '';
    L.push(`- row ${r.storeRow}: ${how}${page}${words}${rec} (round 2, 2026-12-11)`);
  }
  L.push('', '### Round 2: approved by the owner, NOT applied (each stays draft; the reason is in `docs/completion/028-AP2-approved.json`)', '');
  const na = b2.rows.filter((r) => r.apply === false);
  if (!na.length) L.push('None.');
  for (const r of na) L.push(`- ${r.storeRow} (page row ${r.id}): ${r.why}`);
  L.push('', '### Round 2: rejected or not approved', '');
  for (const r of b2.notApproved) L.push(`- ${r.id} (${r.section}): ${r.why}${r.action ? `; ${r.action}` : ''}`);
  return L;
}

// Plan 028, unit AP2: round 2 re-sets the words of statements the owner answered again (ST-E-038 by the ruling of
// section 8i, ST-E-040 by the owner's edit): the sheet row's decision becomes `edit` with the round-2 words. Rows whose
// words do not change are left as they are. Idempotent.
export function refillStatements2(b2, text) {
  const by = new Map(b2.rows.filter((r) => r.store === 'statements' && r.apply === true).map((r) => [r.storeRow, r]));
  let n = 0;
  const out = text.split('\n').map((line) => {
    const m = /^\| (ST-E-\d{3}) \| (.*)$/.exec(line);
    if (!m || !by.has(m[1])) return line;
    const r = by.get(m[1]);
    const cells = line.split(' | ');
    // ... | decision | new wording | reviewer |
    const k = cells.length;
    const original = cells[1];
    const want = r.text === original ? ['approve', ''] : ['edit', r.text.replace(/\|/g, '\\|')];
    if (cells[k - 3] === want[0] && cells[k - 2] === want[1]) return line;
    cells[k - 3] = want[0]; cells[k - 2] = want[1];
    n++;
    return cells.join(' | ');
  });
  return { text: out.join('\n'), n };
}

// ---- Round 3: the owner's chat approval of 2026-12-11 (plan 028 section 11b) ----
// "I approve the alt text and page tours." (2026-12-11): the three rows of docs/completion/028-AP2-rows.json that unit AP2
// left as drafts: W-CX-a3-1-alt (the alt text of slide a3-1's photo) and the page tours TOUR-a3p2 and TOUR-a10p9. Each is
// approved exactly as written there. Output: docs/completion/028-AP3-approved.json (the same shape as the other two).
export const OUT3 = 'docs/completion/028-AP3-approved.json';
export const OWNER3_WORDS = 'I approve the alt text and page tours.';
export const OWNER3_DATE = '2026-12-11';
const ROWS3 = 'docs/completion/028-AP2-rows.json';
export function build3() {
  const seen = disk(ROWS3).sections.flatMap((s) => s.rows.map((r) => ({ ...r, section: s.id })));
  const w = disk(`${A}/scaffold-wording-evo.json`);
  const wording = new Map([...w.rows, ...w.prove, ...w.starters, ...w.questionWords, ...w.context].map((r) => [r.id, r]));
  const tours = new Map(disk(`${A}/affordances-evo.json`).pageTours.map((t) => [`TOUR-${t.page}`, t]));
  const out = [];
  for (const id of ['W-CX-a3-1-alt', 'TOUR-a3p2', 'TOUR-a10p9']) {
    const r = seen.find((x) => x.id === id);
    if (!r) throw new Error(`${ROWS3} has no row ${id}`);
    const how = `the owner in chat on ${OWNER3_DATE} (${PLAN} section 11b): "${OWNER3_WORDS}"`;
    if (id.startsWith('TOUR-')) {
      if (!tours.has(id)) throw new Error(`affordances-evo.json has no page tour for ${id}`);
      out.push({ id, section: r.section, how, storeRow: id, store: 'afford', seen: r.text, text: r.text, current: { state: 'not-comparable', note: `the tour itself (affordances-evo.json pageTours, page ${tours.get(id).page}, script ${tours.get(id).script}) is not changed; the row text above is the description the owner read` }, apply: true });
    } else {
      const now = wording.get(id)?.text;
      if (now !== r.text) throw new Error(`${id}: the store text differs from the row the owner approved`);
      out.push({ id, section: r.section, how, storeRow: id, store: 'wording', seen: r.text, text: r.text, current: { state: 'identical', text: now }, apply: true });
    }
  }
  return { base: 'main at ed55a5e9 (plan 028 section 11b)', generatedBy: 'scripts/er-028-approved-set.mjs (round 3)', rows: out };
}

// The round-3 part of the record sheet (one `- row <id>:` line per store row marked).
export function sheet3Lines(b3) {
  const L = [];
  L.push('', `## Round 3 (the owner in chat, ${OWNER3_DATE}; applied by the AP2-approve unit of plan 028, section 11b)`, '');
  L.push(`**The owner in chat (${PLAN} section 11b), verbatim:** "${OWNER3_WORDS}" The three rows are the ones of \`docs/completion/028-AP2-rows.json\` that unit AP2 left as drafts; each is approved as written there.`, '');
  for (const r of b3.rows) L.push(`- row ${r.storeRow}: approve — "${OWNER3_WORDS}" (${OWNER3_DATE}); the words${r.store === 'wording' ? ` are exactly: "${r.text}"` : ' of the tour row are as in 028-AP2-rows.json; the tour itself is unchanged'} (${OWNER3_DATE})`);
  return L;
}

// ---- Round 4: the owner's answers on the round-3 review page, unit LO's rows (plan 028 unit LO2) ----
// Inputs: docs/pedagogy/review/answers-2026-12-11-evo-round-3/responses.json (the owner's answers, read from the page's
// `answers` collection) and docs/pedagogy/review/evo-round-3-2026-12-11/extra-sections.json (every row as the owner saw
// it). The page's rule for a row's answer, as in rounds 1 and 2: the row's own `choice`; else, when the row has no flag,
// no `choices` and its section's document `section--<id>` is `approve-unflagged`, approve (inherited); else none.
// Output: docs/completion/028-LO2-approved.json:
//  - `rows`: the 50 framing rows (W-FR-E-*, sections lo-prompts-cards and lo-prompts-captions), each approved with the
//    words the owner saw, except W-FR-E-a5p4-card, whose words follow the owner's LO-typo-a5p4 = fix (the choice's label
//    quotes the corrected sentence; the "Your challenge:" lead the owner saw on the row is kept);
//  - `reworded`: the teacher-side grass texts of section lo-grass-words the owner approved (approve-unflagged), each with
//    its file, JSON pointer, the text before (the row's "It says now") and the approved text; the rows the owner answered
//    keep-as-it-is are in `kept`;
//  - `decisions`: the owner's answer to every other LO row (lo-prompts-calls, lo-mountain, LO-GW-note-student), with the
//    label of the chosen choice as the owner read it.
// The page's other rows (SB, DB1, BR3) belong to other units and are not read here.
export const OUT4 = 'docs/completion/028-LO2-approved.json';
export const ANSWERS4 = 'docs/pedagogy/review/answers-2026-12-11-evo-round-3/responses.json';
export const SEEN4 = 'docs/pedagogy/review/evo-round-3-2026-12-11/extra-sections.json';
export const DATE4 = '2026-12-11';
export const BASE4 = '6b586401';
const LO_SECTIONS4 = ['lo-prompts-calls', 'lo-prompts-cards', 'lo-prompts-captions', 'lo-mountain', 'lo-grass-words'];
const GRASS_CONTEXT4 = /^Teacher-side, not shown to a student\. (\S+), at (\S+) \(.*?\)\. It says now: "(.*)" (?:It restates|The grass|It records)/;
export function build4() {
  const answers = disk(ANSWERS4).answers;
  const sections = disk(SEEN4).sections.filter((s) => LO_SECTIONS4.includes(s.id));
  if (sections.length !== LO_SECTIONS4.length) throw new Error(`${SEEN4} lacks one of ${LO_SECTIONS4.join(', ')}`);
  const effective = (r, s) => {
    if (answers[r.id]) return { choice: answers[r.id].choice, how: `own answer: ${answers[r.id].choice}` };
    if (r.flag === undefined && r.choices === undefined && answers[`section--${s.id}`]?.choice === 'approve-unflagged') return { choice: 'approve', how: `section--${s.id} = approve-unflagged` };
    return null;
  };
  const labelOf = (r, choice) => (r.choices ?? []).find((c) => c.id === choice)?.label ?? choice;
  const decisions = [];
  for (const s of sections) {
    if (s.id === 'lo-prompts-cards' || s.id === 'lo-prompts-captions') continue;
    for (const r of s.rows) {
      if (s.id === 'lo-grass-words' && r.id !== 'LO-GW-note-student') continue; // `reworded` and `kept`, below
      const a = effective(r, s);
      if (!a) throw new Error(`${r.id}: no answer`);
      decisions.push({ id: r.id, section: s.id, answer: a.choice, meaning: labelOf(r, a.choice), seen: r.text });
    }
  }
  const decided = (id) => decisions.find((d) => d.id === id);
  // A "drop" or "repeat" answer would change the 50 rows in ways this script does not do: refused, not guessed at.
  const only = { 'LO-cards-skip': 'keep', 'LO-captions-play': 'keep-the-play-captions', 'LO-caption-a9p5': 'keep' };
  for (const [id, c] of Object.entries(only)) if (decided(id)?.answer !== c) throw new Error(`${id}: the answer is ${decided(id)?.answer}; this script applies only ${c}`);
  const typo = decided('LO-typo-a5p4');
  // The store as the owner's page was built from it (main at BASE4), so the set is the same before and after LO2 marks it.
  const w = JSON.parse(execFileSync('git', ['show', `${BASE4}:${A}/scaffold-wording-evo.json`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }));
  const framing = new Map((w.framing ?? []).map((r) => [r.id, r]));
  const rows = [];
  for (const s of sections.filter((x) => x.id === 'lo-prompts-cards' || x.id === 'lo-prompts-captions')) {
    for (const r of s.rows) {
      const a = effective(r, s);
      if (a?.choice !== 'approve') throw new Error(`${r.id}: the answer is ${a?.choice ?? 'none'}; only approve is applied here`);
      let text = r.text;
      let edit = null;
      if (r.id === 'W-FR-E-a5p4-card' && typo?.answer === 'fix') {
        const fixed = /"([^"]+)"/.exec(typo.meaning)?.[1];
        const lead = 'Your challenge: ';
        if (!fixed || !r.text.startsWith(lead)) throw new Error('W-FR-E-a5p4-card: the fix cannot be read from LO-typo-a5p4');
        text = `${lead}${fixed}`;
        edit = `with LO-typo-a5p4 = fix, "${fixed}" (the lead "Your challenge:" the owner saw is kept)`;
      }
      const now = framing.get(r.id)?.text;
      const how = `the owner on the round-3 review page, ${DATE4}: ${a.how}${edit ? `, ${edit}` : ''}`;
      const current = now === undefined ? { state: 'gone' } : now === r.text ? { state: 'identical', text: now } : { state: 'differs', text: now };
      rows.push({ id: r.id, section: s.id, how, storeRow: r.id, store: 'wording', seen: r.text, text, ...(r.flag ? { flag: r.flag } : {}), current, apply: true });
    }
  }
  const reworded = [];
  const kept = [];
  const gw = sections.find((x) => x.id === 'lo-grass-words');
  for (const r of gw.rows) {
    if (r.id === 'LO-GW-note-student') continue;
    const m = GRASS_CONTEXT4.exec(r.context);
    if (!m) throw new Error(`${r.id}: its context does not name a file, a place and the text now`);
    const a = effective(r, gw);
    const item = { id: r.id, file: m[1], pointer: m[2], before: m[3], text: r.text };
    if (a?.choice === 'approve') reworded.push({ ...item, how: `the owner on the round-3 review page, ${DATE4}: ${a.how}` });
    else if (a?.choice === 'keep-as-it-is') kept.push({ ...item, how: `the owner on the round-3 review page, ${DATE4}: ${a.how}` });
    else throw new Error(`${r.id}: the answer is ${a?.choice ?? 'none'}; only approve and keep-as-it-is are applied here`);
  }
  return { base: `main at ${BASE4} (plan 028 section 12, the round-3 review page)`, generatedBy: 'scripts/er-028-approved-set.mjs (round 4)', rows, reworded, kept, decisions };
}

// The round-4 part of the record sheet: one `- row <id>:` line per framing row marked; the grass texts and the
// decisions are listed without that form (they mark no store row).
export function sheet4Lines(b4) {
  const L = [];
  L.push('', `## Round 4 (the owner's answers on the round-3 review page, ${DATE4}: unit LO's rows, applied by plan 028 unit LO2)`, '');
  L.push(`**Source:** \`${ANSWERS4}\`; the rows as the owner saw them: \`${SEEN4}\`; the set: \`${OUT4}\`. A row's answer is its own, or its section's \`approve-unflagged\` for a row with no flag and no choices.`, '');
  for (const r of b4.rows) L.push(`- row ${r.storeRow}: approve — ${r.how.replace(/^the owner on the round-3 review page, [\d-]+: /, '')} (${DATE4}); the words are exactly: "${r.text}"`);
  L.push('', '### Teacher-side grass texts (section lo-grass-words; no store row is marked by these)', '');
  for (const r of b4.reworded) L.push(`- ${r.id} (${r.file}, ${r.pointer}): reworded — ${r.how.replace(/^the owner on the round-3 review page, [\d-]+: /, '')}; was "${r.before}"; now "${r.text}"`);
  for (const r of b4.kept) L.push(`- ${r.id} (${r.file}, ${r.pointer}): kept as it is — ${r.how.replace(/^the owner on the round-3 review page, [\d-]+: /, '')}; stays "${r.before}"`);
  L.push('', '### Decisions (no store row is marked by these)', '');
  for (const d of b4.decisions) L.push(`- ${d.id} (${d.section}): ${d.answer} — the owner's choice reads "${d.meaning}"`);
  return L;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const built = build();
  const text = `${JSON.stringify(built, null, 1)}\n`;
  // Plan 028, unit AP2: round 2 (028-AP2-approved.json) and the sheet of both rounds (was: round 1 only).
  const built2 = build2();
  const text2 = `${JSON.stringify(built2, null, 1)}\n`;
  // Plan 028, unit AP2-approve (named edit; was `sheet(built, built2)`): round 3 is the owner's chat approval of 2026-12-11.
  const built3 = build3();
  const text3 = `${JSON.stringify(built3, null, 1)}\n`;
  // Plan 028, unit LO2 (named edit; was `sheet(built, built2, built3)`): round 4, the owner's answers on unit LO's rows.
  const built4 = build4();
  const text4 = `${JSON.stringify(built4, null, 1)}\n`;
  const sheetText = sheet(built, built2, built3, built4);
  const file = path.join(ROOT, OUT);
  const file2 = path.join(ROOT, OUT2);
  const file3 = path.join(ROOT, OUT3);
  const file4 = path.join(ROOT, OUT4);
  const sheetFile = path.join(ROOT, SHEET);
  if (process.argv.includes('--fill-statements')) {
    const f = path.join(ROOT, EVO_SHEET);
    const { text: filled, n } = fillStatements(built, readFileSync(f, 'utf8'));
    writeFileSync(f, filled);
    console.log(`filled ${n} statement rows of ${EVO_SHEET}`);
    process.exit(0);
  }
  if (process.argv.includes('--refill-statements-2')) {
    const f = path.join(ROOT, EVO_SHEET);
    const { text: filled, n } = refillStatements2(built2, readFileSync(f, 'utf8'));
    writeFileSync(f, filled);
    console.log(`re-filled ${n} statement rows of ${EVO_SHEET} from round 2`);
    process.exit(0);
  }
  if (process.argv.includes('--check')) {
    let bad = 0;
    if (!existsSync(file) || readFileSync(file, 'utf8') !== text) { console.error(`${OUT} is not what scripts/er-028-approved-set.mjs writes`); bad++; }
    if (!existsSync(file2) || readFileSync(file2, 'utf8') !== text2) { console.error(`${OUT2} is not what scripts/er-028-approved-set.mjs writes`); bad++; }
    if (!existsSync(file3) || readFileSync(file3, 'utf8') !== text3) { console.error(`${OUT3} is not what scripts/er-028-approved-set.mjs writes`); bad++; }
    if (!existsSync(file4) || readFileSync(file4, 'utf8') !== text4) { console.error(`${OUT4} is not what scripts/er-028-approved-set.mjs writes`); bad++; }
    if (!existsSync(sheetFile) || readFileSync(sheetFile, 'utf8') !== sheetText) { console.error(`${SHEET} is not what scripts/er-028-approved-set.mjs writes`); bad++; }
    if (bad) process.exit(1);
    console.log(`${OUT}, ${OUT2}, ${OUT3}, ${OUT4} and ${SHEET} are current`);
  } else {
    writeFileSync(file, text);
    writeFileSync(file2, text2);
    writeFileSync(file3, text3);
    writeFileSync(file4, text4);
    writeFileSync(sheetFile, sheetText);
    for (const b of [JSON.parse(text), JSON.parse(text2)]) {
      const by = {};
      for (const r of b.rows) by[r.current.state] = (by[r.current.state] ?? 0) + 1;
      console.log(`${b.base}: ${b.rows.length} approved rows (applied ${b.rows.filter((r) => r.apply === true).length}, as a record ${b.rows.filter((r) => r.apply === 'record').length}, not applied ${b.rows.filter((r) => r.apply === false).length}) (${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(', ')}); not approved ${b.notApproved.length}`);
    }
    console.log(`wrote ${OUT}, ${OUT2}, ${OUT3}, ${OUT4} and ${SHEET}`);
  }
}
