# GOAL — ER0 → ER1 → ER2 → ER3 → (ER4·ER5) → (ER6·ER7) → ER8 → ER9 → ER10

Bring the 24 Evolution Readiness simulations into Hazbot by the wildfire and flood pattern as key `evolution-readiness`, with organisms, environments, graphs and controls redrawn in the Connected Bio style.

**Repo** `/Users/chaddorsey/.hazbot-worktrees/evo`, branch `evolution-readiness` (from `main` `30e055d`), no remote. **Venue:** this machine. **Measured 2026-12-09:** gate A exits 0 at `30e055d`; upstream `populations-models` `867018e` compiles, 0 errors.

**Read before starting:** `docs/plans/2026-12-09-022-feat-evolution-readiness-sims-plan.md`, "Start here". The plan governs; where the two differ, it wins.

**Discipline**
- Fable 5.2 orchestrates and does ER5–ER8, ER10; Opus 5.5 ER0–ER4; Sonnet 5.5 ER9; never a stronger model. Parenthesised units may run in parallel, a worktree each.
- A subagent's report is a claim: re-run its tests before ticking.
- Each unit writes `docs/completion/022-<unit>.md`. Commit by path, never in `/Users/chaddorsey/Dropbox/dev/hazbot`.
- One Playwright run on the machine at a time, only through `tools/e2e/run-queue.sh`: hone in Node, then one live browser; a unit's specs once, at its end; the full suite once, at ER10.

**Completion metrics** (every unit: the plan's gates A, C, D exit 0)
- **ER0** two syncs print the plan's HEAD sha; `build:sim -- evolution-readiness` exits 0 with 23 models, 10 species, 11 environments, identical bytes on two builds; `er-incarnations.test.mjs` passes, 0 skipped.
- **ER1** `er-shell` passes for the plan's 24 ids (`env.date > 0` after Play; no response ≥ 400; no request beyond localhost and Google Fonts); `er-contract` passes; 24 files in `022-ER1-shots/`.
- **ER2** `er-boots` passes (`ModelStarted` with `actor:"student"`; 0 entries in 30 s running); three `log-stream-*.jsonl` fixtures.
- **ER3** `er-seeded` passes: equal digests at ticks 50 and 100 on two loads with `seed=7`, different with `seed=8`.
- **ER4** `er-actions` passes: ring within 4 px of three anchors; graph read gives `white-rabbits`, `brown-rabbits`.
- **ER5** `tokens.test.ts` passes (13 tokens, contrast ≥ 4.5); 12 icon files; `er-shell` UNEDITED.
- **ER6** `er-art.test.mjs` passes for 80 organism art ids, identical bytes on two runs; no bundle file matches `upstream-images.sha256` under `agents/`.
- **ER7** the same for 46 environment ids, under `environments/`.
- **ER8** `charts.test.ts` passes, ER1's assertions UNEDITED.
- **ER9** `docs/completion/022-sheets/index.html` names 48 images that exist.
- **ER10** one queue run of the five `er-*` specs and UNEDITED `sim-boots`, `flood-boots`, `cbio-boots`, `lab-boots`, `upstream-contract` passes; no bundle file matches `upstream-images.sha256`.
- Likeness and appeal are not metrics (plan 7.5).

**Boundaries — do not**
- Push, add a remote, deploy, open issues, PRs or comments, run `gh` against `concord-consortium`, request any `concord.org` or `concordqa.org` host.
- Merge into `main`; change another simulation, `packages/stage`, the family or the engine.
- Write a patch K6 does not name; patch `vendor.js`; change a model's traits, rules or messages.
- Build curriculum pages, statements, tours, facts or saved runs.
- Edit an expected value outside the named edits; copy an upstream image into the repo.

**Bail out and report — do not decide**
- The pin cannot be cloned anonymously.
- A unit needs an unnamed patch, or a change to the bridge or another simulation.
- Gate D passes only by changing `species.json` or `environments.json`.
- An incarnation would have to be dropped or its behaviour fixed.
- Anything would cost money or contact Concord.

Anything else that fails: diagnose it in the unit's note and continue. An honest failure is a written reason with evidence, never a loosened metric.
