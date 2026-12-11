#!/usr/bin/env node
// Plan 012, unit G1: the claim records of wildfire and flood (authored data in
// docs/pedagogy/store/authored/claims-wildfire.json and claims-flood.json), their
// check, and the owner's review sheet for each.
//   node scripts/pedagogy-claims.mjs            write docs/pedagogy/review/claims-wildfire.md and claims-flood.md
//   node scripts/pedagogy-claims.mjs --check    print the check's errors and exit 1 if any
// `checkClaims` is also run by scripts/pedagogy-check.mjs, as every authored file there is.
//
// The vocabulary a relation may name is read from the code, never listed here:
//  - wildfire: FRAME_VARIABLES and FRAME_OUTCOMES (packages/contracts/src/engine.ts),
//    REGION_NAMES and ANCHOR_IDS (packages/contracts/src/sims/wildfire-model.ts); the values a
//    cause may compare are TERRAINS, VEGETATIONS, DROUGHTS (apps/activity/src/engine/facts/setup.ts)
//    and the SparkPosition type (engine.ts);
//  - flood: FLOOD_SETTINGS (apps/activity/src/sims/flooding-model/reporting/dimensions.ts, a
//    re-export since plan 011 F2, followed to its literal by exportedConstBody),
//    FLOOD_GRAPH_SERIES and FLOOD_REGION_NAMES (packages/contracts/src/sims/flooding-model.ts)
//    and the fields of FloodOutcome (apps/activity/src/sims/flooding-model/run-data.ts).
// Output bytes depend on the inputs only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';
import { constBody, arrayStrings, exportedConstBody } from './pedagogy/ts-tables.mjs';
import { FORBIDDEN } from './pedagogy-ct-evidence.mjs';
import { evoOwnerMarked } from './pedagogy-scaffold-wording.mjs'; // Plan 028 AP: the owner's mark (evo guards)

export const SIMS = {
  'wildfire-model': {
    short: 'wildfire', name: 'Wildfire',
    claims: 'docs/pedagogy/store/authored/claims-wildfire.json',
    approved: 'docs/pedagogy/store/approved-statements.json',
    table: 'packages/contracts/src/statements/wildfire.ts',
    sheet: 'docs/pedagogy/review/claims-wildfire.md',
  },
  'flooding-model': {
    short: 'flood', name: 'Flood',
    claims: 'docs/pedagogy/store/authored/claims-flood.json',
    approved: 'docs/pedagogy/store/approved-statements-flood.json',
    table: 'packages/contracts/src/statements/flood.ts',
    sheet: 'docs/pedagogy/review/claims-flood.md',
  },
};
export const DIRECTIONS = ['increases', 'decreases', 'no effect', 'depends'];
export const TRUTH = [true, false, 'unknown'];
export const SETTLES = ['model', 'science', 'model-cannot-show'];
export const DIMENSIONS_ORDER = ['materials', 'space', 'time'];

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const readJsonRoot = (f) => JSON.parse(readRoot(f));
const strip = (t) => t.replace(/\/\/[^\n]*/g, '');

// `{ key: "value" | null, … }` pairs of an object literal body.
function pairs(body) {
  const out = {};
  for (const m of (body || '').matchAll(/(?:"([^"]+)"|([A-Za-z_$][\w$-]*))\s*:\s*(?:"([^"]*)"|(null))/g)) out[m[1] ?? m[2]] = m[3] ?? null;
  return out;
}
const unionStrings = (text, name) => {
  const m = new RegExp(`export type ${name}\\s*=\\s*([^;]+);`).exec(strip(text));
  return m ? [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]) : [];
};
const interfaceFields = (text, name) => {
  const m = new RegExp(`export interface ${name}\\s*\\{([^}]*)\\}`).exec(strip(text));
  return m ? [...m[1].matchAll(/readonly\s+([A-Za-z_$][\w$]*)\s*:/g)].map((x) => x[1]) : [];
};

// What a relation may name in each simulation, and the dimension mappings the data gives.
export function vocabularyOf(sim, readFile = readRoot) {
  if (sim === 'wildfire-model') {
    const engine = readFile('packages/contracts/src/engine.ts');
    const model = readFile('packages/contracts/src/sims/wildfire-model.ts');
    const setup = readFile('apps/activity/src/engine/facts/setup.ts');
    const settings = arrayStrings(constBody(engine, 'FRAME_VARIABLES'));
    const outcomes = arrayStrings(constBody(engine, 'FRAME_OUTCOMES'));
    const regions = arrayStrings(constBody(model, 'REGION_NAMES'));
    const controls = arrayStrings(constBody(model, 'ANCHOR_IDS'));
    return {
      sources: {
        'FRAME_VARIABLES (packages/contracts/src/engine.ts)': settings,
        'FRAME_OUTCOMES (packages/contracts/src/engine.ts)': outcomes,
        'REGION_NAMES (packages/contracts/src/sims/wildfire-model.ts)': regions,
        'ANCHOR_IDS (packages/contracts/src/sims/wildfire-model.ts)': controls,
      },
      ids: new Set([...settings, ...outcomes, ...regions, ...controls]),
      values: {
        terrain: arrayStrings(constBody(setup, 'TERRAINS')),
        vegetation: arrayStrings(constBody(setup, 'VEGETATIONS')),
        drought: arrayStrings(constBody(setup, 'DROUGHTS')),
        'spark-position': unionStrings(engine, 'SparkPosition'),
      },
      dimension: {
        ...pairs(constBody(engine, 'FRAME_VARIABLE_DIMENSION')),
        ...pairs(constBody(engine, 'FRAME_OUTCOME_DIMENSION')),
      },
      dimensionRefs: ['packages/contracts/src/engine.ts FRAME_VARIABLE_DIMENSION', 'packages/contracts/src/engine.ts FRAME_OUTCOME_DIMENSION'],
    };
  }
  if (sim === 'flooding-model') {
    // FLOOD_SETTINGS and FLOOD_SETTING_DIMENSION are named as the reporting layer exports
    // them (reporting/dimensions.ts, the file the authored dimension refs cite); since plan
    // 011 unit F2 that file re-exports them, so the literals are found by following the
    // re-exports (exportedConstBody): today the list is FLOOD_PAGE_SETTING_IDS in
    // packages/contracts/src/sims/flood-page-table.ts and the table is in
    // apps/activity/src/sims/flooding-model/facts/settings.ts.
    const dims = 'apps/activity/src/sims/flooding-model/reporting/dimensions.ts';
    const model = readFile('packages/contracts/src/sims/flooding-model.ts');
    const runData = readFile('apps/activity/src/sims/flooding-model/run-data.ts');
    const settings = arrayStrings(exportedConstBody(readFile, dims, 'FLOOD_SETTINGS')?.body);
    const series = arrayStrings(constBody(model, 'FLOOD_GRAPH_SERIES'));
    const regions = arrayStrings(constBody(model, 'FLOOD_REGION_NAMES'));
    const outcome = interfaceFields(runData, 'FloodOutcome');
    return {
      sources: {
        'FLOOD_SETTINGS (apps/activity/src/sims/flooding-model/reporting/dimensions.ts)': settings,
        'FLOOD_GRAPH_SERIES (packages/contracts/src/sims/flooding-model.ts)': series,
        'FLOOD_REGION_NAMES (packages/contracts/src/sims/flooding-model.ts)': regions,
        'FloodOutcome fields (apps/activity/src/sims/flooding-model/run-data.ts)': outcome,
      },
      ids: new Set([...settings, ...series, ...regions, ...outcome]),
      values: {},
      dimension: pairs(exportedConstBody(readFile, dims, 'FLOOD_SETTING_DIMENSION')?.body),
      dimensionRefs: ['apps/activity/src/sims/flooding-model/reporting/dimensions.ts FLOOD_SETTING_DIMENSION'],
    };
  }
  throw new Error(`no vocabulary for ${sim}`);
}

// The generated statement table (packages/contracts/src/statements/<sim>.ts), as rows.
export function tableRows(text) {
  const rows = new Map();
  const re = /\{\s*id: "([^"]+)",\s*words: ("(?:[^"\\]|\\.)*"),\s*nodeId: "([^"]+)",\s*nodeKind: "([^"]+)",\s*pages: \[([^\]]*)\]/g;
  for (const m of text.matchAll(re)) rows.set(m[1], { id: m[1], words: JSON.parse(m[2]), nodeId: m[3], nodeKind: m[4], pages: [...m[5].matchAll(/"([^"]+)"/g)].map((x) => x[1]) });
  return rows;
}

export function loadContext(sim, readFile = readRoot) {
  const s = SIMS[sim];
  const json = (f) => JSON.parse(readFile(f));
  const approved = json(s.approved).rows.filter((r) => r.id.startsWith('ST-') && (r.decision === 'approve' || r.decision === 'edit')).map((r) => r.id);
  return {
    sim,
    approved,
    table: tableRows(readFile(s.table)),
    claimKinds: json('docs/pedagogy/store/authored/claim-kinds.json'),
    misconceptions: json('docs/pedagogy/store/misconceptions.json'),
    knowledge: json('docs/pedagogy/store/knowledge.json'),
    lesson: json('docs/pedagogy/store/lesson.json'),
    guidance: json('docs/pedagogy/store/teacher-guidance.json'),
    ctEvidence: json('docs/pedagogy/store/authored/ct-evidence.json'),
    vocab: vocabularyOf(sim, readFile),
    // Whether a repository file exists (measurement evidence, plan 012 G5c), through the same reader.
    exists: (f) => { try { readFile(f); return true; } catch { return false; } },
  };
}

function strings(x, out = []) {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) for (const y of x) strings(y, out);
  else if (x && typeof x === 'object') for (const v of Object.values(x)) strings(v, out);
  return out;
}

// Every check of unit G1 on one simulation's authored file. Returns a list of errors.
export function checkClaims(doc, ctx) {
  const errs = [];
  const sim = ctx.sim;
  const e = (m) => errs.push(`G1 ${SIMS[sim].short}: ${m}`);
  if (doc.sim !== sim) e(`sim is "${doc.sim}", want "${sim}"`);
  const claims = doc.claims || [], about = doc.about || [];
  const count = new Map();
  for (const r of [...claims, ...about]) count.set(r.id, (count.get(r.id) || 0) + 1);
  for (const [id, n] of count) if (n > 1) e(`${id} appears ${n} times across claims and about`);
  for (const id of ctx.approved) if (!count.has(id)) e(`${id} is approved but in neither list`);
  const approved = new Set(ctx.approved);
  for (const id of count.keys()) if (!approved.has(id)) e(`${id} is not an approved statement of this simulation`);

  const ck = ctx.claimKinds;
  const mcNodes = new Map(ctx.misconceptions.nodes.map((n) => [n.id, n]));
  const kNodes = new Map(ctx.knowledge.nodes.map((n) => [n.id, n]));
  const lps = new Set(ctx.lesson.learning_points.map((l) => l.id));
  const tg = new Map(ctx.guidance.entries.map((x) => [x.id, x]));
  const cells = ctx.ctEvidence.sims?.[sim]?.matrix?.['systems-reasoning'] || {};
  const knowledgeIds = new Set([...ctx.table.values()].filter((r) => r.nodeKind === 'knowledge').map((r) => r.id));

  for (const a of about) {
    const row = ctx.table.get(a.id);
    if (!row) { e(`about ${a.id} is not in the generated statement table`); continue; }
    if (ck.classified?.[a.id]) e(`about ${a.id} has the claim kind "${ck.classified[a.id].kind}" in claim-kinds.json: it belongs in claims`);
    if (ck.unclassified?.[a.id]?.about !== a.about) e(`about ${a.id} is "${a.about}", claim-kinds.json says "${ck.unclassified?.[a.id]?.about}"`);
    if (row.nodeId !== a.node || row.nodeKind !== a.nodeKind) e(`about ${a.id} node ${a.node}/${a.nodeKind} differs from the table (${row.nodeId}/${row.nodeKind})`);
  }

  for (const r of claims) {
    const id = r.id, row = ctx.table.get(id);
    if (!row) { e(`${id} is not in the generated statement table`); continue; }
    if (row.nodeId !== r.node || row.nodeKind !== r.nodeKind) e(`${id} node ${r.node}/${r.nodeKind} differs from the table (${row.nodeId}/${row.nodeKind})`);
    const kind = ck.classified?.[id]?.kind;
    if (!kind) e(`${id} has no claim kind in claim-kinds.json: it belongs in about`);
    else if (r.claimKind !== kind) e(`${id} claimKind "${r.claimKind}" differs from claim-kinds.json ("${kind}")`);
    if (!lps.has(r.learningPoint)) e(`${id} learningPoint "${r.learningPoint}" is not in lesson.json`);
    if (r.nodeKind === 'knowledge' && !(kNodes.get(r.node)?.learning_points || []).includes(r.learningPoint)) e(`${id} learningPoint ${r.learningPoint} is not its node's (${r.node})`);

    // relation
    const rel = r.relation || {};
    const vars = [...(rel.causes || []), rel.outcome, rel.condition?.variable].filter((v) => v !== null && v !== undefined);
    if (!Array.isArray(rel.causes)) e(`${id} relation.causes is not a list`);
    for (const v of vars) if (!ctx.vocab.ids.has(v)) e(`${id} relation names "${v}", which is not in the ${SIMS[sim].short} vocabulary`);
    if (rel.direction !== null && !DIRECTIONS.includes(rel.direction)) e(`${id} direction "${rel.direction}" is not one of ${DIRECTIONS.join(', ')} or null`);
    const nullFields = [rel.causes?.length ? null : 'causes', rel.outcome == null ? 'outcome' : null, rel.direction == null ? 'direction' : null, rel.condition && rel.condition.variable == null ? 'condition.variable' : null].filter(Boolean);
    if (nullFields.length && !(rel.notes || []).length) e(`${id} leaves ${nullFields.join(', ')} empty with no note`);
    const checkCompare = (variable, list, where) => {
      const allowed = ctx.vocab.values[variable];
      if (!allowed) { e(`${id} ${where} compares values of "${variable}", for which the code lists no values`); return; }
      for (const v of list) if (!allowed.includes(v)) e(`${id} ${where} value "${v}" is not one of ${variable}'s (${allowed.join(', ')})`);
    };
    if (rel.compare) checkCompare(rel.causes?.[0], rel.compare, 'relation.compare');
    if (rel.condition?.compare) checkCompare(rel.condition.variable, rel.condition.compare, 'relation.condition.compare');
    if (['condition'].includes(r.claimKind) && !rel.condition) e(`${id} is a condition claim with no condition`);
    if (['interaction', 'whole'].includes(r.claimKind) && (rel.causes || []).length < 2 && !(rel.notes || []).length) e(`${id} is an ${r.claimKind} claim naming fewer than two variables with no note`);
    if (!rel.plain || !String(rel.plain).trim()) e(`${id} has no plain wording of its relation`);

    // trueInModel and its evidence
    if (!TRUTH.includes(r.trueInModel)) e(`${id} trueInModel ${JSON.stringify(r.trueInModel)} is not true, false or "unknown"`);
    const evidence = r.truth?.evidence || [];
    const settled = evidence.some((x) => x.settles === 'model');
    if (r.trueInModel !== 'unknown' && !settled) e(`${id} trueInModel is ${r.trueInModel} with no evidence that settles the model`);
    if (r.trueInModel === 'unknown' && !(r.flags || []).length) e(`${id} is unknown in the model with no flag`);
    if ((r.nodeKind === 'knowledge' && r.trueInModel === false) || (r.nodeKind === 'misconception' && r.trueInModel === true)) {
      if (!(r.flags || []).length) e(`${id} is a ${r.nodeKind} statement marked ${r.trueInModel} with no flag`);
    }
    for (const x of evidence) {
      if (!SETTLES.includes(x.settles)) e(`${id} evidence settles "${x.settles}", not one of ${SETTLES.join(', ')}`);
      if (x.source === 'tested_by') {
        const n = mcNodes.get(x.node);
        const entries = (n?.tested_by || []).filter((t) => t.sim === sim);
        if (!n) { e(`${id} evidence names the node ${x.node}, which misconceptions.json does not have`); continue; }
        if (!entries.length) { e(`${id} evidence: ${x.node} has no tested_by entry for ${sim}`); continue; }
        const hit = entries.find((t) => [t.experiment, t.needs, t.none_possible].some((s) => typeof s === 'string' && s.includes(x.quote)));
        if (!hit) e(`${id} evidence quote is not in ${x.node}'s ${sim} tested_by: "${x.quote}"`);
        else if (x.settles === 'model' && (hit.needs || hit.none_possible)) e(`${id} evidence from ${x.node} settles the model, but that tested_by entry is needs or none_possible`);
        else if (x.settles === 'model-cannot-show' && !(hit.needs || hit.none_possible)) e(`${id} evidence from ${x.node} says the model cannot show it, but that tested_by entry has neither needs nor none_possible`);
      } else if (x.source === 'teacher-edition') {
        const t = tg.get(x.entry);
        if (!t) { e(`${id} evidence names ${x.entry}, which teacher-guidance.json does not have`); continue; }
        if (t.module !== sim) e(`${id} evidence ${x.entry} is from ${t.module}, not ${sim}`);
        if (!Object.values(t.expects || {}).some((v) => String(v).includes(x.quote))) e(`${id} evidence quote is not in ${x.entry}'s expects: "${x.quote}"`);
        if (x.settles === 'model-cannot-show') e(`${id} evidence ${x.entry}: a teacher-edition quote cannot say the model cannot show it`);
      } else if (x.source === 'measurement') {
        // Our own measurement in the running simulation (plan 012 G5c, 2026-12-03): the completion note that reports
        // it and the raw data file(s), each of which must exist, and what was measured in plain words. It settles
        // the model only.
        if (typeof x.note !== 'string' || !/^docs\/completion\/[^/]+\.md$/.test(x.note)) e(`${id} measurement evidence names no completion note (docs/completion/<name>.md)`);
        else if (!ctx.exists(x.note)) e(`${id} measurement evidence: the note ${x.note} does not exist`);
        if (!Array.isArray(x.data) || !x.data.length) e(`${id} measurement evidence names no data file`);
        for (const f of x.data || []) {
          if (typeof f !== 'string' || !f.startsWith('docs/completion/')) e(`${id} measurement evidence data ${JSON.stringify(f)} is not under docs/completion/`);
          else if (!ctx.exists(f)) e(`${id} measurement evidence: the data file ${f} does not exist`);
        }
        if (typeof x.text !== 'string' || !x.text.trim()) e(`${id} measurement evidence says nothing about what was measured (text)`);
        if (x.settles !== 'model') e(`${id} measurement evidence settles "${x.settles}": a measurement settles the model only`);
      } else e(`${id} evidence source "${x.source}" is not tested_by, teacher-edition or measurement`);
    }

    // counterpart
    if (r.nodeKind === 'knowledge') { if (r.counterpart !== null) e(`${id} is a knowledge statement with a counterpart`); }
    else {
      const comp = ctx.misconceptions.edges.filter((x) => x.from === r.node && x.type === 'competes-with').map((x) => x.to);
      const c = r.counterpart;
      if (!c) e(`${id} is a misconception statement with no counterpart`);
      else {
        const got = (c.competesWith || []).map((x) => x.node);
        if (JSON.stringify(got) !== JSON.stringify(comp)) e(`${id} counterpart.competesWith ${got.join(', ')} differs from misconceptions.json (${comp.join(', ')})`);
        for (const x of c.competesWith || []) {
          const onNode = ctx.approved.filter((sid) => ctx.table.get(sid)?.nodeId === x.node && ctx.table.get(sid)?.nodeKind === 'knowledge');
          if (JSON.stringify(onNode) !== JSON.stringify(x.statementsOnNode)) e(`${id} counterpart ${x.node} statementsOnNode differs from the table (${onNode.join(', ') || 'none'})`);
        }
        if (c.statements !== null) {
          if (!Array.isArray(c.statements) || !c.statements.length) e(`${id} counterpart.statements is neither null nor a non-empty list`);
          for (const x of c.statements || []) {
            if (!knowledgeIds.has(x.id) || !approved.has(x.id)) { e(`${id} counterpart ${x.id} is not an approved knowledge statement of this simulation`); continue; }
            const on = comp.includes(ctx.table.get(x.id).nodeId);
            if (x.onCompetingNode !== on) e(`${id} counterpart ${x.id} onCompetingNode is ${x.onCompetingNode}, the data says ${on}`);
          }
        } else if (!c.gap) e(`${id} has no counterpart statement and no gap saying what is missing`);
        for (const n of comp) if (!kNodes.has(n)) e(`${id} competes with ${n}, which knowledge.json does not have`);
      }
    }

    // dimensions
    for (const d of r.dimensions || []) {
      if (!DIMENSIONS_ORDER.includes(d.dimension)) e(`${id} dimension "${d.dimension}" is not one of ${DIMENSIONS_ORDER.join(', ')}`);
      if (d.basis === 'data') {
        if (ctx.vocab.dimension[d.via] !== d.dimension) e(`${id} dimension ${d.dimension} via ${d.via} is marked data, but the mapping gives ${ctx.vocab.dimension[d.via] ?? 'nothing'}`);
        if (!ctx.vocab.dimensionRefs.includes(d.ref)) e(`${id} dimension ref "${d.ref}" is not one of the mappings`);
      } else if (d.basis !== 'reading' || !d.reason) e(`${id} dimension ${d.dimension} via ${d.via} is neither data nor a reading with a reason`);
    }
    // a data mapping that applies must be listed
    for (const v of vars) {
      const dim = ctx.vocab.dimension[v];
      if (dim && !(r.dimensions || []).some((d) => d.via === v && d.dimension === dim)) e(`${id} names ${v}, which the data maps to ${dim}, but does not list it`);
    }

    // systems
    for (const s of r.systems || []) {
      const cell = cells[s.entry];
      if (!cell) { e(`${id} systems entry "${s.entry}" has no cell for ${sim} in ct-evidence.json`); continue; }
      const named = [cell.example, cell.note].some((t) => t && new RegExp(`\\b${id}\\b`).test(t));
      if (s.basis === 'data' && !named) e(`${id} systems ${s.entry} is marked data, but the ${sim} ${s.entry} cell does not name it`);
      if (s.basis === 'reading' && !s.reason) e(`${id} systems ${s.entry} is a reading with no reason`);
      if (s.basis !== 'data' && s.basis !== 'reading') e(`${id} systems ${s.entry} basis "${s.basis}"`);
    }
    for (const [entry, cell] of Object.entries(cells)) {
      if ([cell.example, cell.note].some((t) => t && new RegExp(`\\b${id}\\b`).test(t)) && !(r.systems || []).some((s) => s.entry === entry && s.basis === 'data'))
        e(`${id} is named by the ${sim} ${entry} cell, but its systems do not list ${entry} as data`);
    }
    if (!r.basis || !['node', 'claimKind', 'learningPoint', 'relation', 'trueInModel'].every((k) => typeof r.basis[k] === 'string' && /^(data|reading)\b/.test(r.basis[k]))) e(`${id} basis does not say data or reading for every field`);
  }

  for (const s of strings(doc)) for (const w of FORBIDDEN) if (s.toLowerCase().includes(w)) e(`forbidden word "${w}" in "${s.slice(0, 80)}"`);
  return errs;
}

// ---- The review sheet -------------------------------------------------------------
const truthWord = (t) => (t === true ? 'true' : t === false ? 'false' : 'unknown');
const fmtVar = (v) => `\`${v}\``;

export function renderSheet(doc, ctx) {
  const sim = ctx.sim, S = SIMS[sim];
  const lpText = new Map(ctx.lesson.learning_points.map((l) => [l.id, l.text]));
  const nodeText = new Map([...ctx.knowledge.nodes, ...ctx.misconceptions.nodes].map((n) => [n.id, n.text]));
  const claims = doc.claims;
  const L = [];
  L.push(`# ${S.name}: claim records for review (plan 012, unit G1)`);
  L.push('');
  L.push(`GENERATED by \`node scripts/pedagogy-claims.mjs\` from \`${S.claims}\`, the approved statement table`);
  L.push(`\`${S.table}\` and the stores in \`docs/pedagogy/store/\`. Do not edit except the \`Owner:\` lines.`);
  L.push('');
  L.push('**What this is.** Every approved statement that states a claim about how the simulation behaves, one block each,');
  L.push('grouped under the learning point it belongs to (decision D1). For each: the approved wording, its claim kind,');
  L.push('the relation in plain words and in the simulation\'s own setting and outcome names, whether it holds in the');
  L.push('simulation and on what evidence, the true claim a misconception statement competes with, and the dimensions');
  L.push('(materials, space, time) and systems-profile entries (S1 to S6) it can evidence. "data" means a repository file');
  L.push('says it; "reading" means the drafting agent concluded it. Nothing here is shown to a student.');
  L.push('');
  L.push('**Reviewing the claim kinds here also settles plan 010\'s ruling S6** (the owner reviews the systems lens:');
  L.push('`docs/pedagogy/store/authored/claim-kinds.json`, `reviewed_by_owner: false`) for this simulation\'s approved');
  L.push('statements, the claims below and the "about" labels at the end; Connected Bio\'s are not in plan 012. Ruling S6');
  L.push('is the sixth of plan 010\'s owner rulings; it is not the profile entry S6 ("a named limit of the model") used below.');
  L.push('');
  L.push('**How to answer.** On each `Owner:` line keep `approve`, or write `change:` and what to change. A claim marked');
  L.push('`unknown` in the model is one the sources do not settle; say what the model does if you know, or leave it.');
  L.push('');
  // summary
  const byKind = {}, byTruth = { true: 0, false: 0, unknown: 0 };
  for (const r of claims) { byKind[r.claimKind] = (byKind[r.claimKind] || 0) + 1; byTruth[truthWord(r.trueInModel)]++; }
  const kinds = ['effect', 'condition', 'interaction', 'mechanism', 'whole'];
  const noCounterpart = claims.filter((r) => r.counterpart && r.counterpart.statements === null).map((r) => r.id);
  const offNode = claims.filter((r) => r.counterpart?.statements?.some((x) => !x.onCompetingNode)).map((r) => r.id);
  const flagged = claims.filter((r) => (r.flags || []).length);
  const nulls = claims.filter((r) => !(r.relation.causes || []).length || r.relation.outcome == null || r.relation.direction == null);
  L.push('## Summary');
  L.push('');
  L.push('| | Count |');
  L.push('|---|---|');
  L.push(`| Approved statements | ${ctx.approved.length} |`);
  L.push(`| Claims (this sheet) | ${claims.length} |`);
  L.push(`| "About" statements (not claims; listed at the end) | ${doc.about.length} |`);
  for (const k of kinds) L.push(`| Claims of kind ${k} | ${byKind[k] || 0} |`);
  L.push(`| Knowledge / misconception statements | ${claims.filter((r) => r.nodeKind === 'knowledge').length} / ${claims.filter((r) => r.nodeKind === 'misconception').length} |`);
  L.push(`| True in the model / false / unknown | ${byTruth.true} / ${byTruth.false} / ${byTruth.unknown} |`);
  L.push(`| Misconception statements whose true claim is stated nowhere (counterpart: none) | ${noCounterpart.length}${noCounterpart.length ? ': ' + noCounterpart.join(', ') : ''} |`);
  L.push(`| Misconception statements whose counterpart is on a node they do not compete with | ${offNode.length}${offNode.length ? ': ' + offNode.join(', ') : ''} |`);
  const gaps = claims.filter((r) => r.counterpart?.gap).map((r) => r.id);
  L.push(`| Misconception statements with a gap for unit G2 (a true claim or mechanism stated nowhere) | ${gaps.length}${gaps.length ? ': ' + gaps.join(', ') : ''} |`);
  L.push(`| Claims with a cause, outcome or direction left empty | ${nulls.length} |`);
  L.push(`| Claims with at least one flag | ${flagged.length} |`);
  L.push('');
  L.push('**The vocabulary** a relation may name (read from the code by the script):');
  L.push('');
  for (const [src, ids] of Object.entries(ctx.vocab.sources)) L.push(`- ${src}: ${ids.map(fmtVar).join(', ')}`);
  L.push('');
  L.push('**When evidence settles the model.** A tested_by entry for this simulation with no `needs` (an experiment in this');
  L.push('simulation that tells the idea apart from the competing one), a tested_by text that says what the model shows, or');
  L.push('a teacher-edition answer that reports what a run or the simulation showed. A teacher-edition answer that states the');
  L.push('idea without tying it to the simulation settles the science only, and the claim stays `unknown`.');
  if (claims.some((r) => (r.truth?.evidence || []).some((x) => x.source === 'measurement'))) {
    L.push('A measurement (plan 012 G5c) is one this plan took in the running simulation: the completion note that reports it and');
    L.push('its raw data files are named, and it settles the model.');
  }
  L.push('');
  // groups
  const order = [];
  for (const r of claims) if (!order.includes(r.learningPoint)) order.push(r.learningPoint);
  order.sort((a, b) => ctx.lesson.learning_points.findIndex((l) => l.id === a) - ctx.lesson.learning_points.findIndex((l) => l.id === b));
  const rivalsOf = (id) => claims.filter((r) => r.counterpart?.statements?.some((x) => x.id === id)).map((r) => r.id);
  for (const lp of order) {
    L.push(`## ${lp}`);
    L.push('');
    L.push(`> ${lpText.get(lp)}`);
    L.push('');
    for (const r of claims.filter((x) => x.learningPoint === lp)) {
      const row = ctx.table.get(r.id);
      const rel = r.relation;
      L.push(`### ${r.id} · ${r.claimKind} · ${r.nodeKind} statement`);
      L.push('');
      L.push(`> ${row.words}`);
      L.push('');
      const ownLp = ctx.knowledge.nodes.find((n) => n.id === r.node)?.learning_points?.[0];
      L.push(`- **Node:** ${r.node}${ownLp === lp ? ' (the learning point above)' : ': ' + nodeText.get(r.node)}`);
      L.push(`- **Pages:** ${row.pages.join(', ') || 'none'}`);
      const causes = (rel.causes || []).length ? rel.causes.map(fmtVar).join(' + ') : '(none: see notes)';
      const cmp = rel.compare ? ` (${rel.compare.join(' → ')})` : '';
      const cond = rel.condition ? `; condition: ${rel.condition.variable ? fmtVar(rel.condition.variable) + ' ' : ''}${rel.condition.compare ? '(' + rel.condition.compare.join(' → ') + ') ' : ''}${rel.condition.text}` : '';
      const mech = rel.mechanism ? `; mechanism named: ${rel.mechanism}` : '';
      L.push(`- **Relation:** ${rel.plain}`);
      L.push(`  - ${causes}${cmp} → ${rel.outcome ? fmtVar(rel.outcome) : '(none: see notes)'}: ${rel.direction ?? '(none: see notes)'}${cond}${mech}`);
      for (const n of rel.notes || []) L.push(`  - Note: ${n}`);
      L.push(`- **In the model: ${truthWord(r.trueInModel)}** (${r.truth.from.join(', ')})`);
      for (const x of r.truth.evidence) {
        if (x.source === 'measurement') { L.push(`  - measurement, ${x.note}${x.section ? ` section ${x.section}` : ''} (data: ${x.data.join(', ')}), settles ${x.settles}: ${x.text}`); continue; }
        const where = x.source === 'tested_by' ? `tested_by of ${x.node}` : `teacher edition ${x.entry} (${ctx.guidance.entries.find((t) => t.id === x.entry)?.page ?? '?'})`;
        L.push(`  - ${where}, settles ${x.settles}: "${x.quote}"${x.note ? ` (${x.note})` : ''}`);
      }
      if (r.counterpart) {
        const c = r.counterpart;
        const comp = c.competesWith.map((x) => `${x.node} (${x.statementsOnNode.join(', ') || 'no statement here'})`).join('; ');
        L.push(`- **Competes with (data):** ${comp}`);
        if (c.statements) L.push(`- **Counterpart (reading):** ${c.statements.map((x) => `${x.id}${x.onCompetingNode ? '' : ' (not on a competing node)'}: ${x.why}`).join('; ')}`);
        else L.push('- **Counterpart (reading): none.** The true claim is stated nowhere as an approved statement.');
        if (c.note) L.push(`  - Note: ${c.note}`);
        if (c.gap) L.push(`  - Gap (for unit G2): ${c.gap}`);
      } else {
        const rv = rivalsOf(r.id);
        L.push(`- **Misconception statements that name it as their counterpart:** ${rv.join(', ') || 'none'}`);
      }
      L.push(`- **Dimensions:** ${(r.dimensions || []).map((d) => `${d.dimension} (${d.via}; ${d.basis === 'data' ? 'data: ' + d.ref.split(' ').pop() : 'reading: ' + d.reason})`).join('; ') || 'none'}`);
      L.push(`- **Systems:** ${(r.systems || []).map((s) => `${s.entry} (${s.basis === 'data' ? 'data: ct-evidence.json ' + s.ref.split('.').slice(-2).join(' ') + ' names it' : 'reading: ' + s.reason})`).join('; ') || 'none'}`);
      for (const f of r.flags || []) L.push(`- **Flag:** ${f}`);
      L.push('- Owner: approve | change:');
      L.push('');
    }
  }
  L.push('## The "about" statements (not claims)');
  L.push('');
  L.push('Approved statements with no claim kind in `claim-kinds.json`: they are about inquiry, representation, the');
  L.push('model\'s limits and so on, and are kept apart from the claims (decision D1). Listed as they stand; the label is');
  L.push('`claim-kinds.json`\'s `unclassified.<id>.about`.');
  L.push('');
  L.push('| Id | About | Node | Wording | Owner: approve \\| change: |');
  L.push('|---|---|---|---|---|');
  for (const a of doc.about) L.push(`| ${a.id} | ${a.about} | ${a.node} | ${ctx.table.get(a.id)?.words.replace(/\|/g, '\\|') ?? ''} | |`);
  L.push('');
  return L.join('\n');
}

// ---- Plan 023, unit EC5: Evolution Readiness (new; wildfire's and flood's code above is unchanged) -------------------
// One claim record per statement of EVO_PROPOSED_STATEMENTS (packages/contracts/src/statements/evolution.ts), or an
// `about` entry with claim-kinds.json's label. Nothing is approved (plan 023 D3), so the statements are the PROPOSED
// table's, not an approved list. Truth is settled in the model (D16) by a quotation of a saved input: every true or
// false record has an evidence item with `settles: "model"` whose `quote` occurs in its `file`, a file under
// docs/sims/evolution-readiness/inputs/ or fixtures/evolution-readiness/; an "unknown" record's evidence all says
// `settles: "model-cannot-show"`. Vocabulary: ER_SETTING_IDS (facts/settings.ts), ER_VERDICT_OUTCOMES (facts/verdicts.ts)
// and ER_STATE_OUTCOMES (facts/state-read.ts), read from the code.
export const EVO_CLAIMS = {
  sim: 'evolution-readiness', short: 'evo', name: 'Evolution Readiness',
  claims: 'docs/pedagogy/store/authored/claims-evo.json',
  table: 'packages/contracts/src/statements/evolution.ts',
  sheet: 'docs/pedagogy/review/claims-evo.md',
};
export const EVO_EVIDENCE_DIRS = ['docs/sims/evolution-readiness/inputs/', 'fixtures/evolution-readiness/'];
// Plan 023 BG9: the claims settled in the model where the model fakes the mechanism (docs/completion/023-EC4.md, the
// BG9 rows; ST-E-044 is an about entry since EC5). Each must carry the flag `model-mechanism-differs`.
export const EVO_BG9 = ['ST-E-028', 'ST-E-042', 'ST-E-043', 'ST-E-045', 'ST-E-046', 'ST-E-047'];
export const EVO_BG9_FLAG = 'model-mechanism-differs';
const ER_DIR = 'apps/activity/src/sims/evolution-readiness/facts/';

export function evoVocabularyOf(readFile = readRoot) {
  const settings = arrayStrings(constBody(readFile(`${ER_DIR}settings.ts`), 'ER_SETTING_IDS'));
  const outcomes = [...arrayStrings(constBody(readFile(`${ER_DIR}verdicts.ts`), 'ER_VERDICT_OUTCOMES')), ...arrayStrings(constBody(readFile(`${ER_DIR}state-read.ts`), 'ER_STATE_OUTCOMES'))];
  return { settings, outcomes };
}

export function loadEvoContext(readFile = readRoot) {
  const json = (f) => JSON.parse(readFile(f));
  return {
    table: tableRows(readFile(EVO_CLAIMS.table)),
    claimKinds: json('docs/pedagogy/store/authored/claim-kinds.json'),
    misconceptions: json('docs/pedagogy/store/misconceptions.json'),
    knowledge: json('docs/pedagogy/store/knowledge.json'),
    lesson: json('docs/pedagogy/store/lesson.json'),
    vocab: evoVocabularyOf(readFile),
    readFile: (f) => { try { return readFile(f); } catch { return null; } },
  };
}

export function checkEvoClaims(doc, ctx) {
  const errs = [];
  const e = (m) => errs.push(`G1 evo: ${m}`);
  if (doc.status !== 'PROPOSED') e(`status is ${JSON.stringify(doc.status)}, not PROPOSED`);
  if (doc.sim !== EVO_CLAIMS.sim) e(`sim is ${JSON.stringify(doc.sim)}`);
  if (doc.reviewed_by_owner !== false) e('reviewed_by_owner is not false');
  const claims = doc.claims ?? [], about = doc.about ?? [];
  const ids = [...claims, ...about].map((r) => r.id);
  for (const id of ctx.table.keys()) {
    const n = ids.filter((x) => x === id).length;
    if (n !== 1) e(`${id} appears ${n} times among claims and about (once each)`);
  }
  for (const id of ids) if (!ctx.table.has(id)) e(`${id} is not a statement of EVO_PROPOSED_STATEMENTS`);
  const lps = new Set(ctx.lesson.learning_points.filter((l) => l.module === 'evolution-readiness').map((l) => l.id));
  const comp = (node) => ctx.misconceptions.edges.filter((x) => x.from === node && x.type === 'competes-with').map((x) => x.to);
  const onNode = (node) => [...ctx.table.values()].filter((r) => r.nodeId === node).map((r) => r.id);
  const claimIds = new Set(claims.map((r) => r.id));
  const flagsUsed = Object.keys(doc.flagsUsed ?? {});
  const disagreements = new Set((doc.disagreementsWithEC4 ?? []).map((d) => d.id));
  const inDirs = (f) => typeof f === 'string' && EVO_EVIDENCE_DIRS.some((d) => f.startsWith(d));
  for (const r of claims) {
    const id = r.id, row = ctx.table.get(id);
    if (!row) continue;
    if (r.node !== row.nodeId || r.nodeKind !== row.nodeKind) e(`${id} node ${r.node} (${r.nodeKind}) differs from the table's ${row.nodeId} (${row.nodeKind})`);
    const ck = ctx.claimKinds.classified[id];
    if (!ck) e(`${id} has no claim kind in claim-kinds.json classified`);
    else if (r.claimKind !== ck.kind) e(`${id} claimKind ${r.claimKind} differs from claim-kinds.json (${ck.kind})`);
    if (!lps.has(r.learningPoint)) e(`${id} learningPoint ${r.learningPoint} is not an Evolution Readiness learning point`);
    if (r.nodeKind === 'knowledge' && r.node !== `K-${r.learningPoint}`) e(`${id} learningPoint ${r.learningPoint} is not its node's (${r.node})`);
    if (r.nodeKind === 'misconception' && !comp(r.node).includes(`K-${r.learningPoint}`)) e(`${id} learningPoint ${r.learningPoint} is not one of a node ${r.node} competes with`);
    if (JSON.stringify(r.pages) !== JSON.stringify(row.pages)) e(`${id} pages ${JSON.stringify(r.pages)} differ from the table's ${JSON.stringify(row.pages)}`);
    const rel = r.relation ?? {};
    for (const c of rel.causes ?? ['(no causes list)']) if (!ctx.vocab.settings.includes(c)) e(`${id} cause "${c}" is not in ER_SETTING_IDS`);
    if (rel.outcome !== null && !ctx.vocab.outcomes.includes(rel.outcome)) e(`${id} outcome "${rel.outcome}" is not an Evolution Readiness outcome`);
    if (rel.direction !== null && !DIRECTIONS.includes(rel.direction)) e(`${id} direction "${rel.direction}" is not one of ${DIRECTIONS.join(', ')}`);
    if (rel.condition !== null && (typeof rel.condition !== 'object' || typeof rel.condition.text !== 'string' || (rel.condition.variable !== null && !ctx.vocab.settings.includes(rel.condition.variable)))) e(`${id} condition is not null or { variable: null | a setting, text }`);
    if (typeof rel.plain !== 'string' || !rel.plain.trim()) e(`${id} relation has no plain words`);
    if (!TRUTH.includes(r.trueInModel)) e(`${id} trueInModel ${JSON.stringify(r.trueInModel)} is not true, false or "unknown"`);
    const ev = r.truth?.evidence ?? [];
    if (r.trueInModel === true || r.trueInModel === false) {
      const settling = ev.filter((x) => x.settles === 'model');
      if (!settling.length) e(`${id} is ${r.trueInModel} with no evidence item settles "model"`);
      for (const x of settling) {
        if (!inDirs(x.file)) { e(`${id} evidence file ${JSON.stringify(x.file)} is not under ${EVO_EVIDENCE_DIRS.join(' or ')}`); continue; }
        const text = ctx.readFile(x.file);
        if (text === null) e(`${id} evidence file ${x.file} does not exist`);
        else if (typeof x.quote !== 'string' || !x.quote.trim() || !text.includes(x.quote)) e(`${id} evidence quote ${JSON.stringify(x.quote)} is not in ${x.file}`);
      }
      const agrees = r.nodeKind === 'knowledge' ? r.trueInModel === true : r.trueInModel === false;
      if (!agrees && !disagreements.has(id)) e(`${id} is ${r.trueInModel} on a ${r.nodeKind} node and is not listed in disagreementsWithEC4`);
    } else if (r.trueInModel === 'unknown') {
      if (!ev.length || ev.some((x) => x.settles !== 'model-cannot-show')) e(`${id} is "unknown": every evidence item must say settles "model-cannot-show"`);
    }
    for (const x of ev) if (!SETTLES.includes(x.settles)) e(`${id} evidence settles ${JSON.stringify(x.settles)} is not one of ${SETTLES.join(', ')}`);
    for (const f of r.flags ?? []) if (!flagsUsed.includes(f)) e(`${id} flag "${f}" is not explained in flagsUsed`);
    if (EVO_BG9.includes(id) && !(r.flags ?? []).includes(EVO_BG9_FLAG)) e(`${id} is a BG9 claim without the flag ${EVO_BG9_FLAG}`);
    if (r.nodeKind === 'misconception') {
      const c = r.counterpart;
      const want = comp(r.node);
      if (!c) e(`${id} misconception has no counterpart`);
      else {
        const got = (c.competesWith ?? []).map((x) => x.node);
        if (JSON.stringify(got) !== JSON.stringify(want)) e(`${id} counterpart.competesWith ${got.join(', ')} differs from misconceptions.json (${want.join(', ')})`);
        for (const x of c.competesWith ?? []) if (JSON.stringify(x.statementsOnNode) !== JSON.stringify(onNode(x.node))) e(`${id} statementsOnNode of ${x.node} differs from the table`);
        if (!(c.statements ?? []).length) e(`${id} names no counterpart statement`);
        for (const s of c.statements ?? []) {
          if (!claimIds.has(s.id)) e(`${id} counterpart ${s.id} is not a claim record`);
          else if (ctx.table.get(s.id).nodeKind !== 'knowledge') e(`${id} counterpart ${s.id} is not on a knowledge node`);
          else if (s.onCompetingNode !== want.includes(ctx.table.get(s.id).nodeId)) e(`${id} counterpart ${s.id} onCompetingNode is not what misconceptions.json says`);
          if (typeof s.why !== 'string' || !s.why.trim()) e(`${id} counterpart ${s.id} has no why`);
        }
      }
    } else if (r.counterpart !== null) e(`${id} is on a knowledge node; counterpart must be null`);
    // Plan 028, unit AP (G-CL; the owner's DEC-guards yes, 2026-12-10): a record may be reviewed by the owner when it
    // carries the owner's mark (evoOwnerMarked; approvedBy names docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md). The
    // file stays PROPOSED with reviewed_by_owner false: the marks are per item. Old value: reviewed_by_owner false on
    // every record.
    if (r.reviewed_by_owner !== false && !(r.reviewed_by_owner === true && evoOwnerMarked(r))) e(`${id} reviewed_by_owner is not false, nor true with the owner's mark`);
  }
  for (const a of about) {
    const u = ctx.claimKinds.unclassified[a.id];
    if (!u) e(`${a.id} is an about entry with no claim-kinds.json unclassified entry`);
    else if (a.about !== u.about) e(`${a.id} about "${a.about}" differs from claim-kinds.json (${u.about})`);
    if (ctx.claimKinds.classified[a.id]) e(`${a.id} is an about entry but claim-kinds.json classifies it`);
    if (a.reviewed_by_owner !== false && !(a.reviewed_by_owner === true && evoOwnerMarked(a))) e(`${a.id} reviewed_by_owner is not false, nor true with the owner's mark`);
  }
  for (const s of strings(doc)) for (const w of FORBIDDEN) if (new RegExp(`\\b${w}\\b`, 'i').test(s)) e(`forbidden word "${w}" in "${s.slice(0, 60)}"`);
  return errs;
}

export function renderEvoSheet(doc, ctx) {
  const lpText = new Map(ctx.lesson.learning_points.map((l) => [l.id, l.text]));
  const L = [];
  L.push('# Evolution Readiness: claim records for review (plan 023, unit EC5)');
  L.push('');
  L.push(`GENERATED by \`node scripts/pedagogy-claims.mjs\` from \`${EVO_CLAIMS.claims}\` and the PROPOSED statement table`);
  L.push(`\`${EVO_CLAIMS.table}\`. Do not edit except the \`Owner:\` lines.`);
  L.push('');
  L.push('**PROPOSED, NOT APPROVED (plan 023 D3).** Every record was drafted by an agent; none is reviewed by the owner.');
  L.push('Truth is the model\'s, read in the pinned source and quoted from a saved input (D16); nothing was run.');
  L.push('Records flagged `model-mechanism-differs` hold in the model only because the model fakes the mechanism (BG9).');
  L.push('');
  const byLp = new Map();
  for (const r of doc.claims) byLp.set(r.learningPoint, [...(byLp.get(r.learningPoint) ?? []), r]);
  for (const lp of [...byLp.keys()].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
    L.push(`## ${lp}: ${lpText.get(lp) ?? ''}`);
    L.push('');
    for (const r of byLp.get(lp)) {
      const row = ctx.table.get(r.id);
      L.push(`### ${r.id} (${r.nodeKind}, ${r.claimKind})`);
      L.push('');
      L.push(`> ${row?.words ?? ''}`);
      L.push('');
      L.push(`- Node: ${r.node}. Pages: ${r.pages.join(', ')}.`);
      L.push(`- Relation: ${r.relation.plain} Causes: ${r.relation.causes.length ? r.relation.causes.map(fmtVar).join(', ') : 'none named'}; outcome: ${r.relation.outcome ? fmtVar(r.relation.outcome) : 'none named'}; direction: ${r.relation.direction ?? 'none'}${r.relation.condition ? `; condition: ${r.relation.condition.text}` : ''}.`);
      for (const n of r.relation.notes ?? []) L.push(`  - ${n}`);
      L.push(`- True in the model: **${truthWord(r.trueInModel)}**. Evidence:`);
      for (const x of r.truth.evidence) L.push(`  - \`${x.quote}\` (${x.file}${x.clone ? `; ${x.clone}` : ''})${x.note ? ` ${x.note}` : ''}`);
      if (r.counterpart) for (const s of r.counterpart.statements) L.push(`- Counterpart: ${s.id}. ${s.why}`);
      for (const f of r.flags) L.push(`- **Flag:** ${f}`);
      L.push('- Owner: approve | change:');
      L.push('');
    }
  }
  L.push('## The "about" statements (not claims)');
  L.push('');
  L.push('Statements with no claim kind: they say how to find something out or what a representation shows, not how the');
  L.push('model behaves. The label is `claim-kinds.json`\'s `unclassified.<id>.about`.');
  L.push('');
  L.push('| Id | About | Node | Wording | Owner: approve \\| change: |');
  L.push('|---|---|---|---|---|');
  for (const a of doc.about) L.push(`| ${a.id} | ${a.about} | ${a.node} | ${ctx.table.get(a.id)?.words.replace(/\|/g, '\\|') ?? ''} | |`);
  L.push('');
  return L.join('\n');
}

export function run({ check = false, readFile = readRoot, write = true, outDir = null } = {}) {
  const errs = [], sheets = {};
  for (const sim of Object.keys(SIMS)) {
    const ctx = loadContext(sim, readFile);
    const doc = JSON.parse(readFile(SIMS[sim].claims));
    errs.push(...checkClaims(doc, ctx));
    if (!check) sheets[sim] = renderSheet(doc, ctx);
  }
  // Plan 023, unit EC5: Evolution Readiness's claim records and sheet.
  {
    const ctx = loadEvoContext(readFile);
    const doc = JSON.parse(readFile(EVO_CLAIMS.claims));
    errs.push(...checkEvoClaims(doc, ctx));
    if (!check) sheets[EVO_CLAIMS.sim] = renderEvoSheet(doc, ctx);
  }
  if (check || errs.length) return { errs, sheets };
  if (write) for (const [sim, md] of Object.entries(sheets)) {
    const sheet = sim === EVO_CLAIMS.sim ? EVO_CLAIMS.sheet : SIMS[sim].sheet;
    const out = outDir ? path.join(outDir, path.basename(sheet)) : path.join(ROOT, sheet);
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, md);
  }
  return { errs, sheets };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const { errs } = run({ check });
  for (const x of errs) console.error(x);
  if (errs.length) { console.error(`${errs.length} problem(s)`); process.exit(1); }
  console.log(check ? 'pedagogy-claims: check passed' : `pedagogy-claims: wrote ${[...Object.values(SIMS).map((s) => s.sheet), EVO_CLAIMS.sheet].join(', ')}`);
}
