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
