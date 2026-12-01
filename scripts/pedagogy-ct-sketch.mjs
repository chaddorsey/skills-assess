#!/usr/bin/env node
// Plan 010 unit C2: a SKETCH of a teacher dashboard and a learner card, built from one hand-written
// example report with invented learners (docs/pedagogy/review/ct-report-example.json). Nothing here
// computes a rating. Output is deterministic: no timestamps, stable ordering, LF line endings.
// Usage: node scripts/pedagogy-ct-sketch.mjs [--in file.json] [--out dir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
export const DEFAULT_INPUT = path.join(ROOT, 'docs/pedagogy/review/ct-report-example.json');
export const DEFAULT_OUT = path.join(ROOT, 'docs/pedagogy/review/ct-sketch');
const NOTICE = 'Sketch with invented learners. No ratings have been computed; rules are drafts.';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const embed = (data) => JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const CSS = String.raw`
/* Layout: one reading column for text; the class table scrolls inside its own container; chips always carry a text label. */
:root {
  --bg: #f3f5f6; --surface: #ffffff; --ink: #18232b; --muted: #5b6b76; --line: #d6dde2;
  --accent: #0d6b6f; --wash: #e4eff0; --warn: #8a5a00; --warn-wash: #fbf0d9;
  --l1: #e1eeef; --l2: #bfdcde; --l3: #93c4c7; --l4: #6fb3b6;
  --display: "Space Grotesk", "Inter", system-ui, sans-serif;
  --body: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  --mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {
  --bg: #11181d; --surface: #1a242b; --ink: #e6edf1; --muted: #9aabb6; --line: #2e3c46;
  --accent: #58c3c7; --wash: #1d3336; --warn: #e6bf72; --warn-wash: #33290f;
  --l1: #1f3437; --l2: #25474c; --l3: #2b5b61; --l4: #2f7a82; color-scheme: dark } }
:root[data-theme="dark"] {
  --bg: #11181d; --surface: #1a242b; --ink: #e6edf1; --muted: #9aabb6; --line: #2e3c46;
  --accent: #58c3c7; --wash: #1d3336; --warn: #e6bf72; --warn-wash: #33290f;
  --l1: #1f3437; --l2: #25474c; --l3: #2b5b61; --l4: #2f7a82; color-scheme: dark }
body { background: var(--bg); color: var(--ink); font-family: var(--body); font-size: 16px; line-height: 1.55; }
body::before { content: ""; position: fixed; inset: 0 0 auto; height: env(safe-area-inset-top, 0px); z-index: 10; background: var(--bg); }
.wrap { max-width: 1000px; margin: 0 auto; padding-block: 20px 56px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); }
.bar { position: sticky; top: env(safe-area-inset-top, 0px); z-index: 5; background: var(--bg); border-bottom: 1px solid var(--line); }
.bar .in { max-width: 1000px; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; padding-block: 8px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); }
.bar nav { display: flex; flex-wrap: wrap; gap: 4px 12px; min-width: 0; }
.bar a { font-size: 0.8rem; color: var(--accent); text-decoration: none; }
.status { margin-left: auto; font-size: 0.78rem; padding: 2px 9px; border-radius: 999px; background: var(--wash); color: var(--accent); }
.status.bad { background: var(--warn-wash); color: var(--warn); }
main { display: flex; flex-direction: column; gap: 14px; }
h1 { font-family: var(--display); font-weight: 600; font-size: 1.8rem; line-height: 1.2; margin: 8px 0 0; text-wrap: balance; }
h2 { font-family: var(--display); font-weight: 600; font-size: 1.3rem; margin: 22px 0 0; padding-top: 16px; border-top: 1px solid var(--line); text-wrap: balance; scroll-margin-top: 64px; }
h3 { font-family: var(--display); font-weight: 500; font-size: 1.05rem; margin: 0; scroll-margin-top: 64px; }
h4 { font-size: 0.82rem; margin: 0; color: var(--muted); font-weight: 600; }
p, ul, ol { margin: 0; max-width: 70ch; }
ul { padding-left: 1.2em; display: flex; flex-direction: column; gap: 8px; }
code { font-family: var(--mono); font-size: 0.84em; background: var(--wash); padding: 1px 4px; border-radius: 3px; }
.notice { background: var(--warn-wash); color: var(--warn); border: 1px solid var(--warn); border-radius: 8px; padding: 10px 14px; font-weight: 600; max-width: none; }
.muted { color: var(--muted); font-size: 0.88rem; }
.tw { overflow-x: auto; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); }
table { border-collapse: separate; border-spacing: 0; width: 100%; font-size: 0.85rem; line-height: 1.35; }
th, td { text-align: left; vertical-align: top; padding: 6px 8px; border-bottom: 1px solid var(--line); border-right: 1px solid var(--line); min-width: 8.2rem; }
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
.cellbtn:focus-visible, button:focus-visible, a:focus-visible, select:focus-visible, textarea:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.strip { display: flex; gap: 3px; } .strip i { width: 12px; height: 8px; border-radius: 2px; border: 1px solid var(--line); display: block; }
.strip i.l1 { background: var(--l1); } .strip i.l2 { background: var(--l2); } .strip i.l3 { background: var(--l3); } .strip i.l4 { background: var(--l4); }
.strip i.no, .strip i.ne { background: transparent; border-style: dashed; }
.tiny { font-size: 0.7rem; color: var(--muted); }
.legend { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; font-size: 0.85rem; }
.panel { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 14px; display: grid; gap: 12px; }
.act { border-top: 1px solid var(--line); padding-top: 10px; display: grid; gap: 8px; }
.act:first-of-type { border-top: 0; padding-top: 0; }
.row { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; }
.ev { background: var(--bg); border: 1px solid var(--line); border-radius: 6px; padding: 8px 10px; display: grid; gap: 2px; list-style: none; }
.evs { padding: 0; }
.meta { font-size: 0.76rem; color: var(--muted); }
.meta b { font-weight: 600; color: var(--ink); }
.ind { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 14px; display: grid; gap: 10px; }
.ph { font-size: 0.85rem; color: var(--muted); font-style: italic; border-left: 3px solid var(--line); padding-left: 10px; }
select { font: inherit; font-size: 0.85rem; color: var(--ink); background: var(--surface); border: 1px solid var(--line); border-radius: 6px; padding: 3px 6px; }
li.open { list-style: none; margin-left: -1.2em; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 14px; max-width: none; }
li.open[data-has="1"] { border-left: 4px solid var(--accent); }
.cmt { display: grid; gap: 4px; margin-top: 10px; }
.cmt > span:first-child { font-size: 0.76rem; letter-spacing: 0.05em; text-transform: uppercase; color: var(--muted); font-weight: 600; }
textarea { font: inherit; font-size: 0.95rem; color: var(--ink); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; padding: 8px 10px; width: 100%; box-sizing: border-box; resize: vertical; min-height: 4.5em; }
.who { font-size: 0.76rem; color: var(--muted); }
.tools { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 18px; }
.tools button { font: inherit; padding: 7px 14px; border-radius: 6px; border: 1px solid var(--accent); background: var(--surface); color: var(--accent); cursor: pointer; }
.tools span { color: var(--muted); font-size: 0.88rem; }
#copyOut { font-family: var(--mono); font-size: 0.78rem; }
`;

// Shared client helpers (plain ES5, no template literals so the string survives intact).
const COMMON_JS = String.raw`
var DATA = JSON.parse(document.getElementById('data').textContent);
var $ = function (id) { return document.getElementById(id); };
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
var LV = DATA.levels;
function tone(st) { var i = LV.indexOf(st); return i >= 0 ? 'l' + (i + 1) : st === 'no opportunity' ? 'no' : 'ne'; }
function chip(st) { return el('span', 'chip ' + tone(st), st); }
function actById(id) { for (var i = 0; i < DATA.activities.length; i++) if (DATA.activities[i].id === id) return DATA.activities[i]; return null; }
function actIndex(id) { for (var i = 0; i < DATA.activities.length; i++) if (DATA.activities[i].id === id) return i; return -1; }
function learnerActs(L) { return L.activities.slice().sort(function (a, b) { return actIndex(a.activity) - actIndex(b.activity); }); }
function ctInd() { return DATA.frameworks[0].indicators; }
function sysEntries() { return DATA.frameworks[1].entries; }
function actLabel(id) { var a = actById(id); return a.date + ', ' + a.page + ' (' + a.sim + '): ' + a.title; }
function evById(cell, id) { for (var i = 0; i < cell.evidence.length; i++) if (cell.evidence[i].id === id) return cell.evidence[i]; return null; }
function evItem(ev) {
  var li = el('li', 'ev');
  li.appendChild(el('div', '', ev.description));
  var m = el('div', 'meta');
  var parts = [['kind ', ev.kind + ' ' + (DATA.evidenceKinds[ev.kind] || '')], ['assistance ', ev.assistance], ['records ', ev.seq.join(', ')], ['', ev.page + ', ' + ev.date]];
  parts.forEach(function (p, i) { if (i) m.appendChild(document.createTextNode('  |  ')); if (p[0]) m.appendChild(document.createTextNode(p[0])); m.appendChild(el('b', '', p[1])); });
  li.appendChild(m);
  if (ev.claimKind) {
    var c = el('div', 'meta');
    c.appendChild(document.createTextNode('Offered for a claim of kind '));
    c.appendChild(el('b', '', ev.claimKind));
    c.appendChild(document.createTextNode(': ' + (ev.bearsOnClaim ? 'bears on that claim' : 'does not bear on that claim') + '. Statement ' + ev.statementId + ' (' + ev.wordingStatus + '): "' + ev.statementText + '"'));
    li.appendChild(c);
  }
  return li;
}
function evList(cell, ids) {
  if (!ids.length) { return el('p', 'muted', 'No evidence items recorded in this activity.'); }
  var ul = el('ul', 'evs');
  ids.forEach(function (id) { var e = evById(cell, id); if (e) ul.appendChild(evItem(e)); });
  return ul;
}
function levelled(L, ind) {
  var out = [];
  learnerActs(L).forEach(function (c) { var r = c.ratings[ind]; if (r && LV.indexOf(r.state) >= 0) out.push({ act: c.activity, level: r.state }); });
  return out;
}
function changeText(L, ind) {
  var lv = levelled(L, ind);
  if (!lv.length) return 'no level yet';
  if (lv.length === 1) return 'one activity with a level';
  var f = lv[0].level, l = lv[lv.length - 1].level;
  return f === l ? 'same level across ' + lv.length + ' activities' : 'moved from ' + f + ' to ' + l;
}
function stripFor(L, ind) {
  var s = el('span', 'strip'); s.setAttribute('aria-hidden', 'true');
  DATA.activities.forEach(function (a) {
    var c = null; L.activities.forEach(function (x) { if (x.activity === a.id) c = x; });
    var i = el('i', c ? tone(c.ratings[ind].state) : ''); if (!c) i.style.visibility = 'hidden'; s.appendChild(i);
  });
  return s;
}
function latest(L, ind) { var a = learnerActs(L); return a[a.length - 1].ratings[ind]; }
function ratingBlock(cell, ind) {
  var r = cell.ratings[ind], box = el('div', 'act');
  var head = el('div', 'row');
  head.appendChild(el('strong', '', actLabel(cell.activity)));
  head.appendChild(chip(r.state));
  head.appendChild(el('span', 'tiny', 'rule ' + r.rule + ' in ' + r.ruleSet));
  box.appendChild(head);
  box.appendChild(evList(cell, r.evidence));
  return box;
}
`;

const COMMENTS_JS = String.raw`
(function () {
  var IDS = __IDS__, KEY = '__KEY__', db = null, timers = {}, pending = 0, saveErr = false, state = {};
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function setStatus() {
    var s = $('status'); s.classList.toggle('bad', saveErr || db === false);
    s.textContent = saveErr ? 'Not saved: use Copy all comments' : db === null ? 'Connecting…' : db === false ? 'Saving unavailable here: use Copy all comments' : pending ? 'Saving…' : 'Comments saved';
  }
  function mark(id) { var li = $(id); if (li) li.setAttribute('data-has', state[id] && state[id].text.trim() ? '1' : '0'); var w = $('w-' + id); if (w) w.textContent = state[id] && state[id].at && state[id].text.trim() ? 'Last saved ' + state[id].at.slice(0, 16).replace('T', ' ') + ' UTC' : ''; }
  function touch(id, text) {
    state[id] = { text: text, at: new Date().toISOString() };
    lsSet(KEY, JSON.stringify(state)); mark(id);
    if (!db) return;
    clearTimeout(timers[id]); if (!timers[id]) pending++;
    timers[id] = setTimeout(function () {
      timers[id] = 0;
      db.doc('comments/' + id).set({ text: state[id].text, at: state[id].at }).then(function () { pending--; setStatus(); }, function () { pending--; saveErr = true; setStatus(); });
    }, 800);
    setStatus();
  }
  try { var d = JSON.parse(lsGet(KEY) || '{}'); for (var k in d) if (IDS.indexOf(k) >= 0 && d[k] && typeof d[k].text === 'string') state[k] = d[k]; } catch (e) {}
  IDS.forEach(function (id) {
    var t = $('c-' + id); if (!t) return;
    if (state[id]) t.value = state[id].text; mark(id);
    t.addEventListener('input', function () { touch(id, t.value); });
  });
  $('copyBtn').addEventListener('click', function () {
    var lines = IDS.filter(function (id) { return state[id] && state[id].text.trim(); }).map(function (id) { return id + ': ' + state[id].text.trim(); });
    var text = lines.join('\n\n') || '(no comments yet)', box = $('copyOut'); box.hidden = false; box.value = text; box.rows = Math.min(16, lines.length * 3 + 2);
    var done = function () { $('copyBtn').textContent = 'Copied'; }, sel = function () { box.focus(); box.select(); $('copyBtn').textContent = 'Select the text below and copy it'; };
    try { navigator.clipboard.writeText(text).then(done, sel); } catch (e) { sel(); }
  });
  setStatus();
  var giveUp = setTimeout(function () { if (db === null) { db = false; setStatus(); } }, 10000);
  if (window.claude && window.claude.use) {
    window.claude.use('db').then(function (x) {
      clearTimeout(giveUp);
      if (!x) { db = false; setStatus(); return; }
      db = x; setStatus();
      x.collection('comments').onSnapshot(function (snap) {
        snap.docs.forEach(function (doc) {
          var v = doc.data(), id = doc.id, t = $('c-' + id);
          if (!v || !t || timers[id]) return;
          if (state[id] && state[id].at && v.at && String(state[id].at) > String(v.at)) return;
          state[id] = { text: String(v.text || ''), at: String(v.at || '') };
          if (document.activeElement !== t) t.value = state[id].text;
          mark(id);
        });
      }, function () { saveErr = true; setStatus(); });
    }, function () { clearTimeout(giveUp); db = false; setStatus(); });
  } else { clearTimeout(giveUp); db = false; setStatus(); }
})();
`;

const DASH_JS = String.raw`
(function () {
  var selCT = null, selSY = null;
  function build() {
    var tb = $('ctBody'), hr = $('ctHead');
    ctInd().forEach(function (i) { var th = el('th', '', i.id + ' ' + i.short); th.setAttribute('scope', 'col'); th.title = i.name; hr.appendChild(th); });
    DATA.learners.forEach(function (L) {
      var tr = el('tr'); var th = el('th', '', L.id); th.setAttribute('scope', 'row'); tr.appendChild(th);
      ctInd().forEach(function (i) {
        var td = el('td'), b = el('button', 'cellbtn'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
        var r = latest(L, i.id);
        b.setAttribute('aria-label', L.id + ', ' + i.id + ' ' + i.name + ': ' + r.state + ', ' + changeText(L, i.id) + ', draft rules');
        b.appendChild(chip(r.state)); b.appendChild(stripFor(L, i.id));
        b.appendChild(el('span', 'tiny', changeText(L, i.id))); b.appendChild(el('span', 'tiny', 'draft rules'));
        b.addEventListener('click', function () { showCT(L, i, b); });
        td.appendChild(b); tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    var sh = $('syHead'), sb = $('syBody');
    sysEntries().forEach(function (e) { var th = el('th', '', e.name); th.setAttribute('scope', 'col'); sh.appendChild(th); });
    DATA.learners.forEach(function (L) {
      var tr = el('tr'); var th = el('th', '', L.id); th.setAttribute('scope', 'row'); tr.appendChild(th);
      sysEntries().forEach(function (e) {
        var n = 0, acts = 0; L.activities.forEach(function (c) { var k = c.systems[e.id].length; n += k; if (k) acts++; });
        var td = el('td'), b = el('button', 'cellbtn'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-label', L.id + ', ' + e.name + ': ' + n + ' evidence items in ' + acts + ' activities');
        b.appendChild(el('strong', '', n + (n === 1 ? ' item' : ' items')));
        b.appendChild(el('span', 'tiny', acts + (acts === 1 ? ' activity' : ' activities')));
        b.addEventListener('click', function () { showSY(L, e, b); });
        td.appendChild(b); tr.appendChild(td);
      });
      sb.appendChild(tr);
    });
  }
  function press(cur, b) { if (cur) cur.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-pressed', 'true'); return b; }
  function showCT(L, i, b) {
    selCT = press(selCT, b);
    var p = $('ctDetail'); clear(p); p.hidden = false;
    var h = el('div', 'row'); h.appendChild(el('h3', '', L.id + ' · ' + i.id + ' ' + i.name)); h.appendChild(el('span', 'tiny', 'every rating here is from draft rules (' + DATA.ruleSet + ')')); p.appendChild(h);
    learnerActs(L).forEach(function (c) { p.appendChild(ratingBlock(c, i.id)); });
  }
  function showSY(L, e, b) {
    selSY = press(selSY, b);
    var p = $('syDetail'); clear(p); p.hidden = false;
    p.appendChild(el('h3', '', L.id + ' · ' + e.name));
    p.appendChild(el('p', 'muted', 'Evidence only. This profile has no levels.'));
    learnerActs(L).forEach(function (c) {
      var box = el('div', 'act'); box.appendChild(el('strong', '', actLabel(c.activity)));
      box.appendChild(evList(c, c.systems[e.id])); p.appendChild(box);
    });
  }
  build();
})();
`;

const CARD_JS = String.raw`
(function () {
  var sel = $('who');
  DATA.learners.forEach(function (L) { var o = el('option', '', L.id); o.value = L.id; sel.appendChild(o); });
  function pick() { for (var i = 0; i < DATA.learners.length; i++) if (DATA.learners[i].id === sel.value) return DATA.learners[i]; return DATA.learners[0]; }
  function render() {
    var L = pick();
    $('who-sum').textContent = L.summary + ' Present in ' + L.activities.length + ' of ' + DATA.activities.length + ' activities.';
    var ct = $('ctCard'); clear(ct);
    ctInd().forEach(function (i) {
      var s = el('section', 'ind'); s.id = 'i-' + i.id.replace('.', '-');
      var h = el('div', 'row'); h.appendChild(el('h3', '', i.id + ' ' + i.name)); s.appendChild(h);
      var cur = el('div', 'row'); cur.appendChild(el('span', 'muted', 'Current:')); cur.appendChild(chip(latest(L, i.id).state));
      cur.appendChild(el('span', 'muted', changeText(L, i.id))); cur.appendChild(el('span', 'tiny', 'draft rules (' + DATA.ruleSet + ')')); cur.appendChild(stripFor(L, i.id)); s.appendChild(cur);
      s.appendChild(el('p', 'ph', 'descriptor shown here verbatim once unit C0 lands'));
      learnerActs(L).forEach(function (c) { s.appendChild(ratingBlock(c, i.id)); });
      ct.appendChild(s);
    });
    var sy = $('syCard'); clear(sy);
    sysEntries().forEach(function (e) {
      var s = el('section', 'ind'); s.appendChild(el('h3', '', e.name));
      var any = 0; L.activities.forEach(function (c) { any += c.systems[e.id].length; });
      s.appendChild(el('p', 'muted', any + (any === 1 ? ' evidence item' : ' evidence items') + ' across all activities. Evidence only; no level.'));
      learnerActs(L).forEach(function (c) {
        if (!c.systems[e.id].length) return;
        var box = el('div', 'act'); box.appendChild(el('strong', '', actLabel(c.activity))); box.appendChild(evList(c, c.systems[e.id])); s.appendChild(box);
      });
      sy.appendChild(s);
    });
  }
  sel.addEventListener('change', render);
  render();
})();
`;

const DASH_Q = [
  'Each cell shows the latest rating state, a three-block strip for the three activities, one line on change, and the words "draft rules". Is that the right amount at a glance? What would you remove or add?',
  'Change is read as "moved from Exploring to Analyzing" or "same level across 3 activities". Is that how you want change over time to read, or would you rather see the per-activity states with dates in the cell?',
  'The two states with no level are drawn as dashed labels: "no opportunity" (the activity never offered it) and "not enough evidence" (it was offered, too little was recorded). Are the difference and the words clear enough for a teacher?',
  'Learners are listed in a fixed order by anonymised id and never sorted by level; there is no total and no overall figure. Is any other ordering or grouping needed (for example by group), and would you want a filter by activity or simulation?',
  'Level tones are one teal ramp, from pale to deeper, with the level named in text on every chip. Does anything on this page still read as good or bad, or as grading a learner?',
  'The systems profile shows a count of evidence items per entry, with no levels. Is a count the right form, or would you rather see only whether an entry has any evidence?',
  'Selecting a cell shows the evidence in plain words with its assistance state, the record sequence numbers, the page and the date. Is that the right depth, and are the sequence numbers useful to a teacher or only to us?',
  'Wildfire and flood activities sit in one table, and ratings are taken from the latest activity the learner took part in. Should the class view be per activity or per simulation instead?',
  'Where a rating rests only on evidence given after prompts or cues, the cell shows nothing special; the assistance state appears only in the detail. Should the cell itself carry a marker for that?',
];
const CARD_Q = [
  'The card opens with the current state for each indicator and the change line, then lists the evidence by activity in time order. Is that the order a teacher would read it in, or should the evidence come first?',
  'Each rating carries its rule id and "ct-rules-1 (draft)". Is the rule id useful to a teacher, or should it be reduced to the words "draft rules"?',
  'The line "descriptor shown here verbatim once unit C0 lands" marks where the Carnegie–ETS descriptor for the level will sit. Should it sit under the indicator heading, as here, or beside each activity\'s state?',
  'Evidence items show kind, assistance state, record sequence numbers, page and date. Which of these would a teacher want, and which should be hidden behind a "details" fold?',
  'For an item offered for a claim, the card says which kind of claim it was offered for and whether it bears on it. Is "bears on that claim" / "does not bear on that claim" clear and fair to the learner?',
  'Systems reasoning is a separate section of evidence with no levels, placed after the nine indicators. Should it come first, sit beside the indicators, or be a separate page?',
  'Some indicators read "no opportunity" for an activity. Should the card explain, per activity, which indicators that activity could have offered, so a teacher can see why?',
  'The learner selector at the top is only for this sketch. In use, would a teacher open a card from the class view, or would you want to compare two learners side by side?',
];

function questions(prefix, list) {
  const items = list.map((q, i) => {
    const id = prefix + (i + 1);
    return `<li class="open" id="${id}"><p><strong>${id}.</strong> ${esc(q)}</p><label class="cmt"><span>Your comment</span><textarea id="c-${id}" rows="3" aria-label="Comment on ${id}"></textarea></label><span class="who" id="w-${id}"></span></li>`;
  });
  return `<h2 id="questions">Questions for you</h2><p class="muted">Each comment saves as you type. If saving is unavailable here, use Copy all comments at the foot of the page.</p><ul>${items.join('')}</ul>`;
}

function shell({ title, nav, body, ids, key, js, data }) {
  const navHtml = nav.map(([h, t]) => `<a href="#${h}">${esc(t)}</a>`).join('');
  const comments = COMMENTS_JS.replace('__IDS__', JSON.stringify(ids)).replace('__KEY__', key);
  return `<title>${esc(title)}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600&family=JetBrains+Mono:wght@400;500&display=swap">
<style>${CSS}</style>

<div class="bar"><div class="in">
  <nav aria-label="Sections">${navHtml}</nav>
  <span class="status" id="status" role="status">Connecting…</span>
</div></div>
<div class="wrap">
  <main>${body}</main>
  <div class="tools">
    <button type="button" id="copyBtn">Copy all comments</button>
    <span>A fallback if saving is unavailable: paste the copied text into the Claude Code session.</span>
  </div>
  <textarea id="copyOut" hidden readonly aria-label="All comments as text"></textarea>
</div>

<script type="application/json" id="data">${embed(data)}</script>
<script>
${COMMON_JS}
${js}
${comments}
</script>
`;
}

const LEGEND = `<div class="legend" role="group" aria-label="Legend">
  <span class="chip l1">Exploring</span><span class="chip l2">Analyzing</span><span class="chip l3">Integrating</span><span class="chip l4">Extending</span>
  <span class="chip no">no opportunity</span><span class="chip ne">not enough evidence</span>
</div>
<p class="muted">The four level tones run from pale to deeper only to show order; they are not good and bad. <b>no opportunity</b>: the activity never offered a place to show this indicator. <b>not enough evidence</b>: it was offered, but too little was recorded to rate it. Every rating comes from draft rules (<code>ct-rules-1 (draft)</code>); none is approved.</p>`;

export function buildPages(data) {
  const qd = DASH_Q.map((_, i) => 'D' + (i + 1));
  const ql = CARD_Q.map((_, i) => 'L' + (i + 1));
  const dashBody = `<h1>Class view: critical thinking and systems reasoning</h1>
<p class="notice" role="note">${esc(NOTICE)}</p>
<p>Learners down the side, the nine critical thinking indicators across. Each cell shows the latest rating state, a strip of the three activities in time order, and one line on change. Select a cell to see the evidence it rests on. There is no ranking, no total and no overall score.</p>
${LEGEND}
<h2 id="ct">Critical thinking</h2>
<div id="ctHost" class="tw"><table><thead><tr id="ctHead"><th scope="col">Learner</th></tr></thead><tbody id="ctBody"></tbody></table></div>
<div class="panel" id="ctDetail" role="region" aria-live="polite" aria-label="Evidence for the selected cell" hidden></div>
<h2 id="systems">Systems reasoning: a profile of evidence, no levels</h2>
<p class="muted">Counts of evidence items per learner across all activities. Nothing here is a level, and this profile is never combined with the critical thinking ratings above.</p>
<div class="tw"><table><thead><tr id="syHead"><th scope="col">Learner</th></tr></thead><tbody id="syBody"></tbody></table></div>
<div class="panel" id="syDetail" role="region" aria-live="polite" aria-label="Evidence for the selected entry" hidden></div>
${questions('D', DASH_Q)}`;
  const cardBody = `<h1>Learner card</h1>
<p class="notice" role="note">${esc(NOTICE)}</p>
<div class="row"><label for="who">Learner (sketch only):</label><select id="who"></select></div>
<p id="who-sum" class="muted"></p>
${LEGEND}
<h2 id="ct">Critical thinking</h2>
<div id="ctCard" style="display:grid;gap:12px"></div>
<h2 id="systems">Systems reasoning: a profile of evidence, no levels</h2>
<p class="muted">Evidence items grouped by activity. This profile is never combined with the critical thinking ratings above.</p>
<div id="syCard" style="display:grid;gap:12px"></div>
${questions('L', CARD_Q)}`;
  const nav = [['ct', 'Critical thinking'], ['systems', 'Systems reasoning'], ['questions', 'Questions']];
  return {
    'dashboard.html': shell({ title: 'Class View Sketch', nav, body: dashBody, ids: qd, key: 'ct-sketch-dash-draft', js: DASH_JS, data }),
    'learner-card.html': shell({ title: 'Learner Card Sketch', nav, body: cardBody, ids: ql, key: 'ct-sketch-card-draft', js: CARD_JS, data }),
  };
}

export function generate({ input = DEFAULT_INPUT, outDir = DEFAULT_OUT } = {}) {
  const data = JSON.parse(fs.readFileSync(input, 'utf8'));
  const pages = buildPages(data);
  fs.mkdirSync(outDir, { recursive: true });
  const written = [];
  for (const name of Object.keys(pages).sort()) {
    const file = path.join(outDir, name);
    fs.writeFileSync(file, pages[name].replace(/\r\n/g, '\n'));
    written.push(file);
  }
  return written;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const opt = (f) => { const i = a.indexOf(f); return i >= 0 ? path.resolve(a[i + 1]) : undefined; };
  for (const f of generate({ input: opt('--in'), outDir: opt('--out') })) console.log('wrote ' + path.relative(ROOT, f));
}
