#!/usr/bin/env node
// Unit F0 (docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md, FK1):
// extract the family skeleton from a Hazbot GLB.
//
//   node tools/extract-skeleton.mjs [glb] [skeletonOut] [--clips clipsOut]
//
// Defaults: assets/hazbot/hazbot.glb -> assets/family/skeleton.json.
// Every joint of the GLB's skin is written with its name, its parent joint's
// name (null when the parent is not a joint), and its rest matrix: `matrix` is
// the node's local transform relative to its parent, `world` its transform in
// the GLB's scene space; both are 16 numbers, column-major, as glTF stores
// them. With --clips, also writes every animation's name and duration in
// seconds (the largest sampler input time).
//
// assets/family/skeleton.json was written from the UNMODIFIED hazbot.glb
// (sha1 b077c0c37456ceae2b5fe98ad4a1598bede741ec, 728,244 bytes), before Unit
// F0 added tele_*/grip_*. Re-running it on the rebuilt GLB would add those
// four bones; do not overwrite the committed file that way.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
let clipsOut = null;
const ci = args.indexOf("--clips");
if (ci >= 0) {
  clipsOut = resolve(args[ci + 1]);
  args.splice(ci, 2);
}
const glbPath = resolve(args[0] ?? join(repo, "assets/hazbot/hazbot.glb"));
const outPath = resolve(args[1] ?? join(repo, "assets/family/skeleton.json"));

const bytes = readFileSync(glbPath);
const source = {
  file: relative(repo, glbPath),
  sha1: createHash("sha1").update(bytes).digest("hex"),
  bytes: bytes.length,
};
const doc = await new NodeIO().readBinary(new Uint8Array(bytes));
const root = doc.getRoot();
const skins = root.listSkins();
if (skins.length !== 1) throw new Error(`expected one skin, found ${skins.length}`);
const joints = skins[0].listJoints();
const jointSet = new Set(joints);

const parentOf = (node) => {
  const p = node.getParentNode();
  return p && jointSet.has(p) ? p.getName() : null;
};

const bones = joints.map((node) => ({
  name: node.getName(),
  parent: parentOf(node),
  matrix: Array.from(node.getMatrix()),
  world: Array.from(node.getWorldMatrix()),
}));

const skeleton = {
  description:
    "The family skeleton (plan FK1): every bone of Hazbot as built, name, parent joint, " +
    "rest matrix local to the parent (`matrix`) and in scene space (`world`), 16 numbers " +
    "column-major. Family rigs match it within 1e-5 for every bone they share. " +
    "Written by tools/extract-skeleton.mjs from the unmodified hazbot.glb.",
  source,
  bones,
};
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(skeleton, null, 2) + "\n");
console.log(`wrote ${relative(repo, outPath)}: ${bones.length} bones from ${basename(glbPath)} (sha1 ${source.sha1})`);

if (clipsOut) {
  const clips = root.listAnimations().map((anim) => {
    let seconds = 0;
    for (const sampler of anim.listSamplers()) {
      const input = sampler.getInput();
      if (input) seconds = Math.max(seconds, input.getMax([0])[0]);
    }
    return { name: anim.getName(), seconds };
  });
  writeFileSync(
    clipsOut,
    JSON.stringify(
      {
        description:
          "Hazbot's clips and durations (seconds, largest sampler input time) in the GLB named by " +
          "`source`, recorded by tools/extract-skeleton.mjs --clips before Unit F0 added bones.",
        source,
        clips,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(`wrote ${relative(repo, clipsOut)}: ${clips.length} clips`);
}
