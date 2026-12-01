#!/usr/bin/env node
// P11 (plan 2026-12-01-006): the generated tables of docs/pedagogy/FRAMEWORK.md.
//   node scripts/pedagogy-framework.mjs          rewrite the blocks between the markers
//   node scripts/pedagogy-framework.mjs --check  exit 1 if a block would change
// Block MOVES (part 2): each framework move with the count of teacher-guidance entries behind it per
//   module (from `generalises_to`, P9), the teacher moves it generalises, and the phases they fall in.
// Block INTERFACE (part 4): per target kind, the actions that exist per simulation (surface.json).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PED, STORE, MODULES, readJson } from './pedagogy/lib.mjs';
import { MOVE_RULES } from './pedagogy-generalise.mjs';

const AB = { 'wildfire-model': 'W', 'flooding-model': 'F', 'connected-bio-spaces': 'C' };
export const FRAMEWORK_MOVES = ['orient', 'elicit', 'rival', 'evidence', 'compare', 'reason', 'check', 'extend', 'class', 'teacher'];
export function movesBlock() {
  const g = readJson(path.join(STORE, 'teacher-guidance.json'));
  const lines = ['| Framework move | Teacher moves it generalises | Wildfire | Flood | Connected Bio | Scope | Phases (entries) |', '|---|---|---|---|---|---|---|'];
  for (const fm of FRAMEWORK_MOVES) {
    const es = g.entries.filter((e) => e.generalises_to?.move === fm);
    const c = Object.fromEntries(MODULES.map((m) => [m, es.filter((e) => e.module === m).length]));
    const present = MODULES.filter((m) => c[m] > 0);
    const scope = present.length === 1 ? `module-specific (${AB[present[0]]})` : present.length === 0 ? 'no entries' : 'general';
    const tm = [...new Set(es.map((e) => e.move))].sort().join('; ') || Object.entries(MOVE_RULES).filter(([, v]) => v === fm).map(([k]) => k).join('; ');
    const ph = {}; es.forEach((e) => { ph[e.generalises_to.phase] = (ph[e.generalises_to.phase] || 0) + 1; });
    lines.push(`| **${fm}** | ${tm} | ${c['wildfire-model']} | ${c['flooding-model']} | ${c['connected-bio-spaces']} | ${scope} | ${Object.entries(ph).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')} |`);
  }
  lines.push('', `Total entries: ${g.entries.length} (wildfire ${g.entries.filter((e) => e.module === 'wildfire-model').length}, flood ${g.entries.filter((e) => e.module === 'flooding-model').length}, Connected Bio ${g.entries.filter((e) => e.module === 'connected-bio-spaces').length}).`);
  return lines.join('\n');
}
const KINDS = [
  ['a control', (s) => s.anchors, ['lookAt', 'pointAt', 'pulse', 'cover', 'hold']],
  ['a region of the model', (s) => s.regions, ['lookAt', 'pointAt', 'view', 'highlight']],
  ['a graph series or point', (s) => s.graph_series, ['lookAt', 'pointAt', 'openGraph', 'setGraphRange', 'highlightGraph']],
  ['a run', () => [], []],
  ['a saved run (plan 005)', () => [], []],
  ["the student's own claim", () => [], []],
  ['a prompt', () => ['prompt', 'thinking'], ['say', 'setPrompt']],
];
export function interfaceBlock() {
  const sf = readJson(path.join(STORE, 'surface.json'));
  const lines = ['| Target kind | Wildfire | Flood | Connected Bio |', '|---|---|---|---|'];
  for (const [kind, ids, acts] of KINDS) {
    const cells = MODULES.map((m) => {
      const s = sf.sims[m];
      if (kind === 'a run') return s.capabilities.runLifecycle ? `runs derived${s.capabilities.engine ? ' with engine facts' : ', no facts'}; no action targets a run` : '**none**: no run is derived';
      if (kind.startsWith('a saved run')) return '**none** (plan 005 not built)';
      if (kind.startsWith("the student's")) return s.capabilities.engine ? 'thinking box (engine); no statement surface' : '**none**';
      const list = ids(s); const ok = acts.filter((a) => s.actions[a]?.works);
      return list.length ? `${list.length} id(s): ${ok.join(', ') || 'no action'}${acts.filter((a) => !s.actions[a]?.works).length ? `; not ${acts.filter((a) => !s.actions[a]?.works).join(', ')}` : ''}` : '**none**';
    });
    lines.push(`| ${kind} | ${cells.join(' | ')} |`);
  }
  return lines.join('\n');
}
export function ladderBlock() {
  const sc = readJson(path.join(STORE, 'scaffolds.json'));
  const rungs = ['glance', 'indicate', 'emphasise', 'reveal', 'focus', 'ask', 'tell'];
  const lines = ['| Module | Cards | Rungs on cards | ' + rungs.join(' | ') + ' | Rungs realisable today | Rungs marked needs |', '|---|---|---|' + rungs.map(() => '---|').join('') + '---|---|'];
  for (const m of MODULES) {
    const cs = sc.cards.filter((c) => c.module === m); const rs = cs.flatMap((c) => c.ladder);
    const needs = rs.filter((r) => [].concat(r.target ?? [], r.action ?? []).some((x) => String(x).startsWith('needs:'))).length;
    lines.push(`| ${m} | ${cs.length} | ${rs.length} | ${rungs.map((n) => rs.filter((r) => r.rung === n).length).join(' | ')} | ${rs.length - needs} | ${needs} |`);
  }
  lines.push('', 'A rung is "realisable today" when its target and action are both `surface.json` ids that work for that simulation (checked by `scripts/pedagogy-check.mjs`, P10).');
  return lines.join('\n');
}
const blocks = { MOVES: movesBlock, INTERFACE: interfaceBlock, LADDER: ladderBlock };
if (import.meta.url === `file://${process.argv[1]}`) {
  const f = path.join(PED, 'FRAMEWORK.md');
  let md = readFileSync(f, 'utf8'); const before = md;
  for (const [name, fn] of Object.entries(blocks)) {
    const a = name === 'LADDER' ? '<!-- BEGIN LADDER (filled from scaffolds.json after P10) -->' : `<!-- BEGIN ${name} (generated by scripts/pedagogy-framework.mjs) -->`, b = `<!-- END ${name} -->`;
    const i = md.indexOf(a), j = md.indexOf(b);
    if (i < 0 || j < 0) throw new Error(`FRAMEWORK.md lacks the ${name} markers`);
    md = md.slice(0, i + a.length) + '\n\n' + fn() + '\n\n' + md.slice(j);
  }
  if (process.argv.includes('--check')) { if (md !== before) { console.error('FRAMEWORK.md blocks would change'); process.exit(1); } }
  else writeFileSync(f, md);
}
