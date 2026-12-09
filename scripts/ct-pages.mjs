#!/usr/bin/env node
// Plan 010 unit C9: the report pages. Reads ONE serialised report (format
// "hazbot-ct-report/1", written by packages/reporting/src/report-file.ts from a real
// report) and writes three static, self-contained pages:
//
//   class-view.html          the class overview: one simulation at a time, swapped per activity
//   learner-card.html        one learner's card (learner-card.html#<learner id>)
//   systems-reasoning.html   the systems-reasoning profile, on its own page, never beside a level
//
// Deterministic: the same file gives the same bytes (no clock, no random, LF only).
// Writes only into --out. No network, no font, no script from anywhere else.
// All data text is set with textContent in the page script; the embedded JSON has "<"
// written as <. Like the sketch pages (scripts/pedagogy-ct-sketch.mjs, which this
// script leaves alone) the pages are fragments: no doctype, html, head or body tag.
//
// Usage: node scripts/ct-pages.mjs --in report.json --out dir
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const FORMAT = 'hazbot-ct-report/1';
export const PAGE_NAMES = { class: 'class-view.html', card: 'learner-card.html', systems: 'systems-reasoning.html' };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const embed = (data) => JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

// ---- The input ----------------------------------------------------------------------

export function checkFile(file) {
  const need = (ok, what) => { if (!ok) throw new Error('not a ' + FORMAT + ' file: ' + what); };
  need(file && typeof file === 'object', 'not an object');
  need(file.format === FORMAT, 'format is ' + JSON.stringify(file.format));
  for (const k of ['ruleSet', 'noRating', 'report']) need(file[k] && typeof file[k] === 'object', 'no ' + k);
  for (const k of ['frameworks', 'evidenceKinds', 'descriptors', 'rules', 'profile']) need(Array.isArray(file[k]), k + ' is not a list');
  // Plan 020, RS4: the rule set's `approved` record, when present, names its rules and its date.
  if (file.ruleSet.approved !== undefined) need(file.ruleSet.approved && Array.isArray(file.ruleSet.approved.rules) && typeof file.ruleSet.approved.on === 'string', 'ruleSet.approved has no rules or date');
  need(file.report.ruleSet && file.report.ruleSet.id === file.ruleSet.id && file.report.ruleSet.version === file.ruleSet.version, 'report.ruleSet differs from ruleSet');
  need(Array.isArray(file.report.learners) && Array.isArray(file.report.items), 'report has no learners or items');
  need(file.frameworks.filter((f) => f.hasLevels).length === 1, 'exactly one framework with levels is expected');
  need(file.frameworks.filter((f) => !f.hasLevels).length === 1, 'exactly one framework without levels is expected');
  return file;
}

// What the systems page is given: the framework without levels, the items that
// bear on it, the profile, and who was on which activity. No rating, no level, no
// rule: that page holds none of them, in its data as in its text.
export function systemsData(file) {
  const sr = file.frameworks.find((f) => !f.hasLevels);
  const bears = (i) => i.bearsOn.some((b) => b.framework === sr.id);
  const items = file.report.items.filter(bears);
  const used = new Set(items.map((i) => i.descriptor));
  return {
    format: file.format,
    frameworks: [{ id: sr.id, name: sr.name, indicators: sr.indicators }],
    evidenceKinds: file.evidenceKinds,
    descriptors: file.descriptors.filter((d) => used.has(d.id)),
    report: {
      items,
      learners: file.report.learners.map((l) => ({
        learner: l.learner,
        activities: l.activities.map((a) => ({ activity: a.activity, sessionIds: a.sessionIds, from: a.from, to: a.to })),
        simulations: l.simulations.map((s) => ({ sim: s.sim, activities: s.activities, from: s.from, to: s.to })),
      })),
    },
    profile: file.profile,
  };
}

// ---- Style: the sketch's tokens and chrome, light and dark ------------------------------

const CSS = String.raw`
:root {
  --bg: #f3f5f6; --surface: #ffffff; --ink: #18232b; --muted: #5b6b76; --line: #d6dde2;
  --accent: #0d6b6f; --wash: #e4eff0; --warn: #8a5a00; --warn-wash: #fbf0d9;
  --l1: #e1eeef; --l2: #bfdcde; --l3: #93c4c7; --l4: #6fb3b6;
  --s1: #e6e9f6; --s2: #c5cdee; --s3: #a3aee3;
  --a-unaided: #dcefe3; --a-after: #d4e8f4; --a-cued: #f6e8c8; --a-revealed: #f2dcc8; --a-pn: #e6e0f3; --a-pc: #efd9ea; --a-told: #e3e3e3;
  --display: "Space Grotesk", "Inter", system-ui, sans-serif;
  --body: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  --mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {
  --bg: #11181d; --surface: #1a242b; --ink: #e6edf1; --muted: #9aabb6; --line: #2e3c46;
  --accent: #58c3c7; --wash: #1d3336; --warn: #e6bf72; --warn-wash: #33290f;
  --l1: #1f3437; --l2: #25474c; --l3: #2b5b61; --l4: #2f7a82;
  --s1: #232a45; --s2: #2f3a66; --s3: #3d4b8a;
  --a-unaided: #1d3a2a; --a-after: #1c3446; --a-cued: #43361a; --a-revealed: #43301d; --a-pn: #302a47; --a-pc: #452a3f; --a-told: #333;
  color-scheme: dark } }
:root[data-theme="dark"] {
  --bg: #11181d; --surface: #1a242b; --ink: #e6edf1; --muted: #9aabb6; --line: #2e3c46;
  --accent: #58c3c7; --wash: #1d3336; --warn: #e6bf72; --warn-wash: #33290f;
  --l1: #1f3437; --l2: #25474c; --l3: #2b5b61; --l4: #2f7a82;
  --s1: #232a45; --s2: #2f3a66; --s3: #3d4b8a;
  --a-unaided: #1d3a2a; --a-after: #1c3446; --a-cued: #43361a; --a-revealed: #43301d; --a-pn: #302a47; --a-pc: #452a3f; --a-told: #333;
  color-scheme: dark }
body { background: var(--bg); color: var(--ink); font-family: var(--body); font-size: 16px; line-height: 1.55; margin: 0; }
.wrap { max-width: 1000px; margin: 0 auto; padding-block: 20px 56px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); }
.bar { position: sticky; top: 0; z-index: 5; background: var(--bg); border-bottom: 1px solid var(--line); }
.bar .in { max-width: 1000px; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; padding: 8px 16px; box-sizing: border-box; }
.bar a { font-size: 0.85rem; color: var(--accent); text-decoration: none; }
.bar a[aria-current="page"] { font-weight: 600; text-decoration: underline; }
main { display: flex; flex-direction: column; gap: 14px; }
h1 { font-family: var(--display); font-weight: 600; font-size: 1.8rem; line-height: 1.2; margin: 8px 0 0; text-wrap: balance; }
h2 { font-family: var(--display); font-weight: 600; font-size: 1.3rem; margin: 22px 0 0; padding-top: 16px; border-top: 1px solid var(--line); text-wrap: balance; }
h3 { font-family: var(--display); font-weight: 500; font-size: 1.05rem; margin: 0; }
p, ul { margin: 0; max-width: 70ch; }
ul { padding-left: 1.2em; display: flex; flex-direction: column; gap: 8px; }
a { color: var(--accent); }
code { font-family: var(--mono); font-size: 0.84em; background: var(--wash); padding: 1px 4px; border-radius: 3px; }
.muted { color: var(--muted); font-size: 0.88rem; }
.tiny { font-size: 0.72rem; color: var(--muted); }
.tw { overflow-x: auto; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); }
table { border-collapse: separate; border-spacing: 0; width: 100%; font-size: 0.85rem; line-height: 1.35; }
th, td { text-align: left; vertical-align: top; padding: 6px 8px; border-bottom: 1px solid var(--line); border-right: 1px solid var(--line); min-width: 7.6rem; }
th { font-size: 0.72rem; letter-spacing: 0.04em; color: var(--muted); font-weight: 600; background: var(--surface); }
th:first-child, td:first-child { position: sticky; left: 0; z-index: 1; background: var(--surface); min-width: 6.5rem; }
tr:last-child td { border-bottom: 0; } th:last-child, td:last-child { border-right: 0; }
.chip { display: inline-block; font-size: 0.78rem; font-weight: 600; padding: 1px 8px; border-radius: 999px; border: 1px solid transparent; color: var(--ink); white-space: nowrap; }
.chip.l1 { background: var(--l1); } .chip.l2 { background: var(--l2); } .chip.l3 { background: var(--l3); } .chip.l4 { background: var(--l4); }
.chip.no { background: transparent; border: 1px dashed var(--muted); color: var(--muted); }
.chip.ne { background: transparent; border: 1px dotted var(--muted); color: var(--muted); font-style: italic; }
.cellbtn { all: unset; box-sizing: border-box; display: grid; gap: 3px; width: 100%; cursor: pointer; padding: 2px; border-radius: 4px; }
.cellbtn:hover { background: var(--wash); }
.cellbtn[aria-pressed="true"] { outline: 2px solid var(--accent); }
.cellbtn:focus-visible, button:focus-visible, a:focus-visible, select:focus-visible, summary:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.strip { display: flex; gap: 3px; } .strip i { width: 12px; height: 8px; border-radius: 2px; border: 1px solid var(--line); display: block; }
.strip i.l1 { background: var(--l1); } .strip i.l2 { background: var(--l2); } .strip i.l3 { background: var(--l3); } .strip i.l4 { background: var(--l4); }
.strip i.no { border-style: dashed; border-color: var(--muted); } .strip i.ne { border-style: dotted; border-color: var(--muted); }
.legend { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; font-size: 0.85rem; }
.controls { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; }
.seg { display: inline-flex; border: 1px solid var(--accent); border-radius: 6px; overflow: hidden; }
.seg button { font: inherit; font-size: 0.85rem; padding: 4px 12px; border: 0; background: var(--surface); color: var(--accent); cursor: pointer; }
.seg button[aria-pressed="true"] { background: var(--accent); color: var(--surface); }
select { font: inherit; font-size: 0.85rem; color: var(--ink); background: var(--surface); border: 1px solid var(--line); border-radius: 6px; padding: 3px 6px; }
.panel { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 14px; display: grid; gap: 12px; }
.act { border-top: 1px solid var(--line); padding-top: 10px; display: grid; gap: 8px; }
.act:first-of-type { border-top: 0; padding-top: 0; }
.row { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; }
.ind { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 14px; display: grid; gap: 10px; }
.evs { padding: 0; list-style: none; margin: 0; }
.ev { background: var(--bg); border: 1px solid var(--line); border-radius: 6px; padding: 8px 10px; display: grid; gap: 4px; list-style: none; }
.ev.counted { border-left: 3px solid var(--accent); }
.evtop { display: flex; gap: 8px; align-items: flex-start; }
.kind { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border: 1px solid var(--line); border-radius: 5px; background: var(--surface); font-size: 0.8rem; line-height: 1; color: var(--accent); }
.evmeta { display: flex; flex-wrap: wrap; gap: 4px 8px; align-items: center; }
.stamp { font-size: 0.7rem; color: var(--muted); border: 1px solid var(--line); border-radius: 4px; padding: 0 5px; font-variant-numeric: tabular-nums; }
.tag { font-size: 0.72rem; font-weight: 600; padding: 0 8px; border-radius: 999px; color: var(--ink); border: 1px solid var(--line); }
.tag.a-unaided { background: var(--a-unaided); } .tag.a-unaided-after-support { background: var(--a-after); } .tag.a-cued { background: var(--a-cued); }
.tag.a-revealed { background: var(--a-revealed); } .tag.a-prompted-neutral { background: var(--a-pn); } .tag.a-prompted-content { background: var(--a-pc); } .tag.a-told { background: var(--a-told); }
.seqs { display: inline-flex; gap: 3px; align-items: center; }
.seq { font-family: var(--mono); font-size: 0.68rem; color: var(--muted); background: var(--wash); border-radius: 3px; padding: 0 4px; }
.claim { font-size: 0.76rem; color: var(--muted); }
.desc { border-left: 3px solid var(--line); padding-left: 10px; font-size: 0.88rem; display: grid; gap: 2px; }
.desc-part { font-size: 0.72rem; letter-spacing: 0.04em; color: var(--muted); font-weight: 600; }
.desc-text { font-style: italic; }
details.ref { font-size: 0.78rem; color: var(--muted); }
details.ref summary { cursor: pointer; }
details.ref div { font-family: var(--mono); font-size: 0.72rem; overflow-wrap: anywhere; }
.rulesnote { font-size: 0.72rem; color: var(--muted); border: 1px solid var(--line); border-radius: 4px; padding: 0 6px; }
.s0, .s1, .s2, .s3 { display: grid; gap: 2px; padding: 2px 4px; border-radius: 4px; border: 1px solid var(--line); }
.s0 { background: transparent; } .s1 { background: var(--s1); } .s2 { background: var(--s2); } .s3 { background: var(--s3); }
.sbig { font-size: 1.05rem; font-weight: 600; }
.person { display: grid; gap: 4px; padding: 0; list-style: none; }
`;

// ---- The page script, in pieces; plain ES5, no template literals ----------------------------

const BASE_JS = String.raw`
var DATA = JSON.parse(document.getElementById('data').textContent);
function $(id) { return document.getElementById(id); }
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
var KIND = {}, DESC = {}, ITEM = {};
DATA.evidenceKinds.forEach(function (k) { KIND[k.id] = k.name; });
DATA.descriptors.forEach(function (d) { DESC[d.id] = d; });
DATA.report.items.forEach(function (i) { ITEM[i.id] = i; });
var GLYPH = { E1: '▶', E2: '?', E3: '“', E4: '☑', E5: '✎', E6: '↻', E7: '⇄', E8: '☰', E9: '#', E10: '⌖', E11: '◔', E12: '▤', E13: '≡', E14: '⇉', E15: '▥' };
function simLabel(s) { s = s.replace(/-model$/, ''); return s.charAt(0).toUpperCase() + s.slice(1); }
function actTitle(a) { return 'Activity ' + a.page; }
function dateStamp(ms) { var d = new Date(ms); return isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10); }
function stamp(ms) { var t = el('time', 'stamp', dateStamp(ms)); t.setAttribute('datetime', dateStamp(ms)); return t; }
function words(s) { return s.replace(/-/g, ' '); }
function learnerById(id) { for (var i = 0; i < DATA.report.learners.length; i++) if (DATA.report.learners[i].learner.id === id) return DATA.report.learners[i]; return null; }
function hashId() { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ''; } }
function simsOf() {
  var out = [];
  DATA.report.learners.forEach(function (L) { L.simulations.forEach(function (S) { if (out.indexOf(S.sim) < 0) out.push(S.sim); }); });
  return out;
}
function simSelect(onChange) {
  var sims = simsOf();
  var wrap = el('div', 'row');
  var lab = el('label', '', 'Simulation'); lab.setAttribute('for', 'sim');
  var sel = el('select'); sel.id = 'sim';
  sims.forEach(function (s) { var o = el('option', '', simLabel(s)); o.value = s; sel.appendChild(o); });
  sel.addEventListener('change', function () { onChange(sel.value); });
  wrap.appendChild(lab); wrap.appendChild(sel);
  return { node: wrap, sims: sims };
}
function seqMarks(it) {
  var s = el('span', 'seqs');
  it.seqs.forEach(function (n) {
    var m = el('span', 'seq', '#' + n);
    m.setAttribute('data-seq', String(n)); m.setAttribute('data-session', it.sessionId);
    m.title = 'Record entry ' + n + ' of session ' + it.sessionId;
    s.appendChild(m);
  });
  return s;
}
function evItem(it, counted) {
  var li = el('li', 'ev' + (counted ? ' counted' : ''));
  li.setAttribute('data-item-id', it.id); li.setAttribute('data-session', it.sessionId); li.setAttribute('data-seqs', it.seqs.join(','));
  var top = el('div', 'evtop');
  var k = el('span', 'kind', GLYPH[it.kind] || '•');
  k.setAttribute('role', 'img'); k.setAttribute('aria-label', (KIND[it.kind] || it.kind) + ' (' + it.kind + ')'); k.title = (KIND[it.kind] || it.kind) + ' (' + it.kind + ')';
  top.appendChild(k);
  var d = DESC[it.descriptor];
  top.appendChild(el('span', 'evdesc', d ? d.description : it.descriptor));
  li.appendChild(top);
  if (it.facets) {
    var names = Object.keys(it.facets);
    if (names.length) li.appendChild(el('div', 'claim', names.map(function (n) { return n + ': ' + it.facets[n].join(', '); }).join('; ')));
  }
  if (it.claim) {
    var c = it.claim.claimKind
      ? 'Offered for a claim of kind ' + it.claim.claimKind + ' (statement ' + it.claim.statementId + '): ' + (it.claim.bearsOnClaim ? 'bears on that claim' : 'does not bear on that claim')
      : 'Offered for statement ' + it.claim.statementId + ', which is about ' + words(it.claim.about);
    li.appendChild(el('div', 'claim', c));
  }
  var meta = el('div', 'evmeta');
  meta.appendChild(stamp(it.at));
  var tag = el('span', 'tag a-' + it.assistance, words(it.assistance));
  tag.title = 'Assistance state: ' + it.assistance;
  meta.appendChild(tag);
  meta.appendChild(seqMarks(it));
  li.appendChild(meta);
  return li;
}
function evList(ids, basis) {
  if (!ids.length) return el('p', 'muted', 'No evidence items recorded in this activity.');
  var ul = el('ul', 'evs');
  ids.forEach(function (id) { if (ITEM[id]) ul.appendChild(evItem(ITEM[id], basis && basis.indexOf(id) >= 0)); });
  return ul;
}
`;

const CT_JS = String.raw`
var CT = DATA.frameworks.filter(function (f) { return f.hasLevels; })[0];
var LV = CT.levels;
var RULE = {}; DATA.rules.forEach(function (r) { RULE[r.id] = r; });
function stateWords(r) { return r.state === 'level' ? r.level : r.state === 'no-opportunity' ? 'no opportunity' : 'not enough evidence'; }
function tone(r) { return r.state === 'level' ? 'l' + (LV.indexOf(r.level) + 1) : r.state === 'no-opportunity' ? 'no' : 'ne'; }
function chip(r) { return el('span', 'chip ' + tone(r), stateWords(r)); }
// Plan 020, unit RS4 (the owner's "RS3-limits", decisions review round 3, 2026-12-09): a set that records rules the
// owner approved within it (rule set 3's approved record) says how many and when, in the dashboard's words
// (apps/activity/src/reporting/dashboard/model.ts ruleSetWords); a set without one reads as before.
function rulesWords() { var s = DATA.ruleSet, a = s.approved; return a && s.status !== 'approved' ? s.status + ' rules (' + a.rules.length + ' approved by the owner on ' + a.on + ', the others not)' : s.status + ' rules'; }
function ruleApproval(id) { var a = DATA.ruleSet.approved; return a && a.rules.indexOf(id) >= 0 ? ' (approved by the owner on ' + a.on + ')' : ''; }
function indOf(sec, id) {
  for (var i = 0; i < sec.indicators.length; i++) { var x = sec.indicators[i]; if (x.indicator.framework === CT.id && x.indicator.indicator === id) return x; }
  return null;
}
var OFFERED = {};
function offered(a) {
  var key = a.sim + '/' + a.page;
  if (OFFERED[key] !== undefined) return OFFERED[key];
  var n = 0;
  outer: for (var i = 0; i < DATA.report.learners.length; i++) {
    var L = DATA.report.learners[i];
    for (var j = 0; j < L.activities.length; j++) {
      var A = L.activities[j];
      if (A.activity.sim === a.sim && A.activity.page === a.page) {
        CT.indicators.forEach(function (ind) { var x = indOf(A, ind.id); if (x && x.rating && x.rating.state !== 'no-opportunity') n++; });
        break outer;
      }
    }
  }
  OFFERED[key] = n;
  return n;
}
function offeredNote(a) { var t = el('span', 'tiny', offered(a) + ' of ' + CT.indicators.length + ' indicators offered'); t.title = 'How many of the nine indicators this activity could offer'; return t; }
function refDetail(r, ids) {
  var d = el('details', 'ref');
  d.appendChild(el('summary', '', 'Reference'));
  d.appendChild(el('div', '', 'Rule: ' + r.rule + ruleApproval(r.rule)));
  d.appendChild(el('div', '', 'Rule set: ' + r.ruleSet.id + ' version ' + r.ruleSet.version + ' (' + DATA.ruleSet.status + ')'));
  d.appendChild(el('div', '', 'Evidence items: ' + (ids.length ? ids.join(', ') : 'none')));
  return d;
}
function descBlocks(r) {
  var out = [];
  if (r.state !== 'level') return out;
  var rule = RULE[r.rule];
  if (!rule) return out;
  rule.cells.forEach(function (c) {
    var b = el('div', 'desc');
    b.appendChild(el('span', 'desc-part', c.part + ' · ' + c.level));
    b.appendChild(el('span', 'desc-text', c.text));
    out.push(b);
  });
  return out;
}
function levelsOf(L, sim, id) {
  var out = [];
  L.activities.forEach(function (a) {
    if (a.activity.sim !== sim) return;
    var x = indOf(a, id);
    if (x && x.rating && x.rating.state === 'level') out.push({ page: a.activity.page, level: x.rating.level });
  });
  return out;
}
function changeLine(L, sim, id) {
  var lv = levelsOf(L, sim, id);
  if (!lv.length) return 'no level yet';
  if (lv.length === 1) return 'one activity with a level';
  var a = lv[0].level, b = lv[lv.length - 1].level;
  return a === b ? 'same level across ' + lv.length + ' activities' : 'moved from ' + a + ' to ' + b;
}
function legend() {
  var d = el('div', 'legend'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Legend');
  LV.forEach(function (l, i) { d.appendChild(el('span', 'chip l' + (i + 1), l)); });
  d.appendChild(el('span', 'chip no', 'no opportunity'));
  d.appendChild(el('span', 'chip ne', 'not enough evidence'));
  return d;
}
`;

const CLASS_JS = String.raw`
var S = { sim: null, view: 'simulation', sel: null };
function stripFor(L, sim, id) {
  var s = el('div', 'strip');
  L.activities.forEach(function (a) {
    if (a.activity.sim !== sim) return;
    var x = indOf(a, id);
    var i = el('i', x && x.rating ? tone(x.rating) : 'ne');
    i.title = a.activity.page + ': ' + (x && x.rating ? stateWords(x.rating) : 'no rating');
    s.appendChild(i);
  });
  return s;
}
function select(L, id, scope, page) {
  S.sel = { learner: L.learner.id, ind: id, scope: scope, page: page || null };
  render();
}
function isSel(L, id, scope, page) { var s = S.sel; return !!s && s.learner === L.learner.id && s.ind === id && s.scope === scope && s.page === (page || null); }
function cell(L, id, scope, page, rating, itemCount) {
  var td = el('td');
  var b = el('button', 'cellbtn'); b.type = 'button';
  b.setAttribute('aria-pressed', isSel(L, id, scope, page) ? 'true' : 'false');
  b.setAttribute('aria-label', L.learner.id + ', ' + id + ', ' + stateWords(rating));
  b.setAttribute('data-learner', L.learner.id); b.setAttribute('data-ind', id); b.setAttribute('data-scope', scope);
  b.appendChild(chip(rating));
  if (scope === 'simulation') {
    b.appendChild(stripFor(L, S.sim, id));
    b.appendChild(el('span', 'tiny', changeLine(L, S.sim, id)));
  } else {
    b.appendChild(el('span', 'tiny', itemCount + (itemCount === 1 ? ' evidence item' : ' evidence items')));
  }
  b.addEventListener('click', function () { select(L, id, scope, page); });
  td.appendChild(b);
  return td;
}
function head(tr) {
  tr.appendChild(Object.assign(el('th', '', 'Learner'), { scope: 'col' }));
  CT.indicators.forEach(function (ind) {
    var th = el('th', '', ind.id); th.scope = 'col'; th.title = ind.name;
    th.appendChild(document.createElement('br')); th.appendChild(el('span', 'tiny', ind.name.length > 44 ? ind.name.slice(0, 41) + '...' : ind.name));
    tr.appendChild(th);
  });
}
function learnerHead(L) {
  var th = el('th'); th.scope = 'row';
  var a = el('a', '', L.learner.id); a.href = 'learner-card.html#' + encodeURIComponent(L.learner.id);
  th.appendChild(a);
  return th;
}
function simView(host) {
  var tw = el('div', 'tw'), t = el('table'), th = el('thead'), tr = el('tr'), tb = el('tbody');
  head(tr); th.appendChild(tr); t.appendChild(th);
  DATA.report.learners.forEach(function (L) {
    var sec = null;
    L.simulations.forEach(function (x) { if (x.sim === S.sim) sec = x; });
    if (!sec) return;
    var row = el('tr'); row.appendChild(learnerHead(L));
    CT.indicators.forEach(function (ind) { var x = indOf(sec, ind.id); row.appendChild(cell(L, ind.id, 'simulation', null, x.rating, x.itemIds.length)); });
    tb.appendChild(row);
  });
  t.appendChild(tb); tw.appendChild(t); host.appendChild(tw);
}
function activityPages() {
  var seen = {}, out = [];
  DATA.report.learners.forEach(function (L) { L.activities.forEach(function (a) {
    if (a.activity.sim !== S.sim) return;
    var k = a.activity.page;
    if (!seen[k]) { seen[k] = { activity: a.activity, from: a.from }; out.push(seen[k]); } else if (a.from < seen[k].from) seen[k].from = a.from;
  }); });
  return out.sort(function (x, y) { return x.from - y.from || (x.activity.page < y.activity.page ? -1 : 1); });
}
function actView(host) {
  activityPages().forEach(function (A) {
    var sect = el('section'); sect.style.display = 'grid'; sect.style.gap = '6px';
    var h = el('h3'); h.appendChild(document.createTextNode(actTitle(A.activity) + ' ')); h.appendChild(offeredNote(A.activity)); h.appendChild(document.createTextNode(' ')); h.appendChild(stamp(A.from));
    sect.appendChild(h);
    var tw = el('div', 'tw'), t = el('table'), th = el('thead'), tr = el('tr'), tb = el('tbody');
    head(tr); th.appendChild(tr); t.appendChild(th);
    DATA.report.learners.forEach(function (L) {
      var sec = null;
      L.activities.forEach(function (x) { if (x.activity.sim === S.sim && x.activity.page === A.activity.page) sec = x; });
      if (!sec) return;
      var row = el('tr'); row.appendChild(learnerHead(L));
      CT.indicators.forEach(function (ind) { var x = indOf(sec, ind.id); row.appendChild(cell(L, ind.id, 'activity', A.activity.page, x.rating, x.itemIds.length)); });
      tb.appendChild(row);
    });
    t.appendChild(tb); tw.appendChild(t); sect.appendChild(tw); host.appendChild(sect);
  });
}
function detail(host) {
  var s = S.sel;
  if (!s) { host.hidden = true; return; }
  var L = learnerById(s.learner);
  var ind = CT.indicators.filter(function (i) { return i.id === s.ind; })[0];
  host.hidden = false; clear(host);
  host.appendChild(el('h3', '', s.learner + ' · ' + s.ind + ' ' + ind.name));
  var link = el('a', '', 'Open ' + s.learner + "'s learner card"); link.href = 'learner-card.html#' + encodeURIComponent(s.learner);
  host.appendChild(link);
  L.activities.forEach(function (a) {
    if (a.activity.sim !== S.sim) return;
    if (s.scope === 'activity' && a.activity.page !== s.page) return;
    var x = indOf(a, s.ind);
    var box = el('div', 'act');
    var r = el('div', 'row');
    r.appendChild(el('strong', '', actTitle(a.activity))); r.appendChild(offeredNote(a.activity)); r.appendChild(stamp(a.from)); r.appendChild(chip(x.rating));
    box.appendChild(r);
    box.appendChild(evList(x.itemIds, x.rating.basis));
    box.appendChild(refDetail(x.rating, x.rating.basis));
    host.appendChild(box);
  });
}
function render() {
  var host = $('view'); clear(host);
  if (S.view === 'simulation') simView(host); else actView(host);
  $('simbtn').setAttribute('aria-pressed', S.view === 'simulation' ? 'true' : 'false');
  $('actbtn').setAttribute('aria-pressed', S.view === 'activity' ? 'true' : 'false');
  detail($('detail'));
}
(function () {
  var c = $('controls');
  var ss = simSelect(function (v) { S.sim = v; S.sel = null; render(); });
  S.sim = ss.sims[0];
  c.appendChild(ss.node);
  var seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'View');
  var b1 = el('button', '', 'Per simulation'); b1.type = 'button'; b1.id = 'simbtn';
  var b2 = el('button', '', 'Per activity'); b2.type = 'button'; b2.id = 'actbtn';
  b1.addEventListener('click', function () { S.view = 'simulation'; S.sel = null; render(); });
  b2.addEventListener('click', function () { S.view = 'activity'; S.sel = null; render(); });
  seg.appendChild(b1); seg.appendChild(b2); c.appendChild(seg);
  $('legend').appendChild(legend());
  render();
})();
`;

const CARD_JS = String.raw`
function ratingRow(box, a, x) {
  var r = el('div', 'row');
  r.appendChild(chip(x.rating));
  r.appendChild(el('span', 'rulesnote', rulesWords()));
  box.appendChild(r);
  descBlocks(x.rating).forEach(function (b) { box.appendChild(b); });
  if (x.rating.state === 'no-opportunity') box.appendChild(el('p', 'muted', 'This activity offered no place to show this indicator.'));
  if (x.rating.state === 'not-enough-evidence') box.appendChild(el('p', 'muted', 'This was offered, and the evidence so far meets no rule.'));
}
function indicatorBlock(L, sim, ind) {
  var blk = el('div', 'ind'); blk.setAttribute('data-ind', ind.id);
  blk.appendChild(el('h3', '', ind.id + ' ' + ind.name));
  var S2 = null; L.simulations.forEach(function (x) { if (x.sim === sim) S2 = x; });
  var sx = indOf(S2, ind.id);
  var top = el('div', 'act'); top.setAttribute('data-scope', 'simulation');
  var th = el('div', 'row'); th.appendChild(el('strong', '', 'Across ' + simLabel(sim))); top.appendChild(th);
  ratingRow(top, null, sx);
  top.appendChild(refDetail(sx.rating, sx.rating.basis));
  blk.appendChild(top);
  L.activities.forEach(function (a) {
    if (a.activity.sim !== sim) return;
    var x = indOf(a, ind.id);
    var box = el('div', 'act'); box.setAttribute('data-scope', 'activity'); box.setAttribute('data-page', a.activity.page);
    var h = el('div', 'row');
    h.appendChild(el('strong', '', actTitle(a.activity))); h.appendChild(offeredNote(a.activity)); h.appendChild(stamp(a.from));
    box.appendChild(h);
    ratingRow(box, a, x);
    box.appendChild(evList(x.itemIds, x.rating.basis));
    box.appendChild(refDetail(x.rating, x.rating.basis));
    blk.appendChild(box);
  });
  return blk;
}
function renderCard() {
  var main = $('main'); clear(main);
  var id = hashId(), L = learnerById(id);
  if (!L) {
    main.appendChild(el('h1', '', 'Learner cards'));
    main.appendChild(el('p', 'muted', 'Choose a learner, or go back to the class overview.'));
    var ul = el('ul', 'person');
    DATA.report.learners.forEach(function (x) { var li = el('li'); var a = el('a', '', x.learner.id); a.href = '#' + encodeURIComponent(x.learner.id); li.appendChild(a); ul.appendChild(li); });
    main.appendChild(ul);
    return;
  }
  var nav = el('div', 'row');
  var back = el('a', '', '← Class overview'); back.href = 'class-view.html'; nav.appendChild(back);
  var sys = el('a', '', 'Systems reasoning for ' + id); sys.href = 'systems-reasoning.html#' + encodeURIComponent(id); nav.appendChild(sys);
  main.appendChild(nav);
  main.appendChild(el('h1', '', 'Learner card: ' + id));
  main.appendChild(legend());
  L.simulations.forEach(function (S1) {
    main.appendChild(el('h2', '', simLabel(S1.sim)));
    CT.indicators.forEach(function (ind) { main.appendChild(indicatorBlock(L, S1.sim, ind)); });
  });
}
window.addEventListener('hashchange', renderCard);
renderCard();
`;

const SYSTEMS_JS = String.raw`
var SR = DATA.frameworks[0];
var BANDS = [['s0', 'none yet'], ['s1', 'low'], ['s2', 'medium'], ['s3', 'high']];
function entryFor(L, sim, id) {
  var per = [], pieces = 0, offering = 0;
  L.activities.forEach(function (a) {
    if (a.activity.sim !== sim) return;
    var e = null;
    DATA.profile.forEach(function (p) { if (p.learner.id === L.learner.id && p.scope.kind === 'activity' && p.scope.activity.page === a.activity.page && p.scope.activity.sim === sim && p.indicator === id) e = p; });
    per.push({ activity: a, entry: e });
    if (e && e.opportunity) { offering++; pieces += e.distinctPieces; }
  });
  return { per: per, pieces: pieces, offering: offering, total: per.length };
}
// Presentational bands of pieces per activity that offered the entry (a tone, never a level).
function band(v) { if (v.offering === 0) return null; var r = v.pieces / v.offering; return r === 0 ? 0 : r < 1 ? 1 : r < 3 ? 2 : 3; }
var Y = { sim: null, sel: null };
function cell(L, id) {
  var v = entryFor(L, Y.sim, id), b = band(v), td = el('td');
  var btn = el('button', 'cellbtn'); btn.type = 'button';
  btn.setAttribute('data-learner', L.learner.id); btn.setAttribute('data-entry', id);
  btn.setAttribute('aria-pressed', Y.sel && Y.sel.learner === L.learner.id && Y.sel.id === id ? 'true' : 'false');
  if (b === null) {
    btn.appendChild(el('span', 'chip no', 'no opportunity'));
    btn.setAttribute('aria-label', L.learner.id + ', ' + id + ', no opportunity');
  } else {
    var box = el('div', BANDS[b][0]); box.setAttribute('data-pieces', String(v.pieces)); box.setAttribute('data-offering', String(v.offering));
    box.appendChild(el('span', 'sbig', v.pieces + (v.pieces === 1 ? ' piece' : ' pieces')));
    box.appendChild(el('span', 'tiny', 'in ' + v.offering + (v.offering === 1 ? ' activity that offered it' : ' activities that offered it')));
    box.appendChild(el('span', 'tiny', 'relative degree: ' + BANDS[b][1]));
    btn.appendChild(box);
    btn.setAttribute('aria-label', L.learner.id + ', ' + id + ', ' + v.pieces + ' pieces in ' + v.offering + ' activities that offered it, relative degree ' + BANDS[b][1]);
  }
  btn.addEventListener('click', function () { Y.sel = { learner: L.learner.id, id: id }; render(); });
  td.appendChild(btn);
  return td;
}
function detail(host) {
  var s = Y.sel;
  if (!s) { host.hidden = true; return; }
  var L = learnerById(s.learner), v = entryFor(L, Y.sim, s.id);
  var ent = SR.indicators.filter(function (i) { return i.id === s.id; })[0];
  host.hidden = false; clear(host);
  host.appendChild(el('h3', '', s.learner + ' · ' + ent.name));
  var link = el('a', '', 'Open ' + s.learner + "'s learner card"); link.href = 'learner-card.html#' + encodeURIComponent(s.learner);
  host.appendChild(link);
  v.per.forEach(function (p) {
    var box = el('div', 'act');
    var r = el('div', 'row'); r.appendChild(el('strong', '', actTitle(p.activity.activity))); r.appendChild(stamp(p.activity.from));
    box.appendChild(r);
    if (!p.entry || !p.entry.opportunity) box.appendChild(el('p', 'muted', 'This activity offered no place to show this entry.'));
    else {
      box.appendChild(el('p', 'muted', p.entry.distinctPieces + (p.entry.distinctPieces === 1 ? ' piece' : ' pieces') + ' of evidence'));
      box.appendChild(evList(p.entry.itemIds, null));
    }
    host.appendChild(box);
  });
}
function render() {
  var host = $('view'); clear(host);
  var tw = el('div', 'tw'), t = el('table'), th = el('thead'), tr = el('tr'), tb = el('tbody');
  var h0 = el('th', '', 'Learner'); h0.scope = 'col'; tr.appendChild(h0);
  SR.indicators.forEach(function (e) { var h = el('th', '', e.id); h.scope = 'col'; h.title = e.name; h.appendChild(document.createElement('br')); h.appendChild(el('span', 'tiny', e.name)); tr.appendChild(h); });
  th.appendChild(tr); t.appendChild(th);
  var only = hashId();
  DATA.report.learners.forEach(function (L) {
    if (only && L.learner.id !== only) return;
    var has = false; L.simulations.forEach(function (x) { if (x.sim === Y.sim) has = true; });
    if (!has) return;
    var row = el('tr'), h = el('th'); h.scope = 'row';
    var a = el('a', '', L.learner.id); a.href = 'learner-card.html#' + encodeURIComponent(L.learner.id); h.appendChild(a);
    row.appendChild(h);
    SR.indicators.forEach(function (e) { row.appendChild(cell(L, e.id)); });
    tb.appendChild(row);
  });
  t.appendChild(tb); tw.appendChild(t); host.appendChild(tw);
  var note = $('only'); clear(note);
  if (only) { var all = el('a', '', 'Show every learner'); all.href = 'systems-reasoning.html'; note.appendChild(document.createTextNode('Showing ' + only + ' only. ')); note.appendChild(all); }
  detail($('detail'));
}
(function () {
  var ss = simSelect(function (v) { Y.sim = v; Y.sel = null; render(); });
  Y.sim = ss.sims[0];
  $('controls').appendChild(ss.node);
  window.addEventListener('hashchange', render);
  render();
})();
`;

// ---- The pages -----------------------------------------------------------------------------

function nav(current) {
  const link = (key, text) => `<a href="${PAGE_NAMES[key]}"${key === current ? ' aria-current="page"' : ''}>${esc(text)}</a>`;
  return `${link('class', 'Class overview')}${link('card', 'Learner cards')}${link('systems', 'Systems reasoning')}`;
}

function shell({ title, current, body, data, js }) {
  return `<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${CSS}</style>

<div class="bar"><div class="in"><nav class="row" aria-label="Pages">${nav(current)}</nav></div></div>
<div class="wrap">
  <main id="main">${body}</main>
</div>

<script type="application/json" id="data">${embed(data)}</script>
<script>
${BASE_JS}
${js}
</script>
`;
}

export function buildPages(file) {
  checkFile(file);
  const classBody = `<h1>Class overview: critical thinking</h1>
<p class="muted">One simulation at a time, swapped to its activities. A cell is the latest rating, then one block per activity in time order. Select a cell to see its evidence. Nothing here is added up or put in order.</p>
<div class="controls" id="controls"></div>
<div id="legend"></div>
<div id="view"></div>
<div class="panel" id="detail" role="region" aria-live="polite" aria-label="Evidence for the selected cell" hidden></div>`;
  const cardBody = `<h1>Learner card</h1>`;
  const systemsBody = `<h1>Systems reasoning</h1>
<p class="muted">A profile of evidence, with no levels and never combined with the critical thinking ratings. Each entry shows how many pieces of evidence there are in the activities that offered it; an entry no activity offered reads as no opportunity, not zero. The tone shows the relative degree: pieces per activity that offered the entry.</p>
<div class="controls" id="controls"></div>
<p class="muted" id="only"></p>
<div id="view"></div>
<div class="panel" id="detail" role="region" aria-live="polite" aria-label="Evidence for the selected entry" hidden></div>`;
  return {
    [PAGE_NAMES.class]: shell({ title: 'Class overview: critical thinking', current: 'class', body: classBody, data: file, js: CT_JS + CLASS_JS }),
    [PAGE_NAMES.card]: shell({ title: 'Learner card', current: 'card', body: cardBody, data: file, js: CT_JS + CARD_JS }),
    [PAGE_NAMES.systems]: shell({ title: 'Systems reasoning', current: 'systems', body: systemsBody, data: systemsData(file), js: SYSTEMS_JS }),
  };
}

export function generate({ input, outDir }) {
  if (!input || !outDir) throw new Error('both --in and --out are needed');
  const file = JSON.parse(fs.readFileSync(input, 'utf8'));
  const pages = buildPages(file);
  fs.mkdirSync(outDir, { recursive: true });
  const written = [];
  for (const name of Object.keys(pages).sort()) {
    const target = path.join(outDir, name);
    fs.writeFileSync(target, pages[name].replace(/\r\n/g, '\n'));
    written.push(target);
  }
  return written;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const opt = (f) => { const i = a.indexOf(f); return i >= 0 ? path.resolve(a[i + 1]) : undefined; };
  try {
    for (const f of generate({ input: opt('--in'), outDir: opt('--out') })) console.log('wrote ' + f);
  } catch (e) {
    console.error(e.message + '\nusage: node scripts/ct-pages.mjs --in report.json --out dir');
    process.exit(1);
  }
}
