# Evolution Readiness — curriculum inputs (the drop folder)

Plan 023 (`docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md`, section 1.3).

No export of the Evolution Readiness curriculum was on this machine when plan 023 started, and none may be
fetched from a Concord host (requirement R1). The curriculum in this repo is therefore a reconstruction,
marked `PROVISIONAL` everywhere (`../curriculum-provisional.json`, `../CURRICULUM.md`).

**To replace the reconstruction with the real sequence, put a file here:**

- `concord-sequence-<n>.json` — an Activity Player sequence export, in the form of
  `docs/inputs/concord-sequence-830.json` and `docs/sims/flooding-model/inputs/concord-sequence-678.json`
  (one JSON with `activities[].pages[]` and their embeddables).

Also read if present: activity-level exports (`concord-activity-<n>.json`), a teacher guide as PDF or text,
and saved pages.

Then run `node scripts/er-curriculum-reconcile.mjs`. It compares the export with
`../curriculum-provisional.json` and prints, per activity and page, `same`, `moved`, `missing` or `new`,
writes `../RECONCILE.md`, and exits 0 if every row is `same`, 3 otherwise. With no export it prints `ABSENT`
and exits 0.

`STATE.json` records what EC0 measured: `{"state": "ABSENT" | "PRESENT", "files": [...], "measured": "<date>"}`,
`PRESENT` exactly when a file matching `concord-sequence-*.json` or `concord-activity-*.json` is in this folder.

Other files here are plan 023's own saved truth sources (D16): `model-rules/<incarnation>.md` (quoted lines of
the pinned model source) and `messages.json` (the models' message strings, verbatim).
