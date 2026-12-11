#!/usr/bin/env node
// Plan 023, unit EC11: builds the owner's page, docs/completion/023-review/index.html, from the stores.
//
//   node docs/completion/023-review/build.mjs            writes index.html
//   node docs/completion/023-review/build.mjs --check    exits 1 if index.html is not what this writes
//
// One self-contained page (no external resource): PROVISIONAL at the top; the page-and-investigation table; every
// statement with its node, pages, the agent reviewer's marks and a blank decision; the four questions; the triads;
// the flagged claims of BG9; plan section 5's best guesses with what each changes; one review URL per curriculum page
// with its switches and drafts=1; the questions of 023-PLANNING.md. Nothing here is approved by the owner: every
// decision cell is blank. scripts/er-review-page.test.mjs checks the page.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const OUT = path.join(HERE, 'index.html');
const A = 'docs/pedagogy/store/authored';
const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const json = (f) => JSON.parse(read(f));
const has = (f) => existsSync(path.join(ROOT, f));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const md = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

// The switches a review URL carries (plan 023 D15, BG10: no defaults profile; the URL carries them). `switches.json`
// beside this file holds the list unit EC9's note gives for an activity page and for an open page.
const SW = json('docs/completion/023-review/switches.json');
export const reviewUrl = (page, open) => `/?sim=evolution-readiness&page=${page}&${(open ? SW.open : SW.activity).join('&')}&drafts=1`;

export function build() {
  const cur = json('docs/sims/evolution-readiness/curriculum-provisional.json');
  const statements = json(`${A}/statements-evo.json`).statements;
  const proposed = json('docs/pedagogy/store/proposed-statements-evo.json');
  const questions = json(`${A}/questions-evo.json`);
  const claims = json(`${A}/claims-evo.json`);
  const triads = has(`${A}/triads-evo.json`) ? json(`${A}/triads-evo.json`) : { triads: [] };
  const mcs = json(`${A}/misconceptions-evo.json`).nodes;
  const lesson = json(`${A}/lesson-evolution-readiness.json`).learning_points;
  const plan = read('docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md');
  const planning = read('docs/completion/023-PLANNING.md');
  const actTitle = Object.fromEntries(cur.activities.map((a) => [a.number, a.title]));
  const invTitle = Object.fromEntries(cur.investigations.map((i) => [i.id, i.title]));
  // Plan 028 SQ: the questions are keyed by real activity (a1 … a10), so a question row names its activity's title.
  const reviewOf = Object.fromEntries(proposed.rows.map((r) => [r.id, r]));
  const claimOf = Object.fromEntries((claims.claims ?? []).map((c) => [c.id, c]));
  const aboutOf = Object.fromEntries((claims.about ?? []).map((c) => [c.id, c]));
  const textOf = Object.fromEntries(statements.map((s) => [s.id, s.text]));
  const nodeText = Object.fromEntries([...mcs.map((n) => [n.id, n.text]), ...lesson.map((p) => [`K-${p.id}`, p.text])]);
  const pagesOf = (s) => s.pages.map((p) => p.replace(/^lesson:E:/, ''));
  const tableRows = (text, from, firstCell) => {
    const start = text.indexOf(from);
    const lines = text.slice(start).split('\n');
    const out = [];
    let inTable = false;
    for (const l of lines) {
      if (l.startsWith('|')) { inTable = true; if (firstCell.test(l)) out.push(l.split('|').slice(1, -1).map((c) => c.trim())); }
      else if (inTable) break;
    }
    return out;
  };
  const guesses = tableRows(plan, '## 5. Best guesses', /^\| BG\d+ \|/);
  const ownerQs = tableRows(planning, '## 8. Questions for the owner', /^\| \d+ \|/);

  const h = [];
  h.push(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Evolution Readiness curriculum — for the owner's review (PROVISIONAL, PROPOSED)</title>
<style>
body { font: 15px/1.45 system-ui, sans-serif; margin: 2rem auto; max-width: 1100px; padding: 0 1rem; color: #1c1c1c; }
h1 { font-size: 1.6rem; } h2 { margin-top: 2.2rem; border-bottom: 2px solid #ccc; padding-bottom: .2rem; } h3 { margin-top: 1.4rem; }
table { border-collapse: collapse; width: 100%; margin: .6rem 0 1rem; } th, td { border: 1px solid #bbb; padding: .3rem .45rem; vertical-align: top; text-align: left; }
th { background: #eee; } code { background: #f2f2f2; padding: 0 .2rem; font-size: .92em; } .banner { background: #fff3c4; border: 2px solid #c08700; padding: .8rem 1rem; }
.mc { background: #fbeeee; } .decision { min-width: 9rem; height: 1.6rem; } .small { font-size: .88em; color: #444; } .flag { background: #ffe9c9; }
.url { font-family: ui-monospace, monospace; font-size: .85em; word-break: break-all; }
</style>
</head>
<body>
<h1>Evolution Readiness curriculum — for the owner's review</h1>
<div class="banner">
<p><b>PROVISIONAL.</b> ${esc(cur.note ?? 'No Concord export of the curriculum is on this machine; the sequence is a reconstruction.')}</p>
<p><b>PROPOSED, NOT APPROVED.</b> Every statement, question, claim record, triad, wording row and context deck below was drafted by agents under plan 023
(<code>docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md</code>). An independent agent reviewed the statements; that review is a quality step, not an approval.
Nothing is shown to a student without <code>drafts=1</code> in the URL. Every decision cell on this page is blank: it is yours.</p>
<p class="small">Generated by <code>docs/completion/023-review/build.mjs</code>. The sheets you would fill in: <code>docs/pedagogy/review/evo-statements.md</code>, <code>docs/pedagogy/review/central-questions-evo.md</code>, and the claim, reveal, dependency, gap and triad sheets beside them.</p>
</div>`);

  h.push('<h2 id="pages">1. Pages and investigations (the reconstruction)</h2>');
  h.push('<p>Ten activities from Horwitz et al. (2013), 21 pages, combined into four investigations and open exploration. Page ids follow the source activity (<code>a&lt;activity&gt;p&lt;ordinal&gt;</code>); the ordinal is the model\'s position in the upstream index, not a real page number. To replace the reconstruction, put the export in <code>docs/sims/evolution-readiness/inputs/</code> and run <code>node scripts/er-curriculum-reconcile.mjs</code>.</p>');
  h.push('<table><tr><th>Page</th><th>Model (incarnation)</th><th>Source activity</th><th>Investigation</th><th>Confidence</th><th>Statements</th></tr>');
  for (const p of cur.pages) {
    const n = statements.filter((s) => pagesOf(s).includes(p.id)).length;
    h.push(`<tr><td><code>${esc(p.id)}</code></td><td><code>${esc(p.incarnation)}</code></td><td>${esc(p.activity)} ${esc(actTitle[p.activity])}</td><td>${esc(p.investigation)} — ${esc(invTitle[p.investigation])}</td><td>${esc(p.confidence)}</td><td>${n}</td></tr>`);
  }
  h.push('</table>');

  h.push('<h2 id="questions">2. The four central questions (PROPOSED)</h2>');
  h.push('<table><tr><th>Id</th><th>Investigation</th><th>Question</th><th>Pages</th><th>Agent review (7 marks)</th><th>Your decision</th></tr>');
  const qReview = has('docs/pedagogy/review/evo-statements-agent-review.md') ? read('docs/pedagogy/review/evo-statements-agent-review.md') : '';
  for (const q of questions.questions) {
    const line = qReview.split('\n').filter((l) => l.startsWith(`| ${q.id} `)).pop() ?? '';
    const marks = (line.match(/\b(pass|fail)\b/g) ?? []).slice(0, 7).join(' ');
    h.push(`<tr><td><code>${esc(q.id)}</code></td><td>${esc(q.activity)} — ${esc(invTitle[q.activity] ?? actTitle[Number(q.activity.slice(1))] ?? actTitle[q.activity] ?? '')}</td><td>${esc(q.text)}</td><td>${q.pages.map((p) => `<code>${esc(p)}</code>`).join(' ')}</td><td class="small">${esc(marks)}</td><td class="decision"></td></tr>`);
  }
  h.push(`</table><p>Open exploration: pages ${questions.open.pages.map((p) => `<code>${esc(p)}</code>`).join(', ')}; the student writes a question (the default) or chooses one of the four.</p>`);

  h.push(`<h2 id="statements">3. The statements (${statements.length}, PROPOSED)</h2>`);
  h.push('<p>Rows on a pink ground are misconception statements: false in the model, posed like any other; a student is never shown which is which. The seven marks are the agent reviewer\'s (rubric: plan 023, unit EC4); "settled by" is its note on what in the model makes the statement true or false.</p>');
  for (const inv of cur.investigations) {
    const mine = statements.filter((s) => { const first = cur.pages.find((p) => p.id === pagesOf(s)[0]); return first && first.investigation === inv.id; });
    h.push(`<h3>${esc(inv.id)} — ${esc(inv.title)} (statements whose first page is here)</h3>`);
    h.push('<table><tr><th>Id</th><th>Statement</th><th>Node</th><th>Pages</th><th>In the model</th><th>Agent marks 1–7</th><th>Your decision</th></tr>');
    for (const s of mine) {
      const r = reviewOf[s.id];
      const c = claimOf[s.id];
      const node = s.knowledge ?? s.misconception;
      const truth = c ? String(c.trueInModel) + ((c.flags ?? []).length ? ` <span class="flag">${esc(c.flags.join(', '))}</span>` : '') : aboutOf[s.id] ? `about: ${esc(aboutOf[s.id].about)}` : '';
      const marks = r ? Object.values(r.review.marks).join(' ') : 'not reviewed';
      h.push(`<tr${s.misconception ? ' class="mc"' : ''}><td><code>${esc(s.id)}</code></td><td>${esc(s.text)}</td><td><code>${esc(node)}</code><div class="small">${esc(nodeText[node] ?? '')}</div></td><td>${pagesOf(s).map((p) => `<code>${esc(p)}</code>`).join(' ')}</td><td>${truth}</td><td class="small">${esc(marks)}<div>${esc((r?.review.settled_by ?? '').slice(0, 260))}</div></td><td class="decision"></td></tr>`);
    }
    h.push('</table>');
  }
  if ((proposed.dropped ?? []).length) {
    h.push('<h3>Dropped during the agent review</h3><ul>');
    for (const d of proposed.dropped) h.push(`<li><code>${esc(d.id)}</code> ${esc(d.original ?? d.text ?? '')} — ${esc(d.reason ?? '')}</li>`);
    h.push('</ul>');
  }

  h.push(`<h2 id="triads">4. The family's triads (${triads.triads.length}, PROPOSED)</h2>`);
  h.push('<p>Each triad sets a target claim against a rival, with a companion. Sign wordings are listed where a sign does not use the statement\'s own words.</p>');
  const signFor = Object.fromEntries((triads.signWordings ?? []).map((w) => [w.for, w.words]));
  const propText = Object.fromEntries((triads.proposals ?? []).map((w) => [w.id, w.words]));
  h.push('<table><tr><th>Triad</th><th>Learning point</th><th>Positions (stance — statement)</th><th>Your decision</th></tr>');
  for (const t of triads.triads) {
    const pos = (t.positions ?? []).map((p) => {
      const id = p.statement ?? p.proposal ?? '';
      const words = signFor[id];
      const text = textOf[id] ?? (propText[id] ? `${propText[id]} (a proposal: in no statement table; the poser refuses it until you enter it)` : '');
      return `<div><b>${esc(p.stance)}</b> — <code>${esc(id)}</code> ${esc(text)}${words ? `<div class="small">on a sign: ${esc(words)}</div>` : ''}</div>`;
    }).join('');
    h.push(`<tr><td><code>${esc(t.id)}</code></td><td><code>${esc(t.learningPoint ?? '')}</code></td><td>${pos}</td><td class="decision"></td></tr>`);
  }
  h.push('</table>');
  if (Array.isArray(triads.noTriad) ? triads.noTriad.length : triads.noTriad && Object.keys(triads.noTriad).length) {
    const list = Array.isArray(triads.noTriad) ? triads.noTriad : Object.entries(triads.noTriad).map(([id, v]) => ({ id, ...(typeof v === 'string' ? { reason: v } : v) }));
    h.push('<h3>Claims with no triad, and why</h3><ul>');
    for (const n of list) h.push(`<li><code>${esc(n.id ?? n.statement ?? '')}</code> ${esc(n.reason ?? '')}</li>`);
    h.push('</ul>');
  }

  h.push('<h2 id="flags">5. Claims that rest on a mechanism the model fakes (BG9)</h2>');
  h.push('<p>These claims are settled "in the model", as the repo\'s rule says, but the model produces the result by a shortcut (a coin flip, a silent top-up, an immortal animal). Each is flagged <code>model-mechanism-differs</code> in <code>claims-evo.json</code>. Keep, re-word or drop: your call.</p>');
  h.push('<table><tr><th>Id</th><th>Statement</th><th>True in the model</th><th>What the model really does</th><th>Your decision</th></tr>');
  for (const c of (claims.claims ?? []).filter((x) => (x.flags ?? []).includes('model-mechanism-differs'))) {
    h.push(`<tr class="flag"><td><code>${esc(c.id)}</code></td><td>${esc(textOf[c.id])}</td><td>${esc(c.trueInModel)}</td><td class="small">${esc((c.relation?.notes ?? []).join(' '))}</td><td class="decision"></td></tr>`);
  }
  h.push('</table>');

  h.push('<h2 id="urls">6. One review URL per curriculum page</h2>');
  h.push(`<p>No defaults profile exists for Evolution Readiness (plan 023 D15), so each URL carries its switches and <code>drafts=1</code>. Start this worktree's dev server (<code>cd apps/activity &amp;&amp; PORT=5391 npx vite</code>) and open <code>http://localhost:5391</code> followed by the path below. ${esc(SW.note ?? '')}</p>`);
  h.push('<table><tr><th>Page</th><th>Model</th><th>URL path</th></tr>');
  for (const p of cur.pages) h.push(`<tr><td><code>${esc(p.id)}</code></td><td><code>${esc(p.incarnation)}</code></td><td class="url">${esc(reviewUrl(p.id, p.investigation === 'open'))}</td></tr>`);
  h.push('</table>');

  h.push(`<h2 id="guesses">7. Best guesses the work proceeded on (${guesses.length}; plan 023 section 5)</h2>`);
  h.push('<p>Write an answer anywhere and the next session applies "What changes".</p>');
  h.push('<table><tr><th>#</th><th>Guess</th><th>Why</th><th>Evidence</th><th>What changes if overruled</th><th>Your answer</th></tr>');
  for (const g of guesses) h.push(`<tr><td>${md(g[0])}</td><td>${md(g[1])}</td><td>${md(g[2])}</td><td class="small">${md(g[3])}</td><td>${md(g[4])}</td><td class="decision"></td></tr>`);
  h.push('</table>');

  h.push('<h2 id="owner-questions">8. Questions for you (from <code>docs/completion/023-PLANNING.md</code>; none blocked the work)</h2>');
  h.push('<table><tr><th>#</th><th>Question</th><th>The work proceeded on</th><th>Your answer</th></tr>');
  for (const q of ownerQs) h.push(`<tr><td>${md(q[0])}</td><td>${md(q[1])}</td><td>${md(q[2])}</td><td class="decision"></td></tr>`);
  h.push('</table>');
  h.push('</body>\n</html>\n');
  return h.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const html = build();
  if (process.argv.includes('--check')) {
    if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== html) { console.error('023-review/index.html is not what build.mjs writes'); process.exit(1); }
    console.log('023-review/index.html is what build.mjs writes');
  } else { writeFileSync(OUT, html); console.log(`wrote ${path.relative(ROOT, OUT)}`); }
}
