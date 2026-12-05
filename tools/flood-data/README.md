# tools/flood-data: queries over the flood student data (plan 015)

The data lives outside the repository, at `/Users/chaddorsey/hazbot-data/flood/` (see its `ORIENTATION.md`). Nothing
student-level may be written here. Student-level output goes under `/Users/chaddorsey/hazbot-data/flood/analysis/` only.
Needs `cc-data` (v0.3.0) installed; querying needs no login. Never run `cc-data login`, create report runs or download.

## Run a query

```bash
tools/flood-data/run.sh tools/flood-data/a0-headline.sql                # aggregate result to stdout (CSV)
tools/flood-data/run.sh tools/flood-data/a0-questions.sql /Users/chaddorsey/hazbot-data/flood/analysis/a0-out/a0-questions.csv
```

`run.sh` sets `CC_DATA_ROOT=/Users/chaddorsey/hazbot-data/flood`, concatenates `cohort.sql` (the cohort CTE of
ORIENTATION section 5: `sel`, `cohort_users`, `cohort_endpoints`) and `events-cte.sql` (`placements`, `ev`) in front of the
file, strips full-line `--` comments (cc-data reads a leading `--` as a flag) and runs
`cc-data query --dataset l=learn.concord.org/flood-2517-completers --dataset a=learn.concord.org/flood-2517-completers-answers --allow-dir /Users/chaddorsey/hazbot-data/flood --format csv`.
Its second argument, if given, must be under `.../flood/analysis/`; anything else is refused.

Write a query file as a continuation of that CTE list: start it with `, name AS (...)` or directly with `SELECT`. A file
cannot be run on its own without `run.sh`. One statement per file.

Rules every query follows: join logs on `cohort_users` (`USING (user_id)`), answers and history on `cohort_endpoints`
(`remote_endpoint = run_remote_endpoint`); never select `answer_text`, `answer`, `interactive_state_raw`, the
`answer_text` key of event parameters, or a teacher column (`report_prompts`, `reports`); only `length(answer_text)`.
Output with a student, user, run or class id is student-level.

## Files (unit A0)

| File | Question |
|---|---|
| `cohort.sql`, `events-cte.sql` | shared CTEs (not runnable alone) |
| `a0-headline.sql` | the four ORIENTATION counts |
| `a0-placement-summary.sql`, `a0-placement-students.sql` | per placement: students, runs per student, natural ends |
| `a0-placement-reasons.sql`, `a0-placement-sim-events.sql`, `a0-placement-events.sql` | end reasons; event counts by type |
| `a0-placement-settings.sql` | settings on `SimulationStarted` |
| `a0-placement-duration.sql`, `a0-placement-features.sql` | time on placement; tabs, layers, slider, levees |
| `a0-dates.sql` | date range, events and students before 2026-05-01 |
| `a0-lab-totals.sql`, `a0-lab-video.sql`, `a0-video.sql` | Lab water model and video |
| `a0-questions.sql`, `a0-questions-summary.sql`, `a0-questions-by-activity.sql` | per question |
| `a0-seq-index-zero.sql`, `a0-seq-index-zero-unplaced.sql` | `sequenceActivityIndex = 0` and its placement |
| `a0-anomalies.sql`, `a0-duplicates.sql` | shape checks |

## Rebuild the A0 profile

```bash
mkdir -p /Users/chaddorsey/hazbot-data/flood/analysis/a0-out
for f in tools/flood-data/a0-*.sql; do tools/flood-data/run.sh $f /Users/chaddorsey/hazbot-data/flood/analysis/a0-out/$(basename ${f%.sql}).csv; done
node tools/flood-data/build-a0-profile.mjs      # renders docs/analysis/flood-data/A0-profile.md from a0-profile.template.md
```

## Disclosure check: `check-no-ids.mjs`

```bash
node tools/flood-data/check-no-ids.mjs /Users/chaddorsey/hazbot-data/flood/flood-2517-completers-selection.json docs/analysis/flood-data/A0-profile.md docs/completion/015-A0.md
node tools/flood-data/check-no-ids.mjs /Users/chaddorsey/hazbot-data/flood/flood-2517-completers-selection.json --self-test
```

Exit 0 = no findings, 1 = findings (kind and line number only; the offending text is never printed), 2 = usage error.
It flags a student id or class id from the selection file (whole number token; thousands commas removed first), a
`run_remote_endpoint`-looking URL, any UUID, and, in a markdown table, an integer 1 to 4 in a **count column**.
**Convention:** a table column is a count column when its header ends with ` (n)`. `csv2md.mjs <file.csv> --count a,b`
writes such tables (adds the marker and prints cells 1 to 4 as "fewer than 5"; `--pivot row+row:col:val`, `--cols a,b`).
Limits: counts in prose, in unmarked columns or in JSON are not checked; a suppressed cell recoverable from a visible
total is not detected; a 5-digit or 6-digit number equal to an id is a false positive; it cannot see a student's
sentence (review does that).

## All units' tools and commands so far (plan 015, A0 to C1)

Run everything from the worktree root. Each unit's completion note (`docs/completion/015-<unit>.md`) is the authority
for its commands; this table only gathers them. Student-level output goes under
`/Users/chaddorsey/hazbot-data/flood/analysis/` only; repository outputs are aggregates. After writing any repository
markdown, run `check-no-ids.mjs` on it (section above).

| Unit | Tools | Command(s) | Writes |
|---|---|---|---|
| A0 data profile | `cohort.sql`, `events-cte.sql`, `a0-*.sql`, `run.sh`, `build-a0-profile.mjs`, `a0-profile.template.md`, `csv2md.mjs`, `check-no-ids.mjs` | the loop in "Rebuild the A0 profile" above; `node tools/flood-data/build-a0-profile.mjs` | `analysis/a0-out/*.csv`; `docs/analysis/flood-data/A0-profile.md` |
| A1 question map | `build-question-map.mjs` | `node tools/flood-data/build-question-map.mjs` then `... --check` (exit 0) | `tools/flood-data/question-map.json` (no data root) |
| B0 converter | `b0-convert.mjs`, `b0-*.sql` | `node tools/flood-data/b0-convert.mjs`; `tools/flood-data/run.sh tools/flood-data/b0-runcounts.sql <analysis/b0-out/sql-runcounts.csv>`; gated test `cd apps/activity && HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/b0-records.test.ts` | `analysis/records/`, `analysis/b0-out/` |
| B1 replay | `data-replay/b1-replay.test.ts` (in `apps/activity`), `b1-render.mjs`, `b1-replay.template.md` | `cd apps/activity && HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/b1-replay.test.ts`; `node tools/flood-data/b1-render.mjs` | `analysis/b1-out/`; `docs/analysis/flood-data/B1-replay.md` |
| B2 interactions | `data-replay/b2-features.test.ts`, `b2-types.py`, `b2-interactions.template.md` | `cd apps/activity && HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/b2-features.test.ts`; `python3 -I tools/flood-data/b2-types.py` | `analysis/b2-out/`; `docs/analysis/flood-data/B2-interactions.md` |
| B3 claims map | `b3-edges.mjs`, `b3-claims-map.template.md` | `node tools/flood-data/b3-edges.mjs` (after B1) | `docs/analysis/flood-data/B3-claims-map.md` |
| C0 rubrics | `rubrics/content-open.mjs`, `content-mc.mjs`, `build.mjs`, `check.mjs`, `SCHEME.md`, `scheme.json` | `node tools/flood-data/rubrics/build.mjs && node tools/flood-data/rubrics/check.mjs` (exit 0; no data root) | `rubrics/managed_interactive_*.json`; `docs/analysis/flood-data/C0-rubrics.md` |
| C0b extract, dev sample, keyed items, sizing | `c1-answers.sql`, `c1-prepare.mjs`, `c1-lib.mjs`, `c0b-dev-sample.mjs`, `c0b-tally.mjs`, `c1-keyed.mjs`, `c1-text-sizing.mjs` | `node tools/flood-data/c1-prepare.mjs`; `node tools/flood-data/c0b-dev-sample.mjs`; `node tools/flood-data/c0b-tally.mjs`; `node tools/flood-data/c1-keyed.mjs`; `node tools/flood-data/c1-text-sizing.mjs` | `analysis/c1-text/`, `analysis/c0-dev/`, `analysis/c1-mc/`; `C0b-rubric-revision.md`, `C1-keyed-items.md`, `C1-text-sizing.md` |
| C1 coding harness | `c1-batch.mjs`, `c1-coder-instructions.md`, `c1-validate.mjs`, `c1-agreement.mjs`, `c1-merge.mjs`, `c1-smoke.mjs` | see below | `analysis/c1-batches/`, `analysis/codes/`, `analysis/c1-agreement/` |
| E2 offline check | `data-replay/e2-offline.test.ts` (in `apps/activity`), `e2-render.mjs` | `cd apps/activity && HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/e2-offline.test.ts`; `node tools/flood-data/e2-render.mjs --report` (after B1, the C1 merge and C3) | `analysis/e2-out/`; `docs/analysis/flood-data/E2-offline-check.md` |
| E3 fixes as switches (plan 018 H1) | `data-replay/e2-offline.test.ts` with `HAZBOT_E2_FIXES` (`M1`..`M9`, `all`, `D7-signs`; empty = no fix), `e2-render.mjs --dir --checks --only --doc` | `cd apps/activity && HAZBOT_E2_FIXES=all HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/e2-offline.test.ts` (once per switch list); `node tools/flood-data/e2-render.mjs --dir e3-out/all --checks e3-out --only 2-6 --doc docs/analysis/flood-data/E3-fixes.md --report` | `analysis/e3-out/<fixes>/`; `docs/analysis/flood-data/E3-fixes.md` |

### C1 coding harness (details: `docs/completion/015-C1-harness.md`)

```bash
node tools/flood-data/c1-smoke.mjs                       # invented texts only, end to end; exit 0 = 35 of 35 checks
node tools/flood-data/c1-batch.mjs --pilot 22268,22327,22358,22295,22293,22376   # batches for pass1, pass2, pilot-pass1, pilot-pass2
# dispatch one coder per batch: the prompt is in analysis/c1-batches/<pass>/manifest.json, batches[i].prompt
node tools/flood-data/c1-validate.mjs <batch.jsonl> <codes.jsonl>          # one batch; exit 1 lists problems by kind
node tools/flood-data/c1-validate.mjs --pass pass1 --require-all           # every batch of a pass
node tools/flood-data/c1-agreement.mjs --a pilot-pass1 --b pilot-pass2     # pilot agreement (data side only)
node tools/flood-data/c1-agreement.mjs --report docs/analysis/flood-data/C1-agreement.md     # pass1 vs pass2
node tools/flood-data/c1-merge.mjs --require-complete --report docs/analysis/flood-data/C1-responses.md
```

`c1-batch.mjs` refuses a `--root` outside `analysis/`. `c1-agreement.mjs` and `c1-merge.mjs` write the repository file
only when `--report` is given; otherwise only on the data side. None of them prints a text or an id.
