#!/usr/bin/env python3
# Plan 030 WA: the mutation check of the new rules: wildfire's arc reader (sims/wildfire-model/facts/arc-reader.ts), the
# arc's schedule on the engine's page (engine/external/engine-arc.ts), its mount and the statement row's hold
# (features/engine.ts mountEngineArc), "Test this" on wildfire (features/wildfire-claims.ts mountWildfireClaimTest), the
# presenters' fromHome (features/arc.ts, features/intro-sequence.ts) and the words-box anchor (features/page-anchors.ts).
# Each mutation removes or weakens ONE key condition; the named tests must then fail. Each file is restored after each
# mutation (and at the end). Run from the repo root, with no browser run in progress (it edits source files):
#   python3 docs/completion/030-WA-data/mutations.py > docs/completion/030-WA-data/mutations.out.txt
import subprocess, sys, pathlib
A = pathlib.Path("apps/activity")
W = "src/sims/wildfire-model/facts/"
JS = "src/features/engine-arc-wildfire.test.ts"
UNIT = "src/engine/external/engine-arc.test.ts"
FILES = {
  W + "arc-reader.ts": [W + "arc-reader.test.ts", JS],
  "src/engine/external/engine-arc.ts": [UNIT, JS],
  "src/features/engine.ts": [JS],
  "src/features/wildfire-claims.ts": [JS],
  "src/features/arc.ts": [JS, "src/features/arc-statement.test.ts"],
  "src/features/intro-sequence.ts": [JS],
  "src/features/page-anchors.ts": [JS],
  "src/sims/intro-ports.ts": [JS],
}
M = [
  (W + "arc-reader.ts", "reader: the claim readers joined", "    ...wildfireClaimsIntroReader(entries, page, startedSeq, null),\n", ""),
  (W + "arc-reader.ts", "reader: the intro-only readers joined", "    ...wildfireIntroStatementsReader(entries, page, startedSeq, null),\n", ""),
  (W + "arc-reader.ts", "reader: the two-run wind reader joined", "    ...wildfireWindReader(entries, page, startedSeq, null),\n", ""),
  (W + "arc-reader.ts", "canTell: an intro-only statement can be told", "  if (WILDFIRE_INTRO_IDS.includes(id)) return true;\n", ""),
  (W + "arc-reader.ts", "canTell: no claim record is cannot tell", "  if (claimOf(id) === undefined) return false;\n", ""),
  (W + "arc-reader.ts", "canTell: off the reveal's pages is not shown", "  if (!wildfireRevealPages(id).includes(page)) return true;\n", ""),
  (W + "arc-reader.ts", "canTell: on a reveal page only with a reader", "  return wildfireArcReads(id);\n}", "  return true;\n}"),
  (W + "arc-reader.ts", "reveal pages: offers all only", '.filter((a) => a.offers === "all")', ''),
  (W + "arc-reader.ts", "reveal pages: see-counterpart through the counterpart", 'if (r.kind === "see-counterpart") return wildfireRevealPages(r.counterpart, new Set([...seen, id]));', ''),
  ("src/engine/external/engine-arc.ts", "waits for the engine", "if (busy !== null) return wake(", "if (false) return wake("),
  ("src/engine/external/engine-arc.ts", "waits for another held point", "if (o.otherHolding?.() === true) return wake(pollMs);", ""),
  ("src/engine/external/engine-arc.ts", "never during a run", 'if (o.runOpen(entries)) {', 'if (false) {'),
  ("src/engine/external/engine-arc.ts", "holds the engine for the point", "      heldUntil = o.now() + o.holdMs;\n      return wake(o.holdMs);", "      return wake(o.holdMs);"),
  ("src/engine/external/engine-arc.ts", "a refusal is final, not retried", "      if (!ok) continue;", "      if (!ok) { pending.push(p); continue; }"),
  ("src/engine/external/engine-arc.ts", "one R-adapt point per close", '        drop((x) => !(row(x) === "R-adapt" && x.c.triggerSeq === p.c.triggerSeq), "another R-adapt point of the same run\'s close was made");\n', ''),
  ("src/engine/external/engine-arc.ts", "a Start drops what is pending", '    if (started) drop(() => false, "the student started a run");\n', ''),
  ("src/engine/external/engine-arc.ts", "a page change drops what is pending", '    if (e.kind === "rung") drop(() => false, "the page changed");\n', ''),
  ("src/engine/external/engine-arc.ts", "adapted drops R-adapt", '      drop((p) => !(row(p) === "R-adapt" && p.c.claim !== null && adaptedFrom(entries, p.c.claim)), "the student adapted the statement");\n', ''),
  ("src/engine/external/engine-arc.ts", "written drops R-author", '      drop((p) => !(row(p) === "R-author" && wroteOn(entries, p.c.page)), "the student wrote on the page");\n', ''),
  ("src/engine/external/engine-arc.ts", "a cut closes a run too", 'else if (t.kind === "completed" || t.kind === "abandoned")', 'else if (t.kind === "completed")'),
  ("src/engine/external/engine-arc.ts", "the statement row waits while R-adapt is pending", '      if (pending.some((p) => row(p) === "R-adapt" && p.c.page === page)) return', '      if (false) return'),
  ("src/engine/external/engine-arc.ts", "the statement row waits for the held point", '      if (adaptHeld !== null && adaptHeld.page === page && o.now() < adaptHeld.until) return', '      if (false) return'),
  ("src/features/engine.ts", "engine: busy while an arc point is held", " || arc?.holding() === true,", ","),
  ("src/features/engine.ts", "engine: the statement row's arc hold", "intro?.statementHold() ?? arc?.statementHold(currentPage(actions.record.entries())) ?? null", "intro?.statementHold() ?? null"),
  # Not listed: removing mountEngineArc's own "if (!introOn(search)) return null" is an EQUIVALENT mutation (measured in
  # the first pass, mutations.first.out.txt): mountArcPresenter, which it calls, returns null without intro on, so
  # nothing of the arc is mounted either way; the intro=0 cases of engine-arc-wildfire.test.ts pin the behaviour.
  ("src/features/engine.ts", "mountEngineArc: the presenter from home", "mountArcPresenter(ctx, actions, search, null, { fromHome: true,", "mountArcPresenter(ctx, actions, search, null, {"),
  ("src/features/wildfire-claims.ts", "Test this only with intro on", "if (!introOn(o.search) || o.card === null", "if (o.card === null"),
  ("src/features/arc.ts", "the point only on the named statement's card", 'if (typeof statement === "string" && !arcOnCard(anchor, statement, doc)) return false;', ''),
  ("src/features/intro-sequence.ts", "intro presenter: from home", '      if (o.fromHome === true) await o.dispatch({ source: "rules", action: { type: "goHome" } }).completed;\n      const look', '      const look'),
  ("src/features/page-anchors.ts", "page:words finds wildfire's box", ', [data-testid="wildfire-words"]', ''),
  ("src/sims/intro-ports.ts", "wildfire's port carries its arc reader", ", arcReader: wildfireArcReading },", " },"),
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
