# For plan 028's unit M27 — read before step 2 and step 3 (written 2026-12-10 18:40 EST by plan 027's session)

Two commits were added to branch `evolution-readiness-after-reset` in `/Users/chaddorsey/.hazbot-worktrees/evo-after-reset`
**after** M27's merge commit `7d5e4272` and before M27's queue run `m27-merge` began (it was still waiting on the load
average). They were made by plan 027's own session, which the owner had told "yes" on the message box in chat and
which had not yet seen that M27 was at work here. Plan 027's session has stopped; M27 owns everything from here.

| Commit | What |
|---|---|
| `ae7d94b2` | **The message-box fix of M27's step 3, already written.** `apps/activity/src/sims/evolution-readiness/shell/record.js`: `closeMessageBoxes(doc)` removes every `.message-box` (the box's Ok callback is not called: in some models it restarts the run); `watchReset` calls it at every `environment-reset`, on recording and replay pages. `shell/record.test.ts`: two new tests and one changed assertion; with the old `record.js` those three fail (`Tests 3 failed | 13 passed (16)`), with the new the shell suite passes (`Test Files 14 passed, Tests 257 passed`) |
| `d04305e1` | `docs/completion/027-FINAL.md` gained "Owner's answer (2026-12-10, after the close) and the state it leaves" |
| the commit that adds this file | this note only |

What that changes for M27's steps:

- **Step 1.** The gates and pins M27 ran were of `7d5e4272`; they were not re-run at `ae7d94b2`. The sim bundle in
  this worktree (`apps/activity/public/sim/evolution-readiness/`) was rebuilt at 18:35 EST **with** the fix, so the
  `m27-merge` browser run measures the fix, and its queue line names the branch tip, not `7d5e4272`.
- **Step 2.** A fast-forward of `main` to this branch's tip now carries the fix into `main` before its 24-model
  measurement. If M27 wants `main` to receive only the measured merge first, fast-forward to `7d5e4272` instead
  (`git -C /Users/chaddorsey/Dropbox/dev/hazbot merge --ff-only 7d5e4272`) and take the three later commits with
  step 4. Either is consistent with the owner's answers; nothing in `incarnations.json` claims the fix works yet.
- **Step 3.** Do not write the fix a second time: `er-reset-box` made from a `main` that holds `ae7d94b2` already has
  it; made from `7d5e4272`, cherry-pick or merge `ae7d94b2` and `d04305e1`. What remains is the measurement
  (`HAZBOT_ER_AR_WRITE=1 PORT=<port> tools/e2e/run-queue.sh <label> er-replay-after-reset`, all 24, about 1.6 hours,
  then `er-replay` with `HAZBOT_ER_REPLAY_WRITE=1` and `er-replay-checkpoints`) and what follows from it:
  - `fixtures/evolution-readiness/after-reset-matrix.json` still holds the counts measured at `7cc0af74`;
    `incarnations.json` still has `field-three-plants-breed-true` at `replayAfterReset: "none"` (19 of 20). It may
    become `exact` only at 20 of 20, with its `replayEvidence` line removed (`shell/replay-matrix.test.ts` requires an
    all-exact entry to carry none; `shell/after-reset-matrix.test.ts` holds the manifest to the matrix).
  - If it becomes `exact`, test 3 of `apps/activity/e2e/ec-evidence.spec.ts` (a2p1, "after a Reset the save is not
    reproducible") must be changed to expect `reproducible: true`; no model is `none` after a Reset then, and the
    not-reproducible path stays covered by `apps/activity/src/sims/evolution-readiness/run-record.test.ts`.
  - `docs/sims/README.md`, "State after plan 027", and `027-FINAL.md` say 23 of 24 and one `none`; update them with
    the new numbers.

Plan 027's session will not run a browser spec, rebuild the bundle, or commit on this branch again.
