# FR-D2 — Family actions and who presents them (PROPOSAL, owner decides)

Written 2026-11-30 by the Opus 5.5 orchestrator, task D2 of
`docs/HANDOFF-FAMILY-READY.md`, under owner decision FR-7 (plan
`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, "Family-ready
pass"). **Nothing here is built.** The §7.1 interactions themselves (adopt,
contradict, distinguish, …) belong to the engine plan's next pass
(`docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md`); this proposes
only the action shapes the engine would drive the family with, and who
presents the words.

## What the vocabulary already says

`packages/contracts/src/actions.ts`: a closed vocabulary (R13); every action
has one tier (`indicate`, `view`, `annotate`, `gate`, `operate`, `edit`,
R16); every action that shows words carries `presenter: "hazbot" |
"activity"` (R25) — whose voice the words are in: Hazbot's bubble, or the
activity's prompt area.

## The decision: who presents a sign's words

**Recommendation: a third presenter, `"sibling"`, on the sign actions only.**

The whole point of §7.1 is that the ideas belong to the siblings: the student
can disagree with one, or be wrong alongside one, at low stakes, *because* it
is neither Hazbot's view nor the activity's. Presenter is exactly the field
that records whose voice words are in. Putting sign text under `"activity"`
would say the activity asserts it (it does not; many signs are deliberately
wrong); under `"hazbot"` would say Hazbot believes it. A sibling's sign is a
third voice, and the record (evidence log, inspector) should be able to tell
it apart.

Rejected alternative: **siblings act under `"activity"`.** Smaller change (no
new presenter value), but the record could no longer distinguish "the activity
told the student X" from "a sibling proposed X", which is the distinction the
engine's evidence of reasoning depends on (a student who contradicts a sign is
reasoning; a student who contradicts the activity is something else).

What it costs: `PRESENTERS` gains `"sibling"`; the type-level test that every
word-bearing action requires `presenter` stays; `say` and `setPrompt` do NOT
accept `"sibling"` (siblings are wordless characters — design README — whose
only words are on their signs).

## Proposed actions

`SiblingId` = the built family members: `"chick" | "crocodile" | "rabbit"`
(later `"hedgehog" | "elephant"`). `IdeaId` = a stable id for an idea, so a
sign's text can be repaired or switched and the record still knows which idea
it is.

| Action | Tier | Shape | Notes |
|---|---|---|---|
| `familyEnter` | indicate | `{ siblings: SiblingId[] }` | Each plays its entrance (`FamilyCharacter.enter`, task A4) onto its slot. Group timing (the scramble) is D3, deferred by FR-8. |
| `familyLeave` | indicate | `{ siblings?: SiblingId[] }` | Default all. Exits not yet authored (entrances only); first version: `hop-back`/reverse slide, or fade. |
| `showSigns` | annotate | `{ presenter: "sibling"; signs: { sibling: SiblingId; idea: IdeaId; text: string }[] }` | Produces each sign with the text laid out at ≥ 14 px (task C1). Text from an authored set for the task; a model-sourced text goes through the same validation as `say`. |
| `changeSign` | annotate | `{ presenter: "sibling"; sibling: SiblingId; idea: IdeaId; text: string }` | "Respond to a switch" and "Repair" in §7.1: flip the board (`SignProp.flip`) to the new text. |
| `lowerSigns` | indicate | `{ siblings?: SiblingId[] }` | `SignProp.rest`; signs stay in hand, out of the way. |
| `raiseSign` | indicate | `{ sibling: SiblingId; thrust?: boolean }` | Draw attention to one idea (`raise`, optionally `thrust`). The C2 "board grows when addressed" layout would hang here. |
| `siblingReact` | indicate | `{ sibling: SiblingId; emote: Emote }` | Reuses `EMOTES`. |
| `siblingLookAt` | indicate | `{ sibling: SiblingId; target: Target }` | Gaze works on the family (task A2). |
| `siblingPointAt` | indicate | `{ sibling: SiblingId; target: Target }` | Uses the free arm (FR-4/FR-4a). |

None of these is `gate`, `operate` or `edit`: the family never blocks,
operates or changes the simulation.

## The student's side (for the engine's next pass, not proposed as actions)

Picking a sign (task C4) produces an event in the stream, e.g.
`family.signPicked { sibling, idea }`, which the engine's §7.1 interactions
consume and the evidence log records ("A family sign that a student adopts is
copied into this box", requirements §8). How picking works on screen is C4.

## Open questions for the owner

1. Third presenter `"sibling"` (recommended) or act under `"activity"`?
2. Should a sibling ever *speak* (a bubble), or are signs their only words?
   This proposal assumes signs only, per the design README.
3. Exits: first version as a fade, or wait for authored exit clips (Fable)?

## Amendment 2026-11-30 — owner decisions (plan FR-10e, FR-10f)

1. Presenter `"sibling"`: adopted.
2. Siblings mostly speak through signs, but MAY speak in a bubble at times.
   So `say` also accepts `presenter: "sibling"` (with `sibling: SiblingId`,
   which bubble); `setPrompt` still does not. This supersedes "siblings are
   wordless" above.
3. Exits: `familyLeave` first reuses the entrance clips played off-stage
   toward the nearer edge (rabbit, crocodile); a fade where the entrance does
   not run backwards sensibly (chick's drop). No authored exit clips for now.
