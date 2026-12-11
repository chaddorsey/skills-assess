import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';
import { REVEAL_SIMS, FLOOD_TABLE_FILE, REPEATED_RUNS_KEYS, checkReveal, deriveAvailability, loadContext, pagesOf, floodPagesFromPagesJson, renderSheet, requirements, run, summarise } from './pedagogy-reveal.mjs';

const W = 'wildfire-model', F = 'flooding-model';
const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const docOf = (sim) => JSON.parse(readRoot(REVEAL_SIMS[sim].reveal));
const ctxW = loadContext(W), ctxF = loadContext(F);
const ctxOf = (sim) => (sim === W ? ctxW : ctxF);
const has = (errs, re) => assert.ok(errs.some((e) => re.test(e)), errs.join('\n') || '(no errors)');
const entry = (doc, id) => doc.entries.find((x) => x.id === id);
const fullOn = (doc, id) => entry(doc, id).availableOn.filter((a) => a.offers === 'all').map((a) => a.page);
const { WILDFIRE_PAGE_TABLE } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/wildfire-page-table.ts')).href);

test('the repository reveal files pass the check', () => {
  assert.deepEqual(checkReveal(docOf(W), ctxW), []);
  assert.deepEqual(checkReveal(docOf(F), ctxF), []);
});

test('every claim record has exactly one reveal entry, and every entry is a claim record', () => {
  for (const sim of [W, F]) {
    const ids = docOf(sim).entries.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual([...ids].sort(), ctxOf(sim).claims.claims.map((r) => r.id).sort());
  }
  const d = docOf(W);
  const gone = d.entries.splice(1, 1)[0];
  has(checkReveal(d, ctxW), new RegExp(`${gone.id} is a claim record with no reveal entry`));
  const d2 = docOf(W);
  d2.entries.push({ ...d2.entries[0] });
  has(checkReveal(d2, ctxW), new RegExp(`${d2.entries[0].id} has 2 entries`));
  const d3 = docOf(F);
  d3.entries.push({ ...d3.entries[0], id: 'ST-F-999' });
  has(checkReveal(d3, ctxF), /ST-F-999 has a reveal entry but is not a claim record/);
});

test('settings, tools, values, displays, outcomes, places and times must be in the vocabulary or the named list', () => {
  const d = docOf(W);
  entry(d, 'ST-W-001').vary[0].setting = 'humidity';
  entry(d, 'ST-W-006').read[0].display = 'smoke-plume';
  entry(d, 'ST-W-016').read[0].outcome = 'flame-height';
  entry(d, 'ST-W-018').read[0].at = ['canyon'];
  entry(d, 'ST-W-021').read[0].when = 'sunset';
  entry(d, 'ST-W-008').hold[1].values = ['Desert'];
  entry(d, 'ST-W-041').vary[0].tool = 'bulldozer-button';
  const errs = checkReveal(d, ctxW);
  has(errs, /ST-W-001 vary\[0\]: setting "humidity" is not in the wildfire vocabulary/);
  has(errs, /ST-W-006 read\[0\]: display "smoke-plume" is neither/);
  has(errs, /ST-W-016 read\[0\]: outcome "flame-height" is not in the wildfire vocabulary/);
  has(errs, /ST-W-018 read\[0\]: place "canyon"/);
  has(errs, /ST-W-021 read\[0\]: when "sunset" is not a named time/);
  has(errs, /ST-W-008 hold\[1\]: "Desert" is not one of terrain's values/);
  has(errs, /ST-W-041 vary\[0\]: tool "bulldozer-button" is not a control/);
  const f = docOf(F);
  entry(f, 'ST-F-005').vary[0].compare[0] = ['instant'];
  has(checkReveal(f, ctxF), /ST-F-005 vary\[0\]: "instant" is not one of storm-length's values/);
  const n = docOf(F);
  n.named.push({ id: 'gauge-1', kind: 'place', plain: 'x', basis: [{ kind: 'reading', reason: 'x' }] });
  has(checkReveal(n, ctxF), /named "gauge-1" is already in the vocabulary/);
});

// A second derivation, written apart from the script's: read the page table rows directly.
test('every page an entry lists as offering all has every setting value, tool and display it names (wildfire, from the table)', () => {
  const rows = new Map(WILDFIRE_PAGE_TABLE.map((r) => [r.id, r]));
  const d = docOf(W);
  let checked = 0;
  for (const x of d.entries) for (const a of (x.availableOn || []).filter((a) => a.offers === 'all')) {
    const r = rows.get(a.page);
    assert.ok(r, `${x.id}: ${a.page} is not in WILDFIRE_PAGE_TABLE`);
    const tools = [...(r.tools.fireLine ? ['fireline-button'] : []), ...(r.tools.helitack ? ['helitack-button'] : [])];
    const offered = (s, v) => (s === 'wind-speed' ? v >= r.offered['wind-speed'].min && v <= r.offered['wind-speed'].max : ['drought', 'vegetation', 'terrain'].includes(s) ? r.offered[s].includes(v) : true);
    for (const v of x.vary || []) {
      if (v.tool) { if (v.compare.flat().some((y) => y !== 'not used')) assert.ok(tools.includes(v.tool), `${x.id} on ${a.page}: no ${v.tool}`); }
      // Plan 012 G10b (2026-12-03): an anyTwo item (ST-W-001, any two drought levels) needs two of its groups offered.
      else if (v.anyTwo) assert.ok(v.compare.filter((g) => g.some((y) => offered(v.setting, y))).length >= 2, `${x.id} on ${a.page}: ${v.setting} offers fewer than two of its groups`);
      else for (const g of v.compare) assert.ok(g.some((y) => offered(v.setting, y)), `${x.id} on ${a.page}: ${v.setting} offers none of ${g}`);
    }
    // Plan 012 G5c (2026-12-03): a hold with several values means any one of them (ST-W-050: drought at Medium or
    // Severe), so the page must offer at least one; every hold before G5c named one value, for which this is the same.
    // Plan 012 G10b (2026-12-03): a tool held at not used (every claim that names no tool) needs no tool on the page.
    for (const h of x.hold || []) if (h.values) assert.ok(h.tool ? h.values.every((y) => y === 'not used') || tools.includes(h.tool) : h.values.some((y) => offered(h.setting, y)), `${x.id} on ${a.page}: hold ${h.setting ?? h.tool} at ${h.values.join(' or ')}`);
    for (const rd of x.read) assert.ok(rd.display === 'map' || r.displays.includes(rd.display), `${x.id} on ${a.page}: no display ${rd.display}`);
    checked++;
  }
  assert.ok(checked > 100, `only ${checked} page listings checked`);
});

test('every page an entry lists as offering all has every value, levee and display it names (flood, from pages.json and the documented defaults)', () => {
  const pages = new Map(floodPagesFromPagesJson(JSON.parse(readRoot('apps/activity/src/sims/flooding-model/pages.json'))).map((p) => [p.id, p]));
  for (const x of docOf(F).entries) for (const a of (x.availableOn || []).filter((a) => a.offers === 'all')) {
    const p = pages.get(a.page);
    for (const v of x.vary || []) for (const g of v.compare) assert.ok(g.some((y) => p.values[v.setting].includes(y)), `${x.id} on ${a.page}: ${v.setting}`);
    for (const h of x.hold || []) for (const y of h.values || []) assert.ok(p.values[h.setting].includes(y), `${x.id} on ${a.page}: hold ${h.setting} ${y}`);
    for (const rd of x.read) assert.ok(['map', 'time-slider', 'time-display'].includes(rd.display) || p.displays.includes(rd.display), `${x.id} on ${a.page}: ${rd.display}`);
  }
});

test('availability is what the tables give: literal pages for claims that need a rare value, tool or display', () => {
  const w = docOf(W), f = docOf(F);
  assert.deepEqual(fullOn(w, 'ST-W-037'), ['a5p5']); // severe drought and a fire line
  assert.deepEqual(fullOn(w, 'ST-W-044'), ['a5p5']);
  assert.deepEqual(fullOn(w, 'ST-W-041'), ['a4p4', 'a4p6', 'a5p5']); // tools and towns
  assert.deepEqual(fullOn(w, 'ST-W-024'), ['a3p4', 'a3p5', 'a4p6', 'a5p5']); // burn index
  assert.deepEqual(fullOn(w, 'ST-W-021'), ['a3p3', 'a3p4', 'a3p5', 'a4p4', 'a4p6', 'a5p5']); // Forest With Suppression
  assert.deepEqual(entry(w, 'ST-W-037').availableOn.filter((a) => a.offers === 'part').map((a) => [a.page, a.missing]), [['a4p4', ['drought Severe Drought']], ['a4p6', ['drought Severe Drought']]]);
  // Plan 020, unit PA3 (named edit; was with a4p7 and a5p4 in the lists below): a4p7 and a5p4 are retired into a4p5 and
  // a5p5 (contracts FLOOD_RETIRED_PAGES) and leave pages.json; a5p5 gains a5p4's timePeriodButtons=true.
  assert.deepEqual(fullOn(f, 'ST-F-010'), ['a2p6', 'a3p4', 'a4p5', 'a5p2', 'a5p5']); // gauges
  assert.deepEqual(fullOn(f, 'ST-F-019'), ['a4p5', 'a5p5']); // levees
  assert.deepEqual(fullOn(f, 'ST-F-029'), ['a5p5']); // extreme rain and levees
  // Plan 020, unit PA2 (named edit; was all five claims with fullOn [] "no page offers two maps"): a3p4 and a5p4 show the
  // Time Period buttons (pages.json timePeriodButtons=true), so they offer every map.
  // PA3 (named edit; was a3p4 and a5p4; ST-F-028 a5p4; ST-F-031 none): the buttons are now on a3p4 and a5p5, and a5p5
  // also has levees, so it reveals ST-F-031 in full (CG-15: "ST-F-028 and ST-F-031 then become reachable there").
  for (const id of ['ST-F-014', 'ST-F-015', 'ST-F-027']) assert.deepEqual(fullOn(f, id), ['a3p4', 'a5p5'], `${id}: the two pages with the buttons`);
  assert.deepEqual(fullOn(f, 'ST-F-028'), ['a5p5']); // extreme rain and every map (a3p4 has no extreme rain: part)
  assert.deepEqual(fullOn(f, 'ST-F-031'), ['a5p5']); // levees on the future map beside another map: the combined a5p5
  const d = docOf(W);
  entry(d, 'ST-W-037').availableOn.push({ page: 'a2p3', offers: 'all' });
  has(checkReveal(d, ctxW), /ST-W-037 availableOn differs from the page tables/);
});

test('the owner\'s rulings of 2026-12-03 (plan 012 G5c): ST-W-050 and ST-W-037 hold Shrub; a hold of several values is any one of them', () => {
  const w = docOf(W);
  assert.deepEqual(entry(w, 'ST-W-050').hold.filter((h) => h.setting === 'vegetation' || h.setting === 'drought'), [{ setting: 'vegetation', values: ['Shrub'] }, { setting: 'drought', values: ['Medium Drought', 'Severe Drought'] }]);
  assert.deepEqual(entry(w, 'ST-W-037').hold.filter((h) => h.setting === 'vegetation'), [{ setting: 'vegetation', values: ['Shrub'] }]);
  // a4p4 offers Medium Drought and not Severe Drought: the drought hold is met by Medium (any one of the values).
  assert.deepEqual(fullOn(w, 'ST-W-050'), ['a4p4', 'a4p6', 'a5p5']);
  const a4p4 = ctxW.pages.find((p) => p.id === 'a4p4');
  const hold = (values) => requirements({ hold: [{ setting: 'drought', values }], read: [] }, a4p4, w.named).find((r) => r.kind === 'hold');
  assert.deepEqual(hold(['Medium Drought', 'Severe Drought']), { kind: 'hold', ok: true, what: 'drought at Medium Drought or Severe Drought' });
  assert.deepEqual(hold(['Severe Drought']), { kind: 'hold', ok: false, what: 'drought at Severe Drought' });
  // a page offering no vegetation the hold names would not offer it (Shrub removed from a4p4's offers).
  const noShrub = { ...a4p4, values: { ...a4p4.values, vegetation: a4p4.values.vegetation.filter((v) => v !== 'Shrub') } };
  assert.deepEqual(deriveAvailability(entry(w, 'ST-W-050'), [noShrub], w.named), [{ page: 'a4p4', offers: 'part', missing: ['vegetation at Shrub'] }]);
});

test('repeatedRuns and owner_rulings (plan 012 G5c): data only, checked', () => {
  const w = docOf(W);
  assert.deepEqual(Object.keys(w.repeatedRuns).sort(), REPEATED_RUNS_KEYS);
  assert.equal(w.repeatedRuns.minimumRunsUnchanged, true);
  assert.equal(w.repeatedRuns.howMuchStronger, 'not decided');
  assert.match(w.owner_rulings[0], /"1\) keep; 2\) accept the noise but multiple ranks higher as evidence toward the appropriate critical thinking level; 3\)retire them"/);
  assert.equal(docOf(F).repeatedRuns, undefined); // flood's file is unchanged
  // No minimumRuns changed: every wildfire entry with conditions still names its own count.
  for (const x of w.entries.filter((x) => x.comparison && x.comparison !== 'within-run')) assert.ok(x.minimumRuns >= 2, x.id);
  const mut = (f) => { const d = docOf(W); f(d); return checkReveal(d, ctxW); };
  has(mut((d) => { d.repeatedRuns.minimumRunsUnchanged = false; }), /repeatedRuns.minimumRunsUnchanged is not true/);
  has(mut((d) => { d.repeatedRuns.howMuchStronger = 'twice'; }), /repeatedRuns.howMuchStronger is "twice", want "not decided"/);
  has(mut((d) => { d.repeatedRuns.weight = 2; }), /repeatedRuns has the fields basis,howMuchStronger,minimumRunsUnchanged,statement,weight/);
  has(mut((d) => { d.repeatedRuns.weight = 2; }), /repeatedRuns holds a number/);
  has(mut((d) => { d.repeatedRuns.statement = ''; }), /repeatedRuns has no statement/);
  has(mut((d) => { d.repeatedRuns.basis = [{ kind: 'reading', reason: 'x' }]; }), /repeatedRuns has no data basis/);
  has(mut((d) => { d.repeatedRuns.basis[0].quote = 'Repeats always agree.'; }), /repeatedRuns: quote not in docs\/completion\/012-G5b.md/);
  has(mut((d) => { d.owner_rulings = []; }), /owner_rulings is not a non-empty list of sentences/);
  has(mut((d) => { d.owner_rulings.push(3); }), /owner_rulings is not a non-empty list of sentences/);
  const md = renderSheet(w, ctxW);
  assert.match(md, /^\*\*Repeated runs \(the owner's ruling, 2026-12-03\)\.\*\* Repeated runs of the same comparison are stronger evidence than a single run of it/m);
  assert.match(md, /How much stronger: not decided\./);
  for (const r of w.owner_rulings) assert.ok(md.includes(`- ${r}`));
  assert.ok(!renderSheet(docOf(F), ctxF).includes('Repeated runs'));
});

test('summary counts and the claims no page can reveal', () => {
  const sw = summarise(docOf(W), ctxW), sf = summarise(docOf(F), ctxF);
  // Plan 012 G2b (2026-12-03): revealable 24 -> 27 and unknown 7 -> 8 (wildfire), revealable 21 -> 22 and unknown
  // 4 -> 5 (flood): the four approved statements ST-W-048 to 050 and ST-F-032; ST-W-048 and ST-F-032 are unknown.
  // Plan 012 G13b (2026-12-03): revealable 27 -> 26 and unknown 8 -> 7 (wildfire: ST-W-048 withdrawn); unknown 5 -> 4
  // (flood: ST-F-032 shortened to its first clause, now true in the model).
  // Plan 012 G5c (2026-12-03): cannot 4 -> 2 and unknown 7 -> 5 (wildfire: ST-W-023 and ST-W-029, both cannotShow and
  // unknown, retired by the owner).
  assert.deepEqual([sw.revealable.length, sw.cannot.length, sw.unknown.length, sw.nowhere.length], [26, 2, 5, 0]);
  assert.deepEqual(sw.cannot, ['ST-W-007', 'ST-W-038']);
  // Plan 015 A2c (2026-12-05): flood revealable 22 -> 23 (ST-F-034, through the gauge water-table proxy), cannot 0 -> 3
  // (ST-F-035, 036, 040: the owner's option 3), unknown 4 -> 8 (all four new claim records).
  // Plan 015 A2d (2026-12-05): cannot 3 -> 2 and unknown 8 -> 7: ST-F-040 held by the owner and taken out of the store.
  // Plan 018 unit 015-F2 (2026-12-05): revealable 23 -> 24 and unknown 7 -> 8: ST-F-042 (ST-F-032's reason), read through the graph after the rain ends.
  // Unit G4 (owner, 2026-12-08, P1 (a): ST-F-044 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was [24, 2, 8, 5] and cannot ['ST-F-035', 'ST-F-036']): cannot 2 -> 3 and unknown 8 -> 9, ST-F-044 (cannotShow, unknown).
  // Unit G4 (owner, 2026-12-08, P2 (a): ST-F-043 a claim record with a Lab reveal entry on a2p5; docs/completion/019-G4.md; was [24, 3, 9, 5] and cannot ['ST-F-035', 'ST-F-036', 'ST-F-044']): cannot 3 -> 4 and unknown 9 -> 10, ST-F-043.
  // Plan 020, unit PA2 (named edit; was [24, 4, 10, 5] and nowhere ['ST-F-014', 'ST-F-015', 'ST-F-027', 'ST-F-028',
  // 'ST-F-031']): nowhere 5 -> 1, since a3p4 and a5p4 show the Time Period buttons and reveal ST-F-014, 015, 027 (and
  // a5p4 ST-F-028) in full.
  // Unit CG2 (plan 020, 2026-12-09, CG1's best guesses CG-01, 02, 04, 11, 12, entered on the owner's standing instruction; docs/completion/020-CG2.md; was [24, 4, 10, 1]): revealable 24 -> 29, ST-F-012, 013, 016, 017 and 033 (two within-run conditions, three
  // see-counterpart; none unknown).
  // Plan 020, unit PA3 (named edit; was [29, 4, 10, 1] and nowhere ['ST-F-031']): the combined a5p5 (levees and the Time
  // Period buttons) reveals ST-F-031 in full, so nowhere 1 -> 0.
  assert.deepEqual([sf.revealable.length, sf.cannot.length, sf.unknown.length, sf.nowhere.length], [29, 4, 10, 0]);
  assert.deepEqual(sf.cannot, ['ST-F-035', 'ST-F-036', 'ST-F-043', 'ST-F-044']);
  assert.deepEqual(sf.nowhere, []);
});

test('a true claim needs conditions or cannotShow; an unknown claim needs settles; a known one has none', () => {
  const d = docOf(W);
  const x = entry(d, 'ST-W-006');
  delete x.vary; delete x.read; delete x.hold; delete x.availableOn; delete x.minimumRuns; x.basis = {};
  has(checkReveal(d, ctxW), /ST-W-006 is true in the model with neither reveal conditions nor cannotShow/);
  const d2 = docOf(W);
  delete entry(d2, 'ST-W-024').settles;
  entry(d2, 'ST-W-001').settles = { measure: 'x' };
  const errs = checkReveal(d2, ctxW);
  has(errs, /ST-W-024 is unknown in the model with no "settles"/);
  has(errs, /ST-W-001 is true in the model but has "settles"/);
});

test('minimumRuns is a positive integer, no fewer than the combinations the entry varies', () => {
  const d = docOf(F);
  entry(d, 'ST-F-008').minimumRuns = 0;
  entry(d, 'ST-F-019').minimumRuns = 1.5;
  entry(d, 'ST-F-028').minimumRuns = 4;
  const errs = checkReveal(d, ctxF);
  has(errs, /ST-F-008 minimumRuns 0 is not a positive integer/);
  has(errs, /ST-F-019 minimumRuns 1.5 is not a positive integer/);
  has(errs, /ST-F-028 minimumRuns 4 is fewer than the 8 combinations/);
});

test('a comparison between zones cannot vary wind or a tool; flood has no zones', () => {
  const d = docOf(W);
  entry(d, 'ST-W-006').comparison = 'zones';
  has(checkReveal(d, ctxW), /ST-W-006 compares zones but varies wind-speed/);
  const f = docOf(F);
  entry(f, 'ST-F-008').comparison = 'zones-or-runs';
  has(checkReveal(f, ctxF), /ST-F-008: flood has no zones/);
});

test('quotes must be in their sources, at the line the key names', () => {
  const d = docOf(W);
  entry(d, 'ST-W-001').basis.read[0].quote = 'A steep slope means nothing at all.';
  entry(d, 'ST-W-018').basis.vary[0].quote = 'Set grass and cactus';
  entry(d, 'ST-W-036').basis.vary[0].quote = 'Firelines work any time.';
  const k = entry(d, 'ST-W-016').basis.read[0];
  k.key = 'line 5';
  const errs = checkReveal(d, ctxW);
  has(errs, /ST-W-001 basis.read: quote not in docs\/pedagogy\/wildfire-model\/PAGES.md/);
  has(errs, /ST-W-018 basis.vary: quote not in MC-W-some-fuels-wont-burn's wildfire-model tested_by/);
  has(errs, /ST-W-036 basis.vary: quote not in tg:W:27815:1's expects/);
  has(errs, /ST-W-016 basis.read: quote is not at docs\/pedagogy\/wildfire-model\/PAGES.md line 5/);
});

test('cannotShow must quote a source; a pointer must name the counterpart G1 gives', () => {
  const d = docOf(W);
  entry(d, 'ST-W-038').basis.cannotShow = [{ kind: 'reading', reason: 'it seems so' }];
  entry(d, 'ST-W-012').seeCounterpart = 'ST-W-021';
  const errs = checkReveal(d, ctxW);
  has(errs, /ST-W-038 cannotShow is not quoted from a source/);
  has(errs, /ST-W-012 points at ST-W-021, which is not its counterpart/);
});

test('none of the forbidden words appears', () => {
  const d = docOf(F);
  entry(d, 'ST-F-019').read[0].what = 'whether the levee works properly';
  has(checkReveal(d, ctxF), /forbidden word "properly"/);
});

test('flood offers are derived from pages.json and the documented defaults', () => {
  const p = new Map(pagesOf(F).map((x) => [x.id, x]));
  assert.deepEqual(p.get('a1p7').values['rain-amount'], ['light', 'medium', 'heavy']);
  assert.deepEqual(p.get('a1p7').values['storm-length'], ['short', 'medium', 'long']);
  assert.deepEqual(p.get('a1p7').values['time-period'], ['past']);
  assert.deepEqual(p.get('a1p7').displays, ['maps', 'graph']);
  assert.equal(p.get('a1p7').leveesMax, 0);
  assert.deepEqual(p.get('a5p2').values['rain-amount'], ['light', 'medium', 'heavy', 'extreme']); // default extremeRain true
  assert.deepEqual(p.get('a5p2').values['storm-length'], ['short', 'medium', 'long', 'very long']); // default veryLongStorm true
  // Plan 020, unit PA2 (named edit; was a5p4 ['future'] and timePeriod 'present' for a3p4, 'future' for a5p4): pages.json
  // timePeriodButtons=true on a3p4 and a5p4 offers every map; a5p5 still offers only its preset's.
  // Plan 020, unit PA3 (named edit; was a5p4 every map, a5p5 ['future'], and nine pages): a5p4 and a4p7 are retired and
  // leave pages.json; a5p5 has a5p4's timePeriodButtons=true, so it offers every map.
  assert.equal(p.has('a5p4') || p.has('a4p7'), false);
  assert.deepEqual(p.get('a3p4').values['time-period'], ['past', 'present', 'future']);
  assert.deepEqual(p.get('a5p5').values['time-period'], ['past', 'present', 'future']);
  assert.equal(p.get('a4p5').leveesMax, 10);
  assert.equal(p.get('a5p5').leveesMax, 10);
  assert.deepEqual([...p.values()].map((x) => x.timePeriod), ['past', 'past', 'past', 'past, present, future', 'present', 'present', 'past, present, future']);
});

const floodTable = path.join(ROOT, FLOOD_TABLE_FILE);
test('the flood derivation agrees with FLOOD_PAGE_TABLE', { skip: existsSync(floodTable) ? false : `${FLOOD_TABLE_FILE} is on branch flood-facts, not on this branch; until the branches meet the offers come from pages.json and the INVENTORY defaults` }, async () => {
  const { FLOOD_PAGE_TABLE } = await import(pathToFileURL(floodTable).href);
  const mine = new Map(pagesOf(F).map((x) => [x.id, x]));
  // Plan 020, unit PA3 (named edit; was every row): the retired pages' rows (a4p7, a5p4) are kept in the table as the
  // facts of the pages old records name, but they are not in pages.json, so there is nothing to derive for them.
  for (const row of FLOOD_PAGE_TABLE.filter((r) => mine.has(r.id))) {
    const m = mine.get(row.id);
    for (const s of ['rain-amount', 'storm-length', 'starting-water-level', 'time-period']) assert.deepEqual(m.values[s], [...row.offered[s]], `${row.id} ${s}`);
    assert.equal(m.leveesMax, row.leveesMax, `${row.id} leveesMax`);
    assert.deepEqual(m.displays, [...row.displays], `${row.id} displays`);
  }
});

test('the sheets: one block and one Owner line per claim, and two runs give identical bytes', () => {
  const a = mkdtempSync(path.join(tmpdir(), 'reveal-a-')), b = mkdtempSync(path.join(tmpdir(), 'reveal-b-'));
  const r1 = run({ outDir: a }), r2 = run({ outDir: b });
  assert.deepEqual(r1.errs, []);
  for (const sim of [W, F]) {
    const f = path.basename(REVEAL_SIMS[sim].sheet);
    const x = readFileSync(path.join(a, f), 'utf8'), y = readFileSync(path.join(b, f), 'utf8');
    assert.equal(x, y);
    const n = ctxOf(sim).claims.claims.length;
    assert.equal((x.match(/^### ST-/gm) || []).length, n);
    assert.equal((x.match(/^- Owner: approve \| change:$/gm) || []).length, n);
  }
  assert.equal(r2.errs.length, 0);
});

// Plan 012 G10b: the owner's answer of 2026-12-03 on G6's readings, "Go with your recommendations on 1-6 above.".
test('the owner\'s rulings of 2026-12-03 (plan 012 G10b): either tool, tools held at not used, any two drought levels; checked', () => {
  const d = docOf(W);
  // Reading 1: ST-W-041 and ST-W-044 mark the helitack item either (before: together); availability unchanged.
  for (const id of ['ST-W-041', 'ST-W-044']) {
    const h = entry(d, id).vary.find((v) => v.tool === 'helitack-button');
    assert.equal(h.either, true, id);
    assert.equal(h.together, undefined, id);
  }
  assert.deepEqual(fullOn(d, 'ST-W-041'), ['a4p4', 'a4p6', 'a5p5']);
  assert.deepEqual(fullOn(d, 'ST-W-044'), ['a5p5']);
  // A page with one of the two tools meets an either pair (no page has only one today).
  const one = { ...ctxW.pages.find((p) => p.id === 'a4p4'), tools: ['fireline-button'] };
  const toolReqs = (page) => requirements(entry(d, 'ST-W-044'), page, d.named).filter((r) => r.what.startsWith('tool '));
  assert.deepEqual(toolReqs(one).map((r) => r.ok), [true, true]);
  assert.deepEqual(toolReqs({ ...one, tools: [] }).map((r) => r.ok), [false, false]);
  // Reading 2: every entry with conditions that names no tool holds both tools (at not used until 2026-12-04; held
  // the same since plan 012 R2, the owner's ruling 6: "Pairs of runs using the same tool can count as evidence.").
  const noTool = d.entries.filter((x) => x.comparison && ![...(x.vary || [])].some((v) => v.tool) && !(x.hold || []).some((h) => h.tool && h.values?.some((v) => v !== 'not used')));
  assert.deepEqual(noTool.map((x) => x.id), ['ST-W-001', 'ST-W-006', 'ST-W-008', 'ST-W-010', 'ST-W-011', 'ST-W-016', 'ST-W-018', 'ST-W-021', 'ST-W-024', 'ST-W-027', 'ST-W-028', 'ST-W-049']);
  for (const x of noTool) {
    for (const tool of ['fireline-button', 'helitack-button']) assert.ok(x.hold.some((h) => h.tool === tool && h.same === true && h.values === undefined), `${x.id} ${tool}`);
  }
  // R2: held the same needs no tool on the page (availability unchanged), and the ruling is recorded, the earlier one kept.
  for (const x of noTool) assert.deepEqual(requirements(x, { ...ctxW.pages.find((p) => p.id === 'a4p4'), tools: [] }, d.named).filter((r) => r.what.startsWith('tool ')), [], x.id);
  assert.ok(d.owner_rulings.some((r) => r.startsWith('The owner, 2026-12-04') && r.includes('"Pairs of runs using the same tool can count as evidence."')));
  assert.ok(d.owner_rulings.some((r) => r.startsWith('G10b reading 2, tools held:') && r.includes('[Superseded in part on 2026-12-04')));
  // Plan 012 R3: the owner's ruling 11 widens ruling 6 (same tool, different places); the holds stay `same: true`.
  assert.ok(d.owner_rulings.some((r) => r.includes('ruling 11') && r.includes('"1) Same tool different places -- the others not"')));
  assert.ok(d.owner_rulings.some((r) => r.includes('ruling 6') && r.includes("[Widened on 2026-12-04 by the owner's ruling 11")));
  // Reading 3: ST-W-001 compares four drought levels, any two; minimumRuns stays 2 and it is offered in full on every page.
  const st1 = entry(d, 'ST-W-001');
  assert.deepEqual(st1.vary[0].compare, [['No Drought'], ['Mild Drought'], ['Medium Drought'], ['Severe Drought']]);
  assert.equal(st1.vary[0].anyTwo, true);
  assert.equal(st1.minimumRuns, 2);
  assert.equal(fullOn(d, 'ST-W-001').length, 11);
  assert.ok(d.owner_rulings.some((r) => r.includes('"Go with your recommendations on 1-6 above."')));
  assert.ok(docOf(F).owner_rulings.some((r) => r.includes('"Go with your recommendations on 1-6 above."')));
  // The checks: either on a non-tool, or with different groups; either and together; anyTwo on two groups.
  const d2 = docOf(W);
  entry(d2, 'ST-W-044').vary[2].compare = [['used'], ['not used']];
  has(checkReveal(d2, ctxW), /ST-W-044 vary\[2\] either must be a tool joining a tool item before it with the same groups/);
  const d3 = docOf(W);
  entry(d3, 'ST-W-044').vary[2].together = true;
  has(checkReveal(d3, ctxW), /ST-W-044 vary\[2\] is marked both together and either/);
  const d4 = docOf(W);
  entry(d4, 'ST-W-006').vary[0].anyTwo = true;
  has(checkReveal(d4, ctxW), /ST-W-006 vary\[0\] anyTwo needs three or more groups/);
  // Without anyTwo, four groups need four runs.
  const d5 = docOf(W);
  delete entry(d5, 'ST-W-001').vary[0].anyTwo;
  has(checkReveal(d5, ctxW), /ST-W-001 minimumRuns 2 is fewer than the 4 combinations/);
});

// Plan 015 015-F1, item f4 (the owner's answer f4-reveal-026 of 2026-12-05: "Record the page as unable to reveal the
// claim; do not loosen the condition.").
test('f4: ST-F-026 records a5p2 as a page whose instruction cannot reveal it, and its condition still holds storm length', () => {
  const x = entry(docOf(F), 'ST-F-026');
  // Unit CG2 (plan 020, 2026-12-09, CG1's finding 4.1, a best guess; docs/completion/020-CG2.md; was ['a5p2']): + a5p4 and
  // a5p5, whose rainStrength makes extreme (0.01) weaker than heavy (0.0125).
  // Plan 020, unit PA3 (named edit; was ['a5p2', 'a5p4', 'a5p5']): a5p4 is retired into a5p5; its entry is removed.
  assert.deepEqual(x.instructionCannotReveal.map((c) => c.page), ['a5p2', 'a5p5']);
  assert.ok(x.hold.some((h) => h.setting === 'storm-length' && h.same === true));
  assert.deepEqual(x.vary.map((v) => [v.setting, v.compare, !!v.together]), [['rain-amount', [['heavy'], ['extreme']], false]]);
  assert.ok(fullOn(docOf(F), 'ST-F-026').includes('a5p2'));
  assert.match(renderSheet(docOf(F), ctxF), /The page's own instruction cannot reveal it[^\n]*a5p2/);
});

test('f4: instructionCannotReveal must name a listed page, say why and quote the instruction', () => {
  const d = docOf(F);
  entry(d, 'ST-F-026').instructionCannotReveal = [{ page: 'a9p9', why: '', basis: [{ kind: 'reading', reason: 'r' }] }];
  const errs = checkReveal(d, ctxF);
  has(errs, /ST-F-026 instructionCannotReveal\[0\]: page a9p9 is not in the entry's availableOn/);
  has(errs, /ST-F-026 instructionCannotReveal\[0\]: no why/);
  has(errs, /ST-F-026 instructionCannotReveal\[0\]: the instruction is not quoted/);
  const d2 = docOf(F);
  entry(d2, 'ST-F-026').instructionCannotReveal[0].basis[0].quote = 'Set the Amount of Rain to light';
  has(checkReveal(d2, ctxF), /ST-F-026 instructionCannotReveal\[0\]: quote not in docs\/pedagogy\/flooding-model\/PAGES.md/);
});

// ---- Plan 023, unit EC5: Evolution Readiness's reveal entries (checkEvoReveal) -------------------------------------
test('evo: one entry per claim; layers, events, controls, series, regions and pages in the vocabulary; availableOn derived', async () => {
  const { EVO_REVEAL, checkEvoReveal, loadEvoRevealContext } = await import('./pedagogy-reveal.mjs');
  const ctx = loadEvoRevealContext();
  const d = JSON.parse(readRoot(EVO_REVEAL.reveal));
  assert.deepEqual(checkEvoReveal(d, ctx), []);
  assert.deepEqual(d.entries.map((x) => x.id), ctx.claims.claims.map((c) => c.id));
  assert.equal(ctx.pages.length, 21);
  for (const x of d.entries) assert.ok(['events', 'state'].includes(x.layer), x.id);
  // Every one of the 21 pages offers some claim.
  assert.equal(new Set(d.entries.flatMap((x) => x.availableOn.map((a) => a.page))).size, 21);
});

test('evo: the check catches a name outside ER_EVENTS, ER_ANCHORS, ER_GRAPH_SERIES, ER_REGION_NAMES, a page outside the 21 and a missing layer', async () => {
  const { EVO_REVEAL, checkEvoReveal, loadEvoRevealContext } = await import('./pedagogy-reveal.mjs');
  const ctx = loadEvoRevealContext();
  const bad = (f) => { const d = JSON.parse(readRoot(EVO_REVEAL.reveal)); f(d); return checkEvoReveal(d, ctx).join('\n'); };
  assert.match(bad((d) => { d.entries[0].events.push('RunEnded'); }), /"RunEnded" is not in ER_EVENTS/);
  assert.match(bad((d) => { d.entries[0].controls.push('wind-speed'); }), /"wind-speed" is not in ER_ANCHORS/);
  assert.match(bad((d) => { d.entries.find((x) => x.read.some((r) => r.display === 'graph')).read.find((r) => r.display === 'graph').series.push('rain'); }), /"rain" is not in ER_GRAPH_SERIES/);
  assert.match(bad((d) => { d.entries[0].read[0].at = ['zone-1']; }), /"zone-1" is not in ER_REGION_NAMES/);
  assert.match(bad((d) => { d.entries[0].availableOn.push({ page: 'a11p1', offers: 'all' }); }), /a11p1 is not one of the 21/);
  assert.match(bad((d) => { delete d.entries[0].layer; }), /is not events or state/);
  assert.match(bad((d) => { d.entries[0].vary = [{ setting: 'rain', compare: [['Most'], ['Least']], together: false, either: false }]; }), /within-run and varies a setting/);
});

test('evo: a page lacking a display the entry reads offers it in part; a page lacking a setting it varies does not offer it', async () => {
  const { deriveEvoAvailability } = await import('./pedagogy-reveal.mjs');
  const pages = [{ page: 'p1', controls: [], displays: ['field'], settings: [] }, { page: 'p2', controls: [], displays: ['field', 'graph'], settings: ['rain'] }];
  const entry = { vary: [], hold: [], read: [{ display: 'field' }, { display: 'graph' }], controls: [] };
  assert.deepEqual(deriveEvoAvailability(entry, ['p1', 'p2'], pages), [{ page: 'p1', offers: 'part', missing: ['display graph'] }, { page: 'p2', offers: 'all' }]);
  assert.deepEqual(deriveEvoAvailability({ ...entry, vary: [{ setting: 'rain' }] }, ['p1', 'p2'], pages), [{ page: 'p2', offers: 'all' }]);
});
