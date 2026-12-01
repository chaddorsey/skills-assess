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
export const RESPONSES = ['agree and support', 'disagree and refute', 'wonder and test'];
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
