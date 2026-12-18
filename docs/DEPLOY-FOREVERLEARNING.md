# Publishing the experimental site (`deploy-foreverlearning`) beside the original

Plan 033, unit D2. This sits on top of `docs/DEPLOY-CLOUDFLARE.md` (plan 032), which stays the guide for the original
site. Nothing here changes the original: its branch `deploy`, its Production environment, its database and its bucket
are not touched.

| | Original | Experimental |
|---|---|---|
| Generated branch | `deploy` | `deploy-foreverlearning` |
| Built from | `ux031` | `feat/033-foreverlearning` |
| Cloudflare environment | Production | Preview (one branch only) |
| Address | `https://skills-assess.pages.dev/alpha/sims/` | expected `https://deploy-foreverlearning.skills-assess.pages.dev/alpha/sims/` (confirm after the first publish) |
| Database, bucket | `skills-assess`, `skills-assess-pieces` | `skills-assess-fl`, `skills-assess-fl-pieces` (new) |

**What reviewers get:** the application as on the original site, plus guidance observation. With
`guidance=shadow&inspect=1` in a page's address a read-only panel shows what the system would do and why, and replays
the synthetic investigations. **No guidance reaches anyone**: no session can deliver. There is no ForeverLearning
traffic and no key is needed.

## One time (the owner, in the Cloudflare dashboard)

Cost: a second D1 database and R2 bucket, inside the same free allowances as the first (`docs/completion/032-CF.md`,
"Cost"). R2 usage above its free tier is billed. That is yours to decide.

1. **Create the experimental store.** Storage and databases: D1, Create, name `skills-assess-fl`; R2, Create bucket,
   name `skills-assess-fl-pieces`. (Or: `npx wrangler d1 create skills-assess-fl` and
   `npx wrangler r2 bucket create skills-assess-fl-pieces`.) Note the new database's id.
2. **Bind it to Preview only.** Workers and Pages, `skills-assess`, Settings. Choose the environment **Preview** (not
   Production). Bindings: D1 database, variable name **`DB`**, database `skills-assess-fl`; R2 bucket, variable name
   **`PIECES`**, bucket `skills-assess-fl-pieces`. Leave Production's bindings exactly as they are.
3. **Allow exactly one preview branch.** Settings, Builds, Branch control: Preview branches **Custom**; include
   `deploy-foreverlearning`; exclude nothing else needed. (It is **None** today, from plan 032. With any wider setting
   a pushed source branch would start a build that fails, and would run against the Preview bindings.)
4. **Protect the preview.** Settings, General, Access policy: enable it for preview deployments and add the
   reviewers. Until this is on, anyone with the address can open the preview.
5. **Make the tables in the new database** (once, and again when a new file appears in `apps/activity/migrations/`):
   make `apps/activity/wrangler.fl.toml` (git-ignored), a copy of `apps/activity/wrangler.toml` with
   `database_name = "skills-assess-fl"`, the new `database_id`, and `bucket_name = "skills-assess-fl-pieces"`; then
   ```
   cd apps/activity
   npx wrangler d1 migrations apply skills-assess-fl --remote --config wrangler.fl.toml
   ```
   Or paste `apps/activity/migrations/0001_users.sql` into the new database's console in the dashboard.

## Every publish

From the feature checkout (`~/.hazbot-worktrees/033-foreverlearning`, branch `feat/033-foreverlearning`):

```
node scripts/build-deploy-foreverlearning.mjs            # builds and stages; commits nothing
node scripts/build-deploy-foreverlearning.mjs --commit   # builds again and commits on deploy-foreverlearning
git push origin refs/heads/deploy-foreverlearning:refs/heads/deploy-foreverlearning    # YOU push
```

The script refuses any other branch or output folder, a source checkout on another branch, untracked implementation
files, and a local `deploy` that differs from `origin/deploy`; and it stops if `deploy` moves during the build. Its
output worktree is `~/.hazbot-worktrees/033-fl-output`.

## Verify

Before a push, against the local Pages runtime (no account, no network):

```
cd apps/activity
npx wrangler d1 migrations apply skills-assess --local --persist-to ../../.wrangler/033-state
npx wrangler pages dev ~/.hazbot-worktrees/033-fl-output/dist --port 8791 --persist-to ../../.wrangler/033-state
# in another terminal:
HAZBOT_HOSTED=1 HAZBOT_REUSE_SERVER=1 HAZBOT_PORT=8791 npx playwright test e2e/hosted-guidance.spec.ts
```

After a push, against the preview (with the access policy on, run it from a signed-in browser session or check by hand):

- `https://<preview host>/alpha/sims/` opens the gallery.
- `https://<preview host>/?page=a2p3&guidance=shadow&inspect=1&guidance-goal=causal:drought&guidance-replay=wildfire-a2p3-base`
  shows the guidance panel at the lower left, "delivery off", and a replay ending `pick:glance-graph-tab`.
- `https://<preview host>/?sim=flooding-model&page=a2p1&guidance=shadow&inspect=1&guidance-replay=flood-storyboard-drawer-only`
  shows a replay ending `wait:drawer-only`.
- The original site still opens and its Deployments list shows no new production deployment.
- In the dashboard, the preview deployment's bindings name `skills-assess-fl`, not `skills-assess`.

## Roll back

Delete the preview deployment in the dashboard, or set Preview branches back to **None**. To withdraw the branch:
`git push origin :refs/heads/deploy-foreverlearning`. The original site is unaffected by any of these.
