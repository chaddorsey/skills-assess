# Wildfire situations table: review sheet (plan 019, unit F4), generated 2026-12-07

**Generated** by `node scripts/pedagogy-situations.mjs` from `docs/pedagogy/store/authored/situations-wildfire.json`. Do not edit by hand: the owner's marks
are entered in that file and the sheet is generated again.

**Status:** APPROVED; reviewed by the owner: yes. Nothing here runs without `situations=1` on a
wildfire page (with `engine=causal` and `claims=1`), and `situations=1` is in no defaults profile for wildfire.

**The owner's review** (2026-12-07, the owner): Answered on the G2 review page (https://claude.ai/artifact/R6jx6t2WvrJkt17AMpjDRQ), item 1 of the owner's G2 answers, recorded verbatim in docs/completion/019-G2-review.md, section "Owner's answers (2026-12-07, verbatim, pasted from the G2 review page ...)", with what each letter means. Entered by unit M1 (docs/completion/019-M1.md). The owner's answer, verbatim: 1. Wildfire situations: 1a=B, 1b=A, 1c=A Applied: 1a=B: the coexistence rule is option B, as built at F4b (the table chooses wildfire's cards; the engine keeps its prompts, hints and questions, statementPosing "external"). 1b=A: row R-card as described (it may pose every approved unanswered statement of the page). 1c=A: the parameters are flood's numbers with the two exceptions (d7.signs "never" where flood's is "preferred"; d8.pausedPastPeak false where flood's is true), as built. Each is the option already built, so nothing that runs changed; situations=1 stays out of every defaults profile.

**What the table is** (plan 019, section 6a: OD6 reversed, "wildfire moves onto the common situations framework"):
flood's situations scheduler (plan 018 S1, S2) run over wildfire's facts. Rows raise candidates at moments; the
scheduler decides which are delivered under the budget. No row has words of its own: a card poses an owner-approved
wildfire statement in the approved table's words, through the engine's existing card.

**How to answer.** On each `- **Owner:**` line write a letter, **edit:** followed by what you want instead, **drop**,
or a question. A line left blank stays as proposed.

---

## The causal engine and the table: which one chooses

- **Built:** Option B, built (orchestrator's best guess after the owner's engine ruling, 2026-12-07; plan 019 unit F4b, docs/completion/019-F4b.md). With situations=1 (and engine=causal and claims=1, which it needs), the situations table is the page's only STATEMENT chooser: the causal engine is created with its built-in policy ON and the general engine option statementPosing "external" (engine/index.ts), so its prompts, hints and questions (its causal rows 1 to 8 and the ladder) act exactly as without the table, and its statement row poses nothing; the table's cards are started through the engine's own statement start (engine.startStatement, source rules), so the engine's statement rules (its page, its test, not posed before, a knowledge statement only beside a rival already posed, after a completed run, no run open, one posing a visit), its budget and its quiet interval still decide whether a card is posed. Without situations=1 nothing changes: the policy acts as before and no table exists. A card refused because the engine's own prompt has just ended (its quiet interval) or is still open (episode-open) is held and offered again when that interval ends (plan 019 units F4c and F4d: the common scheduler's holdOnQuiet, on for wildfire; engine/external/wildfire-situations.test.ts). With triads=1 the table's statement goes through FT2's triad rule, so it may appear as a triad instead of a plain card (F4d). F4b's earlier gap (such a card lost for the visit) is closed.
- **Options:**
  - A: the table is the only chooser; the engine's policy is off (all its rows: its prompts and hints as well as its posings), as with model=. Built at unit F4; replaced by B at unit F4b.
  - B: the table poses cards and the engine's policy keeps its other rows (prompts, hints, questions) but not its statement row. Built (orchestrator's best guess after the owner's engine ruling, 2026-12-07): the general engine option statementPosing "external" (engine/index.ts), behind situations=1; without it the engine is unchanged.
  - C: both choose; whichever is due first poses (no suppression). Two posers for one card: the engine's once-a-visit rule would then decide which, by timing alone.
  - D: the table only advises (its decisions on the debug handle), the engine's policy acts as before.
- **Best guess:** B: the closer reading of "only the engine's posing is suppressed"; the owner's ruling of 2026-12-07 allows an engine change that adds inquiry scaffolding and is general, so the student keeps the engine's prompts and hints and the table still poses the one card. A (one chooser, all of the policy off) remains the choice if the owner prefers one source per page.
- **Owner:** B (1a=B, 2026-12-07): the table chooses wildfire's cards; the engine keeps its prompts, hints and questions (as built, F4b).

---

## Row R-card (S7)

- **Raised at:** seen-enough; **move:** `pose:card`; **card:** yes; **priority:** 2; **check:** moment.
- **What it does:** At a wildfire seen-enough moment (OD9, PROVISIONAL: a run's natural end, or a pause at which the fire has stopped spreading; sims/wildfire-model/facts) for a claim the page offers, when the claim is an approved statement of this page (its `pages` names the page) and the student has not answered that statement before the moment: the engine's card poses that statement (pose:card, the approved table's words). One candidate per claim per page visit; the scheduler delivers at most one card a visit; a card the engine's rules refuse is one action-rejected and uses no budget, so the next candidate is tried.
- **Why:** Flood's R-card (S7) over wildfire's facts member: the moment is the facts member's `seenEnough.moments` (unit F2), the claims are the curriculum's claims map, the posing is the engine card's existing pose:card move (contracts claim-moves.ts, channels rule and proposal). No new statement and no new words.
- **Options:**
  - A: as described (every claim of the page at its moment, the engine's rules choosing among them).
  - B: as A, but only misconception (rival) statements, since the engine's rules pose a knowledge statement only beside a rival already posed.
  - C: drop the row (no situations on wildfire).
- **Best guess:** A: the engine's own rules already order rival before knowledge; B would duplicate them in the table.
- **Owner:** A (1b=A, 2026-12-07): R-card may pose every approved unanswered statement of the page.

---

## The parameters (flood's decisions D3 to D10, read for wildfire)

### D3: moment

- **Why:** A card at a seen-enough moment is checked by the moment check (claims/pick.ts checkMomentPick), as flood's D3 answer (a): at its moment a claim may be evidenced and so out of reach, and reach would refuse it.
- **Options:**
  - moment (flood's answer)
  - reach: checkPick, which refuses a claim already evidenced
- **Best guess:** moment, flood's answer.
- **Owner:** A (1c=A, 2026-12-07): flood's numbers with the two exceptions; as built, moment.

### D4: {"maxMoves":2,"maxCards":1,"quietMs":20000,"promptsCount":false}

- **Why:** Flood's budget: two moves and one card a page visit, 20 s with no student act before a move. The engine's own budget and quiet interval also apply to every card (engine.startStatement), and its statement row poses at most once a visit, so one card a visit is what the engine would allow anyway.
- **Options:**
  - flood's numbers
  - other numbers
- **Best guess:** flood's numbers.
- **Owner:** A (1c=A, 2026-12-07): flood's numbers with the two exceptions; as built, {"maxMoves":2,"maxCards":1,"quietMs":20000,"promptsCount":false}.

### D5: priority

- **Why:** Priority order among candidates due together, as flood. With one row the order is the row's then the order raised (the claims map's order).
- **Options:**
  - priority
  - first-come
- **Best guess:** priority.
- **Owner:** A (1c=A, 2026-12-07): flood's numbers with the two exceptions; as built, priority.

### D6: run-can-bear

- **Why:** Not read on wildfire: D6 governs flood's evidence request (features/flood-statement.ts); wildfire's card has its own (ask=1, plan 019 F2). Kept at flood's value so the parameters have flood's shape.
- **Options:**
  - run-can-bear
  - always
- **Best guess:** run-can-bear (unread).
- **Owner:** A (1c=A, 2026-12-07): flood's numbers with the two exceptions; as built, run-can-bear.

### D7: {"side":"knowledge","signs":"never"}

- **Why:** signs "never": the owner retired single signs on wildfire (plan 018, "Amendment 2026-12-06 (wildfire single signs retired ...)"); the side is not read (no counterpart pairing on wildfire's row, see R-card).
- **Options:**
  - knowledge / never
  - knowledge / preferred (a single sign: retired)
- **Best guess:** knowledge / never.
- **Owner:** A (1c=A, 2026-12-07): flood's numbers with the two exceptions; as built, {"side":"knowledge","signs":"never"}. This is one of the two exceptions: signs "never" where flood's is "preferred".

### D8: {"pausedPastPeak":false,"heldToNextEntry":true}

- **Why:** pausedPastPeak false: a fire has no peak in flood's sense (sims/wildfire-model/facts, no pausedPastPeak), and the engine poses nothing while a run is open. heldToNextEntry true, as flood: a card still blocked by an open run when the student leaves is offered at the next entry to that page.
- **Options:**
  - false / true
  - false / false
- **Best guess:** false / true.
- **Owner:** A (1c=A, 2026-12-07): flood's numbers with the two exceptions; as built, {"pausedPastPeak":false,"heldToNextEntry":true}. This is one of the two exceptions: pausedPastPeak false where flood's is true.

### D9: first-act

- **Why:** Not read: wildfire has no first-run row (see Not built).
- **Options:**
  - first-act
  - returned-only
- **Best guess:** first-act (unread).
- **Owner:** A (1c=A, 2026-12-07): flood's numbers with the two exceptions; as built, first-act.

### D10: approved

- **Why:** Not read: wildfire's row uses no new move (pose:card is wildfire's existing card posing).
- **Options:**
  - approved
  - withheld
- **Best guess:** approved (unread).
- **Owner:** A (1c=A, 2026-12-07): flood's numbers with the two exceptions; as built, approved.

---

## Not built (for the record; nothing to answer unless you want one)

| What | Why not |
|---|---|
| R-revisit (S9b), bringing a claim back beside a later run | Wildfire's revisit (features/statement.ts, revisit=1) is a debug-handle path with no support; carrying it as a move needs a support the engine does not write for it (an engine change), and its words (W3-*) are drafts. |
| R-suggest (S2), suggest-comparison | A flood rule move (FLOOD_RULE_MOVES) with no wildfire menu entry; wildfire's own policy row 3 compares, and acts with the table (coexistence B, F4b; was off with the table under coexistence A). |
| R-display (S4) and R-slider (S1), wordless points | They point at flood displays and the time slider; wildfire's wordless help is its engine's ladder, which the table does not start: the engine's public start (engine.startIntent) takes no ceiling, so a table's point could climb to the ladder's ask and tell rungs, which carry words. |
| R-first-run (P0), offer-first-run | A flood rule move; wildfire's policy row 1 (a prediction before the first run) is the engine's, and acts with the table (coexistence B, F4b; was off with the table under coexistence A). |
| A decision key on the card's support | engine.startStatement writes the support without one (its public start takes only a source); the decision key is on the debug handle (__hazbot.situations.decisions()). Adding it needs an engine change. |
