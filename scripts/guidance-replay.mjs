#!/usr/bin/env node
// Plan 033, unit G4 (docs/completion/033-G4.md): replay a synthetic investigation and print why the system would
// help or wait.
//
//   node scripts/guidance-replay.mjs <fixture>            a fixture id (fixtures/guidance/<id>.json) or a path
//   node scripts/guidance-replay.mjs --list               the fixture ids
//   node scripts/guidance-replay.mjs <fixture> --json     the trace as JSON (with the journal rows)
//   node scripts/guidance-replay.mjs <fixture> --compare  unit F1: local full, local compact and partner compact
//   node scripts/guidance-replay.mjs --exchanges          unit F2: the recorded partner exchanges
//   node scripts/guidance-replay.mjs --exchange <name>    unit F2: replay one of them on a virtual clock
//
// It loads the application's own modules (apps/activity/src/guidance/replay.ts) through Vite's module loader, so what
// it prints is what the tests assert. It reads the fixture and, when the fixture names one, its recorded partner
// file; it never reads the fixture's `.expected.json`. It opens no network connection and writes no file.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'fixtures/guidance');
const APP = path.join(ROOT, 'apps/activity');

async function main(argv) {
  if (argv.includes('--list')) {
    for (const n of readdirSync(DIR).filter((x) => x.endsWith('.expected.json')).sort()) console.log(n.replace('.expected.json', ''));
    return 0;
  }
  if (argv.includes('--exchanges')) {
    for (const n of readdirSync(path.join(DIR, 'partner')).filter((x) => x.endsWith('.exchange.json')).sort()) console.log(n.replace('.exchange.json', ''));
    return 0;
  }
  if (argv.includes('--exchange')) {
    // Unit F2: a recorded partner exchange, replayed on a virtual clock against the fixture it names.
    const which = argv[argv.indexOf('--exchange') + 1];
    const recFile = path.join(DIR, 'partner', `${which}.exchange.json`);
    if (!which || !existsSync(recFile)) {
      console.error(`guidance-replay: no recorded exchange ${which} (try --exchanges)`);
      return 2;
    }
    const rec = JSON.parse(readFileSync(recFile, 'utf8'));
    const fx = JSON.parse(readFileSync(path.join(DIR, `${rec.fixture}.json`), 'utf8'));
    const { createServer } = await import(path.join(ROOT, 'node_modules/vite/dist/node/index.js'));
    const server = await createServer({ root: APP, configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } });
    try {
      const m = await server.ssrLoadModule('/src/guidance/partner/replay.ts');
      const trace = m.replayExchange(which, fx, rec);
      process.stdout.write(argv.includes('--json') ? JSON.stringify(trace, null, 2) + '\n' : m.renderExchange(trace));
      return 0;
    } finally {
      await server.close();
    }
  }
  const name = argv.find((a) => !a.startsWith('--'));
  if (!name) {
    console.error('usage: node scripts/guidance-replay.mjs <fixture> [--json | --compare]   (or --list)');
    return 2;
  }
  const file = existsSync(name) ? path.resolve(name) : path.join(DIR, `${name}.json`);
  if (!existsSync(file)) {
    console.error(`guidance-replay: no fixture ${name} (try --list)`);
    return 2;
  }
  const fixture = JSON.parse(readFileSync(file, 'utf8'));
  const recorded = fixture.partner ? JSON.parse(readFileSync(path.join(path.dirname(file), fixture.partner), 'utf8')) : null;
  const { createServer } = await import(path.join(ROOT, 'node_modules/vite/dist/node/index.js'));
  const server = await createServer({ root: APP, configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    if (argv.includes('--compare')) {
      const m = await server.ssrLoadModule('/src/guidance/compare.ts');
      process.stdout.write(argv.includes('--json') ? JSON.stringify(m.compareFixture(fixture, recorded), null, 2) + '\n' : m.renderComparison(m.compareFixture(fixture, recorded)));
      return 0;
    }
    const m = await server.ssrLoadModule('/src/guidance/replay.ts');
    const trace = m.replayFixture(fixture, recorded);
    process.stdout.write(argv.includes('--json') ? JSON.stringify(trace, null, 2) + '\n' : m.renderTrace(trace));
    return 0;
  } finally {
    await server.close();
  }
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (err) => {
    console.error(`guidance-replay: ${err?.stack ?? err}`);
    process.exit(1);
  },
);
