#!/usr/bin/env bash
# Usage: tools/flood-data/run.sh <file.sql> [out.csv]
# Runs cohort.sql + <file.sql> through cc-data against the flood data root.
# Aggregate output (a0-*) may go to stdout. Anything holding student ids must be
# redirected to a file under /Users/chaddorsey/hazbot-data/flood/analysis/ (arg 2).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
export CC_DATA_ROOT=/Users/chaddorsey/hazbot-data/flood
root="$CC_DATA_ROOT"
f="$1"; out="${2:-}"
sql="$( (cat "$here/cohort.sql"; cat "$here/events-cte.sql"; echo; cat "$f") | grep -v "^[[:space:]]*--" )"   # cc-data reads a leading "--" as a flag, so full-line comments are stripped
if [ -n "$out" ]; then
  case "$out" in "$root"/analysis/*) ;; *) echo "refusing: output must be under $root/analysis/" >&2; exit 2;; esac
fi
run() { cc-data query --dataset l=learn.concord.org/flood-2517-completers \
  --dataset a=learn.concord.org/flood-2517-completers-answers \
  --allow-dir "$root" --format csv "$sql" 2> >(grep -v '^dataset:' >&2); }
if [ -n "$out" ]; then run > "$out"; else run; fi
