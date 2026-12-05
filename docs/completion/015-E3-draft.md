# 015-E3 (draft): the build plan for the flood engine and scaffolding

Plan 015, unit E3. Written 2026-12-05 by a planning agent (Claude Opus 5.5) for the orchestrator (Claude Fable 5.2),
worktree `/Users/chaddorsey/.hazbot-worktrees/claims-map`, branch `flood-chooser`, HEAD `7644a58`. Documents only: no
code, store, spec, fixture or other plan was changed. The plan is a DRAFT awaiting the owner:
`docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md`.

## What was read

- Plan 015 whole (all "Owner's …" sections, stage E); `docs/completion/OWNER-ANSWERS-2026-12-05.md`; the design
  `docs/design/2026-12-05-flood-engine-and-scaffolding-design.md` (all sections, W1 to W14); `E2-offline-check.md`
  (all tables) and `015-E2.md`; `E1b-concept-map.md` Part 5 and its outline; `015-F1.md`; the outline and section 8
  of `SYSTEMS-REASONING-AND-PLAN-010.md`; plan 014 (whole, as the format model), plan 013 (outline), plan 016 (header,
  start here, section 6 units); `tools/e2e/README.md`; `B1-replay.md` on the curves; `011-F6.md` sections 3 and 4.
- Code (read, not run): `engine/external/flood.ts`, `flood-triggers.ts`, `recorded.ts`; `claims/reach.ts`, `menu.ts`,
  `snapshot-part.ts`, `pick.ts` (signatures); `features/flood-statement.ts`, `statement.ts`, `statement-words.ts`,
  `flood-facts.ts` (header), `ring.ts`, `bar-spot.ts` (headers), `engine.ts` (exports);
  `sims/flooding-model/run-lifecycle.ts` (header), `pages.json`, the E2 harness (constants and seen-enough test);
  `packages/contracts/src/engine.ts` (`FLOOD_PROPOSAL_TRIGGERS`, `LADDER_RUNGS`, `ENGINE_BUDGET`, `EvidenceRef`),
  `evidence.ts` (statement, opening, time-course entries), `actions.ts` (`SOURCES`, `ACTION_SPECS`), `opening.ts`,
  `claims/claim-moves.ts` (move ids, `MOVES_NOT_BUILT`); `packages/reporting/src/frameworks.ts`; the flood extractor's
  header; flood fixtures for the cut and pause payloads.
- The data side: only `ls` of `analysis/e2-out/` and `shasum` of `e2-aggregates.json`
  (`a59e7b5b68977675ebf53bdad7c181985a6d39ac`). No student file was opened.

## Findings that correct the design (recorded in the plan as C1 to C6, with evidence)

- C1: the record holds a run's time course only at a natural end; "past the peak" cannot be read live at a cut or
  pause from what is recorded today (unit M0 measures).
- C2: the card already asks the approved "Which run is your evidence?" and cannot save an Agree or Disagree without a
  completed run; the evidence request's new part is the two extra choices and a stance without a run.
- C3: ST-F-032's card wording is already the observation alone (015-F1); W8 reduces to the reason claim.
- C4: a paused run is a run in progress for `floodPoseProblem`, so M6's pause option changes a page rule.
- C5: no `Source` fits an interface prompt; the opening's `prompted-neutral` precedent is followed.
- C6: `deriveTransitionMenu` throws for a claim not within reach, and reach excludes evidenced claims: the mechanism of
  M1.

## Decisions left to the owner (in the plan as D1 to D18, each with a recommendation)

D1 stance with no run (yes); D2 unfinished runs citable (yes); D3 M1 moment check (option a); D4 budget numbers and
prompts not counted (yes); D5 M2 priority (yes); D6 M3 no evidence request for claims no run can show (yes); D7 M4
knowledge side; D8 M6 cards at a pause and at return (yes); D9 M8 keep P0; D10 new moves rows and `rule` on flood
(approve); D11 trigger names (approve); D12 confirm the readings of e1 and e2; D13 seen-enough conditions as product
rules (approve); D14 ladder rungs with ring and walk (as specified); D15 the open flood page (as specified); D16 "Why?"
once at the opening after "know"; D17 reach items held until after the gate; D18 the wording sheet. M5, M7 and M9 are
decided in the plan as technical (TD7, TD8) and listed for the orchestrator.

## What could not be verified

- Whether the simulation's series can be read at a pause or at a cut (M0); whether the map preset can change without a
  frame reload (M0).
- Whether a sibling can point at an element of our page with today's actions and targets (P4, I4 bail out if not).
- Whether claim kinds can reach the activity without crossing the reporting boundary (F4 bails out if not).
- Whether the harness can take the product's scheduler unchanged (H2); whether E2's M2 and M5 figures reproduce
  exactly by switches (H1).
- How long the new whole-run specs take with native Chrome.
- No command but `ls`, `grep`, `sed`, `shasum` and the check below was run; no test, gate or browser.

## Check

`node tools/flood-data/check-no-ids.mjs /Users/chaddorsey/hazbot-data/flood/flood-2517-completers-selection.json
docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md docs/completion/015-E3-draft.md`: 0
findings in each file, exit 0 (run before this line was edited; the edit adds no number from 1 to 4 as a count).
