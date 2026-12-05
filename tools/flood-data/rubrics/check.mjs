#!/usr/bin/env node
// Plan 015 unit C0: self-check of the rubrics. Exits 1 on any failure. Reads only the repository.
// Run from the repository root: node tools/flood-data/rubrics/check.mjs
// Checks: (1) every question on A1's coding list (A1-questions-to-claims.md section 7) has a rubric and no rubric is
// off the list; tiers match the list; (2) every claim, misconception and experience id exists in the store or in
// provisional-claims.json; provisional ids are marked provisional with the right status; (3) every closed list of
// scheme.json is respected (support, factors, reasoning, ct-evidence ids and kinds, correctness levels, option keys,
// indication kinds); (4) rubric facts agree with the question map (type, page, prompt, options, key); (5) required
// structure: tier-1 open rubrics have INVENTED examples for all five correctness levels; image rubrics state that the
// drawing is not coded; M2 rubrics carry m2_justification_basis with the scheme's values; the named authoring problems
// are flagged; SCHEME.md names every closed-list value.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..', '..');
const rd = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const scheme = rd('tools/flood-data/rubrics/scheme.json');
const schemeMd = readFileSync(join(here, 'SCHEME.md'), 'utf8');
const qmap = rd('tools/flood-data/question-map.json').questions;
const stIds = new Set(rd('docs/pedagogy/store/authored/statements-flood.json').statements.map((s) => s.id));
const mcIds = new Set(rd('docs/pedagogy/store/authored/misconceptions-flood.json').nodes.map((n) => n.id));
const deps = rd('docs/pedagogy/store/authored/dependencies-flood.json');
const expIds = new Set((deps.experiences || []).map((e) => e.id));
const prov = Object.fromEntries(rd('tools/flood-data/rubrics/provisional-claims.json').claims.map((c) => [c.id, c]));
const ct = rd('docs/pedagogy/store/authored/ct-evidence.json');
const ctIndicators = new Set([
  ...ct.frameworks['critical-thinking'].entries.map((e) => `CT-${e.id}`),
  ...ct.frameworks['systems-reasoning'].entries.map((e) => `SR-${e.id}`),
]);
const ctKinds = new Set(ct.evidence_kinds.map((k) => k.id));

// A1 section 7, transcribed: the recommended coding list.
const LIST = {
  'tier-1': '22250 22255 22258 22269 22268 22295 22305 22327 22329 22326 22360 22358 22361 22367 22370 22379 22376 22384 22390 22392 22393',
  'tier-2': '22256 22260 22276 22301 22332 22357 22362 22368 22381 22394 22397',
  'optional-off-placement': '22247 22293 22320 22348 22355 22403',
  'mc-fill-in': '22246 22249 22251 22266 22252 22267 22273 22290 22298 22299 22300 22303 22304 22323 22324 22325 22336 22354 22366 22375 22377 22378 22388 22383 22385 22259 22328 22369',
};
const expectedCounts = { 'tier-1': 21, 'tier-2': 11, 'optional-off-placement': 6, 'mc-fill-in': 28 };

const errors = [];
const err = (id, msg) => errors.push(`${id}: ${msg}`);
const inList = (id, list, what) => { if (!list.includes(id)) err(id, `${what} not in scheme list`); };

for (const [t, s] of Object.entries(LIST)) if (s.split(' ').length !== expectedCounts[t]) err('LIST', `${t} has ${s.split(' ').length}, expected ${expectedCounts[t]}`);

const files = readdirSync(here).filter((f) => /^managed_interactive_\d+\.json$/.test(f));
const rubrics = Object.fromEntries(files.map((f) => [f.replace('.json', '').replace('managed_interactive_', ''), JSON.parse(readFileSync(join(here, f), 'utf8'))]));
const wanted = Object.entries(LIST).flatMap(([t, s]) => s.split(' ').map((id) => [id, t]));
for (const [id, t] of wanted) {
  if (!rubrics[id]) { err(id, 'on the coding list but has no rubric'); continue; }
  if (rubrics[id].tier !== t) err(id, `tier ${rubrics[id].tier}, expected ${t}`);
}
for (const id of Object.keys(rubrics)) if (!wanted.find(([w]) => w === id)) err(id, 'rubric for a question not on the coding list');

const claimIdOk = (id) => stIds.has(id) || (id.startsWith('PROV-') && prov[id]);
const ctCheck = (id, list) => {
  for (const e of list || []) {
    if (!ctIndicators.has(e.id)) err(id, `ct-evidence ${e.id} not an indicator of ct-evidence.json`);
    if (!ctKinds.has(e.kind)) err(id, `ct-evidence kind ${e.kind} not in ct-evidence.json`);
    inList(e.kind, scheme.ct_evidence_kinds_allowed, `ct kind ${e.kind} (${id})`);
    if (!e.counts_when) err(id, `ct-evidence ${e.id} lacks counts_when`);
  }
};

for (const [id, r] of Object.entries(rubrics)) {
  const q = qmap[`managed_interactive_${id}`];
  if (!q) { err(id, 'not in question map'); continue; }
  if (r.type !== q.type) err(id, `type ${r.type} != map ${q.type}`);
  if (r.page_id !== q.page_id) err(id, 'page differs from map');
  if (r.prompt !== q.prompt) err(id, 'prompt differs from map');
  for (const k of r.reasoning_expected) inList(k, scheme.reasoning, `reasoning ${k} (${id})`);
  ctCheck(id, r.ct_evidence);
  inList(r.tier, scheme.rubric_tiers, `tier (${id})`);

  if (r.tier !== 'mc-fill-in') {
    if (!['open_response', 'image_question'].includes(r.type)) err(id, 'open rubric on a non-open question');
    if (r.type === 'image_question' && !/drawing \(snapshot\) is NOT coded/.test(r.coded_text)) err(id, 'image rubric must state the drawing is not coded');
    if (!r.claims.length) err(id, 'no candidate claims');
    for (const c of r.claims) {
      if (!claimIdOk(c.id)) err(id, `claim ${c.id} not in store or provisional list`);
      if (mcIds.has(c.id)) err(id, `claim ${c.id} is a misconception node`);
      if (c.id.startsWith('PROV-') && (!c.provisional || c.provisional_status !== prov[c.id].status)) err(id, `${c.id} not marked provisional with its status`);
      if (!c.id.startsWith('PROV-') && c.provisional) err(id, `${c.id} marked provisional`);
      if (!c.asserted_when || !c.denied_when) err(id, `${c.id} lacks asserted_when or denied_when`);
    }
    const ids = r.claims.map((c) => c.id);
    if (new Set(ids).size !== ids.length) err(id, 'duplicate candidate claims');
    for (const m of r.misconceptions) if (!mcIds.has(m.id)) err(id, `misconception ${m.id} not in store`);
    const modes = r.correctness.mode;
    inList(modes, scheme.correctness_modes, `correctness mode (${id})`);
    const levels = Object.keys(r.correctness.criteria || {});
    if (levels.sort().join() !== [...scheme.correctness].sort().join()) err(id, `correctness criteria levels ${levels} != scheme`);
    for (const s of r.support_allowed) inList(s, scheme.support, `support ${s} (${id})`);
    if (!r.support_allowed.includes('none')) err(id, 'support_allowed must include none');
    for (const v of r.single_cause_for_multi_factor.values) inList(v, scheme.single_cause_for_multi_factor, `single-cause ${v} (${id})`);
    for (const f of r.factors_expected) inList(f, scheme.factors, `factor ${f} (${id})`);
    if (!r.completeness.length || !r.completeness.some((p) => p.required)) err(id, 'completeness needs at least one required part');
    for (const f of r.question_fields) if (!Array.isArray(f.values) || !f.values.length || !f.definition) err(id, `field ${f.name} not a closed list with a definition`);
    if (r.tier === 'tier-1') {
      const lv = new Set(r.invented_examples.map((e) => e.level));
      for (const l of scheme.correctness) if (!lv.has(l)) err(id, `tier-1 rubric lacks an INVENTED example for ${l}`);
      for (const e of r.invented_examples) { if (!/^INVENTED/.test(e.label)) err(id, 'example not labelled INVENTED'); inList(e.level, scheme.correctness, `example level (${id})`); }
    }
  } else {
    if (!['multiple_choice', 'fill_in'].includes(r.type)) err(id, 'mc rubric on an open question');
    inList(r.correctness.mode, scheme.correctness_modes, `correctness mode (${id})`);
    if (r.type === 'multiple_choice') {
      if (r.options.length !== q.options.length) err(id, 'option count differs from map');
      r.options.forEach((o, i) => {
        const qo = q.options[i];
        if (o.option_id !== qo.id || o.text !== qo.text) err(id, `option ${i + 1} differs from map`);
        const k = q.key ? (qo.correct ? 'correct' : 'incorrect') : 'no-key';
        if (o.key !== k) err(id, `option ${i + 1} key ${o.key} != authoring ${k}`);
        inList(o.key, scheme.mc_option_key, `option key (${id})`);
        for (const x of o.indicates) {
          inList(x.as, scheme.indication_as, `indication as (${id})`);
          inList(x.strength, scheme.indication_strength, `indication strength (${id})`);
          const ok = x.as === 'shown' ? mcIds.has(x.id) : x.as === 'experience' ? expIds.has(x.id) : claimIdOk(x.id);
          if (!ok) err(id, `indication ${x.id} (${x.as}) unknown`);
          if (x.id.startsWith('PROV-') !== !!x.provisional) err(id, `${x.id} provisional marker wrong`);
        }
      });
      if (!q.key && r.correctness.mode !== 'no-key') err(id, 'no key in authoring but mode is not no-key');
    } else {
      if (JSON.stringify(r.blanks_key_from_authoring) !== JSON.stringify(q.key)) err(id, 'fill-in key differs from map');
      for (const x of r.indicates || []) if (!claimIdOk(x.id)) err(id, `indication ${x.id} unknown`);
    }
  }
}

// named problems
const need = (id, cond, msg) => { if (!rubrics[id] || !cond(rubrics[id])) err(id, msg); };
const flagged = (re) => (r) => (r.authoring_flags || []).some((a) => re.test(a.issue));
need('22377', flagged(/swapped/), 'key-swap flag missing');
need('22377', (r) => (r.fill.readings || []).length === 2, 'two readings missing');
need('22251', flagged(/2000/), 'feedback-contradiction flag missing');
need('22267', flagged(/Very Long/), 'unrunnable-option flag missing');
need('22267', (r) => r.correctness.mode === 'key-two-readings', 'two readings missing');
for (const qid of ['22251', '22252', '22298', '22299', '22300', '22295', '22390', '22388', '22383']) need(qid, flagged(/question-mark/), 'question-mark URL flag missing');
for (const qid of ['22325', '22327']) need(qid, (r) => /M2/.test(r.owner_ruling_m2 || ''), 'M2 ruling note missing');
need('22327', (r) => r.question_fields.some((f) => f.name === 'm2_justification_basis' && JSON.stringify(f.values) === JSON.stringify(scheme.m2_justification_basis) && f.monitored), 'm2_justification_basis field missing, wrong, or without the monitoring note');
// C1 to C5 were entered in the store (plan 015 A2c, 2026-12-05): each is entered-in-store with a store id, the alias
// table maps it to that id, no rubric uses the old id, and the store id is a first-class candidate somewhere.
const aliases = rd('tools/flood-data/rubrics/prov-aliases.json').aliases;
const usesId = (r, x) => (r.claims || []).some((c) => c.id === x) || (r.options || []).some((o) => o.indicates.some((i) => i.id === x)) || (r.indicates || []).some((i) => i.id === x);
for (const pid of ['PROV-C1', 'PROV-C2', 'PROV-C3', 'PROV-C4', 'PROV-C5']) {
  const sid = prov[pid].store_id;
  if (prov[pid].status !== 'entered-in-store') err(pid, 'status should be entered-in-store');
  if (!stIds.has(sid)) err(pid, `store_id ${sid} is not a statement of statements-flood.json`);
  if (aliases[pid]?.id !== sid) err(pid, `prov-aliases.json maps it to ${aliases[pid]?.id}, provisional-claims.json to ${sid}`);
  for (const x of [...(aliases[pid]?.related || []), ...(prov[pid].related_store_ids || [])]) if (!stIds.has(x)) err(pid, `related ${x} is not a statement of statements-flood.json`);
  if (JSON.stringify(aliases[pid]?.related || []) !== JSON.stringify(prov[pid].related_store_ids || [])) err(pid, 'related ids differ between prov-aliases.json and provisional-claims.json');
  for (const [qid, r] of Object.entries(rubrics)) if (usesId(r, pid)) err(qid, `uses ${pid}, which is now ${sid} (prov-aliases.json)`);
  if (!Object.values(rubrics).some((r) => (r.claims || []).some((c) => c.id === sid))) err(pid, `${sid} is not a candidate claim in any open rubric`);
}
for (const pid of Object.keys(aliases)) if (!['PROV-C1', 'PROV-C2', 'PROV-C3', 'PROV-C4', 'PROV-C5'].includes(pid)) err(pid, 'aliased, but only C1 to C5 were entered in the store');
for (const pid of ['PROV-C6', 'PROV-C7', 'PROV-C8', 'PROV-C9']) if (prov[pid].status !== 'proposal-not-approved') err(pid, 'status should be proposal-not-approved');

// SCHEME.md names every closed-list value
for (const k of ['response_status', 'claim_stance', 'correctness', 'support', 'factors', 'reasoning']) for (const v of scheme[k]) if (!schemeMd.includes(`\`${v}\``)) err('SCHEME.md', `does not name ${k} value ${v}`);

if (errors.length) { console.error(errors.join('\n')); console.error(`FAIL: ${errors.length} problem(s)`); process.exit(1); }
const byTier = {};
for (const r of Object.values(rubrics)) byTier[`${r.tier} ${r.type}`] = (byTier[`${r.tier} ${r.type}`] || 0) + 1;
console.log(`OK: ${Object.keys(rubrics).length} rubrics; ${Object.entries(byTier).map(([k, v]) => `${k}: ${v}`).join('; ')}`);
