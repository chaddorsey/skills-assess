#!/usr/bin/env node
// Plan 012, unit G2: the gap sheet of wildfire and flood. The gaps are authored data in
// docs/pedagogy/store/authored/gaps-wildfire.json and gaps-flood.json; this script checks them
// against the stores and writes the owner's review sheet for each.
//   node scripts/pedagogy-claim-gaps.mjs           write docs/pedagogy/review/gaps-wildfire.md and gaps-flood.md
//   node scripts/pedagogy-claim-gaps.mjs --check   print the check's errors and exit 1 if any
// `checkGaps` is also run by scripts/pedagogy-check.mjs (block "G2 gaps-…").
// (Not to be confused with scripts/pedagogy-gaps.mjs, plan 006's list of `needs` markers.)
//
// A gap file LISTS gaps; it holds no claim wording (plan 012 decisions D2 and D5). Each gap:
//   id            GAP-<W|F|C>-<two digits>, unique across both files
//   kind          one of KINDS below
//   missing       one or two plain sentences: what is missing
//   evidence      ids and counts the check re-derives from the stores:
//                   learningPoints, statements, nodes, cells (S1..S6 of this simulation),
//                   teacherGuidance (tg ids), g1Gaps (claim ids whose G1 `counterpart.gap` this
//                   carries), claimKind, scope, counts, search, and
//                   quotes: [{ ref, text }], each `text` found verbatim in what `ref` names
//                   (LP id: the learning point; ST id: the approved wording; tg id: the entry's
//                   quote or its `expects` answers; node id: the node text; S1..S6: the cell's example or note; `gap:<ST id>`:
//                   G1's gap text)
//   authoring     what authoring it would involve (never the wording itself)
//   wouldNeed     how many new statements it would need if the owner marked it `author`
//   recommendation { mark: author | leave out | later, why }
//   owner         null until the owner marks it; then author | leave out | later
//   closed        (optional; plan 012 G2b, 2026-12-03) { by: [approved statement ids], date, how }: the gap
//                 is closed by statements approved since it was listed. Its text and evidence stay as they
//                 were when it was listed (a record of what was missing); the check no longer compares its
//                 lists with the data, and instead checks that the data shows it closed (CLOSABLE below).
//   reopened      (optional; plan 012 G13b, 2026-12-03) { date, closedBefore: { by, date, how }, why }: a gap
//                 that was closed and is open again (the closing statement was withdrawn, or no longer closes
//                 it). closedBefore keeps the closing record as it was; the gap is open, so its lists are
//                 compared with the data again. Together with closed only when closed is dated after the
//                 reopening (plan 015 A2c, 2026-12-05: closed again, both records kept).
//
// Kind owner-directed (plan 015, unit A2b, 2026-12-05). A claim the flood module targets that the store lacks,
// found by plan 015's unit A1 (docs/analysis/flood-data/A1-questions-to-claims.md section 6, proposals C1 to
// C9) and directed by the owner to be integrated. It is not derived from the stores (no rule in the stores finds
// it), so the check instead requires: recommendation.mark `author`; wouldNeed at least 1; evidence.a1, the A1
// proposal id (C1 to C9), once per file; evidence.questions, one or more { id, page } whose id is a question of
// tools/flood-data/question-map.json (A1's machine-readable map) on that page; and evidence.pages, the
// simulation pages where it would be posed (each a page of this simulation in lesson.json; may be empty, and
// the note then says why). The wording is drafted on a review sheet for the owner, never in this file. It
// Closing it (plan 015 A2c, 2026-12-05, the unit that entered the approved statements): closed.by lists at least
// wouldNeed approved statements, and each is in the claims file, as a claim record or in its about list.
// Output bytes depend on the inputs only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';
import { SIMS as CLAIM_SIMS, loadContext as loadClaimsContext } from './pedagogy-claims.mjs';
import { FORBIDDEN } from './pedagogy-ct-evidence.mjs';
import { evoOwnerMarked } from './pedagogy-scaffold-wording.mjs'; // Plan 028 AP: the owner's mark (evo guards)

export const SIMS = {
  'wildfire-model': { ...CLAIM_SIMS['wildfire-model'], gaps: 'docs/pedagogy/store/authored/gaps-wildfire.json', gapSheet: 'docs/pedagogy/review/gaps-wildfire.md', letter: 'W' },
  'flooding-model': { ...CLAIM_SIMS['flooding-model'], gaps: 'docs/pedagogy/store/authored/gaps-flood.json', gapSheet: 'docs/pedagogy/review/gaps-flood.md', letter: 'F' },
};
export const MARKS = ['author', 'leave out', 'later'];
export const CLAIM_KINDS = ['effect', 'condition', 'interaction', 'mechanism', 'whole'];
export const WEAK_FITS = ['weak', 'none'];
// The words searched for the aspects of systems reasoning the sources never name (kind not-in-sources).
export const SYSTEMS_TERMS = { feedback: '\\bfeedback', 'stocks and flows': '\\bstocks?\\b', scale: '\\bscales?\\b', loop: '\\bloops?\\b' };
// Kinds, in sheet order: [kind, heading letter, plain name].
export const KINDS = [
  ['no-statement', 'a', 'A learning point with no approved statement'],
  ['rival-only', 'a', 'A learning point reached only through misconception statements'],
  ['false-only', 'b', 'A relationship that exists only as a false statement (G1 gap records)'],
  ['node-question', 'b', 'A statement whose node may not fit it (G1 review item 4)'],
  ['claim-kind', 'c', 'A claim kind with at most one true claim'],
  ['three-factors', 'c', 'Interactions among three or more factors'],
  ['over-time', 'c', 'Change over time'],
  ['model-limits', 'c', 'The model\'s limits'],
  ['not-in-sources', 'c', 'Aspects the sources never name'],
  ['about-group', 'd', 'The "about" statements (no claim kind)'],
  ['scope', 'e', 'Out of scope here, recorded'],
  ['owner-directed', 'f', 'A claim the module targets that the store lacks, which the owner directed be integrated (plan 015)'],
];
// A1's machine-readable map of the flood module's questions (plan 015, A1); read for owner-directed gaps only.
export const QUESTION_MAP = 'tools/flood-data/question-map.json';
const KIND_NAMES = Object.fromEntries(KINDS.map(([k, , n]) => [k, n]));
// G1's review, item 4 (docs/completion/012-G1.md): statements whose node is in question.
export const NODE_QUESTIONS = { 'wildfire-model': ['ST-W-027'], 'flooding-model': [] };
// The scope entries each file must hold (decision D8; plan 012 "What this plan does not do").
export const SCOPES = { 'wildfire-model': ['non-simulation-pages', 'connected-bio', 'connected-bio-claim-kinds'], 'flooding-model': ['non-simulation-pages'] };
// The kinds a gap may be closed in, and what the data must then show:
//  false-only: each G1 gap record it carries no longer has a counterpart.gap, and its counterpart
//              statements include one of the closing statements;
//  claim-kind: the kind is no longer one with at most one claim on a knowledge node, and a closing
//              statement is a knowledge claim of that kind;
//  over-time:  a closing statement is a knowledge claim carrying S4;
//  owner-directed (plan 015 A2c, 2026-12-05): at least wouldNeed closing statements, each a claim record or an
//              about entry of the claims file (so its approved wording has entered the store).
export const CLOSABLE = ['false-only', 'claim-kind', 'over-time', 'owner-directed'];

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');

export function loadContext(sim, readFile = readRoot) {
  const ctx = loadClaimsContext(sim, readFile);
  return {
    ...ctx, claims: JSON.parse(readFile(SIMS[sim].claims)), statements: JSON.parse(readFile('docs/pedagogy/store/statements.json')),
    // read only when a file has owner-directed gaps (plan 015, A2b)
    readQuestionMap: () => JSON.parse(readFile(QUESTION_MAP)),
  };
}

// A1's questions by answer id (managed_interactive_NNNNN), read once per context.
const questionCache = new WeakMap();
function questionsOf(ctx) {
  if (!questionCache.has(ctx)) questionCache.set(ctx, new Map(Object.values(ctx.readQuestionMap().questions).map((q) => [q.answer_question_id, q])));
  return questionCache.get(ctx);
}
const simPagesOf = (ctx) => new Set(ctx.lesson.pages.filter((p) => p.module === ctx.sim).map((p) => p.page));

// Everything the check compares an authored gap file with, derived from the stores.
export function derive(ctx) {
  const sim = ctx.sim;
  const lps = ctx.lesson.learning_points.filter((l) => l.module === sim);
  const simPages = new Set(ctx.lesson.pages.filter((p) => p.module === sim).map((p) => p.page));
  const approvedRows = ctx.approved.map((id) => ctx.table.get(id)).filter(Boolean);
  const competes = (from, to) => ctx.misconceptions.edges.some((e) => e.type === 'competes-with' && e.from === from && e.to === to);
  const coverage = {};
  for (const lp of lps) {
    const k = `K-${lp.id}`;
    coverage[lp.id] = {
      pages: ctx.lesson.pages.filter((p) => p.learning_points.includes(lp.id)).map((p) => p.page),
      direct: approvedRows.filter((r) => r.nodeId === k).map((r) => r.id),
      viaRival: approvedRows.filter((r) => r.nodeKind === 'misconception' && competes(r.nodeId, k)).map((r) => r.id),
    };
  }
  const noStatement = lps.filter((l) => !coverage[l.id].direct.length && !coverage[l.id].viaRival.length).map((l) => l.id);
  const rivalOnly = lps.filter((l) => !coverage[l.id].direct.length && coverage[l.id].viaRival.length).map((l) => l.id);
  const claims = ctx.claims.claims;
  const g1Gaps = Object.fromEntries(claims.filter((r) => r.counterpart?.gap).map((r) => [r.id, r.counterpart.gap]));
  const kinds = {};
  for (const k of CLAIM_KINDS) {
    const of = claims.filter((r) => r.claimKind === k);
    kinds[k] = { all: of.length, knowledge: of.filter((r) => r.nodeKind === 'knowledge').map((r) => r.id), trueInModel: of.filter((r) => r.trueInModel === true).map((r) => r.id) };
  }
  const lowKinds = CLAIM_KINDS.filter((k) => kinds[k].knowledge.length <= 1);
  const threeFactors = claims.filter((r) => r.claimKind === 'interaction' && (r.relation.causes || []).length >= 3).map((r) => r.id);
  const overTime = claims.filter((r) => (r.systems || []).some((s) => s.entry === 'S4')).map((r) => r.id);
  const modelLimits = ctx.claims.about.filter((a) => a.about === 'model-limits').map((a) => a.id);
  const cells = ctx.ctEvidence.sims?.[sim]?.matrix?.['systems-reasoning'] || {};
  const weakCells = Object.entries(cells).filter(([, c]) => WEAK_FITS.includes(c.fit)).map(([id]) => id);
  const words = [...approvedRows.map((r) => r.words), ...lps.map((l) => l.text)];
  const search = Object.fromEntries(Object.entries(SYSTEMS_TERMS).map(([t, re]) => [t, words.filter((w) => new RegExp(re, 'i').test(w)).length]));
  const tg = ctx.guidance.entries.filter((e) => e.module === sim);
  const off = tg.filter((e) => !simPages.has(e.page));
  const cbPages = new Set(ctx.lesson.pages.filter((p) => p.module === 'connected-bio-spaces').map((p) => p.page));
  const cbTg = ctx.guidance.entries.filter((e) => e.module === 'connected-bio-spaces');
  const ck = ctx.claimKinds;
  const scope = {
    'non-simulation-pages': { teacherGuidance: off.length, pages: new Set(off.map((e) => e.page)).size, teacherGuidanceOnSimulationPages: tg.length - off.length, simulationPages: simPages.size },
    'connected-bio': { teacherGuidance: cbTg.length, simulationPages: cbPages.size, learningPoints: ctx.lesson.learning_points.filter((l) => l.module === 'connected-bio-spaces').length },
    'connected-bio-claim-kinds': { classified: Object.keys(ck.classified || {}).filter((id) => id.startsWith('ST-C-')).length, unclassified: Object.keys(ck.unclassified || {}).filter((id) => id.startsWith('ST-C-')).length },
  };
  return { coverage, noStatement, rivalOnly, g1Gaps, kinds, lowKinds, threeFactors, overTime, modelLimits, cells, weakCells, search, about: ctx.claims.about.map((a) => a.id), scope };
}

function strings(x, out = []) {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) for (const y of x) strings(y, out);
  else if (x && typeof x === 'object') for (const v of Object.values(x)) strings(v, out);
  return out;
}
const same = (a, b) => JSON.stringify([...(a || [])].sort()) === JSON.stringify([...(b || [])].sort());

// What a quote's `ref` names, as text, or null.
function refText(ref, ctx, d) {
  if (/^LP-/.test(ref)) return ctx.lesson.learning_points.find((l) => l.id === ref)?.text ?? null;
  if (/^ST-/.test(ref)) return ctx.table.get(ref)?.words ?? ctx.statements.statements.find((s) => s.id === ref)?.text ?? null;
  if (/^tg:/.test(ref)) { const x = ctx.guidance.entries.find((e) => e.id === ref); return x ? [x.quote, ...Object.values(x.expects || {})].join('\n') : null; }
  if (/^(K|MC)-/.test(ref)) return [...ctx.knowledge.nodes, ...ctx.misconceptions.nodes].find((n) => n.id === ref)?.text ?? null;
  if (/^S[1-6]$/.test(ref)) { const c = d.cells[ref]; return c ? `${c.example ?? ''}\n${c.note ?? ''}` : null; }
  if (/^gap:/.test(ref)) return d.g1Gaps[ref.slice(4)] ?? null;
  return null;
}

// Every check of unit G2 on one simulation's gap file. Returns a list of errors.
export function checkGaps(doc, ctx) {
  const errs = [];
  const sim = ctx.sim, S = SIMS[sim];
  const e = (m) => errs.push(`G2 ${S.short}: ${m}`);
  const d = derive(ctx);
  if (doc.sim !== sim) e(`sim is "${doc.sim}", want "${sim}"`);
  const gaps = doc.gaps || [];
  const ids = new Map();
  for (const g of gaps) ids.set(g.id, (ids.get(g.id) || 0) + 1);
  for (const [id, n] of ids) if (n > 1) e(`${id} appears ${n} times`);
  const lpIds = new Set(ctx.lesson.learning_points.map((l) => l.id));
  const approved = new Set(ctx.approved);
  const nodeIds = new Set([...ctx.knowledge.nodes, ...ctx.misconceptions.nodes].map((n) => n.id));
  const tgIds = new Set(ctx.guidance.entries.map((x) => x.id));
  const one = (kind) => gaps.filter((g) => g.kind === kind);
  const open = (kind) => one(kind).filter((g) => !g.closed);
  const records = new Map(ctx.claims.claims.map((r) => [r.id, r]));

  for (const g of gaps) {
    const id = g.id || '(no id)';
    if (!/^GAP-[WFC]-\d{2}$/.test(id)) e(`${id}: id is not GAP-<W|F|C>-<two digits>`);
    if (!KIND_NAMES[g.kind]) e(`${id}: kind "${g.kind}" is not one of ${Object.keys(KIND_NAMES).join(', ')}`);
    if (!g.missing || !String(g.missing).trim()) e(`${id}: no "missing"`);
    if (!g.authoring || !String(g.authoring).trim()) e(`${id}: no "authoring"`);
    if (!Number.isInteger(g.wouldNeed) || g.wouldNeed < 0) e(`${id}: wouldNeed is not a whole number`);
    if (!MARKS.includes(g.recommendation?.mark) || !g.recommendation?.why) e(`${id}: recommendation is not { mark: ${MARKS.join(' | ')}, why }`);
    if (g.owner !== null && !MARKS.includes(g.owner)) e(`${id}: owner is "${g.owner}", not null or one of ${MARKS.join(', ')}`);
    const ev = g.evidence || {};
    for (const x of ev.learningPoints || []) if (!lpIds.has(x)) e(`${id}: learning point ${x} is not in lesson.json`);
    for (const x of ev.statements || []) if (!approved.has(x)) e(`${id}: ${x} is not an approved statement of this simulation`);
    for (const x of ev.nodes || []) if (!nodeIds.has(x)) e(`${id}: node ${x} is in neither knowledge.json nor misconceptions.json`);
    for (const x of ev.cells || []) if (!d.cells[x]) e(`${id}: cell ${x} is not a ${sim} systems-reasoning cell in ct-evidence.json`);
    for (const x of ev.teacherGuidance || []) if (!tgIds.has(x)) e(`${id}: ${x} is not in teacher-guidance.json`);
    if (!g.closed) for (const x of ev.g1Gaps || []) if (!(x in d.g1Gaps)) e(`${id}: ${x} has no G1 gap record (counterpart.gap) in ${S.claims}`);
    if (g.reopened) {
      const r = g.reopened, cb = r.closedBefore || {};
      if (g.closed && !(String(g.closed.date || '') > String(r.date || ''))) e(`${id}: both closed and reopened`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date || '')) e(`${id}: reopened with no date`);
      if (!r.why || !String(r.why).trim()) e(`${id}: reopened with no "why"`);
      if (!(cb.by || []).length || !/^\d{4}-\d{2}-\d{2}$/.test(cb.date || '') || !cb.how) e(`${id}: reopened without the closing record it replaces (closedBefore: { by, date, how })`);
    }
    if (g.closed) {
      const c = g.closed, by = c.by || [];
      if (!CLOSABLE.includes(g.kind)) e(`${id}: a gap of kind ${g.kind} cannot be closed (only ${CLOSABLE.join(', ')})`);
      if (!by.length) e(`${id}: closed by no statement`);
      for (const x of by) if (!approved.has(x)) e(`${id}: closed by ${x}, which is not an approved statement of this simulation`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(c.date || '')) e(`${id}: closed with no date`);
      if (!c.how || !String(c.how).trim()) e(`${id}: closed with no "how"`);
      const knowledgeOf = (k) => by.filter((x) => records.get(x)?.nodeKind === 'knowledge' && (!k || records.get(x).claimKind === k));
      if (g.kind === 'false-only') for (const x of ev.g1Gaps || []) {
        const r = records.get(x);
        if (!r) e(`${id}: ${x} is not a claim record of ${S.claims}`);
        else if (x in d.g1Gaps) e(`${id}: closed, but ${x} still has a G1 gap record (counterpart.gap)`);
        else if (!(r.counterpart?.statements || []).some((s) => by.includes(s.id))) e(`${id}: closed, but ${x}'s counterpart names none of ${by.join(', ')}`);
      }
      if (g.kind === 'claim-kind') {
        const k = ev.claimKind;
        if (d.lowKinds.includes(k)) e(`${id}: closed, but claim kind ${k} still has ${d.kinds[k].knowledge.length} claim(s) on a knowledge node`);
        if (!knowledgeOf(k).length) e(`${id}: closed, but none of ${by.join(', ')} is a ${k} claim on a knowledge node`);
      }
      if (g.kind === 'over-time' && !knowledgeOf().some((x) => d.overTime.includes(x))) e(`${id}: closed, but none of ${by.join(', ')} is a knowledge claim carrying S4`);
      if (g.kind === 'owner-directed') {
        const entered = new Set([...ctx.claims.claims, ...(ctx.claims.about || [])].map((r) => r.id));
        if (by.length < g.wouldNeed) e(`${id}: closed by ${by.length} statement(s), but it needs ${g.wouldNeed}`);
        for (const x of by) if (!entered.has(x)) e(`${id}: closed by ${x}, which is neither a claim record nor an about entry of ${S.claims}`);
      }
    }
    for (const q of ev.quotes || []) {
      if (g.closed && /^gap:/.test(q.ref)) continue;
      const t = refText(q.ref, ctx, d);
      if (t === null) e(`${id}: quote ref "${q.ref}" names nothing`);
      else if (!q.text || !t.includes(q.text)) e(`${id}: quote is not in ${q.ref}: "${q.text}"`);
    }
  }

  // a. learning points
  const lpKind = (kind, want) => {
    const seen = new Map();
    for (const g of one(kind)) {
      const lp = g.evidence?.learningPoints || [];
      if (lp.length !== 1) { e(`${g.id}: a ${kind} gap names exactly one learning point`); continue; }
      seen.set(lp[0], (seen.get(lp[0]) || 0) + 1);
      if (!want.includes(lp[0])) e(`${g.id}: ${lp[0]} is not a ${kind} learning point by the data`);
      if (kind === 'rival-only' && !same(g.evidence.statements, d.coverage[lp[0]]?.viaRival)) e(`${g.id}: statements ${(g.evidence.statements || []).join(', ')} differ from the misconception statements that reach ${lp[0]} (${(d.coverage[lp[0]]?.viaRival || []).join(', ')})`);
    }
    for (const lp of want) if ((seen.get(lp) || 0) !== 1) e(`${lp} is a ${kind} learning point by the data and appears ${seen.get(lp) || 0} times`);
  };
  lpKind('no-statement', d.noStatement);
  lpKind('rival-only', d.rivalOnly);

  // b. G1's gap records, each once; the node questions
  const carried = new Map();
  for (const g of gaps) if (!g.closed) for (const x of g.evidence?.g1Gaps || []) carried.set(x, (carried.get(x) || 0) + 1);
  for (const x of Object.keys(d.g1Gaps)) if ((carried.get(x) || 0) !== 1) e(`G1 gap record ${x} appears ${carried.get(x) || 0} times`);
  for (const g of gaps) if ((g.evidence?.g1Gaps || []).length && g.kind !== 'false-only') e(`${g.id}: carries G1 gap records but is of kind ${g.kind}`);
  for (const g of one('false-only')) if (!(g.evidence?.g1Gaps || []).length) e(`${g.id}: a false-only gap carries no G1 gap record`);
  for (const x of NODE_QUESTIONS[sim]) if (one('node-question').filter((g) => (g.evidence?.statements || []).includes(x)).length !== 1) e(`${x}: its node question (G1 review item 4) is not its own entry`);

  // c. systems reasoning
  const kindGaps = open('claim-kind');
  for (const k of d.lowKinds) if (kindGaps.filter((g) => g.evidence?.claimKind === k).length !== 1) e(`claim kind ${k} has ${d.kinds[k].knowledge.length} true claim(s) and does not appear exactly once`);
  for (const g of kindGaps) {
    const k = g.evidence?.claimKind;
    if (!d.lowKinds.includes(k)) { e(`${g.id}: claim kind ${k} has more than one true claim`); continue; }
    if (!same(g.evidence.statements, d.kinds[k].knowledge)) e(`${g.id}: statements differ from the ${k} claims on knowledge nodes (${d.kinds[k].knowledge.join(', ') || 'none'})`);
    const c = g.evidence.counts || {};
    if (c.claims !== d.kinds[k].all || c.knowledge !== d.kinds[k].knowledge.length || c.trueInModel !== d.kinds[k].trueInModel.length) e(`${g.id}: counts differ from the claim records (${k}: ${d.kinds[k].all} claims, ${d.kinds[k].knowledge.length} knowledge, ${d.kinds[k].trueInModel.length} true in the model)`);
  }
  const single = (kind, check) => { const gs = one(kind); if (gs.length !== 1) e(`${gs.length} gaps of kind ${kind}, want 1`); else check(gs[0]); };
  single('three-factors', (g) => { if (!same(g.evidence?.statements, d.threeFactors)) e(`${g.id}: statements differ from the interaction claims naming three or more variables (${d.threeFactors.join(', ') || 'none'})`); });
  single('over-time', (g) => { if (!g.closed && !same(g.evidence?.statements, d.overTime)) e(`${g.id}: statements differ from the claims carrying S4 (${d.overTime.join(', ') || 'none'})`); if (!(g.evidence?.cells || []).includes('S4')) e(`${g.id}: does not cite cell S4`); });
  single('model-limits', (g) => { if (!same(g.evidence?.statements, d.modelLimits)) e(`${g.id}: statements differ from the model-limits about statements (${d.modelLimits.join(', ') || 'none'})`); if (!(g.evidence?.cells || []).includes('S6')) e(`${g.id}: does not cite cell S6`); });
  single('not-in-sources', (g) => { if (JSON.stringify(g.evidence?.search) !== JSON.stringify(d.search)) e(`${g.id}: search ${JSON.stringify(g.evidence?.search)} differs from the data ${JSON.stringify(d.search)}`); });
  for (const c of d.weakCells) if (!gaps.some((g) => (g.evidence?.cells || []).includes(c))) e(`cell ${c} is rated ${d.cells[c].fit} and no gap cites it`);

  // d. the about statements, once, as a group
  single('about-group', (g) => { if (!same(g.evidence?.statements, d.about)) e(`${g.id}: statements differ from the about list in ${S.claims}`); if (g.wouldNeed !== 0) e(`${g.id}: the about group needs no new statement`); });

  // e. scope
  const scopes = one('scope');
  for (const s of SCOPES[sim]) if (scopes.filter((g) => g.evidence?.scope === s).length !== 1) e(`scope ${s} does not appear exactly once`);
  for (const g of scopes) {
    const want = d.scope[g.evidence?.scope];
    if (!want || !SCOPES[sim].includes(g.evidence.scope)) { e(`${g.id}: scope "${g.evidence?.scope}" is not one of ${SCOPES[sim].join(', ')}`); continue; }
    if (JSON.stringify(g.evidence.counts) !== JSON.stringify(want)) e(`${g.id}: counts ${JSON.stringify(g.evidence.counts)} differ from the data ${JSON.stringify(want)}`);
  }

  // f. owner-directed (plan 015, A2b): not derived; checked against A1's question map and the lesson's pages
  const directed = one('owner-directed');
  if (directed.length) {
    const qs = questionsOf(ctx);
    const a1Seen = new Map();
    for (const g of directed) {
      const ev = g.evidence || {};
      if (g.recommendation?.mark !== 'author') e(`${g.id}: an owner-directed gap is marked author (the owner directed it), not "${g.recommendation?.mark}"`);
      if (!(g.wouldNeed >= 1)) e(`${g.id}: an owner-directed gap needs at least one new statement`);
      if (!/^C[1-9]$/.test(ev.a1 || '')) e(`${g.id}: evidence.a1 is not an A1 proposal id (C1 to C9)`);
      else a1Seen.set(ev.a1, (a1Seen.get(ev.a1) || 0) + 1);
      if (!(ev.questions || []).length) e(`${g.id}: an owner-directed gap names no question of the module`);
      for (const q of ev.questions || []) {
        const x = qs.get(q.id);
        if (!x) e(`${g.id}: question ${q.id} is not in ${QUESTION_MAP}`);
        else if (x.page_id !== q.page) e(`${g.id}: question ${q.id} is on ${x.page_id}, not ${q.page}`);
      }
      if (!Array.isArray(ev.pages)) e(`${g.id}: evidence.pages is not a list`);
      for (const p of ev.pages || []) if (!simPagesOf(ctx).has(p)) e(`${g.id}: page ${p} is not a simulation page of ${sim} in lesson.json`);
      if (Array.isArray(ev.pages) && !ev.pages.length && !g.note) e(`${g.id}: no simulation page and no note saying why`);
    }
    for (const [a, n] of a1Seen) if (n > 1) e(`A1 proposal ${a} appears in ${n} owner-directed gaps`);
  }

  for (const s of strings(doc)) for (const w of FORBIDDEN) if (s.toLowerCase().includes(w)) e(`forbidden word "${w}" in "${s.slice(0, 80)}"`);
  return errs;
}

// ---- The review sheet -------------------------------------------------------------
const esc = (t) => String(t).replace(/\|/g, '\\|');

function renderEvidence(g, ctx, d) {
  const ev = g.evidence || {}, L = [];
  const lpText = new Map(ctx.lesson.learning_points.map((l) => [l.id, l.text]));
  const nodeText = new Map([...ctx.knowledge.nodes, ...ctx.misconceptions.nodes].map((n) => [n.id, n.text]));
  for (const lp of ev.learningPoints || []) {
    const c = d.coverage[lp];
    L.push(`  - ${lp}: "${lpText.get(lp)}"`);
    if (c) L.push(`    - Pages that list it: ${c.pages.join(', ') || 'none'}. Statements on its node: ${c.direct.join(', ') || 'none'}. Misconception statements that compete with its node: ${c.viaRival.join(', ') || 'none'}.`);
  }
  for (const id of ev.statements || []) {
    const r = ctx.table.get(id);
    L.push(`  - ${id} (${r.nodeId}, ${r.nodeKind}; pages ${r.pages.join(', ') || 'none'}): "${r.words}"`);
  }
  for (const n of ev.nodes || []) L.push(`  - Node ${n}: "${nodeText.get(n)}"`);
  for (const x of ev.g1Gaps || []) {
    const r = ctx.claims.claims.find((c) => c.id === x);
    const row = ctx.table.get(x);
    L.push(`  - G1 gap record ${x} (${r.claimKind}; in the model: ${r.trueInModel}; node ${r.node}): "${row.words}" ${x in d.g1Gaps ? `Gap: "${d.g1Gaps[x]}"` : `Gap closed: its counterpart is now ${(r.counterpart?.statements || []).map((s) => s.id).join(', ')}.`}`);
  }
  for (const c of ev.cells || []) L.push(`  - ct-evidence.json ${ctx.sim} ${c} (${ctx.ctEvidence.frameworks['systems-reasoning'].entries.find((x) => x.id === c)?.name}): fit **${d.cells[c].fit}**. Note: "${d.cells[c].note ?? ''}"`);
  for (const t of ev.teacherGuidance || []) { const x = ctx.guidance.entries.find((y) => y.id === t); L.push(`  - Teacher guidance ${t} (${x.page})`); }
  if (ev.claimKind) L.push(`  - Claim kind: ${ev.claimKind}`);
  if (ev.scope) L.push(`  - Scope: ${ev.scope}`);
  if (ev.counts) L.push(`  - Counts: ${Object.entries(ev.counts).map(([k, v]) => `${k} ${v}`).join('; ')}`);
  if (ev.search) L.push(`  - Approved statements and learning points of this simulation naming each term: ${Object.entries(ev.search).map(([k, v]) => `${k} ${v}`).join('; ')}`);
  for (const q of ev.quotes || []) L.push(`  - Quote, ${q.ref}: "${q.text}"`);
  if (ev.a1) L.push(`  - Plan 015 A1 proposal ${ev.a1} (docs/analysis/flood-data/A1-questions-to-claims.md section 6)`);
  if (ev.questions) {
    const qs = questionsOf(ctx);
    for (const q of ev.questions) {
      const x = qs.get(q.id);
      const where = x.placement?.relation === 'same-page' ? 'a Flood Explorer page' : 'no Flood Explorer on this page';
      L.push(`  - Question ${q.id.replace('managed_interactive_', '')} (activity ${x.activity}, ${q.page}, ${where}): "${x.prompt}"`);
    }
  }
  if (ev.pages) L.push(`  - Simulation pages where it would be posed: ${ev.pages.join(', ') || 'none'}`);
  return L;
}

export function renderSheet(doc, ctx) {
  const sim = ctx.sim, S = SIMS[sim];
  const d = derive(ctx);
  const gaps = doc.gaps;
  const L = [];
  L.push(`# ${S.name}: gap sheet for review (plan 012, unit G2)`);
  L.push('');
  L.push(`GENERATED by \`node scripts/pedagogy-claim-gaps.mjs\` from \`${S.gaps}\`, the claim records \`${S.claims}\`,`);
  L.push(`the approved statement table \`${S.table}\` and the stores in \`docs/pedagogy/store/\`. Do not edit: mark`);
  L.push(`the \`owner\` field of each gap in \`${S.gaps}\` (or answer in words) and regenerate.`);
  L.push('');
  L.push('**What this is.** What the approved statements of this simulation leave unsaid, one entry per gap (plan 012,');
  L.push('decision D2: the gap sheet comes first, and only what the owner marks `author` is authored). An entry says what is');
  L.push('missing, the evidence from the stores, and what authoring it would involve. No entry holds new statement wording, and');
  L.push('no claim is invented for a gap (decision D5). Where the owner marks `author`, the wording is drafted later and goes');
  L.push('through the same statement wording review as the approved tables; nothing is shown to a student before approval.');
  L.push('');
  L.push('**How to answer.** Each entry ends with `Owner: author | leave out | later`. Keep one of the three. Each entry also');
  L.push('has a line **Recommendation** (the drafting agent\'s, not a decision). To take every recommendation at once, say');
  L.push('"accept the recommendations", with any exceptions by gap id.');
  L.push('');
  // summary
  L.push('## Summary');
  L.push('');
  L.push('| Part | Kind | Gaps | Recommended author / leave out / later | New statements if all were authored | New statements if the recommendations are taken |');
  L.push('|---|---|---|---|---|---|');
  const tot = { n: 0, a: 0, l: 0, t: 0, all: 0, rec: 0 };
  for (const [kind, part, name] of KINDS) {
    const gs = gaps.filter((g) => g.kind === kind);
    if (!gs.length) continue;
    const m = (k) => gs.filter((g) => g.recommendation.mark === k).length;
    const all = gs.reduce((s, g) => s + g.wouldNeed, 0), rec = gs.filter((g) => g.recommendation.mark === 'author').reduce((s, g) => s + g.wouldNeed, 0);
    tot.n += gs.length; tot.a += m('author'); tot.l += m('leave out'); tot.t += m('later'); tot.all += all; tot.rec += rec;
    L.push(`| ${part} | ${name} | ${gs.length} | ${m('author')} / ${m('leave out')} / ${m('later')} | ${all} | ${rec} |`);
  }
  L.push(`| | **All** | **${tot.n}** | **${tot.a} / ${tot.l} / ${tot.t}** | **${tot.all}** | **${tot.rec}** |`);
  L.push('');
  L.push('**Recommendations at a glance:**');
  L.push('');
  L.push('| Gap | Kind | Recommendation | New statements if authored | Closed by |');
  L.push('|---|---|---|---|---|');
  for (const g of gaps) L.push(`| ${g.id} | ${g.kind} | ${g.recommendation.mark} | ${g.wouldNeed} | ${g.closed ? `${g.closed.by.join(', ')} (${g.closed.date})` : g.reopened ? `reopened ${g.reopened.date} (was ${g.reopened.closedBefore.by.join(', ')})` : ''} |`);
  L.push('');
  L.push('**How each kind is found in the data** (the check, `checkGaps`, re-derives every list and count):');
  L.push('');
  L.push(`- a. For each learning point of ${sim} in \`lesson.json\`: the approved statements whose node is \`K-<learning point>\``);
  L.push('  ("on its node"), and the approved misconception statements whose node has a `competes-with` edge to it in');
  L.push('  `misconceptions.json`. None of either: no statement. Only the second: reached only through misconception');
  L.push('  statements. Approved means a row of the simulation\'s approved table (the same list as unit G1).');
  L.push(`- b. Every claim record in \`${S.claims}\` with a \`counterpart.gap\` (unit G1's gap records), each carried once, as it stands.`);
  L.push('- c. From the claim records: each claim kind with at most one claim on a knowledge node (true as science; the count true in');
  L.push('  the model is shown beside it); interaction claims whose relation names three or more variables; claims whose systems');
  L.push(`  entries include S4; the "about" statements labelled \`model-limits\`; and the cells of \`ct-evidence.json\` (${sim},`);
  L.push(`  systems reasoning) rated ${WEAK_FITS.join(' or ')}. Feedback, stocks and flows, scale and loops: a word search of the`);
  L.push('  approved wording and the learning points.');
  L.push(`- d. The \`about\` list of \`${S.claims}\` (approved statements with no claim kind).`);
  L.push('- e. Teacher-guidance entries of this simulation whose page is not one of its simulation pages in `lesson.json`; Connected');
  L.push('  Bio\'s counts from the same stores and `claim-kinds.json`.');
  if (gaps.some((g) => g.kind === 'owner-directed')) {
    L.push('- f. Not derived from the stores: claims the module targets that the store lacks, found by plan 015\'s unit A1');
    L.push(`  and directed by the owner to be integrated. The check confirms each question against \`${QUESTION_MAP}\` and each`);
    L.push('  page against `lesson.json`. The drafted wording is on a separate review sheet, never here.');
  }
  L.push('');
  for (const [kind, part, name] of KINDS) {
    const gs = gaps.filter((g) => g.kind === kind);
    if (!gs.length) continue;
    L.push(`## ${part}. ${name}`);
    L.push('');
    for (const g of gs) {
      L.push(`### ${g.id} · ${g.kind}`);
      L.push('');
      L.push(`- **Missing:** ${g.missing}`);
      L.push('- **Evidence:**');
      L.push(...renderEvidence(g, ctx, d));
      if (g.note) L.push(`- **Note:** ${g.note}`);
      L.push(`- **Authoring it would involve:** ${g.authoring}`);
      L.push(`- **New statements if authored:** ${g.wouldNeed}`);
      L.push(`- **Recommendation: ${g.recommendation.mark}.** ${g.recommendation.why}`);
      // A gap closed again after it was reopened (plan 015 A2c) prints the reopening first, in date order.
      const closedLine = g.closed ? `- **Closed${g.reopened ? ' again' : ''} on ${g.closed.date} by ${g.closed.by.join(', ')}.** ${g.closed.how}` : null;
      if (closedLine && !g.reopened) L.push(closedLine);
      if (g.reopened) L.push(`- **Reopened on ${g.reopened.date}.** ${g.reopened.why} (It had been closed on ${g.reopened.closedBefore.date} by ${g.reopened.closedBefore.by.join(', ')}: ${g.reopened.closedBefore.how})`);
      if (closedLine && g.reopened) L.push(closedLine);
      L.push(`- Owner: ${g.owner ?? 'author | leave out | later'}`);
      L.push('');
    }
  }
  return L.join('\n');
}

// ---- Plan 023, unit EC5: Evolution Readiness (new; the code above is unchanged) ------------------------------------
// gaps-evo.json: what the claim records leave open, each gap derived from the data and checked against it:
// about-group (the about entries), no-claim (learning points with no claim record), model-limits (the claims flagged
// model-mechanism-differs, BG9), layer-2 (reveal entries that need the model's state, plan 023 D6).
export const EVO_GAPS = { sim: 'evolution-readiness', short: 'evo', name: 'Evolution Readiness', gaps: 'docs/pedagogy/store/authored/gaps-evo.json', claims: 'docs/pedagogy/store/authored/claims-evo.json', reveal: 'docs/pedagogy/store/authored/reveal-evo.json', gapSheet: 'docs/pedagogy/review/gaps-evo.md' };
export const EVO_GAP_KINDS = ['about-group', 'no-claim', 'model-limits', 'layer-2'];

export function loadEvoContext(readFile = readRoot) {
  const json = (f) => JSON.parse(readFile(f));
  return { claims: json(EVO_GAPS.claims), reveal: json(EVO_GAPS.reveal), lesson: json('docs/pedagogy/store/lesson.json') };
}

export function deriveEvo(ctx) {
  const claims = ctx.claims.claims;
  const lps = ctx.lesson.learning_points.filter((l) => l.module === 'evolution-readiness').map((l) => l.id);
  return {
    'about-group': { statements: ctx.claims.about.map((a) => a.id) },
    'no-claim': { learningPoints: lps.filter((lp) => !claims.some((c) => c.learningPoint === lp)) },
    'model-limits': { statements: claims.filter((c) => c.flags.includes('model-mechanism-differs')).map((c) => c.id) },
    'layer-2': { statements: ctx.reveal.entries.filter((x) => x.layer === 'state').map((x) => x.id) },
  };
}

export function checkEvoGaps(doc, ctx) {
  const errs = [];
  const e = (m) => errs.push(`G2 evo: ${m}`);
  if (doc.status !== 'PROPOSED') e(`status is ${JSON.stringify(doc.status)}, not PROPOSED`);
  if (doc.reviewed_by_owner !== false) e('reviewed_by_owner is not false');
  const d = deriveEvo(ctx);
  const gaps = doc.gaps ?? [];
  gaps.forEach((g, i) => {
    const want = `GAP-E-${String(i + 1).padStart(2, '0')}`;
    if (g.id !== want) e(`gap ${i + 1} id ${g.id} is not ${want}`);
    if (!EVO_GAP_KINDS.includes(g.kind)) e(`${g.id} kind ${g.kind} is not one of ${EVO_GAP_KINDS.join(', ')}`);
    else if (JSON.stringify(g.evidence) !== JSON.stringify(d[g.kind])) e(`${g.id} evidence ${JSON.stringify(g.evidence)} is not what the data gives (${JSON.stringify(d[g.kind])})`);
    if (!MARKS.includes(g.recommendation?.mark)) e(`${g.id} recommendation mark is not one of ${MARKS.join(', ')}`);
    // Plan 028, unit AP (the owner's DEC-guards yes): a gap the owner approved carries the mark and owner { answer,
    // mark } with the recommendation's mark ("approve means later", the page's section text). Old value: owner null.
    if (g.owner !== null && !(evoOwnerMarked(g) && g.owner?.answer === 'approve' && g.owner?.mark === g.recommendation?.mark)) e(`${g.id} owner is not null, nor the owner's approval of its recommendation with the mark (only the owner marks a gap)`);
    for (const k of ['missing', 'authoring']) if (typeof g[k] !== 'string' || !g[k].trim()) e(`${g.id} has no ${k}`);
  });
  for (const k of EVO_GAP_KINDS) {
    const n = gaps.filter((g) => g.kind === k).length;
    const has = Object.values(d[k])[0].length > 0;
    if (has && n !== 1) e(`kind ${k}: the data has some, and ${n} gaps name it (one)`);
    if (!has && n) e(`kind ${k}: the data has none, and a gap names it`);
  }
  for (const s of strings(doc)) for (const w of FORBIDDEN) if (s.toLowerCase().includes(w)) e(`forbidden word "${w}" in "${s.slice(0, 60)}"`);
  return errs;
}

export function renderEvoSheet(doc) {
  const L = [];
  L.push('# Evolution Readiness: what the claim records leave open (plan 023, unit EC5)');
  L.push('');
  L.push(`GENERATED by \`node scripts/pedagogy-claim-gaps.mjs\` from \`${EVO_GAPS.gaps}\`. Do not edit except the \`Owner:\` lines.`);
  L.push('');
  L.push('**PROPOSED, NOT APPROVED (plan 023 D3).** Each gap is derived from the stores; the recommendation is the drafting');
  L.push('agent\'s. Mark each: author | leave out | later.');
  L.push('');
  for (const g of doc.gaps) {
    L.push(`## ${g.id} (${g.kind})`);
    L.push('');
    L.push(g.missing);
    L.push('');
    L.push(`- Evidence: ${Object.entries(g.evidence).map(([k, v]) => `${k}: ${v.join(', ')}`).join('; ')}.`);
    L.push(`- Authoring: ${g.authoring}`);
    L.push(`- Recommendation: ${g.recommendation.mark}. ${g.recommendation.why}`);
    L.push('- Owner: author | leave out | later:');
    L.push('');
  }
  return L.join('\n');
}

export function run({ check = false, readFile = readRoot, write = true } = {}) {
  const errs = [], sheets = {};
  for (const sim of Object.keys(SIMS)) {
    const ctx = loadContext(sim, readFile);
    const doc = JSON.parse(readFile(SIMS[sim].gaps));
    errs.push(...checkGaps(doc, ctx));
    if (!check) {
      sheets[sim] = renderSheet(doc, ctx);
      for (const w of FORBIDDEN) if (sheets[sim].toLowerCase().includes(w)) errs.push(`G2 ${SIMS[sim].short}: forbidden word "${w}" in the generated sheet`);
    }
  }
  // Plan 023, unit EC5: Evolution Readiness's gaps and sheet.
  {
    const doc = JSON.parse(readFile(EVO_GAPS.gaps));
    errs.push(...checkEvoGaps(doc, loadEvoContext(readFile)));
    if (!check) {
      sheets[EVO_GAPS.sim] = renderEvoSheet(doc);
      for (const w of FORBIDDEN) if (sheets[EVO_GAPS.sim].toLowerCase().includes(w)) errs.push(`G2 evo: forbidden word "${w}" in the generated sheet`);
    }
  }
  if (check || errs.length) return { errs, sheets };
  if (write) for (const [sim, md] of Object.entries(sheets)) {
    const out = path.join(ROOT, sim === EVO_GAPS.sim ? EVO_GAPS.gapSheet : SIMS[sim].gapSheet);
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, md);
  }
  return { errs, sheets };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--derive')) {
    for (const sim of Object.keys(SIMS)) console.log(sim, JSON.stringify(derive(loadContext(sim)), null, 1));
    process.exit(0);
  }
  const check = process.argv.includes('--check');
  const { errs } = run({ check });
  for (const x of errs) console.error(x);
  if (errs.length) { console.error(`${errs.length} problem(s)`); process.exit(1); }
  console.log(check ? 'pedagogy-claim-gaps: check passed' : `pedagogy-claim-gaps: wrote ${[...Object.values(SIMS).map((s) => s.gapSheet), EVO_GAPS.gapSheet].join(', ')}`);
}
