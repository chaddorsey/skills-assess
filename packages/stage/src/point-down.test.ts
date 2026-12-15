// Plan 031, unit K (K3; docs/completion/031-K.md; the owner, 2026-12-15: "When Hazbot is trying to point to Next Page
// while standing at home, he points to the left instead of down. Can we have him tilt his head down slightly and move
// his hand inward to point down?"): a held point at a target well below the pointing shoulder turns the pointing arm,
// about the camera's axis, toward the target, and lets the head pitch further down; a level point is unchanged.
// Driven in Node against the same stand-in stage as gaze.test.ts and a synthetic rig with a torso, a head and a
// three-bone left arm (upper, lower, hand) whose "point" clip holds the arm out level, as Hazbot's clip does.
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { ARM_AIM_MAX, Character, HEAD_POINT_DOWN_PITCH, POINT_DOWN_MIN_ANGLE } from "./character";
import type { Stage } from "./stage";
import { REQUIRED_CLIPS, type ClipManifestEntry } from "./rig-contract";

const PPU = 40;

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

// The arm bones lie along their own +Y (as on Hazbot's rig: arm_lower_L at (0, 0.194, 0) under arm_upper_L). The clip's
// point holds the arm out level, mostly to the character's front (+X), which pointAt's three-quarter turn shows sideways
// on screen, toward the target's side (what the owner saw: "he points to the left").
const LEVEL = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, -0.3).normalize());
const HANGING = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);

function rig(withArm = true) {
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
  const torso = node("torso", scene, 0, 1.5, 0);
  const head = node("head", torso, 0, 1.1, 0);
  node("eye_L", head, 0.4, 0.5, -0.3);
  node("eye_R", head, 0.4, 0.5, 0.3);
  const tracks: THREE.KeyframeTrack[] = [];
  if (withArm) {
    const upper = node("arm_upper_L", torso, 0, 0.9, -0.5);
    upper.quaternion.copy(HANGING);
    const lower = node("arm_lower_L", upper, 0, 0.8, 0);
    node("hand_L", lower, 0, 0.8, 0);
    tracks.push(new THREE.QuaternionKeyframeTrack("arm_upper_L.quaternion", [0, 0.2], [...HANGING.toArray(), ...LEVEL.toArray()]));
  } else node("hand_L", torso, 0, 0.5, -0.8);
  node("hand_R", torso, 0, 0.5, 0.8);
  const animations = REQUIRED_CLIPS.map((name) =>
    name === "point" && withArm
      ? new THREE.AnimationClip("point", 0.2, tracks)
      : new THREE.AnimationClip(name, 1, [new THREE.VectorKeyframeTrack("hand_R.position", [0, 1], [0, 0.5, 0.8, 0, 0.6, 0.8])]),
  );
  const meta: ClipManifestEntry[] = REQUIRED_CLIPS.map((name) => ({ name, seconds: name === "point" ? 0.2 : 1, loop: name === "idle" }));
  return { gltf: { scene, animations }, meta };
}

function setup(withArm = true) {
  const s = fakeStage();
  const { gltf, meta } = rig(withArm);
  const character = new Character(s.stage, gltf, meta, { pixelHeight: 160, home: { x: 640, y: 400 } });
  return { ...s, character };
}

const run = (tick: (dt: number) => void, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) tick(1 / 60);
};

const shoulder = (c: Character) => {
  c.root.updateMatrixWorld(true);
  return (c as unknown as { stage: Stage }).stage.screenFromWorld(c.model.getObjectByName("arm_upper_L")!.getWorldPosition(new THREE.Vector3()));
};
// the angle, on screen, between shoulder->hand and shoulder->target
const aimError = (c: Character, t: { x: number; y: number }) => {
  const s = shoulder(c);
  const h = c.handPoint("L");
  let d = Math.atan2(t.y - s.y, t.x - s.x) - Math.atan2(h.y - s.y, h.x - s.x);
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d <= -Math.PI) d += 2 * Math.PI;
  return Math.abs(d);
};

describe("plan 031 K3: pointing down at a target below (Next page from home)", () => {
  it("a target well below the shoulder is a downward point; a level one, or one barely below, is not", () => {
    const { character } = setup();
    const s = shoulder(character);
    expect(character.pointsDown(s.x - 60, s.y + 200)).toBe(true);
    expect(character.pointsDown(s.x + 300, s.y + 20)).toBe(false);
    expect(character.pointsDown(s.x + 300, s.y - 100)).toBe(false);
    const edge = 300 * Math.tan(POINT_DOWN_MIN_ANGLE);
    expect(character.pointsDown(s.x + 300, s.y + edge - 2)).toBe(false);
    expect(character.pointsDown(s.x + 300, s.y + edge + 2)).toBe(true);
  });

  it("the hand swings toward a target below: the aim error falls from the clip's to near zero, within the cap", () => {
    const below = setup();
    const s = shoulder(below.character);
    const target = { x: s.x - 40, y: s.y + 220 };
    // the clip alone, for comparison: the same point on a rig whose arm turn is not applied (a level target, then
    // the error measured against the low target)
    const level = setup();
    void level.character.pointAt(target.x, s.y);
    run(level.tick, 1.5);
    const clipError = aimError(level.character, target);
    void below.character.pointAt(target.x, target.y);
    run(below.tick, 1.5);
    const after = aimError(below.character, target);
    expect(clipError).toBeGreaterThan(THREE.MathUtils.degToRad(30));
    expect(after).toBeLessThan(Math.max(THREE.MathUtils.degToRad(4), clipError - ARM_AIM_MAX + THREE.MathUtils.degToRad(1)));
    // and the hand went down, toward the target's height (the owner's "move his hand inward to point down")
    expect(below.character.handPoint("L").y).toBeGreaterThan(level.character.handPoint("L").y + 20);
  });

  it("a level point keeps the clip's arm exactly; release eases the turn back to the clip's", () => {
    const a = setup();
    const b = setup();
    const s = shoulder(a.character);
    void a.character.pointAt(s.x + 300, s.y);
    void b.character.pointAt(s.x + 300, s.y + 10);
    run(a.tick, 1);
    run(b.tick, 1);
    const ha = a.character.handPoint("L");
    const hb = b.character.handPoint("L");
    expect(Math.hypot(ha.x - hb.x, ha.y - hb.y)).toBeLessThan(1e-6);
    // a downward point, then released: the arm's quaternion returns to what the clip alone gives
    const c = setup();
    void c.character.pointAt(s.x - 40, s.y + 220);
    run(c.tick, 1.5);
    const upper = c.character.model.getObjectByName("arm_upper_L")!;
    const turned = upper.quaternion.clone();
    c.character.faceForward();
    run(c.tick, 3);
    expect(upper.quaternion.angleTo(turned)).toBeGreaterThan(THREE.MathUtils.degToRad(10));
    expect((c.character as unknown as { armAim: { a: number } }).armAim.a).toBeCloseTo(0, 4);
  });

  it("the head tilts further down for a downward point than for a gaze at the same target, within the cap", () => {
    const pointing = setup();
    const looking = setup();
    const head = (c: Character) => c.bones.head;
    const bindP = head(pointing.character).quaternion.clone();
    const bindL = head(looking.character).quaternion.clone();
    const hp = pointing.character.headPoint();
    const t = { x: hp.x + 20, y: hp.y + 400 };
    void pointing.character.pointAt(t.x, t.y);
    looking.character.lookAt(t.x, t.y);
    run(pointing.tick, 1.5);
    run(looking.tick, 1.5);
    const p = head(pointing.character).quaternion.angleTo(bindP);
    const l = head(looking.character).quaternion.angleTo(bindL);
    expect(p).toBeGreaterThan(l + THREE.MathUtils.degToRad(3));
    expect(p).toBeLessThanOrEqual(HEAD_POINT_DOWN_PITCH + THREE.MathUtils.degToRad(15) + 1e-6);
  });

  it("a rig whose hand hangs straight from the torso (no arm bone) gets no arm turn and still points", async () => {
    const { character, tick } = setup(false);
    const s = character.headPoint();
    void character.pointAt(s.x - 40, s.y + 300);
    run(tick, 1);
    expect((character as unknown as { aimBone: unknown }).aimBone).toBeNull();
  });
});
