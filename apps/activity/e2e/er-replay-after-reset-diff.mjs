// Plan 027, unit AR2: compares the descriptions er-replay-after-reset.spec.ts wrote with HAZBOT_ER_AR_DIFF=<dir>.
//
//   node apps/activity/e2e/er-replay-after-reset-diff.mjs <dir> [<id>-<k> ...] [--max=<n>]
//
// For every `<id>-<k>-recorded.json` / `-replayed.json` pair in <dir> (or the named ones): tick by tick from 0, the
// two pages' state hashes, `ErReplay.diffGraphs` of their object graphs (shell/replay.js), and whether
// `#environment`'s children, the open message boxes and the generator states are equal. It prints the FIRST tick at
// which anything differs, with up to <n> (default 12) of that tick's differing paths and both values ("a" is the
// recording page, "b" the replay page), and stops there for that pair. No browser; reads files only.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const win = {};
new Function("window", readFileSync(path.join(HERE, "../src/sims/evolution-readiness/shell/replay.js"), "utf8"))(win);
const { diffGraphs } = win.ErReplay;

const args = process.argv.slice(2);
const max = Number((args.find((a) => a.startsWith("--max=")) ?? "--max=12").slice(6));
const [dir, ...named] = args.filter((a) => !a.startsWith("--"));
if (!dir) {
  console.error("usage: er-replay-after-reset-diff.mjs <dir> [<id>-<k> ...] [--max=<n>]");
  process.exit(2);
}
const pairs = named.length ? named : readdirSync(dir).filter((f) => f.endsWith("-recorded.json")).map((f) => f.slice(0, -"-recorded.json".length)).sort();

for (const name of pairs) {
  const a = JSON.parse(readFileSync(path.join(dir, `${name}-recorded.json`), "utf8"));
  const b = JSON.parse(readFileSync(path.join(dir, `${name}-replayed.json`), "utf8"));
  const meta = JSON.parse(readFileSync(path.join(dir, `${name}-record.json`), "utf8"));
  console.log(`\n== ${name}: Reset at tick ${meta.resetTick}, ${meta.wasRunning ? "running" : "paused"}; difference ${JSON.stringify(meta.difference)}`);
  console.log(`   leftover keys ${JSON.stringify(meta.record.start.leftover ? Object.keys(meta.record.start.leftover) : [])}; ticks kept: recorded ${Object.keys(a).length - 1}, replayed ${Object.keys(b).length - 1}`);
  const ticks = Object.keys(a).map(Number).filter((t) => String(t) in b).sort((x, y) => x - y);
  let found = false;
  for (const t of ticks) {
    const x = a[String(t)];
    const y = b[String(t)];
    const d = diffGraphs(x, y, max);
    const dom = JSON.stringify(x.dom) === JSON.stringify(y.dom);
    const messages = JSON.stringify(x.messages) === JSON.stringify(y.messages);
    const rng = JSON.stringify(x.rng) === JSON.stringify(y.rng);
    const hash = x.hash === y.hash;
    if (d.equal && dom && messages && rng && hash) {
      console.log(`   tick ${t}: equal (${x.objects} objects, hash ${x.hash})`);
      continue;
    }
    found = true;
    console.log(`   tick ${t}: DIFFERS. hash ${x.hash} vs ${y.hash}${hash ? " (equal)" : ""}; graph differences ${d.count} (objects ${x.objects} vs ${y.objects}); rng ${rng ? "equal" : JSON.stringify(x.rng) + " vs " + JSON.stringify(y.rng)}`);
    for (const e of d.differences) console.log(`     ${e.path} [${e.key}]: a=${e.a}  b=${e.b}`);
    if (!dom) console.log(`     #environment children: a=${JSON.stringify(x.dom)}\n                            b=${JSON.stringify(y.dom)}`);
    if (!messages) console.log(`     message boxes: a=${JSON.stringify(x.messages)} b=${JSON.stringify(y.messages)}`);
    break;
  }
  if (!found) console.log(`   equal at every kept tick (${ticks.join(", ")})`);
}
