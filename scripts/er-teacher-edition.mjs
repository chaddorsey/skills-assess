#!/usr/bin/env node
// Plan 028, unit TE: the Evolution Readiness Teacher Edition and page catalogue, generated from the ten
// activity definitions saved in docs/sims/evolution-readiness/inputs/concord-activity-<n>.json (fetched
// anonymously 2026-12-10; docs/completion/028-TE.md). No network.
//   node scripts/er-teacher-edition.mjs           write the files below
//   node scripts/er-teacher-edition.mjs --check   exit 1 if any written file would change
// Writes docs/pedagogy/evolution-readiness/TEACHER-EDITION.md, PAGES.md and docs/sims/evolution-readiness/REAL-PAGES.json
// (one row per real page: activity, page, title, the incarnation it embeds, its questions). Same format as
// scripts/pedagogy-te.mjs writes for flood; kept separate so docs/pedagogy/store/te-items.json (three modules,
// read by scripts/pedagogy-check.mjs and scripts/pedagogy-lesson.mjs) is unchanged.
// Output depends only on the JSON, so two runs give identical bytes.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';
import { htmlText } from './pedagogy-te.mjs';
import { incarnationIds, incarnationOf } from './er-curriculum-reconcile.mjs';

// The order of the computer activities in "Evolution Curriculum & Lesson Plans" (Google Doc
// 11uFg_r6DIg8Ig2VDkS1Qt3eL_OAERzuWhepnRb015RE, rows 3-15 of its table; hands-on rows omitted).
export const ACTIVITIES = [8221, 8222, 8228, 8234, 8248, 8249, 8250, 8254, 8255, 8256];
const INPUTS = 'docs/sims/evolution-readiness/inputs';
const QW_FIELDS = ['correctExplanation', 'distractorsExplanation', 'exemplar', 'teacherTip', 'teacherTipImageOverlay'];
const nl = (s) => String(s ?? '').replace(/\r\n?/g, '\n');
const quote = (s) => (s === '' ? '> (empty)' : s.split('\n').map((l) => (l ? `> ${l}` : '>')).join('\n'));
const one = (s, n = 160) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '…' : t; };
const parse = (s) => { if (s == null || s === '') return null; try { return JSON.parse(s); } catch { return null; } };

export function walk(root = ROOT) {
  const ids = incarnationIds(root);
  const pages = []; const te = [];
  ACTIVITIES.forEach((n, ai) => {
    const a = JSON.parse(readFileSync(path.join(root, INPUTS, `concord-activity-${n}.json`), 'utf8'));
    a.pages.forEach((p, pi) => {
      const items = [];
      for (const sec of p.sections || []) for (const e of sec.embeddables || []) items.push({ e, sectionHidden: !!sec.is_hidden });
      const models = items.filter(({ e }) => e.type === 'MwInteractive').map(({ e }) => incarnationOf(e.url, ids)).filter(Boolean);
      pages.push({ pid: `a${ai + 1}p${pi + 1}`, ref: `A${ai + 1}P${pi + 1}`, id: p.id, title: nl(p.name), hidden: !!p.is_hidden,
        activity: { n: ai + 1, id: a.id, name: nl(a.name) }, items, models });
    });
  });
  for (const pg of pages) {
    const byRef = new Map(pg.items.map(({ e }) => [e.ref_id, e]));
    for (const { e, sectionHidden } of pg.items) {
      if (!e.plugin || e.plugin.approved_script_label !== 'teacherEditionTips') continue;
      const ad = parse(e.plugin.author_data); const component = e.plugin.component_label;
      const base = { id: `te:E:${String(e.ref_id).split('-')[0]}`, page: pg.pid, page_ref: pg.ref, page_title: pg.title,
        sim_page: pg.models.length > 0, hidden: !!(e.is_hidden || sectionHidden || pg.hidden), ref_id: e.ref_id, component };
      if (component === 'windowShade') {
        const ws = ad?.windowShade || {};
        te.push({ ...base, kind: 'windowShade', tip_type: ws.windowShadeType ?? null, fields: { content: nl(ws.content ?? '') }, media: ws.mediaURL ? nl(ws.mediaURL) : null });
      } else if (component === 'questionWrapper') {
        const qw = ad?.questionWrapper || {}; const target = e.embeddable_ref_id ? byRef.get(e.embeddable_ref_id) : null;
        const fields = {}; for (const f of QW_FIELDS) fields[f] = nl(qw[f] ?? '');
        te.push({ ...base, kind: 'questionWrapper', fields, attached_to: target ? target.ref_id : null, question: target ? questionOf(target) : null });
      } else te.push({ ...base, kind: component || 'unknown', fields: {} });
    }
  }
  return { pages, te };
}

function questionOf(e) {
  if (e.type === 'MwInteractive') return { type: 'model embed', prompt: one(nl(e.name || '') + ' ' + nl(e.url || ''), 200) };
  const st = parse(e.authored_state) || {};
  return { type: e.library_interactive?.data?.name || e.type, prompt: htmlText(st.prompt || st.text || '') };
}

function itemLines(e) {
  const hid = e.is_hidden ? ' **[hidden]**' : '';
  if (e.type === 'Embeddable::Xhtml') return [`- Text${e.name ? ` "${nl(e.name)}"` : ''} (\`${e.ref_id}\`)${hid}:`, '', quote(htmlText(e.content || '')), ''];
  if (e.type === 'MwInteractive') return [`- Embed "${nl(e.name || '')}" (\`${e.ref_id}\`)${hid}, URL: \`${nl(e.url || '')}\``, ''];
  if (e.type === 'ManagedInteractive') {
    const st = parse(e.authored_state) || {}; const lib = e.library_interactive?.data?.name || 'unknown';
    const out = [`- ${lib} (\`${e.ref_id}\`)${hid}:`, '', quote(htmlText(st.prompt || st.text || ''))];
    if (st.url) out.push('>', `> Image: \`${st.url}\``);
    if (st.caption) out.push('>', `> Caption: ${htmlText(st.caption)}`);
    if (st.credit) out.push('>', `> Credit: ${htmlText(st.credit)}`);
    if (st.drawingPrompt) out.push('>', `> Drawing prompt: ${htmlText(st.drawingPrompt)}`);
    if (st.backgroundImageUrl) out.push('>', `> Background image: \`${st.backgroundImageUrl}\``);
    if (Array.isArray(st.choices)) for (const c of st.choices) out.push('>', `> - ${c.correct ? '**[correct]** ' : ''}${htmlText(c.content || '')}`);
    if (st.multipleAnswers) out.push('>', '> (select all that apply)');
    if (st.hint) out.push('>', `> Hint: ${htmlText(st.hint)}`);
    out.push('');
    return out;
  }
  return [`- ${e.type} (\`${e.ref_id}\`)${hid}`, ''];
}

const HEAD = (what) => [`Generated by \`node scripts/er-teacher-edition.mjs\` from the ten activity definitions`,
  `\`docs/sims/evolution-readiness/inputs/concord-activity-{${ACTIVITIES.join(',')}}.json\` (plan 028, unit TE). Do not edit by hand.`,
  `Activity order is the order of "Evolution Curriculum & Lesson Plans" (computer activities only). ${what}`,
  'Page ids `a<n>p<m>` here are REAL positions (activity n of the ten, page m) and are NOT the ids of',
  '`docs/sims/evolution-readiness/curriculum-provisional.json`; the mapping is in `docs/completion/028-TE.md`.', ''];

function pagesMd(w) {
  const out = ['# Page catalogue — Evolution Readiness (the ten computer activities, real)', '',
    ...HEAD('Every page and student-facing item; text verbatim with tags removed. "MODEL <id>" marks a page embedding that incarnation. Teacher Edition items by id only (text in `TEACHER-EDITION.md`).')];
  let act = 0;
  for (const pg of w.pages) {
    if (pg.activity.n !== act) { act = pg.activity.n; out.push(`## Activity ${act} — ${pg.activity.name} (activity id ${pg.activity.id})`, ''); }
    out.push(`### ${pg.ref} — ${pg.title}${pg.models.map((m) => ` — MODEL ${m}`).join('')}${pg.hidden ? ' **[hidden page]**' : ''}`, '', `Page id ${pg.id}; \`${pg.pid}\`.`, '');
    for (const { e, sectionHidden } of pg.items) {
      if (e.plugin) { out.push(`- Teacher Edition item \`te:E:${String(e.ref_id).split('-')[0]}\` (${e.plugin.component_label})${e.is_hidden || sectionHidden ? ' **[hidden]**' : ''}`, ''); continue; }
      const lines = itemLines(e); if (sectionHidden) lines[0] += ' **[in a hidden section]**'; out.push(...lines);
    }
  }
  return out.join('\n') + '\n';
}

function teMd(w) {
  const te = w.te; const ws = te.filter((t) => t.kind === 'windowShade'); const qw = te.filter((t) => t.kind === 'questionWrapper');
  const byType = {}; for (const t of ws) byType[t.tip_type ?? 'untyped'] = (byType[t.tip_type ?? 'untyped'] || 0) + 1;
  const empty = qw.filter((t) => Object.values(t.fields).every((v) => v === ''));
  const out = ['# Teacher Edition — Evolution Readiness (the ten computer activities, real)', '',
    ...HEAD('Every `teacherEditionTips` item in page order: window shades with their type, question wrappers with all five fields and the question each is attached to. Text verbatim (Markdown as authored). Item ids `te:E:<plugin ref id>`.'),
    '## Counts', '',
    `- Items: ${te.length}. Question wrappers: ${qw.length} (${qw.filter((t) => !t.attached_to).length} unattached; ${empty.length} with every field empty). Window shades: ${ws.length} (${Object.entries(byType).sort().map(([k, v]) => `${k} ${v}`).join(', ')}).`,
    `- Hidden: ${te.filter((t) => t.hidden).length}. On model pages: ${te.filter((t) => t.sim_page).length}.`, ''];
  let page = null;
  for (const t of te) {
    if (t.page !== page) { page = t.page; out.push(`## ${t.page_ref} — ${t.page_title}${t.sim_page ? ' — MODEL' : ''}`, ''); }
    const flags = t.hidden ? ' **[hidden]**' : '';
    if (t.kind === 'windowShade') { out.push(`### \`${t.id}\` — window shade, ${t.tip_type ?? 'untyped'}${flags}`, '', quote(t.fields.content), ''); if (t.media) out.push(`Media: \`${t.media}\``, ''); }
    else if (t.kind === 'questionWrapper') {
      out.push(`### \`${t.id}\` — question wrapper${flags}`, '', t.attached_to ? `attached to \`${t.attached_to}\` (${t.question.type}): "${one(t.question.prompt)}"` : '**unattached**', '');
      for (const f of QW_FIELDS) if (t.fields[f] !== '') out.push(`**${f}**`, '', quote(t.fields[f]), '');
      if (Object.values(t.fields).every((v) => v === '')) out.push('(every field empty)', '');
    } else out.push(`### \`${t.id}\` — ${t.kind}${flags}`, '');
  }
  return out.join('\n') + '\n';
}

function pagesJson(w) {
  const rows = w.pages.map((pg) => ({ pid: pg.pid, activity: pg.activity.n, activity_id: pg.activity.id, activity_name: pg.activity.name, page_id: pg.id, title: pg.title, models: pg.models,
    questions: pg.items.filter(({ e }) => e.type === 'ManagedInteractive').map(({ e }) => { const st = parse(e.authored_state) || {};
      return { ref: e.ref_id, type: e.library_interactive?.data?.name || 'unknown', prompt: htmlText(st.prompt || ''), choices: Array.isArray(st.choices) ? st.choices.map((c) => ({ text: htmlText(c.content || ''), correct: !!c.correct })) : undefined }; }) }));
  return JSON.stringify({ _about: 'Plan 028 TE: every page of the ten real Evolution Readiness computer activities, generated by scripts/er-teacher-edition.mjs. Real positions, not provisional ids.', pages: rows }, null, 1) + '\n';
}

export function generate(root = ROOT) {
  const w = walk(root);
  return { 'docs/pedagogy/evolution-readiness/TEACHER-EDITION.md': teMd(w), 'docs/pedagogy/evolution-readiness/PAGES.md': pagesMd(w), 'docs/sims/evolution-readiness/REAL-PAGES.json': pagesJson(w) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let changed = 0;
  for (const [f, text] of Object.entries(generate())) {
    const p = path.join(ROOT, f); const same = existsSync(p) && readFileSync(p, 'utf8') === text;
    if (process.argv.includes('--check')) { if (!same) { console.error(`would change: ${f}`); changed++; } continue; }
    mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, text); console.log(`${same ? 'unchanged' : 'wrote'} ${f} (${text.length} chars)`);
  }
  if (changed) process.exit(1);
}
