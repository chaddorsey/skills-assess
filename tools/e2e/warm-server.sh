#!/bin/bash
# One persistent Vite dev server for this worktree's browser tests, so each spec
# run skips the server's start-up. See tools/e2e/README.md.
#
# Usage:  tools/e2e/warm-server.sh start|stop|status [PORT]   (PORT default 5302)
# Then:   WARM=1 PORT=<PORT> tools/e2e/run-queue.sh <label> <spec>...
#
# Give each worktree its own port. The pid file lives in apps/activity/.e2e-warm-<PORT>.pid
# (ignored by git). A plain `npx playwright test` is unaffected: without
# HAZBOT_REUSE_SERVER=1 Playwright starts its own server, and fails at once if
# the port is taken, so pick a warm port other than the one plain runs use.
set -u
REPO=$(cd "$(dirname "$0")/../.." && pwd)
CMD=${1:-status}
PORT=${2:-5302}
APP=$REPO/apps/activity
PIDFILE=$APP/.e2e-warm-$PORT.pid
LOG=$APP/.e2e-warm-$PORT.log
running(){ [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; }
case $CMD in
  start)
    if running; then echo "warm server already running on $PORT (pid $(cat "$PIDFILE"))"; exit 0; fi
    if curl -s -o /dev/null "http://localhost:$PORT/"; then echo "port $PORT is in use by another process; choose another" >&2; exit 1; fi
    # Plan 018, unit DF1: the defaults profile OFF, as in playwright.config.ts.
    cd "$APP" && VITE_HAZBOT_DEFAULTS=off nohup npx vite --port "$PORT" --strictPort > "$LOG" 2>&1 &
    echo $! > "$PIDFILE"
    for _ in $(seq 1 60); do curl -s -o /dev/null "http://localhost:$PORT/" && { echo "warm server on $PORT (pid $(cat "$PIDFILE"))"; exit 0; }; sleep 1; done
    echo "warm server did not answer on $PORT within 60 s; see $LOG" >&2; exit 1 ;;
  stop)
    if running; then
      PID=$(cat "$PIDFILE")
      # npx starts vite as a child: stop the children, then the parent.
      pkill -P "$PID" 2>/dev/null; kill "$PID" 2>/dev/null
      echo "stopped warm server on $PORT (pid $PID)"
    else
      echo "no warm server recorded on $PORT"
    fi
    rm -f "$PIDFILE" ;;
  status)
    if running; then echo "running on $PORT (pid $(cat "$PIDFILE"))"; else echo "not running on $PORT"; fi ;;
  *) echo "usage: $0 start|stop|status [PORT]" >&2; exit 2 ;;
esac
