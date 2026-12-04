# 012-R1: the owner's review answers of 2026-12-04 applied

Plan 012 (`docs/plans/2026-12-02-012-feat-claims-maps-and-moves-framework-plan.md`). Worktree
`~/.hazbot-worktrees/claims-map`, branch `claims-map`, from HEAD `160b9e9`. Done by Claude Fable 5.2 (unit agent) for
the orchestrator. No browser, e2e run, network, model API, new dependency or spending. The owner's filled statement
sheets (`wildfire-statements.md`, `flood-statements.md`) are untouched. `EVIDENCE_KINDS` is unchanged (18 entries,
`opening` last). G14 is NOT ticked.

Commit: `30bf5cf`. Inputs: `docs/completion/OWNER-RULINGS-2026-12-04.md` rows 3, 8 and 9; the owner's answers, verbatim, in
`docs/pedagogy/review/answers-2026-12-04-mapping/responses.json` (16 rows: the TR-F-05 wording and 15 mapping rows) and
`docs/pedagogy/review/answers-2026-12-04-tours/responses.json` (27 rows).

## What changed

### a. TR-F-05 / ST-F-026 `leadsTo` (ruling 3)

- `docs/pedagogy/store/authored/triads-flood.json`, TR-F-05 sign 3 (ST-F-026): `leadsTo` replaced by the owner's
  approved words, verbatim ("Bolstering it means heavy against extreme rain, ... so the result of this comparison is
  still not established."). Old: "... G1 quotes \"flooding for more than 11 days\" in the extreme case; the days of a
  Very Long storm are not established (FLOOD_STORM_LENGTHS), so whether this alone shows flooding after the rain is not
  established." The position gains `leadsToApproval` (date, by, how: the answers file, row
  `wording-TR-F-05-ST-F-026: approve`, and the old text).
- `scripts/pedagogy-triads.mjs`: the check "leadsTo has one or two sentences" refused the approved text (5 sentences).
  A `leadsTo` carrying `leadsToApproval` (date, by, how) is now exempt; one without it is still held to two sentences.
  `established` stays false (the approved words say the result is still not established).

### b. The experience mapping approved and wired (ruling 8)

- `triads-wildfire.json`, `triads-flood.json` `experienceMapping`: `status` "approved", an `approval` record (the owner,
  2026-12-04, how: the answers file and ruling 8/9), `asked`/`note` updated, and each row gains `owner`: the owner's
  answer for that row, verbatim (`{ answer, note }`).
- `scripts/pedagogy-triads.mjs` `checkExperienceMapping`: an approved mapping needs an owner answer on every row; an
  optional `note` must be non-empty. The sheet `docs/pedagogy/review/triad-experience-mapping.md` (generated) prints
  APPROVED, a new Status paragraph saying what approval did, the owner's answer in the Owner column, and a row's note in
  the Why column.
- Wiring, as the sheet's Status paragraph ("a later unit wires it into the menu") and plan G10's amendment ("until the
  proposed mapping ... is approved") describe:
  - `packages/contracts/src/claims/claim-reach.ts`: `ClaimPaths.experienceMapping` (`{ name, targets }[]`); new
    `MenuExperienceFit` (`{ name, targets, status: "observed" | "not-observed" }`); `MenuTriadFit` gains
    `holdsExperiences` and `notYetExperiences`.
  - `scripts/pedagogy-claims-paths-table.mjs` `experienceMappingOf`: copies an APPROVED mapping into
    `packages/contracts/src/claims/claim-paths.ts`; a proposed one is written as `[]` (read by nothing); a target that
    is not a G4 experience or skill fails the generator.
  - `apps/activity/src/claims/menu.ts`: `MenuOptions.experiences` (G7's `ExperienceFacts`). Rule: a name is
    `observed` when G7 shows a piece for any of its targets; `not-observed` when G7 reads (observable) every target and
    shows none; otherwise (no facts given, no mapping row or no target, or a target G7 cannot observe and none
    observed) the name stays under `experiencesNotEvaluated`. Facts of the other simulation are refused.
  - `apps/activity/src/claims/snapshot-part.ts`: hands G7's facts (already computed for the part) to the menu; the
    schema gains the two lists. `reach-fixtures.testkit.ts` `outputOf` passes them too.
  - The plan's G10 entry has a dated amendment saying so.

### c. `placed-levees` (ruling 9: "Yes, require a completed run with a levee in place")

- Choice: a NEW G4 experience `EXP-F-ran-with-levee` in `dependencies-flood.json`, and the mapping row retargeted to
  it. `EXP-F-placed-levee` is unchanged. Why: no edge of `dependencies-flood.json` points at `EXP-F-placed-levee`, but
  `affordances-flood.json` (levees `useBasis`: "LeveeAdded (G7's EXP-F-placed-levee reads the same event)") uses it as
  "the student used the levee tool", which a run requirement would make false; and its owner-reviewed G4 description
  is "placed a levee". Tightening it would have changed both.
- The rule implemented (`apps/activity/src/claims/experiences.ts`, reader `EXP-F-ran-with-levee`): a completed run of
  flood's run lifecycle (`run-lifecycle.ts`: SimulationStarted opens it, SimulationEnded with reason `ByItself` completes
  it; a Restart, Reload or any other SimulationEnded reason abandons it, so it is never completed: the same test as
  `run-ended` in `engine/external/recorded.ts` `triggerOf`) whose levee set is not empty. The levee set is plan 011
  decision D3's (`sims/flooding-model/facts/settings.ts` `floodRunSettings`): every levee in the run's Start payload
  (in place when the run started, even if removed during it) plus every levee in the natural end's
  `outcome.leveeWaterLevels` (in place when it ended, whether placed before or during the run). Not counted: a levee
  added and removed before the run (in neither list), and one added and removed within the same run (in neither list).
  One piece per qualifying run: page, seqs [started, ended], run.
- `why` of the row and the review sheet row say what is now required, "Changed by the owner's ruling of 2026-12-04
  (ruling 9 ...)", and keep what was proposed before.

### d. `saw-levee-worsen-other-bank` note

The row gains a `note` (printed in the sheet's Why column). What the code reports, as checked:
- `apps/activity/src/sims/flooding-model/run-data.ts` `FloodOutcome`: per completed run, one total flooded area at the
  end (`floodAreaAcresAtEnd`), the three gauges' river depths at start and end (`baselineGaugeReadings`,
  `finalGaugeReadings`), and the water depth at each placed levee (`leveeWaterLevels`). `readOutcome` does not copy
  the end payload's `baselineCrossSections` / `finalCrossSections` (left and right water depth at the three gauge
  cross sections, `docs/sims/flooding-model/INVENTORY.md`; present in the captured
  `fixtures/flooding-model/facts-captured-a1p7-two-runs.jsonl`, all 0 at the end there).
- `packages/sim-host/src/sims/flooding-model/time-course.ts`: the hourly series is the total flooded area
  (`stores.floodAreaDataset`) and the three gauges (`stores.gaugeReadingDataset`), nothing per bank.
- A levee is recorded by x, y and segment index only; which bank it is on is not in the record (as `reveal.ts`
  `UNEVALUABLE["placed on one bank"]` already says).
The note says detecting it would need the flooded area or depth of each bank and downstream over the run, and which
bank each levee is on; whether the simulation exposes water by place to our page was not checked.

### e. Tours approved (ruling 8)

- `affordances-wildfire.json`, `affordances-flood.json`: `status` "APPROVED", `reviewed_by_owner` true, a `review`
  record (date, by, how, and `general`: the three general rows gen-setup, gen-always, gen-switch with question, answer
  and note; gen-switch in both files), and each affordance's `owner` answer verbatim. The two notes verbatim: flood
  `map` "We should make a plan for how to enable navigation/pointing on the flood map"; `gen-setup` "This is correct
  for now — we'll be rethinking this design choice as we proceed and test". Edited as text, so the files' layout is
  kept.
- `scripts/pedagogy-affordances.mjs`: status PROPOSED or APPROVED; APPROVED needs the review record and an owner answer
  on every row; the sheet prints the status, each row's answer and a section "The owner's answers on the general rows";
  the contracts table's header comment names each file's status (`claim-affordances.ts` changed in that comment only).
- The plan's G14 entry has a dated amendment. G14 stays unticked; the flood-map pointing plan is not written.

### f. Rulings rows 3, 8, 9 updated in `docs/completion/OWNER-RULINGS-2026-12-04.md`.

## Tests changed or added

| Test | Before | Now asserts |
|---|---|---|
| `apps/activity/src/claims/menu.test.ts` "the proposed experience mapping is not consumed until approved" (pinned "not approved") | both mappings `proposed`; every menu lists triad names under `experiencesNotEvaluated` | replaced by the block "the approved experience mapping, read by the menu" (6 tests): both mappings approved 2026-12-04 and `claim-paths.ts` carries exactly their rows (placed-levees -> EXP-F-ran-with-levee); wildfire ST-W-050/TR-W-21 with facts: used-firelines-or-helitack observed, saw-fire-cross-fireline not evaluated; flood a4p5 TR-F-09: placed-levees observed, saw-levee-worsen-other-bank not evaluated; TR-F-05: read-the-graph and saw-flood-continue-after-rain not-observed; on every fixture each name is in exactly one place and only names with an unobservable target stay unevaluated; with no facts nothing is evaluated, and the other simulation's facts are refused |
| `menu.test.ts` TR-W-21 hand-written menu | `experiencesNotEvaluated` only | also `holdsExperiences: []`, `notYetExperiences: []` (no facts given) |
| `scripts/pedagogy-claims-paths-table.test.mjs` "the proposed experience mapping is not consumed until approved" (pinned "not approved") | status proposed; table identical with the mapping deleted | "the approved experience mapping is copied into the table; a proposed one is not": status approved; `buildPaths` rows equal the authored rows; proposed -> `[]`; an unknown target is refused; committed table equals the generator's output |
| `scripts/pedagogy-triads.test.mjs` mapping test (pinned "proposed", "PROPOSED, NOT APPROVED", empty owner column) | status proposed; sheet PROPOSED; 15 `approve \| change:` cells | status approved, approval 2026-12-04, each row's `owner` equals the answers file; refusals (no approval record, no owner answer, proposed with a record); sheet APPROVED, no empty answer cell, placed-levees row names EXP-F-ran-with-levee with the ruling and `change: "..."`, saw-levee row has the Note and `approve: "..."` |
| `pedagogy-triads.test.mjs` (new) "an owner-approved leadsTo is kept verbatim" | | the exact approved text; check passes; without `leadsToApproval` it fails with "5 sentences"; an incomplete record fails |
| `scripts/pedagogy-affordances.test.mjs` "the authored files pass" (pinned PROPOSED / not reviewed) | status PROPOSED, reviewed_by_owner false | status APPROVED, reviewed_by_owner true, review 2026-12-04, every row's and general row's answer equals the answers file |
| `pedagogy-affordances.test.mjs` sheet test (pinned PROPOSED, empty owner column) | `**Status: PROPOSED.**`, every row ends `\| \|` | `**Status: APPROVED**`, every row ends `\| approve \|` except flood map with its note; gen-setup note printed |
| `pedagogy-affordances.test.mjs` "the checks are not blind" | | + no owner answer, no review record, APPROVED without reviewed_by_owner are refused; a PROPOSED file with none passes |
| `apps/activity/src/claims/experiences.test.ts` | | + EXP-F-ran-with-levee on the a4p5 fixture (runs 2 and 3); + 6 tests on built records: levee placed and no run (not met); run ended by itself with a levee in place (met); levee removed before the run (not met); run ended by Restart, and a SimulationEnded "SimulationRestarted" (not met); levee placed mid-run kept to the end (met) / added and removed in the run (not met); only the run with a levee counts |
| `apps/activity/src/claims/snapshot-part.test.ts` | menus equal `menusOf(..., { affordanceUse })` | menus equal `menusOf(..., { affordanceUse, experiences })` (the part now hands G7's facts to the menu) |

## Fixtures and generated files that changed (all regenerated, none edited by hand)

- `fixtures/claims-map/*.expected.json`, the 8 flood ones: G7's experience list gains `EXP-F-ran-with-levee` (13
  lines each; 36 in `claims-flood-synthetic` and `flood-facts-synthetic-a4p5-levee-mid-run`, which have runs with
  levees: pieces for a4p5 runs 2 and 3).
- `fixtures/claims-map/reach/*.expected.json`, all 18: every menu's triads gain `holdsExperiences` /
  `notYetExperiences`, and names leave `experiencesNotEvaluated` where they are now evaluated.
- `fixtures/claims-map/snapshots/claims-flood-synthetic.claims.json`: the flood experience list gains the new
  experience (no menus are named there).
- `apps/activity/src/engine/external/snapshot.schema.json`, `apps/activity/src/sims/flooding-model/facts/snapshot.schema.json`:
  the two new menu fields; flood's experience id enum gains `EXP-F-ran-with-levee`.
- `packages/contracts/src/claims/claim-map.ts` (the new experience), `claim-paths.ts` (`experienceMapping`),
  `claim-affordances.ts` (header comment); `docs/pedagogy/review/dependencies-flood.md`, `triads-flood.md`,
  `triad-experience-mapping.md`, `affordance-tours.md`.
- `fixtures/wildfire-model` and `fixtures/flooding-model`: unchanged.

## Verified (exact commands, from the worktree)

- `npx tsc --noEmit` in packages/contracts, stage, sim-host, reporting and apps/activity: exit 0 each.
- `npx vitest run`: contracts 52 passed; stage 336; sim-host 118; reporting 141; activity 2328 passed / 2 skipped
  (baseline 2316: +12 new tests). No failures.
- `npm run -s test:scripts`: 216 passed, 0 failed (baseline 215, +1).
- `node scripts/check-no-notify.mjs`: ok, exit 0. `node scripts/pedagogy-check.mjs`: 21 checks passed, exit 0.
- Gate C: `cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run` passed 2328 / 2 skipped; then
  `git diff --exit-code -- fixtures/wildfire-model` exit 0. (The first write-mode run, with HAZBOT_WRITE_SCHEMA=1 too,
  regenerated the schemas and failed 21 tests that compared against the not-yet-written files; the plain rerun passed.)
- Generators rerun: `node scripts/pedagogy-dependencies.mjs`, `pedagogy-claims-map-table.mjs`,
  `pedagogy-claims-paths-table.mjs`, `pedagogy-triads.mjs`, `pedagogy-affordances.mjs`.

## e2e specs to rerun (none was run here)

- `apps/activity/e2e/claims-demo.spec.ts`: it builds the claims part and compares it with the live snapshot; the part
  now carries `holdsExperiences` / `notYetExperiences` in each menu triad and flood's experience list has one more
  entry. Both sides use the same code, so it is expected to pass, but it was not run.
- `apps/activity/e2e/affordance-tour.spec.ts` reads no changed value (tours and targets unchanged); not needed for this
  unit. (It has another unit's uncommitted edits, left untouched.)

## Not verified

- No browser run of anything here. EXP-F-ran-with-levee is tested on records built from the app's own events
  (SyntheticStream) and on the a4p5 fixture; no captured record with levees and a Restart exists.
- That flood's SimulationStarted payload always lists the levees in place at Start, and the natural end's
  `leveeWaterLevels` every levee in place at the end, rests on `docs/sims/flooding-model/INVENTORY.md` and
  `docs/completion/S5.md`; it was not re-measured.
- Whether the simulation exposes water depth by place (needed to detect `saw-levee-worsen-other-bank`) was not checked.
- The menu's evaluation is facts only: nothing chooses a triad by it, and no chooser was run with it.
