# Plan 001 units 12 to 18 against plan 007: suggestions for an MVP plan (2026-12-01)

For the owner, who asked on 2026-12-01 for "a suggestion report on how those units would or could
integrate with plan 007 so we can make an MVP plan for executing those units in a way that agrees
with plan 007's results and architecture". Written by the session orchestrating plan 007 (Fable 5.2),
in worktree `~/.hazbot-worktrees/statements`, branch `statements`, at `8ec7162` (T0 and T2 done; T1
and T3 to T7 not started). **This is a suggestion report, not a plan. It decides nothing.**

How it was made: a Sonnet 5.5 agent gathered the facts (requirement texts, later plans, the code);
the orchestrator spot-checked the claims the suggestions rest on by reading the cited lines. Nothing
was run. "Not verified" at the end lists what was not checked.

Short names: PLAN001 = `docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md`; PLAN003 =
`docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md`; PLAN007 =
`docs/plans/2026-12-01-007-feat-statements-and-idea-state-wildfire-plan.md`; REQ1 =
`docs/brainstorms/2026-11-19-hazbot-avatar-requirements.md`; REQ2 =
`docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md`.

## 1. The first thing to know: these units are recorded as superseded

- PLAN003 lines 704 to 710, "Relation to Units 12–18 of the avatar plan", ends: "Units 12–18 are not
  to be started as written."
- `docs/HANDOFF-2026-11-29.md` lines 37 to 38: "Its Units 12–18 are **superseded** and are not to be
  started as written".
- `docs/GOAL-HAZBOT-U0-U11.md` line 34 lists "Start Units 12–18" as a do-not.
- PLAN001 lines 539 to 541 point to `docs/research/pedagogy/README.md` "section 10" for the re-cut.
  That file has no section 10. The re-cut is in REQ2 lines 542 to 546 and PLAN003 lines 704 to 710.

So an MVP plan cannot "execute units 12 to 18". It can take what each unit was for, see what plans
003 to 007 already built toward it, and plan the remainder in plan 007's architecture. That
architecture, as built so far:

1. **The record is the one source of truth.** Student input is appended to the record as its own entry
   kind (`thinking`, `elicitation`, and now `statement`), not sent through the simulation's stream.
   Learner state is a pure function of the record.
2. **One gate.** Everything done toward the student is a dispatcher action with a tier, a source and a
   presenter. Sources are `script`, `rules` (today: the engine's own policy) and `model`.
3. **The page asks; Hazbot shows** (owner decision 15). Words to the student are fixed and reviewed
   (PLAN007 E1). No score, no verdict. Nothing operates the simulation.
4. **No model API and no spending** in any plan so far.

## 2. Unit by unit

| Unit | What it was for | Already built | What is left | Fit with plan 007 |
|---|---|---|---|---|
| 12 Rules source | Concord's analysis engine, built on the host per rung, mapping its categories to actions | Nothing of Concord's engine. Our engine computes its own facts (`apps/activity/src/engine/facts/`) and its policy already dispatches as source `rules` | The whole unit | Weak. See 2.1 |
| 13 Shield, covers, holds, coverage | Block a control on screen; a soft exploration measure | Hold logic with release, expiry and record entries (`apps/activity/src/actions/holds.ts`); a shield that only counts, with no element on screen; `inert` blocking in the bridge with no caller; a narrower coverage fold from completed runs (`engine/facts/index.ts`) | The on-screen shield; nothing draws a cover or hold today | Strong for holds. See 2.2 |
| 14 Rung transitions | Move between Concord's pages by reloading the simulation between runs | Page chosen from the URL at load; `record.setRung` called once at boot; the bridge is written to re-apply after a reload | Any change of page at run time | Moderate. See 2.3 |
| 15 Onboarding | Wordless first minutes; no words before the first run ends | The script runner; wordless ladder rungs 1 to 5 | The onboarding script and its "no words yet" assertion | Needs one rule shared with T5. See 2.4 |
| 16 Student marking | Student draws on the paused simulation; marks resolve to regions | Nothing. No stroke input anywhere | The whole unit; moved to REQ2 section 9 (set aside) | Leave out. See 2.5 |
| 17 Surface editing, inquiry arc | Input fields and changing prompts around the simulation | The thinking box and the engine card (PLAN003 E4); `setPrompt`; PLAN007 T2's `statement` entry; T3's card to come | Capture of the curriculum's own questions (PLAN007 E2: "proceed without it") | Mostly done by plans 003 and 007. See 2.6 |
| 18 Model source | A model proposing actions | `engine/external/`: `snapshot()`, `propose()` checked against budget and permissions, and a recorded mode (`model=recorded:<name>`) with no network | A live model, its proxy and key, and spending | Strong in recorded mode. See 2.7 |

### 2.1 Unit 12, rules source: suggest leaving it out

Plan 007's shown-by predicates (T5) are our own, over our own facts, and tie to plan 006's nodes.
Concord's categories tie to neither. Importing the engine would add a second producer under the
source label `rules`, which today means our policy. If the owner wants Concord's judgement at all, the
cheap form is an offline comparison over recorded sessions (does Concord's category agree with our
facts?), which changes nothing on the page.

### 2.2 Unit 13: the hold is the one piece plan 007 has a direct use for

- **A use.** PLAN007 T3 says Wonder "records [the prediction] before the next run starts". Nothing
  enforces that today. A hold on Start, presented by the activity, stating its reason ("write what you
  expect first") and released by code when the prediction is saved, is exactly R18 and plan 001's
  owner decision OD2. A hold is tier `gate`, not `operate`, so plan 007's "nothing presses a control"
  stands.
- **What it needs.** The on-screen shield (an element over the control plus `inert` through the bridge,
  K3 and K8) passed to `createDispatcher`, which today gets none
  (`apps/activity/src/features/actions.ts` line 724). And a release predicate that is a page fact
  ("prediction saved"), not a simulation event. `PREDICATE_NAMES` is the wildfire simulation's and
  every predicate must list simulation controls; the plan 008 review, finding 5, meets the same wall.
  One answer should serve both.
- **Limits.** Wildfire only: flood refuses holds (plan 004). PLAN001 lines 90 to 91 say covers and
  holds do not work in the Activity Player as built, because its iframes are cross-origin; no later
  plan removes that. PLAN003 line 707 says "covers are not used"; using a hold reverses nothing there,
  but it is the owner's call (R20: "the student can manipulate the simulation from the first moment").
- **Covers and coverage.** Suggest no covers, and no new coverage fold with weights and a threshold.
  If T5's replay shows the policy needs to know what the student has tried before it poses a
  statement, extend the existing `CoverageFacts`.

### 2.3 Unit 14, page changes: useful to show plan 007 across its three pages

PLAN007 E4 names three pages (A2P5, A2P4, A2P3), T4 must keep idea state "merging across pages", and
T5 poses "at most one per page visit". Today each page is a separate page load. A student-pressed
"next page" that reloads the simulation only between runs (K4), with the record's seq continuing,
would let one session carry an idea from page to page. It must be the student's control, never an
engine action. In the Activity Player the host owns paging, so this is a need of our own page, not of
the product. Unknown: whether the LARA host re-handshakes after a reload.

### 2.4 Unit 15, onboarding: one rule to agree with T5 now

Unit 15 requires zero `say` and zero text in the prompt area before the first run ends. PLAN007 T3
allows a statement card with no completed run (it then offers Wonder). On a page with onboarding the
two collide. Suggested rule, to write into plan 007 before T5 is built: no statement is posed before
the session's first completed run. Then onboarding itself is small: one authored wordless script for
the first page and a test of the "no words yet" assertion.

### 2.5 Unit 16, marking: leave out

Nothing exists, it was set aside (REQ2 section 9; PLAN003 line 71), and the cross-origin limit applies.
If it returns, the place for it in plan 007's architecture is as cited evidence: the `EvidenceRef`
kinds `runPoint` and `snapshot` are reserved and empty, and plan 005 (saved runs) is the plan that
would first fill them. It should follow plan 005, not precede it.

### 2.6 Unit 17: what is left is question capture

The unit's sentence "input fields emit student events into the stream" is no longer how the page
works: inputs go straight to the record. The "inquiry arc as a script with presenter `activity`" is
now the policy choosing statements (T5) and the page's cards. The real remainder is the curriculum's
own questions, which the record does not see (`docs/pedagogy/GAPS.md` section 1) and which PLAN007 E2
deferred. Capturing them would give T5 shown-by triggers from answer choices, not only from set-up
and outcome patterns. It is the largest of the candidates here.

### 2.7 Unit 18: recorded mode first; a live model is a separate owner decision

`propose()` already takes an intent from the closed menu on an engine target and runs it through the
same ladder and budget. Once T1 adds an `idea` target per approved statement, a proposal could choose
*which approved statement to pose* without phrasing anything, which keeps PLAN007 E1 (fixed, reviewed
words) and the rejected option "statements phrased by a model at run time". In recorded mode this
costs nothing and tests the whole path. It needs `snapshot()` to carry T4's idea state, which changes
the snapshot schema. A live model additionally needs the proxy and key (K11), the owner's leave to
spend, and the gap PLAN003 amendment 55 records: a student's name typed into the thinking box is not
detected before a snapshot leaves.

## 3. A suggested MVP, in order

All of it after plan 007's Goal B, wildfire only, no spending.

1. **Statement choice through the external interface, recorded mode** (from unit 18). Smallest; proves
   plan 007's targets work for any source.
2. **The first-run rule and a wordless onboarding script** (from unit 15). The rule itself belongs in
   plan 007 before T5.
3. **The on-screen hold, used for "predict before you run"** (from unit 13). Shares its page-predicate
   answer with plan 008.
4. **Student-pressed page change across the three pages** (from unit 14).
5. **Question capture** (from unit 17; PLAN007 E2's deferred item). Could be its own plan.

Left out: unit 12, unit 16, covers, weighted coverage, and a live model.

## 4. Decisions an MVP plan would need from the owner

- Whether units 12 to 18 stay superseded and the MVP is a new plan (suggested), or plan 001 is amended.
- Whether a hold may be used at all, given "covers are not used" and R20.
- Whether "no statement before the first completed run" goes into plan 007 now.
- Whether the Activity Player's cross-origin limit matters for the MVP, or the MVP is for our own page.
- Whether a model may choose among approved statements (recorded mode now; live later, with spending).
- Whether question capture is in the MVP or a plan of its own.

## Owner's answers, 2026-12-01

- On the first-run rule: "We may ultimately put words/cards up, but if useful for this run, then do
  the plan 007 amendment." Recorded as PLAN007 amendment 11.
- On units 16 and 17: "Agree that 16 and 17 are their own plan either apart or together." So student
  marking and question capture are out of the MVP in section 3 (item 5 is dropped from it).

## Not verified

- Nothing was run; every statement about the code is from reading it at `8ec7162`.
- Not checked: whether the LARA host can re-handshake after the simulation reloads (unit 14); whether
  Setup's inner controls have test ids (unit 13); whether `apps/activity/index.html` has static inputs.
- Plans 004 and 005 were searched by keyword, not read whole. Plan 002 was not read for this.
- The sizes ("smallest", "largest") are the orchestrator's estimates, not measurements.
