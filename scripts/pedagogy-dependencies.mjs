#!/usr/bin/env node
// Plan 012, unit G4: what each claim depends on, for wildfire and flood.
// Authored data: docs/pedagogy/store/authored/dependencies-wildfire.json and dependencies-flood.json
// (an experience vocabulary, skills, alternative-route groups, typed edges, the disposition of the
// store's learning-point edges, and the systems-reasoning record); this file holds their check, the
// edges derived from unit G3's reveal conditions, and the owner's review sheet for each.
//   node scripts/pedagogy-dependencies.mjs            write docs/pedagogy/review/dependencies-wildfire.md and dependencies-flood.md
//   node scripts/pedagogy-dependencies.mjs --check    print the check's errors and exit 1 if any
// `checkDependencies` is also run by scripts/pedagogy-check.mjs (a self-contained block).
//
// Edge direction: `from` is the claim being approached, `to` is what it needs. Owner decision D4
// (plan 012): only `strength: "requires"` edges will ever gate (unit G8); `order-only` edges never
// do; an `anyOf` group is met by any one of its routes; and no edge whose basis is not `stated` gates
// anything before the owner has reviewed it (every such `requires` edge is in the sheet's review
// list, which the check confirms).
//
// Derived edges. The displays and tools each claim's reveal conditions use (G3's `read`, and the
// tools and levees in `vary` and `hold`) are not authored here: `deriveDisplayEdges` derives them
// from reveal-<sim>.json, always `order-only` (unit G14 offers a tour for an affordance a
// within-reach claim needs; such a need does not put the claim out of reach). The simulation's map
// (`map`, on screen on every page) is not listed as a need.
//
// Names the record can show today are read from the code, never listed by hand: process facts
// (PROCESS_FACTS, packages/contracts/src/engine.ts), view facts (ViewFacts), run facts (RunFacts,
// RunOutcomeFacts), entry kinds (EVIDENCE_KINDS, packages/contracts/src/evidence.ts), stream event
// names (quoted in the simulation's own code files listed below) and report descriptors
// (packages/reporting/src/descriptors.ts).
// Output bytes depend on the inputs only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';
import { constBody, arrayStrings } from './pedagogy/ts-tables.mjs';
import { SIMS as CLAIM_SIMS, vocabularyOf, tableRows } from './pedagogy-claims.mjs';
import { REVEAL_SIMS, displaysOf } from './pedagogy-reveal.mjs';
import { FORBIDDEN } from './pedagogy-ct-evidence.mjs';
import { evoOwnerMarked } from './pedagogy-scaffold-wording.mjs'; // Plan 028 AP: the owner's mark (evo guards)

export const DEP_SIMS = {
  'wildfire-model': {
    short: 'wildfire', name: 'Wildfire', letter: 'W',
    deps: 'docs/pedagogy/store/authored/dependencies-wildfire.json',
    gaps: 'docs/pedagogy/store/authored/gaps-wildfire.json',
    sheet: 'docs/pedagogy/review/dependencies-wildfire.md',
    // Plan 019, unit M2: wildfire's student-act names moved unchanged from features/tour.ts (ACT_EVENTS) to contracts
    // WILDFIRE_STUDENT_ACTS (was 'apps/activity/src/features/tour.ts').
    eventFiles: ['packages/contracts/src/sims/wildfire-model.ts', 'apps/activity/src/engine/facts/view.ts'],
  },
  'flooding-model': {
    short: 'flood', name: 'Flood', letter: 'F',
    deps: 'docs/pedagogy/store/authored/dependencies-flood.json',
    gaps: 'docs/pedagogy/store/authored/gaps-flood.json',
    sheet: 'docs/pedagogy/review/dependencies-flood.md',
    eventFiles: ['apps/activity/src/sims/flooding-model/run-lifecycle.ts', 'apps/activity/src/sims/flooding-model/reporting/extractor.ts'],
  },
};
export const KINDS = ['conceptual', 'needs-experience', 'needs-display-or-skill', 'curricular-order'];
export const BASES = ['stated', 'implied-by-order', 'inferred'];
export const STRENGTHS = ['requires', 'order-only'];
export const DETECTABLE = ['today', 'after', 'never'];
// The plans and units an experience may wait on (the brief for G4; plan 011's F8 adds flood's thinking box).
export const AFTER_UNITS = ['011 F3', '011 F7', '011 F8', '012 G5b', '012 G6', '012 G7'];
export const SHOWN_BY_KINDS = ['process-fact', 'view-fact', 'run-fact', 'entry', 'event', 'report'];
// Plan 018 unit P1 (the owner's answer c8 of 2026-12-05): the prerequisite layer. Nodes K-<L>-PRE-<name> of kind idea
// or reading (a display-reading concept, class R), and needs edges NE-<L>-NN from an approved statement to a node,
// of kind needs-idea or needs-reading. A needs edge NEVER gates: `gates` must be false, and it is not an edge of
// `edges`, so reach (apps/activity/src/claims/reach.ts), which reads only `edges`, never sees it.
export const PRE_KINDS = ['idea', 'reading'];
export const NEEDS_KINDS = ['needs-idea', 'needs-reading'];
export const PRE_CLASSES = ['O-critical', 'O-enriching', 'R'];
// Displays every page shows as the simulation itself; reading them needs no affordance.
export const NOT_A_NEED = ['map'];
export const OWNER_CHOICES = 'Owner: keep as requires | make order-only | drop';

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const stripComments = (t) => t.replace(/\/\/[^\n]*/g, '');

// ---- Names in the code ---------------------------------------------------------------
// Top-level `readonly name` fields of `export interface NAME { … }` (nested braces skipped).
export function interfaceFields(text, name) {
  const t = stripComments(text);
  const i = t.search(new RegExp(`export interface ${name}\\b[^{]*\\{`));
  if (i < 0) return [];
  let j = t.indexOf('{', i), depth = 0, start = j + 1;
  const out = [];
  for (let k = j; k < t.length; k++) {
    if (t[k] === '{') depth++;
    else if (t[k] === '}') { if (--depth === 0) break; }
    else if (depth === 1 && t.startsWith('readonly ', k)) {
      const m = /^readonly\s+([A-Za-z_$][\w$]*)\??\s*:/.exec(t.slice(k));
      if (m) out.push(m[1]);
    }
  }
  void start;
  return out;
}

export function codeNames(sim, readFile = readRoot) {
  const engine = readFile('packages/contracts/src/engine.ts');
  const evidence = readFile('packages/contracts/src/evidence.ts');
  const descriptors = readFile('packages/reporting/src/descriptors.ts');
  const events = new Set();
  for (const f of DEP_SIMS[sim].eventFiles) for (const m of stripComments(readFile(f)).matchAll(/"([A-Z][A-Za-z]+)"/g)) events.add(m[1]);
  // Process, view and run facts are wildfire's (engine.ts); flood's page-side facts are on branch
  // flood-facts (plan 011 F3), so a flood experience that waits on them is `after`, not `today`.
  const wf = sim === 'wildfire-model';
  return {
    'process-fact': wf ? arrayStrings(constBody(engine, 'PROCESS_FACTS')) : [],
    'view-fact': wf ? interfaceFields(engine, 'ViewFacts') : [],
    'run-fact': wf ? [...interfaceFields(engine, 'RunFacts'), ...interfaceFields(engine, 'RunOutcomeFacts')] : [],
    entry: arrayStrings(constBody(evidence, 'EVIDENCE_KINDS')),
    event: [...events].sort(),
    report: [...descriptors.matchAll(/^\s+id: "([a-z0-9-]+)",/gm)].map((m) => m[1]),
  };
}

// What an affordance id may be: G3's displays (the page table's, and the reveal file's named
// displays), the simulation's settings, and (wildfire) its controls.
export function affordanceIds(sim, reveal, readFile = readRoot) {
  const v = vocabularyOf(sim, readFile);
  const settings = [...Object.values(v.sources)][0];
  const controls = sim === 'wildfire-model' ? v.sources['ANCHOR_IDS (packages/contracts/src/sims/wildfire-model.ts)'] : [];
  const named = (reveal.named || []).filter((n) => n.kind === 'display').map((n) => n.id);
  return new Set([...displaysOf(sim, readFile), ...named, ...settings, ...controls]);
}

// ---- Quotes -------------------------------------------------------------------------------
// A quote is found in its file after runs of white space, `>` quote markers, `**`, backticks and
// curly quotes are normalised. A locator "line N" must point at the line where the quote starts (or
// up to three lines before it, for a wrapped passage).
export const normQuote = (s) => String(s).replace(/^\s*>\s?/gm, ' ').replace(/\*\*/g, '').replace(/`/g, '').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
export function quoteError(src, readFile, cache) {
  if (!src || !src.file || !src.quote) return 'a source without a file or a quote';
  if (!cache.has(src.file)) { try { cache.set(src.file, readFile(src.file)); } catch { cache.set(src.file, null); } }
  const text = cache.get(src.file);
  if (text === null) return `${src.file} does not exist`;
  if (!normQuote(text).includes(normQuote(src.quote))) return `quote not in ${src.file}: "${src.quote}"`;
  const ln = /^line (\d+)/.exec(src.locator || '');
  if (ln) {
    const n = Number(ln[1]);
    const near = normQuote(text.split('\n').slice(Math.max(0, n - 1), n + 3).join('\n'));
    if (!near.includes(normQuote(src.quote).slice(0, 30))) return `quote is not at ${src.file} line ${n}: "${src.quote}"`;
  }
  return null;
}

// ---- Context --------------------------------------------------------------------------------
const pageRank = (p) => { const m = /a(\d+)p(\d+)/.exec(p || ''); return m ? Number(m[1]) * 100 + Number(m[2]) : Infinity; };

export function loadContext(sim, readFile = readRoot) {
  const S = DEP_SIMS[sim];
  const json = (f) => JSON.parse(readFile(f));
  const claims = json(CLAIM_SIMS[sim].claims);
  const reveal = json(REVEAL_SIMS[sim].reveal);
  const gaps = json(S.gaps);
  const statements = json('docs/pedagogy/store/statements.json').statements;
  const pagesOfStatement = new Map(statements.map((s) => [s.id, (s.pages || []).map((p) => p.split(':').pop())]));
  const knowledge = json('docs/pedagogy/store/knowledge.json');
  const lpEdges = knowledge.edges
    .filter((e) => (e.type === 'requires' || e.type === 'part-of') && e.from.startsWith(`K-LP-${S.letter}-`))
    .map((e) => `${e.from} ${e.type} ${e.to}`);
  let sheetText = null;
  try { sheetText = readFile(S.sheet); } catch { sheetText = null; }
  return {
    sim, claims, reveal, gaps, readFile, sheetText,
    words: tableRows(readFile(CLAIM_SIMS[sim].table)),
    records: new Map(claims.claims.map((r) => [r.id, r])),
    pagesOfStatement,
    lpEdges,
    names: codeNames(sim, readFile),
    affordances: affordanceIds(sim, reveal, readFile),
  };
}

// ---- Derived edges (from G3) ------------------------------------------------------------------
export function deriveDisplayEdges(reveal) {
  const out = [];
  for (const x of reveal.entries || []) {
    if (x.seeCounterpart || x.cannotShow) continue;
    const needs = [];
    const add = (to, why) => { if (!needs.some((n) => n.to === to)) needs.push({ to, why }); };
    for (const r of x.read || []) if (!NOT_A_NEED.includes(r.display)) add(r.display, `G3's reveal conditions for ${x.id} read the \`${r.display}\` display`);
    for (const v of [...(x.vary || []), ...(x.hold || [])]) {
      const vals = [...(v.compare || []).flat(), ...(v.values || [])];
      if (v.tool && vals.some((y) => y !== 'not used')) add(v.tool, `G3's reveal conditions for ${x.id} use the \`${v.tool}\` tool`);
      if (v.setting === 'levees' && vals.some((y) => y !== 'none')) add('levees', `G3's reveal conditions for ${x.id} place levees`);
    }
    for (const n of needs) out.push({ id: `DD-${x.id}-${n.to}`, from: x.id, to: n.to, kind: 'needs-display-or-skill', basis: 'inferred', strength: 'order-only', derived: true, reasoning: n.why });
  }
  return out;
}

// All edges a later unit reads: the authored ones and the derived ones.
export function edgesOf(doc, ctx) { return [...(doc.edges || []), ...deriveDisplayEdges(ctx.reveal)]; }

// ---- Graph helpers ------------------------------------------------------------------------
const isGap = (id) => /^GAP-[WF]-\d+$/.test(id);
export function requiresAmongClaims(edges, isClaim) {
  return edges.filter((e) => e.strength === 'requires' && isClaim(e.from) && isClaim(e.to));
}
// The first cycle among `requires` edges between claims, as a list of ids, or null.
export function findCycle(edges, isClaim) {
  const adj = new Map();
  for (const e of requiresAmongClaims(edges, isClaim)) { if (!adj.has(e.from)) adj.set(e.from, []); adj.get(e.from).push(e.to); }
  const state = new Map(), stack = [];
  let found = null;
  const visit = (n) => {
    if (found) return;
    state.set(n, 1); stack.push(n);
    for (const m of [...(adj.get(n) || [])].sort()) {
      if (found) return;
      if (state.get(m) === 1) { found = [...stack.slice(stack.indexOf(m)), m]; return; }
      if (!state.get(m)) visit(m);
    }
    stack.pop(); state.set(n, 2);
  };
  for (const n of [...adj.keys()].sort()) if (!state.get(n)) visit(n);
  return found;
}

// The review list: every `requires` edge whose basis is not `stated`, and every stated one whose
// statement-level reading (pushedDown) is the drafting agent's.
export function reviewList(doc) {
  return (doc.edges || []).filter((e) => e.strength === 'requires' && (e.basis !== 'stated' || e.pushedDown)).map((e) => e.id);
}

export function shape(doc, ctx) {
  const ids = [...ctx.records.keys()];
  const isClaim = (id) => ctx.records.has(id);
  const req = requiresAmongClaims(doc.edges || [], isClaim);
  const out = new Set(req.map((e) => e.from)), inc = new Set(req.map((e) => e.to));
  const entry = ids.filter((id) => !out.has(id));
  const top = ids.filter((id) => !inc.has(id));
  const alone = ids.filter((id) => !out.has(id) && !inc.has(id));
  // depth: longest chain of requires edges below a claim
  const below = new Map();
  const depth = (id, seen = new Set()) => {
    if (below.has(id)) return below.get(id);
    if (seen.has(id)) return 0;
    seen.add(id);
    const d = Math.max(0, ...req.filter((e) => e.from === id).map((e) => 1 + depth(e.to, seen)));
    below.set(id, d);
    return d;
  };
  for (const id of ids) depth(id);
  return { entry, top, alone, depth: below, req };
}

function strings(x, out = []) {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) for (const y of x) strings(y, out);
  else if (x && typeof x === 'object') for (const v of Object.values(x)) strings(v, out);
  return out;
}

// ---- The check ------------------------------------------------------------------------------
export function checkDependencies(doc, ctx) {
  const errs = [];
  const sim = ctx.sim, S = DEP_SIMS[sim];
  const e = (m) => errs.push(`G4 ${S.short}: ${m}`);
  const cache = new Map();
  const src = (where, s) => { const q = quoteError(s, ctx.readFile, cache); if (q) e(`${where}: ${q}`); };
  if (doc.sim !== sim) e(`sim is "${doc.sim}", want "${sim}"`);
  if (doc.claims !== CLAIM_SIMS[sim].claims) e(`claims is "${doc.claims}", want "${CLAIM_SIMS[sim].claims}"`);
  if (doc.reveal !== REVEAL_SIMS[sim].reveal) e(`reveal is "${doc.reveal}", want "${REVEAL_SIMS[sim].reveal}"`);
  if (doc.gaps !== S.gaps) e(`gaps is "${doc.gaps}", want "${S.gaps}"`);
  if (doc.reviewed_by_owner !== false && !doc.review) e('reviewed_by_owner is set with no review block');

  // experiences and skills
  const exp = new Map(), skills = new Map();
  const checkDetect = (where, x) => {
    if (!DETECTABLE.includes(x.detectable)) { e(`${where}: detectable "${x.detectable}" is not one of ${DETECTABLE.join(', ')}`); return; }
    if (x.detectable === 'today') {
      if (!(x.shownBy || []).length) e(`${where}: detectable today but names nothing that shows it (shownBy)`);
      for (const s of x.shownBy || []) {
        if (!SHOWN_BY_KINDS.includes(s.kind)) e(`${where}: shownBy kind "${s.kind}" is not one of ${SHOWN_BY_KINDS.join(', ')}`);
        else if (!ctx.names[s.kind].includes(s.name)) e(`${where}: shownBy ${s.kind} "${s.name}" is not in the code`);
      }
    } else if (x.detectable === 'after') {
      if (!x.after || !AFTER_UNITS.includes(`${x.after.plan} ${x.after.unit}`)) e(`${where}: detectable after names no known plan and unit (${AFTER_UNITS.join(', ')})`);
      if (!x.after?.what) e(`${where}: detectable after says nothing about what that unit adds`);
    } else if (!x.never?.reason) e(`${where}: detectable never with no reason`);
    if (x.detectable !== 'today' && (x.shownBy || []).length) {
      for (const s of x.shownBy) if (!ctx.names[s.kind]?.includes(s.name)) e(`${where}: shownBy ${s.kind} "${s.name}" is not in the code`);
    }
  };
  const checkSourceOrReading = (where, x) => {
    if (!(x.source || []).length && !x.reading) e(`${where}: neither a source quote nor a reading`);
    for (const s of x.source || []) src(where, s);
  };
  for (const x of doc.experiences || []) {
    if (exp.has(x.id)) e(`experience ${x.id} is declared twice`);
    exp.set(x.id, x);
    if (!new RegExp(`^EXP-${S.letter}-[a-z0-9-]+$`).test(x.id)) e(`experience id "${x.id}" is not EXP-${S.letter}-<words>`);
    if (!x.plain) e(`experience ${x.id} has no plain description`);
    checkSourceOrReading(`experience ${x.id}`, x);
    for (const a of x.affordances || []) if (!ctx.affordances.has(a)) e(`experience ${x.id}: affordance "${a}" is not a display, setting or control of G3 or the code`);
    checkDetect(`experience ${x.id}`, x);
  }
  for (const x of doc.skills || []) {
    if (skills.has(x.id) || exp.has(x.id)) e(`skill ${x.id} is declared twice`);
    skills.set(x.id, x);
    if (!new RegExp(`^SK-${S.letter}-[a-z0-9-]+$`).test(x.id)) e(`skill id "${x.id}" is not SK-${S.letter}-<words>`);
    if (!x.plain) e(`skill ${x.id} has no plain description`);
    if (x.display && !ctx.affordances.has(x.display)) e(`skill ${x.id}: display "${x.display}" is not a display of G3 or the code`);
    checkSourceOrReading(`skill ${x.id}`, x);
    checkDetect(`skill ${x.id}`, x);
  }

  // gaps that may be keyed: proposed statements the owner has marked to author
  const gapIds = new Set((ctx.gaps.gaps || []).filter((g) => g.recommendation?.mark === 'author').map((g) => g.id));
  const isClaim = (id) => ctx.records.has(id);
  const claimOrGap = (id) => isClaim(id) || gapIds.has(id);

  // anyOf groups
  const groups = new Map();
  for (const g of doc.anyOf || []) {
    if (groups.has(g.id)) e(`anyOf ${g.id} is declared twice`);
    groups.set(g.id, g);
    if (!claimOrGap(g.from)) e(`anyOf ${g.id}: from "${g.from}" is not a claim record`);
    if (!g.plain) e(`anyOf ${g.id} has no plain wording`);
    if (!Array.isArray(g.routes) || g.routes.length < 2) e(`anyOf ${g.id} has fewer than two routes`);
    const rids = new Set();
    for (const r of g.routes || []) { if (rids.has(r.id)) e(`anyOf ${g.id}: route ${r.id} twice`); rids.add(r.id); if (!r.plain) e(`anyOf ${g.id} route ${r.id} has no plain wording`); }
  }

  // edges
  const edges = doc.edges || [];
  const seen = new Set(), triples = new Set();
  const routeEdges = new Map();
  for (const x of edges) {
    const w = `edge ${x.id}`;
    if (seen.has(x.id)) e(`${w} is declared twice`);
    seen.add(x.id);
    if (!new RegExp(`^DE-${S.letter}-\\d{2}$|^PE-${S.letter}-\\d{2}$`).test(x.id)) e(`${w}: id is not DE-${S.letter}-NN (or PE-${S.letter}-NN for a provisional edge)`);
    if (!KINDS.includes(x.kind)) e(`${w}: kind "${x.kind}" is not one of ${KINDS.join(', ')}`);
    if (!BASES.includes(x.basis)) e(`${w}: basis "${x.basis}" is not one of ${BASES.join(', ')}`);
    if (!STRENGTHS.includes(x.strength)) e(`${w}: strength "${x.strength}" is not one of ${STRENGTHS.join(', ')}`);
    if (x.from === x.to) e(`${w} runs from ${x.from} to itself`);
    const key = `${x.from} ${x.kind} ${x.to}`;
    if (triples.has(key)) e(`${w} repeats ${key}`);
    triples.add(key);
    // ends
    const prov = isGap(x.from) || isGap(x.to);
    if (prov !== !!x.provisional) e(`${w}: provisional must be true exactly when an end is a proposed gap statement`);
    if (prov !== x.id.startsWith('PE-')) e(`${w}: a provisional edge's id starts PE-, any other DE-`);
    if (isGap(x.from) && !gapIds.has(x.from)) e(`${w}: ${x.from} is not a gap the owner marked to author in ${S.gaps}`);
    if (isGap(x.to) && !gapIds.has(x.to)) e(`${w}: ${x.to} is not a gap the owner marked to author in ${S.gaps}`);
    if (!claimOrGap(x.from)) e(`${w}: from "${x.from}" is not a claim record of ${CLAIM_SIMS[sim].claims} (or a proposed gap)`);
    if (x.kind === 'conceptual' || x.kind === 'curricular-order') { if (!claimOrGap(x.to)) e(`${w}: to "${x.to}" is not a claim record (a ${x.kind} edge joins two claims)`); }
    else if (x.kind === 'needs-experience') { if (!exp.has(x.to)) e(`${w}: to "${x.to}" is not an experience of the vocabulary`); }
    else if (x.kind === 'needs-display-or-skill') { if (!skills.has(x.to) && !ctx.affordances.has(x.to)) e(`${w}: to "${x.to}" is neither a skill nor a display, setting or control of G3 or the code`); }
    if (x.kind === 'curricular-order' && x.strength !== 'order-only') e(`${w}: a curricular-order edge is order-only`);
    if (x.basis === 'implied-by-order' && x.strength === 'requires') e(`${w}: an edge only page order implies may not be requires`);
    // basis
    if (x.basis === 'stated') { if (!x.source) e(`${w}: stated with no source`); else src(w, x.source); }
    else if (!x.reasoning) e(`${w}: ${x.basis} with no reasoning`);
    for (const s of x.support || []) src(`${w} support`, s);
    if (x.pushedDown) {
      if (!x.pushedDown.note) e(`${w}: pushedDown with no note`);
      if (x.pushedDown.lpEdge && !ctx.lpEdges.includes(x.pushedDown.lpEdge)) e(`${w}: pushedDown names "${x.pushedDown.lpEdge}", not a requires or part-of edge of knowledge.json`);
    }
    // page order of curricular-order edges
    if (x.kind === 'curricular-order' && isClaim(x.from) && isClaim(x.to)) {
      const a = Math.min(...(ctx.pagesOfStatement.get(x.from) || []).map(pageRank)), b = Math.min(...(ctx.pagesOfStatement.get(x.to) || []).map(pageRank));
      if (!(a > b)) e(`${w}: ${x.from}'s first page does not come after ${x.to}'s`);
    }
    // routes
    if (x.route) {
      const g = groups.get(x.route.group);
      if (!g) e(`${w}: anyOf group "${x.route.group}" does not exist`);
      else {
        if (!g.routes.some((r) => r.id === x.route.route)) e(`${w}: route "${x.route.route}" is not a route of ${g.id}`);
        if (g.from !== x.from) e(`${w}: in group ${g.id}, whose claim is ${g.from}, but runs from ${x.from}`);
        const k = `${g.id}/${x.route.route}`;
        routeEdges.set(k, (routeEdges.get(k) || 0) + 1);
      }
    }
  }
  for (const g of groups.values()) for (const r of g.routes || []) if (!routeEdges.get(`${g.id}/${r.id}`)) e(`anyOf ${g.id} route ${r.id} has no edge`);

  // no cycle among requires edges (claims and proposed statements)
  const cycle = findCycle(edges, claimOrGap);
  if (cycle) e(`a cycle among requires edges: ${cycle.join(' -> ')} (do not break it by judgement: report it)`);

  // derived edges: every affordance they need is shown by some experience in the vocabulary
  const derived = deriveDisplayEdges(ctx.reveal);
  const covered = new Set([...exp.values()].flatMap((x) => x.affordances || []));
  for (const d of derived) if (!ctx.affordances.has(d.to)) e(`derived edge ${d.id}: "${d.to}" is not a display, setting or control`);
  for (const to of new Set(derived.map((d) => d.to))) if (!covered.has(to)) e(`"${to}" is needed by a reveal condition but no experience names it as an affordance`);

  // the store's learning-point edges: each disposed of exactly once
  const disp = new Map();
  for (const d of doc.learningPointEdges || []) {
    if (disp.has(d.edge)) e(`learning-point edge "${d.edge}" is disposed of twice`);
    disp.set(d.edge, d);
    if (!ctx.lpEdges.includes(d.edge)) e(`learning-point edge "${d.edge}" is not a requires or part-of edge of knowledge.json for ${S.short}`);
    if (d.disposition === 'pushed-down') {
      if (!(d.edges || []).length) e(`learning-point edge "${d.edge}" is pushed down to no edge`);
      for (const id of d.edges || []) if (!seen.has(id) && !derived.some((x) => x.id === id)) e(`learning-point edge "${d.edge}" names edge ${id}, which does not exist`);
    } else if (d.disposition === 'not-pushed') { if (!d.reason) e(`learning-point edge "${d.edge}" is not pushed down and gives no reason`); }
    else e(`learning-point edge "${d.edge}": disposition "${d.disposition}" is not pushed-down or not-pushed`);
  }
  for (const l of ctx.lpEdges) if (!disp.has(l)) e(`learning-point edge "${l}" of knowledge.json is not disposed of`);

  // the prerequisite layer (plan 018 P1): nodes and needs edges, which never gate
  const pre = new Map();
  for (const x of doc.prerequisites || []) {
    const w = `prerequisite ${x.id}`;
    if (pre.has(x.id)) e(`${w} is declared twice`);
    pre.set(x.id, x);
    if (!new RegExp(`^K-${S.letter}-PRE-[a-z0-9-]+$`).test(x.id)) e(`${w}: id is not K-${S.letter}-PRE-<name>`);
    if (!PRE_KINDS.includes(x.kind)) e(`${w}: kind "${x.kind}" is not one of ${PRE_KINDS.join(', ')}`);
    if (!PRE_CLASSES.includes(x.class)) e(`${w}: class "${x.class}" is not one of ${PRE_CLASSES.join(', ')}`);
    if ((x.class === 'R') !== (x.kind === 'reading')) e(`${w}: kind ${x.kind} does not match class ${x.class} (reading is class R)`);
    if (!x.plain) e(`${w} has no plain description`);
    if (!x.source?.file || !x.source?.node) e(`${w} has no source node`);
  }
  for (const x of doc.prerequisites || []) for (const n of x.needs || []) if (!pre.has(n)) e(`prerequisite ${x.id} needs ${n}, which is no prerequisite`);
  const statementIds = new Set([...(ctx.claims.claims || []), ...(ctx.claims.about || [])].map((c) => c.id));
  const neSeen = new Set(), neTriples = new Set();
  for (const x of doc.needs || []) {
    const w = `needs ${x.id}`;
    if (neSeen.has(x.id)) e(`${w} is declared twice`);
    neSeen.add(x.id);
    if (!new RegExp(`^NE-${S.letter}-\\d{2}$`).test(x.id)) e(`${w}: id is not NE-${S.letter}-NN`);
    if (!NEEDS_KINDS.includes(x.kind)) e(`${w}: kind "${x.kind}" is not one of ${NEEDS_KINDS.join(', ')}`);
    if (x.gates !== false) e(`${w}: a needs edge never gates (gates must be false)`);
    if (x.strength !== undefined || x.route !== undefined) e(`${w}: a needs edge has no strength and no route`);
    if (!statementIds.has(x.from)) e(`${w}: from "${x.from}" is not an approved statement of ${CLAIM_SIMS[sim].claims}`);
    const node = pre.get(x.to);
    if (!node) e(`${w}: to "${x.to}" is not a prerequisite node`);
    else if (x.kind !== `needs-${node.kind}`) e(`${w}: kind ${x.kind} but ${x.to} is of kind ${node.kind}`);
    const key = `${x.from} ${x.to}`;
    if (neTriples.has(key)) e(`${w} repeats ${key}`);
    neTriples.add(key);
    if (x.takesThePlaceOf !== undefined) {
      const g = edges.find((y) => y.id === x.takesThePlaceOf);
      if (!g || g.from !== x.from || g.strength !== 'order-only') e(`${w}: takes the place of ${x.takesThePlaceOf}, which is not an order-only edge from ${x.from}`);
    }
  }
  for (const x of edges) if (KINDS.includes(x.kind) && /^K-.-PRE-/.test(String(x.to))) e(`edge ${x.id}: a prerequisite node is reached only by a needs edge, never by an edge that can gate`);

  // systems record
  for (const side of ['for', 'against']) for (const [i, x] of (doc.systems?.[side] || []).entries()) {
    if (!x.source && !x.reading) e(`systems.${side}[${i}] has neither a source nor a reading`);
    if (x.source) src(`systems.${side}[${i}]`, x.source);
  }
  if (!(doc.systems?.for || []).length || !(doc.systems?.against || []).length) e('systems must record evidence for and against the direction');
  if (!(doc.picture || []).length) e('no plain-words picture of the main route');
  if ((doc.edges || []).some((x) => x.provisional) && !doc.provisionalStatus) e('provisional edges with no provisionalStatus saying where the proposed statements stand');

  // the printed sheet lists every requires edge whose basis is not stated, with the owner's choices
  const review = reviewList(doc);
  for (const x of edges) if (x.strength === 'requires' && x.basis !== 'stated' && !review.includes(x.id)) e(`edge ${x.id} needs review but is not in the review list`);
  if (ctx.sheetText !== null) {
    const sec = ctx.sheetText.split('\n## ').find((s) => s.startsWith('For the owner'));
    for (const id of review) if (!sec || !new RegExp(`\\b${id}\\b[\\s\\S]*?${OWNER_CHOICES.replace(/[|]/g, '\\|')}`).test(sec)) e(`the sheet ${S.sheet} does not list ${id} for review with "${OWNER_CHOICES}" (regenerate it)`);
  }

  for (const s of strings(doc)) for (const w of FORBIDDEN) if (s.toLowerCase().includes(w)) e(`forbidden word "${w}" in "${s.slice(0, 80)}"`);
  return errs;
}

// ---- The review sheet -----------------------------------------------------------------------------
const q = (s) => `"${s}"`;
const fmtSrc = (s) => `${s.file}${s.locator ? ', ' + s.locator : ''}: ${q(s.quote)}`;
const KIND_WORDS = { conceptual: 'conceptual prerequisite', 'needs-experience': 'needs an experience', 'needs-display-or-skill': 'needs a display or skill', 'curricular-order': 'curricular order only' };

export function renderSheet(doc, ctx) {
  const sim = ctx.sim, S = DEP_SIMS[sim];
  const exp = new Map((doc.experiences || []).map((x) => [x.id, x]));
  const skills = new Map((doc.skills || []).map((x) => [x.id, x]));
  const gaps = new Map((ctx.gaps.gaps || []).map((g) => [g.id, g]));
  const groups = new Map((doc.anyOf || []).map((g) => [g.id, g]));
  const derived = deriveDisplayEdges(ctx.reveal);
  const edges = doc.edges || [];
  const review = reviewList(doc);
  const sh = shape(doc, ctx);
  const rec = ctx.records;
  const label = (id) => {
    if (rec.has(id)) return `${id} (${rec.get(id).claimKind}, ${rec.get(id).nodeKind === 'knowledge' ? 'true claim' : 'rival idea'}: ${q(ctx.words.get(id)?.words ?? '')})`;
    if (gaps.has(id)) return `${id} (PROPOSED, not yet a statement: ${gaps.get(id).missing})`;
    if (exp.has(id)) return `${id} (${exp.get(id).plain})`;
    if (skills.has(id)) return `${id} (${skills.get(id).plain})`;
    return `the \`${id}\` ${['fireline-button', 'helitack-button'].includes(id) ? 'tool' : id === 'levees' ? 'levee tool' : 'display'}`;
  };
  const short = (id) => (rec.has(id) ? `${id} (${rec.get(id).claimKind})` : id);
  const why = (x) => (x.basis === 'stated' ? `stated: ${fmtSrc(x.source)}` : x.basis === 'implied-by-order' ? `page order: ${x.reasoning}` : `inferred: ${x.reasoning}`);
  const line = (x) => {
    const head = x.kind === 'curricular-order'
      ? `${x.id} · To approach ${x.from}, a student usually meets ${x.to} first (curricular order only; never gates)`
      : `${x.id} · To approach ${x.from}, a student needs ${label(x.to)} [${KIND_WORDS[x.kind]}; ${x.strength}${x.route ? `; route "${x.route.route}" of ${x.route.group}` : ''}]`;
    const L = [`- ${head}.`, `  - ${why(x)}`];
    if (x.basis === 'stated' && x.reasoning) L.push(`  - reading: ${x.reasoning}`);
    if (x.pushedDown) L.push(`  - pushed down${x.pushedDown.lpEdge ? ` from the store edge \`${x.pushedDown.lpEdge}\`` : ''}: ${x.pushedDown.note}`);
    for (const s of x.support || []) L.push(`  - also: ${fmtSrc(s)}`);
    if (review.includes(x.id)) L.push(`  - in the review list below`);
    return L;
  };
  const L = [];
  L.push(`# ${S.name}: what each claim depends on, for review (plan 012, unit G4)`);
  L.push('');
  L.push(`GENERATED by \`node scripts/pedagogy-dependencies.mjs\` from \`${S.deps}\`, the claim records \`${CLAIM_SIMS[sim].claims}\`,`);
  L.push(`the reveal conditions \`${REVEAL_SIMS[sim].reveal}\` and the gap file \`${S.gaps}\`. Do not edit except the \`Owner:\` lines.`);
  L.push('');
  if (doc.review) {
    L.push(`**Reviewed by ${doc.review.by} on ${doc.review.date}.** ${doc.review.how} The answer, verbatim: ${q(doc.review.answer)}. Applied: ${doc.review.applied}`);
    L.push('');
  }
  L.push('**What this is.** For every claim record: what a student needs before approaching it (another claim, an experience, a');
  L.push('display or a skill), of what kind, on what basis, and whether it would gate (`requires`) or only describe the usual order');
  L.push('(`order-only`). Decision D4: only `requires` edges will gate what is within reach (unit G8), order-only edges never do,');
  L.push('an "any of" group is met by any one of its routes, and no edge that is not `stated` gates anything until you have kept it.');
  L.push('Nothing gates anything in code yet. "stated" quotes a source; "page order" is only the order of the pages; "inferred" is');
  L.push('the drafting agent\'s reading, with the reasoning. Edges run from the claim being approached to what it needs.');
  L.push('');
  L.push('**How to answer.** In the section "For the owner", on each `Owner:` line keep one of the three choices.');
  L.push('');
  L.push('**Conventions** (from the authored file):');
  L.push('');
  for (const c of doc.conventions || []) L.push(`- ${c}`);
  L.push('');
  // summary
  const count = (f) => edges.filter(f).length;
  L.push('## Summary');
  L.push('');
  L.push('Authored edges by kind and basis (provisional edges, keyed by a proposed gap statement, in brackets):');
  L.push('');
  L.push(`| Kind | ${BASES.join(' | ')} | requires | order-only |`);
  L.push(`|---|${BASES.map(() => '---').join('|')}|---|---|`);
  for (const k of KINDS) {
    const cell = (f) => { const a = count((x) => x.kind === k && !x.provisional && f(x)), b = count((x) => x.kind === k && x.provisional && f(x)); return b ? `${a} [${b}]` : `${a}`; };
    L.push(`| ${KIND_WORDS[k]} | ${BASES.map((b) => cell((x) => x.basis === b)).join(' | ')} | ${cell((x) => x.strength === 'requires')} | ${cell((x) => x.strength === 'order-only')} |`);
  }
  L.push(`| **all** | ${BASES.map((b) => count((x) => x.basis === b)).join(' | ')} | ${count((x) => x.strength === 'requires')} | ${count((x) => x.strength === 'order-only')} |`);
  L.push('');
  L.push(`| | Count | Ids |`);
  L.push('|---|---|---|');
  L.push(`| Authored edges | ${edges.length} | ${edges.filter((x) => x.provisional).length} of them provisional |`);
  L.push(`| Derived from G3 (displays and tools a reveal uses; order-only) | ${derived.length} | listed under each claim |`);
  L.push(`| \`requires\` edges for your review | ${review.length} | ${review.join(', ')} |`);
  L.push(`| Alternative-route groups ("any of") | ${groups.size} | ${[...groups.keys()].join(', ')} |`);
  L.push(`| Entry claims (require no other claim) | ${sh.entry.length} | ${sh.entry.join(', ')} |`);
  L.push(`| Top claims (no claim requires them) | ${sh.top.length} | ${sh.top.join(', ')} |`);
  L.push(`| Standing alone (both) | ${sh.alone.length} | ${sh.alone.join(', ')} |`);
  for (const d of DETECTABLE) {
    const xs = (doc.experiences || []).filter((x) => x.detectable === d);
    L.push(`| Experiences detectable ${d} | ${xs.length} | ${xs.map((x) => x.id).join(', ')} |`);
  }
  L.push('');
  // picture
  L.push('## The main route, in plain words');
  L.push('');
  for (const p of doc.picture || []) L.push(p);
  L.push('');
  L.push('Drawn from the `requires` edges between claims (each claim under the claims it requires; a claim that requires two');
  L.push('appears under the first, with the other named):');
  L.push('');
  const req = sh.req;
  const tops = sh.top.filter((id) => req.some((e) => e.from === id));
  const tree = (id, indent, seen) => {
    const deps = req.filter((e) => e.from === id).map((e) => e.to);
    L.push(`${'  '.repeat(indent)}- ${short(id)}${deps.length ? ' needs ' + deps.map((d) => short(d) + (req.find((e) => e.from === id && e.to === d).route ? ` [${req.find((e) => e.from === id && e.to === d).route.route}]` : '')).join(', ') : ' (entry)'}`);
    if (seen.has(id)) return;
    seen.add(id);
    for (const d of deps) tree(d, indent + 1, seen);
  };
  for (const t of tops) tree(t, 0, new Set());
  L.push('');
  if (groups.size) {
    L.push('**Alternative routes:**');
    L.push('');
    for (const g of groups.values()) {
      L.push(`- ${g.id}, for ${short(g.from)}: ${g.plain}`);
      for (const r of g.routes) L.push(`  - route "${r.id}": ${r.plain} (edges ${edges.filter((x) => x.route?.group === g.id && x.route.route === r.id).map((x) => x.id).join(', ')})`);
    }
    L.push('');
  }
  // systems
  L.push('## Systems reasoning: single factors up to conditions, interactions and the whole');
  L.push('');
  const up = edges.filter((x) => x.strength === 'requires' && rec.has(x.from) && rec.has(x.to) && ['condition', 'interaction', 'whole', 'mechanism'].includes(rec.get(x.from).claimKind));
  L.push('`requires` edges from a condition, interaction, mechanism or whole claim to another claim:');
  L.push('');
  L.push('| Edge | From (kind) | To (kind) | Basis |');
  L.push('|---|---|---|---|');
  for (const x of up) L.push(`| ${x.id} | ${short(x.from)} | ${short(x.to)} | ${x.basis}${x.pushedDown ? ' (pushed down)' : ''} |`);
  L.push('');
  L.push('Evidence for this direction:');
  L.push('');
  for (const x of doc.systems.for) L.push(`- ${x.source ? fmtSrc(x.source) : 'reading: ' + x.reading}${x.source && x.reading ? ' (' + x.reading + ')' : ''}`);
  L.push('');
  L.push('Evidence against it, or complicating it:');
  L.push('');
  for (const x of doc.systems.against) L.push(`- ${x.source ? fmtSrc(x.source) : 'reading: ' + x.reading}${x.source && x.reading ? ' (' + x.reading + ')' : ''}`);
  L.push('');
  // experiences
  L.push('## The experience vocabulary');
  L.push('');
  L.push('Each experience: what it is, where a source treats it as formative (or the reading), what the code names it under or');
  L.push('which display or tool it is the use of (`affordances`: G3\'s ids, for unit G14), and whether the record can show it.');
  L.push('');
  const detWords = (x) => (x.detectable === 'today' ? `today: ${(x.shownBy || []).map((s) => `${s.kind} \`${s.name}\``).join(', ')}` : x.detectable === 'after' ? `after plan ${x.after.plan} ${x.after.unit}: ${x.after.what}` : `never: ${x.never.reason}`);
  for (const x of doc.experiences || []) {
    L.push(`- **${x.id}**: ${x.plain}${(x.affordances || []).length ? ` (affordances: ${x.affordances.map((a) => '`' + a + '`').join(', ')})` : ''}`);
    L.push(`  - detectable ${detWords(x)}`);
    for (const s of x.source || []) L.push(`  - source: ${fmtSrc(s)}`);
    if (x.reading) L.push(`  - reading: ${x.reading}`);
    if (x.note) L.push(`  - note: ${x.note}`);
    const users = [...edges, ...derived].filter((y) => y.to === x.id || (x.affordances || []).includes(y.to)).map((y) => y.from);
    L.push(`  - needed by: ${[...new Set(users)].join(', ') || 'no edge (listed because a source treats it as formative)'}`);
  }
  L.push('');
  if ((doc.skills || []).length) {
    L.push('**Skills:**');
    L.push('');
    for (const x of doc.skills) {
      L.push(`- **${x.id}**: ${x.plain}${x.display ? ` (display \`${x.display}\`)` : ''}; detectable ${detWords(x)}`);
      for (const s of x.source || []) L.push(`  - source: ${fmtSrc(s)}`);
      if (x.reading) L.push(`  - reading: ${x.reading}`);
    }
    L.push('');
  }
  // by claim
  L.push('## Edges, by the claim they lead to');
  L.push('');
  const froms = [...rec.keys(), ...[...new Set(edges.map((x) => x.from))].filter((id) => !rec.has(id))];
  for (const id of froms) {
    const mine = edges.filter((x) => x.from === id);
    const dd = derived.filter((x) => x.from === id);
    L.push(`### ${rec.has(id) ? `${id} · ${rec.get(id).claimKind} · ${rec.get(id).nodeKind}` : `${id} · PROPOSED (provisional)`}`);
    L.push('');
    L.push(rec.has(id) ? `> ${ctx.words.get(id)?.words ?? ''}` : `> (not yet in the statement tables) ${gaps.get(id)?.missing ?? ''}`);
    if (!rec.has(id) && doc.provisionalStatus) L.push('', doc.provisionalStatus);
    L.push('');
    if (!mine.length) L.push('- No authored edge: it requires no other claim, experience or skill that a source states or the drafting agent could argue for.');
    for (const x of mine) L.push(...line(x));
    const rv = ctx.reveal.entries.find((y) => y.id === id);
    if (dd.length) L.push(`- Displays and tools its reveal uses (derived from G3; order-only; G14's tours): ${dd.map((x) => '`' + x.to + '`').join(', ')}`);
    else if (rv?.seeCounterpart) L.push(`- Displays and tools: as its counterpart ${rv.seeCounterpart} (G3 points there).`);
    else if (rv?.cannotShow) L.push('- Displays and tools: none (G3: the simulation cannot show it).');
    const users = edges.filter((x) => x.to === id && x.strength === 'requires').map((x) => x.from);
    if (users.length) L.push(`- Required by: ${users.join(', ')}`);
    L.push('');
  }
  // learning-point edges
  if ((doc.prerequisites || []).length) {
    const pre = doc.prerequisites;
    const needs = doc.needs || [];
    L.push('## The prerequisite layer: ideas and readings a claim needs (never gating)');
    L.push('');
    L.push(`Plan 018 unit P1 (the owner's answer c8 of 2026-12-05). ${pre.length} nodes (${pre.filter((x) => x.kind === 'idea').length} ideas, ${pre.filter((x) => x.kind === 'reading').length} display readings) and ${needs.length} needs edges (${needs.filter((x) => x.kind === 'needs-idea').length} needs-idea, ${needs.filter((x) => x.kind === 'needs-reading').length} needs-reading). **None of them gates what is within reach**: they rank and trigger (a gloss, a key, a card), never block.`);
    L.push('');
    L.push('| Node | Kind | Class | What | Needed by |');
    L.push('|---|---|---|---|---|');
    for (const x of pre) {
      const by = needs.filter((y) => y.to === x.id).map((y) => `${y.from}${y.takesThePlaceOf ? ` (instead of ${y.takesThePlaceOf})` : ''}`);
      const also = (x.needs || []).length ? ` Needs ${x.needs.join(', ')}.` : '';
      L.push(`| ${x.id} | ${x.kind} | ${x.class} | ${x.plain}${also} | ${by.join(', ') || 'none'} |`);
    }
    L.push('');
  }
  L.push('## The store\'s learning-point edges, and what became of each');
  L.push('');
  L.push('| Store edge (basis inferred) | Became | Edges or reason |');
  L.push('|---|---|---|');
  for (const d of doc.learningPointEdges || []) L.push(`| \`${d.edge}\` | ${d.disposition} | ${d.disposition === 'pushed-down' ? d.edges.join(', ') + (d.note ? '. ' + d.note : '') : d.reason} |`);
  L.push('');
  // review
  L.push('## For the owner: `requires` edges to keep, soften or drop');
  L.push('');
  L.push('Every `requires` edge whose basis is not `stated` (D4: none gates before you keep it), and every stated one whose');
  L.push('mapping onto a statement is the drafting agent\'s reading ("pushed down"). Keep one choice on each line.');
  L.push('');
  for (const id of review) {
    const x = edges.find((y) => y.id === id);
    L.push(`- **${x.id}**${x.provisional ? ' (provisional: a proposed statement)' : ''}: ${short(x.from)} requires ${x.to}${x.route ? ` (route "${x.route.route}" of ${x.route.group})` : ''}; ${x.basis}${x.pushedDown ? ', pushed down' : ''}. ${x.basis === 'stated' ? 'Mapping: ' + x.pushedDown.note : x.reasoning}`);
    L.push(`  - ${OWNER_CHOICES}`);
  }
  L.push('');
  return L.join('\n');
}

// ---- Plan 023, unit EC5: Evolution Readiness (new; the code above is unchanged) ------------------------------------
// dependencies-evo.json: the learning-point edges of knowledge-edges-evo.json (inferred at EC3) carried down to the
// first claim record on each node (deriveEvoEdges), every one `order-only` (no inferred edge gates anything before the
// owner reviews it), and one experience, EXP-E-ran (claims/experiences.ts ER_READERS: a closed run).
export const EVO_DEPS = { sim: 'evolution-readiness', short: 'evo', name: 'Evolution Readiness', deps: 'docs/pedagogy/store/authored/dependencies-evo.json', claims: 'docs/pedagogy/store/authored/claims-evo.json', knowledgeEdges: 'docs/pedagogy/store/authored/knowledge-edges-evo.json', sheet: 'docs/pedagogy/review/dependencies-evo.md' };
export const EVO_EXPERIENCES = ['EXP-E-ran'];

// Plan 028, unit AP2 (the owner's round-2 answer AP-DE-E-15 = reject, docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md):
// an edge the owner dropped (`ownerDropped`, each `{ id, lpEdge, why }` of dependencies-evo.json) is not carried down;
// it keeps its id's place, so the edges after it keep theirs (DE-E-16 stays DE-E-16). Old value: no `ownerDropped`
// argument; every learning-point edge whose two nodes have a claim record was carried down.
export function deriveEvoEdges(kEdges, claims, ownerDropped = []) {
  const first = (node) => claims.find((c) => c.node === node)?.id ?? null;
  const edges = [], notPushedDown = [], dropped = [];
  const droppedBy = new Map(ownerDropped.map((d) => [d.lpEdge, d]));
  for (const k of kEdges) {
    const lpEdge = `${k.from} requires ${k.to}`;
    const from = first(k.from), to = first(k.to);
    if (!from || !to) { notPushedDown.push({ lpEdge, why: `${!from ? k.from : k.to} has no claim record (its statements are about entries)` }); continue; }
    const id = `DE-E-${String(edges.length + dropped.length + 1).padStart(2, '0')}`;
    if (droppedBy.has(lpEdge)) { dropped.push({ id, lpEdge }); continue; }
    edges.push({ id, from, to, lpEdge });
  }
  return { edges, notPushedDown, dropped };
}

export function loadEvoContext(readFile = readRoot) {
  const json = (f) => JSON.parse(readFile(f));
  const contract = readFile('packages/contracts/src/sims/evolution-readiness.ts');
  return {
    claims: json(EVO_DEPS.claims).claims,
    kEdges: json(EVO_DEPS.knowledgeEdges).edges,
    events: arrayStrings(constBody(contract, 'ER_EVENTS')),
    readers: readFile('apps/activity/src/claims/experiences.ts'),
  };
}

export function checkEvoDependencies(doc, ctx) {
  const errs = [];
  const e = (m) => errs.push(`G4 evo: ${m}`);
  if (doc.status !== 'PROPOSED') e(`status is ${JSON.stringify(doc.status)}, not PROPOSED`);
  if (doc.reviewed_by_owner !== false) e('reviewed_by_owner is not false');
  // Plan 028, unit AP (G-CL; the owner's DEC-guards yes, 2026-12-10): a record may be reviewed by the owner when it
  // carries the owner's mark (evoOwnerMarked; approvedBy names docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md). The
  // file stays PROPOSED with reviewed_by_owner false: the marks are per item. Old value: reviewed_by_owner false on
  // every record.
  for (const x of [...(doc.experiences ?? []), ...(doc.edges ?? [])]) if (x.reviewed_by_owner !== undefined && !(x.reviewed_by_owner === true && evoOwnerMarked(x))) e(`${x.id} reviewed_by_owner is set without the owner's mark`);
  const ids = new Set(ctx.claims.map((c) => c.id));
  const exp = doc.experiences ?? [];
  if (JSON.stringify(exp.map((x) => x.id)) !== JSON.stringify(EVO_EXPERIENCES)) e(`experiences are ${exp.map((x) => x.id).join(', ')}, not ${EVO_EXPERIENCES.join(', ')}`);
  for (const x of exp) {
    if (!DETECTABLE.includes(x.detectable)) e(`${x.id} detectable ${JSON.stringify(x.detectable)} is not one of ${DETECTABLE.join(', ')}`);
    if (x.detectable === 'today' && !ctx.readers.includes(`"${x.id}"`)) e(`${x.id} is detectable today but claims/experiences.ts has no reader for it`);
    for (const s of x.shownBy ?? []) {
      if (!SHOWN_BY_KINDS.includes(s.kind)) e(`${x.id} shownBy kind ${s.kind} is not one of ${SHOWN_BY_KINDS.join(', ')}`);
      if (s.kind === 'event' && !ctx.events.includes(s.name)) e(`${x.id} shownBy event ${s.name} is not in ER_EVENTS`);
    }
  }
  const want = deriveEvoEdges(ctx.kEdges, ctx.claims, doc.ownerDropped ?? []);
  // Plan 028, unit AP2: each owner-dropped edge names the id and learning-point edge the derivation would have given it.
  const gotDropped = (doc.ownerDropped ?? []).map((x) => ({ id: x.id, lpEdge: x.lpEdge }));
  if (JSON.stringify(gotDropped) !== JSON.stringify(want.dropped)) e(`ownerDropped ${JSON.stringify(gotDropped)} is not the dropped edges as derived ${JSON.stringify(want.dropped)}`);
  for (const x of doc.ownerDropped ?? []) if (typeof x.why !== 'string' || !/row [A-Z]/.test(x.why)) e(`ownerDropped ${x.id}: its why does not name the owner's answer row`);
  const got = (doc.edges ?? []).map((x) => ({ id: x.id, from: x.from, to: x.to, lpEdge: x.pushedDown?.lpEdge }));
  if (JSON.stringify(got) !== JSON.stringify(want.edges)) e(`the edges are not the learning-point edges carried to the first claim on each node (deriveEvoEdges: ${want.edges.length})`);
  if (JSON.stringify(doc.notPushedDown ?? []) !== JSON.stringify(want.notPushedDown)) e('notPushedDown is not what deriveEvoEdges leaves out');
  if (JSON.stringify(doc.learningPointEdges ?? []) !== JSON.stringify(ctx.kEdges.map((k) => `${k.from} requires ${k.to}`))) e('learningPointEdges differ from knowledge-edges-evo.json');
  for (const x of doc.edges ?? []) {
    if (!ids.has(x.from) || !ids.has(x.to)) e(`${x.id}: an end is not a claim record`);
    if (!KINDS.includes(x.kind)) e(`${x.id} kind ${x.kind} is not one of ${KINDS.join(', ')}`);
    if (!BASES.includes(x.basis)) e(`${x.id} basis ${x.basis} is not one of ${BASES.join(', ')}`);
    if (x.strength !== 'order-only') e(`${x.id} strength is ${x.strength}: every Evolution Readiness edge is order-only until the owner reviews it`);
    if (typeof x.reasoning !== 'string' || !x.reasoning.trim()) e(`${x.id} has no reasoning`);
  }
  for (const k of ['skills', 'anyOf', 'prerequisites', 'needs']) if ((doc[k] ?? []).length) e(`${k} is not empty (nothing of the kind is authored for Evolution Readiness)`);
  const cyc = findCycle(doc.edges ?? [], (id) => ids.has(id));
  if (cyc) e(`cycle among requires edges: ${cyc.join(' -> ')}`);
  for (const s of strings(doc)) for (const w of FORBIDDEN) if (new RegExp(`\\b${w}\\b`, 'i').test(s)) e(`forbidden word "${w}" in "${s.slice(0, 60)}"`);
  return errs;
}

export function renderEvoSheet(doc, ctx) {
  const L = [];
  L.push('# Evolution Readiness: which claims come before which (plan 023, unit EC5)');
  L.push('');
  L.push(`GENERATED by \`node scripts/pedagogy-dependencies.mjs\` from \`${EVO_DEPS.deps}\`. Do not edit except the \`Owner:\` lines.`);
  L.push('');
  L.push('**PROPOSED, NOT APPROVED (plan 023 D3).** Every edge is inferred and order-only: none gates anything. Each is a');
  L.push('learning-point edge of `knowledge-edges-evo.json` carried to the first claim record on each node.');
  L.push('');
  L.push('## Experiences');
  L.push('');
  for (const x of doc.experiences) L.push(`- ${x.id} (${x.detectable}): ${x.plain}. Shown by ${x.shownBy.map((s) => `${s.kind} ${s.name}`).join(', ')}. ${x.note ?? ''}`.trimEnd());
  L.push('');
  L.push('## Edges');
  L.push('');
  L.push('| Id | Claim | Comes after | From the edge | Owner: keep order-only \\| make requires \\| drop |');
  L.push('|---|---|---|---|---|');
  for (const x of doc.edges) L.push(`| ${x.id} | ${x.from} | ${x.to} | ${x.pushedDown.lpEdge} | |`);
  L.push('');
  L.push('## Learning-point edges not carried down');
  L.push('');
  for (const x of doc.notPushedDown) L.push(`- ${x.lpEdge}: ${x.why}.`);
  if (!doc.notPushedDown.length) L.push('None.');
  // Plan 028, unit AP2: the edges the owner dropped (dependencies-evo.json `ownerDropped`).
  if ((doc.ownerDropped ?? []).length) {
    L.push('', '## Dropped by the owner', '');
    for (const x of doc.ownerDropped) L.push(`- ${x.id} (${x.lpEdge}): ${x.why}`);
  }
  L.push('');
  return L.join('\n');
}

export function run({ check = false, readFile = readRoot, write = true, outDir = null } = {}) {
  const errs = [], sheets = {};
  for (const sim of Object.keys(DEP_SIMS)) {
    const ctx = loadContext(sim, readFile);
    const doc = JSON.parse(readFile(DEP_SIMS[sim].deps));
    if (!check) ctx.sheetText = null; // the sheet is about to be written
    errs.push(...checkDependencies(doc, ctx));
    if (!check) sheets[sim] = renderSheet(doc, ctx);
  }
  // Plan 023, unit EC5: Evolution Readiness's dependencies and sheet.
  {
    const ctx = loadEvoContext(readFile);
    const doc = JSON.parse(readFile(EVO_DEPS.deps));
    errs.push(...checkEvoDependencies(doc, ctx));
    if (!check) sheets[EVO_DEPS.sim] = renderEvoSheet(doc, ctx);
  }
  if (check || errs.length) return { errs, sheets };
  if (write) for (const [sim, md] of Object.entries(sheets)) {
    const sheet = sim === EVO_DEPS.sim ? EVO_DEPS.sheet : DEP_SIMS[sim].sheet;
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
  console.log(check ? 'pedagogy-dependencies: check passed' : `pedagogy-dependencies: wrote ${[...Object.values(DEP_SIMS).map((s) => s.sheet), EVO_DEPS.sheet].join(', ')}`);
}
