# GOAL — U0 → U1 → U2 → (U3·U4·U5·U6·U7) → (U8·U9) → (U10·U11)

**Goal:** on a private local surface, a 3D Hazbot crosses to Concord's real wildfire simulation, turns to the area that burned, and that area lights up inside the simulation's own rendering.

**Repo:** `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main`, no remote. **Venue:** this machine. **Preconditions:** no code exists; upstream pin `wildfire-model@10193cc`.

**Read before starting:** `docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md`, section "Start here". The plan governs; where the two differ, the plan wins.

**Discipline**
- Fable 5.2 orchestrates. Units in parentheses run in parallel, one git worktree each, on the model the plan names.
- A subagent's report is a claim: run each unit's tests yourself before ticking its box.
- Each unit writes `docs/completion/U<n>.md`: what was built, test output, failures.
- Work within the simulation's interface, not on top of it: our canvas draws nothing over the terrain.

**Completion metrics**
- **U0** `node scripts/check-no-notify.mjs` exits 0. `apps/activity/public/sim/index.html` exists. Patches `0001` and `0002` apply to the pin. The push URL of `upstream/wildfire-model` does not contain `github.com`.
- **U1** `fixtures/skeleton-results.json` has a boolean per probe; probes 1–4 and 7 are `true`; probe 6 lists four booleans.
- **U2** `tsc --noEmit` exits 0. `packages/contracts` exports no function. Default permissions deny `operate` for every source.
- **U3** `sim-boots.spec.ts` passes: the simulation is ≥70% of viewport height at 1280×800, the prompt area has 0 child elements, a `SimulationStarted` event reaches the host stream.
- **U4** `moveTo` lands the foot point within 2 px after a resize.
- **U5** `hazbot.glb` passes the rig contract with all ten named clips, has no eye-bone tracks in body clips, and is under 3,000,000 bytes. Likeness is not a metric.
- **U6** `rungs.json` has exactly 11 rungs; first `plainsTwoZone`/`"23"`, last `fiveTownsThreeZone`/`"54"`; each rung's parameters plus `hazbotRules` equal `docs/inputs/concord-sequence-830.json` key for key.
- **U7** `runs.ts` over `fixtures/evidence-two-runs.jsonl` produces bytes identical to `fixtures/evidence-two-runs.runs.json`.
- **U8** `upstream-contract.spec.ts` and `geometry.spec.ts` pass against the built simulation: cells (60,40), (20,20), (100,70) each resolve within 2 cells, before and after an orbit.
- **U9** every test the plan lists for Unit 9 passes, the import-graph test included.
- **U10** `highlight-burn.spec.ts` passes: `tint` changes a burned cell's pixel by ≥40 in some RGB channel and an unburned cell's by ≤10; `outline` changes a boundary cell by ≥40 and an interior burned cell by ≤10; clearing returns the burned pixel within 10 of baseline. `view.spec.ts` passes: restore returns the pose within 1e-3.
- **U11** an unknown verb fails at parse, naming its line, and dispatches nothing.
- **All** no Playwright test makes a request outside localhost and Google Fonts.

**Boundaries — do not**
- Push, fork, comment, open issues or PRs, or run `gh` or any GitHub tool against `concord-consortium`.
- Request any `concord.org` or `concordqa.org` URL, or Zeplin access.
- Deploy, or add a git remote.
- Start Units 12–18.
- Build controls of our own for the simulation, or draw strokes over it.
- Modify upstream beyond patches `0001` and `0002`.

**Bail out and report — do not decide**
- Any of U1 probes 1–4 or 7 is false.
- A third upstream patch seems necessary.
- Anything would cost money, including any model API call.
- A metric can only be met by changing the metric.
- Any step would contact Concord or make this work visible to them.

Anything else that fails: diagnose it in the unit's completion note and continue with units that do not depend on it. An honest failure is a written reason with evidence, never a loosened metric.
