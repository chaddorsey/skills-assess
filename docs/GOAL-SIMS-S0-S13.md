# GOAL — S0 → S1 → S2 → (S3·S11) → S4 → (S5·S6) → (S7·S8) → (S9·S12) → S10 → S13

Make one Hazbot page load three pinned Concord simulations by key, one adapter each: wildfire unchanged, flood recorded, run-derived and acted on (M3a), then Connected Bio built, recorded and acted on at five controls (M3b).

Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main`, no remote. Pins: `upstream.lock.json`; clones: `npm run upstream:sync -- <key>`.

**Read before starting:** `docs/plans/2026-11-30-004-feat-sim-adapter-and-flood-plan.md`, "Start here". The plan governs; where this statement differs, the plan wins. Its "Implementation units" define gates A, B, C, the baseline and worktree rules.

**Discipline:** Fable 5.2 orchestrates. Parenthesised units run in parallel, one worktree each, on the model the plan names. A subagent's report is a claim: run its tests yourself before ticking the box. Each unit writes `docs/completion/S<n>.md`. Path-scoped `git add`. E2E on `HAZBOT_PORT=<free port>`, one worktree at a time; never stop port 5173's server. M3a (S0–S10) completes even if S11–S13 fail.

**Completion metrics** (every unit also passes gates A and C)
- **S0:** baseline commit made; `S0.md` holds its sha, gate B results per spec, ten solo `m1.spec.ts` results and the `m1` rule; `schema-bytes.test.ts` passes.
- **S1:** registry gives the wildfire adapter for no key; contracts no-function test recurses.
- **S2:** fixtures renamed under `fixtures/wildfire-model/`; `sim=nope` creates no iframe; two stores in one Storage stay separate; full gate B.
- **S3:** `flood-boots.spec.ts` passes; nine page ids give `CURRICULUM.md`'s parameter pairs; `S3.md` holds six measurements for A1P7 and A3P4.
- **S4:** `evidence-two-runs.jsonl` serialises to `evidence-two-runs.runs.json` byte for byte; no lifecycle gives zero runs; gate B: `m1`, `inspector`, `engine-smoke`, `thinking`.
- **S5:** `flood-runs.spec.ts` passes; a start after a natural end adds no run.
- **S6:** missing capabilities reject; full gate B.
- **S7:** wildfire's validator rejects a flood anchor; full gate B.
- **S8:** `ring.test.ts` passes; gate B: `m2`, `graph`, `m1`.
- **S9:** `flood-actions.spec.ts` passes (rings within 4 px; hand within 40 px of the graph line and of `gauge-1`; nothing pressed).
- **S10:** `m3a.spec.ts` passes; full gate B; `M3a.md` written.
- **S11:** `upstream:sync -- connected-bio-spaces` twice gives one sha; build exits 0.
- **S12:** `cbio-boots.spec.ts`, `cbio-actions.spec.ts` pass (Breed recorded `actor:"student"`; no `addDataPoint` in 30 s; five anchors each resolve to one element).
- **S13:** `m3b.spec.ts` passes; full gate B; `M3b.md` written.
- **All:** no request leaves localhost or Google Fonts.

**Boundaries — do not**
- Push, fork, or run `gh` against `concord-consortium`; log in or write to a Concord host; contact Concord staff.
- Deploy, add a git remote, call a model API, spend money, or copy student data in.
- Write a patch the plan's K10 does not name.
- Enable `operate`; press any control in flood or Connected Bio; draw over a simulation.
- Change `apps/activity/src/engine/` or contracts `engine.ts` beyond import lines.
- Build saved runs, notebook, storyboard, teacher view, computed reach.
- Change or move `packages/stage/`, `assets/hazbot/`, `docs/design/family/`, `tools/e2e/`.

**Bail out and report — do not decide:** an unnamed patch seems necessary or a named one will not apply; gate C needs different wildfire bytes; a gate B spec passes only by changing an expected value; a unit needs an engine change beyond import lines; Hazbot would have to press a flood or Connected Bio control; `packages/stage` would have to change; anything would cost money, contact Concord, or move student data.

Anything else that fails: diagnose in the completion note and continue. An honest failure is a written reason with evidence, never a loosened metric.
