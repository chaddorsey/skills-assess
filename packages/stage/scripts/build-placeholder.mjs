#!/usr/bin/env node
// Builds the placeholder character the stage is developed and tested against
// (Unit 4): packages/stage/public/placeholder.glb and placeholder-clips.json.
//
//   node packages/stage/scripts/build-placeholder.mjs
//
// It is deliberately crude — boxes and spheres, node (not skinned) animation —
// and exists only to satisfy the rig contract (src/rig-contract.ts) so the
// stage can be built before Hazbot (Unit 5) exists. Conventions it follows:
// - glTF +Y up, the character's FRONT is +X (eyes and pupils face +X), so the
//   character's LEFT is -Z and its RIGHT is +Z.
// - The scene origin is the FOOT POINT: the body's bottom face sits on y = 0,
//   centred on the origin.
// - Required nodes: head, eye_L, eye_R, hand_L, hand_R. Each eye node carries
//   a white ball with a dark pupil offset toward +X, so rotating the eye node
//   (procedural gaze) visibly moves the pupil.
// - Ten body clips (REQUIRED_CLIPS) that never key an eye node, plus one eye
//   clip, `blink`, that keys only eye_L/eye_R scale.
// Output is deterministic: the same script writes identical bytes every run.
import { Document, NodeIO } from "@gltf-transform/core";
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, "../public");

// ---------------------------------------------------------------- geometry

function box(w, h, d, cy = 0) {
  // axis-aligned box centred at (0, cy, 0); 24 vertices so normals are flat
  const x = w / 2, y = h / 2, z = d / 2;
  const faces = [
    [[1, 0, 0], [[x, -y, -z], [x, y, -z], [x, y, z], [x, -y, z]]],
    [[-1, 0, 0], [[-x, -y, z], [-x, y, z], [-x, y, -z], [-x, -y, -z]]],
    [[0, 1, 0], [[-x, y, -z], [-x, y, z], [x, y, z], [x, y, -z]]],
    [[0, -1, 0], [[-x, -y, z], [-x, -y, -z], [x, -y, -z], [x, -y, z]]],
    [[0, 0, 1], [[x, -y, z], [x, y, z], [-x, y, z], [-x, -y, z]]],
    [[0, 0, -1], [[-x, -y, -z], [-x, y, -z], [x, y, -z], [x, -y, -z]]],
  ];
  const pos = [], nrm = [], idx = [];
  for (const [n, quad] of faces) {
    const base = pos.length / 3;
    for (const [px, py, pz] of quad) { pos.push(px, py + cy, pz); nrm.push(...n); }
    // wind counter-clockwise seen from outside
    const e1 = sub(quad[1], quad[0]), e2 = sub(quad[2], quad[0]);
    const c = cross(e1, e2);
    const ccw = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] > 0;
    idx.push(...(ccw ? [base, base + 1, base + 2, base, base + 2, base + 3]
                     : [base, base + 2, base + 1, base, base + 3, base + 2]));
  }
  return { pos, nrm, idx };
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function sphere(r, seg = 12, rings = 8, c = [0, 0, 0]) {
  const pos = [], nrm = [], idx = [];
  for (let i = 0; i <= rings; i++) {
    const v = i / rings, th = v * Math.PI;
    for (let j = 0; j <= seg; j++) {
      const u = j / seg, ph = u * 2 * Math.PI;
      const nx = Math.sin(th) * Math.cos(ph), ny = Math.cos(th), nz = Math.sin(th) * Math.sin(ph);
      pos.push(c[0] + r * nx, c[1] + r * ny, c[2] + r * nz);
      nrm.push(nx, ny, nz);
    }
  }
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j, b = a + seg + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  return { pos, nrm, idx };
}

// ---------------------------------------------------------------- document

const doc = new Document();
const buffer = doc.createBuffer();
const round = (a) => a.map((v) => Math.round(v * 1e5) / 1e5);

function material(name, rgb, { metal = 0, rough = 0.6 } = {}) {
  return doc.createMaterial(name).setBaseColorFactor([...rgb, 1]).setMetallicFactor(metal).setRoughnessFactor(rough);
}
function prim(geo, mat) {
  const p = doc.createPrimitive()
    .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(new Float32Array(round(geo.pos))).setBuffer(buffer))
    .setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(new Float32Array(round(geo.nrm))).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint16Array(geo.idx)).setBuffer(buffer))
    .setMaterial(mat);
  return p;
}
function mesh(name, ...prims) {
  const m = doc.createMesh(name);
  for (const p of prims) m.addPrimitive(p);
  return m;
}

const orange = material("shell", [0.95, 0.55, 0.18]);
const grey = material("limb", [0.35, 0.38, 0.42], { metal: 0.3, rough: 0.5 });
const white = material("eye-white", [0.97, 0.97, 0.97], { rough: 0.3 });
const black = material("pupil", [0.05, 0.05, 0.08], { rough: 0.2 });

// Body: a box from the foot (y = 0) to y = 1.0.
const body = doc.createNode("body").setMesh(mesh("body", prim(box(0.7, 1.0, 0.8, 0.5), orange)));
// Head: a ball whose centre — the head node, where gaze starts and a speech
// bubble attaches — is 1.38 above the foot.
const head = doc.createNode("head").setTranslation([0, 1.38, 0])
  .setMesh(mesh("head", prim(sphere(0.4, 16, 10), orange)));
// Eyes face +X. Left is -Z.
function eye(name, z) {
  return doc.createNode(name).setTranslation([0.3, 0.06, z])
    .setMesh(mesh(name, prim(sphere(0.12, 12, 8), white), prim(sphere(0.055, 10, 6, [0.09, 0, 0]), black)));
}
const eyeL = eye("eye_L", -0.15);
const eyeR = eye("eye_R", 0.15);
head.addChild(eyeL).addChild(eyeR);
// Arms hang from the shoulders; each hand is the end of its arm.
function arm(side, z) {
  const a = doc.createNode(`arm_${side}`).setTranslation([0, 0.9, z])
    .setMesh(mesh(`arm_${side}`, prim(box(0.14, 0.55, 0.14, -0.275), grey)));
  const h = doc.createNode(`hand_${side}`).setTranslation([0, -0.6, 0])
    .setMesh(mesh(`hand_${side}`, prim(sphere(0.1, 10, 6), grey)));
  a.addChild(h);
  return a;
}
const armL = arm("L", -0.5);
const armR = arm("R", 0.5);
body.addChild(head).addChild(armL).addChild(armR);
const root = doc.createNode("placeholder").addChild(body);
doc.createScene("placeholder").addChild(root);

// ---------------------------------------------------------------- clips

const deg = Math.PI / 180;
// quaternion for a rotation of `a` degrees about a unit axis
const q = (axis, a) => {
  const s = Math.sin((a * deg) / 2);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos((a * deg) / 2)];
};
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
// Rotation about +Z by +90 swings a hanging arm (-Y) forward to +X.
// Rotation about +X by -a swings the LEFT arm (on -Z) outward/up; +a for RIGHT.

const clips = [];
function clip(name, seconds, loop, channels) {
  const anim = doc.createAnimation(name);
  for (const [node, pathName, times, values] of channels) {
    const size = pathName === "rotation" ? 4 : 3;
    if (values.length !== times.length) throw new Error(`${name}: key count mismatch`);
    const sampler = doc.createAnimationSampler()
      .setInput(doc.createAccessor().setType("SCALAR").setArray(new Float32Array(times)).setBuffer(buffer))
      .setOutput(doc.createAccessor().setType(size === 4 ? "VEC4" : "VEC3").setArray(new Float32Array(round(values.flat()))).setBuffer(buffer))
      .setInterpolation("LINEAR");
    const channel = doc.createAnimationChannel().setTargetNode(node).setTargetPath(pathName).setSampler(sampler);
    anim.addSampler(sampler).addChannel(channel);
  }
  clips.push({ name, seconds, loop });
}
const I = [0, 0, 0, 1];
const bodyAt = (y) => [0, y, 0];

clip("idle", 2.0, true, [
  [head, "rotation", [0, 0.5, 1.0, 1.5, 2.0], [I, q(X, 4), I, q(X, -4), I]],
  [armL, "rotation", [0, 1.0, 2.0], [I, q(X, -6), I]],
  [armR, "rotation", [0, 1.0, 2.0], [I, q(X, 6), I]],
]);
clip("travel", 0.8, true, [
  [body, "rotation", [0, 0.4, 0.8], [q(Z, -8), q(Z, -12), q(Z, -8)]],
  [armL, "rotation", [0, 0.4, 0.8], [q(Z, 25), q(Z, -25), q(Z, 25)]],
  [armR, "rotation", [0, 0.4, 0.8], [q(Z, -25), q(Z, 25), q(Z, -25)]],
]);
clip("point", 1.0, false, [
  [armL, "rotation", [0, 0.35, 1.0], [I, q(Z, 95), q(Z, 90)]],
  [head, "rotation", [0, 0.35, 1.0], [I, q(Z, -6), q(Z, -4)]],
]);
clip("look-hold", 1.2, false, [
  [head, "rotation", [0, 0.4, 1.2], [I, q(X, 14), q(X, 12)]],
  [body, "rotation", [0, 0.4, 1.2], [I, q(Z, -4), q(Z, -4)]],
]);
clip("speak", 0.9, false, [
  [head, "rotation", [0, 0.2, 0.45, 0.7, 0.9], [I, q(Z, 8), I, q(Z, 6), I]],
  [armR, "rotation", [0, 0.3, 0.6, 0.9], [I, q(Z, 35), q(Z, 25), I]],
]);
clip("indicate-region", 1.4, false, [
  [armL, "rotation", [0, 0.3, 0.8, 1.1, 1.4], [I, q(Z, 80), q([0.7071, 0, 0.7071], 80), q(Z, 80), q(Z, 70)]],
  [head, "rotation", [0, 0.3, 1.4], [I, q(Z, -8), q(Z, -6)]],
]);
clip("react-positive", 0.9, false, [
  [head, "rotation", [0, 0.2, 0.4, 0.6, 0.9], [I, q(Z, -14), q(Z, 6), q(Z, -10), I]],
  [body, "translation", [0, 0.25, 0.5, 0.9], [bodyAt(0), bodyAt(0.12), bodyAt(0), bodyAt(0)]],
]);
clip("react-concern", 1.5, false, [
  [head, "rotation", [0, 0.4, 1.1, 1.5], [I, q(Z, -20), q(Z, -20), I]],
  [body, "rotation", [0, 0.4, 1.1, 1.5], [I, q(Z, -6), q(Z, -6), I]],
  [armL, "rotation", [0, 0.4, 1.1, 1.5], [I, q(X, 10), q(X, 10), I]],
  [armR, "rotation", [0, 0.4, 1.1, 1.5], [I, q(X, -10), q(X, -10), I]],
]);
clip("celebrate", 1.6, false, [
  [body, "translation", [0, 0.3, 0.55, 0.8, 1.05, 1.3, 1.6],
    [bodyAt(0), bodyAt(0.35), bodyAt(0), bodyAt(0.35), bodyAt(0), bodyAt(0.1), bodyAt(0)]],
  [armL, "rotation", [0, 0.3, 1.3, 1.6], [I, q(X, -160), q(X, -160), I]],
  [armR, "rotation", [0, 0.3, 1.3, 1.6], [I, q(X, 160), q(X, 160), I]],
]);
clip("go-home", 0.8, true, [
  [body, "rotation", [0, 0.4, 0.8], [q(Z, -4), q(Z, -6), q(Z, -4)]],
  [head, "rotation", [0, 0.4, 0.8], [q(Z, 6), q(Z, 4), q(Z, 6)]],
  [armL, "rotation", [0, 0.4, 0.8], [q(Z, 15), q(Z, -15), q(Z, 15)]],
  [armR, "rotation", [0, 0.4, 0.8], [q(Z, -15), q(Z, 15), q(Z, -15)]],
]);
// the one eye clip: keys only eye nodes
clip("blink", 0.35, false, [
  [eyeL, "scale", [0, 0.12, 0.22, 0.35], [[1, 1, 1], [1, 0.1, 1], [1, 0.1, 1], [1, 1, 1]]],
  [eyeR, "scale", [0, 0.12, 0.22, 0.35], [[1, 1, 1], [1, 0.1, 1], [1, 0.1, 1], [1, 1, 1]]],
]);

// ---------------------------------------------------------------- write

const io = new NodeIO();
const glb = await io.writeBinary(doc);
mkdirSync(outDir, { recursive: true });
writeFileSync(path.join(outDir, "placeholder.glb"), glb);
writeFileSync(path.join(outDir, "placeholder-clips.json"), JSON.stringify(clips, null, 2) + "\n");
console.log(`placeholder.glb ${glb.byteLength} bytes, ${clips.length} clips`);
