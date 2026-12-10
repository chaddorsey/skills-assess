#!/usr/bin/env node
// Plan 012, units G6 and G7: write the claims map as a contracts table, one per simulation.
//   node scripts/pedagogy-claims-map-table.mjs [out.ts]
// Default out: packages/contracts/src/claims/claim-map.ts.
//
// Inputs (read, never written), per simulation:
//  - docs/pedagogy/store/authored/claims-<sim>.json (G1, owner-reviewed): the claim records;
//  - docs/pedagogy/store/authored/reveal-<sim>.json (G3, owner-reviewed): one reveal entry per record;
//  - docs/pedagogy/store/authored/dependencies-<sim>.json (G4, owner-reviewed): the experience and skill vocabulary.
// What is copied: ids, kinds, the relation's causes, outcome and condition variable, truth in the model, the
// counterparts' ids, the reveal conditions (vary with together and either, hold, read without its plain words,
// minimumRuns, availableOn; a vary item's anyTwo is not copied: the fold already lists each pair of different groups),
// cannotShow and partCannotShow reasons, the pages of instructionCannotReveal (plan 015 015-F1), the seen-enough
// condition where an entry has one (plan 018 F1), and each
// experience's detectability with its `after` or `never`. Plain
// words, notes, flags and bases are not copied: nothing here is shown to a student.
//
// Fails (exit 1), naming the record, if:
//  - a claim record has no reveal entry, or a reveal entry no claim record;
//  - a reveal entry is none of: conditions, seeCounterpart, cannotShow; or a seeCounterpart names no claim record;
//  - a vary or hold item names neither a setting nor a tool; a hold has neither `same: true` nor `values`;
//  - an experience's `detectable` is not today, after or never.
// Output bytes depend on the inputs only (records in the claims file's order, experiences in the dependency file's).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';

export const DEFAULT_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-map.ts');
export const TABLES = [
  { sim: 'wildfire-model', short: 'wildfire', name: 'WILDFIRE_CLAIM_MAP' },
  { sim: 'flooding-model', short: 'flood', name: 'FLOOD_CLAIM_MAP' },
];
export const inputsOf = (short) => ({
  claims: `docs/pedagogy/store/authored/claims-${short}.json`,
  reveal: `docs/pedagogy/store/authored/reveal-${short}.json`,
  deps: `docs/pedagogy/store/authored/dependencies-${short}.json`,
});

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');

function itemOf(x, label) {
  if (typeof x.setting === 'string') return { item: 'setting', id: x.setting };
  if (typeof x.tool === 'string') return { item: 'tool', id: x.tool };
  throw new Error(`${label}: names neither a setting nor a tool`);
}

const partOf = (p) => (p ? { what: String(p.what), reason: String(p.reason) } : null);

export function revealOf(entry, ids, label) {
  if (entry.cannotShow) return { kind: 'cannot-show', reason: String(entry.cannotShow.reason) };
  if (entry.seeCounterpart) {
    if (!ids.has(entry.seeCounterpart)) throw new Error(`${label}: seeCounterpart ${entry.seeCounterpart} is not a claim record`);
    return { kind: 'see-counterpart', counterpart: entry.seeCounterpart, partCannotShow: partOf(entry.partCannotShow) };
  }
  if (!entry.comparison) throw new Error(`${label}: has no conditions, seeCounterpart or cannotShow`);
  return {
    kind: 'conditions',
    comparison: entry.comparison,
    vary: (entry.vary || []).map((v, i) => ({ ...itemOf(v, `${label} vary ${i}`), compare: v.compare.map((g) => [...g]), together: v.together === true, either: v.either === true })),
    hold: (entry.hold || []).map((h, i) => {
      const it = itemOf(h, `${label} hold ${i}`);
      if (h.same === true) return { ...it, same: true };
      if (Array.isArray(h.values)) return { ...it, values: [...h.values] };
      throw new Error(`${label} hold ${i}: neither same nor values`);
    }),
    read: (entry.read || []).map((r) => ({ display: r.display, outcome: r.outcome ?? null, at: [...(r.at || [])], when: r.when ?? null })),
    minimumRuns: entry.minimumRuns,
    availableOn: (entry.availableOn || []).map((a) => ({ page: a.page, offers: a.offers, missing: [...(a.missing || [])] })),
    partCannotShow: partOf(entry.partCannotShow),
    instructionCannotReveal: (entry.instructionCannotReveal || []).map((c) => String(c.page)),
  };
}

function experienceOf(e, label) {
  if (!['today', 'after', 'never'].includes(e.detectable)) throw new Error(`${label} ${e.id}: detectable is "${e.detectable}"`);
  const affordances = e.affordances ? [...e.affordances] : e.display ? [e.display] : [];
  return {
    id: e.id,
    detectable: e.detectable,
    affordances,
    shownBy: (e.shownBy || []).map((s) => ({ kind: s.kind, name: s.name })),
    after: e.after ? { plan: String(e.after.plan), unit: String(e.after.unit), what: String(e.after.what) } : null,
    never: e.never ? String(e.never.reason) : null,
  };
}

// One claim record of the map, from its claims-file record and its reveal entry.
export function recordOf(c, entry, ids, label) {
  const r = c.relation || {};
  return {
    id: c.id,
    nodeId: c.node,
    nodeKind: c.nodeKind,
    claimKind: c.claimKind,
    causes: [...(r.causes || [])],
    outcome: r.outcome ?? null,
    conditionVariable: r.condition?.variable ?? null,
    trueInModel: c.trueInModel,
    counterparts: (c.counterpart?.statements || []).map((s) => s.id),
    reveal: revealOf(entry, ids, label),
    // Plan 018 unit F1: the seen-enough condition, written only where the entry has one (so a record without one,
    // and every wildfire record, keeps its bytes).
    ...(entry.seenEnough !== undefined ? { seenEnough: String(entry.seenEnough) } : {}),
  };
}

export function buildMap(sim, short, readFile = readRoot) {
  const files = inputsOf(short);
  const claims = JSON.parse(readFile(files.claims));
  const reveal = JSON.parse(readFile(files.reveal));
  const deps = JSON.parse(readFile(files.deps));
  const ids = new Set(claims.claims.map((c) => c.id));
  const entries = new Map(reveal.entries.map((e) => [e.id, e]));
  for (const e of reveal.entries) if (!ids.has(e.id)) throw new Error(`${short} reveal ${e.id}: no claim record`);
  const records = claims.claims.map((c) => {
    const entry = entries.get(c.id);
    if (!entry) throw new Error(`${short} claim ${c.id}: no reveal entry`);
    return recordOf(c, entry, ids, `${short} reveal ${c.id}`);
  });
  return {
    sim,
    claims: records,
    experiences: (deps.experiences || []).map((e) => experienceOf(e, `${short} experience`)),
    skills: (deps.skills || []).map((e) => experienceOf(e, `${short} skill`)),
  };
}

// ---- The Lab water model (plan 016, unit L5) ------------------------------------------------------------------------
// LAB_CLAIM_MAP, in its own file (packages/contracts/src/claims/claim-map-lab.ts), so claim-map.ts and FLOOD_CLAIM_MAP
// keep their bytes. Inputs: the shared flood claim records (claims-flood.json), the Lab's reveal entries
// (reveal-lab.json: only the claims the Lab shows are in the map, in the claims file's order) and the Lab's experiences
// (dependencies-flood.json `labProposals.experiences`). Every one was PROPOSED (the owner's, OL13) until the owner's
// approval of 2026-12-07 (plan 016 unit L5m): the header says which, read from the inputs (reveal-lab.json
// `reviewed_by_owner` and `status`, and `labProposals.status`), so the header cannot drift from the authored files.
export const LAB_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-map-lab.ts');
export const LAB_INPUTS = { claims: 'docs/pedagogy/store/authored/claims-flood.json', reveal: 'docs/pedagogy/store/authored/reveal-lab.json', deps: 'docs/pedagogy/store/authored/dependencies-flood.json' };

export function buildLabMap(readFile = readRoot) {
  const claims = JSON.parse(readFile(LAB_INPUTS.claims));
  const reveal = JSON.parse(readFile(LAB_INPUTS.reveal));
  const lab = JSON.parse(readFile(LAB_INPUTS.deps)).labProposals || {};
  const ids = new Set(claims.claims.map((c) => c.id));
  const entries = new Map(reveal.entries.map((e) => [e.id, e]));
  for (const e of reveal.entries) if (!ids.has(e.id)) throw new Error(`lab reveal ${e.id}: no claim record`);
  return {
    sim: 'lab',
    // The seen-enough condition is not copied: the Lab's are its facts member's rules (contracts LAB_SEEN_ENOUGH_RULES,
    // unit L4), which reveal-lab.json's `seenEnough` is checked equal to (scripts/pedagogy-reveal.mjs checkLabReveal);
    // the map's SeenEnoughCondition names flood's conditions only.
    claims: claims.claims.filter((c) => entries.has(c.id)).map((c) => recordOf(c, { ...entries.get(c.id), seenEnough: undefined }, ids, `lab reveal ${c.id}`)),
    experiences: (lab.experiences || []).map((e) => experienceOf(e, 'lab experience')),
    skills: [],
    // Plan 016, unit L5m: for the header only (renderLab); not written into the table.
    approved: reveal.reviewed_by_owner === true && reveal.status === 'APPROVED' && lab.status === 'APPROVED' ? reveal.review?.date ?? null : null,
  };
}

export function renderLab(map) {
  const list = (key, rows) => [`  ${JSON.stringify(key)}: [`, ...rows.map((r) => `    ${JSON.stringify(r)},`), '  ],'];
  return [
    '// GENERATED by `node scripts/pedagogy-claims-map-table.mjs` from `docs/pedagogy/store/authored/claims-flood.json`',
    '// (the shared claim records), `reveal-lab.json` and `dependencies-flood.json` (`labProposals.experiences`).',
    '// Do not edit by hand: change the inputs and rerun the script.',
    '//',
    '// Plan 016, unit L5: the Lab water model\'s claims map (the claims the Lab reveals, with the Lab\'s reveal conditions',
    ...(map.approved
      ? [
          '// and experiences), read with the "lab-fold" set (apps/activity/src/claims/curriculum.ts). APPROVED by the owner',
          `// on ${map.approved} (docs/pedagogy/review/lab-link-2026-12-07.md; plan 016 L5m): the Lab face reads it without drafts=1.`,
          '// The types are in ./claim-state.ts.',
        ]
      : [
          '// and experiences), read with the "lab-fold" set (apps/activity/src/claims/curriculum.ts). PROPOSED, NOT APPROVED',
          '// (OL13, the owner\'s alone): the Lab face reads it only with drafts=1. The types are in ./claim-state.ts.',
        ]),
    '',
    'import type { ClaimMap } from "./claim-state";',
    '',
    'export const LAB_CLAIM_MAP: ClaimMap = {',
    `  "sim": ${JSON.stringify(map.sim)},`,
    ...list('claims', map.claims),
    ...list('experiences', map.experiences),
    ...list('skills', map.skills),
    '};',
    '',
  ].join('\n');
}

export function render(tables) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-claims-map-table.mjs` from the owner-reviewed authored files',
    '// `docs/pedagogy/store/authored/claims-<sim>.json` (G1), `reveal-<sim>.json` (G3) and',
    '// `dependencies-<sim>.json` (G4, experiences and skills only).',
    '// Do not edit by hand: change the inputs and rerun the script.',
    '//',
    '// Plan 012, units G6 and G7: the claims map as the per-claim fold (apps/activity/src/claims/state.ts) and the',
    '// experience fold (experiences.ts) read it. Ids, kinds, conditions and reasons only; no plain words, nothing',
    '// shown to a student. The types are in ./claim-state.ts.',
    '',
    'import type { ClaimMap } from "./claim-state";',
    '',
  ];
  // One line per record, experience and skill, so a change to one shows as one line.
  const list = (key, rows) => [`  ${JSON.stringify(key)}: [`, ...rows.map((r) => `    ${JSON.stringify(r)},`), '  ],'];
  for (const t of tables) {
    L.push(
      `export const ${t.name}: ClaimMap = {`,
      `  "sim": ${JSON.stringify(t.map.sim)},`,
      ...list('claims', t.map.claims),
      ...list('experiences', t.map.experiences),
      ...list('skills', t.map.skills),
      '};',
      '',
    );
  }
  return L.join('\n');
}

export function build(readFile = readRoot) {
  return TABLES.map(({ sim, short, name }) => ({ sim, name, map: buildMap(sim, short, readFile) }));
}

// ---- Plan 023, unit EC5: Evolution Readiness (new; the tables above keep their bytes) ----------------------------------
// EVO_CLAIM_MAP, in its own file (packages/contracts/src/claims/claim-map-evo.ts), from claims-evo.json, reveal-evo.json
// and dependencies-evo.json (inputsOf('evo')), copied as buildMap copies wildfire's and flood's. Every input is PROPOSED,
// NOT APPROVED (plan 023 D3): the curriculum lists `claims` in `drafts`, so nothing reads this table without drafts=1.
// The reveal file's own words (layer, layerWhy, events, controls, a read's `what` and `series`) are not copied.
export const EVO_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-map-evo.ts');
export const EVO_TABLE = { sim: 'evolution-readiness', short: 'evo', name: 'EVO_CLAIM_MAP' };

export function buildEvoMap(readFile = readRoot) {
  return buildMap(EVO_TABLE.sim, EVO_TABLE.short, readFile);
}

export function renderEvo(map) {
  const list = (key, rows) => [`  ${JSON.stringify(key)}: [`, ...rows.map((r) => `    ${JSON.stringify(r)},`), '  ],'];
  return [
    '// GENERATED by `node scripts/pedagogy-claims-map-table.mjs` from `docs/pedagogy/store/authored/claims-evo.json`,',
    '// `reveal-evo.json` and `dependencies-evo.json` (experiences and skills only).',
    '// Do not edit by hand: change the inputs and rerun the script.',
    '//',
    '// Plan 023, unit EC5: Evolution Readiness\'s claims map, read with the "er-fold" set (apps/activity/src/claims/',
    '// curriculum.ts). PROPOSED, NOT APPROVED (plan 023 D3): the curriculum lists `claims` in `drafts`, so it is read',
    '// only with drafts=1. Ids, kinds, conditions and reasons only. The types are in ./claim-state.ts.',
    '',
    'import type { ClaimMap } from "./claim-state";',
    '',
    `export const ${EVO_TABLE.name}: ClaimMap = {`,
    `  "sim": ${JSON.stringify(map.sim)},`,
    ...list('claims', map.claims),
    ...list('experiences', map.experiences),
    ...list('skills', map.skills),
    '};',
    '',
  ].join('\n');
}

// For pedagogy-check's line G6 claim-map-evo.ts: the committed table is what the generator writes now.
export function checkEvoCommitted(readFile = readRoot) {
  let want;
  try { want = renderEvo(buildEvoMap(readFile)); } catch (e) { return [`G6 evo: ${e.message}`]; }
  let have = null;
  try { have = readFile(path.relative(ROOT, EVO_OUT)); } catch { /* missing */ }
  return have === want ? [] : ['G6 evo: packages/contracts/src/claims/claim-map-evo.ts differs from what the generator writes (rerun node scripts/pedagogy-claims-map-table.mjs)'];
}

// The Lab's table goes beside `out` (so a run into a scratch directory writes nothing in the repository); so does
// Evolution Readiness's (plan 023, unit EC5).
export function run(out = DEFAULT_OUT, readFile = readRoot, labOut = out === DEFAULT_OUT ? LAB_OUT : path.join(path.dirname(out), `${path.basename(out, '.ts')}.lab.ts`), evoOut = out === DEFAULT_OUT ? EVO_OUT : path.join(path.dirname(out), `${path.basename(out, '.ts')}.evo.ts`)) {
  const text = render(build(readFile));
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, text);
  writeFileSync(labOut, renderLab(buildLabMap(readFile)));
  writeFileSync(evoOut, renderEvo(buildEvoMap(readFile)));
  return out;
}

// For pedagogy-check: the committed table is what the generator writes now.
export function checkCommitted(readFile = readRoot) {
  let want;
  try {
    want = render(build(readFile));
  } catch (e) {
    return [`G6: ${e.message}`];
  }
  let have = null;
  try {
    have = readFile(path.relative(ROOT, DEFAULT_OUT));
  } catch {
    return ['G6: packages/contracts/src/claims/claim-map.ts is missing (run node scripts/pedagogy-claims-map-table.mjs)'];
  }
  const errs = have === want ? [] : ['G6: packages/contracts/src/claims/claim-map.ts differs from what the generator writes from the authored files (rerun node scripts/pedagogy-claims-map-table.mjs)'];
  // Plan 016, unit L5: the Lab's table, written by the same run.
  let wantLab;
  try {
    wantLab = renderLab(buildLabMap(readFile));
  } catch (e) {
    return [...errs, `G6: ${e.message}`];
  }
  let haveLab = null;
  try { haveLab = readFile(path.relative(ROOT, LAB_OUT)); } catch { /* missing */ }
  if (haveLab !== wantLab) errs.push('G6: packages/contracts/src/claims/claim-map-lab.ts differs from what the generator writes (rerun node scripts/pedagogy-claims-map-table.mjs)');
  return errs;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const [o] = process.argv.slice(2);
    console.log(`wrote ${path.relative(ROOT, run(o || DEFAULT_OUT))}`);
  } catch (e) {
    console.error(`pedagogy-claims-map-table: ${e.message}`);
    process.exit(1);
  }
}
