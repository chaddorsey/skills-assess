// Plan 033, unit D2: the guards of scripts/build-deploy-foreverlearning.mjs. The experiment can never be built onto
// `deploy` or from the wrong checkout.
import assert from 'node:assert/strict';
import test from 'node:test';
import { FL_BRANCH, FL_OUTPUT, FL_SOURCE_BRANCH, refusal } from './build-deploy-foreverlearning.mjs';

const ok = { args: [], sourceBranch: FL_SOURCE_BRANCH, untrackedSource: [], outputBranch: null, deployHead: 'abc', deployRemote: 'abc' };

test('the branch and the output folder are fixed, and are not the original site\'s', () => {
  assert.equal(FL_BRANCH, 'deploy-foreverlearning');
  assert.notEqual(FL_BRANCH, 'deploy');
  assert.match(FL_OUTPUT, /\.hazbot-worktrees\/033-fl-output$/);
  assert.doesNotMatch(FL_OUTPUT, /\.deploy-build/);
});

test('a clean feature checkout may build, with or without --commit, and into an existing output on the right branch', () => {
  assert.equal(refusal(ok), null);
  assert.equal(refusal({ ...ok, args: ['--commit'] }), null);
  assert.equal(refusal({ ...ok, outputBranch: FL_BRANCH }), null);
  assert.equal(refusal({ ...ok, deployHead: null, deployRemote: null }), null);
});

test('refused: another branch or output folder on the command line', () => {
  for (const args of [['--branch', 'deploy'], ['--worktree', '/tmp/x'], ['--allow-dirty'], ['--commit', '--branch', 'deploy']]) {
    assert.match(refusal({ ...ok, args }), /takes only --commit/);
  }
});

test('refused: the wrong source branch, untracked implementation files, an output folder on another branch, a deploy branch out of step', () => {
  assert.match(refusal({ ...ok, sourceBranch: 'main' }), /is on main, not feat\/033-foreverlearning/);
  assert.match(refusal({ ...ok, sourceBranch: 'ux031' }), /not feat\/033-foreverlearning/);
  assert.match(refusal({ ...ok, untrackedSource: ['apps/activity/src/guidance/new.ts'] }), /untracked implementation files/);
  assert.match(refusal({ ...ok, outputBranch: 'deploy' }), /is on deploy, not deploy-foreverlearning/);
  assert.match(refusal({ ...ok, deployHead: 'abc', deployRemote: 'def' }), /differs from origin\/deploy/);
});
