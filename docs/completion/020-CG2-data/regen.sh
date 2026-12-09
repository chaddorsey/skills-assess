#!/bin/bash
# Regenerate every table, sheet, schema and fixture from the authored stores (unit CG2).
set -e
cd /Users/chaddorsey/.hazbot-worktrees/cg2
node scripts/reporting-claim-kinds-table.mjs >/dev/null
node scripts/pedagogy-review-read.mjs --module flood >/dev/null
node scripts/pedagogy-statements-table.mjs --module flood >/dev/null
node scripts/pedagogy-statement-nodes-table.mjs --module flood >/dev/null
for s in ct-evidence claims reveal claims-map-table claims-paths-table affordances triads triads-table claim-gaps dependencies; do node scripts/pedagogy-$s.mjs >/dev/null; done
node tools/flood-data/rubrics/build.mjs >/dev/null
if [ "$1" = "fixtures" ]; then (cd apps/activity && HAZBOT_WRITE_SCHEMA=1 HAZBOT_WRITE_FIXTURES=1 npx vitest run --maxWorkers=3 >/dev/null 2>&1 || true); fi
echo regen done
