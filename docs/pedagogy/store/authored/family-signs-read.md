# The family's current sign specification, as read for P10–P11 (2026-12-01)

Owner decision D6 (2026-12-01): "The signs are word-capable now." `docs/design/family/group/SIGNS.md`
(on `main` and every family branch; only commit `f377a65`, 2026-11-20) still says no sign carries a word,
and P10–P11 treat that sentence as out of date, as the plan instructs.

Read with `git show` from the object store (no family worktree was opened or changed):
branch `family` at `bb9585f` (2026-12-01, "docs: handoff for integrating family into main…"),
file `apps/activity/src/features/family.ts`, the debug handle `window.__hazbot.family`:

- `enter()`, `leave()` — the siblings enter onto their slots / leave.
- `showSigns(texts: (string|null)[], layout = "plain")` — "Each sibling produces a sign with its text
  (task C1 layout); null for none. `layout` picks a C2 prototype" (`plain`, `stagger`, `focus`).
- `address(i)` — "C2 prototype "focus": the addressed sibling's board grows to its full text … the others
  lower theirs".
- `openPick()`, `pick(i)`, `picks()` — the student picks a sign; "The pick is CHANGEABLE (FR-14) … Hazbot
  does not comment (FR-14). Each pick is announced as a `family:signpicked` window event
  { sibling, slot, text } and kept in `picks()`; the stream event `family.signPicked` of FR-D2-proposal.md
  is the engine plan's to add."
- `deliberate(texts, opts)` — "FR-16: the huddle, squabble and signs".

What this means for the scaffold cards: on `main` (the code `surface.json` is built from) there is no
family action in the dispatcher's vocabulary and no `family.signPicked` stream event. Every family action
a card names is written `needs:family <call> (branch family bb9585f; not merged; debug handle, not a
dispatcher action)`. Statement words go on the signs (D6); the page may also show them.
