// Tests for the plan 010 unit C2 sketch generator. Writes only under os.tmpdir().
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { generate, DEFAULT_INPUT } from './pedagogy-ct-sketch.mjs';

const FORBIDDEN = ['correct', 'incorrect', 'wrong', 'failed', 'mistake', 'properly'];
const NO_RATING = ['no opportunity', 'not enough evidence'];
const LEVELS = ['Exploring', 'Analyzing', 'Integrating', 'Extending'];
const jsonText = fs.readFileSync(DEFAULT_INPUT, 'utf8');
const data = JSON.parse(jsonText);

function run() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct-sketch-'));
  generate({ outDir: dir });
  return { dashboard: fs.readFileSync(path.join(dir, 'dashboard.html'), 'utf8'), card: fs.readFileSync(path.join(dir, 'learner-card.html'), 'utf8') };
}

test('both pages are byte-identical on two runs', () => {
  const a = run(), b = run();
  assert.equal(a.dashboard, b.dashboard);
  assert.equal(a.card, b.card);
  assert.ok(!a.dashboard.includes('\r') && !a.card.includes('\r'));
});

test('every rating has an evidence item or is a no-rating state, and carries the draft rule set', () => {
  let n = 0;
  for (const l of data.learners) for (const c of l.activities) {
    const ids = new Set(c.evidence.map((e) => e.id));
    for (const ind of data.frameworks[0].indicators) {
      const r = c.ratings[ind.id];
      assert.ok(r, `${l.id} ${c.activity} ${ind.id} has a rating entry`);
      assert.equal(r.ruleSet, 'ct-rules-1 (draft)');
      assert.ok(r.rule);
      assert.ok(LEVELS.includes(r.state) || NO_RATING.includes(r.state));
      if (LEVELS.includes(r.state)) { assert.ok(r.evidence.length >= 1, `${l.id} ${c.activity} ${ind.id}`); assert.equal(r.level, r.state); }
      for (const id of r.evidence) assert.ok(ids.has(id), `${id} exists`);
      n++;
    }
  }
  assert.ok(n > 0);
});

test('evidence items carry the required fields', () => {
  for (const l of data.learners) for (const c of l.activities) for (const e of c.evidence) {
    assert.ok(e.id && e.description && /^E[1-9]$/.test(e.kind) && e.page && e.date);
    assert.ok(data.assistanceStates.includes(e.assistance), e.assistance);
    assert.ok(Array.isArray(e.seq) && e.seq.length > 0 && e.seq.every(Number.isInteger));
    if (e.claimKind) { assert.ok(data.claimKinds.includes(e.claimKind)); assert.equal(typeof e.bearsOnClaim, 'boolean'); }
  }
});

test('both frameworks, a wildfire and a flood activity are present', () => {
  const ids = data.frameworks.map((f) => f.id);
  assert.deepEqual(ids, ['critical-thinking', 'systems-reasoning']);
  assert.equal(data.frameworks[0].indicators.length, 9);
  assert.ok(data.activities.some((a) => a.sim === 'wildfire'));
  assert.ok(data.activities.some((a) => a.sim === 'flood'));
  const { dashboard, card } = run();
  for (const p of [dashboard, card]) { assert.match(p, /Critical thinking/); assert.match(p, /Systems reasoning/); }
});

test('no forbidden word appears in either page or in the JSON', () => {
  const { dashboard, card } = run();
  for (const [name, text] of [['dashboard', dashboard], ['card', card], ['json', jsonText]]) {
    const low = text.toLowerCase();
    for (const w of FORBIDDEN) assert.ok(!low.includes(w), `${name} contains "${w}"`);
  }
});

test('no systems-profile entry carries a level', () => {
  assert.equal(data.frameworks[1].hasLevels, false);
  for (const l of data.learners) for (const c of l.activities) {
    assert.deepEqual(Object.keys(c.systems).sort(), data.frameworks[1].entries.map((e) => e.id).sort());
    for (const v of Object.values(c.systems)) { assert.ok(Array.isArray(v)); v.forEach((x) => assert.equal(typeof x, 'string')); }
  }
  assert.ok(!/"systems"[^]*?"level"/.test(JSON.stringify(data.learners.map((l) => l.activities.map((c) => c.systems)))));
});

test('the example shows the variety the sketch is for', () => {
  const states = (l) => l.activities.flatMap((c) => Object.values(c.ratings).map((r) => r.state));
  assert.ok(data.learners.length >= 4 && data.learners.length <= 5);
  assert.ok(data.learners.some((l) => states(l).includes('no opportunity')));
  assert.ok(data.learners.some((l) => states(l).filter((s) => s === 'not enough evidence').length >= 9));
  const moved = (l) => data.frameworks[0].indicators.some((i) => { const v = l.activities.map((c) => c.ratings[i.id].state).filter((s) => LEVELS.includes(s)); return v.length > 1 && v[0] !== v[v.length - 1]; });
  assert.ok(data.learners.filter(moved).length >= 2);
  assert.ok(data.learners.some((l) => !moved(l)));
});

test('each page has the notice, six to ten questions with comment fields, and an inline script that parses', () => {
  const { dashboard, card } = run();
  for (const [p, prefix] of [[dashboard, 'D'], [card, 'L']]) {
    assert.ok(p.includes('Sketch with invented learners. No ratings have been computed; rules are drafts.'));
    assert.ok(p.indexOf('Sketch with invented') < p.indexOf('Questions for you'));
    const ids = [...p.matchAll(new RegExp('<textarea id="c-(' + prefix + '\\d+)"', 'g'))].map((m) => m[1]);
    assert.ok(ids.length >= 6 && ids.length <= 10, `${prefix} has ${ids.length} questions`);
    assert.ok(p.includes("db.doc('comments/'") && p.includes("x.collection('comments')"));
    assert.ok(p.trimStart().startsWith('<title>') && !/<!doctype|<html|<head|<body/i.test(p));
    assert.match(p, /<meta name="claude:viewport-fit-sides" content="cover">/);
    assert.ok(!/\b(alert|confirm|prompt)\s*\(/.test(p));
    assert.ok(!/innerHTML/.test(p));
    const embedded = p.match(/<script type="application\/json" id="data">([^]*?)<\/script>/)[1];
    assert.ok(!embedded.includes('<'));
    assert.deepEqual(JSON.parse(embedded), data);
    const scripts = [...p.matchAll(/<script>([^]*?)<\/script>/g)].map((m) => m[1]);
    assert.equal(scripts.length, 1);
    for (const s of scripts) assert.doesNotThrow(() => new Function(s));
  }
});
