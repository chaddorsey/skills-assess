# GOAL — E0 → (E1·E2·E3·E4) → (E5·E6) → E7 → (E8·E9) → E10

On a private local surface, on the drought page, Hazbot asks a student who ran the default setup what they were trying to find out, and after a drought comparison leads them by graded steps to the simulation's graph, opening it only if they do not, with the record saying who opened it and how much help each piece of evidence had.

Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main`, no remote. Upstream pin `wildfire-model@10193cc` with patches 0001, 0002 applied. Milestone M1 (Units 0–11) is built and passing.

**Read before starting:** `docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md`, "Start here". The plan governs; where this statement differs, the plan wins.

**Discipline:** Fable 5.2 orchestrates. Parenthesised units run in parallel, one git worktree each, on the model the plan names. A subagent's report is a claim: run each unit's tests yourself before ticking its box. Each unit writes `docs/completion/E<n>.md`. Path-scoped `git add`; leave `docs/design/family/` alone. The engine is opt-in by `engine=causal`; without it the surface behaves as at M1.

**Completion metrics**
- **E0:** `tsc --noEmit` 0 everywhere; `engine.test.ts` asserts no exported function, 7 assistance states, ladder rungs 0–7, 15 intents; `openGraph`/`closeGraph` are view tier; default permissions deny `operate` for every source.
- **E1:** patches 0001–0003 apply to the pin; `upstream-contract.spec.ts` and `graph.spec.ts` pass (Hazbot-opened graph recorded `actor:"hazbot"`, student-opened `actor:"student"`; graph target within 3 px of the line; highlight changes ≥40 plot pixels, clear leaves ≤10).
- **E2:** float is the default for `moveTo`/`goHome`, `stepTo` walks; foot point within 2 px after resize; `hazbot.glb` bytes unchanged; `m1.spec.ts` passes.
- **E3:** six named fixtures give exact facts; parity with `rules.py` on the local replay file reported (target 0 mismatches).
- **E4:** `thinking.spec.ts` passes (two saves → versions 1 and 2 linked by `previousSeq`; frame stored structurally; restored on reload; nothing rendered without `engine=causal`).
- **E5:** exact learner state on eight fixtures; JSON round-trip; no score or average in the state.
- **E6:** graph-tab ladder gives the exact action sequence for rungs 1–5; uptake stops the climb; fade starts one rung lower; a seventh intervention is refused.
- **E7:** exact ordered intents for every fixture; no `nameGap` before an `elicit`.
- **E8:** recorded proposal equals the ladder's actions; `operate` proposal rejected `not-permitted`; no `fetch`.
- **E9:** skipped and exit 0 without `HAZBOT_ISLAND_REPLAY`; with it, aggregates written with no `R\d{4}` id.
- **E10:** `m2.spec.ts` passes; all earlier specs and unit tests pass; `docs/completion/M2.md` written.
- **All:** no Playwright test makes a request outside localhost and Google Fonts.

**Boundaries — do not**
- Push, fork, comment, open issues or PRs, or run `gh` against `concord-consortium`; contact Concord staff; make this work visible to them.
- Deploy, or add a git remote.
- Call any model API or spend money.
- Modify upstream beyond patches 0001, 0002, 0003.
- Enable `operate`, or press any simulation control except the graph tab.
- Draw anything of ours over the terrain or the graph.
- Copy student data into this repository.
- Change the rig contract, `assets/hazbot/`, or `docs/design/family/`.
- Start the family signs, saved runs, notebook, storyboard or a teacher view.

**Bail out and report — do not decide:** a fourth upstream patch seems necessary or 0003 will not apply; the rig contract or `.glb` would have to change; anything would cost money; a metric can only be met by changing the metric; any step would contact Concord; student data would have to leave the ISLAND analysis folder.

Anything else that fails: diagnose in the completion note and continue. An honest failure is a written reason with evidence, never a loosened metric.
