# FRX: flood-resources.spec.ts test 1, the Skip of "Why?" that never showed (completion note)

Unit FRX. Built 2026-12-11 in worktree `/Users/chaddorsey/.hazbot-worktrees/frx`, branch `frx`, cut from
`flood-engine` at `ce013663`, by a build agent. Read this note without any conversation history.

## The failure

`apps/activity/e2e/flood-resources.spec.ts`, test 1 ("resources=1 with drafts=1 and a family: ..."), timed out after
8 minutes at `page.getByTestId("statement-why-skip").click()` (858 retries, "waiting for element to be visible").
Test 2 passes. `drafts=1` is NOT the difference: test 2 never answers a statement.

## The cause, with the evidence

The spec posed ST-F-013, clicked Agree, then clicked Skip on "Why?", assuming (its comment) "ST-F-013: no run can bear
on it, so no picker". That stopped being true at **`fe1435e8`, plan 020 unit CG2** ("enter the claim-gap records ...
on CG1's best guesses", flood's work, this session's line; docs/completion/020-CG2.md). CG2 gave ST-F-013 a claim
record in `packages/contracts/src/claims/claim-map.ts` with `reveal.kind: "conditions"` (within-run at the three
gauges). Before `fe1435e8` ST-F-013 had no record (`git show fe1435e8^:packages/contracts/src/claims/claim-map.ts`
has no `"id":"ST-F-013"` line). `bearsOnRunsIn` (`apps/activity/src/features/statement-mount.ts`) returns false for a
missing record and true for a `conditions` reveal, so since CG2:

- `features/statement.ts`: `noPicker` is false for ST-F-013, so Agree opens the evidence picker ("Which run is your
  evidence?", "No run has finished yet ...", "I haven't seen this happen", "Back"), and the "Why?" frame stays
  `hidden`.
- `features/resources.ts`: the note's trigger `stanceNoRunCanShow` no longer fires on an agree on ST-F-013.

CG2 updated the unit tests for this (`features/resources.test.ts`: "ST-F-013 is now a claim record a run can bear on
... The agree is given on ST-F-007"), but not this e2e spec.

Live check (one headless Chrome on `npx vite --port 5481`, the spec's URL plus `defaults=off`, because Playwright runs
with `VITE_HAZBOT_DEFAULTS=off`; the script replays the spec's steps): after Agree on ST-F-013,
`statement-why-skip` exists, its own computed display is `block`, but its rect is 0x0 because its ancestor
`statement-why` is `hidden` (display none); `statement-cite` (the picker) is shown at 244x130 with `statement-not-seen`
inside it; the card is in `thinking-region`; nothing covers it. The statement had not been answered (the record has
only the posing). Playwright's page snapshot at the failure shows the same picker.

Note for anyone replaying: a dev server started with `env -u VITE_HAZBOT_DEFAULTS` applies the defaults profile
(situations=1 and the rest), which changes the flow (the scheduler's `maxResources` 1 suppresses the note); add
`defaults=off` to the URL to match Playwright.

## The product is right; the test was stale

A student on that card can go on: "I haven't seen this happen" (or a run) records the answer. The flow changed by
CG2, a best guess entered under plan 020's standing instruction ("Work proceeds on the best guess. The owner's later
answers win"). If the owner declines CG-11, ST-F-013 goes back to no record and the old spec flow would work again.

> **Update, 2026-12-11 (plan 020 unit CG3, `docs/completion/020-CG3.md`).** The owner approved CG-11, verbatim
> "approve the five claim-gaps items" (plan 020, section "The owner's answers on the claim-gaps sheet and on wildfire's
> notebook (2026-12-11, verbatim)"). ST-F-013 stays a claim record, so the spec's current form (the agree given on
> ST-F-007) is final; the old flow does not return. The sentence above is kept as written then.

## What changed

Only `apps/activity/e2e/flood-resources.spec.ts`, test 1, named "Unit FRX" in the spec: after the risk signs on
ST-F-013, the spec poses ST-F-007 (a2p6's, no run can bear on it: no picker), clicks Agree and Skip. This is the same
substitution CG2 made in `resources.test.ts`. No assertion was loosened or removed: pointAt 2, moveTo 2, showSigns 1,
the note ushered, the log `["water-table", "risk-claims", "about-model"]`, no rejections, no page errors all still
assert; the live replay of the amended flow gave exactly those values. No product code changed.

## Gates

- `npx tsc --noEmit -p .` in apps/activity (includes e2e): clean.
- `npx vitest run src/features/resources.test.ts src/features/flood-situations-d6.test.ts`: 25/25.
- Replay pin: `63b903c0bc9c6e8f52d9b4518267c2f6a187923a`, unchanged.
- Playwright: see the commit message / report for the run's result.

## Neighbours at risk

Specs that click `statement-why-skip` or `statement-why-save`: flood-ask (ST-F-008, ST-F-007), flood-revisit and
m-flood-scaffold (ST-F-042), ox9-test-this (ST-F-005), wildfire-ask (ST-W-012). None answers a statement CG2 moved
(ST-F-012, 013, 016, 017, 033), so none is at risk from this cause. wildfire-resources.spec.ts test 3 poses ST-F-013
but does not answer it. cg2-route8.spec.ts was written for CG2. Not run.
