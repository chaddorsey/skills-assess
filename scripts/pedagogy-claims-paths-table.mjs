#!/usr/bin/env node
// Plan 012, units G8 and G10: write the claims' paths as a contracts table, one per simulation.
//   node scripts/pedagogy-claims-paths-table.mjs [out.ts]
// Default out: packages/contracts/src/claims/claim-paths.ts.
//
// Inputs (read, never written), per simulation:
//  - docs/pedagogy/store/authored/dependencies-<sim>.json (G4, owner-reviewed 2026-12-03): the edges and "any of" groups;
//  - docs/pedagogy/store/authored/triads-<sim>.json (G13, owner-reviewed 2026-12-03): the triads and noTriad;
//  - docs/pedagogy/store/authored/claims-<sim>.json (G1): which ids are claim records.
// What is copied: ids, kinds, bases, strengths, routes and groups; for triads their target, serves, kind, needs,
// retired, positions (ref, proposed, stance, endsAt, where the sign's words come from) and the ids in `fits`; and,
// once the owner has approved it (plan 012 R1, 2026-12-04), the triads' experience mapping (name and G4 ids).
// No quote, reasoning, note, flag, plain words or interest cue words is copied: nothing here is shown to a student.
//
// Which `requires` edges gate (decision D4: "no inferred edge gates anything before the owner has reviewed it"):
// every `requires` edge, except those in AWAITING_REVIEW, each of which the authored file itself says the
// owner's review may not cover. The generator fails if such a sentence is no longer in the file, so that when the
// owner settles it the list here must be changed with it.
//
// Fails (exit 1), naming the item, if: an edge's far end is not a claim record, an experience or a skill of the
// file; an edge's route names no group or a route the group lacks; a group has a route with no edge; a triad
// position names neither statement nor proposal; a sign wording a position names is not approved.
// Output bytes depend on the inputs only (edges in the file's order, triads in the file's order).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';

export const DEFAULT_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-paths.ts');
export const TABLES = [
  { sim: 'wildfire-model', short: 'wildfire', name: 'WILDFIRE_CLAIM_PATHS' },
  { sim: 'flooding-model', short: 'flood', name: 'FLOOD_CLAIM_PATHS' },
];
export const inputsOf = (short) => ({
  claims: `docs/pedagogy/store/authored/claims-${short}.json`,
  deps: `docs/pedagogy/store/authored/dependencies-${short}.json`,
  triads: `docs/pedagogy/store/authored/triads-${short}.json`,
});

// Requires edges the owner's review of G4 may not cover, each with the words of the authored file that say so
// (dependencies-<sim>.json `review.applied`). Empty since 2026-12-03 (plan 012 G10b): the one entry, DE-W-26
// ("Not established: whether the answer covers DE-W-26"), was dropped by the owner ("1) drop it") and the edge
// removed from dependencies-wildfire.json, so nothing awaited review until 2026-12-05. Plan 015 unit A2c
// (2026-12-05) entered three inferred requires edges with the owner-approved statements ST-F-034, 035 and 036
// (the mechanisms under ST-F-011, 014 and 019, drafted in A2b); the owner has not reviewed them, so they are
// listed here and gate nothing (decision D4) until the owner does.
const A2C_PENDING = 'Not established: whether the answer covers DE-F-24, DE-F-25 and DE-F-26';
export const AWAITING_REVIEW = { 'DE-F-24': A2C_PENDING, 'DE-F-25': A2C_PENDING, 'DE-F-26': A2C_PENDING };

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');

export function edgesOf(short, deps, claimIds, awaiting = AWAITING_REVIEW) {
  const exp = new Set((deps.experiences || []).map((e) => e.id));
  const skills = new Set((deps.skills || []).map((e) => e.id));
  const groups = new Map((deps.anyOf || []).map((g) => [g.id, g]));
  const applied = String(deps.review?.applied ?? '');
  const edges = (deps.edges || []).map((e) => {
    const toKind = claimIds.has(e.to) ? 'claim' : exp.has(e.to) ? 'experience' : skills.has(e.to) ? 'skill' : null;
    if (toKind === null) throw new Error(`${short} edge ${e.id}: far end ${e.to} is not a claim record, an experience or a skill`);
    if (!claimIds.has(e.from)) throw new Error(`${short} edge ${e.id}: ${e.from} is not a claim record`);
    if (!['requires', 'order-only'].includes(e.strength)) throw new Error(`${short} edge ${e.id}: strength ${e.strength}`);
    let route = null;
    if (e.route) {
      const g = groups.get(e.route.group);
      if (!g || !g.routes.some((r) => r.id === e.route.route)) throw new Error(`${short} edge ${e.id}: route ${e.route.group}/${e.route.route} is not in anyOf`);
      route = { group: e.route.group, route: e.route.route };
    }
    let awaitingReview = null;
    if (e.strength === 'requires' && awaiting[e.id] !== undefined) {
      if (!applied.includes(awaiting[e.id])) {
        throw new Error(`${short} edge ${e.id}: AWAITING_REVIEW quotes "${awaiting[e.id]}", no longer in review.applied (the owner may have settled it: update AWAITING_REVIEW)`);
      }
      awaitingReview = `dependencies-${short}.json review.applied: "${awaiting[e.id]}"`;
    }
    return {
      id: e.id,
      from: e.from,
      to: e.to,
      toKind,
      kind: e.kind,
      basis: e.basis,
      strength: e.strength,
      pushedDown: e.pushedDown !== undefined,
      route,
      gates: e.strength === 'requires' && awaitingReview === null,
      awaitingReview,
    };
  });
  for (const id of Object.keys(awaiting)) {
    if (id.startsWith(short === 'wildfire' ? 'DE-W-' : 'DE-F-') && !edges.some((e) => e.id === id)) throw new Error(`${short}: AWAITING_REVIEW names ${id}, which is no edge`);
  }
  const anyOf = (deps.anyOf || []).map((g) => {
    for (const r of g.routes) if (!edges.some((e) => e.route?.group === g.id && e.route.route === r.id)) throw new Error(`${short} anyOf ${g.id}: route ${r.id} has no edge`);
    if (!claimIds.has(g.from)) throw new Error(`${short} anyOf ${g.id}: ${g.from} is not a claim record`);
    return { id: g.id, from: g.from, routes: g.routes.map((r) => r.id) };
  });
  return { edges, anyOf };
}

const ids = (xs) => (Array.isArray(xs) ? xs.map(String) : []);

// Plan 023, unit EC6 (was: triadsOf(short, triads), every sign wording required approved): `opts.proposedSignWordings`
// lets a file whose every wording is PROPOSED (triads-evo.json, plan 023 D3) name its sign wordings; only buildEvoPaths
// passes it, so wildfire's, flood's and the Lab's tables are built as before.
export function triadsOf(short, triads, opts = {}) {
  const sw = new Map((triads.signWordings || []).map((w) => [w.id, w]));
  return (triads.triads || []).map((t) => {
    const positions = t.positions.map((p, i) => {
      const ref = p.statement ?? p.proposal;
      if (typeof ref !== 'string') throw new Error(`${short} triad ${t.id} position ${i}: names neither statement nor proposal`);
      const src = p.signWords?.source;
      let signWords;
      let wordsInTable;
      if (src === 'table') (signWords = 'table'), (wordsInTable = !p.proposed);
      else if (src === 'signWording') {
        const w = sw.get(p.signWords.id);
        if (!w || (w.approved !== true && !opts.proposedSignWordings)) throw new Error(`${short} triad ${t.id} position ${i}: sign wording ${p.signWords.id} is not approved`);
        (signWords = 'sign-wording'), (wordsInTable = !p.proposed);
      } else if (src === 'proposal') (signWords = 'proposal'), (wordsInTable = false);
      else throw new Error(`${short} triad ${t.id} position ${i}: signWords source ${src}`);
      return { ref, proposed: p.proposed === true, stance: p.stance, endsAt: p.endsAt, signWords, wordsInTable };
    });
    const f = t.fits || {};
    return {
      id: t.id,
      target: t.target.statement,
      serves: ids(t.serves),
      kind: t.kind,
      needs: ids(t.needs),
      retired: t.retired !== undefined,
      withoutTarget: t.withoutTarget !== undefined,
      positions,
      fits: {
        interestSettings: ids(f.interest?.detectable?.settingsVaried),
        interestWonders: ids(f.interest?.detectable?.wonders),
        hasReaderWords: ids(f.interest?.needsReader?.words).length > 0,
        holdsStatements: ids(f.holds?.statements),
        holdsExperiences: ids(f.holds?.experiences),
        notYetStatements: ids(f.notYet?.statements),
        notYetExperiences: ids(f.notYet?.experiences),
        pages: ids(f.pages),
        openExplorationOnly: typeof f.openExploration === 'string' && f.openExploration !== '',
      },
      alternativeTo: ids(t.alternativeTo),
    };
  });
}

// Plan 012 R1: the triads' experience mapping (G10b), copied only once the owner has approved it (2026-12-04); a
// proposed mapping is read by nothing, so it is written as an empty list. Each row: the name and its G4 ids (empty
// for a name with no counterpart). Every target must be an experience or skill of dependencies-<sim>.json.
export function experienceMappingOf(short, triads, deps) {
  const m = triads.experienceMapping;
  if (!m || m.status !== 'approved') return [];
  const g4 = new Set([...(deps.experiences || []), ...(deps.skills || [])].map((x) => x.id));
  return (m.entries || []).map((x) => {
    const targets = ids(x.targets);
    for (const id of targets) if (!g4.has(id)) throw new Error(`${short} experienceMapping ${x.name}: ${id} is not an experience or skill of dependencies-${short}.json`);
    return { name: String(x.name), targets };
  });
}

// Plan 019, unit G2a (plan 016 L5 sheet row 12 (a), approved by the owner on 2026-12-07): the route groups the
// authored file lists in `labProposals.routesEntered.groups`, entered into the simulation's own graph. Each group of
// `labProposals.anyOf` named there joins `anyOf` (after the file's own groups); each of its routes puts its `edge` on
// the route: an edge of the file's own `edges` (DE-F-24, DE-F-25) keeps everything else, and a Lab edge
// (`labProposals.edges`, DE-F-L01, DE-F-L02) is appended after the file's own edges with its far end, a Lab experience
// (`labProposals.experiences`), appended to the experiences. Only with `labProposals.status` APPROVED. Fails, naming the
// item, if a listed group is not in `labProposals.anyOf`, a route names no edge, or an edge is on two routes. Returns
// the file unchanged when nothing is listed (so wildfire's, and flood's before G2a, read exactly as before).
export function withEnteredRoutes(short, deps) {
  const lab = deps.labProposals;
  const listed = lab?.routesEntered?.groups;
  if (!Array.isArray(listed) || listed.length === 0) return deps;
  if (lab.status !== 'APPROVED') throw new Error(`${short} labProposals.routesEntered: labProposals is not APPROVED`);
  const edges = [...(deps.edges || [])];
  const experiences = [...(deps.experiences || [])];
  const anyOf = [...(deps.anyOf || [])];
  const routed = new Set();
  for (const id of listed) {
    const g = (lab.anyOf || []).find((x) => x.id === id);
    if (!g) throw new Error(`${short} labProposals.routesEntered: ${id} is not in labProposals.anyOf`);
    anyOf.push(g);
    for (const r of g.routes) {
      if (typeof r.edge !== 'string') throw new Error(`${short} ${id} route ${r.id}: names no edge`);
      if (routed.has(r.edge)) throw new Error(`${short} ${id} route ${r.id}: ${r.edge} is already on a route`);
      routed.add(r.edge);
      const route = { group: id, route: r.id };
      const i = edges.findIndex((e) => e.id === r.edge);
      if (i >= 0) {
        if (edges[i].route) throw new Error(`${short} ${id} route ${r.id}: ${r.edge} is already on route ${edges[i].route.group}/${edges[i].route.route}`);
        edges[i] = { ...edges[i], route };
        continue;
      }
      const le = (lab.edges || []).find((e) => e.id === r.edge);
      if (!le) throw new Error(`${short} ${id} route ${r.id}: ${r.edge} is neither an edge of the file nor of labProposals.edges`);
      const { proposedRoute, ...e } = le;
      edges.push({ ...e, route });
      if (!experiences.some((x) => x.id === e.to)) {
        const x = (lab.experiences || []).find((y) => y.id === e.to);
        if (x) experiences.push(x);
      }
    }
  }
  return { ...deps, edges, experiences, anyOf };
}

export function buildPaths(sim, short, readFile = readRoot) {
  const files = inputsOf(short);
  const claims = JSON.parse(readFile(files.claims));
  const deps = withEnteredRoutes(short, JSON.parse(readFile(files.deps)));
  const triads = JSON.parse(readFile(files.triads));
  const claimIds = new Set(claims.claims.map((c) => c.id));
  const { edges, anyOf } = edgesOf(short, deps, claimIds);
  return {
    sim,
    edges,
    anyOf,
    triads: triadsOf(short, triads),
    noTriad: (triads.noTriad || []).map((n) => String(n.claim)),
    experienceMapping: experienceMappingOf(short, triads, deps),
  };
}

// Plan 018 unit P1 (the owner's answer c8, 2026-12-05): the prerequisite layer, written to its own table
// (packages/contracts/src/claims/claim-prerequisites.ts, FLOOD_CLAIM_PREREQUISITES), never into ClaimPaths, so reach
// and the menus, which read ClaimPaths, cannot gate on it. Copied as ids and kinds only. A needs edge never gates:
// the generator fails if one says otherwise, and writes `gates: false` on each.
export const PREREQ_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-prerequisites.ts');
export const PREREQ_TABLES = [{ sim: 'flooding-model', short: 'flood', name: 'FLOOD_CLAIM_PREREQUISITES' }];
export function prerequisitesOf(short, deps) {
  const nodes = new Map((deps.prerequisites || []).map((x) => [x.id, x]));
  const needs = (deps.needs || []).map((x) => {
    if (x.gates !== false) throw new Error(`${short} needs ${x.id}: a needs edge never gates (gates must be false)`);
    if (!['needs-idea', 'needs-reading'].includes(x.kind)) throw new Error(`${short} needs ${x.id}: kind ${x.kind}`);
    if (!nodes.has(x.to)) throw new Error(`${short} needs ${x.id}: ${x.to} is not a prerequisite node`);
    return { id: x.id, from: x.from, to: x.to, kind: x.kind, gates: false };
  });
  return { prerequisites: [...nodes.values()].map((x) => ({ id: x.id, kind: x.kind })), needs };
}

// ---- The Lab water model (plan 016, unit L5) ------------------------------------------------------------------------
// LAB_CLAIM_PATHS, in its own file (packages/contracts/src/claims/claim-paths-lab.ts), so claim-paths.ts and
// FLOOD_CLAIM_PATHS keep their bytes. Inputs: the Lab's edges (dependencies-flood.json `labProposals.edges`, every one
// order-only, so none gates), the Lab's triads (triads-flood.json `labProposals.triads`) and the Lab map's claims
// (reveal-lab.json's ids). The route groups of `labProposals.anyOf` are proposals for FLOOD's graph (a route on DE-F-24
// and DE-F-25) and are not copied: no Lab table holds them (the owner approved them on 2026-12-07 to be entered by a
// later unit). PROPOSED, NOT APPROVED (OL13) until the owner's approval of 2026-12-07 (plan 016 unit L5m): the header
// says which, read from `labProposals.status` of both files.
export const LAB_PATHS_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-paths-lab.ts');
export const LAB_PATHS_INPUTS = { reveal: 'docs/pedagogy/store/authored/reveal-lab.json', deps: 'docs/pedagogy/store/authored/dependencies-flood.json', triads: 'docs/pedagogy/store/authored/triads-flood.json' };

export function buildLabPaths(readFile = readRoot) {
  const lab = JSON.parse(readFile(LAB_PATHS_INPUTS.deps)).labProposals || {};
  const triadsDoc = JSON.parse(readFile(LAB_PATHS_INPUTS.triads));
  const claimIds = new Set(JSON.parse(readFile(LAB_PATHS_INPUTS.reveal)).entries.map((e) => e.id));
  // The Lab's edges, through flood's own edge reader (no awaiting list: none is `requires`); no route is copied.
  const { edges } = edgesOf('lab', { experiences: lab.experiences || [], skills: [], anyOf: [], edges: (lab.edges || []).map(({ proposedRoute, ...e }) => e) }, claimIds, {});
  for (const e of edges) if (e.strength !== 'order-only') throw new Error(`lab edge ${e.id}: a Lab edge is order-only until the owner says (it would gate reach)`);
  return {
    sim: 'lab',
    edges,
    anyOf: [],
    triads: triadsOf('lab', { triads: triadsDoc.labProposals?.triads || [], signWordings: triadsDoc.signWordings || [] }),
    noTriad: [],
    experienceMapping: [],
    // Plan 016, unit L5m: for the header only (renderLab); not written into the table.
    approved: lab.status === 'APPROVED' && triadsDoc.labProposals?.status === 'APPROVED' ? lab.review?.date ?? null : null,
  };
}

export function renderLab(paths) {
  const list = (key, rows) => [`  ${JSON.stringify(key)}: [`, ...rows.map((r) => `    ${JSON.stringify(r)},`), '  ],'];
  return [
    '// GENERATED by `node scripts/pedagogy-claims-paths-table.mjs` from `docs/pedagogy/store/authored/dependencies-flood.json`',
    '// (`labProposals.edges`), `triads-flood.json` (`labProposals.triads`) and `reveal-lab.json` (the Lab map\'s claims).',
    '// Do not edit by hand: change the inputs and rerun the script.',
    '//',
    ...(paths.approved
      ? [
          '// Plan 016, unit L5: the Lab water model\'s edges (every one order-only: none gates) and its triads, as',
          `// apps/activity/src/claims/reach.ts and menu.ts read them. APPROVED by the owner on ${paths.approved}`,
          '// (docs/pedagogy/review/lab-link-2026-12-07.md; plan 016 L5m): the Lab face reads it without drafts=1. The types',
          '// are in ./claim-reach.ts.',
        ]
      : [
          '// Plan 016, unit L5: the Lab water model\'s edges (every one order-only: none gates) and its proposed triads, as',
          '// apps/activity/src/claims/reach.ts and menu.ts read them. PROPOSED, NOT APPROVED (OL13, the owner\'s alone): the',
          '// Lab face reads it only with drafts=1. The types are in ./claim-reach.ts.',
        ]),
    '',
    'import type { ClaimPaths } from "./claim-reach";',
    '',
    'export const LAB_CLAIM_PATHS: ClaimPaths = {',
    `  "sim": ${JSON.stringify(paths.sim)},`,
    ...list('edges', paths.edges),
    ...list('anyOf', paths.anyOf),
    ...list('triads', paths.triads),
    `  "noTriad": ${JSON.stringify(paths.noTriad)},`,
    ...list('experienceMapping', paths.experienceMapping),
    '};',
    '',
  ].join('\n');
}

export function render(tables) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-claims-paths-table.mjs` from the owner-reviewed authored files',
    '// `docs/pedagogy/store/authored/dependencies-<sim>.json` (G4), `triads-<sim>.json` (G13) and `claims-<sim>.json` (G1).',
    '// Do not edit by hand: change the inputs and rerun the script.',
    '//',
    '// Plan 012, units G8 and G10: the dependency edges (with which of them gate, decision D4) and the triad bank, as',
    '// apps/activity/src/claims/reach.ts and menu.ts read them. Ids, kinds and closed words only; no quote, reasoning,',
    '// note or plain words, nothing shown to a student. The types are in ./claim-reach.ts.',
    '',
    'import type { ClaimPaths } from "./claim-reach";',
    '',
  ];
  const list = (key, rows) => [`  ${JSON.stringify(key)}: [`, ...rows.map((r) => `    ${JSON.stringify(r)},`), '  ],'];
  for (const t of tables) {
    L.push(
      `export const ${t.name}: ClaimPaths = {`,
      `  "sim": ${JSON.stringify(t.paths.sim)},`,
      ...list('edges', t.paths.edges),
      ...list('anyOf', t.paths.anyOf),
      ...list('triads', t.paths.triads),
      `  "noTriad": ${JSON.stringify(t.paths.noTriad)},`,
      ...list('experienceMapping', t.paths.experienceMapping),
      '};',
      '',
    );
  }
  return L.join('\n');
}

export function renderPrerequisites(tables) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-claims-paths-table.mjs` from `docs/pedagogy/store/authored/dependencies-<sim>.json`',
    '// (its `prerequisites` and `needs`). Do not edit by hand: change the input and rerun the script.',
    '//',
    '// Plan 018 unit P1 (the owner\'s answer c8, 2026-12-05): the prerequisite layer, ideas and display readings a statement',
    '// needs (K-<L>-PRE-<name>), and the needs-idea / needs-reading edges to them. They NEVER gate what is within reach: they',
    '// are kept out of ClaimPaths, which reach and the menus read, and every edge has `gates: false`. Ids and kinds only.',
    '',
    'import type { ClaimMapSim } from "./claim-state";',
    '',
    'export interface ClaimPrerequisiteNode {',
    '  readonly id: string;',
    '  readonly kind: "idea" | "reading";',
    '}',
    '',
    '// From an approved statement to a prerequisite node.',
    'export interface ClaimNeedsEdge {',
    '  readonly id: string;',
    '  readonly from: string;',
    '  readonly to: string;',
    '  readonly kind: "needs-idea" | "needs-reading";',
    '  readonly gates: false;',
    '}',
    '',
    'export interface ClaimPrerequisites {',
    '  readonly sim: ClaimMapSim;',
    '  readonly prerequisites: readonly ClaimPrerequisiteNode[];',
    '  readonly needs: readonly ClaimNeedsEdge[];',
    '}',
    '',
  ];
  const list = (key, rows) => [`  ${JSON.stringify(key)}: [`, ...rows.map((r) => `    ${JSON.stringify(r)},`), '  ],'];
  for (const t of tables) {
    L.push(`export const ${t.name}: ClaimPrerequisites = {`, `  "sim": ${JSON.stringify(t.sim)},`, ...list('prerequisites', t.layer.prerequisites), ...list('needs', t.layer.needs), '};', '');
  }
  return L.join('\n');
}

export function buildPrerequisites(readFile = readRoot) {
  return PREREQ_TABLES.map(({ sim, short, name }) => ({ sim, name, layer: prerequisitesOf(short, JSON.parse(readFile(inputsOf(short).deps))) }));
}

export function build(readFile = readRoot) {
  return TABLES.map(({ sim, short, name }) => ({ sim, name, paths: buildPaths(sim, short, readFile) }));
}

// ---- Plan 023, unit EC5: Evolution Readiness (new; the tables above keep their bytes) ----------------------------------
// EVO_CLAIM_PATHS, in its own file (packages/contracts/src/claims/claim-paths-evo.ts), from dependencies-evo.json,
// triads-evo.json (empty until unit EC6) and claims-evo.json (inputsOf('evo')), copied as buildPaths copies wildfire's
// and flood's, with no AWAITING_REVIEW list (every Evolution Readiness edge is order-only: none gates). PROPOSED, NOT
// APPROVED (plan 023 D3): the curriculum lists `claims` in `drafts`.
export const EVO_PATHS_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-paths-evo.ts');
export const EVO_PATHS_TABLE = { sim: 'evolution-readiness', short: 'evo', name: 'EVO_CLAIM_PATHS' };

export function buildEvoPaths(readFile = readRoot) {
  const { sim, short } = EVO_PATHS_TABLE;
  const files = inputsOf(short);
  const claims = JSON.parse(readFile(files.claims));
  const deps = JSON.parse(readFile(files.deps));
  const triads = JSON.parse(readFile(files.triads));
  const claimIds = new Set(claims.claims.map((c) => c.id));
  const { edges, anyOf } = edgesOf(short, deps, claimIds, {});
  if (edges.some((e) => e.gates)) throw new Error(`${short}: an edge gates (every Evolution Readiness edge is order-only until the owner reviews it)`);
  return { sim, edges, anyOf, triads: triadsOf(short, triads, { proposedSignWordings: true }), noTriad: (triads.noTriad || []).map((n) => String(n.claim)), experienceMapping: experienceMappingOf(short, triads, deps) };
}

export function renderEvo(paths) {
  const list = (key, rows) => [`  ${JSON.stringify(key)}: [`, ...rows.map((r) => `    ${JSON.stringify(r)},`), '  ],'];
  return [
    '// GENERATED by `node scripts/pedagogy-claims-paths-table.mjs` from `docs/pedagogy/store/authored/dependencies-evo.json`,',
    '// `triads-evo.json` and `claims-evo.json`. Do not edit by hand: change the inputs and rerun the script.',
    '//',
    '// Plan 023, unit EC5: Evolution Readiness\'s edges (every one order-only: none gates) and its triads (none until',
    '// unit EC6), as apps/activity/src/claims/reach.ts and menu.ts read them. PROPOSED, NOT APPROVED (plan 023 D3): read',
    '// only with drafts=1. The types are in ./claim-reach.ts.',
    '',
    'import type { ClaimPaths } from "./claim-reach";',
    '',
    `export const ${EVO_PATHS_TABLE.name}: ClaimPaths = {`,
    `  "sim": ${JSON.stringify(paths.sim)},`,
    ...list('edges', paths.edges),
    ...list('anyOf', paths.anyOf),
    ...list('triads', paths.triads),
    `  "noTriad": ${JSON.stringify(paths.noTriad)},`,
    ...list('experienceMapping', paths.experienceMapping),
    '};',
    '',
  ].join('\n');
}

// For pedagogy-check's line G8 claim-paths-evo.ts: the committed table is what the generator writes now.
export function checkEvoCommitted(readFile = readRoot) {
  let want;
  try { want = renderEvo(buildEvoPaths(readFile)); } catch (e) { return [`G8 evo: ${e.message}`]; }
  let have = null;
  try { have = readFile(path.relative(ROOT, EVO_PATHS_OUT)); } catch { /* missing */ }
  return have === want ? [] : ['G8 evo: packages/contracts/src/claims/claim-paths-evo.ts differs from what the generator writes (rerun node scripts/pedagogy-claims-paths-table.mjs)'];
}

// The prerequisite table goes beside `out` (so a run into a scratch directory writes nothing in the repository).
// Plan 016, unit L5: and the Lab's table, beside `out` in the same way. Plan 023, unit EC5: and Evolution Readiness's.
export function run(out = DEFAULT_OUT, readFile = readRoot, prereqOut = out === DEFAULT_OUT ? PREREQ_OUT : path.join(path.dirname(out), `${path.basename(out, '.ts')}.prerequisites.ts`), labOut = out === DEFAULT_OUT ? LAB_PATHS_OUT : path.join(path.dirname(out), `${path.basename(out, '.ts')}.lab.ts`), evoOut = out === DEFAULT_OUT ? EVO_PATHS_OUT : path.join(path.dirname(out), `${path.basename(out, '.ts')}.evo.ts`)) {
  const text = render(build(readFile));
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, text);
  writeFileSync(prereqOut, renderPrerequisites(buildPrerequisites(readFile)));
  writeFileSync(labOut, renderLab(buildLabPaths(readFile)));
  writeFileSync(evoOut, renderEvo(buildEvoPaths(readFile)));
  return out;
}

// For pedagogy-check: the committed table is what the generator writes now.
export function checkCommitted(readFile = readRoot) {
  let want;
  try {
    want = render(build(readFile));
  } catch (e) {
    return [`G8: ${e.message}`];
  }
  let have = null;
  try {
    have = readFile(path.relative(ROOT, DEFAULT_OUT));
  } catch {
    return ['G8: packages/contracts/src/claims/claim-paths.ts is missing (run node scripts/pedagogy-claims-paths-table.mjs)'];
  }
  const errs = have === want ? [] : ['G8: packages/contracts/src/claims/claim-paths.ts differs from what the generator writes from the authored files (rerun node scripts/pedagogy-claims-paths-table.mjs)'];
  // Plan 018 P1: the prerequisite layer's table, written by the same run.
  let wantPre;
  try {
    wantPre = renderPrerequisites(buildPrerequisites(readFile));
  } catch (e) {
    return [...errs, `G8: ${e.message}`];
  }
  let havePre = null;
  try { havePre = readFile(path.relative(ROOT, PREREQ_OUT)); } catch { /* missing */ }
  if (havePre !== wantPre) errs.push('G8: packages/contracts/src/claims/claim-prerequisites.ts differs from what the generator writes (rerun node scripts/pedagogy-claims-paths-table.mjs)');
  // Plan 016, unit L5: the Lab's table, written by the same run.
  let wantLab;
  try {
    wantLab = renderLab(buildLabPaths(readFile));
  } catch (e) {
    return [...errs, `G8: ${e.message}`];
  }
  let haveLab = null;
  try { haveLab = readFile(path.relative(ROOT, LAB_PATHS_OUT)); } catch { /* missing */ }
  if (haveLab !== wantLab) errs.push('G8: packages/contracts/src/claims/claim-paths-lab.ts differs from what the generator writes (rerun node scripts/pedagogy-claims-paths-table.mjs)');
  return errs;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const [o] = process.argv.slice(2);
    console.log(`wrote ${path.relative(ROOT, run(o || DEFAULT_OUT))} and ${path.relative(ROOT, PREREQ_OUT)}`);
  } catch (e) {
    console.error(`pedagogy-claims-paths-table: ${e.message}`);
    process.exit(1);
  }
}
