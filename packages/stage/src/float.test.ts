// Unit E2: the float gait, driven in Node against a stand-in stage (no WebGL,
// no DOM) and a synthetic rig that has the contract's nodes and a real idle
// and travel clip. The same properties are checked in a real browser by
// e2e/stage.spec.ts.
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { Character, FLOAT_LEAN_RADIANS } from "./character";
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

const running = (c: Character, name: string) => c.actions[name]!.isRunning();

describe("float gait", () => {
  it("plays no track of the travel clip during a float, and lands the foot point within 2 px after a resize", async () => {
    const { character, tick, size } = setup();
    expect(running(character, "travel")).toBe(false);
    let arrived: boolean | null = null;
    const p = character.moveTo(900, 520); // default gait: float
    void p.then((a) => (arrived = a));
    let leaned = 0;
    let lifted = 0;
    run(
      tick,
      () => arrived !== null || character.footPoint().x > 899,
      () => {
        // sampled while the root is under way
        expect(running(character, "travel")).toBe(false);
        expect(running(character, "go-home")).toBe(false);
        expect(running(character, "idle")).toBe(true);
        leaned = Math.max(leaned, Math.abs(character.model.rotation.z));
        lifted = Math.max(lifted, character.model.position.y);
      },
    );
    expect(leaned).toBeGreaterThan(0.5 * FLOAT_LEAN_RADIANS);
    expect(leaned).toBeLessThanOrEqual(FLOAT_LEAN_RADIANS + 1e-9);
    expect(lifted).toBeGreaterThan(0);

    // the viewport is resized mid-float; the foot point still lands on the target
    size.width = 900;
    size.height = 640;
    run(tick, () => arrived !== null);
    await p;
    expect(arrived).toBe(true);
    const foot = character.footPoint();
    expect(Math.abs(foot.x - 900)).toBeLessThanOrEqual(2);
    expect(Math.abs(foot.y - 520)).toBeLessThanOrEqual(2);
    // and the lean and lift have eased away
    run(tick, () => false, () => {}, 1);
    expect(Math.abs(character.model.rotation.z)).toBeLessThan(0.01);
  });

  it("leans toward the direction of travel and faces it", () => {
    const left = setup();
    left.character.setPosition(800, 400);
    void left.character.moveTo(200, 400);
    run(left.tick, () => false, () => {}, 0.6);
    // yaw turns the model's +X (forward) toward screen left; the lean is about the model's own Z
    expect(left.character.root.rotation.y).toBeLessThan(-0.5);
    expect(left.character.model.rotation.z).toBeLessThan(0);
    const right = setup();
    right.character.setPosition(200, 400);
    void right.character.moveTo(800, 400);
    run(right.tick, () => false, () => {}, 0.6);
    expect(right.character.root.rotation.y).toBeGreaterThan(0.5);
    expect(right.character.model.rotation.z).toBeLessThan(0);
  });

  it("goHome floats too", async () => {
    const { character, tick } = setup();
    character.setPosition(700, 300);
    let arrived: boolean | null = null;
    const p = character.goHome();
    void p.then((a) => (arrived = a));
    run(tick, () => arrived !== null, () => {
      expect(running(character, "go-home")).toBe(false);
      expect(running(character, "travel")).toBe(false);
    });
    expect(await p).toBe(true);
    expect(Math.hypot(character.footPoint().x - 120, character.footPoint().y - 700)).toBeLessThanOrEqual(2);
  });

  it("does not bob or lean under reduced motion (it fades instead)", async () => {
    const { character, tick } = setup();
    character.setReducedMotion(true);
    let arrived: boolean | null = null;
    const p = character.moveTo(900, 520);
    void p.then((a) => (arrived = a));
    run(tick, () => arrived !== null, () => {
      expect(character.model.rotation.z).toBeCloseTo(0, 9);
      expect(character.model.position.y).toBe(0);
    });
    expect(await p).toBe(true);
  });
});

describe("walk gait", () => {
  it("plays the travel clip exactly as before and lands on the target", async () => {
    const { character, tick } = setup();
    let arrived: boolean | null = null;
    const p = character.moveTo(900, 520, { gait: "walk" });
    void p.then((a) => (arrived = a));
    let sawTravel = false;
    run(tick, () => arrived !== null, () => {
      sawTravel ||= running(character, "travel");
      expect(character.model.rotation.z).toBeCloseTo(0, 9);
    });
    expect(sawTravel).toBe(true);
    expect(await p).toBe(true);
    expect(Math.abs(character.footPoint().x - 900)).toBeLessThanOrEqual(2);
    expect(Math.abs(character.footPoint().y - 520)).toBeLessThanOrEqual(2);
  });

  it("goHome with the walk gait uses the go-home clip", () => {
    const { character, tick } = setup();
    character.setPosition(700, 300);
    void character.goHome({ gait: "walk" });
    let sawGoHome = false;
    run(tick, () => false, () => {
      sawGoHome ||= running(character, "go-home");
    }, 0.5);
    expect(sawGoHome).toBe(true);
  });
});
