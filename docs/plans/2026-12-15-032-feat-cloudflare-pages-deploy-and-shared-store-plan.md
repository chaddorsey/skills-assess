# Plan 032: hazbot on Cloudflare Pages, with a persistent shared store (D1 + R2)

Written 2026-12-15 by the orchestrating session. This doc governs unit CF. Branch `cf-deploy` (worktree
`/Users/chaddorsey/.hazbot-worktrees/cf-deploy`), cut from the integration branch `ux031`.

## The owner's words (chat, 2026-12-15, verbatim)

> We're getting close to putting this up on the web for folks to test.

> We'll be using a Cloudflare host, yes. Can you look at the codebase for /Users/chaddorsey/Dropbox/dev/codap-spirit-animal and see where and how that's deployed? We want to use a standalone page or pages similar to those for these simulations, but will need a persistent backend store as well.

> 1) D1 plus R2; 2) Yes, start the port -- in this case, we want to be able to update from GitHub pushes to a deploy branch; 3) skills-assess is the project On the web, we want to have various pages, ideally at skill-assess.pages.dev/alpha/[flood/wildfire/evolution/connectedbio/sims] where the sims page will have thumbnails to all and the others will have a landing page for each individual sim.

## Facts established (2026-12-15)

- `codap-spirit-animal` deploys as a Cloudflare Pages DIRECT UPLOAD project (`meet-dot`), by hand
  (`npx wrangler pages deploy dist --project-name=meet-dot --branch=main`, run from `web/` so `web/functions/` is picked
  up), with one Pages Function (a CODAP proxy) and NO storage. Its `docs/DEPLOY.md` records that a push deploys nothing.
- hazbot's activity app (`apps/activity`) builds three pages (index.html, dashboard.html, summary.html;
  `vite.config.ts` rollup inputs). `apps/activity/public` is about 114 MB in about 700 files, none over 20 MB.
- The simulation bundles under `apps/activity/public/sim/` are GIT-IGNORED (about 92 MB) and Evolution Readiness's is
  built only in the main checkout from an `upstream/` clone. So a Cloudflare build from the source branch CANNOT
  produce the site: whatever branch Cloudflare reads must already hold the built output, or a different mechanism
  must upload it.
- The shared user store (plan 029 DU2) is `apps/activity/src/users/server/api.ts` (516 lines, Node only, mounted on the
  vite dev server by `users/server/plugin.ts`), files under `~/hazbot-data/demo-users/`. Routes under `/api/users`
  (`users/api-shape.ts`); the client is `users/shared.ts`; `users/choose.ts` probes `GET /api/users` and falls back to
  the browser when there is no API. Appends are accepted only when the entry's seq is the stored last + 1 (else 409);
  a byte-identical resend is 200 `already: true`. Body caps: entry 512 KB, content piece 16 MB, mark 2 MB.
- Users are on only with `users=1` or `user=<id>` in the address; in no defaults profile. Ids are not secret.

## Decisions (the owner's)

- Store: D1 for records and small state; R2 for content pieces (pictures, end states, replays).
- Deploys update from GitHub pushes to a deploy branch (not hand upload).
- Pages at `/alpha/flood`, `/alpha/wildfire`, `/alpha/evolution`, `/alpha/connectedbio`, `/alpha/sims`. `sims` shows
  thumbnails linking to all; each of the others is a landing page for one simulation.
- OPEN (asked of the owner): the project name. The owner wrote both "skills-assess" (the project) and
  "skill-assess.pages.dev" (the address). Until answered, the name is ONE constant/config value, set to
  `skills-assess`, and nothing depends on its spelling.

## Unit CF: what to build (no deploy, no push, no Cloudflare account action)

- CF1. The API as a Pages Function at the same `/api/users` routes, same request/response shapes and status codes as
  `users/server/api.ts`, so the page code is unchanged. D1 schema (migrations) for users' state, marks, places, record
  entries (primary key user+sim+seq, so the seq rule is enforced by the database), backups/resets (DU-D9); R2 for
  content pieces and for any value too large for a D1 row (D1's row limit against the 2 MB mark cap: check the current
  limit in Cloudflare's docs and decide; record the decision). Keep every input check the Node server makes. The Node
  dev-server API stays as it is for local work.
- CF2. Tests: the existing `users/server/api.test.ts` behaviours run against the new implementation locally (wrangler's
  local emulation / miniflare, no network, no account). Shared logic is factored rather than copied where practical.
- CF3. The deploy-from-a-branch mechanism, given the git-ignored bundles. Evaluate and build ONE, recording the
  rejected options and why: (a) a `deploy` branch holding the BUILT site + functions + wrangler config, produced by a
  local script, with Cloudflare's git integration set to no build command; (b) a GitHub Action that builds/uploads
  with wrangler (needs the bundles from somewhere and an API token secret); (c) committing the bundles to the source.
  The script must never push (the owner pushes); it must stage by explicit path; it must say what it would commit.
- CF4. The `/alpha/...` pages: `sims` (thumbnails from pictures already in the repo) and one landing page per
  simulation, linking to that simulation's entry page(s) with `defaults=on` and users on. All wording on these pages is
  DRAFT for the owner (list it); Connected Bio is on hold in the app, so its landing page says only what is true.
  `/` and `/alpha` redirect sensibly (`_redirects`).
- CF5. `docs/DEPLOY-CLOUDFLARE.md`: the exact steps the OWNER runs once (create the Pages project, connect the repo
  and deploy branch, create the D1 database and R2 bucket, bind them, apply migrations) and per deploy, plus the
  verification curls. Written to survive a context clear.

Boundaries: no push, no `wrangler login`, no account or resource creation, no deploy, no spending, no secrets printed,
no downloads beyond `npm ci`/`npm install` of wrangler and its local emulator as dev dependencies. No student-facing
wording approved by the build. Stage by explicit path. Gates: tsc for the five packages and vitest (contracts,
reporting `--testTimeout=60000`, sim-host, stage, activity `--testTimeout=30000`) stay green; the new API's tests pass.
Completion note: `docs/completion/032-CF.md` on the branch.

## Answers (the owner, chat, 2026-12-15, verbatim)

> skills-assess is correct. I've created a Github repo at https://github.com/chaddorsey/skills-assess.git

So: the Pages project is `skills-assess` (address `skills-assess.pages.dev`); the GitHub repo exists and is set as the
remote `origin` of this repo (added by the orchestrator 2026-12-15; NOTHING has been pushed; pushing is the owner's).
Not yet known: whether that repo is public or private, and whether the SOURCE branches are to be pushed there or only
the deploy branch.

**The owner (chat, 2026-12-15, verbatim):** "This repo is public, and we can push the source branches there. Cloudflare
and any other secrets should be gitignored." Done on `main` the same day: `.gitignore` now ignores `.env*`, `.dev.vars*`,
`.wrangler/`, `*.pem`, `*.key`, `.npmrc`. Checked before any push: no tracked file and no file ever added in history
has a secret-file name; a search of the tree and of every commit's diff for common key patterns (Anthropic, GitHub,
AWS, Google, Slack keys; private-key blocks) found nothing. The pack is 461 MiB with no blob over 50 MB. Every commit's
author address is the owner's personal address, which a public push exposes. Nothing has been pushed.

## State after unit CF (2026-12-15)

Unit CF is merged into `ux031` (merge `2dbf6222`); on the merged tree tsc is clean for the five packages and activity
vitest is 469 files, 6,192 passed and 1 failed in the full run (`src/users/shared.test.ts`, "the unsent tail survives a
reload"), which passed alone (11 of 11) and is treated as a load failure while another agent's tests ran. `main` and
`ux031` were pushed to `origin` earlier the same day (before units K and CF merged; `main` first merged the GitHub
repo's initial LICENSE commit, no force push). Chosen mechanism: an orphan `deploy` branch of the built site made by
`node scripts/build-deploy.mjs --commit` (never pushes), Cloudflare git integration with no build command, output
`dist`, bindings `DB` (D1 `skills-assess`) and `PIECES` (R2 `skills-assess-pieces`) set in the dashboard. Owner steps:
`docs/DEPLOY-CLOUDFLARE.md` on `ux031`; completion note and open questions CF-Q1..Q5: `docs/completion/032-CF.md`.
NOTHING is verified on Cloudflare itself. No `deploy` branch exists yet.

**Pushed (2026-12-15, on the owner's "5) Yes"):** `deploy` (`62f39859`, built from `ux031` at `7c4f181d`), `ux031` and
`main` are on `origin`. No Pages project, database or bucket exists yet; those are the owner's one-time steps.

## Live (2026-12-15)

`https://skills-assess.pages.dev` is deployed and verified. What happened, in order:

- The owner enabled R2 and asked the orchestrator to run the terminal steps. Created with Wrangler (already logged in
  on this machine): D1 `skills-assess` (region ENAM) and R2 `skills-assess-pieces`; the database id is in
  `apps/activity/wrangler.remote.toml` in the `ux031` worktree (git-ignored, checked with `git check-ignore`);
  migration `0001_users.sql` applied remotely (tables `users`, `entries`, `marks`, `pieces` confirmed by query).
- The owner created the Pages project (Connect to Git, production branch `deploy`, no build command, output `dist`)
  and added the bindings `DB` and `PIECES`.
- The FIRST build (`62f39859`) uploaded the assets and then failed at "Failed to publish your Function ... Uncaught
  TypeError: Object.defineProperty called on non-object ... in __name ... <static_initializer>", after warnings that
  `node:stream` and `node:events` were not found. Cause: Cloudflare re-bundles `dist/_worker.js` with its own Wrangler
  (3.114.17); our bundle, built by Wrangler 4 for compatibility date 2026-12-01, carried Node polyfills importing
  `node:*` and class static blocks. Fix (`ux031` commit `73499420`, `scripts/build-deploy.mjs`): the Function is built
  with `--compatibility-date 2024-09-01` (no polyfills; our code uses no Node API) and passed through esbuild with
  target es2021 (no static blocks); the script fails if either reappears.
- The second build (`deploy` `23fef4b2`) published. Verified against the live site: `/` 302 to `/alpha/sims/`; the five
  `/alpha/...` pages, `/?sim=flooding-model` and `/sim/flooding-model/` 200; `GET /api/users` answers; and for the
  throwaway user `check-deploy-store-11`: create 201, a content piece written to R2 and read back, reset 200
  (`{"backup":1}`). So both bindings work.
- NOT checked on the live site: a real browser session saving a long record (D1 rows-read growth), a large replay
  piece against the free CPU limit, whether Preview branches is set to None.

## The owner's first reports on the live site (2026-12-15)

Fixed and deployed (all on `ux031`, live in `deploy` `9d39a013`, built from `ux031` `9abb30b1`):
- "I don't see Hazbot on the deployed flood page." Cause: Vite inlines small pictures as `data:` addresses and the
  stage's loaders added a cache-bust query to them. Fix: `packages/stage/src/character.ts` and `family-character.ts`
  leave `data:` and `blob:` addresses alone.
- "A change was refused; it is kept in this browser. (not an item name)" on saving a run. Cause: the store's item-name
  rule refused `#` (`<item>#peak`, `<item>#moment:<step>`). Fix: `apps/activity/src/users/server/rules.ts`
  (`d1c3d198`). Verified live: PUT and GET of `run:s-1:1#peak` answer 200.
- Landing pages and gallery to the owner's design (`apps/activity/public/alpha/`); ConnectedBio off the gallery; the
  "All simulations" links removed; the storyboard's Draw button is Annotate with its own icon (`9abb30b1`).

NOT reproduced (unit P; `docs/completion/032-P.md` on `ux031` at `49ae76e5`; no app code changed):
- "Hazbot shows up now but I don't see tour captions on flood." / "No captions with a fresh private browser" /
  "Hazbot moves and rings, just no captions". On a local production build with the same hashed assets as the live
  page, users on, a new user saw all three a1p7 captions at 1440x900, 1280x720, 1366x768, 1512x800 and 1280x560.
  Established: only three of the tour's stops have words (Maps, the time slider, Start;
  `curricula/geo-flood-678/context.ts` `FLOOD_FRAMING.tourCaptions.a1p7`); four stops ring with no words first, and the
  first caption came about 32 s into the tour; the tour stops at the student's first act; at 1152x620 and 1024x700 the
  placement rule drops the time slider's and Start's captions ("no free place"). There is no once-per-user rule for the
  tour (the orchestrator's earlier guess was wrong). Cause of the owner's report: not established.
- "the triad left before I could choose a card." The triad stayed for 75 s with the fixed store and with the old `#`
  refusal emulated. Established: pressing Start with nothing picked lowers the signs (by design); a reload does not
  bring the intro triad back; the users panel, when it opens by itself, covers most of one sign at 1440x900. Cause of
  the owner's report: not established.
- Deviation, recorded: the unit's runs ux031p3 to ux031p7 ran Playwright directly, not through
  `tools/e2e/run-queue.sh` (the queue's load gate had held ux031p2 for 25 minutes); the agent held the queue's lock
  for each run.
- Open for the owner (asked in chat, unanswered as of this note): window size and whether a control was touched during
  the tour's first half minute; whether every tour stop should have words or the wordless stops should go; whether the
  intro triad returns after a reload; whether the users panel may open over the family.
