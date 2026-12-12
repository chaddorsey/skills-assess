#!/usr/bin/env node
// Plan 030 round 2, Part 2 (docs/completion/030-R2.md): the SYSTEMATIC SEARCH for achievable intro rows. For each page
// of the intro scope (the curriculum's first INTRO_SCOPE_MODEL_PAGES model pages, read from
// apps/activity/src/evidence/intro-sequence.ts; or the pages given), it lists EVERY approved statement of the
// curriculum's table with what it has and lacks as an intro sign on that page -- G1 truth (IT3), one run (IT4), offered
// in full (IT5), a computable reader (IT6), an authored surface on the page and the page's one run (IT13) -- groups the
// signs that qualify by the run that settles them, and lists every three-sign row among them that passes the whole check
// (scripts/pedagogy-intro-triads.mjs checkIntroRows). It writes nothing: it prints markdown.
//   node scripts/pedagogy-intro-triads-search.mjs [--curriculum geo-flood-678] [--pages a1p7,a2p1]
// With HAZBOT_FLOOD_B1=<dir with curves.json> (the data side's plan 015 unit B1 output, analysis/b1-out; never in the
// repo), each flood run is also shown with the measured flooded acres of real students' runs of that set-up on that
// page (curves.json key page|rain|days|start: n runs, peak acres, peak hour). Read only; optional.
// Plan 030 round 4 (docs/completion/030-R4.md): the candidates also include the curriculum's INTRO-ONLY statements (the
// intro file's own table, IT16), and a sign's hold is its intro-only condition where the file's rows carry one (IT15).
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { statusOf } from './pedagogy/reader-status.mjs';
import { loadIntroContext, revealOf, signText, offeredPagesOf, achievableOn, recipeText, checkIntroRows, activityOf, introScopeSize, isIntroStatement, truthOf, readerKindsOf } from './pedagogy-intro-triads.mjs';

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');

const DAYS = { short: 1, medium: 2, long: 3, 'very long': 4 };
function measured(curves, page, rc) {
  if (!curves || !rc) return null;
  const key = `${page}|${rc['rain-amount']}|${DAYS[rc['storm-length']]}|${rc['starting-water-level']}`;
  const c = curves.find((x) => x.key === key);
  return c ? `${key}: ${c.n} real runs, peak ${Math.round(c.peakArea)} acres at hour ${c.peakHour}` : `${key}: no real run`;
}

// One statement on one page: { id, truth, lacks: [..], recipe }.
export function signOnPage(id, page, ctx) {
  const lacks = [];
  const intro = isIntroStatement(id, ctx);
  const g1 = intro ? { trueInModel: truthOf(id, ctx) } : ctx.claims.get(id);
  const truth = g1 ? g1.trueInModel : ctx.about.has(id) ? 'about' : 'no G1 record';
  if (truth !== true && truth !== false) lacks.push(`a truth value (IT3: ${JSON.stringify(truth)})`);
  const rv = revealOf(id, ctx);
  if (!rv || rv.cannotShow) lacks.push('a reveal a run can show (IT4)');
  else if (!(rv.comparison === 'within-run' && rv.minimumRuns === 1)) lacks.push(`one run (IT4: ${rv.comparison}, ${rv.minimumRuns} runs)`);
  else if (!(rv.availableOn || []).some((a) => a.page === page && a.offers === 'all')) lacks.push(`the page's offer (IT5: ${(rv.availableOn || []).find((a) => a.page === page)?.offers ?? 'none'}${(rv.availableOn || []).find((a) => a.page === page)?.missing ? `, missing ${(rv.availableOn || []).find((a) => a.page === page).missing.join('; ')}` : ''})`);
  if (intro ? !readerKindsOf(ctx.curriculum).includes(ctx.introStatements.get(id).reader?.kind) : statusOf(ctx.readers, ctx.info.reader, id) !== 'computable') lacks.push(`a computable reader (IT6: ${intro ? ctx.introStatements.get(id).reader?.kind : statusOf(ctx.readers, ctx.info.reader, id)})`);
  let recipe = null;
  if (rv && !rv.cannotShow) {
    const a = achievableOn([id], page, ctx);
    recipe = a.recipe;
    for (const r of a.reasons) lacks.push(r.startsWith(`${id} names no surface`) ? 'an authored surface (IT13)' : `IT13: ${r}`);
  }
  return { id, truth, lacks, recipe };
}

export function searchPage(page, ctx) {
  const ids = [...[...ctx.table.keys()].filter((id) => ctx.approved.has(id)).sort(), ...[...(ctx.introStatements?.keys() ?? [])].sort()];
  const signs = ids.map((id) => signOnPage(id, page, ctx));
  const ok = signs.filter((s) => s.lacks.length === 0);
  const groups = new Map();
  for (const s of ok) {
    const k = recipeText(s.recipe);
    groups.set(k, [...(groups.get(k) ?? []), s.id]);
  }
  const rows = [];
  for (let i = 0; i < ok.length; i++) for (let j = i + 1; j < ok.length; j++) for (let k = j + 1; k < ok.length; k++) {
    const r = { id: 'IF-99', activity: activityOf(page), signs: [ok[i].id, ok[j].id, ok[k].id], why: 'search', status: 'PROPOSED' };
    // Mechanism records are the author's; the search reports a row needing one as passing if only IT7 fails.
    const errs = checkIntroRows(ctx.curriculum, [r], ctx).filter((e) => !e.includes('IT7:'));
    if (!errs.length && offeredPagesOf(r, ctx).includes(page) && achievableOn(r.signs, page, ctx).ok) rows.push(r.signs);
  }
  return { page, signs, groups, rows };
}

export function renderSearch(curriculum, pages, ctx, curves = null) {
  const L = [`# Intro triads: the search on ${curriculum}, pages ${pages.join(', ')}`, ''];
  for (const page of pages) {
    const { signs, groups, rows } = searchPage(page, ctx);
    const run = ctx.pageRun(page);
    L.push(`## ${page}`, '');
    L.push(`The page's run (IT13): ${run ? Object.entries(run).map(([k, v]) => `${k} ${v.allowed.join('/')} (${v.why})`).join('; ') : 'no page-run table'}.`, '');
    L.push('| Statement | Reads | Truth | Qualifies? What it lacks |', '|---|---|---|---|');
    for (const s of signs) L.push(`| ${s.id}${isIntroStatement(s.id, ctx) ? ' (intro-only)' : ''} | ${(signText(s.id, ctx) ?? '').replace(/\|/g, '\\|')} | ${JSON.stringify(s.truth)} | ${s.lacks.length ? s.lacks.join('; ').replace(/\|/g, '\\|') : `YES; one run: ${recipeText(s.recipe)}`} |`);
    L.push('');
    L.push('Signs that qualify, grouped by the one run that settles them:', '');
    if (!groups.size) L.push('- none');
    for (const [k, ids] of groups) {
      const m = measured(curves, page, signs.find((s) => s.id === ids[0]).recipe);
      L.push(`- ${k}: ${ids.join(', ')}${m ? ` (measured: ${m})` : ''}`);
    }
    L.push('', `Three-sign rows that pass IT1-IT13 (IT7's mechanism record aside; IT14 is the page's being in scope): ${rows.length ? rows.map((r) => r.join(' / ')).join('; ') : 'NONE'}.`, '');
  }
  return `${L.join('\n').trimEnd()}\n`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (name) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : null; };
  const curriculum = arg('--curriculum') ?? 'geo-flood-678';
  const ctx = loadIntroContext(curriculum);
  if (!ctx) { console.error(`intro triads search: no curriculum ${curriculum}`); process.exit(1); }
  const pages = arg('--pages')?.split(',') ?? ctx.pageOrder.slice(0, introScopeSize());
  const dir = process.env.HAZBOT_FLOOD_B1;
  const curves = dir && existsSync(path.join(dir, 'curves.json')) ? JSON.parse(readFileSync(path.join(dir, 'curves.json'), 'utf8')) : null;
  process.stdout.write(renderSearch(curriculum, pages, ctx, curves));
}
