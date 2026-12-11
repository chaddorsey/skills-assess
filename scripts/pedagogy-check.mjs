#!/usr/bin/env node
// Schema and cross-reference checks on the pedagogy stores (plan
// 2026-12-01-006, "Completion metrics"). Exits 0 only when every check for the
// stores that exist passes. Each check is a function of plain data so the test
// (scripts/pedagogy-check.test.mjs) can feed it bad input.
//   node scripts/pedagogy-check.mjs            all checks
//   node scripts/pedagogy-check.mjs --list     also print each check's name and count
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, PED, STORE, scanAll, ALL_STATES, tableRows, unticks, readJson } from './pedagogy/lib.mjs';
import {
  FORBIDDEN as CT_FORBIDDEN, SIMS as CT_SIMS, KINDS as CT_KINDS, FITS as CT_FITS, OBTAINED as CT_OBTAINED,
  STATUSES as CT_STATUSES, FRAMEWORK_ORDER as CT_FRAMEWORKS, closingNeeds as ctClosingNeeds, render as ctRender,
} from './pedagogy-ct-evidence.mjs';
import { SIMS as CLAIM_SIMS, checkClaims, loadContext as loadClaimsContext } from './pedagogy-claims.mjs';
import { REVEAL_SIMS, LAB_REVEAL, checkReveal, checkLabReveal, loadContext as loadRevealContext, loadLabContext as loadLabRevealContext } from './pedagogy-reveal.mjs';

const REG_BEGIN = '<!-- BEGIN URL REGISTER';
const REG_END = '<!-- END URL REGISTER -->';

// ---- P0 / P2: the URL register ---------------------------------------------
export function registerRows(md) {
  const rows = tableRows(md, REG_BEGIN, REG_END) || [];
  return rows.map((c) => ({ id: c[0], url: unticks(c[1]).replace(/\\n/g, '\n'), state: c[5], extra: c[6] || '' }));
}

export function checkRegister(scanned, rows, { p2 = false } = {}) {
  const errs = [];
  const byUrl = new Map(rows.map((r) => [r.url, r]));
  for (const u of scanned) if (!byUrl.has(u)) errs.push(`P0: URL found by scan is not a register row: ${u.slice(0, 120)}`);
  for (const r of rows) {
    if (!ALL_STATES.includes(r.state)) errs.push(`P0: ${r.id} has unknown state "${r.state}"`);
    if (p2 && r.state === 'not fetched') errs.push(`P2: ${r.id} is still "not fetched"`);
    if (p2 && r.state === 'not available' && !/HTTP \d{3}|no response/.test(r.extra)) errs.push(`P2: ${r.id} is "not available" without an HTTP status`);
    if (p2 && r.state === 'excluded' && r.extra.trim() === '') errs.push(`P2: ${r.id} is "excluded" without a reason`);
  }
  return errs;
}

// ---- P4: surface.json against the code ------------------------------------
// Every vocabulary id must occur as a quoted string in the contracts file of its
// simulation (packages/contracts/src/sims/); actions in ACTION_TYPES; engine ids
// in packages/contracts/src/engine.ts; wildfire's page ids in its rungs file;
// each recorded event in the fixture or patch it cites.
export function checkSurface(surface, readFile) {
  const errs = [];
  const quoted = (text, id) => text.includes(`"${id}"`);
  const actionsTs = readFile('packages/contracts/src/actions.ts');
  const engineTs = readFile('packages/contracts/src/engine.ts');
  for (const [m, s] of Object.entries(surface.sims || {})) {
    const simTs = readFile(s.src.vocabulary);
    if (!s.src.vocabulary.startsWith('packages/contracts/src/sims/')) errs.push(`P4: ${m} vocabulary source is not under packages/contracts/src/sims/`);
    for (const [field, list] of [['anchors', s.anchors], ['gate_anchors', s.gate_anchors], ['regions', s.regions], ['graph_series', s.graph_series], ['predicates', s.predicates]])
      for (const id of list) if (!quoted(simTs, id)) errs.push(`P4: ${m} ${field} id "${id}" is not in ${s.src.vocabulary}`);
    const pagesText = readFile(s.pages_src);
    for (const id of s.pages || []) if (!quoted(pagesText, id)) errs.push(`P4: ${m} page "${id}" is not in ${s.pages_src}`);
    for (const a of Object.keys(s.actions)) if (!quoted(actionsTs, a) && !new RegExp(`"${a}"`).test(actionsTs)) errs.push(`P4: ${m} action "${a}" is not in actions.ts`);
    for (const id of [...s.engine_targets]) if (!quoted(engineTs, id)) errs.push(`P4: ${m} engine target "${id}" is not in engine.ts`);
    for (const e of s.recorded_events) {
      const t = readFile(e.source); const bare = e.name.includes('.') ? e.name.split('.').pop() : e.name;
      if (!t.includes(`"${bare}"`)) errs.push(`P4: ${m} event "${e.name}" is not in ${e.source}`);
    }
  }
  for (const a of Object.keys(Object.values(surface.sims)[0]?.actions || {})) if (!actionsTs.match(new RegExp(`ACTION_TYPES = \\[[^\\]]*"${a}"`))) errs.push(`P4: action "${a}" is not in ACTION_TYPES`);
  for (const id of surface.surface_ids || []) if (!quoted(actionsTs, id)) errs.push(`P4: surface id "${id}" is not in actions.ts`);
  for (const id of surface.intents || []) if (!quoted(engineTs, id)) errs.push(`P4: intent "${id}" is not in engine.ts`);
  for (const r of surface.ladder_rungs || []) if (!quoted(engineTs, r.name)) errs.push(`P4: rung "${r.name}" is not in engine.ts`);
  return errs;
}

// ---- P7: the literature pass ------------------------------------------------
export const P7_FILES = ['wildfire-behaviour', 'flooding-hydrology', 'risk-uncertainty-climate', 'natural-selection', 'inheritance', 'gene-protein-levels', 'cross-cutting-inquiry'];
const DEPTH_RE = /full text read|full text of|full text fetched|abstract only|secondary source|secondary only|second-hand|read in full|substantial text read/i;
const CITE_RE = /doi|https?:\/\/|\b(19|20)\d\d\b/i;
// Entries are the sections headed `## <id>` or `### <id>`.
export function p7Entries(md) {
  const out = []; const lines = md.split('\n'); let cur = null;
  for (const l of lines) {
    const m = /^#{2,3}\s+(M[WFRNIGX]-\d\d)\b/.exec(l);
    if (m) { cur = { id: m[1], body: '' }; out.push(cur); continue; }
    if (/^#{1,2}\s/.test(l)) cur = null;
    else if (cur) cur.body += l + '\n';
  }
  return out;
}
export function checkP7(files) {
  const errs = [];
  for (const [name, md] of Object.entries(files)) {
    if (md == null) { errs.push(`P7: misconceptions/${name}.md is missing`); continue; }
    const es = p7Entries(md);
    if (!es.length) errs.push(`P7: ${name}.md has no entries`);
    for (const e of es) {
      if (!CITE_RE.test(e.body)) errs.push(`P7: ${name} ${e.id} has no citation`);
      if (!DEPTH_RE.test(e.body)) errs.push(`P7: ${name} ${e.id} has no reading depth`);
    }
  }
  return errs;
}

// ---- P2: quotations in TEACHER-RESOURCES.md -----------------------------------
// Each own-line quotation `> "text" (`path`)` must occur in the cited local file
// (whitespace collapsed on both sides; a trailing ellipsis or cut is allowed).
export function checkLocalQuotes(md, readFile) {
  const errs = [];
  const ws = (x) => x.replace(/^\uFEFF/, '').replace(/\s+/g, ' ').trim();
  for (const m of md.matchAll(/^>\s*"(.+)"\s*\(`([^`]+)`\)\s*$/gm)) {
    let q = m[1].replace(/(\.\.\.|…)$/, '');
    let text; try { text = readFile(m[2]); } catch { errs.push(`P2: quoted file not found: ${m[2]}`); continue; }
    const parts = ws(q).split(/\s*(?:\.\.\.|…)\s*/).filter(Boolean);
    const t = ws(text);
    if (!parts.every((p) => t.includes(p))) errs.push(`P2: quotation not in ${m[2]}: "${q.slice(0, 80)}"`);
  }
  return errs;
}

// ---- Shared: provenance and verbatim text --------------------------------------
export const BASES = ['verbatim', 'paraphrase', 'inferred'];
export const normText = (x) => String(x).replace(/^\uFEFF/, '').replace(/^>\s?/gm, '').replace(/\*\*|__|`/g, '')
  .replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim();
// One item with `basis`, `source`, `text` (or `quote`), `inferred_from`. Returns errors.
export function checkItem(where, x, readFile, { textField = 'text' } = {}) {
  const errs = [];
  if (!x || typeof x !== 'object') return [`${where}: not an object`];
  if (!BASES.includes(x.basis)) errs.push(`${where}: basis "${x.basis}" is not verbatim, paraphrase or inferred`);
  if (!x.source) errs.push(`${where}: no source`);
  if (x.basis === 'inferred' && !x.inferred_from) errs.push(`${where}: inferred without inferred_from`);
  if (x.basis === 'verbatim' && x.source) {
    const q = x.quote ?? x[textField];
    let t; try { t = readFile(x.source); } catch { errs.push(`${where}: source not found ${x.source}`); return errs; }
    const parts = normText(q).split(/\s*(?:\.\.\.|…)\s*/).filter(Boolean);
    const nt = normText(t);
    if (!q || !parts.every((p) => nt.includes(p))) errs.push(`${where}: verbatim text not found in ${x.source}: "${String(q).slice(0, 70)}"`);
  }
  return errs;
}

// ---- P5: lesson.json -------------------------------------------------------------
export const INQUIRY_TYPES = ['causal', 'forecasting', 'mitigation'];
export function checkLesson(lesson, surface, readFile) {
  const errs = [];
  const lpIds = new Set(lesson.learning_points.map((l) => l.id));
  if (lpIds.size !== lesson.learning_points.length) errs.push('P5: duplicate learning point id');
  lesson.learning_points.forEach((l) => {
    if (!['content', 'practice', 'reasoning'].includes(l.kind)) errs.push(`P5: ${l.id} kind "${l.kind}"`);
    errs.push(...checkItem(`P5: ${l.id}`, l, readFile));
  });
  for (const [m, md] of Object.entries(lesson.modules || {})) for (const [k, list] of Object.entries(md)) list.forEach((x, i) => errs.push(...checkItem(`P5: ${m} ${k} ${i}`, x, readFile)));
  for (const [m, s] of Object.entries(surface.sims)) {
    const want = s.pages.length, got = lesson.pages.filter((p) => p.module === m);
    if (got.length !== want) errs.push(`P5: ${m} has ${got.length} page entries, ${want} simulation pages`);
    for (const id of s.pages) if (!got.some((p) => p.page === id)) errs.push(`P5: ${m} page ${id} has no entry`);
  }
  for (const p of lesson.pages) {
    const w = `P5: ${p.id}`;
    if (!p.inquiry) errs.push(`${w}: no inquiry type`);
    else {
      if (!INQUIRY_TYPES.includes(p.inquiry.type) && p.inquiry.proposal !== true) errs.push(`${w}: inquiry type "${p.inquiry.type}" is not causal, forecasting or mitigation and is not marked proposal`);
      errs.push(...checkItem(`${w} inquiry`, p.inquiry, readFile, { textField: 'reason' }));
    }
    if (!p.learning_points.length) errs.push(`${w}: no learning points`);
    for (const id of p.learning_points) if (!lpIds.has(id)) errs.push(`${w}: unknown learning point ${id}`);
    p.background.forEach((b, i) => errs.push(...checkItem(`${w} background ${i}`, b, readFile)));
    p.scaffolds.forEach((b, i) => { if (!b.kind) errs.push(`${w} scaffold ${i}: no kind`); errs.push(...checkItem(`${w} scaffold ${i}`, b, readFile)); });
    p.evidence.forEach((e) => {
      errs.push(...checkItem(`${w} ${e.id}`, e, readFile));
      const known = new Set(surface.sims[p.module].recorded_events.map((x) => x.name));
      for (const ev of e.events || []) if (!known.has(ev)) errs.push(`${w} ${e.id}: event ${ev} not in surface.json`);
    });
    if (p.module !== 'wildfire-model' && p.student_evidence !== 'no student evidence yet') errs.push(`${w}: must be marked "no student evidence yet"`);
    if (Array.isArray(p.student_evidence)) p.student_evidence.forEach((b, i) => errs.push(...checkItem(`${w} student evidence ${i}`, b, readFile)));
  }
  return errs;
}

// ---- P6: teacher-guidance.json -------------------------------------------------------
export const TRIGGERS = ['before a run', 'during a run', 'after a run', 'at a question', 'on a named wrong answer', 'on a named student behaviour', 'at the start of a page', 'at the end of a page', 'before the activity', 'after the activity'];
export function checkGuidance(g, teItems, lesson, surface, { p9 = false } = {}) {
  const errs = [];
  const byId = new Map(teItems.map((t) => [t.id, t]));
  const covered = new Set([...g.entries.map((e) => e.te_item), ...g.exclusions.map((e) => e.te_item)]);
  for (const t of teItems) if (!covered.has(t.id)) errs.push(`P6: Teacher Edition item ${t.id} is neither an entry nor an exclusion`);
  for (const x of g.exclusions) if (!x.reason || x.reason === '(no reason)') errs.push(`P6: exclusion ${x.te_item} has no reason`);
  const lps = new Set(lesson.learning_points.map((l) => l.id));
  const ids = new Set(); const anchors = new Map(Object.entries(surface.sims).map(([m, s]) => [m, new Set([...s.anchors, ...s.regions, ...s.graph_series, ...(s.engine_targets || []), ...surface.surface_ids])]));
  for (const e of g.entries) {
    const w = `P6: ${e.id}`;
    if (ids.has(e.id)) errs.push(`${w}: duplicate id`); ids.add(e.id);
    if (!['stated', 'implied'].includes(e.status)) errs.push(`${w}: status "${e.status}" is not stated or implied`);
    const t = byId.get(e.te_item); const field = t?.fields?.[e.field];
    if (field == null) errs.push(`${w}: field "${e.field}" is not a field of ${e.te_item}`);
    else {
      const nf = normText(field);
      if (!e.quote || !normText(e.quote).split(/\s*(?:\.\.\.|…)\s*/).filter(Boolean).every((p) => nf.includes(p))) errs.push(`${w}: quote not found in ${e.te_item}.${e.field}`);
      if (e.status === 'implied' && (!e.implied_from || !nf.includes(normText(e.implied_from)))) errs.push(`${w}: implied without the sentence it is implied from (implied_from must occur in the field)`);
    }
    if (!g.moves.includes(e.move)) errs.push(`${w}: move "${e.move}" is not in the move list (add a move_revision)`);
    if (!e.trigger || !(TRIGGERS.includes(e.trigger) || /^on /.test(e.trigger) || /^at /.test(e.trigger))) errs.push(`${w}: trigger "${e.trigger}" is not a known form`);
    if (e.target != null && !String(e.target).startsWith('needs:') && !anchors.get(e.module)?.has(e.target)) errs.push(`${w}: target "${e.target}" is not a surface.json id of ${e.module} (or mark it needs:…)`);
    if (!Array.isArray(e.learning_points)) errs.push(`${w}: learning_points must be a list`);
    else for (const l of e.learning_points) if (!lps.has(l)) errs.push(`${w}: unknown learning point ${l}`);
    if (p9 && (!e.generalises_to || (Array.isArray(e.generalises_to) && !e.generalises_to.length))) errs.push(`P9: ${e.id} has an empty generalises_to`);
  }
  for (const r of g.move_revisions) if (!r.reason || !(r.entries || []).length) errs.push(`P6: move revision ${r.add ?? r.change} lacks a reason or the entries that forced it`);
  if ((g.missing || []).length) errs.push(`P6: ${g.missing.length} item(s) not in the authored files`);
  return errs;
}

// ---- P8: knowledge, misconceptions, statements ---------------------------------------
// Plan 012, unit G15: 'opinion, cannot test' is the authored name of the fourth answer
// ("Can't test -- this statement is an opinion."); no authored statement lists it yet.
export const RESPONSES = ['agree and support', 'disagree and refute', 'wonder and test', 'opinion, cannot test'];
export function checkGraphs(k, mc, st, surface, lesson, readFile) {
  const errs = [];
  const kIds = new Set(k.nodes.map((n) => n.id)), mIds = new Set(mc.nodes.map((n) => n.id));
  const pageIds = new Set(lesson.pages.map((p) => p.id)), lpIds = new Set(lesson.learning_points.map((l) => l.id));
  const actionOk = (m, a) => surface.sims[m]?.actions?.[a]?.works === true;
  const targetOk = (m, t) => { const s = surface.sims[m]; return !!s && [...s.anchors, ...s.regions, ...s.graph_series, ...(s.engine_targets || []), ...surface.surface_ids].includes(t); };
  const dup = (list, w) => { const seen = new Set(); for (const n of list) { if (seen.has(n.id)) errs.push(`${w}: duplicate id ${n.id}`); seen.add(n.id); } };
  dup(k.nodes, 'P8 knowledge'); dup(mc.nodes, 'P8 misconceptions'); dup(st.statements, 'P8 statements');
  for (const n of k.nodes) {
    if (!['content', 'practice', 'reasoning'].includes(n.kind)) errs.push(`P8: ${n.id} kind ${n.kind}`);
    errs.push(...checkItem(`P8: ${n.id}`, n, readFile));
    for (const p of n.pages || []) if (!pageIds.has(p)) errs.push(`P8: ${n.id} page ${p} is not a lesson page`);
    for (const l of n.learning_points || []) if (!lpIds.has(l)) errs.push(`P8: ${n.id} learning point ${l} unknown`);
  }
  for (const e of k.edges) {
    if (!['requires', 'part-of', 'generalises'].includes(e.type)) errs.push(`P8: knowledge edge type ${e.type}`);
    if (!kIds.has(e.from) || !kIds.has(e.to)) errs.push(`P8: dangling knowledge edge ${e.from} -${e.type}-> ${e.to}`);
  }
  for (const n of mc.nodes) {
    errs.push(...checkItem(`P8: ${n.id}`, n, readFile));
    for (const p of n.pages || []) if (!pageIds.has(p)) errs.push(`P8: ${n.id} page ${p} is not a lesson page`);
    for (const t of n.tested_by || []) {
      if (t.needs) continue;
      if (t.none_possible) { if (!t.sim) errs.push(`P8: ${n.id} none_possible without sim`); continue; }
      if (!surface.sims[t.sim]) { errs.push(`P8: ${n.id} tested_by sim ${t.sim} unknown`); continue; }
      for (const a of t.actions || []) if (!actionOk(t.sim, a)) errs.push(`P8: ${n.id} tested_by action "${a}" does not work in ${t.sim} (mark it needs)`);
      for (const x of t.targets || []) if (!targetOk(t.sim, x)) errs.push(`P8: ${n.id} tested_by target "${x}" is not in surface.json for ${t.sim} (mark it needs)`);
      if (!t.experiment) errs.push(`P8: ${n.id} tested_by without an experiment description`);
    }
    if (!(n.tested_by || []).length) errs.push(`P8: ${n.id} has no tested_by (give one, or none_possible, or needs)`);
  }
  for (const e of mc.edges) {
    if (e.type === 'competes-with') { if (!mIds.has(e.from) || !kIds.has(e.to)) errs.push(`P8: dangling competes-with ${e.from} -> ${e.to}`); }
    else if (e.type === 'often-with') { if (!mIds.has(e.from) || !mIds.has(e.to)) errs.push(`P8: dangling often-with ${e.from} -> ${e.to}`); }
    else if (e.type === 'shown-by') { if (!mIds.has(e.from) || !e.observable) errs.push(`P8: shown-by ${e.from} lacks a node or an observable`); }
    else errs.push(`P8: misconception edge type ${e.type}`);
  }
  for (const s of st.statements) {
    const w = `P8: ${s.id}`;
    const ties = [s.knowledge, s.misconception].filter(Boolean);
    if (ties.length !== 1) errs.push(`${w}: must tie to exactly one node (knowledge or misconception)`);
    else if (s.knowledge ? !kIds.has(s.knowledge) : !mIds.has(s.misconception)) errs.push(`${w}: dangling node ${ties[0]}`);
    for (const p of s.pages || []) if (!pageIds.has(p)) errs.push(`${w}: page ${p} is not a lesson page`);
    if (!(s.responses || []).length || !(s.responses || []).every((r) => RESPONSES.includes(r))) errs.push(`${w}: responses must be from ${RESPONSES.join(', ')}`);
    if ('correct' in s || 'right' in s) errs.push(`${w}: a statement is not marked right or wrong`);
    errs.push(...checkItem(w, s, readFile));
  }
  return errs;
}

// ---- P10: scaffold cards ---------------------------------------------------------------
export const RUNGS = ['glance', 'indicate', 'emphasise', 'reveal', 'focus', 'ask', 'tell'];
export function checkScaffolds(sc, surface, lesson, guidance, mc, st) {
  const errs = [];
  const pageIds = new Set(lesson.pages.map((p) => p.id));
  for (const [m, s] of Object.entries(surface.sims)) for (const pid of s.pages) {
    const n = sc.cards.filter((c) => c.page === `lesson:${{ 'wildfire-model': 'W', 'flooding-model': 'F', 'connected-bio-spaces': 'C' }[m]}:${pid}`).length;
    if (n !== 1) errs.push(`P10: ${m} ${pid} has ${n} scaffold cards (want 1)`);
  }
  const gIds = new Set(guidance.entries.map((e) => e.id)), mIds = new Set(mc.nodes.map((n) => n.id)), sIds = new Set(st.statements.map((x) => x.id));
  for (const c of sc.cards) {
    const w = `P10: ${c.page}`;
    if (!pageIds.has(c.page)) { errs.push(`${w}: not a lesson page`); continue; }
    const m = lesson.pages.find((p) => p.id === c.page).module, sim = surface.sims[m];
    const ids = new Set([...sim.anchors, ...sim.regions, ...sim.graph_series, ...(sim.engine_targets || []), ...surface.surface_ids]);
    for (const g of c.teacher_guidance || []) if (!gIds.has(g)) errs.push(`${w}: unknown guidance entry ${g}`);
    const own = { 'wildfire-model': 'MC-W-', 'flooding-model': 'MC-F-', 'connected-bio-spaces': 'MC-C-' }[m];
    for (const x of c.likely_states?.misconceptions || []) {
      if (!mIds.has(x)) errs.push(`${w}: unknown misconception ${x}`);
      else if (!x.startsWith(own) && !/^MC-[XR]-/.test(x)) errs.push(`${w}: misconception ${x} belongs to another module`);
    }
    for (const x of c.statements || []) if (!sIds.has(x.id)) errs.push(`${w}: unknown statement ${x.id}`);
    if (!(c.ladder || []).length) errs.push(`${w}: empty ladder`);
    let last = -1;
    for (const r of c.ladder || []) {
      const i = RUNGS.indexOf(r.rung);
      if (i < 0) errs.push(`${w}: rung ${r.rung}`); else if (i < last) errs.push(`${w}: ladder not ordered least to most`); else last = i;
      for (const t of [].concat(r.target ?? [])) if (!String(t).startsWith('needs:') && !ids.has(t)) errs.push(`${w}: target "${t}" not in surface.json (mark it needs:…)`);
      for (const a of [].concat(r.action ?? [])) if (!String(a).startsWith('needs:') && sim.actions[a]?.works !== true) errs.push(`${w}: action "${a}" does not work for ${m} (mark it needs:…)`);
      if (!r.withdraw) errs.push(`${w}: rung ${r.rung} says nothing about what withdraws it`);
      if (r.action && [].concat(r.action).includes('operate')) errs.push(`${w}: a scaffold operates the simulation (bail-out condition)`);
    }
  }
  return errs;
}

// ---- P12: every needs marker once in GAPS.md --------------------------------------------
export function collectNeeds(stores) {
  const out = new Set();
  const walk = (v) => {
    if (typeof v === 'string') { for (const m of v.matchAll(/needs:\s*([^`;\n]+)/g)) out.add('needs:' + m[1].trim()); }
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'needs' && typeof x === 'string') out.add('needs:' + x.trim()); else walk(x); }
  };
  stores.forEach(walk);
  return out;
}
export function checkGaps(md, markers) {
  const errs = [];
  for (const mk of markers) {
    const n = md.split('`' + mk + '`').length - 1;
    if (n !== 1) errs.push(`P12: GAPS.md lists \`${mk.slice(0, 90)}\` ${n} times (want once)`);
  }
  return errs;
}

// ---- Plan 010 C1: claim kinds and the evidence matrix ----------------------------
// The record's entry kinds, read from the EVIDENCE_KINDS list in packages/contracts/src/evidence.ts.
export function evidenceKindsOf(evidenceTs) {
  const m = /EVIDENCE_KINDS\s*=\s*\[([\s\S]*?)\]\s*as const/.exec(evidenceTs);
  if (!m) return null;
  return [...m[1].replace(/\/\/.*$/gm, '').matchAll(/"([^"]+)"/g)].map((x) => x[1]);
}

// claim-kinds.json covers statements.json exactly: every statement once, in `classified` (one of the
// five kinds, with a reason) or in `unclassified` (with what it is about, and a reason).
export function checkClaimKinds(ck, st) {
  const errs = [];
  const ids = st.statements.map((s) => s.id), known = new Set(ids);
  const c = Object.keys(ck.classified || {}), u = Object.keys(ck.unclassified || {});
  const seen = new Map();
  for (const id of [...c, ...u]) seen.set(id, (seen.get(id) || 0) + 1);
  for (const id of ids) if (!seen.has(id)) errs.push(`C1: ${id} is in statements.json but not in claim-kinds.json`);
  for (const [id, n] of seen) {
    if (!known.has(id)) errs.push(`C1: claim-kinds.json names ${id}, which is not in statements.json`);
    if (n > 1) errs.push(`C1: ${id} is both classified and unclassified`);
  }
  for (const [id, v] of Object.entries(ck.classified || {})) {
    if (!CT_KINDS.includes(v.kind)) errs.push(`C1: ${id} kind "${v.kind}" is not one of ${CT_KINDS.join(', ')}`);
    if (!v.reason || !String(v.reason).trim()) errs.push(`C1: ${id} has no reason`);
  }
  const abouts = new Set(Object.keys(ck.unclassified_about || {}));
  for (const [id, v] of Object.entries(ck.unclassified || {})) {
    if (!abouts.has(v.about)) errs.push(`C1: unclassified ${id} is about "${v.about}", which unclassified_about does not define`);
    if (!v.reason || !String(v.reason).trim()) errs.push(`C1: unclassified ${id} has no reason`);
  }
  for (const k of CT_KINDS) if (!ck.kinds?.[k]?.evidence) errs.push(`C1: claim-kinds.json does not define the kind ${k}`);
  return errs;
}

// ct-evidence.json: three simulations; a cell for each indicator and profile entry, none empty; every cell
// names record entry kinds found in EVIDENCE_KINDS or is marked `needs`; every needs is described, used,
// and listed exactly once in the closing list of the generated matrix; the generated file is current;
// no forbidden word anywhere in the authored file or the generated one.
export function checkCtEvidence(ev, entryKinds, md, rendered, readFile) {
  const errs = [];
  const kinds = new Set(entryKinds || []);
  if (!entryKinds || !entryKinds.length) errs.push('C1: EVIDENCE_KINDS not found in packages/contracts/src/evidence.ts');
  const eIds = new Set((ev.evidence_kinds || []).map((k) => k.id));
  const catalogue = new Set(Object.keys(ev.needs || {}));
  const used = new Set();
  const needsOk = (w, list) => { for (const n of list || []) { used.add(n); if (!catalogue.has(n)) errs.push(`${w}: needs "${n}" is not described under "needs"`); } };
  const eventText = Object.fromEntries(Object.entries(ev.event_sources || {}).map(([sim, files]) => [sim, files.map((f) => { try { return readFile(f); } catch { errs.push(`C1: ${sim} event source not found: ${f}`); return ''; } }).join('\n')]));
  const eventsOk = (w, sim, list) => { for (const name of list || []) { const bare = name.split('.').pop(); if (!eventText[sim]?.includes(bare)) errs.push(`${w}: event "${name}" is not in ${sim}'s event sources`); } };
  const kindsOk = (w, list) => { for (const k of list || []) if (!kinds.has(k)) errs.push(`${w}: entry kind "${k}" is not in EVIDENCE_KINDS (packages/contracts/src/evidence.ts); mark the cell needs`); };
  for (const fw of CT_FRAMEWORKS) if (!ev.frameworks?.[fw]?.entries?.length) errs.push(`C1: framework ${fw} has no entries`);
  if ((ev.frameworks?.['critical-thinking']?.entries || []).length !== 9) errs.push('C1: critical-thinking must have 9 indicators');
  const sims = Object.keys(ev.sims || {});
  if (sims.length !== 3 || !CT_SIMS.every((s) => sims.includes(s))) errs.push(`C1: ct-evidence.json must cover exactly ${CT_SIMS.join(', ')} (has ${sims.join(', ')})`);
  for (const sim of CT_SIMS) {
    const s = ev.sims?.[sim]; if (!s) continue;
    for (const k of ev.evidence_kinds || []) {
      const e = s.evidence?.[k.id], w = `C1: ${sim} ${k.id}`;
      if (!e) { errs.push(`${w}: missing`); continue; }
      if (!CT_STATUSES.includes(e.status)) errs.push(`${w}: status "${e.status}"`);
      if (!e.what || !String(e.what).trim()) errs.push(`${w}: empty "what"`);
      kindsOk(w, e.entry_kinds); eventsOk(w, sim, e.events); needsOk(w, e.needs);
      if (e.status === 'missing' && !(e.needs || []).length) errs.push(`${w}: does not exist but names no needs`);
      if (!(e.entry_kinds || []).length && !['missing', 'not-applicable'].includes(e.status)) errs.push(`${w}: names no entry kind`);
    }
    for (const fw of CT_FRAMEWORKS) {
      const entries = ev.frameworks?.[fw]?.entries || [];
      const cells = s.matrix?.[fw] || {};
      for (const id of Object.keys(cells)) if (!entries.some((e) => e.id === id)) errs.push(`C1: ${sim} ${fw} has a cell for unknown entry ${id}`);
      for (const { id } of entries) {
        const c = cells[id], w = `C1: ${sim} ${id}`;
        if (!c) { errs.push(`${w}: no cell`); continue; }
        if (!CT_FITS.includes(c.fit)) errs.push(`${w}: fit "${c.fit}"`);
        if (!c.example || !String(c.example).trim()) errs.push(`${w}: empty example`);
        if (!(c.evidence_kinds || []).length) errs.push(`${w}: no evidence kind`);
        for (const k of c.evidence_kinds || []) if (!eIds.has(k)) errs.push(`${w}: evidence kind ${k} is not defined`);
        const ob = c.obtained || [];
        if (!ob.length || !ob.every((o) => CT_OBTAINED.includes(o))) errs.push(`${w}: obtained must be one or more of ${CT_OBTAINED.join(', ')}`);
        kindsOk(w, c.entry_kinds); eventsOk(w, sim, c.events); needsOk(w, c.needs);
        if (ob.includes('needs') !== ((c.needs || []).length > 0)) errs.push(`${w}: obtained "needs" and a non-empty needs list go together`);
        if (!(c.entry_kinds || []).length && !ob.includes('needs')) errs.push(`${w}: names no record entry kind and is not marked needs`);
      }
    }
  }
  for (const n of catalogue) if (!used.has(n)) errs.push(`C1: needs "${n}" is described but no cell or evidence kind cites it`);
  const bad = (text) => CT_FORBIDDEN.filter((w) => text.toLowerCase().includes(w));
  for (const w of bad(JSON.stringify(ev))) errs.push(`C1: ct-evidence.json contains the forbidden word "${w}"`);
  if (md == null) errs.push('C1: docs/pedagogy/CT-EVIDENCE-MATRIX.md is missing (run node scripts/pedagogy-ct-evidence.mjs)');
  else {
    for (const w of bad(md)) errs.push(`C1: CT-EVIDENCE-MATRIX.md contains the forbidden word "${w}"`);
    if (rendered != null && md !== rendered) errs.push('C1: CT-EVIDENCE-MATRIX.md is not current (run node scripts/pedagogy-ct-evidence.mjs)');
    const listed = ctClosingNeeds(md);
    if (listed == null) errs.push('C1: CT-EVIDENCE-MATRIX.md has no closing needs list');
    else {
      for (const n of used) { const k = listed.filter((x) => x === n).length; if (k !== 1) errs.push(`C1: needs "${n}" is in the closing list ${k} times (want once)`); }
      for (const n of new Set(listed)) if (!used.has(n)) errs.push(`C1: the closing list names "${n}", which no cell or evidence kind cites`);
    }
  }
  return errs;
}

// ---- Runner -------------------------------------------------------------------
const CHECKS = [];
const add = (name, applies, run) => CHECKS.push({ name, applies, run });
const has = (...p) => existsSync(path.join(...p));

add('P0 register covers every scanned URL', () => has(PED, 'SOURCES.md'), () => {
  const md = readFileSync(path.join(PED, 'SOURCES.md'), 'utf8');
  const p2 = has(ROOT, 'docs', 'completion', 'P2.md');
  return checkRegister([...scanAll().keys()], registerRows(md), { p2 });
});

add('P4 surface.json ids exist in the code', () => has(STORE, 'surface.json'), () => {
  const readFile = (f) => readFileSync(path.join(ROOT, f), 'utf8');
  return checkSurface(readJson(path.join(STORE, 'surface.json')), readFile);
});

add('P7 seven topic files; every entry has a citation and reading depth', () => has(PED, 'misconceptions'), () => {
  const files = Object.fromEntries(P7_FILES.map((n) => { const f = path.join(PED, 'misconceptions', `${n}.md`); return [n, existsSync(f) ? readFileSync(f, 'utf8') : null]; }));
  const errs = checkP7(files);
  const p7 = path.join(ROOT, 'docs', 'completion', 'P7.md');
  if (existsSync(p7) && !/## The prompts/.test(readFileSync(p7, 'utf8'))) errs.push('P7: P7.md does not list the prompts');
  return errs;
});

add('P2 TEACHER-RESOURCES quotations occur in their files', () => ['wildfire-model', 'flooding-model', 'connected-bio-spaces'].some((m) => has(PED, m, 'TEACHER-RESOURCES.md')), () => {
  const readFile = (f) => readFileSync(path.join(ROOT, f), 'utf8');
  const errs = [];
  for (const m of ['wildfire-model', 'flooding-model', 'connected-bio-spaces']) {
    const f = path.join(PED, m, 'TEACHER-RESOURCES.md');
    if (existsSync(f)) errs.push(...checkLocalQuotes(readFileSync(f, 'utf8'), readFile).map((e) => `${m}: ${e}`));
  }
  return errs;
});

add('P5 lesson.json: a page entry per simulation page, provenance, verbatim found', () => has(STORE, 'lesson.json'), () => {
  const readFile = (f) => readFileSync(path.join(ROOT, f), 'utf8');
  return checkLesson(readJson(path.join(STORE, 'lesson.json')), readJson(path.join(STORE, 'surface.json')), readFile);
});

add('P6 teacher-guidance.json covers every Teacher Edition item', () => has(STORE, 'teacher-guidance.json'), () => {
  const p9 = has(ROOT, 'docs', 'completion', 'P9.md');
  return checkGuidance(readJson(path.join(STORE, 'teacher-guidance.json')), readJson(path.join(STORE, 'te-items.json')).items,
    readJson(path.join(STORE, 'lesson.json')), readJson(path.join(STORE, 'surface.json')), { p9 });
});

add('P8 knowledge, misconception and statement graphs', () => has(STORE, 'knowledge.json') || has(STORE, 'misconceptions.json') || has(STORE, 'statements.json'), () => {
  const readFile = (f) => readFileSync(path.join(ROOT, f), 'utf8');
  const j = (n) => (has(STORE, n) ? readJson(path.join(STORE, n)) : null);
  const k = j('knowledge.json') ?? { nodes: [], edges: [] }, mc = j('misconceptions.json') ?? { nodes: [], edges: [] }, st = j('statements.json') ?? { statements: [] };
  return checkGraphs(k, mc, st, readJson(path.join(STORE, 'surface.json')), readJson(path.join(STORE, 'lesson.json')), readFile);
});

add('P10 one scaffold card per simulation page; targets and actions in surface.json or needs', () => has(STORE, 'scaffolds.json'), () => {
  const j = (n, d) => (has(STORE, n) ? readJson(path.join(STORE, n)) : d);
  return checkScaffolds(j('scaffolds.json'), j('surface.json'), j('lesson.json'), j('teacher-guidance.json', { entries: [] }), j('misconceptions.json', { nodes: [] }), j('statements.json', { statements: [] }));
});
add('P12 GAPS.md lists every needs marker once', () => has(PED, 'GAPS.md'), () => {
  const j = (n) => (has(STORE, n) ? readJson(path.join(STORE, n)) : null);
  const markers = collectNeeds(['teacher-guidance.json', 'misconceptions.json', 'statements.json', 'scaffolds.json'].map(j).filter(Boolean));
  return checkGaps(readFileSync(path.join(PED, 'GAPS.md'), 'utf8'), markers);
});

add('P9 FRAMING.md has a section per module', () => has(PED, 'FRAMING.md'), () => {
  const md = readFileSync(path.join(PED, 'FRAMING.md'), 'utf8');
  return ['Wildfire', 'Flood', 'Connected Bio'].filter((n) => !new RegExp(`^## \\d+\\. ${n}`, 'm').test(md)).map((n) => `P9: FRAMING.md has no section for ${n}`);
});

add('P11 FRAMEWORK.md has the eight parts; every move cites its entry count per module', () => has(PED, 'FRAMEWORK.md'), () => {
  const md = readFileSync(path.join(PED, 'FRAMEWORK.md'), 'utf8'); const errs = [];
  for (let i = 1; i <= 8; i++) if (!new RegExp(`^## ${i}\\. `, 'm').test(md)) errs.push(`P11: FRAMEWORK.md lacks part ${i}`);
  const a = md.indexOf('<!-- BEGIN MOVES'), b = md.indexOf('<!-- END MOVES');
  const rows = a < 0 || b < 0 ? [] : md.slice(a, b).split('\n').filter((l) => l.startsWith('| **'));
  if (!rows.length) errs.push('P11: no move table');
  for (const r of rows) { const c = r.split('|').map((x) => x.trim()); if (![c[3], c[4], c[5]].every((x) => /^\d+$/.test(x))) errs.push(`P11: move ${c[1]} lacks a count per module`); }
  return errs;
});

add('C1 claim-kinds.json covers statements.json exactly', () => has(STORE, 'authored', 'claim-kinds.json'), () =>
  checkClaimKinds(readJson(path.join(STORE, 'authored', 'claim-kinds.json')), readJson(path.join(STORE, 'statements.json'))));

add('C1 ct-evidence.json: every cell names entry kinds in evidence.ts or is marked needs; every needs once in the closing list', () => has(STORE, 'authored', 'ct-evidence.json'), () => {
  const readFile = (f) => readFileSync(path.join(ROOT, f), 'utf8');
  const ev = readJson(path.join(STORE, 'authored', 'ct-evidence.json'));
  const mdPath = path.join(PED, 'CT-EVIDENCE-MATRIX.md');
  const md = existsSync(mdPath) ? readFileSync(mdPath, 'utf8') : null;
  const ck = path.join(STORE, 'authored', 'claim-kinds.json');
  const rendered = existsSync(ck) ? ctRender({ ev, claimKinds: readJson(ck), statements: readJson(path.join(STORE, 'statements.json')) }) : null;
  return checkCtEvidence(ev, evidenceKindsOf(readFile('packages/contracts/src/evidence.ts')), md, rendered, readFile);
});

add('G1 claims-wildfire.json and claims-flood.json: every approved statement once; kinds, nodes, vocabulary, counterparts and evidence match the data', () => has(STORE, 'authored', 'claims-wildfire.json') || has(STORE, 'authored', 'claims-flood.json'), () => {
  const errs = [];
  for (const [sim, s] of Object.entries(CLAIM_SIMS)) {
    if (!has(ROOT, s.claims)) { errs.push(`G1: ${s.claims} is missing`); continue; }
    errs.push(...checkClaims(readJson(path.join(ROOT, s.claims)), loadClaimsContext(sim)));
  }
  return errs;
});

add('G3 reveal-wildfire.json and reveal-flood.json: one entry per claim record; vocabulary, page offers, quotes and settles match the data', () => has(STORE, 'authored', 'reveal-wildfire.json') || has(STORE, 'authored', 'reveal-flood.json'), () => {
  const errs = [];
  for (const [sim, s] of Object.entries(REVEAL_SIMS)) {
    if (!has(ROOT, s.reveal)) { errs.push(`G3: ${s.reveal} is missing`); continue; }
    errs.push(...checkReveal(readJson(path.join(ROOT, s.reveal)), loadRevealContext(sim)));
  }
  // Plan 016, unit L5: the Lab water model's reveal entries for the flood claims it shows (reveal-lab.json; flood's
  // claim records), checked inside G3 so the count of checks is unchanged.
  if (has(ROOT, LAB_REVEAL.reveal)) errs.push(...checkLabReveal(readJson(path.join(ROOT, LAB_REVEAL.reveal)), loadLabRevealContext()));
  return errs;
});

// Plan 012, unit G2 (self-contained block): the gap files, checked by scripts/pedagogy-claim-gaps.mjs.
const G2 = await import('./pedagogy-claim-gaps.mjs');
add('G2 gaps-wildfire.json and gaps-flood.json: every gap id exists; every G1 gap record once; every learning point with no statement; no forbidden word', () => has(STORE, 'authored', 'gaps-wildfire.json') || has(STORE, 'authored', 'gaps-flood.json'), () => {
  const errs = [];
  for (const [sim, s] of Object.entries(G2.SIMS)) {
    if (!has(ROOT, s.gaps)) { errs.push(`G2: ${s.gaps} is missing`); continue; }
    errs.push(...G2.checkGaps(readJson(path.join(ROOT, s.gaps)), G2.loadContext(sim)));
  }
  return errs;
});

// Plan 012, unit G4 (self-contained block): the dependency files, checked by scripts/pedagogy-dependencies.mjs.
const G4 = await import('./pedagogy-dependencies.mjs');
add('G4 dependencies-wildfire.json and dependencies-flood.json: both ends of every edge exist; no cycle among requires edges; stated quotes in their sources; every unstated requires edge on the sheet for review; anyOf groups; detectable names in the code; no forbidden word', () => has(STORE, 'authored', 'dependencies-wildfire.json') || has(STORE, 'authored', 'dependencies-flood.json'), () => {
  const errs = [];
  for (const [sim, s] of Object.entries(G4.DEP_SIMS)) {
    if (!has(ROOT, s.deps)) { errs.push(`G4: ${s.deps} is missing`); continue; }
    errs.push(...G4.checkDependencies(readJson(path.join(ROOT, s.deps)), G4.loadContext(sim)));
  }
  return errs;
});

// Plan 012, unit G13 (self-contained block, wired in G13b): the triad files, checked by scripts/pedagogy-triads.mjs.
const G13 = await import('./pedagogy-triads.mjs');
add('G13 triads-wildfire.json and triads-flood.json: every claim record served or given a reason; approved ids in the table and never copied; the disagree rule; truth as G1; no sign in the first person; the mechanism rule; proposals and sign wordings shown to no student', () => has(STORE, 'authored', 'triads-wildfire.json') || has(STORE, 'authored', 'triads-flood.json'), () => {
  const errs = [];
  for (const [sim, s] of Object.entries(G13.SIMS)) {
    if (!has(ROOT, s.triads)) { errs.push(`G13: ${s.triads} is missing`); continue; }
    errs.push(...G13.checkTriads(readJson(path.join(ROOT, s.triads)), G13.loadContext(sim)));
  }
  return errs;
});

// Plan 012, units G6 and G7 (self-contained block): the generated claims-map table, checked by
// scripts/pedagogy-claims-map-table.mjs to be what the generator writes from the authored files.
const G6 = await import('./pedagogy-claims-map-table.mjs');
add('G6 claim-map.ts: the generated claims-map table is what the generator writes from claims-, reveal- and dependencies-*.json', () => has(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-map.ts'), () => G6.checkCommitted());

// Plan 012, units G8 and G10 (self-contained block): the generated claims-paths table (G4's edges with which of them
// gate, G13's triads), checked by scripts/pedagogy-claims-paths-table.mjs to be what the generator writes.
const G8 = await import('./pedagogy-claims-paths-table.mjs');
add('G8 claim-paths.ts: the generated claims-paths table is what the generator writes from dependencies-, triads- and claims-*.json', () => has(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-paths.ts'), () => G8.checkCommitted());

// Plan 012, unit G14 (self-contained block): the affordance files (affordances-<sim>.json, PROPOSED) pass their checks,
// and the generated table (claim-affordances.ts) and review sheet (affordance-tours.md) are what the generator writes.
const G14 = await import('./pedagogy-affordances.mjs');
add('G14 affordances-wildfire.json and affordances-flood.json: every G3 item has one affordance, a wordless tour on its own targets or a stated reason; claim-affordances.ts and affordance-tours.md are what the generator writes', () => has(STORE, 'authored', 'affordances-wildfire.json') || has(STORE, 'authored', 'affordances-flood.json'), () => G14.checkCommitted());

// ---- Plan 023, unit EC2: Evolution Readiness's stores (new lines; the 21 lines above are unchanged) ----------------
// The curriculum's authored stores (plan 023 D2), every one PROPOSED (D3): only the owner approves, and no store of
// this curriculum may say otherwise. Later units fill the lists; the lines stay.
export const EVO_STORES = ['lesson-evolution-readiness', 'misconceptions-evo', 'knowledge-edges-evo', 'statements-evo', 'claims-evo', 'reveal-evo',
  'dependencies-evo', 'gaps-evo', 'triads-evo', 'affordances-evo', 'questions-evo', 'question-variables-evo', 'scaffold-wording-evo',
  // Plan 023, unit EC8: the glosses store (was: the list ended at 'scaffold-wording-evo').
  'glosses-evo'].map((n) => `${n}.json`);
// The reading bar of plan 023 D9 (fixed from wildfire's and flood's tables at 30e055d; scripts/pedagogy-reading.test.mjs).
export const EVO_READING_BAR = { maxWords: 25, maxChars: 118, maxMean: 4.74 };
const { checkList: readingCheck } = await import('./pedagogy-reading.mjs');
// Plan 023, unit EC8: the three generators whose Evolution Readiness checks line E8 runs.
const scaffoldWording = await import('./pedagogy-scaffold-wording.mjs');
const glossesScript = await import('./pedagogy-glosses.mjs');
const questionsScript = await import('./pedagogy-questions.mjs');
const { ER_PAGE_TABLE } = await import(new URL('../packages/contracts/src/sims/evolution-readiness-page-table.ts', import.meta.url).href);

// E1: one store's document. Errors name the file and the path of the offending field.
// Plan 026, unit S2 (the owner's decision of 2026-12-10): one exception, the same rule as
// scripts/pedagogy-scaffold-wording.mjs `evoOwnerApproval`: a row that is `approved` with the owner's mark on record (a
// sheet under docs/completion/ that exists and names the row) is not an E1 problem. Old value: every `approvedBy` and
// every status beginning "approved" was one. `readFile` null (a call that gives none): no exception at all.
export function checkEvoStore(name, doc, readFile = null) {
  const errs = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return [`E1: ${name} is not an object`];
  if (doc.status !== 'PROPOSED') errs.push(`E1: ${name} status is "${doc.status}", not PROPOSED`);
  if (typeof doc._about !== 'string' || !doc._about.trim()) errs.push(`E1: ${name} has no _about`);
  const walk = (v, at) => {
    if (Array.isArray(v)) { v.forEach((x, i) => walk(x, `${at}[${i}]`)); return; }
    if (!v || typeof v !== 'object') return;
    // Plan 028, unit AP (the owner's DEC-guards yes, 2026-12-10): the exception covers any item carrying the owner's
    // mark, whatever field its store uses for "approved" (status "approved" or "APPROVED …", approved true,
    // reviewed_by_owner true, an approval record). Old value: only `status === 'approved'` items, and only the keys
    // approvedBy and status.
    const markedItem = (x) => readFile !== null && x?.approvedBy !== undefined && scaffoldWording.evoOwnerApproval(x, readFile) === null;
    // A list record (triads-evo.json `experienceMapping`) approved as a whole: every entry carries the mark.
    const marked = markedItem(v) || (Array.isArray(v.entries) && v.entries.length > 0 && v.entries.every(markedItem) && v.approval !== undefined);
    for (const [k, x] of Object.entries(v)) {
      const here = `${at}.${k}`;
      if (marked && ['approvedBy', 'status', 'approved', 'reviewed_by_owner', 'approval'].includes(k)) continue;
      if (k === 'reviewed_by_owner' && x !== false) errs.push(`E1: ${name} ${here} is ${JSON.stringify(x)} (only false: plan 023 D3)`);
      if (k === 'approved' && x === true) errs.push(`E1: ${name} ${here} is true (plan 023 D3)`);
      if (k === 'approvedBy') errs.push(`E1: ${name} ${here}: only the owner approves (plan 023 D3)`);
      if (k === 'status' && typeof x === 'string' && /^approved/i.test(x)) errs.push(`E1: ${name} ${here} is "${x}" (plan 023 D3)`);
      if (k === 'decision' && (x === 'approve' || x === 'edit')) errs.push(`E1: ${name} ${here} is "${x}" (plan 023 D3)`);
      walk(x, here);
    }
  };
  walk(doc, '');
  return errs;
}

// E2: statement and question ids, their pages in the page table, and the reading bar.
export function checkEvoReading(statements, questions, table = ER_PAGE_TABLE, bar = EVO_READING_BAR, readFile = null) {
  const errs = [];
  const ids = new Set(table.map((r) => r.id));
  const seen = new Set();
  for (const s of statements.statements || []) {
    if (!/^ST-E-\d{3}$/.test(s.id ?? '')) errs.push(`E2: statement id "${s.id}" is not ST-E-<nnn>`);
    if (seen.has(s.id)) errs.push(`E2: statement id ${s.id} appears twice`);
    seen.add(s.id);
    if (typeof s.text !== 'string' || !s.text.trim()) errs.push(`E2: ${s.id} has no text`);
    for (const p of s.pages || []) {
      const m = /^lesson:E:(.+)$/.exec(p);
      if (!m || !ids.has(m[1])) errs.push(`E2: ${s.id} page "${p}" is not lesson:E:<a page of the Evolution Readiness page table>`);
    }
  }
  const texts = (statements.statements || []).map((s) => s.text).filter((t) => typeof t === 'string');
  for (const e of readingCheck(texts, bar).errs) errs.push(`E2: statements-evo.json: ${e}`);
  // Plan 028, unit SQ: the owner's one reading exception. A question whose `ownerReadingException` names its exact text
  // and quotes the owner's decision from a file that holds the quote (plan 028 section 8b: CQ-E-a4, "the full real
  // question", 131 characters) is left out of the per-string bar; every other string is held to it. Without a file
  // reader (readFile null) no exception is honoured.
  const excepted = (q) => {
    const x = q?.ownerReadingException;
    if (!x || x.text !== q.text || typeof x.source !== 'string' || typeof x.quote !== 'string' || !x.quote || readFile === null) return false;
    try { return readFile(x.source).replace(/\s+/g, ' ').includes(x.quote); } catch { return false; }
  };
  for (const q of questions.questions || []) if (q?.ownerReadingException !== undefined && !excepted(q)) errs.push(`E2: ${q.id}: its ownerReadingException does not name its text, or its quote is not in ${q.ownerReadingException?.source}`);
  const qs = (questions.questions || []).filter((q) => !excepted(q)).map((q) => q.text).filter((t) => typeof t === 'string');
  for (const e of readingCheck(qs, { maxWords: bar.maxWords, maxChars: bar.maxChars }).errs) errs.push(`E2: questions-evo.json: ${e}`);
  return errs;
}

add('E1 lesson-evolution-readiness.json and the -evo.json stores: each present and PROPOSED; nothing approved by the owner (no reviewed_by_owner true, approved status, approve or edit decision)', () => has(STORE, 'authored', 'lesson-evolution-readiness.json'), () => {
  const errs = [];
  for (const n of EVO_STORES) {
    if (!has(STORE, 'authored', n)) { errs.push(`E1: authored/${n} is missing`); continue; }
    try { errs.push(...checkEvoStore(n, readJson(path.join(STORE, 'authored', n)), (f) => readFileSync(path.join(ROOT, f), 'utf8'))); } catch (e) { errs.push(`E1: ${n} does not parse: ${e.message}`); }
  }
  if (has(STORE, 'proposed-statements-evo.json')) errs.push(...checkEvoStore('proposed-statements-evo.json', readJson(path.join(STORE, 'proposed-statements-evo.json'))));
  return errs;
});

// Plan 023, unit EC8: the words of the scaffolding (a new line; each generator's own checks, and its outputs current).
add('E8 scaffold-wording-evo.json, question-variables-evo.json and glosses-evo.json: every row a draft and within the reading bar of plan 023 D9; the chips and the keyword table are the starter variables; one context deck per investigation and one for the open pages; a gloss if and only if its word occurs; the generated tables and sheets are current', () => has(STORE, 'authored', 'glosses-evo.json'), () => [
  ...scaffoldWording.checkEvoCommitted(),
  ...glossesScript.checkEvoCommitted(),
  ...questionsScript.checkCommitted().filter((x) => x.startsWith('EC8: ')),
]);

add('E2 statements-evo.json and questions-evo.json: ids, pages in the Evolution Readiness page table, and the reading bar of plan 023 D9 (each at most 25 words and 118 characters; the statements\' mean index at most 4.74)', () => has(STORE, 'authored', 'statements-evo.json'), () =>
  checkEvoReading(readJson(path.join(STORE, 'authored', 'statements-evo.json')),
    has(STORE, 'authored', 'questions-evo.json') ? readJson(path.join(STORE, 'authored', 'questions-evo.json')) : { questions: [] },
    ER_PAGE_TABLE, EVO_READING_BAR, (f) => readFileSync(path.join(ROOT, f), 'utf8')));

// ---- Plan 023, unit EC5: Evolution Readiness's claim records, reveal, gaps, dependencies and the two generated tables
// (six new lines; the 23 lines above are unchanged). Each names its -evo file and runs that script's evo check.
const EC1 = await import('./pedagogy-claims.mjs');
const EC3 = await import('./pedagogy-reveal.mjs');
add('G1 claims-evo.json: one claim record or about entry per statement of EVO_PROPOSED_STATEMENTS; kinds, nodes, vocabulary and counterparts match the data; every true or false record settled in the model by a quote found in a saved input; BG9 flags; nothing approved', () => has(STORE, 'authored', 'claims-evo.json'), () =>
  EC1.checkEvoClaims(readJson(path.join(ROOT, EC1.EVO_CLAIMS.claims)), EC1.loadEvoContext()));
add('G3 reveal-evo.json: one entry per claim record; layer (events or state); settings, events, controls, series and regions in the Evolution Readiness vocabulary; pages among the 21 and as the page offers derive', () => has(STORE, 'authored', 'reveal-evo.json'), () =>
  EC3.checkEvoReveal(readJson(path.join(ROOT, EC3.EVO_REVEAL.reveal)), EC3.loadEvoRevealContext()));
add('G2 gaps-evo.json: each gap derived from the claim and reveal records; ids, marks, no owner mark; no forbidden word', () => has(STORE, 'authored', 'gaps-evo.json'), () =>
  G2.checkEvoGaps(readJson(path.join(ROOT, G2.EVO_GAPS.gaps)), G2.loadEvoContext()));
add('G4 dependencies-evo.json: the learning-point edges carried to claims, every one order-only; the experience EXP-E-ran has a reader; no cycle; no forbidden word', () => has(STORE, 'authored', 'dependencies-evo.json'), () =>
  G4.checkEvoDependencies(readJson(path.join(ROOT, G4.EVO_DEPS.deps)), G4.loadEvoContext()));
add('G6 claim-map-evo.ts: the generated Evolution Readiness claims map is what the generator writes from claims-, reveal- and dependencies-evo.json', () => has(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-map-evo.ts'), () => G6.checkEvoCommitted());
add('G8 claim-paths-evo.ts: the generated Evolution Readiness paths table is what the generator writes from dependencies-, triads- and claims-evo.json', () => has(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-paths-evo.ts'), () => G8.checkEvoCommitted());
// Plan 023, unit EC9 (a new line; G14's line above keeps its text): Evolution Readiness's affordances and page tours.
add('G14 affordances-evo.json: every G3 item of reveal-evo.json has one affordance, a wordless tour on targets every page it lists draws (ER_ANCHORS_BY_MODEL, the region field) or a stated reason; one page tour per curriculum page ending goHome; PROPOSED; claim-affordances-evo.ts and affordance-tours-evo.md are what the generator writes', () => has(STORE, 'authored', 'affordances-evo.json'), () => G14.checkEvoCommitted());

// Plan 023, unit EC6: the family's triads and sign wordings of Evolution Readiness (one new line; the lines above are
// unchanged). The old G13 line iterates G13.SIMS, which Evolution Readiness does not join; this line runs checkTriads
// through the curriculum's own context, the rules only it has, and the two generated tables' currency.
const G13T = await import('./pedagogy-triads-table.mjs');
const G13S = await import('./pedagogy-sign-wordings-table.mjs');
add('G13 triads-evo.json: every claim record served by a triad or given a reason; each triad a target, a rival and a companion, "approved" false; statement ids in the table and never copied; the disagree rule; truth as G1; no sign in the first person; the mechanism rule; sign wordings and proposals PROPOSED, within the reading bar of plan 023 D9, shown to no student; triads-evo.ts and sign-wordings-evo.ts are what the generators write', () => has(STORE, 'authored', 'triads-evo.json'), () => [
  ...G13.checkEvoTriads(readJson(path.join(ROOT, G13.EVO_TRIADS.triads)), G13.loadEvoContext()),
  ...G13T.checkEvoCommitted(),
  ...G13S.checkEvoCommitted(),
]);

// Plan 030, unit U3: the intro triads (one new line; the lines above are unchanged), checked by
// scripts/pedagogy-intro-triads.mjs (IT1 to IT12), with its owner sheet current; unit U4: and the generated table
// (packages/contracts/src/statements/intro-triads.ts) is what scripts/pedagogy-intro-triads-table.mjs writes.
const IT = await import('./pedagogy-intro-triads.mjs');
const ITT = await import('./pedagogy-intro-triads-table.mjs');
add('IT intro-triads.json: three approved statements per row, each a G1 claim true or false, one run, offered in full on the activity\'s first model page, a computable reader, the mechanism rule, no first person, short, not all false, at most one setting change, a true sign a default run supports; achievable (IT13: every sign\'s authored surface on the page, one run at the page\'s own settings); a withdrawn row kept with its record; ids only; the owner sheet and intro-triads.ts are what the scripts write', () => has(STORE, 'authored', 'intro-triads.json'), () => [...IT.checkIntroCommitted(), ...ITT.checkIntroTableCommitted()]);

export function runAll() {
  const results = [];
  for (const c of CHECKS) {
    if (!c.applies()) { results.push({ name: c.name, skipped: true, errs: [] }); continue; }
    let errs;
    try { errs = c.run(); } catch (e) { errs = [`${c.name}: threw ${e.message}`]; }
    results.push({ name: c.name, skipped: false, errs });
  }
  return results;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const results = runAll();
  let bad = 0;
  for (const r of results) {
    if (process.argv.includes('--list')) console.log(`${r.skipped ? 'skip' : r.errs.length ? 'FAIL' : 'ok  '} ${r.name}`);
    for (const e of r.errs.slice(0, 50)) console.error(e);
    if (r.errs.length > 50) console.error(`… and ${r.errs.length - 50} more`);
    bad += r.errs.length;
  }
  if (bad) { console.error(`${bad} problem(s)`); process.exit(1); }
  console.log(`pedagogy-check: ${results.filter((r) => !r.skipped).length} check(s) passed, ${results.filter((r) => r.skipped).length} skipped`);
}
