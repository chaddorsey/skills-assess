#!/usr/bin/env bash
# Plan 020, unit RS4: H2 with the five claims added to the E2 harness's CLAIM_SEEN one at a time (cumulative), each run
# into its own root /Users/chaddorsey/hazbot-data/flood/analysis/rs4d<n>-root (laid out as pa3-root: symlinks b1-out,
# c3-out, codes, records; e3-out -> rs4d<n>-out). Aggregate diffs between consecutive steps land here, by jdiff.py.
# Run from the repo root. Leaves the table with all five (the committed table).
set -euo pipefail
R=$(pwd); HERE=docs/completion/020-RS4-data; D=/Users/chaddorsey/hazbot-data/flood/analysis
AGG='all+D8-strict+product/e2-aggregates.json'
mk(){ mkdir -p $D/$1-root/analysis $D/$1-out; for x in b1-out c3-out codes records; do ln -sfn $D/$x $D/$1-root/analysis/$x; done; ln -sfn $D/$1-out $D/$1-root/analysis/e3-out; }
STEPS=("" "ST-F-033" "ST-F-033 ST-F-017" "ST-F-033 ST-F-017 ST-F-016" "ST-F-033 ST-F-017 ST-F-016 ST-F-013" "ST-F-033 ST-F-017 ST-F-016 ST-F-013 ST-F-012")
: > $HERE/h2-steps.txt
for n in 0 1 2 3 4 5; do
  python3 $HERE/set_table.py "$R" ${STEPS[$n]} >/dev/null
  mk rs4d$n
  (cd apps/activity && HAZBOT_E2_PRODUCT=1 HAZBOT_E2_FIXES=all,D8-strict HAZBOT_FLOOD_DATA=$D/rs4d$n-root npx vitest run --maxWorkers=3 --testTimeout=600000 src/sims/flooding-model/data-replay/e2-offline.test.ts >/dev/null)
  echo "d$n | ${STEPS[$n]:-(none)} | $(shasum $D/rs4d$n-out/$AGG | cut -c1-40)" | tee -a $HERE/h2-steps.txt
  if [ $n -gt 0 ]; then python3 $HERE/jdiff.py $D/rs4d$((n-1))-out/$AGG $D/rs4d$n-out/$AGG > $HERE/h2-diff-step$n.txt 2>&1 || true; fi
done
python3 $HERE/jdiff.py $D/rs4d0-out/$AGG $D/rs4d5-out/$AGG > $HERE/h2-diff-pin-to-rs4.txt 2>&1 || true
