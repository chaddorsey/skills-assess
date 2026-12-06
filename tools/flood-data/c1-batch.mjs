#!/usr/bin/env node
// Plan 015 unit C1 (coding harness): cut the texts to be coded into blind batches for model coders.
//
// What is coded (option B of docs/analysis/flood-data/C1-text-sizing.md): for each of the 37 text-coded questions (the 38
// open and image rubrics minus 22394, whose finals carry no text), every student's FINAL answer and the SETTLED answer
// (last version) of every episode under the revision rule of C1-text-sizing.md section 4 (episodes read from
// analysis/c1-text/episodes.jsonl). Identical texts are coded once: a TEXT KEY is a hash of question + normalised text
// (+ the paired choice, for questions read with a paired multiple-choice answer, see PAIR_MAP). A key carries no student
// id, learner run, class, version number or time: coders are blind to who wrote a text and where it sits in a revision.
//
// Writes ONLY under the data side (default /Users/chaddorsey/hazbot-data/flood/analysis/, or --root):
//   c1-batches/keymap.jsonl        one row per coded answer-version (student, run, question, role, episode, version
//                                  index, time, dev flag) -> its text key, or the automatic status of an empty text.
//                                  STUDENT-LEVEL. c1-merge.mjs joins codes back through it.
//   c1-batches/texts.jsonl         one row per text key: question, the text, paired choice, normalised length, students,
//                                  non-development students, length tercile, pass-2 sample membership.
//   c1-batches/sample-pass2.jsonl  the reliability sample (key, question, tercile).
//   c1-batches/<pass>/<q>/batch-NNN.jsonl and c1-batches/<pass>/manifest.json, for pass1, pass2 and (with --pilot)
//                                  <name>-pass1 and <name>-pass2 (name "pilot" unless --pilot-name is given). Each batch
//                                  line: { key, question, text, paired_choice? }.
//   c1-batches/stats.json          counts per question and pass, token estimates.
// Coders write to <root>/codes/<pass>/<q>/batch-NNN.jsonl (the manifest names each output file).
//
// Usage (from the repository root):
//   node tools/flood-data/c1-batch.mjs [--size 40] [--pilot 22268,22327,...] [--pilot-max N] [--root <dir>]
//   re-pilot on FRESH texts (scheme C1-pilot-2, docs/analysis/flood-data/C1-pilot.md section 7):
//   node tools/flood-data/c1-batch.mjs --pilot 22358:40,22327:40,22295:40,22268:20,22293:20,22376:20 --pilot-fresh --pilot-name pilot2
//     q:n = n texts of question q; --pilot-fresh draws them from the texts NOT in the pass-2 sample (so not in the first
//     pilot) and not development-only, stratified by length tercile (equal thirds), with a fixed seed; --pilot-name sets
//     the pass names <name>-pass1 and <name>-pass2. The other outputs (keymap, texts, pass1, pass2) are rewritten
//     identically except each manifest's scheme_version and token estimates.
// Prints counts only (texts and batches per question). Never prints a text or an id. Deterministic (fixed seeds).
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { loadRubrics, loadAnswers, deep, rng, AN, here, REPO } from './c1-lib.mjs';
import { recordSpec, SCHEME_VERSION } from './c1-validate.mjs';

export const SEED = 20261206;
export const SAMPLE_SHARE = 0.15;
export const SAMPLE_MIN = 40;
export const DEFAULT_SIZE = 40;
export const EXCLUDE = ['22394']; // C0b and C1-text-sizing: no cohort final carries text (owner asked; orchestrator dropped it)

// The paired multiple-choice answer supplied with a text: the choice the text explains (SCHEME.md section 1, C0b
// "reading an answer against its paired choice"). Only the choice being explained is supplied, not every multiple-choice
// question the rubric lists as context (22249, 22303, 22323, 22324, 22383, 22388 are not supplied): each supplied choice
// splits one distinct text into one key per choice, and the context questions do not decide how the text is read.
// 22258 explains 22257 (yes/no), which is not in the extract (c1-answers.sql covers the 66 coded questions only), so
// 22258 is coded without it; its rubric's "implied prediction" rule reads the text alone.
export const PAIR_MAP = {
  22247: ['22246'], 22250: ['22246'], 22260: ['22259'], 22295: ['22300'], 22301: ['22300'], 22305: ['22304'],
  22327: ['22325'], 22329: ['22328', '22325'], 22355: ['22354'], 22367: ['22366'], 22368: ['22366'], 22370: ['22369'],
  22379: ['22375'], 22384: ['22385'],
};

export const norm = (s) => (s == null ? '' : String(s).trim().replace(/\s+/g, ' ').toLowerCase());
const sha = (s) => createHash('sha1').update(s).digest('hex');
export const textKey = (q, n, pairLabel) => sha(`${q}\u0000${n}\u0000${pairLabel || ''}`).slice(0, 16);
const seedOf = (...parts) => parseInt(sha(parts.join('|')).slice(0, 8), 16) ^ SEED;
function shuffle(arr, seed) { const a = [...arr]; const r = rng(seed); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const tok = (chars) => Math.round(chars / 4);

export function textOf(v) {
  if (v.question_type === 'image_question') { const a = deep(v.answer_json); return a && typeof a === 'object' && a.text != null ? String(a.text) : null; }
  return v.answer_text == null ? null : String(v.answer_text);
}
function choiceLabel(v, mcRubric) {
  const a = deep(v.answer_json); const ids = (a && Array.isArray(a.choice_ids)) ? a.choice_ids : [];
  if (!ids.length) return '(nothing chosen)';
  return ids.map((id) => { const o = mcRubric.options.find((x) => String(x.option_id) === String(id)); return o ? { p: o.position, s: `${o.position}. ${o.text}` } : { p: 99, s: `(an option not in the rubric)` }; })
    .sort((x, y) => x.p - y.p).map((x) => x.s).join(' + ');
}
// The paired choice in force when the text version was saved: the paired question's latest saved version at or before it.
function pairedAt(pairItem, mcRubric, t) {
  if (!pairItem) return '(no answer to that question)';
  const T = Date.parse(t); let best = null;
  for (const v of pairItem.versions) if (Date.parse(v.t) <= T) best = v;
  if (!best) return '(no choice saved before this answer)';
  return choiceLabel(best, mcRubric);
}

// ---- inputs: the real data side
export function realInputs() {
  const rubrics = loadRubrics();
  const { items } = loadAnswers();
  const dev = new Set(readFileSync(join(AN, 'c0-dev/dev-students.csv'), 'utf8').split('\n').slice(1).filter(Boolean).map((l) => l.split(',')[0]));
  const ep = new Map();
  for (const l of readFileSync(join(AN, 'c1-text/episodes.jsonl'), 'utf8').split('\n')) { if (!l) continue; const e = JSON.parse(l); ep.set(`${e.student_id}|${e.question_id}|${e.run_n}`, e.episodes.map((x) => x.settled_idx)); }
  for (const e of items) { e.dev = dev.has(String(e.student_id)); e.settledIdx = ep.get(`${e.student_id}|${e.question_id}|${e.run_n}`) || null; }
  return { rubrics, items };
}

// ---- build the units (one per coded answer-version) and the distinct texts
export function buildUnits({ rubrics, items }) {
  const textQs = Object.values(rubrics).filter((r) => r.tier !== 'mc-fill-in' && !EXCLUDE.includes(r.answer_question_id.replace('managed_interactive_', '')));
  const textIds = new Set(textQs.map((r) => r.answer_question_id));
  const idx = new Map(items.map((e) => [`${e.student_id}|${e.question_id}`, e]));
  const keymap = []; const texts = new Map(); let missingEpisodes = 0; const pairStats = { noneBefore: 0, noAnswer: 0, differsFromFinalChoice: 0, units: 0 };
  const sorted = items.filter((e) => textIds.has(e.question_id)).sort((a, b) => (a.question_id < b.question_id ? -1 : a.question_id > b.question_id ? 1 : String(a.student_id) < String(b.student_id) ? -1 : String(a.student_id) > String(b.student_id) ? 1 : 0));
  for (const e of sorted) {
    const q = e.question_id.replace('managed_interactive_', '');
    const pq = PAIR_MAP[q] || [];
    let settled = e.settledIdx;
    if (!settled) { missingEpisodes++; settled = [e.versions.length - 1]; }
    const units = settled.map((i, k) => ({ role: 'settled', episode: k + 1, episodes: settled.length, idx: i, v: e.versions[i] }));
    units.push({ role: 'final', episode: null, episodes: settled.length, idx: 'final', v: e.final });
    for (const u of units) {
      const raw = textOf(u.v); const n = norm(raw);
      const row = { student_id: e.student_id, run_n: e.run_n, question_id: e.question_id, role: u.role, episode: u.episode, episodes: u.episodes, version_idx: u.idx, t: u.v.t, dev: !!e.dev, key: null, auto_status: null };
      if (!n) { row.auto_status = e.question_type === 'image_question' && raw == null ? 'image-text-absent' : 'blank'; keymap.push(row); continue; }
      const paired = {};
      for (const p of pq) {
        const pr = rubrics[`managed_interactive_${p}`]; const pi = idx.get(`${e.student_id}|managed_interactive_${p}`);
        paired[p] = pairedAt(pi, pr, u.v.t); pairStats.units++;
        if (paired[p].startsWith('(no choice saved')) pairStats.noneBefore++;
        if (paired[p].startsWith('(no answer')) pairStats.noAnswer++;
        if (pi && paired[p] !== choiceLabel(pi.final, pr)) pairStats.differsFromFinalChoice++;
      }
      const pairLabel = pq.map((p) => `${p}=${paired[p]}`).join('\u0001');
      const key = textKey(e.question_id, n, pairLabel);
      row.key = key; keymap.push(row);
      if (!texts.has(key)) texts.set(key, { key, question: q, text: raw, paired_choice: pq.length ? paired : undefined, norm_length: n.length, norm_key: textKey(e.question_id, n, ''), students: new Set(), nondev: new Set(), finals: 0, settled: 0 });
      const t = texts.get(key); t.students.add(e.student_id); if (!e.dev) t.nondev.add(e.student_id); if (u.role === 'final') t.finals++; else t.settled++;
    }
  }
  return { textQs, keymap, texts, missingEpisodes, pairStats };
}

// ---- the reliability sample: per question, a seeded 15% (minimum 40, or all) of the distinct texts, drawn only from
// texts written by at least one non-development student, stratified by normalised-length tercile (equal thirds).
export function drawSample(texts, questions) {
  const sample = new Map(); // key -> tercile
  const perQ = {};
  for (const q of questions) {
    const all = [...texts.values()].filter((t) => t.question === q);
    const elig = all.filter((t) => t.nondev.size > 0);
    const target = Math.min(elig.length, Math.max(SAMPLE_MIN, Math.ceil(SAMPLE_SHARE * all.length)));
    const tie = rng(seedOf('tercile', q));
    const ranked = elig.map((t) => ({ t, r: tie() })).sort((a, b) => a.t.norm_length - b.t.norm_length || a.r - b.r || (a.t.key < b.t.key ? -1 : 1)).map((x) => x.t);
    const thirds = [0, 1, 2].map((i) => ranked.slice(Math.round((i * ranked.length) / 3), Math.round(((i + 1) * ranked.length) / 3)));
    ranked.forEach((t) => { t.tercile = thirds.findIndex((th) => th.includes(t)) + 1; });
    // equal allocation across thirds, remainder to the longer thirds first, capped by each third's size
    const alloc = [0, 0, 0];
    for (let left = target; left > 0; left--) {
      const open = [2, 1, 0].filter((i) => alloc[i] < thirds[i].length); if (!open.length) break;
      const i = open.reduce((b, j) => (alloc[j] < alloc[b] ? j : b), open[0]); alloc[i]++;
    }
    thirds.forEach((th, i) => { for (const t of shuffle(th, seedOf('sample', q, i)).slice(0, alloc[i])) sample.set(t.key, i + 1); });
    perQ[q] = { texts: all.length, eligible: elig.length, devOnly: all.length - elig.length, sample: alloc.reduce((a, b) => a + b, 0), perTercile: alloc, terciles: thirds.map((th) => (th.length ? [th[0].norm_length, th[th.length - 1].norm_length] : null)) };
  }
  return { sample, perQ };
}

const outRecordChars = (q) => { // a typical full coding record for this question, to estimate output size
  const s = recordSpec(q);
  const rec = { key: '0123456789abcdef', response_status: 'substantive', claims: Object.fromEntries(s.claims.map((c) => [c.id, 'not-addressed'])), misconceptions: s.misconceptions.slice(0, 1), other_idea_note: null, correctness: 'partially-correct',
    completeness: Object.fromEntries(s.parts.map((p) => [p, false])), reports_observation: true, names_source: 'none', compares_conditions: false, mechanism_stated: true, factors_named: s.factors.slice(0, 2), single_cause_for_multi_factor: s.singleCause[0], ct_evidence: s.ct.slice(0, 1),
    question_fields: Object.fromEntries(s.qfields.map((f) => [f.name, f.multi ? f.values.slice(0, 1) : f.values[0]])), coder_confidence: 'high', flag_personal_info: false, reports_technical_problem: false, coder_note: 'paraphrase of about twelve words saying what the answer does and why' };
  return JSON.stringify(rec).length + 1;
};

export function dispatchPrompt(b) {
  return [
    `You are a C1 coder for plan 015 (flood answers). Read and follow ${join(here, 'c1-coder-instructions.md')} exactly.`,
    `Question ${b.question}. Rubric: ${b.rubric}. Scheme: ${join(here, 'rubrics', 'SCHEME.md')}.`,
    `Batch (read it): ${b.batch}. Write your codes to: ${b.output}. Then check: node ${join(here, 'c1-validate.mjs')} ${b.batch} ${b.output}`,
    `Finish with the one-line summary only.`,
  ].join('\n');
}

export function writePass({ root, pass, texts, keys, size, fixed }) {
  const dir = join(root, 'c1-batches', pass);
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const instr = readFileSync(join(here, 'c1-coder-instructions.md'), 'utf8').length;
  const schemeChars = readFileSync(join(here, 'rubrics', 'SCHEME.md'), 'utf8').length;
  const byQ = new Map();
  for (const k of keys) { const t = texts.get(k); if (!byQ.has(t.question)) byQ.set(t.question, []); byQ.get(t.question).push(k); }
  const batches = [];
  for (const q of [...byQ.keys()].sort()) {
    const ks = shuffle([...byQ.get(q)].sort(), seedOf(pass.replace(/^pilot\d*-/, ''), 'order', q));
    const rubricPath = join(here, 'rubrics', `managed_interactive_${q}.json`); const rubricChars = readFileSync(rubricPath, 'utf8').length; const orc = outRecordChars(q);
    mkdirSync(join(dir, q), { recursive: true });
    const nb = Math.ceil(ks.length / size); // balanced: at most `size` texts per batch, sizes differ by at most one
    for (let n = 1; n <= nb; n++) {
      const chunk = ks.slice(Math.round(((n - 1) * ks.length) / nb), Math.round((n * ks.length) / nb));
      const name = `batch-${String(n).padStart(3, '0')}.jsonl`;
      const lines = chunk.map((k) => { const t = texts.get(k); return JSON.stringify({ key: k, question: q, text: t.text, ...(t.paired_choice ? { paired_choice: t.paired_choice } : {}) }); });
      const body = lines.join('\n') + '\n';
      const batchPath = join(dir, q, name);
      writeFileSync(batchPath, body);
      const b = { question: q, batch: batchPath, output: join(root, 'codes', pass, q, name), rubric: rubricPath, n: chunk.length,
        est_input_tokens: tok(instr + schemeChars + rubricChars + body.length + 600), est_output_tokens: tok(chunk.length * orc + 200) };
      b.prompt = dispatchPrompt(b);
      batches.push(b);
    }
  }
  const manifest = { pass, created_by: 'tools/flood-data/c1-batch.mjs', scheme_version: SCHEME_VERSION, seed: SEED, batch_size: size, ...fixed, texts: keys.length, batches };
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
  return manifest;
}

// Fresh re-pilot texts for one question: n keys not in the pass-2 sample and written by at least one non-development
// student, equal thirds by length tercile (remainder to the longer thirds), seeded by the pilot name.
export function drawFresh(sortedTexts, sample, q, n, name) {
  const elig = sortedTexts.filter((t) => t.question === q && !sample.has(t.key) && t.nondev.size > 0);
  const thirds = [1, 2, 3].map((k) => elig.filter((t) => t.tercile === k));
  const alloc = [0, 0, 0];
  for (let left = Math.min(n, elig.length); left > 0; left--) {
    const open = [2, 1, 0].filter((i) => alloc[i] < thirds[i].length); if (!open.length) break;
    const i = open.reduce((b, j) => (alloc[j] < alloc[b] ? j : b), open[0]); alloc[i]++;
  }
  return thirds.flatMap((th, i) => shuffle(th, seedOf(name, 'fresh', q, i)).slice(0, alloc[i]).map((t) => t.key));
}

export function run({ root, inputs, size = DEFAULT_SIZE, pilot = null, pilotMax = null, pilotName = 'pilot', pilotFresh = false, quiet = false }) {
  const { textQs, keymap, texts, missingEpisodes, pairStats } = buildUnits(inputs);
  const questions = textQs.map((r) => r.answer_question_id.replace('managed_interactive_', '')).sort();
  const { sample, perQ } = drawSample(texts, questions);
  const base = join(root, 'c1-batches'); mkdirSync(base, { recursive: true });
  writeFileSync(join(base, 'keymap.jsonl'), keymap.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const sortedTexts = [...texts.values()].sort((a, b) => (a.question < b.question ? -1 : a.question > b.question ? 1 : a.key < b.key ? -1 : 1));
  writeFileSync(join(base, 'texts.jsonl'), sortedTexts.map((t) => JSON.stringify({ key: t.key, question: t.question, text: t.text, paired_choice: t.paired_choice, norm_length: t.norm_length, norm_key: t.norm_key, students: t.students.size, nondev_students: t.nondev.size, dev_only: t.nondev.size === 0, finals: t.finals, settled: t.settled, tercile: t.tercile ?? null, in_pass2_sample: sample.has(t.key) })).join('\n') + '\n');
  writeFileSync(join(base, 'sample-pass2.jsonl'), sortedTexts.filter((t) => sample.has(t.key)).map((t) => JSON.stringify({ key: t.key, question: t.question, tercile: sample.get(t.key) })).join('\n') + '\n');
  const all = sortedTexts.map((t) => t.key);
  const m1 = writePass({ root, pass: 'pass1', texts, keys: all, size, fixed: { covers: 'every distinct text of option B' } });
  const m2 = writePass({ root, pass: 'pass2', texts, keys: [...sample.keys()].sort(), size, fixed: { covers: 'the reliability sample (sample-pass2.jsonl)' } });
  const man = { pass1: m1, pass2: m2 };
  if (pilot) {
    const pk = [];
    const spec = pilot.map((x) => { const [q, n] = x.split(':'); return { q, n: n ? Number(n) : pilotMax }; });
    const off = spec.filter((x) => !questions.includes(x.q)).map((x) => x.q);
    if (off.length) throw new Error(`pilot questions not on the coding list: ${off.join(', ')}`);
    for (const { q, n } of spec) {
      if (pilotFresh) { if (!n) throw new Error('--pilot-fresh needs a count per question (q:n) or --pilot-max'); pk.push(...drawFresh(sortedTexts, sample, q, n, pilotName)); continue; }
      const ks = sortedTexts.filter((t) => t.question === q && sample.has(t.key)).map((t) => t.key); pk.push(...(n ? shuffle(ks, seedOf('pilot', q)).slice(0, n) : ks));
    }
    const covers = pilotFresh ? `${pilotName}: fresh texts (not in the pass-2 sample, not development-only), by length tercile: ${pilot.join(', ')}` : `pilot: the pass-2 sample texts of ${pilot.map((x) => x.split(':')[0]).join(', ')}`;
    man[`${pilotName}-pass1`] = writePass({ root, pass: `${pilotName}-pass1`, texts, keys: pk.sort(), size, fixed: { covers } });
    man[`${pilotName}-pass2`] = writePass({ root, pass: `${pilotName}-pass2`, texts, keys: pk.sort(), size, fixed: { covers } });
  }
  // stats (counts per question; written to the data side, printed to stdout)
  const stats = { scheme_version: SCHEME_VERSION, size, questions: questions.length, units: keymap.length, coded_units: keymap.filter((r) => r.key).length, auto_units: keymap.filter((r) => !r.key).length,
    distinct_texts: texts.size, distinct_norm_texts: new Set(sortedTexts.map((t) => t.norm_key)).size, dev_only_texts: sortedTexts.filter((t) => !t.nondev.size).length, missingEpisodes, pairStats, perQuestion: {}, passes: {} };
  for (const q of questions) stats.perQuestion[q] = { ...perQ[q], batches: Object.fromEntries(Object.entries(man).map(([p, m]) => [p, m.batches.filter((b) => b.question === q).length])), paired: (PAIR_MAP[q] || []).join(',') || null };
  for (const [p, m] of Object.entries(man)) {
    const ins = m.batches.map((b) => b.est_input_tokens), outs = m.batches.map((b) => b.est_output_tokens);
    stats.passes[p] = { batches: m.batches.length, texts: m.texts, questions: new Set(m.batches.map((b) => b.question)).size, input_tokens_per_batch: { min: Math.min(...ins), mean: Math.round(ins.reduce((a, b) => a + b, 0) / ins.length), max: Math.max(...ins) }, output_tokens_per_batch: { min: Math.min(...outs), mean: Math.round(outs.reduce((a, b) => a + b, 0) / outs.length), max: Math.max(...outs) }, total_input_tokens: ins.reduce((a, b) => a + b, 0), total_output_tokens: outs.reduce((a, b) => a + b, 0) };
  }
  writeFileSync(join(base, 'stats.json'), JSON.stringify(stats, null, 1) + '\n');
  if (!quiet) {
    console.log(`questions ${stats.questions}; coded answer-versions ${stats.coded_units} (+ ${stats.auto_units} empty, coded automatically); distinct text keys ${stats.distinct_texts} (distinct question+text without the paired choice ${stats.distinct_norm_texts}); dev-only keys ${stats.dev_only_texts}; items without an episode row ${missingEpisodes}`);
    console.log(`paired choices supplied ${pairStats.units}: none saved before the answer ${pairStats.noneBefore}; no answer to the paired question ${pairStats.noAnswer}; differs from the student's final choice ${pairStats.differsFromFinalChoice}`);
    for (const [p, s] of Object.entries(stats.passes)) console.log(`${p}: ${s.batches} batches, ${s.texts} texts, ${s.questions} questions; est. input tokens per batch ${s.input_tokens_per_batch.min}/${s.input_tokens_per_batch.mean}/${s.input_tokens_per_batch.max} (min/mean/max), output ${s.output_tokens_per_batch.min}/${s.output_tokens_per_batch.mean}/${s.output_tokens_per_batch.max}; totals in ${s.total_input_tokens}, out ${s.total_output_tokens}`);
    console.log('Q | texts | dev-only | pass2 sample (by tercile) | batches ' + Object.keys(man).join('/'));
    for (const q of questions) { const s = stats.perQuestion[q]; console.log(`${q} | ${s.texts} | ${s.devOnly} | ${s.sample} (${s.perTercile.join('+')}) | ${Object.values(s.batches).join('/')}${s.paired ? ` | paired ${s.paired}` : ''}`); }
  }
  return { stats, man };
}

function main() {
  const a = process.argv.slice(2);
  const opt = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : null; };
  const size = Number(opt('--size') || DEFAULT_SIZE);
  const pilot = opt('--pilot') ? opt('--pilot').split(',').map((s) => s.trim()) : null;
  const root = opt('--root') || AN;
  if (!root.startsWith('/Users/chaddorsey/hazbot-data/flood/analysis')) { console.error('refused: --root must be under /Users/chaddorsey/hazbot-data/flood/analysis'); process.exit(2); }
  const pilotName = opt('--pilot-name') || 'pilot';
  if (!/^pilot\d*$/.test(pilotName)) { console.error('refused: --pilot-name must be "pilot" followed by digits (e.g. pilot2)'); process.exit(2); }
  run({ root, inputs: realInputs(), size, pilot, pilotMax: opt('--pilot-max') ? Number(opt('--pilot-max')) : null, pilotName, pilotFresh: a.includes('--pilot-fresh') });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
