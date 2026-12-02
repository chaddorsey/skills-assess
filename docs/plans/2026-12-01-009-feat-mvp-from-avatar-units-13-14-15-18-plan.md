---
title: "feat: an MVP from what is left of avatar-plan units 13, 14, 15 and 18, built on plan 007 — wildfire only"
type: feat
status: approved by the owner on 2026-12-01 with the answers in "Approval and answers"; M3 is not to be built (H1: no holds); nothing executed
date: 2026-12-01
---

# feat: an MVP from avatar-plan units 13, 14, 15 and 18, on plan 007's architecture

**Approved by the owner on 2026-12-01; see "Approval and answers".** Written as a draft 2026-12-01 by the session orchestrating plan 007 (Fable 5.2), in repo
`/Users/chaddorsey/Dropbox/dev/hazbot`, worktree `~/.hazbot-worktrees/statements`, branch
`statements`. It governs nothing until the owner approves it and answers "Owner decisions needed
first". The number 009 follows plan 008 (family actions), which is a draft on branch
`family-into-main`.

**The goal in one sentence:** on the wildfire page, make plan 007's statements usable in one sitting
across its three pages: a wordless start, a "predict before you run" hold, a student-pressed change of
page that keeps the record going, and a recorded external source that can choose which approved
statement to pose.

**Why this plan exists.** The owner asked on 2026-12-01 to revisit units 12 to 18 of plan 001
(`docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md`) "so we can make an MVP plan for
executing those units in a way that agrees with plan 007's results and architecture". Those units are
recorded as superseded and "not to be started as written" (plan 003, lines 704 to 710). The report
`docs/REPORT-2026-12-01-plan-001-units-12-18-and-plan-007.md` says what each was for, what is already
built and what is left. This plan takes the remainder of four of them.

**What this plan does not do.**
- Units 16 (student marking) and 17 (question capture): the owner ruled on 2026-12-01 that they "are
  their own plan either apart or together".
- Unit 12 (Concord's rules engine), covers, and a weighted coverage measure: left out (report, 2.1
  and 2.2).
- A live model, a proxy, a key or any spending.
- Flood or Connected Bio. Nothing that operates the simulation.

## Approval and answers (2026-12-01)

The owner answered on 2026-12-01 in a private review page the orchestrator published for the
purpose (readable only by the owner; 110 rows), and then told the session "ok -- done". The answers
were read back from the page's store and are saved verbatim in
`docs/pedagogy/review/answers-2026-12-01/responses.json`, with the questions and options as shown in
`decisions.json` and `actions.json` beside it. The page's name field was left empty; the answers are
attributed to the owner because the page was private to the owner.

| Question | Owner's answer | Note |
|---|---|---|
| Approve plan 009? | "Approve, with the answers below" (the recommended option) |  |
| H1. May a hold be used? | "No holds: the card asks for the prediction but nothing is blocked" |  |
| H2. Is the MVP for our own page only? | "Our own page; the Activity Player question stays open and unsolved here" (the recommended option) |  |
| H3. May a recorded external source choose which approved statement to pose? | "Yes, in recorded mode" (the recommended option) |  |
| H4. A student-pressed "next page" on our page? | "Yes" (the recommended option) |  |
| H5. Which page gets the wordless start? | "Every page" | Each page should have the capability for a wordless start / tour, and should have one to introduce new functionality made available on that page compared to the previous page. |
| H6. Does "no statement before the first completed run" stay? | "It stays for plan 009" (the recommended option) |  |

What the answers change in this plan:

- **Approved**, to run after plan 007's Goal B.
- **H1 is "no holds".** Unit M3 (the on-screen hold) is not built, as "Order" already provides: it is
  recorded as not started and the plan closes without it. The Wonder card asks for the prediction and
  blocks nothing. H2 (our own page only) was answered but, with no hold, has nothing left to govern
  here. The page-level predicate M3 would have shared with plan 008 is plan 008's alone now.
- **H5 is "every page"**, with the owner's note quoted in the table. So M2 changes: every page can run
  a wordless start, and a page's start introduces what that page makes available that the previous
  page did not. M2's "Done when" is read per page: on each of A2P3, A2P4 and A2P5 an e2e asserts no
  `say`, `setPrompt` or `statement` entry and no text in the prompt area before that page's first
  completed run in the sitting... **This last clause is the orchestrator's reading and needs the owner
  before M2 starts:** plan 007 amendment 11 forbids a statement only before the *session's* first
  completed run, and H6 says that rule stays. Whether "wordless" then holds on every page until that
  page's first run, or only while the page's tour plays, is not decided. M2 must list, per page, the
  functionality new on that page; that list is authored from `docs/pedagogy/wildfire-model/SCAFFOLDS.md`
  and `packages/contracts/src/sims/wildfire-model` and goes to the owner with M2's completion note.
- H3, H4 and H6: as proposed.

The text below is the draft as written; where it differs from this section, this section wins.

## Amendments at the start (2026-12-02, the orchestrator; the owner may overrule any)

Written when plan 007 closed (`c7d8226` on branch `statements`: T0 to T7 ticked, plan 008 merged in
from `main`). These record what changed under this plan between its draft and its start. The goal
statement is `docs/GOAL-MVP-M1-M4.md`. Where this section differs from the draft below, this section
wins.

1. **Where the work happens.** Worktree `~/.hazbot-worktrees/mvp`, branch `mvp`, created from
   `statements` at `c7d8226`. Counted end-to-end runs are taken as plan 007 amendments 8 and 17 say
   (one at a time, in a detached worktree, on a port no other session uses).
2. **The precondition is met.** Plan 007's T1, T3, T4 and T5 are ticked; `docs/completion/T1.md` to
   `T7.md` say what was built.
3. **Baseline counts** (plan 007's last unit checks, on `d4d4095`, recorded in
   `docs/completion/T6.md`): Vitest contracts 45, stage 336, sim-host 109, activity 1409 passed with 2
   skipped; `npm run test:scripts` 47.
4. **M1's names.** Plan 007 amendment 15 put idea targets in their own list: a proposal names an id in
   `IDEA_TARGET_IDS` (`packages/contracts/src/engine.ts`), not in `ENGINE_TARGET_IDS`. The proposal
   fixtures are under `fixtures/wildfire-model/engine/proposals/`, not `fixtures/engine/proposals/`.
   Plan 007 amendment 13 applies to the snapshot: `ideas` is present only when a statement table is
   supplied, so no pinned fixture's bytes change. Plan 007 amendment 18 (no statement about procedure
   unless the student has signalled a wish to test) and amendment 11 bind a proposal exactly as they
   bind the policy row.
5. **M3 is not built** (H1). Its "Risks" entry about page predicates is closed: plan 008 built
   `family.signPicked` as a page predicate, and nothing in this plan adds another.
6. **M2 waits for the owner.** "Approval and answers" leaves one reading open (does "wordless" hold on
   each page until that page's first completed run, or only while that page's tour plays). M2 is not
   started until the owner answers; M1 and M4 do not depend on it. If the other units finish first,
   the plan stays open with M2 unticked and its note says so.
7. **Order as run:** M1, then M4 (each alone, because both change `apps/activity`), then M2 when
   answered.
8. **Completion notes are `docs/completion/009-M<n>.md`** (2026-12-02). `docs/completion/M1.md` and
   `M2.md` already exist: they are plan 001's milestone notes. This plan's notes take the `009-`
   prefix, as plan 008's took `008-`. Wherever this plan or `docs/GOAL-MVP-M1-M4.md` says
   `docs/completion/M<n>.md`, read `docs/completion/009-M<n>.md`.
9. **M1 is built; its fixture is not yet loadable by the page** (2026-12-02). The fixture is
   `fixtures/wildfire-model/engine/proposals/statements/statement-rival.json`, one level below the
   other proposal fixtures. Reason: `apps/activity/src/engine/external/recorded.test.ts` ("holds the
   checked-in files by name, and every one parses") pins the bundled library to exactly
   `["graph-notice","rejections"]`, and `library.ts` bundles `proposals/*.json`; a file directly under
   `proposals/` would change that test's expected value, which is a bail-out. So M1's metric is met
   by tests reading the file from disk, and on the live page `model=recorded:statement-rival` finds
   no such name. **For the owner:** allow moving the file up one level and adding `"statement-rival"`
   to that pinned list, or leave it. Not decided here.
   Readings made in M1, each the owner may overrule: a proposal names `rival` or `compare` and must
   name the intent the policy row would use for that statement; "a posing with source `model`" is the
   posing's `supportSeq` pointing at a support whose source is `model` (a posing entry has no source
   field); a refused proposal is one `action-rejected` with reason `statement-refused` or
   `statement-words` (two new keys in `PROPOSAL_REJECTIONS`).

## The owner's rulings of 2026-12-02 (these win over everything above and below)

The owner answered three questions the orchestrator put, and added one request, in one message:
"Concord's own sequence. Also, can we have the ability to suppress the buttons and have the engine
trigger the change as well? and Yes on 1 and the first on 2."

10. **Page order is Concord's own: A2P3, then A2P4, then A2P5.** M4 was first built on plan 007 E4's
    answer ("A2P5, then A2P4, then A2P3"), which had been asked as a build order. The control's order
    is reversed to Concord's (`rungs.json`); the control is absent on A2P5, the last page. M4's
    end-to-end test therefore answers its statement on A2P3 and moves to A2P4, not "on A2P5" as the
    draft and `docs/GOAL-MVP-M1-M4.md` word it.
11. **M1's fixture moves** ("Yes on 1"). `statement-rival.json` goes directly under
    `fixtures/wildfire-model/engine/proposals/`, and `"statement-rival"` is added to the pinned list in
    `apps/activity/src/engine/external/recorded.test.ts`. That one expected value changes with the
    owner's leave; amendment 9's open question is closed.
12. **M2: wordless only while a page's tour plays** ("the first on 2"). After a page's tour, the
    existing rule alone governs statements (plan 007 amendment 11: none before the session's first
    completed run). Amendment 6 is closed and M2 may start. M2's "Done when", per page (A2P3, A2P4,
    A2P5): while that page's tour plays the record gains no `say`, `setPrompt` or `statement` entry and
    the prompt area has no text; each page's tour introduces what is new on that page compared with
    the page before; and, unchanged, the first statement posing has a higher seq than the session's
    first completed run.
13. **The button can be suppressed, and the engine can trigger the page change** (the owner's
    request). This overrules, for the page change only, the draft's boundary "let the engine change the
    page or press a control", its bail-out "a unit would need the engine to change the page", and the
    rejected option "The engine changes the page when it judges the student ready". What is built
    (unit M5 below) is the ability, not a judgement:
    - a page switch that hides the student's button;
    - a page-change action in the closed action vocabulary that a script, the engine or a recorded
      proposal can dispatch. It is recorded as `action-dispatched` like every action, moves only to
      the next page in amendment 10's order, and is refused while a run is open or a statement card
      is unanswered, exactly as the button is disabled;
    - **no rule of the engine's own decides when.** No policy row fires it. Which evidence would make
      the engine move a student on is a decision about the student and is the owner's, not yet made
      (the orchestrator's reading; the owner may overrule). Until then it is fired by a script or a
      recorded proposal, which is also where a model will later plug in.
    - It is not an `operate` action: it presses no control of the simulation. If the action
      vocabulary offers no tier that fits without calling it `operate`, the unit bails out.
14. **The recorded script that fires the page change is registered with the page** (the owner,
    2026-12-02: "and you may register it, yes"). `apps/activity/src/scripts/next-page.hazbot` joins the
    wildfire adapter's script list, so `?script=next-page` works; its name is added to the pinned list
    in `apps/activity/src/sims/wildfire-model/adapter.test.ts`. Done with M2, which adds its tour
    scripts to the same list.

- [ ] **M5: The page change as an action, and the button's switch** (amendment 13). Done when: unit
  tests show the action moves to the next page in amendment 10's order and writes one
  `action-dispatched` and one `rung` entry; it is rejected with one `action-rejected` while a run is
  open, while a statement card is unanswered, and on A2P5; a recorded proposal fixture can fire it;
  with the switch set the button is not in the page; `apps/activity/e2e/page-change.spec.ts` gains a
  test in which a script fires the change with the button suppressed and the earlier `ideas` items
  are still in the learner state.

## Start here

1. `docs/REPORT-2026-12-01-plan-001-units-12-18-and-plan-007.md`, all of it.
2. `docs/plans/2026-12-01-007-feat-statements-and-idea-state-wildfire-plan.md`: "Approval and
   amendments" (amendment 11 is this plan's first-run rule), then units T1 to T5.
3. `docs/completion/T1.md` to `T5.md`, for what plan 007 actually built. **Precondition:** plan 007's
   T1, T3, T4 and T5 are ticked. If not, nothing here starts.
4. `apps/activity/src/actions/holds.ts` and `dispatcher.ts` (the hold manager and the counting shield),
   `packages/contracts/src/shield.ts`, `packages/sim-host/src/bridge/blocking.ts`.
5. `apps/activity/src/engine/external/` (`propose.ts`, `recorded.ts`, `snapshot.ts`) and
   `fixtures/engine/proposals/`.
6. `docs/REVIEW-2026-12-01-plan-008.md`, finding 5 (a page-made predicate does not fit the predicate
   table). M3 below meets the same wall; one answer should serve both plans.

## Owner decisions needed first

- **H1. May a hold be used?** Plan 003 says "covers are not used" and requirement R20 says the student
  can manipulate the simulation from the first moment. Proposed: yes, for one case only: Start is held
  after the student chooses Wonder and until the prediction is saved, with the reason and the way out
  stated by the activity, and a maximum duration after which it releases by itself. No covers.
- **H2. Our own page only?** Plan 001 (lines 90 to 91) records that holds do not work in the Activity
  Player as built, because its iframes are cross-origin. Proposed: this MVP is for our own page; the
  Activity Player question is recorded as open and not solved here.
- **H3. May a recorded external source choose which approved statement to pose?** It chooses an id; it
  never writes words. Proposed: yes, in recorded mode (`model=recorded:<name>`), with no network. A live
  model stays a separate decision.
- **H4. A student-pressed "next page" control on our page.** Proposed: yes, for A2P3, A2P4 and A2P5 in
  the owner's order from plan 007 E4, usable only between runs. It is the student's control and never
  an engine action.
- **H5. Which page gets the wordless start.** Proposed: the first page of the sitting only, whichever
  it is.
- **H6. Does amendment 11 of plan 007 stay** (no statement before the first completed run)? The owner
  said on 2026-12-01: "We may ultimately put words/cards up". Proposed: it stays for this plan.

## Units

Models follow plan 007 amendment 7's pattern: Opus 5.5 for anything that changes the dispatcher, the
record or engine policy; Sonnet 5.5 for scripts and fixtures; the orchestrator (Fable 5.2) verifies
every claim by running the tests and keeps amendments and bail-outs. Each unit writes
`docs/completion/M<n>.md` with a "Not verified" section.

- [x] **M1: A recorded proposal poses an approved statement** (from unit 18).
  - **What:** `snapshot()` carries plan 007 T4's `ideas` (the snapshot schema changes on purpose). A
    proposal fixture under `fixtures/engine/proposals/` names an intent (`rival` or `compare`) on an
    `idea` target from plan 007 T1's table. It goes through the same ladder, budget and amendment 11
    rule as the policy row.
  - **Done when:** a test replays the fixture and the record holds a `statement` posing with source
    `model` for that id; a proposal naming an id that is not in the table is rejected with one
    `action-rejected`; a proposal carrying statement words is rejected; the snapshot schema bytes
    regenerate identically on two runs; no network request is made (the existing recorded-mode test's
    assertion, extended).
- [ ] **M2: A wordless start** (from unit 15).
  - **What:** one authored script for the first page of a sitting, using only wordless actions (look,
    point, pulse, emote), ending at the first completed run with an emote as the reward (R24).
  - **Done when:** an e2e asserts that before the first `sim.runEnded` the record holds zero `say`,
    zero `setPrompt` and zero `statement` entries and the prompt area has no text node; and that with
    the policy row on, the first statement posing has a higher seq than the first completed run.
- [ ] **M3: The hold on screen, for "predict before you run"** (from unit 13; needs H1).
  - **What:** a real shield passed to `createDispatcher`: an element over the held control that names
    the reason and the way out and answers every click (K8), plus `inert` through the bridge (K3). A
    page predicate "prediction saved" releases it. Where page predicates live is decided with plan
    008's `family.signPicked` (review finding 5) and written here as an amendment before the unit
    starts.
  - **Done when:** an e2e on A2P5 chooses Wonder, finds Start held with its reason visible, clicks it
    and sees the reason again and no run start, saves the prediction, and finds Start usable; the record
    holds the hold, the prediction and `hold-released` in that order; a test shows the hold releases by
    itself at its maximum duration; on flood the same action is still refused.
- [ ] **M4: Student-pressed page change** (from unit 14; needs H4).
  - **What:** a control on our page moves to the next of the three pages by reloading the simulation
    with that page's parameters, only between runs (K4). The record's seq continues, a `rung` entry
    marks the page, and plan 007 T4's idea state is still there after the change.
  - **Done when:** an e2e answers a statement on A2P5, changes page, and finds the earlier `ideas`
    items in the learner state with a later `rung` entry; the control is disabled while a run is open;
    no `action-dispatched` entry is written for the page change.

## Order

H1 to H6 → M1 · M2 in parallel → M3 → M4. M3 and M4 each need their owner decision; if H1 or H4 is
"no", that unit is recorded as not started and the plan closes without it.

## Completion metrics (checkable without judgement)

- Gates A, B and C as plan 007's amendments 3, 6 and 8 define and run them, on the final commit, with
  Vitest counts not below those in plan 007's last completion note.
- `node scripts/pedagogy-check.mjs` exits 0.
- Each unit's "Done when" tests pass; each new e2e passes three times as plan 007 amendment 4 reads it.
- No `action-dispatched` of tier `operate` in any fixture or spec record.
- Every statement posing in any fixture or spec record names an id in plan 007 T1's table.

## Boundaries — do not

- Show wording that is not approved under plan 007 E1, or let any source write statement words.
- Add a cover, or a hold on any control other than Start in the one case H1 names.
- Operate the simulation; mark a response right or wrong; compute a score.
- Call a model API, add a proxy or a key, spend money, or send a snapshot anywhere.
- Touch flood or Connected Bio behaviour, `packages/stage/`, or plan 006's stores.

**Bail out and report, do not decide:**
- the hold cannot be shown without drawing over the simulation in a way plan 001 K12 forbids;
- the LARA host cannot re-handshake after the simulation reloads without changing `packages/sim-host`'s
  public interface;
- adding `ideas` to the snapshot would put free text longer than the existing per-field limit, or a
  student's typed words, into it;
- a unit would need the engine to change the page or press a control;
- any spending.

An honest failure is a completion note that says what was tried and what happened.

## Rejected options

- **Execute units 12 to 18 as plan 001 wrote them.** Rejected: plan 003 records them as superseded, and
  three of them assume things that are no longer true (student input through the simulation's stream;
  `rules` meaning Concord's engine; Hazbot asking questions).
- **Covers and a weighted coverage threshold** (unit 13 as written). Rejected for the MVP: plan 003 does
  not use covers, and plan 007's policy has not shown a need for more than the existing coverage facts.
- **The engine changes the page when it judges the student ready** (units 13 and 14 together).
  Rejected: that is a verdict on the student and an action on the page; the student presses it.
- **A live model choosing statements.** Rejected for the MVP: no spending is approved, and plan 003
  amendment 55 records that a student's own name typed into the thinking box is not detected.
- **Concord's rules engine as a fact provider** (unit 12). Rejected for the MVP: its categories tie to
  neither plan 006's nodes nor plan 007's predicates.

## Risks

- **Page predicates** (M3) are a contract change shared with plan 008. If the two plans answer it
  differently the dispatcher gets two mechanisms; settle it once.
- **The reload** (M4) has not been tried: whether the host re-handshakes is unknown (report, "Not
  verified").
- **Plan 007 may change shape** before this plan starts. Its completion notes, not this draft, say what
  T1 to T5 built; where they differ from this text, amend this plan first.
