# Bail-out at P5 — flood learning goals exist only behind a login (plan 006)

Written 2026-12-01 by the orchestrating session (Claude Opus 5.5; the goal names Fable 5.2, see
`P0.md`), worktree `~/.hazbot-worktrees/pedagogy`, branch `pedagogy`. Governing plan:
`docs/plans/2026-12-01-006-research-pedagogy-inventories-and-inquiry-scaffolding-plan.md`.

## The condition met

The plan's and the goal's bail-out list includes "a source needed for a module's learning goals
exists only behind a login". On 2026-12-01 that holds for **flood**:

1. **The source exists.** `docs/research/pedagogy/5-original-module-background.md` §3.1 (line
   567) describes "Copy of hazard construct-learning goals" (Google Doc
   `14dIfrUHXBwWvAWofq6ssUlcpM7zCWAFM6tE1PI4IiUA`, ISLAND shared drive, read through `gws` on
   2026-11-20): "holds one table per module (hurricane H1–H8, wildfire W1–W8, flood F1–F8, plus a
   GeoCode volcano table)". It reports that the flood table's right-hand column carries
   wildfire's goals. It does not report what the left column (the goal statements) says.
2. **It is behind a login.** An anonymous export of that document returned **HTTP 401** on
   2026-12-01 (logged in `docs/pedagogy/fetch-log.tsv`). The owner's D2 answer allows anonymous
   reads only. Reading through `/usr/local/bin/gws`, which is signed in, is excluded by the goal's
   boundaries.
3. **No public source states flood learning goals.**
   - P2 read every flood teacher document that opens anonymously
     (`docs/pedagogy/flooding-model/TEACHER-RESOURCES.md`). They give a guiding question and
     four sub-questions (U141), research questions and a teaching goal on uncertainty (U142),
     standards (U143), a portal description (U148, U150, U151), and four scientific factors
     ("Flood Module: Introduction").
   - Nothing in them is a goal list or a "students will be able to" statement; all 91
     quotations there are machine-checked.
   - P3 (`docs/pedagogy/flooding-model/PUBLICATIONS.md`) found no flood goal table. The hurricane
     paper publishes H1–H8; the one flood paper (Pallant et al. 2025, JSET) is paywalled and was
     read as abstract only.

The plan's Risks section says that in this case "P5's learning points for those modules are
inferred from the pages and tips, and say so". The bail-out list says to report and not decide.
The two conflict, and the goal statement keeps the bail-out. So nothing from P5 onward has been
written.

## What the owner decides (any one unblocks P5)

- **A.** Export the learning-goal document (or its flood table) to
  `docs/inputs/teacher/flooding-model/`. P5 then cites it `verbatim`.
- **B.** Allow this one read through `gws`.
- **C.** Confirm the plan's Risks route. Flood learning points would be inferred from the guiding
  question, sub-questions, standards alignment, the four factors and the Teacher Edition, each
  marked `inferred` with its sources; the export stays open as request E3.

Wildfire (W1–W8, on disk) and Connected Bio (per-lesson "Students are figuring out" statements
in the public Curriculum Guide, U272; unit goals and NGSS table in Ellis et al. 2021, open
access, saved at `docs/inputs/papers/ellis-2021-connectedbio-abt.txt`) are not blocked. Because
P5 is one unit covering all three modules, the plan's order stops at P5.

## State on disk when this was written

| Unit | State | Note |
|---|---|---|
| P0 | done | `docs/completion/P0.md` |
| P1 | done | `docs/completion/P1.md`; counts equal 152 + 43 and 86 + 77 |
| P4 | done | `docs/completion/P4.md` |
| P2 | done | `docs/completion/P2.md`; no row `not fetched` |
| P3 | done | `docs/completion/P3.md` |
| P7 | done, except its second step | `docs/completion/P7.md`. The mapping to P5's learning points waits for P5 |
| P5–P12 | not started | Blocked by this bail-out |

`node scripts/pedagogy-check.mjs` exits 0 (four checks); `node --test
scripts/pedagogy-check.test.mjs` 5 pass; `node scripts/check-no-notify.mjs` ok.

## Other things the owner may want to know

- `SOURCES.md` §4 lists seven export requests (E1–E7); E3 is the one above.
- The orchestrator is Opus 5.5, not Fable 5.2 as the goal asks.
- P7's literature is thin for wildfire spread (no study of slope or wind ideas found), flood
  hydrology at grades 6–12, and risk. 9 of 53 agent quotations could not be confirmed verbatim and
  are marked as paraphrase.

## Not verified

- What the left column of the document's flood table says. It may be flood goals, or it may be
  unfinished like the right-hand column. Either way it cannot be read anonymously.
- Whether another copy of the GeoHazard learning goals is public somewhere not searched (P3's
  query list is in `flooding-model/PUBLICATIONS.md`).

## Resolution (2026-12-01, later in the session)

The owner chose option B ("Allow one gws read"), recorded in the plan under "Answer recorded
2026-12-01, later in the session". The document was exported once with `gws drive files export`
(text/plain) to
`docs/inputs/teacher/flooding-model/gws-14dIfrUHXBwWvAWofq6ssUlcpM7zCWAFM6tE1PI4IiUA-hazard-construct-learning-goals.txt`
and logged in `fetch-log.tsv`. Finding: the flood table's left column ("Hazard Science Ideas", F1–F8) is
flood-specific. Its right column ("Learning Goal(s) / Students will be able to…") repeats wildfire's
performances word for word. So P5 cites F1–F8 `verbatim`, and any flood performance statement is
`inferred` from F1–F8, the pages and the Teacher Edition. P5 resumed.
