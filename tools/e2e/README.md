# Browser tests (Playwright): how they run, and how to write a fast spec

Specs live in `apps/activity/e2e/*.spec.ts` and import `test` and `expect` from
`tools/e2e/fixtures.ts`, never from `@playwright/test` (the fixture installs the network
guard: any request outside localhost and Google Fonts fails the test). Measurements behind
everything here: `docs/completion/E2E-SPEED-2026-12-05.md`.

Google Fonts are answered from a local copy (`~/Library/Caches/hazbot-e2e-fonts`, or `HAZBOT_FONT_CACHE`),
filled the first time each font is fetched, so specs draw the same text offline or on a slow network.
With no copy and no network a font request is aborted within 5 s and the page uses a system font.
Added 2026-12-06 after a spec sat for 20 minutes on airplane wifi (`tools/e2e/network-guard.ts`).

## Running

One browser run at a time on the machine. Use the runner, which holds a machine-wide lock:

```sh
tools/e2e/run-queue.sh <label> <spec> [<spec>...]      # spec = file name without .spec.ts
# results: /tmp/hazbot-e2e/e2e-<label>-summary.txt (ends in DONE) and log-<label>-<spec>.txt
# now:     /tmp/hazbot-e2e/e2e-<label>-status.txt (why it waits: load above 20, another Playwright
#          run, or the lock held; rewritten about once a minute; then "running <spec>", then DONE)
```

Each worktree calls its own copy (`<worktree>/tools/e2e/run-queue.sh`); the lock
(`HAZBOT_E2E_LOCK`, default `/tmp/hazbot-e2e.lock`) must be the same for every runner on the
machine. The runner also waits while any other `playwright test` is running, so it is safe
beside older runners that use a different lock. Give each worktree its own `PORT`.

Warm server (optional; saves the dev server's start-up on each spec, a few seconds):

```sh
tools/e2e/warm-server.sh start 5320
WARM=1 PORT=5320 tools/e2e/run-queue.sh <label> <spec>...
tools/e2e/warm-server.sh stop 5320
```

A plain `npx playwright test e2e/<spec>.spec.ts` (from `apps/activity`) still starts its
own fresh server, as before.

## The browser: native, and the GPU by default

- **Native architecture.** On Apple silicon the fixture starts Chrome through
  `tools/e2e/chrome-native.sh` (`arch -arm64`). Without it, Chrome started from a shell that
  runs under Rosetta (agent shells on the owner's machine do) is the x86_64 build, translated,
  and a flood page takes about 95 s to load instead of 2 to 8 s. `HAZBOT_NATIVE=0` turns this off.
- **Renderer.** Default: the GPU (ANGLE on Metal) on Apple silicon, software (SwiftShader)
  elsewhere, so the suite still runs on Linux or an Intel Mac. `HAZBOT_RENDERER=software|gpu`
  forces one for every spec; `HAZBOT_GL="<chrome flags>"` overrides everything.
- **A spec that compares exact pixels or colours** keeps software rendering, with
  `test.use(SOFTWARE_RENDERING);` (exported by the fixture) and a comment saying why. Use it
  only when the spec's result was shown to differ between renderers (run it both ways:
  `HAZBOT_RENDERER=software` and the default). The list of such specs and the reasons is in
  the completion note above.

## Writing a fast spec

1. **A page load is cheap now (seconds); the time goes into what the test does.** Model runs
   to their natural end, Hazbot's animations, and polls dominate. Wait for a condition
   (`expect.poll`, `waitForFunction`), not a fixed `waitForTimeout`, and poll at 250 to
   1000 ms, not by reading the whole record in a tight loop.
2. **Share one loaded page across tests only when every one of these holds** (as
   `flood-actions.spec.ts` does for its eight A3P4 tests: `beforeAll` opens a context with its
   own network guard, `afterAll` asserts the guard and closes it):
   - the tests use the same URL and flags;
   - none asserts something about the load itself (page errors during load, a first-load
     opening or tour, a fresh profile, restore after reload);
   - none depends on an empty record, a fresh engine, or empty IndexedDB / localStorage, or
     each leaves the page exactly as it found it and says so;
   - the guard still covers every test (assert it in `afterAll`), titles stay as they are, and
     the file still runs alone.
   When in doubt, load fresh: correctness beats speed, and a load costs seconds.
3. **Never let a shared page hide a failure.** Each test keeps its own assertions; do not merge
   tests. After restructuring, break one expectation in the file's last test and check that
   only that test fails.
4. **Press only what a student would.** Hazbot and the family never operate a simulation.
