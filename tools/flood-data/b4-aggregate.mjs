#!/usr/bin/env node
// Plan 015 unit B4: aggregates (counts, quartiles) and rule-based types from the student-level lab-features.csv.
// Reads  /Users/chaddorsey/hazbot-data/flood/analysis/b4-out/lab-features.csv   (student-level, data side)
// Writes /Users/chaddorsey/hazbot-data/flood/analysis/b4-out/lab-types.csv      (student-level: student_id, placement, type)
//        /Users/chaddorsey/hazbot-data/flood/analysis/b4-out/b4-aggregates.md   (aggregates only, markdown tables; paste into the repo doc)
// Counts of 1 to 4 print as "fewer than 5"; count columns end in " (n)". Deterministic. Run: node tools/flood-data/b4-aggregate.mjs
import fs from 'node:fs';
const OUT = '/Users/chaddorsey/hazbot-data/flood/analysis/b4-out';
const lines = fs.readFileSync(`${OUT}/lab-features.csv`, 'utf8').trim().split('\n');
const head = lines[0].split(',');
const rows = lines.slice(1).map(l => { const c = l.split(','); const o = {}; head.forEach((h, i) => { o[h] = c[i] === '' ? null : c[i]; }); return o; });
const num = (r, k) => (r[k] === null ? null : Number(r[k]));
const bool = (r, k) => r[k] === 'true';
const PL = ['a2p5', 'a3p2'];
const sup = n => (n >= 1 && n <= 4 ? 'fewer than 5' : String(n));
const q = (xs, p) => { const a = xs.filter(x => x !== null && !Number.isNaN(x)).sort((x, y) => x - y); if (!a.length) return null; const pos = (a.length - 1) * p; const lo = Math.floor(pos), hi = Math.ceil(pos); return a[lo] + (a[hi] - a[lo]) * (pos - lo); };
const fmt = x => (x === null ? 'n/a' : (Math.round(x * 10) / 10).toString());
const quart = xs => `${fmt(q(xs, .5))} (${fmt(q(xs, .25))} to ${fmt(q(xs, .75))})`;

// ---- types: first rule that matches
const sameSetup = r => num(r, 'n_templates_started') <= 1 && (num(r, 'rain_start_max') - num(r, 'rain_start_min')) < 0.2;
const TYPES = [
  ['L1', 'looked, did not run', r => !bool(r, 'ran')],
  ['L2', 'ran and watched, changed no control', r => num(r, 'n_slider') + num(r, 'n_pulldown') === 0],
  ['L3', 'compared two conditions', r => bool(r, 'compared_conditions')],
  ['L4', 'one run, rain changed while it ran', r => num(r, 'n_runs') === 1 && num(r, 'n_slider_while_running') > 0],
  ['L5', 'one run, set up before it started', r => num(r, 'n_runs') === 1],
  ['L6', 'ran again under the same set-up', r => sameSetup(r)],
  ['L7', 'changed several things at once', r => true],
];
const TYPE_RULES = {
  L1: 'a Lab-model event of any kind, but no StartedModel',
  L2: 'at least one start, and no slider or pulldown event (droplet buttons, stops and reloads may occur)',
  L3: 'at least one pair of runs that differ in exactly one control (water table, or rain by at least 0.2): the flag compared_conditions',
  L4: 'exactly one run (a stretch between reloads or visits holding a start), and a rain-slider move while the run was open',
  L5: 'exactly one run, with a slider or pulldown event but none while it ran',
  L6: 'two or more runs, no one-control pair, and all runs started on one water table with rain values within 0.2 of each other',
  L7: 'everything else: two or more runs and no one-control pair, but the runs differ (more than one control at once, or two water tables with rain also changed)',
};
for (const r of rows) r.type = TYPES.find(t => t[2](r))[0];

const out = [];
const P = s => out.push(s);
const table = (hdr, body) => { P('| ' + hdr.join(' | ') + ' |'); P('|' + hdr.map(() => '---').join('|') + '|'); for (const b of body) P('| ' + b.join(' | ') + ' |'); P(''); };
const by = pl => rows.filter(r => r.placement === pl);
const cnt = (rs, f) => rs.filter(f).length;

P('## students with any event on the placement'); table(['placement', 'students with any event (n)'], PL.map(p => [p, sup(by(p).length)]));
P('## core counts');
const hdr = ['measure', ...PL.map(p => `${p} (n)`)];
const core = [
  ['students with any Lab-model event', r => true],
  ['students who pressed Start (ran)', r => bool(r, 'ran')],
  ['students with a slider move', r => num(r, 'n_slider') > 0],
  ['students with a pulldown change', r => num(r, 'n_pulldown') > 0],
  ['students who clicked Follow water droplet', r => num(r, 'n_follow') > 0],
  ['students who clicked Stop following', r => num(r, 'n_stop_following') > 0],
  ['students with a reload', r => num(r, 'n_reloaded') > 0],
  ['students with a manual reload (not caused by the pulldown)', r => num(r, 'n_reload_manual') > 0],
  ['students with a pause (StoppedModel)', r => num(r, 'n_stopped') > 0],
  ['students with a return (more than one visit)', r => num(r, 'n_visits') > 1],
  ['students with a slider move other than rain', r => num(r, 'n_slider_other') > 0],
];
table(hdr, core.map(([n, f]) => [n, ...PL.map(p => sup(cnt(by(p), f)))]));
P('## totals of events by kind');
const tot = k => PL.map(p => by(p).reduce((a, r) => a + num(r, k), 0));
table(hdr, [['starts', 'n_started'], ['stops', 'n_stopped'], ['reloads', 'n_reloaded'], ['reloads caused by the pulldown', 'n_reload_by_pulldown'], ['manual reloads', 'n_reload_manual'], ['slider moves', 'n_slider'], ['slider moves while a run was open', 'n_slider_while_running'], ['pulldown changes', 'n_pulldown'], ['Follow water droplet', 'n_follow'], ['Stop following', 'n_stop_following']].map(([n, k]) => [n, ...tot(k).map(x => String(x))]));
P('## distributions among students who ran: median (first to third quartile); students > 0');
const ranOnly = pl => by(pl).filter(r => bool(r, 'ran'));
const dist = [['starts (StartedModel)', 'n_started'], ['runs (reset-segments with a start)', 'n_runs'], ['stops', 'n_stopped'], ['reloads', 'n_reloaded'], ['slider moves', 'n_slider'], ['pulldown changes', 'n_pulldown'], ['Follow water droplet clicks', 'n_follow'], ['distinct rain values run under (0.1 bins)', 'rain_run_distinct'], ['visits', 'n_visits'], ['wall time on the model (s)', 'wall_s'], ['seconds to first start in its visit', 'time_to_first_start_s'], ['seconds the model was running, closed runs', 'running_s']];
table(['feature', ...PL.map(p => `${p}: median (Q1 to Q3); > 0 (n)`)], dist.map(([n, k]) => [n, ...PL.map(p => { const rs = ranOnly(p); const xs = rs.map(r => num(r, k)); return `${quart(xs)}; ${sup(xs.filter(x => x !== null && x > 0).length)} of ${rs.length}`; })]));
P('## same, all students with any event (starts per student, including zero)');
table(['feature', ...PL.map(p => `${p}: median (Q1 to Q3)`)], [['starts', 'n_started'], ['wall time (s)', 'wall_s']].map(([n, k]) => [n, ...PL.map(p => quart(by(p).map(r => num(r, k) ?? 0)))]));
P('## starts per student, histogram (students who ran)');
const hb = x => (x >= 6 ? '6+' : String(x));
table(['starts', ...PL.map(p => `${p} (n)`)], ['1', '2', '3', '4', '5', '6+'].map(b => [b, ...PL.map(p => sup(ranOnly(p).filter(r => hb(num(r, 'n_started')) === b).length))]));

P('## water table (a2p5 only): starting water level');
const a = ranOnly('a2p5');
table(['measure', 'a2p5 (n)'], [
  ['ran (denominator)', String(a.length)],
  ['first run at Low', sup(cnt(a, r => (r.first_template || '').includes('-low')))],
  ['first run at Medium', sup(cnt(a, r => (r.first_template || '').includes('-medium')))],
  ['first run at High', sup(cnt(a, r => (r.first_template || '').includes('-high')))],
  ['ran under Low at least once', sup(cnt(a, r => num(r, 'n_started_low') > 0))],
  ['ran under Medium at least once', sup(cnt(a, r => num(r, 'n_started_medium') > 0))],
  ['ran under High at least once', sup(cnt(a, r => num(r, 'n_started_high') > 0))],
  ['ran under exactly 1 level', sup(cnt(a, r => num(r, 'n_templates_started') === 1))],
  ['ran under exactly 2 levels', sup(cnt(a, r => num(r, 'n_templates_started') === 2))],
  ['ran under all 3 levels', sup(cnt(a, r => num(r, 'n_templates_started') === 3))],
  ['ran under Low and High (the two ends)', sup(cnt(a, r => num(r, 'n_started_low') > 0 && num(r, 'n_started_high') > 0))],
  ['pulldown: selected Low at least once', sup(cnt(by('a2p5'), r => num(r, 'n_pulldown_low') > 0))],
  ['pulldown: selected Medium at least once', sup(cnt(by('a2p5'), r => num(r, 'n_pulldown_medium') > 0))],
  ['pulldown: selected High at least once', sup(cnt(by('a2p5'), r => num(r, 'n_pulldown_high') > 0))],
]);
P('## rain slider (both placements), among students who ran');
const rainRows = [
  ['moved the rain slider at all (among students who ran)', r => num(r, 'n_slider') > 0],
  ['rain slider reached 0.1 or lower', r => num(r, 'rain_slider_min_end') !== null && num(r, 'rain_slider_min_end') <= 0.1],
  ['rain slider reached 0.9 or higher', r => num(r, 'rain_slider_max_end') !== null && num(r, 'rain_slider_max_end') >= 0.9],
  ['both ends (0.1 or lower and 0.9 or higher)', r => num(r, 'rain_slider_min_end') !== null && num(r, 'rain_slider_min_end') <= 0.1 && num(r, 'rain_slider_max_end') >= 0.9],
  ['ran under rain values spanning at least 0.2 (varied_rain)', r => bool(r, 'varied_rain')],
  ['ran under 2 or more rain values (0.1 bins)', r => num(r, 'rain_run_distinct') >= 2],
  ['ran under 3 or more rain values (0.1 bins)', r => num(r, 'rain_run_distinct') >= 3],
  ['moved the slider while a run was open', r => num(r, 'n_slider_while_running') > 0],
];
table(['measure', ...PL.map(p => `${p} (n)`)], [['denominator: students who ran', ...PL.map(p => String(ranOnly(p).length))], ...rainRows.map(([n, f]) => [n, ...PL.map(p => sup(cnt(ranOnly(p), f)))])]);
P('## first run: starting rain value (students who ran)');
const rb = r => { const x = num(r, 'first_rain'); return x === null ? 'unknown' : x >= 0.9 ? '0.9 to 1' : x >= 0.45 && x <= 0.55 ? '0.45 to 0.55' : x < 0.45 ? 'below 0.45' : 'other (0.55 to 0.9)'; };
table(['first run rain', ...PL.map(p => `${p} (n)`)], ['0.9 to 1', '0.45 to 0.55', 'below 0.45', 'other (0.55 to 0.9)', 'unknown'].map(b => [b, ...PL.map(p => sup(ranOnly(p).filter(r => rb(r) === b).length))]));

P('## order of actions (students who ran)');
const ord = [
  ['changed a control (slider or pulldown) before the first start', r => bool(r, 'changed_before_first_start')],
  ['changed a control after the first start', r => bool(r, 'changed_after_first_start')],
  ['both: changed before and after the first start', r => bool(r, 'changed_before_first_start') && bool(r, 'changed_after_first_start')],
  ['ran first, changed nothing before, changed after', r => !bool(r, 'changed_before_first_start') && bool(r, 'changed_after_first_start')],
  ['changed before, never changed after', r => bool(r, 'changed_before_first_start') && !bool(r, 'changed_after_first_start')],
  ['no control change at all', r => !bool(r, 'changed_before_first_start') && !bool(r, 'changed_after_first_start')],
  ['first Lab-model event was a Start', r => r.first_event === 'StartedModel'],
  ['first Lab-model event was a slider move', r => r.first_event === 'SliderChanged'],
  ['first Lab-model event was a pulldown change', r => r.first_event === 'PulldownChanged'],
  ['first Lab-model event was a button', r => r.first_event === 'ButtonClicked'],
  ['first Lab-model event was another (reload, stop)', r => !['StartedModel', 'SliderChanged', 'PulldownChanged', 'ButtonClicked'].includes(r.first_event)],
  ['clicked Follow water droplet before the first start', r => num(r, 'follow_before_first_start') > 0],
  ['clicked Follow water droplet after the first start', r => num(r, 'follow_after_first_start') > 0],
];
table(['measure', ...PL.map(p => `${p} (n)`)], [['denominator: students who ran', ...PL.map(p => String(ranOnly(p).length))], ...ord.map(([n, f]) => [n, ...PL.map(p => sup(cnt(ranOnly(p), f)))])]);
P('## droplet use (students who ran)');
const dr = r => num(r, 'n_follow');
table(['Follow clicks', ...PL.map(p => `${p} (n)`)], [['0', f => dr(f) === 0], ['1', f => dr(f) === 1], ['2', f => dr(f) === 2], ['3 to 5', f => dr(f) >= 3 && dr(f) <= 5], ['6 to 10', f => dr(f) >= 6 && dr(f) <= 10], ['11 or more', f => dr(f) >= 11]].map(([b, f]) => [b, ...PL.map(p => sup(cnt(ranOnly(p), f)))]));

P('## flags (all students with any event; and among those who ran)');
const flags = ['ran', 'varied_water_table', 'ran_all_three_water_levels', 'varied_rain', 'compared_conditions', 'watched_droplet', 'followed_several_droplets', 'changed_before_first_start', 'changed_after_first_start'];
table(['flag', ...PL.flatMap(p => [`${p} true (n)`, `${p} of (n)`])], flags.map(f => [f, ...PL.flatMap(p => { const rs = by(p).filter(r => r[f] !== null); return [sup(cnt(rs, r => bool(r, f))), String(rs.length)]; })]));
P('## flags among students who ran');
table(['flag', ...PL.flatMap(p => [`${p} true (n)`, `${p} of (n)`])], flags.slice(1).map(f => [f, ...PL.flatMap(p => { const rs = ranOnly(p).filter(r => r[f] !== null); return [sup(cnt(rs, r => bool(r, f))), String(rs.length)]; })]));
P('## compared_conditions by control (students who ran)');
table(['measure', ...PL.map(p => `${p} (n)`)], [['compared on water table (a pair differing only in water level)', r => num(r, 'n_onefactor_pairs_water') > 0], ['compared on rain (a pair differing only in rain by 0.2 or more)', r => num(r, 'n_onefactor_pairs_rain') > 0], ['two or more runs at all', r => num(r, 'n_runs') >= 2]].map(([n, f]) => [n, ...PL.map(p => sup(cnt(ranOnly(p), f)))]));

P('## types');
table(['type', 'name', 'rule (first that matches)', ...PL.map(p => `${p} (n)`)], TYPES.map(([id, nm]) => [id, nm, TYPE_RULES[id], ...PL.map(p => sup(by(p).filter(r => r.type === id).length))]));
table(['denominator', ...PL.map(p => `${p} (n)`)], [['students with any event', ...PL.map(p => String(by(p).length))]]);

P('## link to the Flood Explorer (all students with any Lab event on the placement)');
for (const p of PL) {
  const rs = by(p); const fe = p === 'a2p5' ? 'a2p6' : 'a3p4';
  const ran = rs.filter(r => bool(r, 'ran')), fer = rs.filter(r => bool(r, 'fe_ran'));
  P(`### ${p} then ${fe}`);
  table(['measure', `${p} (n)`], [
    ['students with any Lab event (denominator)', String(rs.length)],
    ['ran the Lab model and ran the Flood Explorer (first Simulation start on ' + fe + ')', sup(cnt(rs, r => bool(r, 'ran') && bool(r, 'fe_ran')))],
    ['  of those: first Lab start before first Flood Explorer run', sup(cnt(rs, r => r.lab_start_before_fe_first_run === 'true'))],
    ['  of those: first Lab start at or after first Flood Explorer run', sup(cnt(rs, r => r.lab_start_before_fe_first_run === 'false'))],
    ['ran the Lab model, no Flood Explorer run on ' + fe, sup(cnt(rs, r => bool(r, 'ran') && !bool(r, 'fe_ran')))],
    ['any Lab event but no start, ran the Flood Explorer', sup(cnt(rs, r => !bool(r, 'ran') && bool(r, 'fe_ran')))],
    ['any Lab event but no start, no Flood Explorer run', sup(cnt(rs, r => !bool(r, 'ran') && !bool(r, 'fe_ran')))],
  ]);
}
fs.writeFileSync(`${OUT}/lab-types.csv`, 'student_id,placement,type\n' + rows.map(r => `${r.student_id},${r.placement},${r.type}`).join('\n') + '\n');
fs.writeFileSync(`${OUT}/b4-aggregates.md`, out.join('\n'));
console.log(out.join('\n'));
