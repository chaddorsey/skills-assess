#!/usr/bin/env node
// P1 (plan 2026-12-01-006): the Teacher Edition, complete, and the page
// catalogue, generated from the sequence JSON already on disk. No network.
//   node scripts/pedagogy-te.mjs           write the files below
//   node scripts/pedagogy-te.mjs --check   exit 1 if any written file would change
// Writes, for flood and Connected Bio:
//   docs/pedagogy/<module>/TEACHER-EDITION.md   every Teacher Edition item, verbatim
//   docs/pedagogy/<module>/PAGES.md             every page's student-facing items
// and, for all three modules (wildfire from sequence 830, for P6's coverage):
//   docs/pedagogy/store/te-items.json
// Output depends only on the JSON, so two runs give identical bytes.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { ROOT, PED, STORE, decodeEntities } from './pedagogy/lib.mjs';

export const SEQS = {
  'wildfire-model': { abbr: 'W', file: 'docs/inputs/concord-sequence-830.json', seq: 830 },
  'flooding-model': { abbr: 'F', file: 'docs/sims/flooding-model/inputs/concord-sequence-678.json', seq: 678 },
  'connected-bio-spaces': { abbr: 'C', file: 'docs/sims/connected-bio-spaces/inputs/concord-sequence-573.json', seq: 573 },
};
// Wildfire's TEACHER-EDITION.md was added in P6 as the same-format worklist; its catalogue of
// record stays docs/research/pedagogy/4-activity-sequence.md.
const WRITE_MD = ['wildfire-model', 'flooding-model', 'connected-bio-spaces'];
const SIM_HOST = { 'wildfire-model': 'wildfire.', 'flooding-model': 'flood.', 'connected-bio-spaces': 'connected-bio-spaces.' };
const C = 'concord' + '.org';

const nl = (s) => String(s ?? '').replace(/\r\n?/g, '\n');
// HTML to plain text: links as `text [url]`, block ends as newlines, tags dropped.
export function htmlText(html) {
  let s = nl(html);
  s = s.replace(/<a\b[^>]*href\s*=\s*"([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (m, u, t) => `${t} [${u}]`);
  s = s.replace(/<img\b[^>]*src\s*=\s*"([^"]*)"[^>]*>/gi, (m, u) => `[image ${u}]`);
  s = s.replace(/<(br|\/p|\/li|\/h\d|\/div|\/tr)\s*\/?>/gi, '\n').replace(/<li\b[^>]*>/gi, '- ');
  s = s.replace(/<[^>]+>/g, '');
  s = decodeEntities(s).replace(/\u00a0/g, ' ');
  return s.split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
const quote = (s) => (s === '' ? '> (empty)' : s.split('\n').map((l) => (l ? `> ${l}` : '>')).join('\n'));
const one = (s, n = 160) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '…' : t; };

const parse = (s) => { if (s == null || s === '') return null; try { return JSON.parse(s); } catch { return null; } };
const QW_FIELDS = ['correctExplanation', 'distractorsExplanation', 'exemplar', 'teacherTip', 'teacherTipImageOverlay'];

// Walk a sequence into pages and items, in the Activity Player's order.
export function walk(moduleKey) {
  const { file, abbr } = SEQS[moduleKey];
  const seq = JSON.parse(readFileSync(path.join(ROOT, file), 'utf8'));
  const pages = [];
  seq.activities.forEach((a, ai) => a.pages.forEach((p, pi) => {
    const pid = `a${ai + 1}p${pi + 1}`;
    const items = [];
    for (const [si, sec] of (p.sections || []).entries()) for (const e of sec.embeddables || []) {
      items.push({ e, sectionHidden: !!sec.is_hidden, section: si + 1 });
    }
    const sim = items.some(({ e }) => e.type === 'MwInteractive' && String(e.url || '').includes(SIM_HOST[moduleKey] + C));
    pages.push({ pid, ref: `A${ai + 1}P${pi + 1}`, id: p.id, title: nl(p.name), hidden: !!p.is_hidden, completion: !!p.is_completion,
      activity: { n: ai + 1, id: a.id, name: nl(a.name) }, items, sim });
  }));
  // Teacher Edition items, bound to their targets.
  const te = [];
  for (const pg of pages) {
    const byRef = new Map(pg.items.map(({ e }) => [e.ref_id, e]));
    for (const { e, sectionHidden } of pg.items) {
      if (!e.plugin || e.plugin.approved_script_label !== 'teacherEditionTips') continue;
      const ad = parse(e.plugin.author_data);
      const component = e.plugin.component_label;
      const id = `te:${abbr}:${String(e.ref_id).split('-')[0]}`;
      const base = { id, module: moduleKey, page: pg.pid, page_ref: pg.ref, page_title: pg.title, sim_page: pg.sim,
        hidden: !!(e.is_hidden || sectionHidden || pg.hidden), ref_id: e.ref_id, component };
      if (component === 'windowShade') {
        const ws = ad?.windowShade || {};
        te.push({ ...base, kind: 'windowShade', tip_type: ws.windowShadeType ?? null, fields: { content: nl(ws.content ?? '') },
          media: ws.mediaURL ? nl(ws.mediaURL) : null, author_data_null: ad == null });
      } else if (component === 'questionWrapper') {
        const qw = ad?.questionWrapper || {};
        const target = e.embeddable_ref_id ? byRef.get(e.embeddable_ref_id) : null;
        const fields = {}; for (const f of QW_FIELDS) fields[f] = nl(qw[f] ?? '');
        te.push({ ...base, kind: 'questionWrapper', tip_type: null, fields, author_data_null: ad == null,
          attached_to: target ? target.ref_id : null, attached_ref_declared: e.embeddable_ref_id ?? null,
          question: target ? questionOf(target) : null });
      } else {
        te.push({ ...base, kind: component || 'unknown', tip_type: null, fields: {}, author_data_null: ad == null });
      }
    }
  }
  return { seq, pages, te };
}

export function questionOf(e) {
  if (e.type === 'MwInteractive') return { type: 'simulation or model embed', prompt: one(nl(e.name || '') + ' ' + nl(e.url || ''), 200), hidden: !!e.is_hidden };
  if (e.type !== 'ManagedInteractive') return { type: e.type, prompt: '', hidden: !!e.is_hidden };
  const st = parse(e.authored_state) || {};
  const lib = e.library_interactive?.data?.name || 'unknown';
  return { type: lib, prompt: htmlText(st.prompt || st.text || ''), hidden: !!e.is_hidden };
}

function itemLines(e) {
  const hid = e.is_hidden ? ' **[hidden]**' : '';
  if (e.type === 'Embeddable::Xhtml') {
    const t = htmlText(e.content || '');
    return [`- Text${e.name ? ` "${nl(e.name)}"` : ''} (\`${e.ref_id}\`)${hid}:`, '', quote(t), ''];
  }
  if (e.type === 'MwInteractive') {
    return [`- Embed "${nl(e.name || '')}" (\`${e.ref_id}\`)${hid}, URL: \`${nl(e.url || '').replace(/\n/g, '\\n')}\``, ''];
  }
  if (e.type === 'ManagedInteractive') {
    const st = parse(e.authored_state) || {};
    const lib = e.library_interactive?.data?.name || 'unknown';
    const out = [`- ${lib} (\`${e.ref_id}\`)${hid}${e.question_gating && e.question_gating !== 'none' ? `, gating \`${e.question_gating}\`` : ''}:`, ''];
    const prompt = htmlText(st.prompt || st.text || '');
    out.push(quote(prompt));
    if (Array.isArray(st.choices)) for (const c of st.choices) out.push(`>`, `> - ${c.correct ? '**[correct]** ' : ''}${htmlText(c.content || '')}`);
    if (st.multipleAnswers) out.push('>', '> (select all that apply)');
    if (st.hint) out.push('>', `> Hint: ${htmlText(st.hint)}`);
    if (st.required) out.push('>', '> (required)');
    out.push('');
    return out;
  }
  if (e.plugin) return [`- Teacher Edition item \`te:${'?'}\``, ''];
  return [`- ${e.type} (\`${e.ref_id}\`)${hid}`, ''];
}

function pagesMd(moduleKey, w) {
  const { abbr } = SEQS[moduleKey];
  const out = [`# Page catalogue — ${nl(w.seq.title)} (sequence ${SEQS[moduleKey].seq})`, '',
    `Generated by \`node scripts/pedagogy-te.mjs\` from \`${SEQS[moduleKey].file}\` (plan 006, unit P1). Do not edit by hand.`,
    'Every page and every student-facing item, in the Activity Player\'s order. Text is copied verbatim with HTML tags removed,',
    'entities decoded, line endings normalised to `\\n`, and links rendered as `text [url]`. Teacher Edition items are listed by id',
    'only; their text is in `TEACHER-EDITION.md`. Page ids (`a<n>p<m>`) are activity and page position, as in',
    '`packages/contracts/src/sims/`. "SIM" marks a page that embeds this module\'s simulation.', ''];
  let act = 0;
  for (const pg of w.pages) {
    if (pg.activity.n !== act) { act = pg.activity.n; out.push(`## Activity ${act} — ${pg.activity.name} (activity id ${pg.activity.id})`, ''); }
    out.push(`### ${pg.ref} — ${pg.title}${pg.sim ? ' — SIM' : ''}${pg.hidden ? ' **[hidden page]**' : ''}${pg.completion ? ' (completion page)' : ''}`, '', `Page id ${pg.id}; \`${pg.pid}\`.`, '');
    for (const { e, sectionHidden } of pg.items) {
      if (e.plugin) { out.push(`- Teacher Edition item \`te:${abbr}:${String(e.ref_id).split('-')[0]}\` (${e.plugin.component_label})${e.is_hidden || sectionHidden ? ' **[hidden]**' : ''}`, ''); continue; }
      const lines = itemLines(e);
      if (sectionHidden) lines[0] += ' **[in a hidden section]**';
      out.push(...lines);
    }
  }
  return out.join('\n') + '\n';
}

function teMd(moduleKey, w) {
  const te = w.te;
  const ws = te.filter((t) => t.kind === 'windowShade'), qw = te.filter((t) => t.kind === 'questionWrapper');
  const byType = {}; for (const t of ws) byType[t.tip_type ?? 'untyped'] = (byType[t.tip_type ?? 'untyped'] || 0) + 1;
  const unattached = qw.filter((t) => !t.attached_to), empty = qw.filter((t) => Object.values(t.fields).every((v) => v === ''));
  const out = [`# Teacher Edition — ${nl(w.seq.title)} (sequence ${SEQS[moduleKey].seq})`, '',
    `Generated by \`node scripts/pedagogy-te.mjs\` from \`${SEQS[moduleKey].file}\` (plan 006, unit P1). Do not edit by hand;`,
    'rerun the script, which writes identical bytes when the JSON is unchanged.', '',
    'Every item of the `teacherEditionTips` plugin, in page order: window-shade tips with their type, and question wrappers',
    'with all five fields and the question each is attached to (by `embeddable_ref_id`). Text is verbatim from the JSON',
    '(Markdown as authored; line endings normalised to `\\n`). Item ids are `te:<module letter>:<plugin ref id>` and are what',
    'the teacher-guidance store cites. Student-facing text of every page is in `PAGES.md`.', '',
    '## Counts', '',
    `- Items: ${te.length}. Question wrappers: ${qw.length} (${qw.length - unattached.length} attached to an item on their page, ${unattached.length} unattached; ${empty.length} with every field empty${qw.some((t) => t.author_data_null) ? `, of which ${qw.filter((t) => t.author_data_null).length} have \`author_data\` null` : ''}). Window shades: ${ws.length} (${Object.entries(byType).sort().map(([k, v]) => `${k} ${v}`).join(', ')}).`,
    `- Hidden (the item, its section or its page has \`is_hidden: true\`): ${te.filter((t) => t.hidden).length}.`,
    `- On simulation pages: ${te.filter((t) => t.sim_page).length}.`,
    `- Other components: ${te.filter((t) => !['windowShade', 'questionWrapper'].includes(t.kind)).length}.`, ''];
  let page = null;
  for (const t of te) {
    if (t.page !== page) { page = t.page; out.push(`## ${t.page_ref} — ${t.page_title}${t.sim_page ? ' — SIM' : ''}`, ''); }
    const flags = [t.hidden ? '**[hidden]**' : '', t.author_data_null ? '**[author_data null]**' : ''].filter(Boolean).join(' ');
    if (t.kind === 'windowShade') {
      out.push(`### \`${t.id}\` — window shade, ${t.tip_type ?? 'untyped'}${flags ? ' ' + flags : ''}`, '', quote(t.fields.content), '');
      if (t.media) out.push(`Media: \`${t.media}\``, '');
    } else if (t.kind === 'questionWrapper') {
      const tgt = t.attached_to ? `attached to \`${t.attached_to}\` (${t.question.type}${t.question.hidden ? ', hidden' : ''}): "${one(t.question.prompt)}"`
        : `**unattached** (declared target \`${t.attached_ref_declared ?? 'none'}\` is not an item on this page)`;
      out.push(`### \`${t.id}\` — question wrapper${flags ? ' ' + flags : ''}`, '', tgt, '');
      for (const f of QW_FIELDS) if (t.fields[f] !== '') out.push(`**${f}**`, '', quote(t.fields[f]), '');
      if (Object.values(t.fields).every((v) => v === '')) out.push('(every field empty)', '');
    } else {
      out.push(`### \`${t.id}\` — ${t.kind}${flags ? ' ' + flags : ''}`, '');
    }
  }
  return out.join('\n') + '\n';
}

export function generate() {
  const files = {};
  const all = [];
  for (const m of Object.keys(SEQS)) {
    const w = walk(m);
    all.push(...w.te);
    if (WRITE_MD.includes(m)) files[`docs/pedagogy/${m}/TEACHER-EDITION.md`] = teMd(m, w);
    // PAGES.md for all three (wildfire's added in P5, so its prompts can be cited verbatim
    // from a text file); wildfire's Teacher Edition stays docs/research/pedagogy/4-activity-sequence.md.
    files[`docs/pedagogy/${m}/PAGES.md`] = pagesMd(m, w);
  }
  files['docs/pedagogy/store/te-items.json'] = JSON.stringify({ _about: 'Every Teacher Edition plugin item of sequences 830, 678 and 573, generated by scripts/pedagogy-te.mjs (plan 006, P1). Verbatim fields.', items: all }, null, 1) + '\n';
  return files;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = generate();
  let changed = 0;
  for (const [f, text] of Object.entries(files)) {
    const p = path.join(ROOT, f);
    const same = existsSync(p) && readFileSync(p, 'utf8') === text;
    if (process.argv.includes('--check')) { if (!same) { console.error(`would change: ${f}`); changed++; } continue; }
    mkdirSync(path.dirname(p), { recursive: true });
    writeFileSync(p, text);
    console.log(`${same ? 'unchanged' : 'wrote'} ${f} (${text.length} chars)`);
  }
  if (changed) process.exit(1);
}
