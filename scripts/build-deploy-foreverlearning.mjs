#!/usr/bin/env node
// Plan 033, unit D2 (docs/completion/033-D2.md; docs/DEPLOY-FOREVERLEARNING.md): builds the EXPERIMENTAL site onto its
// own generated branch, `deploy-foreverlearning`, in its own output worktree. It is scripts/build-deploy.mjs with the
// branch and the worktree fixed, and with guards, so the experiment can never be built onto `deploy` (the original
// site's production branch) or into the original's output folder by a slip of the command line.
//
//   node scripts/build-deploy-foreverlearning.mjs            build and stage; say what a commit would hold
//   node scripts/build-deploy-foreverlearning.mjs --commit   the same, then commit on deploy-foreverlearning
//
// It never pushes, never logs in, never talks to Cloudflare. The owner publishes with:
//   git push origin refs/heads/deploy-foreverlearning:refs/heads/deploy-foreverlearning
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const FL_BRANCH = "deploy-foreverlearning";
export const FL_SOURCE_BRANCH = "feat/033-foreverlearning";
// Beside the repository's other worktrees, outside every source checkout.
export const FL_OUTPUT = path.join(os.homedir(), ".hazbot-worktrees", "033-fl-output");

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const git = (cwd, ...a) => execFileSync("git", a, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const stop = (msg) => {
  console.error(`\nbuild-deploy-foreverlearning: STOPPED. ${msg}`);
  process.exit(1);
};

// Why this build may not run, or null. Plain data in, so the test can feed it every bad case.
export function refusal({ args, sourceBranch, untrackedSource, outputBranch, deployHead, deployRemote }) {
  const extra = args.filter((a) => a !== "--commit");
  if (extra.length > 0) return `this script takes only --commit (got ${extra.join(" ")}): the branch and the output folder are fixed`;
  if (sourceBranch !== FL_SOURCE_BRANCH) return `the source checkout is on ${sourceBranch}, not ${FL_SOURCE_BRANCH}`;
  if (untrackedSource.length > 0) return `untracked implementation files would be left out of the build:\n  ${untrackedSource.join("\n  ")}`;
  if (outputBranch !== null && outputBranch !== FL_BRANCH) return `${FL_OUTPUT} is on ${outputBranch}, not ${FL_BRANCH}`;
  if (deployHead !== null && deployRemote !== null && deployHead !== deployRemote) return `the local deploy branch (${deployHead}) differs from origin/deploy (${deployRemote}); settle that first`;
  return null;
}

function main(args) {
  const sourceBranch = git(REPO, "rev-parse", "--abbrev-ref", "HEAD");
  // Untracked files under the source folders (documentation and the reviewer library are not part of a build).
  const untrackedSource = git(REPO, "ls-files", "--others", "--exclude-standard", "--", "apps", "packages", "scripts", "fixtures", "assets").split("\n").filter(Boolean);
  const outputBranch = existsSync(path.join(FL_OUTPUT, ".git")) ? git(FL_OUTPUT, "symbolic-ref", "--short", "HEAD") : null;
  const rev = (ref) => {
    const r = spawnSync("git", ["rev-parse", "--verify", "--quiet", ref], { cwd: REPO, encoding: "utf8" });
    return r.status === 0 ? r.stdout.trim() : null;
  };
  const before = rev("refs/heads/deploy");
  const why = refusal({ args, sourceBranch, untrackedSource, outputBranch, deployHead: before, deployRemote: rev("refs/remotes/origin/deploy") });
  if (why !== null) stop(why);
  const r = spawnSync(process.execPath, [path.join(REPO, "scripts", "build-deploy.mjs"), "--branch", FL_BRANCH, "--worktree", FL_OUTPUT, ...args], { cwd: REPO, stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
  // The original site's branch is exactly where it was.
  if (rev("refs/heads/deploy") !== before) stop("the deploy branch moved during this build. It must not: investigate before anything is pushed.");
  console.log(`\nbuild-deploy-foreverlearning: deploy is untouched (${before?.slice(0, 12) ?? "absent"}). Output: ${FL_OUTPUT} on ${FL_BRANCH}.`);
  console.log(`Publish (the owner, after the Cloudflare preview is set up):  git push origin refs/heads/${FL_BRANCH}:refs/heads/${FL_BRANCH}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
