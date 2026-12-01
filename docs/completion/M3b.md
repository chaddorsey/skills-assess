# M3b — Connected Bio on the same page (plan 004, unit S13)

Written 2026-12-01 by the orchestrating session in repo
`/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main`. Governing plan:
`docs/plans/2026-11-30-004-feat-sim-adapter-and-flood-plan.md`. Code under test: commit
`ab35400`; every later commit up to this note changes only files under `docs/`.
Read `docs/completion/M3a.md` first; gates A, B and C are reported there and not repeated.

## Result in one line

M3b is reached: one Hazbot page loads wildfire, flood or Connected Bio by key; Connected
Bio is built from its pin with two patches, five student actions are recorded, and Hazbot
looks, points and rings at five controls without pressing any.

## What was verified, by the orchestrator's own runs

Main checkout, `HAZBOT_PORT=5302`, one run at a time, network guard on.

| Check | Result | Run label, commit |
|---|---|---|
| `m3b.spec.ts` | 2 passed, 33.5 min | `m3b-1`, `7a88fde` |
| `cbio-boots.spec.ts` | 3 passed; 318 simulation steps and 0 record entries in 30 s; no `addDataPoint` | `m9-cbio-boots`, `fe72701` |
| `cbio-actions.spec.ts` | 4 passed; hands 9.9-12.8 px from the five anchors (limit 16) | `fin2-cbio-actions`, `ab35400` |
| Gates A and C, gate B's twelve specs | pass | `docs/completion/M3a.md` |
| Connected Bio build | pin `cde8b844006f79465fe33a22198a852152868a65`; patches `0001-build-on-current-node.patch`, `0002-log-student-actions.patch`; build exit 0 | `docs/completion/S11.md` |

What `m3b.spec.ts` asserts:

- Test 1, one session: wildfire, flood, then Connected Bio at page `a2p1` (Run, then
  Pause). Run counts are 1, 1 and 0. Each key's entries are under its own prefix
  (`hazbot.evidence.v1.`, `hazbot.evidence.flooding-model.v1.`,
  `hazbot.evidence.connected-bio-spaces.v1.`).
- Test 2: a Connected Bio population runs for ten minutes (10,082 steps, 3 record
  entries, 582 characters in localStorage); then the wildfire page in the same profile
  reports its `session` entry `persisted: true`, and a new `SparkButtonClicked` is found
  under wildfire's prefix.

## Not verified

- Where Hazbot's body stands under Connected Bio's `reachControls` rule was measured,
  not looked at by a person.
- The short point pose seen on flood (`M3a.md`, recorded failure 1) was not seen in
  three `cbio-actions` runs with the settle wait, and could still occur.
- Connected Bio has no run outside its population space, and no derived facts.
- Only the pages `cbio-boots` and `cbio-actions` name were driven.

## Owner decisions

Amendment 95 (the key list in one flood test; `reachControls`; the settle wait) was
confirmed by the owner on 2026-12-01.

## Reruns on `ab35400` (2026-12-01)

Run after this note was first written, on the main checkout at `ab35400` (later commits
change only `docs/`).

| Spec | Result | Load (one-minute, start to end) | Run label |
|---|---|---|---|
| `cbio-boots.spec.ts` | 3 passed (8.4 min) | 25.9 to 38.0 | `fin3-cbio-boots` |
| `m3b.spec.ts` | 2 passed (49.1 min); ten-minute test 9,892 steps, entries 3 to 3, 582 localStorage characters | 21.6 to 28.3 | `par-m3b` |

`par-m3b` ran on port 5303 at the same time as the serial runs on port 5302, at the
owner's request ("If we can safely run one or more in parallel, it would be worth the
try this morning"). That departs from plan 004's one-worktree-at-a-time rule for this
one run. A second, serial `m3b` run was started and stopped by the orchestrator as
redundant; it produced no result.

