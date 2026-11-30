# FR-C4 — picking a sign (PROPOSAL; orchestrator recommends, owner may overrule)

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
