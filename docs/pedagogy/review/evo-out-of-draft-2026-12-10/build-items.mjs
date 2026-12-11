#!/usr/bin/env node
// Builds items.json beside this file: every Evolution Readiness item the owner must decide for the curriculum to leave
// draft (2026-12-10). Deterministic: reads the authored stores and flags.json (hand-written flags, the sequence rows and
// the decisions), writes items.json, prints rows and flagged rows per section. No dependencies beyond the repo's own
// scripts/pedagogy-reading.mjs (to measure suggested wordings against plan 023's reading bar).
//
//   node docs/pedagogy/review/evo-out-of-draft-2026-12-10/build-items.mjs           writes items.json
//   node docs/pedagogy/review/evo-out-of-draft-2026-12-10/build-items.mjs --check   exits 1 if items.json differs
//
// Row shape: { id, text, context, flag, recommend, suggested?, dependsOn? }. Decision rows carry recommend "yes"/"no"
// and choices. A row not named in flags.json gets flag null and recommend "approve".
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { measure } from '../../../../scripts/pedagogy-reading.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../..');
const OUT = path.join(HERE, 'items.json');
const A = 'docs/pedagogy/store/authored';
const json = (f) => JSON.parse(readFileSync(path.join(ROOT, f), 'utf8'));
const FL = JSON.parse(readFileSync(path.join(HERE, 'flags.json'), 'utf8'));

const statements = json(`${A}/statements-evo.json`).statements;
const proposed = json('docs/pedagogy/store/proposed-statements-evo.json');
const questions = json(`${A}/questions-evo.json`);
const qvars = json(`${A}/question-variables-evo.json`);
const claims = json(`${A}/claims-evo.json`);
const reveal = json(`${A}/reveal-evo.json`);
const deps = json(`${A}/dependencies-evo.json`);
const gaps = json(`${A}/gaps-evo.json`);
const triads = json(`${A}/triads-evo.json`);
const wording = json(`${A}/scaffold-wording-evo.json`);
const glosses = json(`${A}/glosses-evo.json`);
const afford = json(`${A}/affordances-evo.json`);
const lesson = json(`${A}/lesson-evolution-readiness.json`);
const mcs = json(`${A}/misconceptions-evo.json`);
const kedges = json(`${A}/knowledge-edges-evo.json`);
const cur = json('docs/sims/evolution-readiness/curriculum-provisional.json');

const pagesOf = (s) => s.pages.map((p) => p.replace(/^lesson:E:/, ''));
const textOf = Object.fromEntries(statements.map((s) => [s.id, s.text]));
const reviewOf = Object.fromEntries(proposed.rows.map((r) => [r.id, r]));
const claimOf = Object.fromEntries(claims.claims.map((c) => [c.id, c]));
const aboutOf = Object.fromEntries(claims.about.map((c) => [c.id, c]));
const revealOf = Object.fromEntries(reveal.entries.map((e) => [e.id, e]));
const lpText = Object.fromEntries(lesson.learning_points.map((p) => [p.id, p.text]));
const nodeText = Object.fromEntries([...mcs.nodes.map((n) => [n.id, n.text]), ...lesson.learning_points.map((p) => [`K-${p.id}`, p.text])]);
const invOfPage = Object.fromEntries(cur.pages.map((p) => [p.id, p.investigation]));
const triadsServing = (id) => triads.triads.filter((t) => t.positions.some((p) => p.statement === id)).map((t) => `${t.id} (${t.positions.find((p) => p.statement === id).stance})`);
const cut = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

// A row: the flags.json entry decides flag, recommend, suggested and dependsOn; dependsOnRows adds dependencies only.
function row(id, text, context) {
  const f = FL.rows[id];
  const r = { id, text, context, flag: f?.flag ?? null, recommend: f?.recommend ?? 'approve' };
  if (f?.suggested !== undefined) r.suggested = f.suggested;
  const dep = [...(f?.dependsOn ?? []), ...(FL.dependsOnRows?.[id] ?? [])];
  if (dep.length) r.dependsOn = dep;
  return r;
}

const sections = [];

// 1. The PROVISIONAL sequence (hand-written decisions).
sections.push({
  id: 'sequence',
  title: 'The page sequence (PROVISIONAL today)',
  what: 'The order of the 21 pages, which model each page shows, and how they group into four investigations and open exploration. It was rebuilt from the 2013 paper because no Concord export exists.',
  member: null,
  rows: FL.sequence.map((s) => ({ id: s.id, text: s.text, context: s.context, flag: null, recommend: 'approve' })),
});

// 2. Statements.
const stRows = statements.map((s) => {
  const node = s.knowledge ?? s.misconception;
  const kind = s.misconception ? 'misconception (false in the model)' : 'knowledge (true in the model)';
  const c = claimOf[s.id];
  const ab = aboutOf[s.id];
  const truth = c ? `${c.trueInModel ? 'true' : 'false'} in the model${c.flags.length ? `; flag ${c.flags.join(', ')}` : ''}` : ab ? `not a claim (about: ${ab.about})` : '';
  const rv = reviewOf[s.id];
  const marks = rv ? `agent review round ${rv.review.round}: ${Object.values(rv.review.marks).every((m) => m === 'pass') ? 'all 7 pass' : Object.values(rv.review.marks).join(' ')}` : 'not reviewed';
  const tr = triadsServing(s.id);
  return row(s.id, s.text, `Pages ${pagesOf(s).join(', ')}. ${kind}; ${node}: ${cut(nodeText[node], 110)} ${truth}. ${marks}.${tr.length ? ` Triads: ${tr.join(', ')}.` : ''}`);
});
for (const d of proposed.dropped ?? []) {
  stRows.push({ id: d.id, text: d.original, context: `Dropped by its author after the agent review's round 1 (${cut(Object.values(d.reason ?? {}).join(' '), 200)}). Not in any store; ids are not renumbered. Reject confirms the drop.`, flag: null, recommend: 'reject' });
}
sections.push({
  id: 'statements',
  title: `Statements (${statements.length} proposed, 1 dropped)`,
  what: 'The sentences Hazbot puts to a student on a statement card or a sibling\'s sign: agree, disagree or wonder, then test it with runs. Misconception statements are false in the model and are posed like the others.',
  member: 'statements',
  rows: stRows,
});

// 3. Central questions and question variables.
const qRows = questions.questions.map((q) => row(q.id, q.text, `Investigation ${q.activity}, "${q.title}". Pages ${q.pages.join(', ')}. Shown in the question band at the top of each page of the investigation, and on the last card of its context deck. Agent review: all 7 pass.`));
qRows.push(row('CQ-E-open', `Open pages ${questions.open.pages.join(', ')}: no fixed question; the student writes a question (the default) or chooses one of the four above.`, 'questions-evo.json open: write true, choose true. As on flood\'s open page.'));
for (const v of qvars.variables) qRows.push(row(`QV-${v.variable}`, `Chip "${v.variable}" is named when a question contains: ${v.stems.join(', ')}`, cut(v.why, 220)));
sections.push({
  id: 'questions',
  title: 'Central questions (4) and how a question names its variables (12)',
  what: 'One central question per investigation, shown at the top of its pages. On the open pages the student writes or chooses a question, and Hazbot turns the question\'s words into variable chips using the word stems below.',
  member: 'questions',
  rows: qRows,
});

// 4. Claim records with their reveal entries; the generated map and paths.
const clRows = [];
for (const s of statements) {
  const c = claimOf[s.id];
  const ab = aboutOf[s.id];
  if (c) {
    const rv = revealOf[s.id];
    const rev = rv ? `Reveal: ${rv.layer} layer, ${rv.comparison}, at least ${rv.minimumRuns} run${rv.minimumRuns > 1 ? 's' : ''}${rv.vary.length ? ` varying ${rv.vary.map((v) => v.setting).join(', ')}` : ''}; reads ${rv.read.map((x) => x.display).join(' + ')}; on ${rv.availableOn.map((a) => a.page + (a.offers === 'part' ? ' (part)' : '')).join(', ')}.` : 'No reveal entry.';
    clRows.push(row(`CL-${s.id}`, `${c.relation.plain} (${c.trueInModel ? 'TRUE' : 'FALSE'} in the model)`, `${s.id} "${cut(s.text, 90)}". Kind ${c.claimKind}; ${c.learningPoint}. Evidence: ${c.truth.evidence.length} quotation(s) of the model rules.${c.flags.length ? ` Flag: ${c.flags.join(', ')}.` : ''} ${rev}`));
  } else if (ab) {
    clRows.push(row(`CL-${s.id}`, `${s.id} is about ${ab.about}, not a claim: no claim record, no reveal entry.`, `"${cut(s.text, 100)}" (${ab.node}). GAP-E-01 records these five.`));
  }
}
clRows.push(row('CL-map-paths', 'Accept the generated claims map and paths (contracts EVO_CLAIM_MAP, EVO_CLAIM_PATHS; read with the "er-fold" set).', 'Derived from the claim records, reveal entries, dependency edges and triads above. Nothing to word: it follows the rows above and is regenerated after any edit.'));
sections.push({
  id: 'claims',
  title: `Claim records and how a run reveals each (${claims.claims.length} claims, ${claims.about.length} about entries)`,
  what: 'For each statement: what it claims about the model, whether the model makes it true or false (from the model\'s source code), and which run, graph or message shows it. Students never read these words. They decide what counts as evidence on the card.',
  member: 'claims',
  rows: clRows,
});

// 5. Dependencies.
const deRows = deps.experiences.map((e) => row(e.id, `Experience ${e.id}: ${e.plain}`, cut(e.note, 200)));
for (const e of deps.edges) deRows.push(row(e.id, `${e.from} comes after ${e.to} (${e.strength}).`, `"${cut(textOf[e.from], 70)}" after "${cut(textOf[e.to], 70)}". ${cut(e.reasoning, 140)} Options: keep order-only, make requires, drop.`));
deps.notPushedDown.forEach((n, i) => deRows.push(row(`DE-E-ND${i + 1}`, `Learning-point edge "${n.lpEdge}" is not carried down to claims.`, n.why)));
sections.push({
  id: 'dependencies',
  title: `Dependencies between claims (${deps.edges.length} edges)`,
  what: 'Which claim Hazbot should offer before which. All edges are order-only: they set the order, never block. They come from the learning-point edges.',
  member: 'claims',
  rows: deRows,
});

// 6. Gaps.
sections.push({
  id: 'gaps',
  title: `Gaps in the claims map (${gaps.gaps.length})`,
  what: 'What the claims map knowingly lacks. The agent recommends "later" for each: approve means "later".',
  member: 'claims',
  rows: gaps.gaps.map((g) => row(g.id, `${g.missing}`, `Kind ${g.kind}. Recommendation: ${g.recommendation.mark}: ${g.recommendation.why} Options: author, leave out, later.`)),
});

// 7. Triads, sign wordings, the proposal, the experience mapping.
const posText = (p) => {
  const id = p.statement ?? p.proposal;
  const words = textOf[id] ?? (triads.proposals.find((x) => x.id === id)?.words ?? '');
  return `${p.stance}: ${id} "${words}"`;
};
const trRows = triads.triads.map((t) => row(t.id, t.positions.map(posText).join(' | '), `${t.learningPoint}: ${cut(lpText[t.learningPoint], 110)} Kind ${t.kind}. Settled on ${(t.fits?.pages ?? []).join(', ') || 'no page yet'}.`));
for (const w of triads.signWordings) trRows.push(row(w.id, w.words, `How ${w.for} reads on a sibling's sign (the card keeps "${textOf[w.for]}"). It exists only because the sign fit check has no width for the statement's first capital letter (BG42).`));
for (const p of triads.proposals) trRows.push(row(p.id, p.words, `A proposed rival of ST-E-010, used by TR-E-07; in no statement table, shown to no student. ${cut(p.why, 200)}`));
for (const e of triads.experienceMapping.entries) trRows.push(row(`TXM-${e.name}`, e.targets ? `Triad experience "${e.name}" is ${e.targets.join(', ')}.` : `Triad experience "${e.name}" has no counterpart yet.`, cut(e.why ?? e.noCounterpart, 200)));
sections.push({
  id: 'triads',
  title: `Triads (${triads.triads.length}), sign wordings (${triads.signWordings.length}) and the proposed rival PROP-E-R1`,
  what: 'A triad is the three signs a family dispute can put up at a claim: the target claim, a rival, and a companion. The student picks a sign and tests it with runs. Students see these only as statements on signs.',
  member: 'triads',
  rows: trRows,
});

// 8 to 11. Wording rows (every draft row; W16-film-time is already approved and is left out).
const wRow = (r) => row(r.id, r.text, `${cut(r.where, 170)}${r.b ? ` Alternative: ${r.b}.` : ''}`);
const drafts = (list) => list.filter((r) => r.status === 'draft');
sections.push({
  id: 'wording',
  title: 'Run labels and card headings (10 rows)',
  what: 'Short labels on the saved-run shelf, in the evidence picker of a statement card, and on the "show me this is not true" card. The film-clock row W16-film-time is already approved (2026-12-10) and is not listed.',
  member: 'wording',
  rows: [...drafts(wording.rows), ...drafts(wording.prove)].map(wRow),
});
sections.push({
  id: 'starters',
  title: `Sentence starter (${drafts(wording.starters).length} rows)`,
  what: 'The optional "If I change …, then … will …" sentence a student builds from three lists in the words box.',
  member: 'starters',
  rows: drafts(wording.starters).map(wRow),
});
sections.push({
  id: 'question-words',
  title: `Question band controls on the open pages (${drafts(wording.questionWords).length} rows)`,
  what: 'The words around the question box on a10p1 and a10p2: prompts, buttons and the variable chips.',
  member: 'questions',
  rows: drafts(wording.questionWords).map(wRow),
});
const deckRows = wording.contextDecks.map((d) => row(`CXD-${d.id}`, `Deck ${d.id}: ${d.slides.length} slides on ${d.page}${d.question ? `, ending on central question CQ-E-${d.question}` : ' (open; no question card)'}.`, `Opens on ${d.page}; "Read the start again" on ${d.reopenOn.join(', ')}. Pictures: none held (needsPicture on every slide: ${d.slides.map((s) => s.needsPicture).join('; ')}).`));
sections.push({
  id: 'context',
  title: `Context slides (${wording.contextDecks.length} decks, ${drafts(wording.context).length} wording rows)`,
  what: 'Short slides shown when an investigation opens, before the student starts. The deck rows approve each deck\'s shape (which page, how many slides). The W-CX rows are its words.',
  member: 'context',
  rows: [...deckRows, ...drafts(wording.context).map(wRow)],
});

// 12. Glosses.
sections.push({
  id: 'glosses',
  title: 'Glosses (none built)',
  what: 'A gloss explains a scientist\'s word where a student meets it. None of the eight scientist\'s words appears in any statement, question or wording row, so no gloss exists.',
  member: 'glosses',
  rows: [row('GL-none', `Release the empty glosses member: no gloss rows. The plain words stand in for ${glosses.words.map((w) => `${w.word} → ${w.plain}`).join('; ')}.`, cut(glosses.notBuilt.map((n) => `${n.what}: ${n.why}`).join(' '), 300))],
});

// 13. Situations.
sections.push({
  id: 'situations',
  title: 'When Hazbot raises a statement card (1 rule)',
  what: 'The rule that decides when a statement card appears on an Evolution Readiness page.',
  member: 'situations',
  rows: [
    row('R-er-card', 'When a run on the page closes, raise one statement card for a claim of that page that is not yet answered or posed on this visit, claims tied to the question in force first; at most one card per run.', 'curricula/evolution-readiness/situations.ts ER_SITUATION_ROWS (flood\'s R-card, situation S7). A run closes on pause, the model\'s stop, or reset (decision DEC-run-over).'),
    row('R-er-parameters', 'Use flood\'s card parameters unchanged: at most one card and two moves per run, four moves a visit, 20 seconds of quiet before a move, no card while the model runs.', 'ER_SCAFFOLD_DEFAULTS = FLOOD_SCAFFOLD_DEFAULTS (your D3 to D10 for flood). The Lab used one per visit; an Evolution Readiness page has 2 to 7 claims.'),
  ],
});

// 14. Affordances and tours.
const afRows = afford.affordances.map((a) => row(`AF-${a.id}`, `${a.name}: ${a.noTour ? 'no tour' : `tour ${a.options.find((o) => o.id === a.bestGuess)?.what ?? ''}`}`, `${a.kind}; on ${a.pages.length} page(s). ${a.noTour ? cut(a.noTour, 160) : ''} Best guess ${a.bestGuess}. Options: ${a.options.map((o) => `${o.id}: ${o.what}`).join(' / ')}`));
for (const t of afford.pageTours) afRows.push(row(`TOUR-${t.page}`, `Page tour on ${t.page}: ${t.plain}`, `Wordless. Best guess ${t.bestGuess}. Options: ${t.options.map((o) => `${o.id}: ${o.what ?? o.text}`).join(' / ')}`));
for (const g of afford.general) afRows.push(row(g.row, g.question, g.row === 'gen-evo-drafts' ? 'Out of date in one part: since BG44 the page tours also play only with drafts=1 (sims/evolution-readiness/scripts.ts). Approving the tours lets that guard go (decision DEC-drafts-guards).' : 'General question of docs/pedagogy/review/affordance-tours-evo.md.'));
sections.push({
  id: 'affordances',
  title: `Affordance tours (${afford.affordances.length}) and page tours (${afford.pageTours.length})`,
  what: 'Hazbot\'s wordless "look here" tours: it rings and points at a page\'s controls, then at the model. Page tours play when a page opens; affordance tours play when Hazbot shows where a setting is.',
  member: null,
  rows: afRows,
});

// 15. Learning points, misconceptions, knowledge edges, the lesson pages.
const lpRows = lesson.learning_points.map((p) => row(p.id, p.text, `${p.kind}; basis ${p.basis} (the paper could not be saved, BG21).`));
for (const n of mcs.nodes) lpRows.push(row(n.id, n.text, `Pages ${n.pages.map((p) => p.replace(/^lesson:E:/, '')).join(', ')}. ${cut(n.prevalence, 120)}`));
kedges.edges.forEach((e, i) => lpRows.push(row(`KE-E-${String(i + 1).padStart(2, '0')}`, `${e.from} ${e.type} ${e.to}`, cut(e.inferred_from, 160))));
lpRows.push(row('LESSON-pages', `Accept the lesson file's ${Object.keys(lesson.pages).length} page entries (each page's inquiry type and reason, learning points and background).`, 'docs/pedagogy/store/authored/lesson-evolution-readiness.json pages. Teacher-side and pipeline data; no student reads them.'));
sections.push({
  id: 'learning',
  title: `Learning points (${lesson.learning_points.length}), misconceptions (${mcs.nodes.length}) and how they connect (${kedges.edges.length})`,
  what: 'The ideas the statements test, in teacher\'s words. Students never see these. They are marked PROPOSED, so they are listed here for completeness.',
  member: null,
  rows: lpRows,
});

// 16. Decisions.
sections.push({
  id: 'decisions',
  title: 'Decisions the completion notes leave to you',
  what: 'Yes or no. Each one changes what is built or how an approval above is applied.',
  member: null,
  rows: FL.decisions.map((d) => ({ id: d.id, text: d.text, context: d.context, flag: null, recommend: d.recommend, choices: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }] })),
});

// Checks: ids unique; every flags.json key used; suggested wordings meet plan 023's bar (D9) and word list.
const ids = new Set();
for (const s of sections) for (const r of s.rows) { if (ids.has(r.id)) throw new Error(`duplicate row id ${r.id}`); ids.add(r.id); }
for (const k of Object.keys(FL.rows)) if (!ids.has(k)) throw new Error(`flags.json names ${k}, which is no row`);
for (const k of Object.keys(FL.dependsOnRows ?? {})) if (!ids.has(k)) throw new Error(`flags.json dependsOnRows names ${k}, which is no row`);
const BANNED = /\b(species|offspring|extinct|environment|population|trait|predator|prey|evolv\w*|adapt\w*)\b/i;
const problems = [];
for (const s of sections) for (const r of s.rows) {
  if (r.recommend !== 'edit' || !r.suggested || r.id.startsWith('CL-')) continue;
  const m = measure(r.suggested);
  if (m.words > 25 || m.chars > 118) problems.push(`${r.id}: suggested wording is ${m.words} words, ${m.chars} characters`);
  if (BANNED.test(r.suggested)) problems.push(`${r.id}: suggested wording uses a word plan 023 keeps out`);
}
// The statement table's mean readability index with every suggested statement edit applied (bar: at most 4.74).
const stSection = sections.find((s) => s.id === 'statements');
const after = statements.map((s) => stSection.rows.find((r) => r.id === s.id)).map((r) => (r.recommend === 'edit' ? r.suggested : r.text));
const meanAfter = after.reduce((a, t) => a + measure(t).index, 0) / after.length;
const meanBefore = statements.reduce((a, s) => a + measure(s.text).index, 0) / statements.length;
if (Number(meanAfter.toFixed(2)) > 4.74) problems.push(`statement mean index with the suggested edits is ${meanAfter.toFixed(2)} (> 4.74)`);
if (problems.length) { for (const p of problems) console.error(p); process.exit(1); }

const out = `${JSON.stringify({ generated: '2026-12-10', sections }, null, 1)}\n`;
if (process.argv.includes('--check')) {
  if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== out) { console.error('items.json is not what build-items.mjs writes'); process.exit(1); }
  console.log('items.json is what build-items.mjs writes');
} else {
  writeFileSync(OUT, out);
  console.log(`wrote ${path.relative(ROOT, OUT)}`);
}
console.log('section            rows  flagged  edit  reject');
let tr = 0, tf = 0;
for (const s of sections) {
  const f = s.rows.filter((r) => r.flag).length;
  tr += s.rows.length; tf += f;
  console.log(`${s.id.padEnd(18)} ${String(s.rows.length).padStart(4)}  ${String(f).padStart(7)}  ${String(s.rows.filter((r) => r.recommend === 'edit').length).padStart(4)}  ${String(s.rows.filter((r) => r.recommend === 'reject' || r.recommend === 'no').length).padStart(6)}`);
}
console.log(`${'total'.padEnd(18)} ${String(tr).padStart(4)}  ${String(tf).padStart(7)}`);
console.log(`statement mean readability index: ${meanBefore.toFixed(2)} now, ${meanAfter.toFixed(2)} with the suggested edits (bar 4.74)`);
