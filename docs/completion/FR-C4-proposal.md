# FR-C4 — picking a sign (proposal accepted with owner decision FR-14)

Written 2026-11-30 by the Opus 5.5 orchestrator, task C4 of the family-ready
pass (plan `docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`,
"Family-ready pass"). Builds on: C2 layout "stagger" (owner FR-12), the
family centre stage over the LIVE simulation (FR-9, FR-9a), sibling words
under presenter `"sibling"` (FR-10e), and the D2 proposal's event
`family.signPicked { sibling, idea }` (`FR-D2-proposal.md`). Not built.

## The constraint that shapes it

The family is drawn on Hazbot's stage canvas, which takes **no pointer
events** (`apps/activity/src/features/hazbot.ts`; e2e
`apps/activity/e2e/family.spec.ts` checks a click at every board's centre
reaches the simulation's frame). That is what keeps the simulation live under
the family (FR-9a). So picking cannot be a click on the canvas.

## Recommendation: DOM hit areas over the boards, only while a pick is open

- When the engine opens a pick (an action, e.g. `askPick { siblings? }`,
  tier `gate`? — no: the student may ignore it and keep using the
  simulation, so tier `indicate`), the surface lays a transparent
  `<button>` exactly over each shown board (rectangles from
  `__hazbot.family.boards()`, already measured each frame), and only there.
  Everything else stays pass-through, so the simulation stays live.
- Each button: `aria-label` = the sign's full text (with the sibling's
  name), in left-to-right slot order for Tab; Enter/Space picks; a focus ring
  drawn around the board. This makes picking keyboard- and screen-reader
  accessible, which a canvas hit-test would not.
- Hover/focus feedback on the board itself: the sibling looks at the pointer
  and its board lifts slightly (`raiseSign`/`thrust`-lite), so the student
  sees which idea they are about to pick.
- On pick: event `family.signPicked { sibling, idea }` in the stream
  (D2); the picked sibling reacts (`react-positive`, its own version), the
  others lower their boards (`rest`); the hit areas are removed. The engine
  decides what follows (adopt into the evidence box, contradict, etc. — §7.1,
  the engine plan's next pass).
- Boards follow the characters (bob, sway), so hit areas track the boards'
  rectangles every frame, padded ~6 px; with stagger (FR-12) boards do not
  overlap, so hit areas never conflict.

## Rejected

- **Raycasting clicks on the canvas** (turn on pointer events for the canvas
  during a pick): the canvas covers the whole viewport, so the simulation
  would stop receiving clicks everywhere during a pick — contradicts FR-9a —
  and canvas picking is not accessible.
- **A separate list of answers in the prompt area** (pick from text, not from
  the siblings): accessible and simple, but the idea is no longer the
  sibling's in the student's eyes; the low-stakes "agree with a sibling"
  framing (§7.1) is lost. Could be the reduced-motion / small-screen fallback.
- **Dragging a sign to the evidence box**: richer, but slow, hard on
  keyboards, and it decides the engine's "adopt" interaction in advance.

## Open for the owner

1. Does a pick close on its own (one pick), or may the student change their
   mind (pick another; the previous one lowers)?
2. Should Hazbot comment on a pick (bubble), or only the engine's next
   action?

## Decided 2026-11-30 (plan FR-14)

1. Changeable: the student may pick another sign while the pick is open.
2. Hazbot does not comment on a pick for now.
The DOM-hit-area design above was accepted as proposed.

## Built 2026-11-30

`apps/activity/src/features/family.ts` ("C4" block): `openPick`, `closePick`,
`pick(i)`, `picked`, `picks`, `hitAreas` on `__hazbot.family`; window event
`family:signpicked` { sibling, slot, text }. e2e
`apps/activity/e2e/family-c4.spec.ts`: 1 passed (hit areas contain their
boards; aria-labels carry the text; a click away from the boards reaches the
simulation; mouse pick of slot 2 then keyboard pick of slot 0 -> sign states
`rest,rest,hold` then `hold,rest,rest`; events in order; no Hazbot bubble;
closePick removes the layer). Shots `FR-shots/C4/picked.png`,
`picked-changed.png`.

Seen and not yet solved:
- **"Lower" barely lowers.** `SignProp.rest()` drops a board only ~10 px on
  the stagger layout's poles, so the unpicked siblings' boards look nearly
  unchanged; the picked board's green outline carries the choice. A stronger
  "lower" (rest pose that brings the board to waist height, or dimming the
  unpicked boards) is a follow-up.
- Hit areas follow the boards as the characters bob, so Playwright's
  click-stability check never passes; the e2e clicks at the live centre after
  checking the button is under it. A person is unaffected (6 px padding); if
  it ever feels fiddly, freeze the hit areas while a pick is open.

## Revised 2026-11-30 (plan FR-15)

- "Lower barely lowers" is resolved: unpicked signs now slide 14 px down
  through the fist and fade (opacity 0.55, brightness 0.92) via
  `SignProp.setLook`; sign state stays `hold`.
- Hovering or focusing an unpicked sign after a pick brightens it (1.15) and
  raises it 8 px; hovering any sign makes that sibling hold still
  (`FamilyCharacter.holdStill`), which also makes its hit area stable. A
  picked sibling still plays its reaction under the pointer, then holds
  still again.
- Boards are near 3:2 with one shared text size (FR-15d).
- e2e `family-c4.spec.ts`: 1 passed (looks after the pick, invite on hover,
  board moves < 0.5 px over 0.6 s while hovered, back on leave, keyboard
  re-pick). Shots `FR-shots/C4/picked.png`, `hover-invite.png`,
  `picked-changed.png`.
