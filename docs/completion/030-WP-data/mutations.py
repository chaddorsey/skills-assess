#!/usr/bin/env python3
# Plan 030 WP: the mutation check of what this unit changed or added: the two-run wind reader under the owner's
# WR2-wind-speeds = any-two (wind.ts), the intro-only statements' readers now read from the generated table
# (intro-statements.ts), the wildfire port reader (intro-reader.ts), the engine page's intro schedule
# (engine/external/engine-intro.ts) and the statement signals' intro exception (engine/facts/statements.ts). Each
# mutation removes or weakens ONE key condition; the named tests must then fail. Each file is restored after each
# mutation (and at the end). Run from the repo root, with no browser run in progress (it edits source files):
#   python3 docs/completion/030-WP-data/mutations.py > docs/completion/030-WP-data/mutations.out.txt
import subprocess, sys, pathlib
A = pathlib.Path("apps/activity")
W = "src/sims/wildfire-model/facts/"
FILES = {
  W + "wind.ts": [W + "wind.test.ts"],
  W + "intro-statements.ts": [W + "intro-statements.test.ts"],
  W + "intro-reader.ts": [W + "intro-statements-recorded.test.ts"],
  "src/engine/external/engine-intro.ts": ["src/engine/external/engine-intro.test.ts", "src/features/engine-intro-wildfire.test.ts"],
  "src/engine/facts/statements.ts": ["src/engine/external/engine-intro.test.ts", "src/features/engine-intro-wildfire.test.ts"],
  "src/features/engine.ts": ["src/features/engine-intro-wildfire.test.ts"],
}
M = [
  (W + "wind.ts", "any two: the same speed is no result", 'if (ma === mb) return none(`both runs have the same wind speed (${ma} mph)`);', ''),
  (W + "wind.ts", "any two: an unknown speed is no result", 'if (ma === null || mb === null) return none(', 'if (false) return none('),
  (W + "wind.ts", "the faster run is the higher speed", 'const slower = ma < mb ? a : b;', 'const slower = a;'),
  (W + "wind.ts", "two windy runs: one direction", 'if (slow > 0 && a.setup.wind.direction !== b.setup.wind.direction) return none', 'if (false) return none'),
  (W + "wind.ts", "both runs fair", 'if (v.unfair.length) return none(`the ${n} run: ${v.unfair.join("; ")}`);', ''),
  (W + "wind.ts", "same page", 'if (a.page !== b.page) return none', 'if (false) return none'),
  (W + "wind.ts", "same zones", 'if (!sameZones(a.setup, b.setup)) return none', 'if (false) return none'),
  (W + "wind.ts", "sparks alike", 'if (sparkClasses(a.setup) !== sparkClasses(b.setup)) return none', 'if (false) return none'),
  (W + "wind.ts", "the last common hour", 'const h = Math.min(zs.burnRates.length, zf.burnRates.length);', 'const h = Math.max(zs.burnRates.length, zf.burnRates.length);'),
  (W + "wind.ts", "every zone agrees", 'if (signs.every((x) => x > 0)) return { result: "windier-more", detail };', 'if (signs.some((x) => x > 0)) return { result: "windier-more", detail };'),
  (W + "wind.ts", "the other way discounts", 'verdict: r.result === "windier-more" ? "supports" : "discounts"', 'verdict: "supports"'),
  (W + "wind.ts", "the reading names the slower run first", 'slowerSeq: aSlower ? seqA : seqB, fasterSeq: aSlower ? seqB : seqA', 'slowerSeq: seqA, fasterSeq: seqB'),
  (W + "intro-statements.ts", "rules from the generated table: wildfire's only", '.filter((s) => s.curriculum === WILDFIRE_INTRO_CURRICULUM)', ''),
  (W + "intro-statements.ts", "rules: the hold carried over", 'hold: s.hold.map((h) => ({ setting: h.id as WildfireIntroHold["setting"], values: [...h.values] })),', 'hold: [],'),
  # The first pass (030-WP-data/mutations.first.out.txt) missed this one and "a save drops the save nudge"; a case was
  # added for each (intro-statements.test.ts "a generated row's hold"; engine-intro.test.ts, pending after a save).
  (W + "intro-statements.ts", "most-unburned: below 50 percent", 'if (o.zones.every((z) => z.burnPercentage < 50))', 'if (o.zones.every((z) => z.burnPercentage <= 50))'),
  (W + "intro-statements.ts", "burns-out: only the natural end", 'return v.read.how === "natural end" ? { result: "burns-out"', 'return true ? { result: "burns-out"'),
  (W + "intro-statements.ts", "verdict: the other way discounts a true rule", 'if (ways.otherWay !== null && result === ways.otherWay && rule.trueInModel) return "discounts";', ''),
  (W + "intro-statements.ts", "port: the run's own page", '.filter((r) => r.page === page)', ''),
  (W + "intro-reader.ts", "port: the claim readers joined (ST-W-001)", '  ...wildfireClaimsIntroReader(entries, page, startedSeq, pausedSeq),\n', ''),
  (W + "intro-reader.ts", "port: the intro-only statements joined", '  ...wildfireIntroStatementsReader(entries, page, startedSeq, pausedSeq),\n', ''),
  ("src/engine/external/engine-intro.ts", "waits for the engine", 'if (busy !== null) return wake(', 'if (false) return wake('),
  ("src/engine/external/engine-intro.ts", "holds the engine for the point", 'heldUntil = o.now() + o.holdMs;', ''),
  ("src/engine/external/engine-intro.ts", "the triad waits while a run is open", 'if (row === "R-intro-triad") continue;', ''),
  ("src/engine/external/engine-intro.ts", "a Start drops the nudges", 'for (const p of pending.filter((x) => x.c.row !== "R-intro-triad")) drop(p, "the student started a run");\n      pending = pending.filter((x) => x.c.row === "R-intro-triad");', ''),
  ("src/engine/external/engine-intro.ts", "a save drops the save nudge", 'pending = pending.filter((x) => !(x.c.row === "R-intro-save" && x.c.page === e.page));', ''),
  ("src/engine/external/engine-intro.ts", "a page change drops what is pending", '      for (const p of pending) drop(p, "the page changed");\n      pending = [];', ''),
  ("src/engine/external/engine-intro.ts", "a load: the triad still owed", 'const { raised } = observe(e, last);', 'const { raised } = observe(e, false);'),
  ("src/engine/facts/statements.ts", "BR3-budget: an intro posing is not the visit's one posing", ' && !introSupports.has(e.supportSeq ?? -1)) posedThisVisitSeq = e.seq;', ') posedThisVisitSeq = e.seq;'),
  ("src/features/engine.ts", "the statement row held while the sequence is live", 'if (live.length > 0 && !faded(entries) && !introTriadAnswered(entries, live)) return', 'if (false) return'),
  ("src/features/engine.ts", "the statement row held while the signs are up", 'if (introSignsUp(entries, here)) return', 'if (false) return'),
]
ORIG = {f: (A / f).read_text() for f in FILES}
results = []
try:
  for f, name, a, b in M:
    src = ORIG[f]
    if src.count(a) != 1:
      results.append((f, name, "NOT APPLIED (pattern count %d)" % src.count(a))); continue
    (A / f).write_text(src.replace(a, b))
    p = subprocess.run(["npx", "vitest", "run", *FILES[f]], cwd=str(A), capture_output=True, text=True)
    tests = [l.strip() for l in p.stdout.splitlines() if l.strip().startswith("Tests ")]
    results.append((f, name, ("CAUGHT" if p.returncode != 0 else "MISSED") + " :: " + (tests[-1] if tests else p.stdout[-200:])))
    (A / f).write_text(src)
finally:
  for f, src in ORIG.items(): (A / f).write_text(src)
for f, n, r in results: print(f"{f}: {n}: {r}")
print(f"{sum(r.startswith('CAUGHT') for _, _, r in results)} of {len(results)} caught")
sys.exit(0 if all(r.startswith("CAUGHT") for _, _, r in results) else 1)
