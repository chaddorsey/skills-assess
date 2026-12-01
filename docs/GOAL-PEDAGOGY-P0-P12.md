# GOAL — P0 → (P1·P4) → (P2·P3·P7) → P5 → P6 → P8 → P9 → P10 → P11 → P12

Put on disk, for the wildfire, flood and Connected Bio (Deer Mouse) modules, what each lesson teaches and what evidence students produce, what teachers are told or implied to do (a separate store), what students get wrong (an independent literature pass), and one inquiry-scaffolding framework tied to interface targets and Hazbot and family actions.

Repo `/Users/chaddorsey/Dropbox/dev/hazbot` (`$R`), no remote. Work only in a worktree: if absent, run `git -C $R worktree add ~/.hazbot-worktrees/pedagogy -b pedagogy main`. Edit and commit only there, on branch `pedagogy`. Never commit to `main`, merge, or touch the main checkout or `family*` worktrees. Precondition: `docs/completion/M3a.md` and `M3b.md` exist.

**Read before starting:** `docs/plans/2026-12-01-006-research-pedagogy-inventories-and-inquiry-scaffolding-plan.md`, "Start here". The plan governs; where they differ, it wins. Its "Answers recorded 2026-12-01" hold the access decisions.

**Discipline:** Fable 5.2 orchestrates. Parenthesised units run in parallel. A subagent's report is a claim: check its counts and quotations against the sources before ticking. Each unit writes `docs/completion/P<n>.md` with a "Not verified" section. Path-scoped `git add`. Every store entry has provenance and is `verbatim`, `paraphrase` or `inferred`; teacher guidance is `stated` or `implied`. Flood and Connected Bio have no student evidence: mark `no student evidence yet`. P7's agents are not given P5 or P6 output.

**Completion metrics** (`node scripts/pedagogy-check.mjs` exits 0 from P4 on)
- **P0:** every URL a script finds in the three sequence JSON files and saved module pages is a row in `docs/pedagogy/SOURCES.md`.
- **P1:** both `TEACHER-EDITION.md` files regenerate byte for byte; counts are flood 152 + 43, Connected Bio 86 + 77, or the difference is written.
- **P2:** no `SOURCES.md` row is left `not fetched`; every fetch is logged with URL and status.
- **P3:** `PUBLICATIONS.md` for flood and Connected Bio; each item says `full text read` or `abstract only`.
- **P4:** every id in `store/surface.json` exists in `packages/contracts/src/sims/`.
- **P5:** `store/lesson.json` has an entry per simulation page (wildfire 11, flood 9, Connected Bio as counted in P1).
- **P6:** every Teacher Edition item is in `store/teacher-guidance.json` or a listed exclusion.
- **P7:** seven topic files; every entry has a citation and reading depth; `P7.md` lists the agents' prompts.
- **P8:** no dangling edge; every statement ties to one node; every `tested-by` names `surface.json` ids or is marked `needs`.
- **P9:** `FRAMING.md` has a section per module; no empty `generalises_to`.
- **P10:** one scaffold card per simulation page; nothing outside `surface.json` unless marked `needs`.
- **P11:** `FRAMEWORK.md` has the plan's eight parts; every move cites its entry count per module.
- **P12:** `GAPS.md` lists every `needs` marker once.

**Boundaries — do not**
- Log in anywhere, send cookies, or write to any host; read through the signed-in `gws` tool; contact Concord staff or authors.
- Copy student data in; cite aggregate findings only.
- Put the owner's name, email or project name in an outside request.
- Change engine code, `packages/stage/`, `docs/design/family/`, or `docs/research/pedagogy/`.
- Present an inference or unverified citation as stated in a source.
- Call a model API or spend money.

**Bail out and report — do not decide:** a module's learning goals exist only behind login; a paper central to a misconception topic cannot be read; the literature and a lesson's answer key disagree on what is correct; the framework would require Hazbot to operate a simulation.

Anything else that fails: mark it `not found` or `not read` with what was tried, and continue. An honest failure is a written reason with evidence, never a guess.
