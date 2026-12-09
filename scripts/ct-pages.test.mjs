// Tests for the plan 010 unit C9 page generator (scripts/ct-pages.mjs). Input: the
// demonstration report built by the replay from the repository's own record fixtures
// (scripts/ct-pages-fixtures/demo-report.json). Writes only under os.tmpdir().
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPages, checkFile, generate, PAGE_NAMES } from './ct-pages.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const INPUT = path.join(HERE, 'ct-pages-fixtures/demo-report.json');
const file = JSON.parse(fs.readFileSync(INPUT, 'utf8'));
const contractsTs = fs.readFileSync(path.join(HERE, '../packages/contracts/src/rubrics/critical-thinking.ts'), 'utf8');
const FORBIDDEN = ['correct', 'incorrect', 'wrong', 'failed', 'mistake', 'properly', 'fair', 'confounded'];
const LEVEL_WORDS = ['Exploring', 'Analyzing', 'Integrating', 'Extending'];
const dataOf = (html) => JSON.parse(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/.exec(html)[1]);
const run = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ct-pages-')); const w = generate({ input: INPUT, outDir: d }); return { d, w }; };

test('three pages, written only into --out, byte-identical on two runs', () => {
  const a = run(), b = run();
  assert.deepEqual(fs.readdirSync(a.d).sort(), Object.values(PAGE_NAMES).sort());
  for (const n of Object.values(PAGE_NAMES)) {
    const x = fs.readFileSync(path.join(a.d, n), 'utf8');
    assert.equal(x, fs.readFileSync(path.join(b.d, n), 'utf8'));
    assert.ok(!x.includes('\r'));
  }
});

test('fragments like the sketch pages: no doctype, html, head or body tag; no innerHTML; embedded JSON has no "<"', () => {
  for (const [name, html] of Object.entries(buildPages(file))) {
    assert.ok(!/<!doctype|<html|<head|<body/i.test(html), name);
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(html), name);
    const raw = /<script type="application\/json" id="data">([\s\S]*?)<\/script>/.exec(html)[1];
    assert.ok(!raw.includes('<'), name);
    assert.ok(!/https?:\/\//.test(html.replace(/<script type="application[\s\S]*?<\/script>/, '')), name + ' loads nothing from elsewhere');
  }
});

test('no forbidden word in any page, apart from the progression\'s own descriptors shown verbatim', () => {
  const descriptors = file.rules.flatMap((r) => r.cells.map((c) => c.text));
  for (const [name, html] of Object.entries(buildPages(file))) {
    let low = html;
    for (const t of descriptors) low = low.split(JSON.stringify(t).slice(1, -1)).join('');
    low = low.toLowerCase();
    for (const w of FORBIDDEN) assert.ok(!low.includes(w), `${name} contains "${w}"`);
  }
});

test('no "draft rules" in the class view; the card words the rule set status and never shows the rule id as the label', () => {
  const p = buildPages(file);
  assert.ok(!p[PAGE_NAMES.class].includes('draft rules'));
  const card = p[PAGE_NAMES.card];
  // Named edit, plan 020, decisions review round 3 (2026-12-09), item RS3-limits (unit RS4, docs/completion/020-RS4.md):
  // rulesWords now also reads the set's `approved` record; was
  //   assert.ok(card.includes("function rulesWords() { return DATA.ruleSet.status + ' rules'; }"));
  // Its words are tested by running it in the RS4 test below; here, only that it reads the status.
  assert.ok(/function rulesWords\(\) \{[^\n]*DATA\.ruleSet[^\n]*s\.status \+ ' rules'/.test(card));
  assert.ok(card.includes("el('span', 'rulesnote', rulesWords())"));
  // the draft wording comes from the data's status
  const draft = structuredClone(file); draft.ruleSet.status = 'draft';
  assert.equal(dataOf(buildPages(draft)[PAGE_NAMES.card]).ruleSet.status, 'draft');
});

test('rule id and rule set version stay in the embedded data and in the reference detail', () => {
  const card = buildPages(file)[PAGE_NAMES.card];
  const d = dataOf(card);
  assert.ok(card.includes("'Rule: ' + r.rule") && card.includes("'Rule set: ' + r.ruleSet.id + ' version ' + r.ruleSet.version"));
  let n = 0;
  for (const l of d.report.learners) for (const s of [...l.activities, ...l.simulations]) for (const i of s.indicators.filter((x) => x.indicator.framework === 'critical-thinking')) {
    const r = i.rating; assert.ok(r, 'every critical thinking indicator has a rating'); n++;
    assert.ok(r.rule && r.ruleSet.id && Number.isInteger(r.ruleSet.version));
    if (r.state === 'level') { assert.ok(r.basis.length >= 1); assert.ok(d.rules.some((x) => x.id === r.rule)); }
  }
  assert.ok(n > 0);
});

test('a rating per simulation and per activity; class view filters per simulation and swaps to per activity', () => {
  const html = buildPages(file)[PAGE_NAMES.class];
  assert.ok(html.includes("'Per simulation'") && html.includes("'Per activity'") && html.includes('simSelect'));
  const d = dataOf(html);
  assert.ok(d.report.learners.some((l) => l.simulations.length === 2), 'one learner in two simulations');
  assert.ok(d.report.learners.some((l) => l.activities.filter((a) => a.activity.sim === 'wildfire-model').length >= 2), 'two activities in one simulation');
  for (const l of d.report.learners) for (const s of l.simulations) assert.equal(s.indicators.filter((i) => i.indicator.framework === 'critical-thinking').length, 9);
});

test('no totals, no overall figure, no sorting by level', () => {
  for (const name of [PAGE_NAMES.class, PAGE_NAMES.card]) {
    const html = buildPages(file)[name];
    const visible = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
    assert.ok(!/\b(total|overall|average|score|rank)/i.test(visible), name);
  }
  const js = buildPages(file)[PAGE_NAMES.class];
  assert.ok(!/learners\.sort|LV\.indexOf[^;]*sort/.test(js));
  const ids = dataOf(js).report.learners.map((l) => l.learner.id);
  assert.deepEqual(ids, [...ids].sort());
});

test('the systems page: its own page, no level word, no rating, count with opportunity, no-opportunity as its own state', () => {
  const html = buildPages(file)[PAGE_NAMES.systems];
  for (const w of LEVEL_WORDS) assert.ok(!html.includes(w), w);
  const d = dataOf(html);
  assert.ok(!JSON.stringify(d).includes('"rating"') && !JSON.stringify(d).includes('"rule"'));
  assert.ok(d.profile.length > 0 && d.profile.every((p) => p.level === undefined && p.state === undefined && typeof p.opportunity === 'boolean'));
  assert.ok(html.includes("'chip no', 'no opportunity'"));
  assert.ok(html.includes("' pieces'") && html.includes('activities that offered it'));
  assert.ok(!buildPages(file)[PAGE_NAMES.class].includes('systems-reasoning.html#'), 'class view cells do not carry the profile');
  assert.ok(d.profile.some((p) => !p.opportunity), 'the demonstration has an entry no activity offered');
});

test('evidence items: icon with accessible label, date stamp, assistance tag chip, sequence markers', () => {
  const html = buildPages(file)[PAGE_NAMES.card];
  for (const piece of ["setAttribute('role', 'img')", "setAttribute('aria-label', (KIND[it.kind]", "el('time', 'stamp'", "el('span', 'tag a-' + it.assistance", "el('span', 'seq', '#' + n)", 'data-seq', 'data-session']) assert.ok(html.includes(piece), piece);
  const d = dataOf(html);
  for (const k of ['E1', 'E15']) assert.ok(d.evidenceKinds.some((x) => x.id === k));
  for (const it of d.report.items) assert.ok(it.seqs.length >= 1 && it.sessionId && typeof it.at === 'number');
});

test('beside each activity title: how many of the nine indicators it could offer (from the ratings)', () => {
  const html = buildPages(file)[PAGE_NAMES.card];
  assert.ok(html.includes("' of ' + CT.indicators.length + ' indicators offered'"));
  const d = dataOf(html);
  const a2p1 = d.report.learners[0].activities.find((a) => a.activity.page === 'a2p1');
  const offered = a2p1.indicators.filter((i) => i.indicator.framework === 'critical-thinking' && i.rating.state !== 'no-opportunity').length;
  assert.equal(offered, 1, 'the flood page offers one of nine in these fixtures');
});

test('each level shows the rubric descriptor verbatim, as in the contracts table', () => {
  const html = buildPages(file)[PAGE_NAMES.card];
  assert.ok(html.includes("el('span', 'desc-text', c.text)"));
  const d = dataOf(html);
  assert.ok(d.rules.length > 0);
  for (const r of d.rules) {
    assert.ok(r.cells.length > 0);
    for (const c of r.cells) assert.ok(contractsTs.includes(JSON.stringify(c.text)), `${c.part} ${c.level} is verbatim`);
  }
  // every level rating's rule has its cells embedded
  for (const l of d.report.learners) for (const s of [...l.activities, ...l.simulations]) for (const i of s.indicators)
    if (i.rating && i.rating.state === 'level') assert.ok(d.rules.find((x) => x.id === i.rating.rule).cells.length > 0);
});

test('navigation: class overview to a card and back; systems page links; no side-by-side comparison', () => {
  const p = buildPages(file);
  assert.ok(p[PAGE_NAMES.class].includes("'learner-card.html#'"));
  assert.ok(p[PAGE_NAMES.card].includes("back.href = 'class-view.html'") && p[PAGE_NAMES.card].includes("'systems-reasoning.html#'"));
  assert.ok(p[PAGE_NAMES.systems].includes("'learner-card.html#'"));
  assert.ok(!/side.by.side|compare/i.test(p[PAGE_NAMES.card].replace(/<script type="application[\s\S]*?<\/script>/, '')));
});

test('no opportunity and not enough evidence keep their own outlined styles and words', () => {
  const html = buildPages(file)[PAGE_NAMES.class];
  assert.ok(/\.chip\.no \{[^}]*dashed/.test(html) && /\.chip\.ne \{[^}]*dotted/.test(html));
  assert.ok(html.includes("'no opportunity'") && html.includes("'not enough evidence'"));
});

test('a file that is not a report file is refused', () => {
  assert.throws(() => checkFile({ format: 'x' }), /not a hazbot-ct-report\/1 file/);
  assert.throws(() => checkFile({ ...file, report: { ...file.report, ruleSet: { id: 'a', version: 9 } } }), /differs/);
  assert.throws(() => generate({ input: INPUT }), /--out/);
});

// Plan 020, unit RS4 (the owner's "RS3-limits: fix both as a small unit", decisions review round 3, 2026-12-09;
// docs/completion/020-RS4.md): the report file carries the rule set's `approved` record (rule set 3's twelve rules the
// owner approved on 2026-12-09), and the pages say so. The two page functions are run as the page runs them.
test('RS4: a rule set with an approved record: the card says how many rules and when; the reference marks an approved rule', () => {
  const rs3 = JSON.parse(fs.readFileSync(path.join(HERE, '../packages/reporting/rules/ct-rules-3.json'), 'utf8'));
  assert.equal(rs3.approved.rules.length, 12);
  const withApproval = structuredClone(file);
  withApproval.ruleSet.approved = rs3.approved;
  const card = buildPages(withApproval)[PAGE_NAMES.card];
  assert.deepEqual(dataOf(card).ruleSet.approved, rs3.approved);
  const pick = (name, html) => new RegExp('^function ' + name + '\\(.*$', 'm').exec(html)[0];
  const words = (html, data, id) => new Function('DATA', pick('rulesWords', html) + '\n' + pick('ruleApproval', html) + '\nreturn [rulesWords(), ruleApproval(' + JSON.stringify(id) + ')];')(data);
  assert.deepEqual(words(card, withApproval, rs3.approved.rules[0]), ['reviewed rules (12 approved by the owner on 2026-12-09, the others not)', ' (approved by the owner on 2026-12-09)']);
  assert.deepEqual(words(card, withApproval, '1.1-exploring-asked-a-question'), ['reviewed rules (12 approved by the owner on 2026-12-09, the others not)', '']);
  // Without the record (rule set 2, this fixture), as before.
  assert.equal('approved' in file.ruleSet, false);
  assert.deepEqual(words(buildPages(file)[PAGE_NAMES.card], file, rs3.approved.rules[0]), ['reviewed rules', '']);
  // A set approved whole says "approved rules", as the dashboard.
  const whole = structuredClone(withApproval); whole.ruleSet.status = 'approved';
  assert.equal(words(buildPages(whole)[PAGE_NAMES.card], whole, 'x')[0], 'approved rules');
  // The reference line carries it; no forbidden word reaches a page with the owner's answer embedded.
  assert.ok(card.includes("'Rule: ' + r.rule + ruleApproval(r.rule)"));
  for (const html of Object.values(buildPages(withApproval))) {
    let low = html;
    for (const t of withApproval.rules.flatMap((r) => r.cells.map((c) => c.text))) low = low.split(JSON.stringify(t).slice(1, -1)).join('');
    for (const w of FORBIDDEN) assert.ok(!low.toLowerCase().includes(w), w);
  }
  // A malformed record is refused.
  const bad = structuredClone(withApproval); bad.ruleSet.approved = { on: '2026-12-09' };
  assert.throws(() => checkFile(bad), /approved/);
});

