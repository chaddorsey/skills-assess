---
title: "feat: family actions in the dispatcher — signs, the sibling presenter, the signPicked event, every page (preparatory for plan 007)"
type: feat
status: draft for the owner's review, and for the main engine agent's; nothing executed; not approved
date: 2026-12-01
---

# feat: family actions in the dispatcher (preparatory for plan 007)

**This is a draft.** Written 2026-12-01 at the owner's request, in worktree `~/.hazbot-worktrees/integrate`,
branch `family-into-main`. That branch merges branch `family` (`bb9585f`) into `main` (`2e1966d`) as merge
`dcb54a5`. The plan lands on `main` with that merge. It governs nothing until the owner approves it. The
owner asked that the main engine agent review it, since it changes the dispatcher and the action contracts.

**The goal in one sentence:** make the family a first-class part of the action vocabulary, so the engine,
scripts and plan 007's statements can drive it the way they drive Hazbot, through the single gate and into
the record. That means:
- entering and leaving;
- showing, changing, raising and lowering signs with words;
- reacting, looking and pointing;
- a student's pick of a sign recorded as a stream event;
- on every simulation page.

**Why now.** Plan 007's unit T6 (the family holds a statement's sign) cannot start until these are
dispatcher actions. Today the family is driven only through a debug handle, `window.__hazbot.family`.

## Start here

1. `docs/completion/FR-D2-proposal.md`: the proposed actions and the owner's amendment of 2026-11-30
   (presenter `"sibling"` adopted; siblings may speak in a bubble at times; exits reuse entrance clips or fade).
2. `docs/completion/FR-C4-proposal.md` and `FR-C.md`: signs and picking. `FR-H.md`: the huddle (FR-16).
3. `apps/activity/src/features/family.ts`: `mountFamily`, the `Family` interface, the debug handle (`enter`,
   `leave`, `showSigns`, `address`, `openPick`, `pick`, `picks`, `deliberate`), `SIGN_LAYOUTS`, and the
   `family:signpicked` window event.
4. `packages/contracts/src/actions.ts`: `PRESENTERS`, `ACTION_SPECS`, tiers, `DEFAULT_PERMISSIONS`.
   `apps/activity/src/actions/` holds the dispatcher, validator and permissions.
   `apps/activity/src/features/actions.ts` holds `CAPABILITY_NEEDS` and `capabilityRefusals`.
5. Plan 003 amendment 68 (the owner's ruling of 2026-12-01: the family may be drawn over the simulation,
   on every page).
6. `docs/plans/2026-12-01-007-feat-statements-and-idea-state-wildfire-plan.md`, unit T6, the consumer.

## Decided already (do not reopen)

| Decision | Where |
|---|---|
| Third presenter `"sibling"` on sign actions; `say` also accepts it (a bubble, `sibling` named); `setPrompt` does not | FR-D2 amendment, 2026-11-30 |
| The family never blocks, operates or changes the simulation: no `gate`, `operate` or `edit` actions | FR-D2 |
| Exits reuse entrance clips off-stage, or fade (chick) | FR-D2 amendment |
| The family may be drawn over the simulation, on every page | plan 003 amendment 68 |
| The pick is changeable; Hazbot does not comment on it | FR-14, in `family.ts` |

## Owner decisions needed first

- **G1. `IdeaId`.** Proposed: a sign's idea id is plan 007's statement id when a statement is shown
  (`ST-W-…`), and a free id (`idea-<n>`) otherwise, so the record knows which idea a sign holds through any
  change of text.
- **G2. Who may drive the family.** Proposed: `script` and `rules` may use every family action. `model` may
  use the indicate-tier ones (enter, leave, react, look, point, raise, lower). A model may not put words on a
  sign until the owner says so. This matches the model's `edit: false` default.
- **G3. Does the huddle (`deliberate`) become an action**, or stay a choreography the page runs before
  `showSigns`? Proposed: an action `familyDeliberate { signs }` (tier indicate), because a script needs it.

## Units

- [ ] **A1: Contracts.**
  - **What:**
    - `PRESENTERS` gains `"sibling"`.
    - `SiblingId` (`chick`, `crocodile`, `rabbit`) and `IdeaId`.
    - The FR-D2 actions with their tiers: `familyEnter`, `familyLeave`, `familyDeliberate` (G3), `showSigns`,
      `changeSign`, `lowerSigns`, `raiseSign`, `siblingReact`, `siblingLookAt`, `siblingPointAt`.
    - `say` accepting `presenter: "sibling"` with `sibling`.
    - Layout as an enum from `SIGN_LAYOUTS`.
  - **Rules:** `ACTION_SPECS` states every parameter; the type-level test that word-bearing actions require
    `presenter` still holds. Sign text has the same limit as other words (`TEXT_MAX_LENGTH`).
  - **Done when:**
    - `npx tsc --noEmit` exits 0 in four packages;
    - contract tests cover every new action;
    - a test shows `setPrompt` with `presenter: "sibling"` is rejected.
- [ ] **A2: A `family` capability and its realisers.**
  - **What:** the page's family becomes an optional adapter-side capability, in the K7 pattern. With no
    `?family=`, every family action is refused with a reason ("… has no family capability"), not stubbed.
    Realisers call the `Family` API that `mountFamily` returns. That API must be extended from the debug
    handle's calls without changing their behaviour.
  - **Done when:**
    - dispatcher tests show each family action refused without the family, and realised with it (a fake
      family);
    - every family action is written to the record as `action-dispatched` with its presenter and source;
    - existing fixtures are unchanged (`HAZBOT_WRITE_FIXTURES=1`, then `git diff --exit-code -- fixtures/`).
- [ ] **A3: `family.signPicked` in the stream and the record.**
  - **What:** the `family:signpicked` window event becomes a stream event `family.signPicked { sibling,
    slot, idea, text }`. It is recorded as a student event with actor `student`, and changeable picks each
    record.
  - **Done when:** an activity e2e picks a sign twice and the record holds two `family.signPicked` entries
    with the right ideas, in order.
- [ ] **A4: Every page.**
  - **What:** the family's slots are computed over the simulation rectangle (`slotsOver`). Measure them on
    flood (A1P7, A2P1, A4P5) and Connected Bio (A2P1, A11P2) as the wildfire pages were measured:
    - boards at least 14 px text;
    - no overlap between boards;
    - feet on the stage;
    - no family figure covering a bar control while the student might need it (or the owner rules it allowed,
      as for Hazbot on flood's bar, plan 004 amendment 97).
  - **Done when:** an e2e per simulation enters the family, shows three signs, picks one and leaves, and the
    measurements are recorded in the completion note.
- [ ] **A5: Scripts drive the family.**
  - **What:** the script parser (`?script=`) accepts the family actions, so demos and fixtures can run
    without the console.
  - **Done when:** an authored script `family-demo` enters, deliberates, shows signs, waits for a pick
    (predicate `family.signPicked`) and leaves; its e2e passes on wildfire.
- [ ] **A6: Inspector and demo note.**
  - **What:** the inspector shows family actions and picks. `docs/sims/README.md` (or the activity README)
    gains a short "how to demo the family" section: URL flags and the `family-demo` script.
  - **Done when:** the inspector spec shows a pick, and the section exists.

## Order

G1–G3 → A1 → A2 → (A3 · A5) → A4 → A6. A4 can start after A2, in parallel with A3 and A5.

## Completion metrics (checkable without judgement)

- Gates A, B and C as plan 004 defines them, on the final commit.
- The four family e2e specs from `docs/HANDOFF-FAMILY-INTEGRATION.md`, plus A3's, A4's and A5's new specs,
  pass.
- Without `?family=`, `main`'s gate B specs pass unchanged; the family changes nothing when it is off.
- The full stage e2e (`STAGE_PORT=5182 FAMILY_CHARACTERS=mannequin,chick,crocodile,rabbit`) passes. Timeouts
  under load are re-run alone before being called failures, as the handoff measured.

## Boundaries — do not

- Change `packages/stage/src/rig-contract.ts`, `assets/hazbot/`, Hazbot's face, proportions, palette or look,
  or anything under `docs/design/family/`.
- Add a family action of tier `gate`, `operate` or `edit`, or let any family action press a simulation control.
- Let a model put words on a sign (G2) without a new owner decision.
- Loosen a metric. A reading of an ambiguous one is a dated amendment.

**Bail out and report, do not decide:**
- extending the `Family` API changes the behaviour of an existing family e2e;
- the family cannot be placed on a flood or Connected Bio page without covering what the student needs;
- the stage e2e fails for a reason other than load.

## Rejected options

- **Keep the debug handle and have plan 007 call it.** Rejected: nothing would pass through the single
  gate or reach the record, so plan 007 could not record who held a statement.
- **Siblings present under `"activity"`.** Rejected in FR-D2 and by the owner: the record must tell a
  sibling's proposal from the activity's assertion.
- **Family on the wildfire page only.** Rejected by the owner (plan 003 amendment 68: "on all the pages").
