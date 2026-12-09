#!/bin/bash
# Decomposition run (unit CG2): base authored stores + a subset of the CG2 edits, regenerate, H2 into <root>, restore HEAD.
set -e
W=/Users/chaddorsey/.hazbot-worktrees/cg2; S=/private/tmp/claude-502/s/672915827898/scratchpad/cg2
ROOT=$1; shift
cd $W
git checkout eb7be50 -- docs/pedagogy/store/authored/claim-kinds.json docs/pedagogy/store/authored/claims-flood.json docs/pedagogy/store/authored/reveal-flood.json docs/pedagogy/store/authored/triads-flood.json docs/pedagogy/store/authored/gaps-flood.json
IDS=$(printf '%s\n' "$@" | grep '^ST-' | tr '\n' ' ')
if [ -n "$IDS" ]; then python3 $S/edit_claims.py $IDS >/dev/null; fi
if [ $# -gt 0 ]; then python3 $S/edit_rest.py "$@" >/dev/null; fi
$S/regen.sh >/dev/null
(cd apps/activity && HAZBOT_E2_PRODUCT=1 HAZBOT_E2_FIXES=all,D8-strict HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood/analysis/$ROOT npx vitest run --maxWorkers=3 --testTimeout=600000 src/sims/flooding-model/data-replay/e2-offline.test.ts 2>&1 | grep -E 'Tests ')
shasum /Users/chaddorsey/hazbot-data/flood/analysis/${ROOT%-root}-out/all+D8-strict+product/e2-aggregates.json
git checkout HEAD -- .
git status --short | head -3
