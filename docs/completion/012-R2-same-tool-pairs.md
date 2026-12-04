# 012-R2: pairs of runs using the same tool count as evidence (the owner's ruling 6 of 2026-12-04)

Plan 012 (`docs/plans/2026-12-02-012-feat-claims-maps-and-moves-framework-plan.md`). Worktree
`~/.hazbot-worktrees/claims-map`, branch `claims-map`, after R1 (`30bf5cf`, `c489729`); this unit is commit `1d55eff`. Done by Claude Fable 5.2 (unit
agent) for the orchestrator. No browser, e2e run, network, model API or spending. `fixtures/wildfire-model` unchanged.

## The ruling

`docs/completion/OWNER-RULINGS-2026-12-04.md` row 6. Asked: whether a pair of runs with the same tool used in both
counts as evidence. The owner's words, verbatim: "Pairs of runs using the same tool can count as evidence."

**Which earlier ruling it reverses (a correction).** Row 6 names "ruling 2 of `012-G5c.md`". That ruling is about
repeats ("accept the noise but multiple ranks higher as evidence ..."), and drops no pair. The pairs are dropped by
the owner's ruling of 2026-12-03 on G6's reading 2 ("Go with your recommendations on 1-6 above.", item (2) "claims that
name no tool hold the fire line and the helitack at not used"), applied in `docs/completion/012-G10b.md` "Reading 2"
and recorded in `reveal-wildfire.json` `owner_rulings` ("G10b reading 2, tools held: ..."). That note had flagged the
consequence: "Reading 2, as worded ..., also removes pairs in which both runs used a tool. The owner may not have
pictured this (e.g. drought compared with the same fire line in both runs)." R2 changes that, and only that.

## Before the change: what was dropped, and what counts after

Scope: the twelve entries of `reveal-wildfire.json` with conditions that name no tool (ST-W-001, 006, 008, 010, 011,
016, 018, 021, 024, 027, 028, 049) and the seven that point at one of them (ST-W-003, 012, 013, 014, 015, 020 via 011;
022 via 021). Each held `fireline-button` and `helitack-button` at `values: ["not used"]`; `reveal.ts` `holdOk` reads
such a hold as "both sides not used".

- **Dropped before:** every pair (two runs, zone k of two runs, or two zones of one run) in which either side used a
  fire line or a helitack drop, including two runs that used the same tool at the same places.
- **Counted after (the narrowest reading):** additionally, a pair of two different runs in which each tool was used in
  both runs at exactly the same places (the same set of FireLineAdded `x1, y1, x2, y2` and the same set of Helitack
  `x, y`, `apps/activity/src/claims/runs.ts` `places`). That is the code's existing meaning of holding a placed thing
  "the same" (`same: true`, with `samePlaces`).
- **Still dropped after:** a pair in which a tool was used in one run only; a pair in which a tool moved (a fire line
  at another place is a difference G3 itself names, "used at another place", ST-W-041); a pair with a different tool in
  each run; and two zones of one run that used a tool (a tool's places are one list for the whole run, so they cannot
  be held alike between two of its zones; the ruling speaks of pairs of runs).
- Unchanged: the claims that vary a tool (ST-W-036, 039, 041, 044, 045 via 044) and those that hold the fire line at
  "used" (ST-W-037, 050); every `availableOn` (a tool held the same needs no tool on the page, as "not used" did).

## What changed

- `docs/pedagogy/store/authored/reveal-wildfire.json`:
  - the 24 tool holds of the twelve entries: `{ tool, values: ["not used"] }` -> `{ tool, same: true }`; each entry
    gains a `basis.hold` reading quoting the ruling and a dated note;
  - `owner_rulings`: the "G10b reading 2, tools held" entry keeps its text and gains "[Superseded in part on
    2026-12-04 by the owner's ruling 6 ...]"; a new entry records the question, the words verbatim, the date, that it
    supersedes that part of the 2026-12-03 ruling, and the reading applied.
- `apps/activity/src/claims/reveal.ts`: header comment; `holdOk` for a `same` hold on a placed thing: within one run
  (two zones) only when not used or placed; across two runs, the same value and the same places (as before).
- Generated: `packages/contracts/src/claims/claim-map.ts` (the 12 rows' tool holds only; checked: no other field of
  any row changed), `docs/pedagogy/review/reveal-wildfire.md`.
- `docs/completion/OWNER-RULINGS-2026-12-04.md` row 6.

## Tests

- `apps/activity/src/claims/reveal.test.ts`, new block "pairs of runs using the same tool (R2, the owner's ruling 6)",
  4 tests on records built through the app's own record:
  - ST-W-006, a calm and a windy run with the same fire line: one piece (1-2, wind 0 -> 20); dropped before R2;
  - the same fire line and the same helitack drop in both runs: a piece;
  - no piece when the fire line moved, a tool was used in one run only, or a different tool in each;
  - ST-W-001 zones: two zones of a run with a fire line are no piece; the same zones in a run without one are (run 2,
    zones 0-1 and 0-2). Checked to fail with the within-run rule removed.
  - The existing reading-2 test (a windy run with a fire line against a calm run without: no piece) is unchanged and
    passes; only its describe title now says "held the same since R2".
- `scripts/pedagogy-reveal.test.mjs` (reading-2 test): asserted the holds were `["not used"]`; now asserts `same: true`
  on both tools for exactly the same twelve entries, that they put no tool requirement on a page without tools, and
  that `owner_rulings` holds the new ruling and the superseded-in-part mark.

## Fixtures that changed (regenerated by `HAZBOT_WRITE_FIXTURES=1`)

- `fixtures/claims-map/claims-wildfire-synthetic.expected.json`: ST-W-001, ST-W-010 and ST-W-027 each gain one produced
  piece, a4p4 runs 1 and 4 (zones 0, 1, 2; drought No -> Medium), whose runs used the same fire line and the same
  helitack drop (record seqs 59/60 and 75/76). This is the pair `012-G10b.md` said reading 2 had removed.
- `fixtures/claims-map/snapshots/claims-wildfire-synthetic.claims.json`: the same three pieces in the claims part.
- Nothing else changed: no reach or menu fixture (those claims' reach did not change), no flood fixture,
  `fixtures/wildfire-model` (gate C) and `fixtures/flooding-model` unchanged.

## Verified (exact commands, from the worktree)

- `npx tsc --noEmit` in packages/contracts, stage, sim-host, reporting and apps/activity: exit 0 each.
- `npx vitest run`, exit 0 each: contracts 52 passed; stage 336; sim-host 118; reporting 141; activity 2332 passed /
  2 skipped (2328 after R1, +4 new tests here).
- `npm run -s test:scripts`: exit 0, 216 passed, 0 failed. `node scripts/check-no-notify.mjs`: ok, exit 0.
  `node scripts/pedagogy-check.mjs`: 21 checks passed, exit 0. `node scripts/pedagogy-reveal.mjs --check`: passed.
- Gate C: `cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run` exit 0 (2332 passed / 2 skipped); then
  `git diff --exit-code -- fixtures/wildfire-model` exit 0. No write-mode load race this time.
- Generators rerun: `node scripts/pedagogy-reveal.mjs`, `pedagogy-claims-map-table.mjs`, `pedagogy-dependencies.mjs`,
  `pedagogy-claims-paths-table.mjs`, `pedagogy-affordances.mjs`, `pedagogy-triads.mjs` (only `claim-map.ts` and
  `reveal-wildfire.md` changed).
- e2e: none needs a rerun for R2 (no e2e spec reads these claims' produced pieces); none was run.

## For the owner (not decided here)

1. **Same tool at different places.** Implemented narrowly: two runs count only when each tool was used at the same
   places in both. A broader reading of "using the same tool" would also pair two runs that used the same tool(s)
   anywhere (data change: hold `values: ["not used", "used"]` instead of `same: true`; the within-run zone rule in
   `holdOk` would need the same guard). Practical difference: a fire line is drawn by hand, so two runs rarely have
   the same line at the same coordinates unless the student redraws it exactly; under the narrow reading most real
   pairs that both used a fire line still do not count. Which does the owner mean?
2. **Same tool, but not the same set.** A run with a fire line and a helitack drop against a run with the fire line
   only shares "the same tool" (the fire line) but is not counted (the helitack differs). Narrow reading kept.
3. **Zones of one run with a tool.** Not counted (see above); the owner's words are about pairs of runs.

## Not verified

- No browser run; no real student record. The new pieces are seen on the synthetic fixture and built records only.
- Whether a student can reproduce a fire line's exact coordinates in a second run (the narrow reading depends on it)
  was not measured.
- That a tool used at the same places in two runs leaves the runs otherwise comparable (the tool's effect on burned
  area is the same in both) is assumed, not measured.

## R3 (2026-12-04, commit `557e8a7`): the same tool at different places counts (the owner's ruling 11)

Done by a delegated agent (Claude Fable 5.2) for the orchestrator. `docs/completion/OWNER-RULINGS-2026-12-04.md` row 11
put this note's three questions ("For the owner" above) to the owner. The answer, verbatim: "1) Same tool different
places -- the others not". So: (1) yes; (2) a fire line and a helitack against the fire line only: no, unchanged; (3)
two zones of one run that used a tool: no, unchanged. This widens R2's narrow reading of ruling 6.

**What is correct, checked against the code.** R2's note had suggested a data change to `values: ["not used",
"used"]` plus the zone guard. That is NOT what was done, because `scripts/pedagogy-reveal.mjs` (`availability`)
treats a tool hold whose values include anything but "not used" as needing the tool on the page: it would have
changed `availableOn` of the twelve claims (and so reach and menus) on every page without tools. Instead the data keep
`same: true` and `apps/activity/src/claims/reveal.ts` `holdOk` changes: for a tool held the same, two different runs
hold when the tool's value is the same in both ("used" in both or "not used" in both), wherever it was placed. Two
zones of one run still hold only when the tool was not used (R2's guard, unchanged). A levee held the same still needs
the same places (no such hold exists in either simulation's data today; levee holds are `values`). The 24
`same: true` tool holds belong to exactly the twelve claims that name no tool (ST-W-001, 006, 008, 010, 011, 016, 018,
021, 024, 027, 028, 049; the seven that point at them follow). Claims that name a tool (vary, or `values: ["used"]`
holds: ST-W-036, 037, 039, 041, 044, 045, 050) and the relative "used at another place" reading are untouched.
A different set of tools in each run still keeps the pair out (each tool must be used in both or in neither).

**Changed.**

- `apps/activity/src/claims/reveal.ts`: `holdOk` (above) and the header comment.
- `docs/pedagogy/store/authored/reveal-wildfire.json`: `owner_rulings` gains the ruling 11 entry (question, verbatim
  words, date, that it widens ruling 6's narrow implementation, the reading applied); the ruling 6 entry keeps its
  text and gains "[Widened on 2026-12-04 by the owner's ruling 11 ...]"; each of the twelve entries' `basis.hold`
  gains a reading quoting ruling 11. No hold changed.
- Generated: `docs/pedagogy/review/reveal-wildfire.md` (the rulings and readings). `claim-map.ts` unchanged.
- `apps/activity/src/claims/reveal.test.ts`: R2's "still no piece: the fire line moved, a tool used in one run only,
  or a different tool in each" (which pinned the narrow reading) is replaced by three tests: the same tool at
  different places is a piece (runs 1-2, ST-W-006; checked to fail on the previous `holdOk`); a tool used in one run
  only is no piece; a fire line and a helitack against the fire line only (at a different place, and at the same
  place) is no piece, nor a different tool in each run. The zones test ("two zones of one run that used a tool are
  still no piece") is unchanged except its title.
- `scripts/pedagogy-reveal.test.mjs`: asserts the ruling 11 entry and the "Widened" mark.

**Fixtures that changed** (`HAZBOT_WRITE_FIXTURES=1`):

- `fixtures/claims-map/claims-wildfire-synthetic.expected.json`: ST-W-001, ST-W-010 and ST-W-027 each gain one
  produced piece, a4p4 runs 2 and 4 (drought No -> Medium), which both used a fire line and a helitack drop, at
  different places (record seqs 65/66 against 75/76).
- `fixtures/claims-map/snapshots/claims-wildfire-synthetic.claims.json`: the same three pieces in the claims part.
- Nothing else: `fixtures/wildfire-model` and `fixtures/flooding-model` unchanged.

**Gates (R3).** `tsc --noEmit` exit 0 in all five packages; vitest contracts 52, stage 336, sim-host 118, reporting
148, activity 2352 passed / 2 skipped (2350 after G15b, +2 here: three tests replace one); `test:scripts` 217 pass;
`check-no-notify` ok; `pedagogy-check` 21 passed; `pedagogy-reveal --check` passed; gate C exit 0 with the two
fixture changes above; replay sha1 `2a61529c5f1cd0d14aecd0c99046b66b5d2423a1`.

### Not verified (R3)

- No browser run; no real student record. The new pieces are seen on the synthetic fixture and built records only.
- That two runs with the same tool at different places are otherwise comparable (the tool's effect on burned area
  differs with its place) is the owner's ruling, not a measurement; nothing here measures it.
- No e2e spec reads these claims' produced pieces (as for R2); none needs a rerun for R3.
