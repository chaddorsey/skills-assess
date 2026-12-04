# Owner rulings of 2026-12-04 not yet carried out (plan 012 and neighbours)

Written by the orchestrator (Claude Fable 5.2) so the rulings survive a context clear. Each is the owner's own
words, with the question it answered. Delete a row's "Not done" when the work is committed, and name the commit.

| # | Question put to the owner | Owner's answer, verbatim | Status |
|---|---|---|---|
| 1 | Keep or remove flood's `claims-demo` script on student pages (`012-G12.md`, owner item 1) | "1) keep" | Nothing to do. |
| 2 | Should the recorded trigger `run-ended` count only natural ends, not Restart (`012-G12.md`, owner item 3) | "2) yes, natural ends only" | Done in `9282c91`. |
| 3 | Revise the stale `leadsTo` note of TR-F-05 / ST-F-026 in `docs/pedagogy/store/authored/triads-flood.json` ("the days of a Very Long storm are not established") | "3) revise it -- and give me that as a review page" | Review page published (https://claude.ai/artifact/H2yCqWxSnrakeHQdD8egvu, collection `answers`, doc `wording-TR-F-05-ST-F-026`; the same page holds the 15 rows of `docs/pedagogy/review/triad-experience-mapping.md`). Not done: read the answers, save them under `docs/pedagogy/review/answers-2026-12-04-mapping/responses.json`, apply. |
| 4 | G15's button wording: is "Can't test -- this statement is an opinion." (the plan's wording) the one to use | "3 and 4 are fine." (3 = this wording) | Not done: unit G15. |
| 5 | Whether to fix the flood placement defect (Hazbot's `moveTo` to a bottom-bar control leaves it standing on the neighbouring control; plan 004 S9, `flood-actions.spec.ts` hand 24 to 48 px from the bar controls; visible in `012-G12-shots/moment-3-flood-rain-duration.png`) | "3 and 4 are fine." (4 = fix it; the orchestrator's reading) | Not done. |
| 6 | Whether a pair of runs with the same tool used in both counts as evidence (ruling 2 of `012-G5c.md` currently drops such pairs) | "Pairs of runs using the same tool can count as evidence." | Not done: reverses that part of G5c's ruling 2; `reveal-wildfire.json` owner_rulings and `apps/activity/src/claims/reveal.ts` to follow, fixtures regenerated. |
| 7 | Raise the load cap for starting a browser run from 15 to about 20, keeping one Playwright run at a time (the orchestrator's recommendation) | "Go with 20" | In force from 2026-12-04: a run may start when no other `playwright test` process exists and the 1-minute load is at most 20. |
| 8 | The two review pages (experience mapping with the TR-F-05 note; the tours). Answers saved in `docs/pedagogy/review/answers-2026-12-04-mapping/responses.json` and `answers-2026-12-04-tours/responses.json` | "Reviews are done on both pages". Tours: 27 of 27 approve. Mapping: 15 of 16 approve; `placed-levees` Change. Notes: flood `map` "We should make a plan for how to enable navigation/pointing on the flood map"; `gen-setup` "This is correct for now — we'll be rethinking this design choice as we proceed and test"; `saw-levee-worsen-other-bank` "Should note what would need to change for us to detect this" | Not applied yet. The flood-map pointing plan is a follow-up outside G14, not written. |
| 9 | Triad experience `placed-levees` ("has placed levees and run"): today it maps to `EXP-F-placed-levee`, one `LeveeAdded` event with no run required. The owner asked "Does the mapped-to portion need to record that a run was triggered?"; the orchestrator recommended requiring a completed run with a levee in place | "Yes, require a completed run with a levee in place" | Not done. |

Also outstanding with the owner: the tours sheet (https://claude.ai/artifact/QcnmA4d8RHeX6tkqBxcyNj, collection
`answers`; unit G14 stays unticked until it is reviewed and the visibility follow-up in `012-G14.md` is settled).
