// The lost point hold (plan 004, docs/completion/M3a.md "Third whole-file run and a pose probe";
// amendment 99): a held point must survive the arrival of a move that was still in flight when the
// point began. The dispatcher abandons a realiser after 20 s (DEFAULT_MAX_REALISE_MS), so under a
// stalled page the next queued action, a point, can start while the previous move is still flying.
// Before the fix, the flight's arrival settle reset the facing to the front and faded the idle base
// back in over the held clip, and the hand fell back toward the body.
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { Character } from "./character";
import type { Stage } from "./stage";
import { REQUIRED_CLIPS, type ClipManifestEntry } from "./rig-contract";

const PPU = 40;

// What Character uses of Stage, with Stage's own mapping (world origin at the
// viewport's top-left, screen right = world -Z). `size` stands in for the
// viewport: changing it is a resize.
function fakeStage() {
  const size = { width: 1280, height: 800 };
  const updatables = new Set<{ update(dt: number): void }>();
  const stage = {
    scene: new THREE.Scene(),
    pixelsPerUnit: PPU,
    get width() {
      return size.width;
    },
    get height() {
      return size.height;
    },
    worldFromScreen: (px: number, py: number) => new THREE.Vector3(0, -py / PPU, -px / PPU),
    screenFromWorld: (v: THREE.Vector3) => ({ x: -v.z * PPU, y: -v.y * PPU }),
    add: (u: { update(dt: number): void }) => void updatables.add(u),
    remove: (u: { update(dt: number): void }) => void updatables.delete(u),
  };
  const tick = (dt: number) => {
    for (const u of [...updatables]) u.update(dt);
  };
  return { stage: stage as unknown as Stage, tick, size };
}

function rig() {
  const scene = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, 3.7, 1), new THREE.MeshBasicMaterial());
  body.position.y = 1.85;
  scene.add(body);
  const nodes: Record<string, THREE.Object3D> = {};
  for (const n of ["head", "eye_L", "eye_R", "hand_L", "hand_R"]) {
    const o = new THREE.Object3D();
    o.name = n;
    o.position.set(0.2, 2 + (n === "head" ? 1 : 0), 0);
    scene.add(o);
    nodes[n] = o;
  }
  const clip = (name: string, node: string, y: number) =>
    new THREE.AnimationClip(name, 1, [new THREE.VectorKeyframeTrack(`${node}.position`, [0, 0.5, 1], [0.2, 2, 0, 0.2, 2 + y, 0, 0.2, 2, 0])]);
  const animations = REQUIRED_CLIPS.map((name, i) => clip(name, i % 2 ? "hand_L" : "hand_R", 0.3));
  // travel is the limb cycle; idle is a different node's breathing
  animations[REQUIRED_CLIPS.indexOf("travel")] = clip("travel", "hand_L", 0.6);
  animations[REQUIRED_CLIPS.indexOf("idle")] = clip("idle", "hand_R", 0.1);
  const meta: ClipManifestEntry[] = REQUIRED_CLIPS.map((name) => ({ name, seconds: 1, loop: name === "idle" || name === "travel" }));
  return { gltf: { scene, animations }, meta };
}

function setup() {
  const s = fakeStage();
  const { gltf, meta } = rig();
  const character = new Character(s.stage, gltf, meta, { pixelHeight: 160, home: { x: 120, y: 700 } });
  return { ...s, character };
}

// Run the stage clock until `done` is true or `limit` seconds pass.
function run(tick: (dt: number) => void, done: () => boolean, onFrame: () => void = () => {}, limit = 20): void {
  for (let t = 0; t < limit && !done(); t += 1 / 60) {
    tick(1 / 60);
    onFrame();
  }
}

// The weight the mixer gives an action this frame (0 when it is not running).
const weight = (c: Character, name: string) => {
  const a = c.actions[name]!;
  return a.isRunning() || a.paused ? a.getEffectiveWeight() : 0;
};

describe("held point", () => {
  it("survives the arrival of a move that was still flying when the point began", () => {
    const { character, tick } = setup();
    const p = character.moveTo(900, 520); // float; the arrival settle comes at the end
    void p;
    // fly part of the way, then point while the move is still under way
    for (let i = 0; i < 20; i++) tick(1 / 60);
    void character.pointAt(1200, 300);
    const facingAtPoint = () => character.root.rotation.y;
    // run until the move has arrived and settled, then a little longer
    run(tick, () => false, () => {}, 12);
    expect(weight(character, "point")).toBeCloseTo(1, 5);
    expect(weight(character, "idle")).toBeCloseTo(0, 5);
    // still turned three-quarters toward the target (pointAt's 0.38 pi), not back to the front
    expect(Math.abs(facingAtPoint())).toBeGreaterThan(0.3 * Math.PI);
  });

  it("survives the arrival of a walk too, where the base would fade idle back in", () => {
    const { character, tick } = setup();
    void character.moveTo(900, 520, { gait: "walk" });
    for (let i = 0; i < 20; i++) tick(1 / 60);
    void character.pointAt(1200, 300);
    run(tick, () => false, () => {}, 12);
    expect(weight(character, "point")).toBeCloseTo(1, 5);
    expect(weight(character, "idle")).toBeCloseTo(0, 5);
    expect(weight(character, "travel")).toBeCloseTo(0, 5);
    expect(Math.abs(character.root.rotation.y)).toBeGreaterThan(0.3 * Math.PI);
  });

  it("still returns to idle, facing front, when the hold is released", () => {
    const { character, tick } = setup();
    void character.moveTo(900, 520);
    for (let i = 0; i < 20; i++) tick(1 / 60);
    void character.pointAt(1200, 300);
    run(tick, () => false, () => {}, 12);
    character.release();
    run(tick, () => false, () => {}, 2);
    expect(weight(character, "point")).toBeCloseTo(0, 5);
    expect(weight(character, "idle")).toBeCloseTo(1, 5);
  });
});
