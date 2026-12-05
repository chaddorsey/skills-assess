#!/usr/bin/env node
// Plan 015 unit C1 (coding harness): agreement between two independent coding passes on the texts both coded.
//
// Usage (from the repository root):
//   node tools/flood-data/c1-agreement.mjs [--a pass1] [--b pass2] [--root <dir>] [--report <file.md>]
//   pilot: node tools/flood-data/c1-agreement.mjs --a pilot-pass1 --b pilot-pass2
// Reads the coder outputs named in <root>/c1-batches/<pass>/manifest.json (records that fail c1-validate's record check
// are left out and counted). Writes on the DATA SIDE <root>/c1-agreement/<a>-vs-<b>/:
//   agreement.json             every statistic below, per question and field
//   disagreements/<q>.jsonl    text keys and the two passes' codes for every field they differ on (codes only, no text):
//                              the adjudicator's work list
//   agreement.md               the aggregate tables
// and, only when --report is given, a copy of the aggregate tables at that path (for the repository:
// docs/analysis/flood-data/C1-agreement.md). Aggregates only: no text, no key, no id; counts 1 to 4 print "fewer than 5".
//
// Statistics, per question and per field (n = texts coded validly in both passes):
//   raw agreement po; Cohen's kappa = (po - pe) / (1 - pe), pe = sum_k pA_k pB_k; Gwet's AC1 = (po - pe_g) / (1 - pe_g),
//   pe_g = sum_k pi_k (1 - pi_k) / (q - 1), pi_k = (pA_k + pB_k) / 2, q = size of the field's closed list; PABAK =
//   (q po - 1) / (q - 1); marginals per pass.
//   Fields: response_status; correctness (five levels, and collapsed to correct / partially-correct / other); each
//   candidate claim on the four-way stance AND collapsed with hedged folded into asserted (C0b's recommendation); the
//   four coded support parts (reports_observation, names_source, compares_conditions, mechanism_stated) and the DERIVED
//   support (c1-validate's deriveSupport; scheme C1-pilot-2); single_cause (where applicable); each single-valued question
//   field; the two flags; every multi-select field (misconceptions, completeness parts, factors_named, ct_evidence, multi
//   question fields) as one yes/no field per value, plus a macro average over its values. coder_confidence is a coder's aid
//   and is NOT compared (scheme.json agreement_excludes; C1-pilot.md); reasoning is no longer coded.
// Prevalence rule: kappa is undefined when both passes use one category only (pe = 1), and unstable when one category
//   holds 90% or more of the pooled codes (the "kappa paradox": high raw agreement, low kappa). Such a field is marked
//   PREVALENCE and judged on AC1 instead of kappa. A field is FLAGGED when its judged statistic is under 0.6.
//   A per-value yes/no field that neither pass used is "unused" and left out of the macro averages.
// Question verdict (headline): correctness on five levels; under 0.6 (judged statistic) = not reliably codable, to be
//   excluded from Stage D (plan 015, C1). The other flagged fields are listed beside it.
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { recordSpec, validateRecord, readJsonl, scheme, DEFAULT_ROOT, deriveSupport } from './c1-validate.mjs';

export const THRESHOLD = 0.6;
export const PREVALENCE = 0.9;
export const MIN_N = 30; // a verdict on fewer texts in both passes is marked provisional
const N = (n) => (n >= 1 && n <= 4 ? 'fewer than 5' : String(n));
const f2 = (x) => (x == null || Number.isNaN(x) ? '—' : x.toFixed(2));

export function loadPass(root, pass) {
  const mf = join(root, 'c1-batches', pass, 'manifest.json');
  if (!existsSync(mf)) throw new Error(`no manifest for ${pass}`);
  const man = JSON.parse(readFileSync(mf, 'utf8'));
  const texts = new Map();
  for (const b of man.batches) for (const l of readJsonl(b.batch).rows) texts.set(l.key, l.text);
  const recs = new Map(); const stat = { batches: man.batches.length, outputs: 0, records: 0, invalid: 0, duplicate: 0 };
  for (const b of man.batches) {
    if (!existsSync(b.output)) continue; stat.outputs++;
    const spec = recordSpec(b.question);
    for (const r of readJsonl(b.output).rows) {
      if (!r || !texts.has(r.key)) { stat.invalid++; continue; }
      if (validateRecord(r, spec, texts.get(r.key)).some((p) => p.level === 'error')) { stat.invalid++; continue; }
      if (recs.has(r.key)) { stat.duplicate++; continue; }
      recs.set(r.key, { q: b.question, r }); stat.records++;
    }
  }
  return { recs, stat };
}

export function stats(pairs, cats) {
  // pairs: [[a, b]] of category strings; cats: the closed list
  const n = pairs.length; if (!n) return { n: 0 };
  const cA = Object.fromEntries(cats.map((c) => [c, 0])), cB = Object.fromEntries(cats.map((c) => [c, 0]));
  let agree = 0;
  for (const [a, b] of pairs) { cA[a] = (cA[a] || 0) + 1; cB[b] = (cB[b] || 0) + 1; if (a === b) agree++; }
  const po = agree / n; const q = Math.max(2, cats.length);
  let pe = 0, peg = 0, maxPi = 0;
  for (const c of new Set([...cats, ...Object.keys(cA), ...Object.keys(cB)])) {
    const pa = (cA[c] || 0) / n, pb = (cB[c] || 0) / n, pi = (pa + pb) / 2;
    pe += pa * pb; peg += pi * (1 - pi); maxPi = Math.max(maxPi, pi);
  }
  peg /= q - 1;
  const kappa = 1 - pe < 1e-12 ? null : (po - pe) / (1 - pe);
  const ac1 = 1 - peg < 1e-12 ? null : (po - peg) / (1 - peg);
  const pabak = (q * po - 1) / (q - 1);
  const prevalence = kappa == null || maxPi >= PREVALENCE;
  const judged = prevalence ? ac1 : kappa;
  return { n, po, kappa, ac1, pabak, q, maxPi, prevalence, judged, flagged: judged != null && judged < THRESHOLD, margA: cA, margB: cB };
}

const yes = (arr, v) => (Array.isArray(arr) && arr.includes(v) ? 'yes' : 'no');
// The field list for one question: [{ name, group, cats, get(rec) }]
export function items(spec) {
  const I = [];
  const add = (name, group, cats, get, extra = {}) => I.push({ name, group, cats, get, ...extra });
  add('response_status', 'response_status', scheme.response_status, (r) => r.response_status, { primary: true });
  add('correctness', 'correctness', scheme.correctness, (r) => r.correctness, { primary: true, headline: true });
  add('correctness (3: correct / partial / other)', 'correctness', ['correct', 'partially-correct', 'other'], (r) => (['correct', 'partially-correct'].includes(r.correctness) ? r.correctness : 'other'), { primary: true });
  for (const c of spec.claims) {
    const stances = c.denial ? scheme.claim_stance : scheme.claim_stance.filter((s) => s !== 'denied');
    add(`claims.${c.id}`, 'claims-4', stances, (r) => r.claims[c.id], { primary: true });
    add(`claims.${c.id} (hedged=asserted)`, 'claims-collapsed', stances.filter((s) => s !== 'hedged'), (r) => (r.claims[c.id] === 'hedged' ? 'asserted' : r.claims[c.id]), { primary: true });
  }
  for (const m of spec.misconceptions) add(`misconceptions[${m}]`, 'misconceptions', ['yes', 'no'], (r) => yes(r.misconceptions, m), { perValue: true });
  for (const p of spec.parts) add(`completeness.${p}`, 'completeness', ['yes', 'no'], (r) => (r.completeness[p] ? 'yes' : 'no'), { perValue: true });
  add('support', 'support', spec.support, (r) => deriveSupport(r, spec)); // derived, not coded
  add('reports_observation', 'support-parts', ['yes', 'no'], (r) => (r.reports_observation ? 'yes' : 'no'));
  add('names_source', 'support-parts', spec.sources, (r) => r.names_source);
  add('compares_conditions', 'support-parts', ['yes', 'no'], (r) => (r.compares_conditions ? 'yes' : 'no'));
  add('mechanism_stated', 'mechanism_stated', ['yes', 'no'], (r) => (r.mechanism_stated ? 'yes' : 'no'));
  for (const v of spec.factors) add(`factors_named[${v}]`, 'factors_named', ['yes', 'no'], (r) => yes(r.factors_named, v), { perValue: true });
  if (spec.singleCauseApplicable) add('single_cause_for_multi_factor', 'single_cause', spec.singleCause, (r) => r.single_cause_for_multi_factor);
  for (const v of spec.ct) add(`ct_evidence[${v}]`, 'ct_evidence', ['yes', 'no'], (r) => yes(r.ct_evidence, v), { perValue: true });
  for (const f of spec.qfields) {
    if (f.multi) for (const v of f.values) add(`question_fields.${f.name}[${v}]`, `question_fields.${f.name}`, ['yes', 'no'], (r) => yes(r.question_fields[f.name], v), { perValue: true, monitored: f.monitored });
    else add(`question_fields.${f.name}`, `question_fields.${f.name}`, f.values, (r) => r.question_fields[f.name], { monitored: f.monitored || /risk_basis|justification_basis/.test(f.name) });
  }
  add('flag_personal_info', 'flags', ['yes', 'no'], (r) => (r.flag_personal_info ? 'yes' : 'no'));
  add('reports_technical_problem', 'flags', ['yes', 'no'], (r) => (r.reports_technical_problem ? 'yes' : 'no'));
  return I;
}
const ORIGINAL_FIELD = (name) => name.replace(/\[.*\]$/, '').replace(/ \(.*\)$/, '');
const fieldValue = (r, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), r);

export function agreement({ root, a, b }) {
  const A = loadPass(root, a), B = loadPass(root, b);
  const byQ = new Map();
  for (const [k, x] of A.recs) { const y = B.recs.get(k); if (!y) continue; if (!byQ.has(x.q)) byQ.set(x.q, []); byQ.get(x.q).push([k, x.r, y.r]); }
  const out = { a, b, passA: A.stat, passB: B.stat, threshold: THRESHOLD, prevalence: PREVALENCE, questions: {} };
  const dis = {};
  for (const q of [...byQ.keys()].sort()) {
    const rows = byQ.get(q); const spec = recordSpec(q); const its = items(spec);
    const res = [];
    for (const it of its) res.push({ name: it.name, group: it.group, primary: !!it.primary, perValue: !!it.perValue, monitored: !!it.monitored, headline: !!it.headline, ...stats(rows.map(([, x, y]) => [it.get(x), it.get(y)]), it.cats) });
    const groups = {};
    for (const r of res.filter((x) => x.perValue)) {
      const used = (r.margA.yes || 0) + (r.margB.yes || 0) > 0; r.unused = !used; if (!used) { r.flagged = false; continue; }
      (groups[r.group] ??= []).push(r);
    }
    const macro = Object.fromEntries(Object.entries(groups).map(([g, rs]) => {
      const ks = rs.map((r) => r.kappa).filter((x) => x != null); const as = rs.map((r) => r.ac1).filter((x) => x != null);
      return [g, { values_used: rs.length, macro_kappa: ks.length ? ks.reduce((s, x) => s + x, 0) / ks.length : null, macro_ac1: as.length ? as.reduce((s, x) => s + x, 0) / as.length : null, macro_po: rs.reduce((s, r) => s + r.po, 0) / rs.length }];
    }));
    for (const g of ['claims-4', 'claims-collapsed']) {
      const rs = res.filter((r) => r.group === g); const ks = rs.map((r) => r.kappa).filter((x) => x != null);
      macro[g] = { values_used: rs.length, macro_kappa: ks.length ? ks.reduce((s, x) => s + x, 0) / ks.length : null, macro_ac1: rs.length ? rs.reduce((s, r) => s + (r.ac1 ?? 0), 0) / rs.length : null, macro_po: rs.length ? rs.reduce((s, r) => s + r.po, 0) / rs.length : null };
    }
    const head = res.find((r) => r.headline);
    const verdict = head.judged == null ? 'undetermined' : head.judged < THRESHOLD ? 'not reliably codable' : 'reliable';
    out.questions[q] = { n: rows.length, verdict: rows.length < MIN_N ? `${verdict} (provisional: n under ${MIN_N})` : verdict, headline: { field: 'correctness', judged_by: head.prevalence ? 'AC1 (prevalence)' : 'kappa', value: head.judged }, flagged: res.filter((r) => r.flagged).map((r) => r.name), macro, fields: res };
    // disagreements: per text key, every original field the passes differ on (codes only)
    dis[q] = [];
    for (const [k, x, y] of rows) {
      const diff = {};
      const dx = { ...x, support: deriveSupport(x, spec) }, dy = { ...y, support: deriveSupport(y, spec) };
      for (const f of ['response_status', 'correctness', 'claims', 'misconceptions', 'other_idea_note', 'completeness', 'support', 'reports_observation', 'names_source', 'compares_conditions', 'mechanism_stated', 'factors_named', 'single_cause_for_multi_factor', 'ct_evidence', 'question_fields', 'flag_personal_info', 'reports_technical_problem']) {
        const va = dx[f], vb = dy[f];
        if (va && typeof va === 'object' && !Array.isArray(va)) { for (const kk of new Set([...Object.keys(va), ...Object.keys(vb || {})])) { const s1 = JSON.stringify(Array.isArray(va[kk]) ? [...va[kk]].sort() : va[kk]), s2 = JSON.stringify(Array.isArray(vb?.[kk]) ? [...vb[kk]].sort() : vb?.[kk]); if (s1 !== s2) diff[`${f}.${kk}`] = [va[kk], vb?.[kk]]; } }
        else { const s1 = JSON.stringify(Array.isArray(va) ? [...va].sort() : va), s2 = JSON.stringify(Array.isArray(vb) ? [...vb].sort() : vb); if (s1 !== s2 && f !== 'other_idea_note') diff[f] = [va, vb]; }
      }
      const keys = Object.keys(diff); if (!keys.length) continue;
      const primary = keys.some((d) => /^(response_status|correctness|claims\.)/.test(d));
      dis[q].push({ key: k, question: q, primary, fields: diff });
    }
    dis[q].sort((p, r) => (p.primary === r.primary ? (p.key < r.key ? -1 : 1) : p.primary ? -1 : 1));
  }
  return { out, dis };
}

export function render(out) {
  const L = [];
  const qs = Object.keys(out.questions).sort();
  L.push('# C1: agreement between the two coding passes');
  L.push('');
  L.push(`Generated by \`tools/flood-data/c1-agreement.mjs\` (passes \`${out.a}\` and \`${out.b}\`). Aggregates only: no text, no text key, no id. A count of 1 to 4 is written "fewer than 5"; a column whose header ends in " (n)" is a count column. n = texts coded validly in both passes (distinct texts, not students). Kappa is Cohen's; AC1 is Gwet's; PABAK = (q·po − 1)/(q − 1) with q the size of the field's closed list. **Prevalence rule:** where one category holds ${Math.round(PREVALENCE * 100)}% or more of the pooled codes, or kappa is undefined (one category only), kappa is unstable (high raw agreement can give a low or undefined kappa); such a field is marked "prev." and judged on AC1. A field is flagged when its judged statistic is under ${THRESHOLD}. Question verdict: correctness on five levels (judged statistic) under ${THRESHOLD} = not reliably codable (plan 015 C1: excluded from Stage D, not patched).`);
  L.push('');
  L.push(`Valid records: ${out.a} ${out.passA.records} (${out.passA.invalid} invalid, left out); ${out.b} ${out.passB.records} (${out.passB.invalid} invalid, left out). A verdict on fewer than ${MIN_N} texts in both passes is marked provisional.`);
  L.push('');
  L.push('## 1. Per question');
  L.push('');
  const T = (h, rows) => { L.push(`| ${h.join(' | ')} |`); L.push(`|${h.map(() => '---').join('|')}|`); for (const r of rows) L.push(`| ${r.join(' | ')} |`); L.push(''); };
  const fld = (Q, name) => Q.fields.find((r) => r.name === name);
  const kj = (r) => (!r || !r.n ? '—' : `${f2(r.kappa)}${r.prevalence ? ` (prev.; AC1 ${f2(r.ac1)})` : ''}`);
  T(['Q', 'texts in both (n)', 'verdict', 'status κ', 'correctness po', 'correctness κ', 'correctness AC1', 'correctness 3-level κ', 'claims macro κ 4-way', 'claims macro κ hedged=asserted', 'support κ (derived)', 'reports_observation κ', 'mechanism κ', 'fields flagged (n)'],
    qs.map((q) => { const Q = out.questions[q]; return [q, N(Q.n), Q.verdict, kj(fld(Q, 'response_status')), f2(fld(Q, 'correctness').po), kj(fld(Q, 'correctness')), f2(fld(Q, 'correctness').ac1), kj(fld(Q, 'correctness (3: correct / partial / other)')), f2(Q.macro['claims-4']?.macro_kappa), f2(Q.macro['claims-collapsed']?.macro_kappa), kj(fld(Q, 'support')), kj(fld(Q, 'reports_observation')), kj(fld(Q, 'mechanism_stated')), N(Q.flagged.length)]; }));
  L.push('## 2. Fields the owner asked to monitor (risk and M2 justification basis)');
  L.push('');
  const mon = qs.flatMap((q) => out.questions[q].fields.filter((r) => r.monitored && !r.unused).map((r) => [q, r]));
  if (mon.length) T(['Q', 'field', 'n', 'po', 'κ', 'AC1', 'PABAK', 'flag'], mon.map(([q, r]) => [q, r.name, N(r.n), f2(r.po), kj(r), f2(r.ac1), f2(r.pabak), r.flagged ? 'under 0.6' : '']));
  else { L.push('None coded in both passes.'); L.push(''); }
  L.push('## 3. Every field, per question');
  L.push('');
  L.push('Marginals: count in pass A · count in pass B per category (categories neither pass used are omitted). Multi-select fields appear one row per value used; the macro rows average those values.');
  L.push('');
  for (const q of qs) {
    const Q = out.questions[q];
    L.push(`### ${q} (texts in both: ${N(Q.n)}; ${Q.verdict})`);
    L.push('');
    const rows = Q.fields.filter((r) => !r.unused).map((r) => [r.name, f2(r.po), kj(r), f2(r.ac1), f2(r.pabak), Object.keys({ ...r.margA, ...r.margB }).filter((c) => (r.margA[c] || 0) + (r.margB[c] || 0) > 0).map((c) => `${c} ${N(r.margA[c] || 0)}·${N(r.margB[c] || 0)}`).join('; '), r.flagged ? 'under 0.6' : '']);
    for (const [g, m] of Object.entries(Q.macro)) rows.push([`macro: ${g} (${m.values_used} values)`, f2(m.macro_po), f2(m.macro_kappa), f2(m.macro_ac1), '', '', '']);
    T(['field', 'po', 'κ', 'AC1', 'PABAK', 'marginals A·B', 'flag'], rows);
  }
  return L.join('\n') + '\n';
}

function main() {
  const a = process.argv.slice(2);
  const opt = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : null; };
  const root = opt('--root') || DEFAULT_ROOT; const A = opt('--a') || 'pass1'; const B = opt('--b') || 'pass2';
  const { out, dis } = agreement({ root, a: A, b: B });
  const dir = join(root, 'c1-agreement', `${A}-vs-${B}`);
  if (existsSync(join(dir, 'disagreements'))) rmSync(join(dir, 'disagreements'), { recursive: true, force: true });
  mkdirSync(join(dir, 'disagreements'), { recursive: true });
  writeFileSync(join(dir, 'agreement.json'), JSON.stringify(out, null, 1) + '\n');
  for (const [q, rows] of Object.entries(dis)) writeFileSync(join(dir, 'disagreements', `${q}.jsonl`), rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : ''));
  const md = render(out);
  writeFileSync(join(dir, 'agreement.md'), md);
  if (opt('--report')) writeFileSync(opt('--report'), md);
  const qs = Object.keys(out.questions);
  console.log(`${A} vs ${B}: ${qs.length} questions with texts in both; valid records ${out.passA.records} / ${out.passB.records} (invalid left out ${out.passA.invalid} / ${out.passB.invalid})`);
  for (const q of qs.sort()) { const Q = out.questions[q]; console.log(`  ${q}: n ${N(Q.n)}; correctness ${Q.headline.judged_by} ${f2(Q.headline.value)} -> ${Q.verdict}; fields flagged ${Q.flagged.length}; disagreeing texts ${N(dis[q].length)} (on a primary field ${N(dis[q].filter((d) => d.primary).length)})`); }
  console.log(`written: ${dir}${opt('--report') ? ` and ${opt('--report')}` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
