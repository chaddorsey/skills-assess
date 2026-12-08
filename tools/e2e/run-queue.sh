#!/bin/bash
# Runs Playwright specs one at a time, each alone, holding a machine-wide lock so
# that only one browser run happens on this machine at once (browser timings
# and pixel checks are not reliable under a second run). See tools/e2e/README.md.
#
# Usage:  tools/e2e/run-queue.sh <label> <spec> [<spec>...]
#   <spec> is a file name under apps/activity/e2e without ".spec.ts".
#   Run it from any directory; it runs the specs of the worktree it lives in.
#
# Writes to $HAZBOT_E2E_OUT (default /tmp/hazbot-e2e):
#   e2e-<label>-summary.txt   one line per spec (exit code, duration, commit, counts), then DONE
#   e2e-<label>-status.txt    (plan 019 unit G2b) what the queue is doing now, rewritten: while it waits, why
#                             (the load average above 20, another Playwright run, or the lock held by another
#                             runner), when it started waiting and for which spec, written when the wait starts and
#                             about once a minute after; then "running <spec>", then "DONE". The lock is unchanged.
#   log-<label>-<spec>.txt    Playwright's list output for that spec
#   out-<label>-<spec>/       Playwright's output directory (attachments)
#
# Environment (all optional):
#   HAZBOT_E2E_LOCK   lock directory (default /tmp/hazbot-e2e.lock); every runner on
#                     the machine must use the same one
#   PORT              dev-server port (default 5302); give each worktree its own
#   WARM=1            use the warm server on PORT (tools/e2e/warm-server.sh start PORT);
#                     sets HAZBOT_REUSE_SERVER=1. Without a server on PORT, Playwright
#                     starts a fresh one as usual
#   WORKERS           Playwright workers (default 1)
#   EXTRA             further Playwright flags, e.g. "--grep=pass"
#   GROUP=1           run all the listed specs in ONE Playwright invocation (one summary
#                     line named "group:<spec>+<spec>..."), e.g. with WORKERS=2 to run
#                     files in parallel. Playwright runs one file's tests in one worker,
#                     so workers only help across files.
#   HAZBOT_RENDERER, HAZBOT_GL, HAZBOT_NATIVE   passed through (tools/e2e/fixtures.ts)
set -u
REPO=$(cd "$(dirname "$0")/../.." && pwd)
OUTDIR=${HAZBOT_E2E_OUT:-/tmp/hazbot-e2e}
LOCK=${HAZBOT_E2E_LOCK:-/tmp/hazbot-e2e.lock}
PORT=${PORT:-5302}
mkdir -p "$OUTDIR"
LABEL=$1; shift
OUT=$OUTDIR/e2e-$LABEL-summary.txt; : > "$OUT"
cd "$REPO/apps/activity" || { echo "DONE no apps/activity in $REPO" >> "$OUT"; exit 1; }
[ "${WARM:-0}" = "1" ] && export HAZBOT_REUSE_SERVER=1
load(){ sysctl -n vm.loadavg 2>/dev/null | awk '{print $2}' || echo 0; }
STATUS=$OUTDIR/e2e-$LABEL-status.txt
status(){ echo "$(date +%Y-%m-%dT%H:%M:%S) $*" > "$STATUS"; }
if [ "${GROUP:-0}" = "1" ]; then
  NAME="group:$(IFS=+; echo "$*")"; FILES=(); for s in "$@"; do FILES+=("e2e/$s.spec.ts"); done
  set -- "$NAME"
fi
for spec in "$@"; do
  waited=0; ok=0; SINCE=$(date +%H:%M:%S)
  while [ $waited -lt 14400 ]; do
    L=$(load); others=$(pgrep -f "node .*bin/playwright test" | wc -l | tr -d ' ')
    if [ "$others" = "0" ] && awk "BEGIN{exit !($L<=20)}"; then
      # Atomic: two queues cannot both take a free slot.
      if mkdir "$LOCK" 2>/dev/null; then echo $$ > "$LOCK/pid"; ok=1; break; fi
      # A lock whose runner is gone is stale.
      LP=$(cat "$LOCK/pid" 2>/dev/null); if [ -n "$LP" ] && ! kill -0 "$LP" 2>/dev/null; then rm -rf "$LOCK"; fi
      WHY="the lock $LOCK is held by pid ${LP:-unknown}"
    elif [ "$others" != "0" ]; then WHY="another Playwright run is in progress ($others process(es))"
    else WHY="the 1-minute load average is $L (above 20)"
    fi
    # Plan 019, unit G2b: why the queue waits, when the wait starts and about once a minute after (the loop looks
    # every 4 s, so every 15th look).
    [ $((waited % 60)) -eq 0 ] && status "waiting to run $spec since $SINCE (${waited}s): $WHY"
    sleep 4; waited=$((waited+4))
  done
  if [ $ok = 0 ]; then echo "$spec NOT RUN: waited 4 h (load $(load))" >> "$OUT"; status "gave up on $spec after 4 h: $WHY"; continue; fi
  status "running $spec (waited ${waited}s)"
  L0=$(load); T0=$(date +%s); START=$(date +%H:%M)
  if [ "${GROUP:-0}" = "1" ]; then TARGETS=("${FILES[@]}"); TAG=group; else TARGETS=("e2e/$spec.spec.ts"); TAG=$spec; fi
  # shellcheck disable=SC2086
  HAZBOT_PORT=$PORT npx playwright test "${TARGETS[@]}" --workers="${WORKERS:-1}" ${EXTRA:-} --output="$OUTDIR/out-$LABEL-$TAG" > "$OUTDIR/log-$LABEL-$TAG.txt" 2>&1; RC=$?
  rm -rf "$LOCK"
  echo "$spec exit=$RC start=$START waited=${waited}s dur=$(( $(date +%s)-T0 ))s commit=$(git rev-parse --short HEAD) renderer=${HAZBOT_RENDERER:-default} warm=${WARM:-0} workers=${WORKERS:-1} load=$L0 -> $(load) :: $(grep -E '^\s+[0-9]+ (passed|failed|skipped|flaky|did not run)' "$OUTDIR/log-$LABEL-$TAG.txt" | tr '\n' ';')" >> "$OUT"
  # Give another waiting queue its turn before this one takes the lock again
  # (waiting queues look every 4 s).
  [ "$spec" != "${*: -1}" ] && sleep 6
done
echo "DONE" >> "$OUT"
status "DONE"
