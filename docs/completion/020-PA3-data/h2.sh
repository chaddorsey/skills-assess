#!/bin/bash
# usage: h2.sh <rootname>
cd /Users/chaddorsey/.hazbot-worktrees/pa3/apps/activity
HAZBOT_E2_PRODUCT=1 HAZBOT_E2_FIXES=all,D8-strict HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood/analysis/$1-root npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/e2-offline.test.ts > /private/tmp/claude-502/s/672915827898/scratchpad/pa3/h2-$1.log 2>&1
grep -E "Tests " /private/tmp/claude-502/s/672915827898/scratchpad/pa3/h2-$1.log
shasum /Users/chaddorsey/hazbot-data/flood/analysis/$1-out/all+D8-strict+product/e2-aggregates.json
