// Gaze, driven in Node against a stand-in stage (no WebGL, no DOM) and a
// synthetic rig whose eyes are children of the head and whose clips never key
// the head. e2e/gaze-shots.spec.ts checks the same on the real GLB, in a
// browser, and captures the face for a person to look at.
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { Character } from "./character";
import type { Stage } from "./stage";
import { REQUIRED_CLIPS, type ClipManifestEntry } from "./rig-contract";

const PPU = 40;

// Stage's own mapping: world origin at the viewport's top-left, screen right = world -Z.
function fakeStage() {
  const updatables = new Set<{ update(dt: number): void }>();
  const stage = {
    scene: new THREE.Scene(),
    pixelsPerUnit: PPU,
    width: 1280,
    height: 800,
    worldFromScreen: (px: number, py: number) => new THREE.Vector3(0, -py / PPU, -px / PPU),
    screenFromWorld: (v: THREE.Vector3) => ({ x: -v.z * PPU, y: -v.y * PPU }),
    add: (u: { update(dt: number): void }) => void updatables.add(u),
    remove: (u: { update(dt: number): void }) => void updatables.delete(u),
  };
  const tick = (dt: number) => {
    for (const u of [...updatables]) u.update(dt);
  };
  return { stage: stage as unknown as Stage, tick };
}

function rig() {
  const scene = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, 3.7, 1), new THREE.MeshBasicMaterial());
  body.position.y = 1.85;
  scene.add(body);
  const node = (name: string, parent: THREE.Object3D, x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.name = name;
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  // a head with a non-trivial bind rotation, so frames are not all aligned
  const head = node("head", scene, 0, 2.6, 0);
  head.quaternion.setFromEuler(new THREE.Euler(0.3, -0.2, 0.1));
  for (const [name, z] of [["eye_L", -0.3], ["eye_R", 0.3]] as const) {
    const p = head.worldToLocal(new THREE.Vector3(0.4, 3.1, z));
    node(name, head, p.x, p.y, p.z);
  }
  node("hand_L", scene, 0, 1.5, -0.8);
  node("hand_R", scene, 0, 1.5, 0.8);
  // every clip keys a hand only: nothing keys the head
  const clip = (name: string, n: string) =>
    new THREE.AnimationClip(name, 1, [new THREE.VectorKeyframeTrack(`${n}.position`, [0, 0.5, 1], [0, 1.5, 0, 0, 1.8, 0, 0, 1.5, 0])]);
  const animations = REQUIRED_CLIPS.map((name, i) => clip(name, i % 2 ? "hand_L" : "hand_R"));
  const meta: ClipManifestEntry[] = REQUIRED_CLIPS.map((name) => ({ name, seconds: 1, loop: name === "idle" }));
  return { gltf: { scene, animations }, meta };
}

function setup() {
  const s = fakeStage();
  const { gltf, meta } = rig();
  const character = new Character(s.stage, gltf, meta, { pixelHeight: 160, home: { x: 640, y: 600 } });
  return { ...s, character };
}

const run = (tick: (dt: number) => void, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) tick(1 / 60);
};

// An eye's displacement from rest, in world space.
function eyeShift(c: Character, n: "eye_L" | "eye_R"): THREE.Vector3 {
  c.root.updateMatrixWorld(true);
  const b = c.bones[n];
  const rest = b.parent!.localToWorld((b.userData.restPosition as THREE.Vector3).clone());
  return b.getWorldPosition(new THREE.Vector3()).sub(rest);
}

describe("gaze", () => {
  it("slides both eyes by exactly the same offset, toward the target, and never rotates them", () => {
    const { character, tick } = setup();
    const restQ = character.bones.eye_L.quaternion.clone();
    const headPt = character.headPoint();
    character.lookAt(10, headPt.y); // far screen-left
    run(tick, 1);
    const L = character.bones.eye_L.position.clone().sub(character.bones.eye_L.userData.restPosition as THREE.Vector3);
    const R = character.bones.eye_R.position.clone().sub(character.bones.eye_R.userData.restPosition as THREE.Vector3);
    expect(L.length()).toBeGreaterThan(0);
    expect(L.toArray()).toEqual(R.toArray());
    // screen-left is world +Z here; the eyes moved that way, not up or down
    const w = eyeShift(character, "eye_L");
    expect(w.z).toBeGreaterThan(0);
    expect(Math.abs(w.y)).toBeLessThan(0.2 * w.z);
    expect(character.bones.eye_L.quaternion.angleTo(restQ)).toBeLessThan(1e-9);
    expect(character.bones.eye_R.quaternion.angleTo(restQ)).toBeLessThan(1e-9);

    // up-right: the eyes rise and go right
    character.lookAt(1270, 0);
    run(tick, 1);
    const w2 = eyeShift(character, "eye_R");
    expect(w2.z).toBeLessThan(0);
    expect(w2.y).toBeGreaterThan(0);
    expect(eyeShift(character, "eye_L").distanceTo(w2)).toBeLessThan(1e-9);
  });

  it("turns the head toward the target without accumulating when no clip keys the head, and returns to rest", () => {
    const { character, tick } = setup();
    const head = character.bones.head;
    const bind = head.quaternion.clone();
    character.lookAt(1270, character.headPoint().y); // far screen-right
    run(tick, 1);
    const settled = head.quaternion.clone();
    const turned = settled.angleTo(bind);
    expect(turned).toBeGreaterThan(THREE.MathUtils.degToRad(8));
    expect(turned).toBeLessThanOrEqual(THREE.MathUtils.degToRad(18));
    // the face (+X) swings toward screen-right (world -Z)
    const face = new THREE.Vector3(1, 0, 0).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
    const faceBind = new THREE.Vector3(1, 0, 0).applyQuaternion(bind);
    expect(face.z).toBeLessThan(faceBind.z);
    // hold the gaze for 20 s more (1200 frames): a per-frame offset that
    // accumulated would pass the cap within a few frames; this one stays
    // within a hair of where it settled (the ambient bob moves the head a
    // little relative to the target)
    let worst = 0;
    for (let i = 0; i < 1200; i++) {
      tick(1 / 60);
      worst = Math.max(worst, head.quaternion.angleTo(settled));
      expect(head.quaternion.angleTo(bind)).toBeLessThanOrEqual(THREE.MathUtils.degToRad(15) + 1e-6);
    }
    expect(worst).toBeLessThan(THREE.MathUtils.degToRad(0.5));

    character.clearGaze();
    run(tick, 2);
    expect(head.quaternion.angleTo(bind)).toBeLessThan(1e-6);
    expect(eyeShift(character, "eye_L").length()).toBeLessThan(1e-9);
  });

  it("keeps the eyes sliding but does not turn the head under reduced motion", () => {
    const { character, tick } = setup();
    character.setReducedMotion(true);
    const bind = character.bones.head.quaternion.clone();
    character.lookAt(10, 0);
    run(tick, 1);
    expect(character.bones.head.quaternion.angleTo(bind)).toBeLessThan(1e-9);
    expect(eyeShift(character, "eye_L").length()).toBeGreaterThan(0);
  });
});

// Plan 031, unit G (G4; the owner, 2026-12-15: "can he look upward? Turn his head sideways-up?"): a held point at a
// target above the head pitches the head up further than a point at a level target, and the point's end takes it back.
describe("plan 031 G4: the upward look while pointing above", () => {
  const settle = (above: boolean) => {
    const { character, tick } = setup();
    const head = character.bones.head;
    const bind = head.quaternion.clone();
    const hp = character.headPoint();
    void character.pointAt(hp.x + 300, above ? hp.y - 400 : hp.y + 50);
    run(tick, 1.5);
    return { character, tick, head, bind };
  };
  it("turns the head further when the pointed target is above than when it is level, within the caps", () => {
    const above = settle(true);
    const level = settle(false);
    const a = above.head.quaternion.angleTo(above.bind);
    expect(a).toBeGreaterThan(level.head.quaternion.angleTo(level.bind) + THREE.MathUtils.degToRad(5));
    expect(a).toBeLessThanOrEqual(THREE.MathUtils.degToRad(20) + THREE.MathUtils.degToRad(15) + 1e-6);
  });
  it("ends with the point: faceForward() takes the head back to rest", () => {
    const s = settle(true);
    s.character.faceForward();
    run(s.tick, 2);
    expect(s.head.quaternion.angleTo(s.bind)).toBeLessThan(1e-6);
  });
});
