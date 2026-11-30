# Simulations — repo layout convention

Written 2026-11-30, when the owner asked for Hazbot to be generalised from the wildfire
simulation to two more (flood, Connected Bio) and gave permission to reorganise the repo.
**This note does not govern.** It records the layout rule and which moves are done and
which are deliberately deferred. The governing plans are in `docs/plans/`.

## The rule

Anything that belongs to one simulation lives under a folder named by that simulation's
key in `upstream.lock.json`. Anything not under such a folder is meant to be shared.

| Key | Upstream | Pin (2026-11-30) |
|---|---|---|
| `wildfire-model` | `concord-consortium/wildfire-model` | `10193cc` |
| `flooding-model` | `concord-consortium/flooding-model` | `083868b` (`master`, "build: Update to v2.6.1") |
| `connected-bio-spaces` | `concord-consortium/connected-bio-spaces` | `236cd95` (`master`, v2.1.0, last commit 2021-07-30) |

`upstream.lock.json` also pins `coachmarks` (`ace70bc`), Concord's coach-marks library.
It is a reference clone, not a simulation: it has no folder here (plan 003, amendment 65).

The two new pins are the heads of `master` on the day they were cloned, and both match
what the curriculum embeds (checked 2026-11-30; details in each `CURRICULUM.md`):

- `flooding-model` `083868b` carries the tag `v2.6.1`, the version `flood.concord.org`
  served on 2026-11-30. Do not pin `origin/production`: it is `faea37b`, v2.3.0 from
  2022-08-30. The upstream README's statement that `production` is stable is stale.
- `connected-bio-spaces` `236cd95` has an empty `git diff` against `origin/production`,
  which is what the curriculum's embeds load.

Neither had been built when this note was written; each `INVENTORY.md` records its build
result.

## Where things go

| What | Path | State |
|---|---|---|
| Pinned clone (git-ignored) | `upstream/<key>/` | Done for all three. `npm run upstream:sync -- <key>`; no argument means `wildfire-model` |
| Private patch series | `patches/<key>/` | Exists for `wildfire-model` only. The other two have no patches. A patch must be named in the governing plan before it is written (amendment 62) |
| Inventory of what upstream built | `docs/sims/<key>/INVENTORY.md` | Not written for the two new sims. Wildfire's stays at the repo root as `INVENTORY.md` (see "Not moved") |
| Curriculum page tables | `docs/sims/<key>/CURRICULUM.md` | Written for flood (sequence 678) and Connected Bio (sequence 573). Wildfire's is a section of the root `INVENTORY.md` |
| Curriculum inputs (sequence JSON, saved pages) | `docs/sims/<key>/inputs/` | Saved for flood and Connected Bio. Wildfire's is `docs/inputs/concord-sequence-830.json` |

## Not moved, and why

These moves fit the rule but were left alone on 2026-11-30:

- **`INVENTORY.md` (wildfire) stays at the root.** Seven documents cite it by that path,
  including governing plan 001, completion note `U0.md`, and
  `docs/design/family/group/SCENARIOS.md`, which belongs to a peer session and must not be
  edited.
- **`fixtures/` is not split into `fixtures/<key>/`.** Every fixture is wildfire's today.
  Thirty-one code references and the governing plans cite the current paths.
- **`apps/activity/src`, `packages/contracts`, `packages/sim-host` are not split into
  shared and per-simulation parts.** Wildfire vocabulary appears in every layer (a keyword
  count on 2026-11-30 found it in roughly 60 of about 110 non-test source files). Where
  the line falls is in `docs/research/generalisation/coupling-audit.md` (written
  2026-11-30): 50 files generic, 4 geohazard-family, 38 mixed, 15 wildfire-only. Its main
  finding is that the seam runs through the `Facts` type in `packages/contracts`, so the
  split is a code change for a plan unit, not a file move.
- **`apps/activity/public/sim` and `scripts/build-sim.mjs` still assume one simulation.**

Two further reasons to hold the code moves for a plan unit rather than do them ad hoc:

1. Eleven `family*` branches, in worktrees under `~/.hazbot-worktrees/`, branch from
   `main` (counted 2026-11-30; a peer session is adding to them). Renames on `main` land
   on their merges. The coupling audit found they change only `packages/stage` and `tools/`.
2. A move that changes paths cited by a governing plan is a plan amendment (61–77 were used on
   2026-11-30; next free number: 78), and needs the full test suite run before and after.

The intended home for these moves is the first unit of the generalisation plan
(`docs/plans/…-004-…`, not yet written), after the coupling audit.
