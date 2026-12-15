# Deploying hazbot to Cloudflare Pages (`skills-assess`)

Written 2026-12-15 by plan 032, unit CF (`docs/plans/2026-12-15-032-feat-cloudflare-pages-deploy-and-shared-store-plan.md`
governs; what was built and why: `docs/completion/032-CF.md`). Nothing below has been run against Cloudflare: no
account, project, database or bucket existed when it was written, and no push or deploy has been made. Every step that
touches Cloudflare or GitHub is **the owner's**. Cloudflare's dashboard changes often; where a menu name below
differs from what you see, the setting it names is what matters.

## What is deployed, and how

- **Address:** `https://skills-assess.pages.dev` (project name `skills-assess`, the owner's, 2026-12-15).
- **Pages:** `/alpha/sims/` (thumbnails of all), `/alpha/flood/`, `/alpha/wildfire/`, `/alpha/evolution/`,
  `/alpha/connectedbio/` (one landing page each). `/` with no query and `/alpha` go to `/alpha/sims/`. The activity
  page is `/?sim=<key>&...`; the dashboard `/dashboard`, the summary `/summary`.
- **The shared user store:** `/api/users/...`, a Pages Function over **D1** (database `skills-assess`, binding `DB`)
  and **R2** (bucket `skills-assess-pieces`, binding `PIECES`). Users are on only with `users=1` or `user=<id>` in the
  address (the landing pages' Start links carry `users=1`).
- **The mechanism:** Cloudflare's git integration watches the branch **`deploy`** of the GitHub repo
  `chaddorsey/skills-assess`, with **no build command** and the build output directory **`dist`**. `deploy` holds the
  already built site; it is made on this machine by `node scripts/build-deploy.mjs`, because the simulation bundles
  (`apps/activity/public/sim/`) are git-ignored and cannot be built by Cloudflare. **A push of `deploy` is a deploy.**
  A push of any other branch deploys nothing (step 4 turns preview builds off).

## Secrets: none in git (the repo is public)

- No committed file holds an account id, API token, database id or any secret. `apps/activity/wrangler.toml` is for
  local work only and has a placeholder database id; it is **not** copied to `deploy`.
- The deployed bindings are set in the Pages dashboard (step 5), so `deploy` carries no ids. `build-deploy.mjs` scans
  the built output and stops if it finds this machine's home path, a `.env` / `.dev.vars` / key file, a wrangler
  config, or a token-shaped name.
- Ignored by git (`.gitignore`): `.env*` (except `.env.example`), `.dev.vars*`, `.wrangler/`, `*.pem`, `*.key`,
  `.npmrc`, `wrangler.remote.toml`, `.deploy-build/`.
- Local secrets, if ever needed, go in `apps/activity/.dev.vars`; production secrets in the Pages dashboard
  (Settings, Variables and Secrets). The store needs none today.
- Your remote D1 commands need the database id: keep it in **`apps/activity/wrangler.remote.toml`** (git-ignored, step 3).

## One time (the owner)

**Cost note before you start:** everything below fits Cloudflare's free allowances (numbers in
`docs/completion/032-CF.md`, "Cost"), but **R2 must be enabled with a checkout** (Storage and databases, R2, Overview:
Cloudflare's docs say "Complete the checkout flow to add an R2 subscription"). R2 bills usage above its free tier. That
is a spending decision; it is yours.

1. **Push the deploy branch's first build.** In the source checkout, on the branch you want to publish (it must hold
   plan 032's files, and the five bundles under `apps/activity/public/sim/` must be current: `node
   scripts/review-checkout.mjs`):
   ```
   node scripts/build-deploy.mjs            # builds; shows what a commit on `deploy` holds; commits nothing
   node scripts/build-deploy.mjs --commit   # builds again and commits on `deploy` (in .deploy-build/deploy)
   git push origin deploy                   # YOU push; the script never does
   ```
   `deploy` is an orphan branch (no shared history), so pushing it alone publishes only the built site. Whether you
   also push source branches is up to you (see "What the public repo shows").
2. **Log Wrangler in** (once per machine): `npx wrangler login` (opens a browser). Not needed if you do steps 3 and 6
   in the dashboard instead.
3. **Create the database and the bucket.**
   ```
   npx wrangler d1 create skills-assess
   npx wrangler r2 bucket create skills-assess-pieces
   ```
   (or the dashboard: Storage and databases, D1, Create; R2, Create bucket). `d1 create` prints a `database_id`.
   Make `apps/activity/wrangler.remote.toml` (git-ignored): a copy of `apps/activity/wrangler.toml` with the
   placeholder `database_id` replaced by that id. Do not put the id in `wrangler.toml`.
4. **Create the Pages project from the repo.** Dashboard: Workers and Pages, Create, Pages, Connect to Git
   (Import an existing Git repository); authorise Cloudflare's GitHub app for `chaddorsey/skills-assess`; then:
   - Project name: `skills-assess`
   - Production branch: `deploy`
   - Framework preset: None; **Build command: empty**; **Build output directory: `dist`**; Root directory: empty.
   - After creation: Settings, Builds, Branch control: Preview branches **None** (else every pushed source branch
     starts a build, which fails because source branches hold no `dist/`).
   The first build deploys the site. Until step 5, `GET /api/users` (the probe, which touches no storage) answers,
   but every user route answers 500 (no bindings yet); a tester's page would then report its saves as failing.
5. **Bind the store.** Settings, Bindings (Functions), for **Production**:
   - D1 database: variable name **`DB`**, database `skills-assess`
   - R2 bucket: variable name **`PIECES`**, bucket `skills-assess-pieces`
   Optional: Settings, Runtime, compatibility date `2026-12-01` (the date the Function was built and tested against).
6. **Make the tables** (once; and again only when a new file appears in `apps/activity/migrations/`):
   ```
   cd apps/activity
   npx wrangler d1 migrations apply skills-assess --remote --config wrangler.remote.toml
   ```
   (or paste `apps/activity/migrations/0001_users.sql` into the D1 console in the dashboard; then later migrations
   must also be pasted by hand, since the console does not record them).
7. **Redeploy** so the bindings take effect: Deployments, the latest, Retry deployment (or push a new `deploy`).
8. **Verify** (next section).

## Every deploy (the owner)

```
node scripts/review-checkout.mjs         # the five bundles present and current (the script checks this too)
node scripts/build-deploy.mjs --commit   # needs a clean source tree; --allow-dirty overrides (the commit says so)
git push origin deploy
```
Cloudflare builds nothing; it uploads `dist/` (about 120 MiB, about 740 files, measured 2026-12-15). A migration file
added since the last deploy: run step 6 BEFORE pushing.

## Verify (after every deploy)

```
B=https://skills-assess.pages.dev
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" $B/              # 302 .../alpha/sims/
curl -s -o /dev/null -w "%{http_code}\n" "$B/alpha/sims/"                 # 200
curl -s -o /dev/null -w "%{http_code}\n" "$B/?sim=flooding-model"         # 200 (the activity page, not a redirect)
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" $B/alpha          # 302 .../alpha/sims/
curl -s $B/api/users                                                       # {"api":"hazbot-demo-users","version":1}
curl -s -o /dev/null -w "%{http_code}\n" $B/sim/flooding-model/            # 200
```
The store, end to end (makes a throwaway user; ids are not secret):
```
U=check-deploy-store-11
curl -s -X PUT $B/api/users/$U -w " %{http_code}\n"                        # {"id":...,"made":true} 201 (200 if it exists)
curl -s -X PUT "$B/api/users/$U/content/flooding-model/run:s-1:1/picture" -d '"x"' -w " %{http_code}\n"   # {"ok":true} 200 (R2)
curl -s "$B/api/users/$U/content/flooding-model/run:s-1:1/picture"         # "x"
curl -s -X POST $B/api/users/$U/reset -w " %{http_code}\n"                 # {"backup":n} 200 (D1)
```
A user route answering 500: the body's `error` says why. A missing table (`no such table`) means step 6 was not run;
an error about reading `prepare` or `put` of undefined means a binding is missing (step 5) or the deployment predates
it (step 7). These two readings are expectations from the code, not messages seen on Cloudflare (nothing has been
deployed).

## Local (no account, no network)

```
cd apps/activity
npx wrangler d1 migrations apply skills-assess --local --persist-to ../../.wrangler/state
npx vite build --outDir ../../.deploy-build/local-dist --emptyOutDir
npx wrangler pages dev ../../.deploy-build/local-dist --port 8791 --persist-to ../../.wrangler/state
```
`wrangler pages dev` compiles `apps/activity/functions/` itself. The tests: `npx vitest run
src/users/server/edge.test.ts` (Miniflare's D1 and R2; no network). The dev server's own store
(`npx vite`, files in `~/hazbot-data/demo-users/`) is unchanged.

## What the public repo shows

- **`deploy` alone:** the built site: minified JavaScript of the activity, dashboard and summary (it includes the
  research dashboard and the debug handle, as the dev server does), the compiled Function, the five simulation
  bundles, the opening clips, module pictures and context media. Exactly what `skills-assess.pages.dev` serves
  anyway. Left out by the script: the `SOURCES.md` provenance notes and `opening/scripts/` (two of the notes name
  this machine's home folder; see `docs/completion/032-CF.md`).
- **Source branches too:** everything committed: plans, completion notes, research analyses under `docs/`,
  fixtures, and the `SOURCES.md` files above with the home-folder path in them. Review before pushing them.

## Rejected mechanisms (do not re-propose without new facts)

- **A GitHub Action that builds and uploads with Wrangler:** needs the git-ignored bundles from somewhere (a commit,
  a release or a cache), an API token in GitHub secrets, and Actions minutes; Evolution Readiness's bundle is built
  from a local upstream clone. More moving parts and a secret, for the same result.
- **Committing the bundles to the source branches:** about 92 MB of built third-party code in the source history,
  every rebuild adding more, and source branches would then publish it.
- **Direct upload (`wrangler pages deploy`, as `codap-spirit-animal` does):** the owner asked for deploys from
  GitHub pushes to a deploy branch, and a Pages project made by direct upload cannot later be switched to git
  (developers.cloudflare.com/pages/get-started/direct-upload/). The reverse fallback exists: a git-connected project
  still accepts `npx wrangler pages deploy .deploy-build/deploy/dist --project-name=skills-assess --branch=deploy`
  by hand (same docs), should GitHub be unavailable.
