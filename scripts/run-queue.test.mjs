// Plan 019, unit G2b (docs/completion/019-G2b.md, fault 3): tools/e2e/run-queue.sh writes why it waits to
// e2e-<label>-status.txt beside the summary, when the wait starts and about once a minute after. The lock's behaviour is
// unchanged: here a lock held by a live process (this test's own pid) keeps the queue waiting, the status file names a
// reason (the lock, or, when the machine is busy, the load or another Playwright run, which the queue checks first), and
// the summary has no line for the spec. The queue is stopped by the test; nothing is run in a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';

const SCRIPT = path.join(ROOT, 'tools/e2e/run-queue.sh');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('G2b: while it waits, run-queue.sh writes the reason to e2e-<label>-status.txt; the lock still holds it back', { skip: process.platform === 'win32' }, async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'hazbot-queue-'));
  const out = path.join(dir, 'out');
  const lock = path.join(dir, 'lock');
  mkdirSync(lock);
  writeFileSync(path.join(lock, 'pid'), `${process.pid}\n`);
  const child = spawn('bash', [SCRIPT, 'g2b-test', 'no-such-spec'], { env: { ...process.env, HAZBOT_E2E_OUT: out, HAZBOT_E2E_LOCK: lock, PORT: '5599' }, stdio: 'ignore' });
  const status = path.join(out, 'e2e-g2b-test-status.txt');
  try {
    let text = '';
    for (let i = 0; i < 50 && !text; i++) {
      await sleep(200);
      if (existsSync(status)) text = readFileSync(status, 'utf8');
    }
    assert.match(text, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d waiting to run no-such-spec since \d\d:\d\d:\d\d \(0s\): /);
    assert.match(text, /the lock .* is held by pid \d+|another Playwright run is in progress|the 1-minute load average is .* \(above 20\)/);
    // The lock is still ours and the spec did not run.
    assert.equal(readFileSync(path.join(lock, 'pid'), 'utf8').trim(), String(process.pid));
    assert.equal(readFileSync(path.join(out, 'e2e-g2b-test-summary.txt'), 'utf8'), '');
  } finally {
    child.kill('SIGTERM');
  }
});
