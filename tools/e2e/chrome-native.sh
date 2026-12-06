#!/bin/sh
# Starts system Google Chrome as the Mac's own architecture (arm64 on Apple
# silicon). tools/e2e/fixtures.ts points Playwright here on Apple silicon.
#
# Why: Chrome is a universal binary, and macOS starts a universal binary in the
# architecture of the process that asked for it. A shell running under Rosetta
# (as agent shells on this machine do: `sysctl -n sysctl.proc_translated` prints
# 1) makes every child, Playwright's Chrome included, the x86_64 build, translated.
# Measured 2026-12-05 (docs/completion/E2E-SPEED-2026-12-05.md): a flood page's
# data was ready after 95 s translated and after 7.6 s native.
#
# `exec` keeps the process id and the pipes Playwright talks to Chrome over.
exec /usr/bin/arch -arm64 "${HAZBOT_CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}" "$@"
