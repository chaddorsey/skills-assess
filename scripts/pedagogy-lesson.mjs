#!/usr/bin/env node
// P5 (plan 2026-12-01-006): the lesson store.
//   node scripts/pedagogy-lesson.mjs          write docs/pedagogy/store/lesson.json and <module>/LESSON.md
//   node scripts/pedagogy-lesson.mjs --check  exit 1 if either would change
// Two inputs:
//  - generated here from the sequence JSON (via scripts/pedagogy-te.mjs's walk) and surface.json:
//    every simulation page, and every item the student produces on it (answers, open responses,
//    snapshots, simulation use), with whether the Hazbot page's record captures it;
//  - authored, one file per module, docs/pedagogy/store/authored/lesson-<module>.json:
//    learning points, and per page the inquiry type, background, scaffolds and learning points.
// Every item carries `basis` (verbatim | paraphrase | inferred) and a source; the check
// (scripts/pedagogy-check.mjs) finds every verbatim text in its source file.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, STORE, PED, LESSON_MODULES, NO_SEQUENCE_MODULES, readJson } from './pedagogy/lib.mjs';
import { walk, htmlText } from './pedagogy-te.mjs';

// Plan 023, unit EC2: 'evolution-readiness': 'E' (was the three modules only).
const ABBR = { 'wildfire-model': 'W', 'flooding-model': 'F', 'connected-bio-spaces': 'C', 'evolution-readiness': 'E' };
// Plan 023, unit EC2: the page table of a module with no sequence JSON (lib.mjs NO_SEQUENCE_MODULES).
const PAGE_TABLES = { 'evolution-readiness': { file: 'packages/contracts/src/sims/evolution-readiness-page-table.ts', table: 'ER_PAGE_TABLE' } };
const pageTableOf = async (m) => (await import(pathToFileURL(path.join(ROOT, PAGE_TABLES[m].file)).href))[PAGE_TABLES[m].table];
const TABLES = Object.fromEntries(await Promise.all(Object.keys(PAGE_TABLES).map(async (m) => [m, await pageTableOf(m)])));

// Plan 023, unit EC2: the pages of a module with no sequence JSON: one per key of the authored file's `pages`, which
// must be an id of the module's page table, in the table's order. The record's evidence is not listed (surface.json
// has no entry for the module; plan 022 owns the simulation's vocabulary).
function tablePages(m, authored) {
  const rows = TABLES[m];
  const keys = Object.keys(authored.pages || {});
  for (const k of keys) if (!rows.some((r) => r.id === k)) throw new Error(`lesson-${m}.json: page "${k}" is not in ${PAGE_TABLES[m].file}`);
  return rows.filter((r) => keys.includes(r.id)).map((r) => {
    const a = authored.pages[r.id];
    return { id: `lesson:${ABBR[m]}:${r.id}`, module: m, page: r.id, page_ref: r.id.toUpperCase(), title: `${r.activityTitle}: ${r.incarnation}`,
      inquiry: a.inquiry ?? null, learning_points: a.learning_points ?? [], background: a.background ?? [], scaffolds: a.scaffolds ?? [],
      evidence: [], student_evidence: NO_EVIDENCE };
  });
}
const NO_EVIDENCE = 'no student evidence yet';
const parse = (s) => { try { return JSON.parse(s); } catch { return {}; } };
const QUESTION_KINDS = { 'Multiple Choice': 'answer (multiple choice)', 'Open Response': 'open response', 'Image Question': 'snapshot or drawing',
  'Fill in the Blank': 'answer (fill in the blank)', 'Labbook': 'snapshot or drawing' };

function simEvidence(m, surface, embed) {
  const s = surface.sims[m];
  const events = s.recorded_events.map((e) => e.name);
  const base = { kind: 'simulation use', basis: 'inferred', source: 'docs/pedagogy/store/surface.json', locator: `sims.${m}`,
    inferred_from: 'surface.json (P4): capabilities and recorded events of this simulation; embed flags from the sequence JSON', captured_by_record: true };
  const saved = embed && embed.enable_learner_state === true;
  if (m === 'wildfire-model') return { ...base, text: 'Runs (setup and outcome), derived engine facts, and the events the record keeps', record: ['runs', 'engine facts', 'events'], events };
  if (m === 'flooding-model') return { ...base, text: 'Runs (setup and outcome, derived by the flood adapter) and the events the record keeps; no derived facts', record: ['runs', 'events'], events };
  return { ...base, text: `The student's moves in the simulation (the logged actions); no runs or facts are derived${saved ? '; the Activity Player saves the simulation state (enable_learner_state)' : ''}`, record: ['events'], events };
}

export function build() {
  const surface = readJson(path.join(STORE, 'surface.json'));
  const lps = [], pages = [], modules = {};
  for (const m of LESSON_MODULES) {
    const f = path.join(STORE, 'authored', `lesson-${m}.json`);
    const authored = existsSync(f) ? readJson(f) : { learning_points: [], pages: {} };
    // Plan 023, unit EC2: a module with no sequence JSON and an empty authored file adds nothing (not even `modules`).
    if (NO_SEQUENCE_MODULES.has(m) && !(authored.learning_points || []).length && !Object.keys(authored.pages || {}).length) continue;
    for (const lp of authored.learning_points || []) lps.push({ module: m, ...lp });
    modules[m] = { fading: authored.fading ?? [], notes: authored.notes ?? [] };
    if (NO_SEQUENCE_MODULES.has(m)) { pages.push(...tablePages(m, authored)); continue; }
    const w = walk(m);
    for (const pg of w.pages.filter((p) => p.sim)) {
      const a = (authored.pages || {})[pg.pid] || {};
      const evidence = [];
      for (const { e } of pg.items) {
        if (e.type !== 'ManagedInteractive') continue;
        const lib = e.library_interactive?.data?.name || 'unknown';
        if (!QUESTION_KINDS[lib]) continue;
        const st = parse(e.authored_state);
        evidence.push({ id: `ev:${ABBR[m]}:${pg.pid}:${String(e.ref_id).split('-')[0]}`, kind: QUESTION_KINDS[lib], text: htmlText(st.prompt || st.text || ''),
          correct: Array.isArray(st.choices) ? st.choices.filter((c) => c.correct).map((c) => htmlText(c.content || '')) : [],
          hidden: !!e.is_hidden, basis: 'verbatim', source: `docs/pedagogy/${m}/PAGES.md`, locator: e.ref_id,
          captured_by_record: false, capture_note: 'The answer stays in the Activity Player; the Hazbot page embeds the simulation only and its record does not see the question.' });
      }
      const embed = pg.items.map(({ e }) => e).find((e) => e.type === 'MwInteractive');
      evidence.push({ id: `ev:${ABBR[m]}:${pg.pid}:sim`, ...simEvidence(m, surface, embed) });
      pages.push({ id: `lesson:${ABBR[m]}:${pg.pid}`, module: m, page: pg.pid, page_ref: pg.ref, title: pg.title,
        inquiry: a.inquiry ?? null, learning_points: a.learning_points ?? [], background: a.background ?? [], scaffolds: a.scaffolds ?? [],
        evidence, student_evidence: m === 'wildfire-model' ? (a.student_evidence ?? []) : NO_EVIDENCE });
    }
  }
  return { _about: 'Plan 006, P5: what each simulation page teaches and what the student produces. Generated by scripts/pedagogy-lesson.mjs from the sequence JSON, surface.json and docs/pedagogy/store/authored/lesson-<module>.json; do not edit.', modules, learning_points: lps, pages };
}
const SEQ_FILE = { 'wildfire-model': 'docs/inputs/concord-sequence-830.json' };

const lineItem = (x) => `${x.text} *(${x.basis}; ${x.source}${x.locator ? `, ${x.locator}` : ''}${x.inferred_from ? `; from ${x.inferred_from}` : ''})*`;
export function renderMd(m, data) {
  const out = [`# Lesson store — ${m}`, '', 'Generated by `node scripts/pedagogy-lesson.mjs` from `docs/pedagogy/store/lesson.json` (plan 006, unit P5). Do not edit; edit `docs/pedagogy/store/authored/lesson-' + m + '.json`.', '',
    'Every item says whether it is `verbatim`, `paraphrase` or `inferred`, and where it comes from.', '', '## Key learning points', ''];
  for (const kind of ['content', 'practice', 'reasoning']) {
    const list = data.learning_points.filter((l) => l.module === m && l.kind === kind);
    if (!list.length) continue;
    out.push(`### ${kind[0].toUpperCase() + kind.slice(1)}`, '');
    for (const l of list) out.push(`- **${l.id}** ${lineItem(l)}`);
    out.push('');
  }
  const mod = data.modules[m] || { fading: [], notes: [] };
  if (mod.fading.length) { out.push('## How the scaffolds fade across the sequence', ''); for (const x of mod.fading) out.push(`- ${lineItem(x)}`); out.push(''); }
  if (mod.notes.length) { out.push('## Notes', ''); for (const x of mod.notes) out.push(`- ${lineItem(x)}`); out.push(''); }
  out.push('## Simulation pages', '');
  for (const p of data.pages.filter((x) => x.module === m)) {
    out.push(`### ${p.page_ref} — ${p.title} (\`${p.id}\`)`, '');
    if (p.inquiry) out.push(`**Inquiry type:** ${p.inquiry.type}${p.inquiry.proposal ? ' (**proposal**)' : ''}. ${lineItem({ ...p.inquiry, text: p.inquiry.reason })}`, '');
    out.push(`**Learning points:** ${p.learning_points.join(', ') || '(none)'}`, '');
    if (p.background.length) { out.push('**Background supplied or assumed:**', ''); for (const b of p.background) out.push(`- ${lineItem(b)}`); out.push(''); }
    if (p.scaffolds.length) { out.push('**Scaffolds in the student-facing material:**', ''); for (const s of p.scaffolds) out.push(`- [${s.kind}] ${lineItem(s)}`); out.push(''); }
    out.push('**Student-generated evidence:**', '', '| Item | Kind | Prompt or content | Captured by our record |', '|---|---|---|---|');
    for (const e of p.evidence) out.push(`| \`${e.id}\` | ${e.kind} | ${e.text.replace(/\n/g, ' ').replace(/\|/g, '\\|').slice(0, 220)}${e.correct?.length ? ` (marked correct: ${e.correct.join('; ').replace(/\|/g, '\\|')})` : ''} | ${e.captured_by_record ? `yes: ${e.record.join(', ')}` : 'no'} |`);
    out.push('', `**Evidence from students:** ${typeof p.student_evidence === 'string' ? p.student_evidence : p.student_evidence.length ? '' : 'none recorded here'}`, '');
    if (Array.isArray(p.student_evidence)) for (const s of p.student_evidence) out.push(`- ${lineItem(s)}`);
    out.push('');
  }
  return out.join('\n') + '\n';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const data = build();
  const files = { 'docs/pedagogy/store/lesson.json': JSON.stringify(data, null, 1) + '\n' };
  // Plan 023, unit EC2: every module the store holds (was `for (const m of MODULES)`; the three are always there).
  for (const m of Object.keys(data.modules)) files[`docs/pedagogy/${m}/LESSON.md`] = renderMd(m, data);
  let bad = 0;
  for (const [f, t] of Object.entries(files)) {
    const p = path.join(ROOT, f);
    if (process.argv.includes('--check')) { if (!existsSync(p) || readFileSync(p, 'utf8') !== t) { console.error(`would change: ${f}`); bad++; } }
    // Plan 023, unit EC2: a new module's folder (docs/pedagogy/evolution-readiness/) is made on its first write.
    else { mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, t); }
  }
  if (bad) process.exit(1);
  console.log(`${data.pages.length} pages, ${data.learning_points.length} learning points, ${data.pages.reduce((n, p) => n + p.evidence.length, 0)} evidence items`);
}
