#!/usr/bin/env python3
# Plan 030 WR: the mutation check of the wildfire claim readers. Each mutation removes or weakens ONE rule's key
# condition in apps/activity/src/sims/wildfire-model/facts/claims.ts; the synthetic tests (claims.test.ts) must then
# fail. The file is restored after each mutation (and at the end). Run from the repo root:
#   python3 docs/completion/030-WR-data/mutations.py
import subprocess, sys, pathlib
F = pathlib.Path("apps/activity/src/sims/wildfire-model/facts/claims.ts")
ORIG = F.read_text()
M = [
  ("spark: terrain Mountains", 'if (!s.zones.every((z) => z.terrain === "Mountains"))', 'if (false)'),
  ("spark: zones alike", 'if (differ.length) return none(`the zones also differ in ${differ.join(", ")}`);', ''),
  ("spark-calm: wind 0 (ST-W-008)", 'if (calm && s.wind.speed !== 0)', 'if (false)'),
  ("spark: one top, one bottom", 'const bottom = s.sparks.find((p) => p.position === "bottom");', 'const bottom = s.sparks.find((p) => p.position !== "top");'),
  ("spark: equal is no result", 'if (zb.maxBurnRate === zt.maxBurnRate) return', 'if (false) return'),
  # An EQUIVALENT mutant (measured: no test fails, and none can): with two sparks and two zones, two sparks in one zone
  # make the bottom and the top spark read the SAME zone's outcome, so the steepest hours are equal and the rule's own
  # "equal is no result" gives nothing. The check stays for clarity; listed so the count is honest.
  ("spark: one spark per zone (equivalent mutant)", 'if (s.zones.length !== 2 || s.sparks.length !== 2 || !s.oneSparkPerZone)', 'if (s.zones.length !== 2 || s.sparks.length !== 2)', "equivalent"),
  ("fair run: no tool", 'if ((WILDFIRE_TOOL_EVENTS as readonly string[]).includes(e.name)) unfair.push', 'if (false) unfair.push'),
  ("fair run: no setup event", 'if ((WILDFIRE_SETUP_EVENTS as readonly string[]).includes(e.name)) unfair.push', 'if (false) unfair.push'),
  ("fair run: a resume with the same setup", '&& setup && !sameSetting(setup, readSetup(e.data))) unfair.push', '&& false) unfair.push'),
  ("read: bound (a saved moment)", 'if (bound !== null && e.seq > bound) break;', ''),
  ("drought: differ in drought alone", 'if (differ.length !== 1 || differ[0] !== "drought")', 'if (!differ.includes("drought"))'),
  ("drought and vegetation: sparks alike", 'function sparksAlike(s: RunSetupFacts): string | null {\n', 'function sparksAlike(s: RunSetupFacts): string | null {\n  return null;\n'),
  ("drought: every pair agrees", 'if (signs.every((x) => x > 0)) return { result: "drier-faster", detail };', 'if (signs.some((x) => x > 0)) return { result: "drier-faster", detail };'),
  ("vegetation spread: slope AND acres", 'const all = [...rate, ...acres];', 'const all = [...rate];'),
  ("vegetation: burned out (natural end)", 'if (burnedOut && v.read.how !== "natural end")', 'if (false)'),
  ("vegetation spread: differ in vegetation alone", 'if (differ.length !== 1 || differ[0] !== "vegetation") return none(`the zones do not differ in vegetation alone', 'if (!differ.includes("vegetation")) return none(`the zones do not differ in vegetation alone'),
  ("vegetation burns: every zone burned", 'if (burned.every((b) => b.acres! > 0))', 'if (burned.every((b) => b.acres! >= 0))'),
  ("vegetation burns: zones alike but vegetation", 'if (differ.some((x) => x !== "vegetation")) return', 'if (false) return'),
  ("verdict: a false statement never supported", 'if (rule.otherWay !== null && result === rule.otherWay && rule.trueInModel) return "discounts";', 'if (!rule.trueInModel) return "supports";\n  if (rule.otherWay !== null && result === rule.otherWay && rule.trueInModel) return "discounts";'),
  ("verdict: model way", 'if (result === rule.modelWay) return rule.trueInModel ? "supports" : "discounts";', 'if (result === rule.modelWay) return "supports";'),
  ("intro port: the run's own page", '.filter((r) => r.page === page)', ''),
]
results = []
try:
  for name, a, b, *kind in M:
    if ORIG.count(a) != 1:
      results.append((name, "NOT APPLIED (pattern count %d)" % ORIG.count(a))); continue
    F.write_text(ORIG.replace(a, b))
    p = subprocess.run(["npx", "vitest", "run", "src/sims/wildfire-model/facts/claims.test.ts"], cwd="apps/activity", capture_output=True, text=True)
    failed = [l.strip() for l in p.stdout.splitlines() if "Tests " in l]
    word = ("CAUGHT" if p.returncode != 0 else ("EQUIVALENT (no test fails, as expected)" if kind == ["equivalent"] else "MISSED"))
    results.append((name, word + " :: " + (failed[-1] if failed else p.stdout[-200:])))
finally:
  F.write_text(ORIG)
for n, r in results: print(f"{n}: {r}")
sys.exit(0 if all(r.startswith("CAUGHT") or r.startswith("EQUIVALENT") for _, r in results) else 1)
