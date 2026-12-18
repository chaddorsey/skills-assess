# GOAL — O1 → O2 → D1 → G5 → Q1 → T1 → L1

Make experimental Hazbot show things to a reviewer: port the owl, let its questions carry pictures, add the guidance server endpoints, deliver the first glance, ask library questions through the owl and capture responses, add a tutor surface, and connect ForeverLearning Learn for one live synthetic trial.

**Repo and branch:** worktree `/Users/chaddorsey/.hazbot-worktrees/033-foreverlearning`, branch `feat/033-foreverlearning`, from commit `33e514aa`. Venue: local only (vitest, Playwright, `wrangler pages dev`). Measured baselines on `33e514aa`: `apps/activity` 6465 tests passed, `packages/reporting` 189, `packages/contracts` 55, all typechecks exit 0.

**Read before starting:** `docs/plans/2026-12-18-033-goal-O1-L1.md` in that worktree. It governs; this statement does not. Where they differ, the document wins. It carries the reading order, the owner's decisions of 2026-12-18, what the key grants, and each unit's full definition.

**Discipline:** one completion note per unit at `docs/completion/033-<unit>.md` and commits per unit, so progress is readable from disk. Existing tests are edited only as named edits listed in the note. A failed unit is diagnosed honestly in its note and does not block a unit that does not depend on it. Record every best guess beside the owner decision it stands in for.

**Completion metrics:**
- **O1:** the four owl test files named in the document pass; `apps/activity` ≥ 6465 passed; `e2e/owl-demo.spec.ts` passes; `git -C /Users/chaddorsey/Dropbox/dev/hazbot status --porcelain` is byte-identical before and after.
- **O2:** tests for a pictured question, an unpictured one, an unknown picture ID (refused), and every allowlist file existing with non-empty alt text; one screenshot in `docs/completion/033-O2-shots/`.
- **D1:** handler tests for `config`, `journal` (idempotent resend, 409 on divergence), `assignment` (stable), the reviewer gate (401) and unknown guidance path (404); the existing `/api/users` test passes UNEDITED; `e2e/hosted-guidance.spec.ts` passes on the local Pages runtime with only its `config` 404→200 edit; grep of `apps/activity/dist` for `FL_API_KEY`, `GUIDANCE_REVIEW_CODE` and the key's first 12 characters finds nothing.
- **G5:** with a fake clock and the real ladder, 180 simulated seconds after the glance never opens the graph, changes a range or shows words; a second boundary in one visit delivers nothing; a new run cancels; no delivery unless server config says `true`; one browser screenshot.
- **Q1:** at least four allowlisted questions (two Wildfire, one on `a2p3`; two Flood), each asked only at its boundary; withheld on missing evidence; cancelled on a new run; never two at once; Not now journalled; a canary answer string absent from the journal JSON; no library file in the bundle.
- **T1:** tests for render, escaped provider markup, dismissal, absence without the route; an e2e at 1280×800 where the panel intersects neither the drawer nor the Start control.
- **L1:** with a fake upstream, zero upstream calls in each of the five gated cases named in the document; ledger counted before the call; then one live synthetic trial of at most 20 governed turns, each turn's status, request ID and latency recorded in `docs/completion/033-L1.md`, transcript in `033-L1-trial.md`.

**Boundaries:** never write to the main checkout `/Users/chaddorsey/Dropbox/dev/hazbot`, `main`, `ux031` or `deploy`. Never push, deploy, or change Cloudflare settings or secrets. Never print, commit, log or bundle the key. No ForeverLearning call outside L1's trial and the read-only catalog check; no Activity Player session; no Memory or Attention uploads. Do not commit `docs/design/guidance-v1/probes/` or the question-probes plan file. Do not use the family-action extension. Provider-generated text is never shown as the owl or a sibling.

**Bail out and report — do not decide:** total spend would pass US$10.00, or the catalog price is not 50000 micro-USD a turn; the key appears in a tracked file, build output or log; the owl port needs a change that an existing non-owl test pins; delivery on `a2p3` cannot be made exclusive without removing a feature from pages with no guidance parameter; the first live turn is refused (record the response, stop the live part, finish the rest).

An honest failure is a unit whose note says what was tried, what the measurement was and why it fell short; that is an acceptable end for any unit, and a silent pass is not.
