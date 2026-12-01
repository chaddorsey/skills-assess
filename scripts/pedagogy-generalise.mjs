#!/usr/bin/env node
// P9 (plan 2026-12-01-006): fill `generalises_to` in the teacher-guidance store.
//   node scripts/pedagogy-generalise.mjs   write docs/pedagogy/store/authored/generalises.json,
//                                          then rerun scripts/pedagogy-guidance.mjs
// Each entry generalises to one framework move (FRAMEWORK.md part 2) and one inquiry phase
// (part 1), by the two rule tables below. The tables are the inference; they are P9's and
// are stated in FRAMING.md. An entry whose move has no rule gets no value, and the check fails.
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { ROOT, STORE, readJson } from './pedagogy/lib.mjs';

// Teacher move (P6) -> framework move.
export const MOVE_RULES = {
  'frame': 'orient', 'connect to background': 'orient', 'orient to the interface': 'orient',
  // Background science for the teacher is not a move toward the student: it stays with the teacher (FRAMEWORK.md part 8).
  'teacher background': 'teacher', 'give the teacher background': 'teacher',
  'elicit a prediction': 'elicit', 'surface a rival idea': 'rival',
  'ask for evidence': 'evidence', 'redirect to the model': 'evidence',
  'prompt comparison': 'compare', 'prompt control of variables': 'compare',
  'press for reasoning': 'reason', 'check understanding': 'check', 'extend': 'extend', 'discuss as a class': 'class',
};
// Trigger -> inquiry phase; the move can override (elicit -> wonder and predict, compare -> compare, extend -> extend).
export function phaseOf(e) {
  const fm = MOVE_RULES[e.move];
  if (fm === 'elicit') return 'wonder and predict';
  // Review fix (P12, 2026-12-01): a comparison, evidence or reasoning move triggered before a run is
  // planning the test, not comparing results; the first rule table let the move win over the trigger.
  if (/before a run/.test(e.trigger || '') && ['compare', 'evidence', 'reason'].includes(fm)) return 'plan a test';
  if (fm === 'compare') return 'compare';
  if (fm === 'extend') return 'extend';
  if (fm === 'teacher') return 'orient';
  const t = e.trigger || '';
  if (/before the activity|start of a page/.test(t)) return 'orient';
  if (/before a run/.test(t)) return fm === 'orient' ? 'orient' : 'plan a test';
  if (/during a run|student behaviour/.test(t)) return 'run and observe';
  if (/after a run/.test(t)) return 'compare';
  if (/wrong answer/.test(t)) return 'revise';
  if (/at a question/.test(t)) return 'explain with evidence';
  if (/end of a page|after the activity/.test(t)) return 'revise';
  return 'explain with evidence';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const g = readJson(path.join(STORE, 'teacher-guidance.json'));
  const out = {}; const unmapped = new Set();
  for (const e of g.entries) {
    const move = MOVE_RULES[e.move];
    if (!move) { unmapped.add(e.move); continue; }
    out[e.id] = { move, phase: phaseOf(e), basis: 'inferred', inferred_from: `P9 rule tables in scripts/pedagogy-generalise.mjs: move "${e.move}", trigger "${e.trigger}"` };
  }
  writeFileSync(path.join(STORE, 'authored', 'generalises.json'), JSON.stringify(out, null, 1) + '\n');
  execFileSync('node', [path.join(ROOT, 'scripts', 'pedagogy-guidance.mjs')], { stdio: 'inherit' });
  if (unmapped.size) { console.error('moves with no rule:', [...unmapped].join(', ')); process.exit(1); }
  console.log(Object.keys(out).length, 'entries generalised');
}
