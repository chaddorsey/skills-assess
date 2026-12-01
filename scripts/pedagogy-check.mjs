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
