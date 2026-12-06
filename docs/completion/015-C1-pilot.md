# 015-C1-pilot: adjudication of the C1 pilot and scheme C1-pilot-2 (completion note)

Plan 015 (`docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md`), unit C1, pilot adjudication. Done
2026-12-05 by the C1 pilot adjudicator (Claude Opus 5.5) in worktree `~/.hazbot-worktrees/claims-map`, branch
`flood-chooser`, from HEAD `6d0b27a`. **Nothing staged or committed.** No student's words, text key or id is in any
repository file; texts were read only on the data side. No network, no model API, no spending. The plan governs; the
full record (agreement table, diagnosis counts, definitions before and after, invented illustrations, re-pilot) is
`docs/analysis/flood-data/C1-pilot.md`.

## What was done

1. Diagnosed every pilot disagreement on `support` (22358, 22327, 22295), `mechanism_stated` (22295, 22327),
   `completeness.P1` (22327), `factors_named` (22268, 22376), `university_flooded_reported` (22376), `reasoning` and
   `coder_confidence`, by cause. On `support` for the three run-dependent questions: 53 disagreeing texts, 51 from
   wording that allows two readings, 2 borderline, none from a misapplied clear rule, none from text too short.
2. Scheme **C1-pilot-2** (`tools/flood-data/rubrics/SCHEME.md`, `scheme.json`): `support` is no longer coded; the coder
   codes `reports_observation`, `names_source`, `compares_conditions` and `mechanism_stated` by an ordered procedure
   (SCHEME section 7) and the tools derive `support` with its six unchanged values (`deriveSupport` in
   `tools/flood-data/c1-validate.mjs`). Operational tests for `mechanism_stated`, completeness parts and
   `factors_named`. `reasoning` dropped from coding. `coder_confidence` kept, not compared.
3. Rubrics 22268, 22295, 22327, 22358, 22376 at version `C1-pilot-2` (`support_note`s; 22327 P1; 22376
   `university_flooded_reported`), through a `C1P2` block in `content-open.mjs`; rebuilt.
4. Coder instructions and the harness (`c1-validate`, `c1-agreement`, `c1-merge`, `c1-smoke`, `c1-batch`) updated to
   the 19-field record; `c1-batch.mjs` gained `--pilot q:n`, `--pilot-fresh`, `--pilot-name`.
5. At the coordinator's request: ST-F-040 (put on hold by the owner and removed from `statements-flood.json`) removed
   from `PROV-C3`'s related ids in `prov-aliases.json` and `provisional-claims.json` (still identical), and SCHEME.md
   section 4 now calls it a held draft, not a statement. ST-F-041 unchanged.
6. Adjudicated the primary fields: `analysis/codes/adjudication/<q>.jsonl` on the data side, 54 texts, 67 values
   (correctness, claims, one response status); matched pass A on 14 texts, pass B on 37, neither or mixed on fewer than 5.
7. Prepared the re-pilot on fresh texts: manifests
   `/Users/chaddorsey/hazbot-data/flood/analysis/c1-batches/pilot2-pass1/manifest.json` and
   `/Users/chaddorsey/hazbot-data/flood/analysis/c1-batches/pilot2-pass2/manifest.json` (180 texts: 40 each on 22358,
   22327, 22295; 20 each on 22268, 22293, 22376). Pass criteria: `C1-pilot.md` section 7.
8. Data-side `LOG.md` entry "unit C1 | pilot adjudication and scheme C1-pilot-2".

## Completion checks

| Check | Result |
|---|---|
| `node tools/flood-data/rubrics/build.mjs` then `check.mjs` | 66 rubrics; check exit 0 (it had failed twice on ST-F-040 before step 5) |
| `node tools/flood-data/c1-smoke.mjs` | 39 of 39 checks pass (35 before; new: derivation, derived-support disagreement with confidence not compared, a source without an observation rejected, merged records carry `support`) |
| Re-pilot batch run leaves the other batches unchanged | sha of every `.jsonl` under `analysis/c1-batches/` outside `pilot2-*` identical before and after |
| Re-pilot texts are fresh | 0 of 180 in the pass-2 sample; 0 development-only |
| `check-no-ids.mjs` on `C1-pilot.md`, `SCHEME.md`, `c1-coder-instructions.md` | 0 findings |
| Every pilot primary-field disagreement adjudicated | 54 of 54 texts; every disagreeing primary field has a value (checked by the writing script) |

## Decisions for the orchestrator or the owner

- Run the re-pilot (12 coder sessions, about 105k input and 36k output tokens per pass, characters / 4) before the full
  coding; dispatch from the two manifests above; then `node tools/flood-data/c1-agreement.mjs --a pilot2-pass1 --b pilot2-pass2`.
- The reading adopted for `support`: an unsourced statement of what happened in the student's own run derives to
  `cites-own-run` (pass B's reading; C0b had ruled the same for 22390). `names_source` keeps the stricter subset. How D1
  turns these into the owner's evidence tiers is D1's proposal to make (C1-pilot.md section 4.1 sketches one).
- `docs/completion/015-C1-harness.md` still describes the 18-field record and 35 smoke checks; it was not in this unit's
  edit list. This note and C1-pilot.md supersede it on those two points.

## Not verified

- No coder has applied C1-pilot-2. Whether the new procedure reaches kappa 0.6 is exactly what the re-pilot measures.
- The cause classification and the 67 adjudicated values are one reader's and were not reviewed by a second.
- The 289 pilot records of each pass no longer validate under the new schema (expected: they lack the new fields);
  rerunning the pilot agreement now counts them all invalid. The pilot's figures are kept in `C1-pilot.md` section 2.
- The adjudication lines apply to the full pass 1's records of the same text keys; if pass 1 codes one of those texts
  with a status that forbids the set value, the merge rejects the line (exit 1) and it must be decided again.
- The longer coder instructions (about 11k characters, from about 8k) were not tried in a coder session.
- The re-pilot's one batch per question per pass means both passes see the same 20 or 40 texts together (in different
  orders); the first pilot had two groupings per question.
