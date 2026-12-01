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

// ---- Runner -------------------------------------------------------------------
const CHECKS = [];
const add = (name, applies, run) => CHECKS.push({ name, applies, run });
const has = (...p) => existsSync(path.join(...p));

add('P0 register covers every scanned URL', () => has(PED, 'SOURCES.md'), () => {
  const md = readFileSync(path.join(PED, 'SOURCES.md'), 'utf8');
  const p2 = has(ROOT, 'docs', 'completion', 'P2.md');
  return checkRegister([...scanAll().keys()], registerRows(md), { p2 });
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
