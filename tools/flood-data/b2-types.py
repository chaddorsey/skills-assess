#!/usr/bin/env python3
"""Plan 015, unit B2: interaction types (rule-based), a k-means check, and per-student stability across pages.

Reads  /Users/chaddorsey/hazbot-data/flood/analysis/b2-out/features.csv   (written by b2-features.test.ts; student-level)
Writes /Users/chaddorsey/hazbot-data/flood/analysis/b2-out/types.csv      (student-level: opaque id, page, type, cluster)
       /Users/chaddorsey/hazbot-data/flood/analysis/b2-out/b2-aggregates.json (counts only)
       docs/analysis/flood-data/B2-interactions.md, from tools/flood-data/b2-interactions.template.md (aggregates only:
       a count of 1 to 4 is written "fewer than 5"; count columns end in " (n)").
Pure standard library (no numpy on this machine). Deterministic: the k-means seed is fixed and every iteration order
is sorted. Run:  python3 -I tools/flood-data/b2-types.py   [--stdout]
"""
import csv, json, math, random, re, sys
from pathlib import Path

ROOT = Path('/Users/chaddorsey/hazbot-data/flood/analysis/b2-out')
HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
SEED = 15_02
PAGES = ['a1p7', 'a2p1', 'a2p6', 'a3p4', 'a4p5', 'a4p7', 'a5p2', 'a5p4', 'a5p5']

rows = list(csv.DictReader(open(ROOT / 'features.csv')))
rows.sort(key=lambda r: (r['opaque'], PAGES.index(r['page'])))
def v(r, k):
    x = r[k]
    return None if x == '' else float(x)
def i(r, k):
    return int(float(r[k] or 0))

# ---------------------------------------------------------------- rule-based types (first rule that matches)
TYPES = [
    ('T1', 'did not run, did not look', 'no run started on the page, and no tab, layer, time-slider, setting or levee event'),
    ('T2', 'looked or set up without running', 'no run started, but at least one tab, layer, time-slider, setting or levee event'),
    ('T3', 'ran, but no outcome on record as seen', 'at least one run started, and no run was seen: none ended naturally, no abandoned run was cut past its peak (L3, condition A), and no run left open had been paused past its peak'),
    ('T4', 'designed with levees iteratively', 'at least two runs started with levees in place, and the levees changed between runs (a levee difference between consecutive runs, or a levee removed and another placed)'),
    ('T5', 'varied one factor and watched both runs', 'at least one pair of runs readable under L3 (natural end, or cut past its peak) that differ in exactly one setting'),
    ('T6', 'changed several things at once', 'two or more distinct set-ups among the runs started, and no one-factor pair among the runs readable under L3'),
    ('T7', 'repeated one set-up', 'one set-up only (or settings unknown), and two or more runs seen (as in T3)'),
    ('T8', 'ran one set-up and watched it', 'everything else: one set-up, one run seen'),
]
def looked(r):
    return i(r, 'graph_tab') + i(r, 'gauge_tab') + i(r, 'maps_tab') + i(r, 'map_layer') + i(r, 'slider') + i(r, 'setting_events') + i(r, 'levees_added') > 0
def readable(r):
    return i(r, 'runs_completed') + i(r, 'cut_past_peak') + i(r, 'open_run_paused_past_peak')
def type_of(r):
    if i(r, 'runs_started') == 0:
        return 'T2' if looked(r) else 'T1'
    if readable(r) == 0:
        return 'T3'
    if i(r, 'runs_with_levee_at_start') >= 2 and (i(r, 'varied_levees') or i(r, 'levees_replaced') > 0):
        return 'T4'
    if i(r, 'onefactor_pairs_L3') >= 1:
        return 'T5'
    if i(r, 'distinct_setups') >= 2:
        return 'T6'
    if readable(r) >= 2:
        return 'T7'
    return 'T8'
for r in rows:
    r['type'] = type_of(r)
    # watched-then-restarted: every readable run was an abandoned run cut past its peak (no natural end)
    r['seen_by_restart_only'] = 1 if readable(r) > 0 and i(r, 'runs_completed') == 0 else 0  # seen, but never by a natural end

# ---------------------------------------------------------------- k-means check (standardised log1p features)
KF = ['runs_started', 'runs_completed', 'cut_past_peak', 'cut_before_first_flood', 'cut_no_outcome', 'pairs_repeat', 'pairs_one', 'pairs_several',
      'onefactor_pairs_L3', 'distinct_setups', 'graph_tab', 'gauge_tab', 'map_layer', 'slider', 'pauses', 'levees_added', 'runs_with_levee_at_start', 'wall_s']
X = [[math.log1p(max(0.0, v(r, k) or 0.0)) for k in KF] for r in rows]
mu = [sum(c) / len(X) for c in zip(*X)]
sd = [math.sqrt(sum((x - m) ** 2 for x in c) / len(X)) or 1.0 for c, m in zip(zip(*X), mu)]
Z = [[(x - m) / s for x, m, s in zip(row, mu, sd)] for row in X]
def d2(a, b):
    return sum((x - y) ** 2 for x, y in zip(a, b))
def kmeans(Z, k, rng, iters=100):
    cents = [Z[rng.randrange(len(Z))]]
    while len(cents) < k:  # k-means++
        ds = [min(d2(z, c) for c in cents) for z in Z]
        t = rng.random() * sum(ds)
        acc = 0.0
        for z, d in zip(Z, ds):
            acc += d
            if acc >= t:
                cents.append(z)
                break
    lab = [0] * len(Z)
    for _ in range(iters):
        new = [min(range(k), key=lambda j: d2(z, cents[j])) for z in Z]
        if new == lab and _ > 0:
            break
        lab = new
        for j in range(k):
            mem = [z for z, l in zip(Z, lab) if l == j]
            if mem:
                cents[j] = [sum(c) / len(mem) for c in zip(*mem)]
    sse = sum(d2(z, cents[l]) for z, l in zip(Z, lab))
    return lab, cents, sse
K = len(TYPES)
rng = random.Random(SEED)
best = None
for _ in range(10):
    lab, cents, sse = kmeans(Z, K, rng)
    if best is None or sse < best[2] - 1e-9:
        best = (lab, cents, sse)
lab, cents, sse = best
# Name clusters by size order (deterministic): C1 largest.
order = sorted(range(K), key=lambda j: (-lab.count(j), j))
cname = {j: f'C{n + 1}' for n, j in enumerate(order)}
for r, l in zip(rows, lab):
    r['cluster'] = cname[l]
def ari(a, b):
    from collections import Counter
    n = len(a)
    c2 = lambda x: x * (x - 1) / 2
    nij = Counter(zip(a, b)); ai = Counter(a); bj = Counter(b)
    s = sum(c2(x) for x in nij.values()); sa = sum(c2(x) for x in ai.values()); sb = sum(c2(x) for x in bj.values())
    e = sa * sb / c2(n)
    return (s - e) / (0.5 * (sa + sb) - e)
ARI = ari([r['type'] for r in rows], [r['cluster'] for r in rows])

# ---------------------------------------------------------------- output helpers
def n5(n):
    n = int(n)
    return 'fewer than 5' if 1 <= n <= 4 else str(n)
def pct(n, d):
    return '-' if 1 <= n <= 4 else (f'{100 * n / d:.1f}%' if d else '-')
def table(head, body):
    return '\n'.join(['| ' + ' | '.join(head) + ' |', '|' + '|'.join('---' for _ in head) + '|'] + ['| ' + ' | '.join(str(x) for x in b) + ' |' for b in body])
def quart(xs):
    xs = sorted(xs)
    if not xs:
        return None
    def p(f):
        k = (len(xs) - 1) * f; lo = int(k); hi = min(lo + 1, len(xs) - 1)
        return xs[lo] + (xs[hi] - xs[lo]) * (k - lo)
    return p(.25), p(.5), p(.75)
def fmt(x):
    return str(int(x)) if abs(x - round(x)) < 1e-9 else f'{x:.1f}'
by = {p: [r for r in rows if r['page'] == p] for p in PAGES}
T = {}
V = {'studentPages': len(rows), 'students': len({r['opaque'] for r in rows}), 'seed': SEED, 'k': K, 'ari': f'{ARI:.2f}', 'sse': f'{sse:.0f}'}

FEATURES = [
    ('visits', 'visits to the page'), ('returns', 'returns after leaving'), ('return_with_new_runs', 'a return with new runs (0/1)'),
    ('runs_started', 'runs started'), ('runs_completed', 'runs completed (natural end)'), ('runs_abandoned', 'runs abandoned'), ('run_open_at_end', 'run left open at the end of the record (0/1)'), ('open_run_paused_past_peak', 'that open run was paused past its peak (0/1)'),
    ('cut_no_outcome', 'abandoned with no outcome'), ('cut_before_first_flood', 'cut before the first flooding'), ('cut_flooding_before_peak', 'cut while flooding, before the peak'),
    ('cut_past_peak', 'cut past the peak'), ('cut_after_rain', 'cut after the rain stopped'), ('cut_flooded_at_cut', 'cut with >1 acre flooded'),
    ('pairs_consecutive', 'consecutive run pairs'), ('pairs_repeat', 'pairs: nothing changed (repeat)'), ('pairs_one', 'pairs: exactly one setting changed'),
    ('pairs_several', 'pairs: several settings changed'), ('pairs_unknown', 'pairs: settings unknown'),
    ('varied_rain', 'varied rain (0/1)'), ('varied_storm', 'varied storm length (0/1)'), ('varied_water', 'varied water level (0/1)'), ('varied_levees', 'varied levees (0/1)'),
    ('onefactor_pairs_all', 'one-factor pairs anywhere, all runs started'), ('onefactor_pairs_L1', 'one-factor pairs, L1 runs'), ('onefactor_pairs_L2', 'one-factor pairs, L2 runs'), ('onefactor_pairs_L3', 'one-factor pairs, L3 runs'),
    ('runs_before_first_change', 'runs before the first setting change'), ('setting_events', 'setting events'), ('distinct_setups', 'distinct set-ups'),
    ('graph_tab', 'graph tab opened'), ('gauge_tab', 'gauge tabs opened'), ('maps_tab', 'maps tab opened'), ('map_layer', 'map layer changes'), ('slider', 'time-slider moves'),
    ('display_before_run', 'tab/layer events before the first run'), ('display_during_run', 'tab/layer events during a run'), ('display_after_run', 'tab/layer events between or after runs'),
    ('slider_during_run', 'time-slider moves during a run'), ('slider_after_run', 'time-slider moves after a run'),
    ('pauses', 'pauses'), ('pauses_with_outcome', 'pauses with an outcome'), ('pauses_past_peak', 'pauses past the peak'), ('pauses_flooded', 'pauses with >1 acre flooded'), ('resumes', 'resumes'),
    ('levees_added', 'levees placed'), ('levees_removed', 'levees removed'), ('levees_replaced', 'levees re-placed (removed, then placed before the next run)'),
    ('runs_with_levee_at_start', 'runs started with a levee in place'), ('completed_with_levee', 'completed runs with a levee'),
    ('wall_s', 'wall time on the page (s)'), ('to_first_run_s', 'entry to first run (s)'), ('last_run_to_leave_s', 'last run to leaving (s)'),
    ('followed_started', 'followed the instruction, runs started (0/1)'), ('followed_completed', 'followed the instruction, completed runs (0/1)'),
]
def cell(p, k):
    xs = [v(r, k) for r in by[p] if v(r, k) is not None]
    q = quart(xs)
    pos = sum(1 for x in xs if x > 0)
    if q is None:
        return '-'
    return f'{fmt(q[1])} ({fmt(q[0])}-{fmt(q[2])}); >0: {n5(pos)}'
T['features'] = table(['feature', *[f'{p}' for p in PAGES]], [[lab_, *[cell(p, k) for p in PAGES]] for k, lab_ in FEATURES])
T['denoms'] = table(['', *[f'{p} (n)' for p in PAGES], 'all (n)'], [['student-pages', *[n5(len(by[p])) for p in PAGES], n5(len(rows))]])

# Types per page.
def tcount(rs, t):
    return sum(1 for r in rs if r['type'] == t)
T['types'] = table(['type', 'name', *[f'{p} (n)' for p in PAGES], 'all (n)', 'share of all'],
                   [[t, nm, *[n5(tcount(by[p], t)) for p in PAGES], n5(tcount(rows, t)), pct(tcount(rows, t), len(rows))] for t, nm, _ in TYPES]
                   + [['', 'total', *[n5(len(by[p])) for p in PAGES], n5(len(rows)), '100%']])
T['typeRules'] = table(['type', 'name', 'rule (first that matches, in this order)'], [[t, nm, rule] for t, nm, rule in TYPES])
# Seen by restart only, among types with a readable run.
T['restart'] = table(['page_id', 'student-pages with a run seen (n)', 'seen only by a cut or a pause past the peak, no natural end (n)', 'share', 'T3: started, never saw an outcome (n)'],
                     [[p, n5(sum(1 for r in by[p] if readable(r) > 0)), n5(sum(r['seen_by_restart_only'] for r in by[p])), pct(sum(r['seen_by_restart_only'] for r in by[p]), sum(1 for r in by[p] if readable(r) > 0)), n5(tcount(by[p], 'T3'))] for p in PAGES])
# Inside T3 (ran, never saw an outcome): how far the runs got.
def t3kind(r):
    if i(r, 'cut_flooding_before_peak') > 0:
        return 'some run cut while the map was flooding, before the peak'
    if i(r, 'cut_before_first_flood') > 0:
        return 'runs cut before the first flooding only'
    if i(r, 'cut_no_outcome') > 0 and i(r, 'runs_abandoned') == i(r, 'cut_no_outcome'):
        return 'runs cut with no outcome logged only'
    if i(r, 'runs_abandoned') == 0 and i(r, 'open_run_paused_past_peak'):
        return 'no run cut: left open, but paused past the peak first'
    if i(r, 'runs_abandoned') == 0:
        return 'no run cut: left open, never paused past the peak'
    return 'other (settings unknown, or no curve for the set-up)'
T3K = ['runs cut before the first flooding only', 'some run cut while the map was flooding, before the peak', 'runs cut with no outcome logged only', 'no run cut: left open, never paused past the peak', 'other (settings unknown, or no curve for the set-up)']
T['t3'] = table(['inside T3', *[f'{p} (n)' for p in PAGES], 'all (n)'],
                [[k, *[n5(sum(1 for r in by[p] if r['type'] == 'T3' and t3kind(r) == k)) for p in PAGES], n5(sum(1 for r in rows if r['type'] == 'T3' and t3kind(r) == k))] for k in T3K])
# Followed the instruction, by type.
T['followed'] = table(['page_id', 'students (n)', 'followed, runs started (n)', 'followed, completed runs (n)', 'started a run (n)'],
                      [[p, n5(len(by[p])), n5(sum(i(r, 'followed_started') for r in by[p])), n5(sum(i(r, 'followed_completed') for r in by[p])), n5(sum(1 for r in by[p] if i(r, 'runs_started') > 0))] for p in PAGES])

# Clusters against types.
cl = sorted({r['cluster'] for r in rows}, key=lambda c: int(c[1:]))
T['clusters'] = table(['cluster', 'size (n)', *[f'{t} (n)' for t, _, _ in TYPES], 'largest type', 'purity'],
                      [[c, n5(sum(1 for r in rows if r['cluster'] == c)), *[n5(sum(1 for r in rows if r['cluster'] == c and r['type'] == t)) for t, _, _ in TYPES],
                        max((t for t, _, _ in TYPES), key=lambda t: (sum(1 for r in rows if r['cluster'] == c and r['type'] == t), t)),
                        pct(max(sum(1 for r in rows if r['cluster'] == c and r['type'] == t) for t, _, _ in TYPES), sum(1 for r in rows if r['cluster'] == c))] for c in cl])
# Cluster centroids (standardised), top features.
cent_rows = []
for j in order:
    c = cname[j]
    top = sorted(range(len(KF)), key=lambda f: -abs(cents[j][f]))[:4]
    cent_rows.append([c, ', '.join(f'{KF[f]} {cents[j][f]:+.1f}' for f in top)])
T['centroids'] = table(['cluster', 'four features furthest from the mean (standardised log scale)'], cent_rows)

# Stability across pages.
from collections import Counter, defaultdict
per = defaultdict(list)
for r in rows:
    per[r['opaque']].append(r['type'])
dist = Counter(len(set(ts)) for ts in per.values())
modal = [Counter(ts).most_common(1)[0][1] / len(ts) for ts in per.values()]
qm = quart(modal)
T['stability'] = table(['distinct types across the pages a student visited', 'students (n)'], [[k, n5(dist[k])] for k in sorted(dist)])
V['modalQ'] = f'{qm[0]:.2f}, {qm[1]:.2f}, {qm[2]:.2f}'
V['stuPages'] = '{:.0f}'.format(quart([len(ts) for ts in per.values()])[1])
# Students' share of pages in each type (how many students have the type on at least one page, on most pages).
T['typeReach'] = table(['type', 'students with it on at least one page (n)', 'students with it on half or more of their pages (n)'],
                       [[t, n5(sum(1 for ts in per.values() if t in ts)), n5(sum(1 for ts in per.values() if ts.count(t) * 2 >= len(ts)))] for t, _, _ in TYPES])
# Same type on consecutive pages (in module order).
same = Counter()
for o, ts in per.items():
    pass
trans = Counter()
for o in sorted(per):
    rs = [r for r in rows if r['opaque'] == o]
    for a, b in zip(rs, rs[1:]):
        trans[(a['type'], b['type'])] += 1
T['transitions'] = table(['type on a page', *[f'next page {t} (n)' for t, _, _ in TYPES], 'same type next page'],
                         [[a, *[n5(trans[(a, b)]) for b, _, _ in TYPES], pct(trans[(a, a)], sum(trans[(a, b)] for b, _, _ in TYPES))] for a, _, _ in TYPES])

# a2p1 and a5p5 close-ups.
def factors(r):
    f = [n for k, n in [('varied_rain', 'rain'), ('varied_storm', 'storm'), ('varied_water', 'water'), ('varied_levees', 'levees')] if i(r, k)]
    return '+'.join(f) if f else 'none'
for p in ['a2p1', 'a5p5', 'a4p7', 'a4p5']:
    c = Counter(factors(r) for r in by[p])
    T[f'factors_{p}'] = table(['settings varied between consecutive runs', 'students (n)'], [[k, n5(c[k])] for k in sorted(c, key=lambda k: (-c[k], k))])
c = Counter(min(i(r, 'distinct_setups'), 6) for r in by['a2p1'])
T['setups_a2p1'] = table(['distinct set-ups on a2p1 (6 = six or more)', 'students (n)'], [[k, n5(c[k])] for k in sorted(c)])
c = Counter(min(i(r, 'runs_with_levee_at_start'), 5) for r in by['a5p5'])
T['leveeRuns_a5p5'] = table(['runs started with levees in place on a5p5 (5 = five or more)', 'students (n)'], [[k, n5(c[k])] for k in sorted(c)])
c = Counter(('placed' if i(r, 'levees_added') else 'none') + (', ran with them' if i(r, 'runs_with_levee_at_start') else '') + (', re-placed' if i(r, 'levees_replaced') else '') for r in by['a5p5'])
T['levees_a5p5'] = table(['levee use on a5p5', 'students (n)'], [[k, n5(c[k])] for k in sorted(c, key=lambda k: (-c[k], k))])

# ---------------------------------------------------------------- write
with open(ROOT / 'types.csv', 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['opaque', 'page', 'type', 'cluster', 'seen_by_restart_only'])
    for r in rows:
        w.writerow([r['opaque'], r['page'], r['type'], r['cluster'], r['seen_by_restart_only']])
agg = {'unit': '015-B2', 'seed': SEED, 'k': K, 'ari': round(ARI, 4), 'sse': round(sse, 3),
       'types': {p: {t: tcount(by[p], t) for t, _, _ in TYPES} for p in PAGES},
       'clusters': {c: {t: sum(1 for r in rows if r['cluster'] == c and r['type'] == t) for t, _, _ in TYPES} for c in cl}}
(ROOT / 'b2-aggregates.json').write_text(json.dumps(agg, indent=2, sort_keys=True) + '\n')
tpl = (HERE / 'b2-interactions.template.md').read_text()
def sub(m):
    k = m.group(1)
    if k in T: return T[k]
    if k in V: return str(V[k])
    raise KeyError(k)
out = re.sub(r'\{\{(\w+)\}\}', sub, tpl)
if '--stdout' in sys.argv:
    sys.stdout.write(out)
else:
    (REPO / 'docs/analysis/flood-data/B2-interactions.md').write_text(out)
