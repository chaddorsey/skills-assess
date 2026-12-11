# The one place for review and testing: the main checkout

**Decided by the owner, 2026-12-10, verbatim:** "We want one place for all of this, since we'll ultimately be putting
this up in a central online place for review and testing -- go with what you think makes sense for that."

**What that means here.** The main checkout, `/Users/chaddorsey/Dropbox/dev/hazbot` on branch `main`, is the one place
that serves every simulation with everything merged. It is what a central online copy will be built from. Session
worktrees (`~/.hazbot-worktrees/*`) are for building; their own dev servers are for the session's checks only.

## The review server

- Runs from the main checkout: `cd apps/activity && env -u VITE_HAZBOT_DEFAULTS npx vite --port 5400 --strictPort`.
  `http://localhost:5400` then serves whatever is on `main`, with the default settings on.
- A merge into `main` reloads it. So merge only what has passed its gates.

## What a merge does NOT bring (git-ignored)

Run `node scripts/review-checkout.mjs` in the checkout. It lists each piece, says which are missing or stale, and how
to make each one. It changes nothing and uses no network. The pieces:

| Piece | Where | How it gets there |
|---|---|---|
| A built bundle per simulation | `apps/activity/public/sim/<key>/` | `node scripts/build-sim.mjs <key>` after `npm run upstream:sync -- <key>` (network), or copy the folder from a worktree built from the same `upstream.lock.json` entry |
| The Lab bundle's shell | the same folder, `lab/` | The bundle carries a copy of `apps/activity/src/sims/lab/shell/`. The check reports it stale when the source has moved on; rebuild the bundle then |
| Evolution Readiness build tools | `tools/populations-build/node_modules/` | `npm ci` in that folder (network; pinned by its lockfile) |

**Module pictures are no longer in this list** (plan 019, unit AM1, 2026-12-11; named edit). The pictures the resource
cards and the "About this model" notes show are committed under `apps/activity/public/resource-media/`, each with its
source in that folder's `SOURCES.md`, so a merge brings them. Was the row "Module pictures | `apps/activity/public/
resource-media/` | `node scripts/copy-resource-media.mjs` (from `~/hazbot-data`)". That script now only checks the held
originals (`docs/completion/019-AM1.md`).

**Checks that skip themselves without these pieces.** `node scripts/skipped-checks.mjs` lists every test that skips
itself (or, for `scripts/er-art.test.mjs`, fails) when an ignored piece or an opt-in variable is absent, and says which
run in this checkout; `--root <checkout>` reports another one. In the main checkout every path-gated check should say
`runs`; only the opt-in research-data harnesses say `SKIPS`. The audit behind it: `docs/completion/SK1-skipped-checks.md`.

**Whoever merges a change that needs a new or rebuilt ignored piece also brings that piece to the main checkout**, and
runs the check there. A copied bundle goes stale when its simulation's patches or shell change, so rebuild or re-copy
after such a merge.

## Before it goes online (not decided, not built)

- The production build now KEEPS the module pictures (plan 019, unit AM1, 2026-12-11; named edit): the plugin
  "no-resource-media-in-build" is removed from `apps/activity/vite.config.ts`, under the owner's clearing of the
  module's pictures for product use (2026-12-08) and the owner's "they need images" (2026-12-11). Was: "The production
  build drops the module pictures ... Whether the online copy ships them is the owner's call."
- The debug handle, the inspector, the researcher dashboard and `drafts=1` are all reachable in a dev server. An online
  copy needs a decision on which of them reviewers may reach.
- Student records live in the browser (localStorage). An online copy keeps that unless a store is added.
