#!/usr/bin/env node
// Plan 032, unit CF3 (docs/plans/2026-12-15-032-feat-cloudflare-pages-deploy-and-shared-store-plan.md;
// docs/completion/032-CF.md; docs/DEPLOY-CLOUDFLARE.md): builds the site Cloudflare Pages serves and puts it on the
// `deploy` branch, ready for the OWNER to push. Cloudflare's git integration watches that branch with NO build command
// and the build output directory `dist`, so a push of `deploy` is a deploy.
//
// Why a built branch: the simulation bundles (apps/activity/public/sim/, about 92 MB) are git-ignored and Evolution
// Readiness's is built only from a local upstream clone, so Cloudflare cannot build the site from the source branch.
//
//   node scripts/build-deploy.mjs              build, refresh the deploy worktree, stage, and SAY what a commit holds
//   node scripts/build-deploy.mjs --commit     the same, then commit on `deploy` (never pushes)
//   options: --worktree <dir>  where the deploy branch is checked out (default: .deploy-build/deploy, git-ignored)
//            --allow-dirty     build from a source tree with uncommitted changes (the commit message says so)
//            --branch <name>   the branch to fill (default: deploy; another name for a trial that Cloudflare ignores)
//
// What lands on `deploy` (an ORPHAN branch: no history shared with the source branches, so it can be pushed alone):
//   dist/                the vite build of apps/activity (index, dashboard, summary; public/ including sim/ and
//                        alpha/ and _redirects), plus dist/_worker.js/ (apps/activity/functions compiled by
//                        `wrangler pages functions build`) and dist/_routes.json (which paths run the Function)
//   README.md            what this branch is; do not edit by hand
// NOT on it: wrangler.toml (the project's bindings are set in the Pages dashboard), any id, token or secret. The
// SOURCES.md notes and public/opening/scripts/ are left out (NOT_PUBLISHED). The output is scanned before staging: a file over 25 MiB, more than 20,000 files, or a hit for a local path or a
// secret-shaped name stops the script with nothing staged.
//
// Rules this script keeps (plan 032 boundaries): it never pushes, never logs in, never talks to Cloudflare; it stages
// by explicit path (`git add -- dist README.md` inside the deploy worktree only); it prints what it would commit.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transformSync } from "esbuild";

// The Pages project's name (the owner, 2026-12-15: `skills-assess`, at skills-assess.pages.dev). The one place the
// script names it; nothing depends on its spelling except the words it prints.
export const PROJECT = "skills-assess";
export const DEPLOY_BRANCH_DEFAULT = "deploy";
// The simulations the site must carry (apps/activity/src/sims/index.ts SIM_KEYS).
export const SIM_KEYS = ["wildfire-model", "flooding-model", "connected-bio-spaces", "evolution-readiness", "lab"];
// Cloudflare Pages limits (developers.cloudflare.com/pages/platform/limits/, read 2026-12-15): 20,000 files on the
// Free plan; 25 MiB per file.
export const MAX_FILES = 20000;
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
// Files under dist/ that are not published (paths relative to dist/, forward slashes).
export const NOT_PUBLISHED = [/(^|\/)SOURCES\.md$/, /^opening\/scripts\//];
const COMPATIBILITY_DATE = "2026-12-01"; // apps/activity/wrangler.toml compatibility_date
// The date `wrangler pages functions build` is given: one from before Wrangler began adding Node polyfills by default.
// It changes only what the bundler adds, not how the deployed Function runs (that is the project's own date).
const FUNCTIONS_BUILD_DATE = "2024-09-01";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP = path.join(REPO, "apps", "activity");

function args(argv) {
  const o = { commit: false, allowDirty: false, branch: DEPLOY_BRANCH_DEFAULT, worktree: path.join(REPO, ".deploy-build", "deploy") };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--commit") o.commit = true;
    else if (a === "--allow-dirty") o.allowDirty = true;
    else if (a === "--worktree") o.worktree = path.resolve(argv[++i]);
    else if (a === "--branch") o.branch = argv[++i];
    else if (a === "--help" || a === "-h") o.help = true;
    else throw new Error(`unknown option ${a}`);
  }
  return o;
}

const git = (cwd, ...a) => execFileSync("git", a, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const run = (cwd, cmd, a, env = process.env) => {
  const r = spawnSync(cmd, a, { cwd, stdio: "inherit", env });
  if (r.status !== 0) throw new Error(`${cmd} ${a.join(" ")} exited ${r.status}`);
};
const fail = (msg) => {
  console.error(`\nbuild-deploy: STOPPED. ${msg}`);
  process.exit(1);
};

// Every file under dir (relative paths).
export function listFiles(dir, base = dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) listFiles(p, base, out);
    else out.push({ rel: path.relative(base, p), bytes: s.size });
  }
  return out;
}

// What must never be published from this machine: its home folder's path, the user name in a path, and
// secret-shaped names. Scanned in text files only (by extension); binary files are not read.
const TEXT_EXT = new Set([".html", ".js", ".mjs", ".cjs", ".css", ".json", ".map", ".txt", ".md", ".svg", ".xml", ".csv", ".jsonl", ".sh", ".py", ".yml", ".yaml", ".toml", ".ts", ""]);
export function secretProblems(dir, files) {
  const home = os.homedir();
  const user = path.basename(home);
  const needles = [
    [home, "this machine's home folder path"],
    [`/Users/${user}/`, "a local user path"],
    [`/home/${user}/`, "a local user path"],
    ["CLOUDFLARE_API_TOKEN", "a Cloudflare token variable"],
    ["CF_API_TOKEN", "a Cloudflare token variable"],
    ["CLOUDFLARE_ACCOUNT_ID", "a Cloudflare account variable"],
    ["BEGIN PRIVATE KEY", "a private key"],
    ["BEGIN RSA PRIVATE KEY", "a private key"],
  ];
  const problems = [];
  for (const f of files) {
    const base = path.basename(f.rel);
    if (/^\.env(\..*)?$/.test(base) && base !== ".env.example") problems.push(`${f.rel}: an .env file`);
    if (/^\.dev\.vars/.test(base)) problems.push(`${f.rel}: a .dev.vars file`);
    if (/\.(pem|key)$/.test(base)) problems.push(`${f.rel}: a key file`);
    if (base === ".npmrc") problems.push(`${f.rel}: an .npmrc`);
    if (/^wrangler(\..*)?\.(toml|json|jsonc)$/.test(base)) problems.push(`${f.rel}: a wrangler configuration (bindings are set in the dashboard)`);
    if (!TEXT_EXT.has(path.extname(base).toLowerCase())) continue;
    const text = readFileSync(path.join(dir, f.rel), "utf8");
    for (const [needle, what] of needles) if (text.includes(needle)) problems.push(`${f.rel}: contains ${what}`);
  }
  return problems;
}

const README = (sourceCommit, dirty, DEPLOY_BRANCH) => `# The built site for Cloudflare Pages (\`${PROJECT}\`)

This branch is GENERATED by \`scripts/build-deploy.mjs\` on the source branches (plan 032, unit CF;
\`docs/DEPLOY-CLOUDFLARE.md\`). Do not edit it by hand: the next build replaces everything in it.

- Built from source commit \`${sourceCommit}\`${dirty ? " WITH UNCOMMITTED CHANGES (--allow-dirty)" : ""}.
- Cloudflare Pages: ${DEPLOY_BRANCH === DEPLOY_BRANCH_DEFAULT ? `production branch \`${DEPLOY_BRANCH}\`` : `PREVIEW branch \`${DEPLOY_BRANCH}\` (the production branch is \`${DEPLOY_BRANCH_DEFAULT}\`, which this build does not touch; plan 033, docs/DEPLOY-FOREVERLEARNING.md)`}, build command empty, build output directory \`dist\`.
- \`dist/_worker.js/\`: the shared user store's API (\`/api/users\`), compiled from \`apps/activity/functions/\`.
  Its D1 (\`DB\`) and R2 (\`PIECES\`) bindings are set in the Pages dashboard${DEPLOY_BRANCH === DEPLOY_BRANCH_DEFAULT ? "" : " (for a preview branch: the PREVIEW environment's own database and bucket, never production's)"}; no id or secret is in this branch.
- It shares no history with the source branches, so it can be pushed alone.
`;

function main() {
  const o = args(process.argv.slice(2));
  const DEPLOY_BRANCH = o.branch;
  if (o.help) {
    console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 27).join("\n"));
    return;
  }

  // 1. The source.
  const sourceCommit = git(REPO, "rev-parse", "--short=12", "HEAD");
  const dirty = git(REPO, "status", "--porcelain", "--untracked-files=no") !== "";
  if (dirty && !o.allowDirty) fail("the source tree has uncommitted changes. Commit them, or pass --allow-dirty.");
  console.log(`build-deploy: source ${sourceCommit}${dirty ? " (dirty)" : ""}; project ${PROJECT}; branch ${DEPLOY_BRANCH}`);
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(DEPLOY_BRANCH)) fail(`not a branch name: ${DEPLOY_BRANCH}`);

  // 2. The git-ignored bundles must be here (the review-checkout check; only its `bundle` lines matter for a deploy).
  for (const key of SIM_KEYS) if (!existsSync(path.join(APP, "public", "sim", key, "index.html"))) fail(`apps/activity/public/sim/${key}/index.html is missing (docs/REVIEW-CHECKOUT.md says how to make it).`);
  const rc = spawnSync(process.execPath, [path.join(REPO, "scripts", "review-checkout.mjs")], { cwd: REPO, encoding: "utf8" });
  const bad = (rc.stdout || "").split("\n").filter((l) => /bundle/.test(l) && !/^ok\b/.test(l.trim()));
  if (bad.length) fail(`a simulation bundle is missing or stale:\n${bad.join("\n")}`);
  console.log("build-deploy: the five simulation bundles are present and current (scripts/review-checkout.mjs)");

  // 3. Build into a scratch folder (git-ignored), never into apps/activity/dist.
  const scratch = path.join(REPO, ".deploy-build", "site");
  const dist = path.join(scratch, "dist");
  rmSync(scratch, { recursive: true, force: true });
  mkdirSync(scratch, { recursive: true });
  const env = { ...process.env };
  delete env.VITE_HAZBOT_DEFAULTS; // unset means the defaults profile is on (apps/activity/src/vite-env.d.ts)
  run(APP, process.execPath, [path.join(REPO, "node_modules", "vite", "bin", "vite.js"), "build", "--outDir", dist, "--emptyOutDir"], env);
  run(APP, process.execPath, [
    path.join(REPO, "node_modules", "wrangler", "bin", "wrangler.js"),
    "pages",
    "functions",
    "build",
    "functions",
    "--outdir",
    path.join(dist, "_worker.js"),
    "--output-routes-path",
    path.join(dist, "_routes.json"),
    "--compatibility-date",
    FUNCTIONS_BUILD_DATE,
  ], { ...env, WRANGLER_SEND_METRICS: "false" });
  // Wrangler's bundle names its random temporary folder in one source comment; fixed, so that the same source builds
  // the same bytes (else every rebuild changes _worker.js/index.js).
  const workerPath = path.join(dist, "_worker.js", "index.js");
  if (existsSync(workerPath)) {
    const w = readFileSync(workerPath, "utf8").replace(/^\/\/ (\S*?)\.wrangler\/tmp\/pages-[A-Za-z0-9]+\/functionsRoutes-[0-9.]+\.mjs$/gm, "// $1.wrangler/tmp/pages/functionsRoutes.mjs");
    // Plan 032, first deploy (2026-12-15): Cloudflare's own build re-bundles dist/_worker.js with ITS Wrangler (3.114.17
    // then) and published nothing: "Uncaught TypeError: Object.defineProperty called on non-object ... in __name ...
    // <static_initializer>", after warning that node:stream and node:events were not found. Two causes, both removed
    // here: (1) built for a recent compatibility date, Wrangler 4 adds Node polyfills (unenv) that import node:*, which
    // the deployed project does not have without nodejs_compat (FUNCTIONS_BUILD_DATE avoids them; our code uses no
    // Node API); (2) class static blocks (`static { __name(this, ...) }`), lowered here so none reaches the re-bundle.
    const lowered = transformSync(w, { target: "es2021", format: "esm" }).code;
    if (/from\s+"node:/.test(lowered)) fail("the compiled Function imports a node: module; the deployed project has no nodejs_compat");
    if (/\bstatic\s*\{/.test(lowered)) fail("the compiled Function still has a class static block");
    writeFileSync(workerPath, lowered);
  }
  for (const need of ["index.html", "dashboard.html", "summary.html", "_redirects", "_routes.json", "_worker.js/index.js", "alpha/sims/index.html"]) {
    if (!existsSync(path.join(dist, need))) fail(`the build has no dist/${need}`);
  }
  // Repository documentation and tooling that sit under apps/activity/public/ and that no page links to: the
  // SOURCES.md provenance notes (two of them name this machine's home folder) and the opening clips' build scripts.
  // Left out of the published site; they stay in the source.
  const left = listFiles(dist).filter((f) => NOT_PUBLISHED.some((re) => re.test(f.rel.split(path.sep).join("/"))));
  for (const f of left) rmSync(path.join(dist, f.rel));
  if (left.length) console.log(`build-deploy: left out of the site (repository notes, not pages): ${left.map((f) => f.rel).join(", ")}`);
  writeFileSync(path.join(scratch, "README.md"), README(sourceCommit, dirty, o.branch));

  // 4. Check it against Pages' limits and for anything that must not be published.
  const files = listFiles(scratch);
  const big = files.filter((f) => f.bytes > MAX_FILE_BYTES);
  if (big.length) fail(`files over 25 MiB (Pages refuses them):\n${big.map((f) => `  ${f.rel} ${f.bytes}`).join("\n")}`);
  if (files.length > MAX_FILES) fail(`${files.length} files; Pages' Free plan allows ${MAX_FILES}.`);
  const problems = secretProblems(scratch, files);
  if (problems.length) fail(`the build holds something that must not be published:\n${problems.map((p) => `  ${p}`).join("\n")}`);
  const total = files.reduce((s, f) => s + f.bytes, 0);
  console.log(`build-deploy: ${files.length} files, ${(total / 1048576).toFixed(1)} MiB; none over 25 MiB; no local path or secret found`);

  // 5. The deploy branch's worktree: made as an orphan the first time.
  const wt = o.worktree;
  const hasBranch = spawnSync("git", ["show-ref", "--verify", "--quiet", `refs/heads/${DEPLOY_BRANCH}`], { cwd: REPO }).status === 0;
  if (!existsSync(path.join(wt, ".git"))) {
    mkdirSync(path.dirname(wt), { recursive: true });
    if (hasBranch) git(REPO, "worktree", "add", wt, DEPLOY_BRANCH);
    else git(REPO, "worktree", "add", "--orphan", "-b", DEPLOY_BRANCH, wt);
  }
  const branchHere = git(wt, "symbolic-ref", "--short", "HEAD"); // works on an unborn (orphan) branch too
  if (branchHere !== DEPLOY_BRANCH) fail(`${wt} is on ${branchHere}, not ${DEPLOY_BRANCH}.`);
  // Replace its contents (everything but .git) with the build.
  for (const name of readdirSync(wt)) if (name !== ".git") rmSync(path.join(wt, name), { recursive: true, force: true });
  cpSync(dist, path.join(wt, "dist"), { recursive: true });
  cpSync(path.join(scratch, "README.md"), path.join(wt, "README.md"));

  // 6. Stage by explicit path, and say what a commit would hold.
  git(wt, "add", "--", "dist", "README.md");
  const staged = git(wt, "diff", "--cached", "--name-status");
  const lines = staged === "" ? [] : staged.split("\n");
  const count = (k) => lines.filter((l) => l.startsWith(k)).length;
  if (lines.length === 0) {
    console.log(`build-deploy: nothing changed on ${DEPLOY_BRANCH}; nothing to commit.`);
    return;
  }
  console.log(`\nbuild-deploy: staged on ${DEPLOY_BRANCH} (${wt}): ${lines.length} paths: ${count("A")} added, ${count("M")} modified, ${count("D")} deleted.`);
  const top = new Map();
  for (const l of lines) {
    const p = l.split("\t").pop();
    const k = p.split("/").slice(0, 2).join("/");
    top.set(k, (top.get(k) ?? 0) + 1);
  }
  for (const [k, n] of [...top].sort()) console.log(`  ${String(n).padStart(5)}  ${k}`);
  const message = `deploy: site built from ${sourceCommit}${dirty ? " (with uncommitted changes)" : ""}\n\nBuilt by scripts/build-deploy.mjs (plan 032 CF). Project ${PROJECT}.`;
  if (!o.commit) {
    console.log(`\nbuild-deploy: NOT committed. To commit:  node scripts/build-deploy.mjs --commit   (or: git -C ${wt} commit -m "...")`);
    return;
  }
  git(wt, "commit", "-q", "-m", message);
  console.log(`\nbuild-deploy: committed ${git(wt, "rev-parse", "--short=12", "HEAD")} on ${DEPLOY_BRANCH}. NOT pushed.`);
  console.log(`The owner deploys with:  git push origin ${DEPLOY_BRANCH}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (e) {
    fail(String(e?.message ?? e));
  }
}
