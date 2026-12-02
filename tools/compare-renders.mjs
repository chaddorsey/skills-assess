#!/usr/bin/env node
// Unit F0 (docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md):
// compare Hazbot's front, side and back renders pixel by pixel.
//
//   node tools/compare-renders.mjs [beforeDir] [afterDir] [--tolerance N]
//
// Defaults: assets/hazbot/renders-before against assets/hazbot/renders,
// tolerance 2. For each view prints the largest per-channel difference and
// how many pixels exceed the tolerance in any channel. Exits 1 if any pixel of
// any view exceeds the tolerance, or the images differ in size; 0 otherwise.
// The tolerance is the plan's; do not raise it to make a rebuild pass.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";

export const VIEWS = ["front", "side", "back"];

/** Largest per-channel difference and the count of pixels over `tolerance`. */
export function comparePng(fileA, fileB, tolerance = 2) {
  const a = PNG.sync.read(readFileSync(fileA));
  const b = PNG.sync.read(readFileSync(fileB));
  if (a.width !== b.width || a.height !== b.height) {
    return { sameSize: false, width: a.width, height: a.height, maxDiff: Infinity, over: Infinity };
  }
  let maxDiff = 0;
  let over = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    let pixelMax = 0;
    for (let c = 0; c < 4; c++) {
      const d = Math.abs(a.data[i + c] - b.data[i + c]);
      if (d > pixelMax) pixelMax = d;
    }
    if (pixelMax > maxDiff) maxDiff = pixelMax;
    if (pixelMax > tolerance) over++;
  }
  return { sameSize: true, width: a.width, height: a.height, maxDiff, over };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
  const args = process.argv.slice(2);
  let tolerance = 2;
  const ti = args.indexOf("--tolerance");
  if (ti >= 0) {
    tolerance = Number(args[ti + 1]);
    args.splice(ti, 2);
  }
  const before = resolve(args[0] ?? join(repo, "assets/hazbot/renders-before"));
  const after = resolve(args[1] ?? join(repo, "assets/hazbot/renders"));
  let failed = false;
  for (const view of VIEWS) {
    const name = `hazbot-${view}.png`;
    const r = comparePng(join(before, name), join(after, name), tolerance);
    const ok = r.sameSize && r.over === 0;
    if (!ok) failed = true;
    console.log(
      `${view.padEnd(5)} ${r.width}x${r.height} max per-channel diff ${r.maxDiff}, ` +
        `pixels over ${tolerance}: ${r.over} ${ok ? "OK" : "FAIL"}`,
    );
  }
  process.exit(failed ? 1 : 0);
}
