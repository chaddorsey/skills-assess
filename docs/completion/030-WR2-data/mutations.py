#!/usr/bin/env python3
# Plan 030 WR2: the mutation check of the drafted statements' readers (intro-drafts.ts) and the two-run wind reader
# (wind.ts). Each mutation removes or weakens ONE key condition; the synthetic tests (intro-drafts.test.ts, wind.test.ts)
# must then fail. Each file is restored after each mutation (and at the end). Run from the repo root, with no browser
# run in progress (it edits source files):
#   python3 docs/completion/030-WR2-data/mutations.py > docs/completion/030-WR2-data/mutations.out.txt
import subprocess, sys, pathlib
D = pathlib.Path("apps/activity/src/sims/wildfire-model/facts")
FILES = {"intro-drafts.ts": "src/sims/wildfire-model/facts/intro-drafts.test.ts", "wind.ts": "src/sims/wildfire-model/facts/wind.test.ts"}
M = [
  ("intro-drafts.ts", "fair run: not read when unfair", 'if (v.unfair.length) return none(...v.unfair);', ''),
  ("intro-drafts.ts", "burns-out: only the natural end", 'return v.read.how === "natural end" ? { result: "burns-out"', 'return true ? { result: "burns-out"'),
  ("intro-drafts.ts", "most-unburned: only the natural end", 'if (v.read.how !== "natural end") return none(`${at}; this read needs the fire burned out (the natural end)`);', ''),
  ("intro-drafts.ts", "most-unburned: every zone burned something", 'if (o.zones.some((z) => !(z.burnedAcres > 0))) return', 'if (false) return'),
  ("intro-drafts.ts", "most-unburned: below 50 percent", 'if (o.zones.every((z) => z.burnPercentage < 50))', 'if (o.zones.every((z) => z.burnPercentage <= 50))'),
  ("intro-drafts.ts", "most-unburned: every zone (not some)", 'if (o.zones.every((z) => z.burnPercentage < 50))', 'if (o.zones.some((z) => z.burnPercentage < 50))'),
  ("intro-drafts.ts", "most-unburned: a zone outcome missing", 'if (o.zones.length === 0 || o.zones.length !== v.setup.zones.length) return none', 'if (o.zones.length === 0) return none'),
  ("intro-drafts.ts", "speeds-up: a later hour strictly above the first", 'if (per.every((p) => p.laterMax! > p.first!)) return { result: "speeds-up"', 'if (per.every((p) => p.laterMax! >= p.first!)) return { result: "speeds-up"'),
  ("intro-drafts.ts", "speeds-up: every zone agrees", 'if (per.every((p) => p.laterMax! > p.first!)) return { result: "speeds-up"', 'if (per.some((p) => p.laterMax! > p.first!)) return { result: "speeds-up"'),
  ("intro-drafts.ts", "speeds-up: two hours at least", 'if (per.some((p) => p.first === undefined || p.laterMax === null)) return', 'if (false) return'),
  ("intro-drafts.ts", "hold: wind", 'if (!h.values.includes(s.wind.mph ?? Number.NaN)) return', 'if (false) return'),
  ("intro-drafts.ts", "hold: zone settings", 'if (bad.length) return', 'if (false) return'),
  ("intro-drafts.ts", "verdict: a false draft never supported", 'if (ways.otherWay !== null && result === ways.otherWay && rule.trueInModel) return "discounts";', 'if (!rule.trueInModel) return "supports";\n  if (ways.otherWay !== null && result === ways.otherWay && rule.trueInModel) return "discounts";'),
  ("intro-drafts.ts", "verdict: the other way discounts a true draft", 'if (ways.otherWay !== null && result === ways.otherWay && rule.trueInModel) return "discounts";', ''),
  ("intro-drafts.ts", "intro port: the run's own page", '.filter((r) => r.page === page)', ''),
  ("intro-drafts.ts", "read: the bound", 'const v = wildfireRunView(entries, startedSeq, bound);', 'const v = wildfireRunView(entries, startedSeq, null);'),
  ("wind.ts", "both runs fair", 'if (v.unfair.length) return none(`the ${n} run: ${v.unfair.join("; ")}`);', ''),
  ("wind.ts", "same page", 'if (a.page !== b.page) return none', 'if (false) return none'),
  ("wind.ts", "speeds 0 and 20", 'const calm = mph[0] === WIND_LOW_MPH && mph[1] === WIND_HIGH_MPH ? a : mph[1] === WIND_LOW_MPH && mph[0] === WIND_HIGH_MPH ? b : null;', 'const calm = mph[0]! < mph[1]! ? a : mph[1]! < mph[0]! ? b : null;'),
  ("wind.ts", "same zones", 'if (!sameZones(a.setup, b.setup)) return none', 'if (false) return none'),
  ("wind.ts", "sparks alike", 'if (sparkClasses(a.setup) !== sparkClasses(b.setup)) return none', 'if (false) return none'),
  ("wind.ts", "only zones with a spark", 'const lit = calm.setup.zones.filter((z) => calm.setup.sparks.some((p) => p.zoneIndex === z.zoneIndex));', 'const lit = calm.setup.zones;'),
  ("wind.ts", "the last common hour", 'const h = Math.min(oc.burnRates.length, ow.burnRates.length);', 'const h = Math.max(oc.burnRates.length, ow.burnRates.length);'),
  ("wind.ts", "every zone agrees", 'if (signs.every((x) => x > 0)) return { result: "windier-more", detail };', 'if (signs.some((x) => x > 0)) return { result: "windier-more", detail };'),
  ("wind.ts", "the other way discounts", 'verdict: r.result === "windier-more" ? "supports" : "discounts"', 'verdict: "supports"'),
  ("wind.ts", "port: earlier runs only", 'const earlier = startsOf(entries).filter((s) => s < startedSeq);', 'const earlier = startsOf(entries).filter((s) => s !== startedSeq);'),
]
ORIG = {f: (D / f).read_text() for f in FILES}
results = []
try:
  for f, name, a, b in M:
    src = ORIG[f]
    if src.count(a) != 1:
      results.append((f, name, "NOT APPLIED (pattern count %d)" % src.count(a))); continue
    (D / f).write_text(src.replace(a, b))
    p = subprocess.run(["npx", "vitest", "run", FILES[f]], cwd="apps/activity", capture_output=True, text=True)
    tests = [l.strip() for l in p.stdout.splitlines() if l.strip().startswith("Tests ")]
    results.append((f, name, ("CAUGHT" if p.returncode != 0 else "MISSED") + " :: " + (tests[-1] if tests else p.stdout[-200:])))
    (D / f).write_text(src)
finally:
  for f, src in ORIG.items(): (D / f).write_text(src)
for f, n, r in results: print(f"{f}: {n}: {r}")
sys.exit(0 if all(r.startswith("CAUGHT") for _, _, r in results) else 1)
