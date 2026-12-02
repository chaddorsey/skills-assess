// Unit tests for FamilyCharacter, SignProp and ScreenCard (plan Unit F2), in
// Node: the mannequin GLB is parsed with three.js and driven frame by frame on
// a stand-in for the Stage (no WebGL, no DOM). Board faces are given as
// textures so no canvas is needed. The on-screen metrics are in
// e2e/family.spec.ts; these check the logic underneath them.
import { beforeEach, describe, expect, it } from "vitest";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Stage } from "./stage";
import type { Character } from "./character";
import type { ClipManifestEntry } from "./rig-contract";
import { FamilyCharacter, VISOR_MATERIALS, posedVertices, rectOf, rectsIntersect, type FamilyManifest } from "./family-character";
import { SIGN_DEFAULTS, SignProp } from "./sign-prop";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const dir = join(repo, "assets", "family", "mannequin");
const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")) as FamilyManifest;
const clips = JSON.parse(readFileSync(join(dir, "clips.json"), "utf8")) as ClipManifestEntry[];
const glb = readFileSync(join(dir, manifest.glb));

function fakeStage(): Stage {
  const ppu = 40;
  return {
    scene: new THREE.Scene(),
    width: 1280,
    height: 800,
    pixelsPerUnit: ppu,
    worldFromScreen: (px: number, py: number) => new THREE.Vector3(0, -py / ppu, -px / ppu),
    screenFromWorld: (v: THREE.Vector3) => ({ x: -v.z * ppu, y: -v.y * ppu }),
    add() {},
    remove() {},
  } as unknown as Stage;
}

async function mannequin(): Promise<FamilyCharacter> {
  const gltf: GLTF = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), "");
  return new FamilyCharacter(fakeStage(), gltf, clips, manifest, { home: { x: 600, y: 600 } });
}

const tick = (c: FamilyCharacter, frames: number) => {
  for (let i = 0; i < frames; i++) c.update(1 / 60);
  c.model.updateMatrixWorld(true);
};
async function run<T>(c: FamilyCharacter, p: Promise<T>, max = 600): Promise<{ settled: boolean; value?: T }> {
  let settled = false;
  let value: T | undefined;
  void p.then((v) => {
    settled = true;
    value = v;
  });
  for (let i = 0; i < max && !settled; i++) {
    c.update(1 / 60);
    await Promise.resolve();
    await Promise.resolve();
  }
  c.model.updateMatrixWorld(true);
  return { settled, value };
}
const node = (c: FamilyCharacter, n: string) => c.model.getObjectByName(n)!;
const trackValue = (c: FamilyCharacter, clip: string, track: string, t: number): number[] => {
  const tr = c.actions[clip]!.getClip().tracks.find((x) => x.name === track)!;
  return Array.from((tr as unknown as { createInterpolant(): THREE.Interpolant }).createInterpolant().evaluate(t) as ArrayLike<number>);
};
const close = (a: ArrayLike<number>, b: ArrayLike<number>, eps = 1e-5) => {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(Math.abs(a[i]! - b[i]!)).toBeLessThan(eps);
};
const faces = () => ({ front: new THREE.Texture(), back: new THREE.Texture() });
const worldOf = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

let c: FamilyCharacter;
beforeEach(async () => {
  c = await mannequin();
});

describe("FamilyCharacter: size", () => {
  it("sizes by pixels per GLB unit times the manifest scale, not by the bounding box", () => {
    c.setUnitPixels(79.68);
    expect(c.root.scale.x).toBeCloseTo((79.68 * manifest.scale) / 40, 10);
    // the mannequin's box is shorter than Hazbot's; its pixel height is NOT 160
    expect(c.pixelHeight).toBeCloseTo(79.68 * manifest.scale * c.modelHeight, 10);
  });

  it("sizeLike takes the reference's pixels per unit", () => {
    c.sizeLike({ pixelHeight: 160, modelHeight: 2 } as Character);
    expect(c.unitPixels).toBe(80);
    expect(c.root.scale.x).toBeCloseTo(2, 10);
  });
});

describe("FamilyCharacter: sign clips over the body clips", () => {
  it("plays only the holding arm's tracks of sign-hold; the body clip drives the other arm", () => {
    void c.playSign("sign-hold", "R", { loop: true });
    tick(c, 30); // 0.5 s
    close(node(c, "arm_upper_R").quaternion.toArray(), trackValue(c, "sign-hold", "arm_upper_R.quaternion", 0.5));
    close(node(c, "arm_upper_L").quaternion.toArray(), trackValue(c, "idle", "arm_upper_L.quaternion", 0.5));
  });

  it("holds a one-shot's last pose against the body clip under it", () => {
    void c.playSign("rest-sign", "R");
    tick(c, 120);
    const end = manifest.clips["rest-sign"]!.seconds;
    close(node(c, "arm_upper_R").quaternion.toArray(), trackValue(c, "rest-sign", "arm_upper_R.quaternion", end));
    close(node(c, "hand_R").quaternion.toArray(), trackValue(c, "rest-sign", "hand_R.quaternion", end));
  });

  it("resolves a superseded clip false and a finished one true", async () => {
    const first = c.playSign("produce-sign", "R");
    const second = c.playSign("produce-sign", "L");
    expect(await first).toBe(false);
    expect(await run(c, second)).toEqual({ settled: true, value: true });
  });

  it("stopSign puts the bones it moved back to rest", () => {
    const rest = node(c, "hand_R").quaternion.clone();
    void c.playSign("sign-hold", "R", { loop: true });
    tick(c, 10);
    expect(node(c, "hand_R").quaternion.angleTo(rest)).toBeGreaterThan(0.01);
    c.stopSign();
    expect(node(c, "hand_R").quaternion.angleTo(rest)).toBeLessThan(1e-6);
  });

  it("plays swap-hands backwards for left to right", () => {
    void c.playSign("swap-hands", "both", { reverse: true });
    expect(c.signProgress()).toBe(0);
    tick(c, 1);
    expect(c.signProgress()!).toBeGreaterThan(0);
    // started from the clip's END pose
    const end = manifest.clips["swap-hands"]!.seconds;
    tick(c, 0);
    close(node(c, "arm_upper_L").quaternion.toArray(), trackValue(c, "swap-hands", "arm_upper_L.quaternion", end - 1 / 60), 1e-4);
  });
});

describe("ScreenCard", () => {
  const hide = manifest.face.hide_nodes;
  const card = manifest.face.card.node;

  it("showCard: the face parts at scale 0, the card at 1; hideCard restores them", () => {
    expect(node(c, card).scale.toArray()).toEqual([0, 0, 0]);
    c.showCard(new THREE.Texture());
    tick(c, 2);
    for (const n of hide) expect(node(c, n).scale.toArray()).toEqual([0, 0, 0]);
    expect(node(c, card).scale.toArray()).toEqual([1, 1, 1]);
    expect(c.card.material.map).not.toBeNull();
    c.hideCard();
    for (const n of hide) close(node(c, n).scale.toArray(), [1, 1, 1], 1e-6);
    expect(node(c, card).scale.toArray()).toEqual([0, 0, 0]);
    expect(c.card.material.map).toBeNull();
  });

  it("suspends blink while the card shows, and a blink already running cannot bring the eyes back", () => {
    void c.play("blink");
    tick(c, 2);
    expect(c.actions.blink!.isRunning()).toBe(true);
    c.showCard(new THREE.Texture());
    expect(c.actions.blink!.isRunning()).toBe(false);
    void c.play("blink");
    expect(c.actions.blink!.isRunning()).toBe(false);
    for (let i = 0; i < 400; i++) {
      tick(c, 1);
      expect(c.actions.blink!.isRunning()).toBe(false);
      expect(node(c, "eye_L").scale.toArray()).toEqual([0, 0, 0]);
    }
    c.hideCard();
    void c.play("blink");
    expect(c.actions.blink!.isRunning()).toBe(true);
  });
});

describe("SignProp", () => {
  it("produce: attaches to the default hand's socket, grows in, then holds; the grip point is the socket", async () => {
    const { sign, done } = c.produceSign(faces());
    expect(sign.holder.parent!.name).toBe(manifest.sign.sockets[manifest.sign.default_hand]);
    expect(await run(c, done)).toEqual({ settled: true, value: true });
    expect(sign.state).toBe("hold");
    expect(c.signClip).toBe("sign-hold");
    tick(c, 1);
    expect(sign.gripPoint().distanceTo(worldOf(c.grip("R")))).toBeLessThan(1e-9);
    // the pole runs along the socket's +Y; the board faces the character's front
    const poleAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(sign.pole.getWorldQuaternion(new THREE.Quaternion()));
    const socketAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(c.grip("R").getWorldQuaternion(new THREE.Quaternion()));
    expect(poleAxis.angleTo(socketAxis)).toBeLessThan(1e-6);
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(sign.board.getWorldQuaternion(new THREE.Quaternion()));
    expect(normal.angleTo(new THREE.Vector3(1, 0, 0))).toBeLessThan(0.02);
  });

  it("thrust slides the pole up through the fist with the telescope, then holds again", async () => {
    const { sign, done } = c.produceSign(faces());
    await run(c, done);
    let maxSlide = 0;
    let maxTele = 0;
    const p = sign.thrust();
    let settled = false;
    void p.then(() => (settled = true));
    for (let i = 0; i < 200 && !settled; i++) {
      c.update(1 / 60);
      await Promise.resolve();
      await Promise.resolve();
      maxSlide = Math.max(maxSlide, sign.slider.position.y);
      maxTele = Math.max(maxTele, c.telescopeExtension("R"));
    }
    expect(await p).toBe(true);
    expect(maxTele).toBeGreaterThan(0.97);
    expect(maxSlide).toBeGreaterThan(0.97 * SIGN_DEFAULTS.thrustSlide);
    expect(sign.slider.position.y).toBe(0);
    expect(sign.state).toBe("hold");
    expect(c.signClip).toBe("sign-hold");
    expect(c.telescopeExtension("R")).toBeLessThan(1e-3);
  });

  it("under reduced motion, thrust does nothing and the sign stays in the hold", async () => {
    const { sign, done } = c.produceSign(faces());
    await run(c, done);
    c.setReducedMotion(true);
    expect(await sign.thrust()).toBe(false);
    tick(c, 60);
    expect(sign.state).toBe("hold");
    expect(c.signClip).toBe("sign-hold");
    expect(c.telescopeExtension("R")).toBe(0);
  });

  it("swapHands moves the pole to the other socket, and back", async () => {
    const { sign, done } = c.produceSign(faces());
    await run(c, done);
    expect(await run(c, sign.swapHands())).toEqual({ settled: true, value: true });
    expect(sign.hand).toBe("L");
    expect(sign.holder.parent).toBe(c.grip("L"));
    tick(c, 30);
    expect(sign.gripPoint().distanceTo(worldOf(c.grip("L")))).toBeLessThan(1e-4);
    expect(await run(c, sign.swapHands())).toEqual({ settled: true, value: true });
    expect(sign.holder.parent).toBe(c.grip("R"));
  });

  it("flip shows the other face; rest and raise go down and back up", async () => {
    const { sign, done } = c.produceSign(faces());
    await run(c, done);
    expect(await run(c, sign.flip())).toEqual({ settled: true, value: true });
    expect(sign.flipped).toBe(true);
    tick(c, 1);
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(sign.board.getWorldQuaternion(new THREE.Quaternion()));
    expect(normal.x).toBeLessThan(-0.99); // the back face is toward the viewer
    expect(await run(c, sign.rest())).toEqual({ settled: true, value: true });
    expect(sign.state).toBe("rest");
    expect(await run(c, sign.raise())).toEqual({ settled: true, value: true });
    expect(sign.state).toBe("hold");
  });

  it("a later op supersedes an earlier one", async () => {
    const { sign, done } = c.produceSign(faces());
    await run(c, done);
    const thrust = sign.thrust();
    tick(c, 5);
    const swap = sign.swapHands();
    expect(await thrust).toBe(false);
    expect((await run(c, swap)).value).toBe(true);
    expect(sign.slider.position.y).toBe(0);
  });

  it("board size is cells x cell size; a 3x1 board is three 1x1 boards wide", () => {
    const one = new SignProp(c, faces());
    const w1 = one.boardSize.width;
    const three = new SignProp(c, { ...faces(), cols: 3 });
    expect(three.boardSize.width).toBeCloseTo(3 * w1, 12);
    expect(three.boardSize.height).toBeCloseTo(one.boardSize.height, 12);
    expect(c.sign).toBe(three); // a new sign replaces the old one
  });

  it("stance sets how high on the pole the hand sits", () => {
    const sign = new SignProp(c, { ...faces(), stance: 0.3 });
    const y0 = sign.board.position.y;
    sign.setStance(0.5);
    expect(sign.board.position.y).toBeCloseTo(y0 - (0.5 - 0.3) * sign.poleLength, 10);
    expect(sign.getStance()).toBe(0.5);
  });

  it("stow hides the sign and returns the arm to rest", async () => {
    const { sign, done } = c.produceSign(faces());
    await run(c, done);
    sign.stow();
    expect(sign.holder.visible).toBe(false);
    expect(c.signClip).toBeNull();
  });
});

describe("SignProp: per-character geometry from the sidecar (Amendment F3-a)", () => {
  it("puts the board's bottom edge sign.clear.pole_length above the fist, and leans by sign.clear.tilt_deg", () => {
    const clear = manifest.sign.clear!;
    expect(clear.pole_length).toBeGreaterThan(0);
    const sign = new SignProp(c, faces());
    const bottom = sign.board.position.y - sign.boardSize.height / 2;
    expect(bottom).toBeCloseTo(clear.pole_length!, 10);
    expect(sign.tilt).toBeCloseTo(THREE.MathUtils.degToRad(clear.tilt_deg ?? 0), 12);
    // the pole below the fist stays longer than the thrust's slide
    expect(sign.getStance() * sign.poleLength).toBeGreaterThan(sign.thrustSlide);
  });

  it("leans the pole outward about the front axis, toward the holding hand's side", async () => {
    for (const hand of ["R", "L"] as const) {
      const sign = new SignProp(c, { ...faces(), tiltDeg: 9 });
      await run(c, sign.produce(hand));
      tick(c, 30);
      const pole = new THREE.Vector3(0, 1, 0).applyQuaternion(sign.pole.getWorldQuaternion(new THREE.Quaternion()));
      const socket = new THREE.Vector3(0, 1, 0).applyQuaternion(c.grip(hand).getWorldQuaternion(new THREE.Quaternion()));
      expect(THREE.MathUtils.radToDeg(pole.angleTo(socket))).toBeCloseTo(9, 1); // the socket axis is a hair off perpendicular to the front axis
      // model +Z is the right hand's side; the character faces +X at rest here
      expect(Math.sign(pole.z)).toBe(hand === "R" ? 1 : -1);
      expect(sign.gripPoint().distanceTo(worldOf(c.grip(hand)))).toBeLessThan(1e-9);
      sign.dispose();
    }
  });
});

describe("posedVertices (the visor's bounds)", () => {
  it("bounds every skinned vertex of the visor glass, posed mid-clip, within 1e-6", () => {
    c.root.rotation.y = 0.4; // turned, so the box is not axis-aligned in world
    void c.play("react-surprise");
    tick(c, 5);
    const points = posedVertices(c.model, VISOR_MATERIALS);
    expect(points).toHaveLength(16); // two meshes, each rigid to one bone: 8 box corners each
    const box = new THREE.Box3().setFromPoints(points);
    expect(box.isEmpty()).toBe(false);
    let n = 0;
    c.model.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh;
      if (!mesh.isSkinnedMesh || !VISOR_MATERIALS.includes((mesh.material as THREE.Material).name as "screen")) return;
      const pos = mesh.geometry.getAttribute("position");
      for (let i = 0; i < pos.count; i++) {
        const v = mesh.applyBoneTransform(i, new THREE.Vector3().fromBufferAttribute(pos, i)).applyMatrix4(mesh.matrixWorld);
        expect(box.clone().expandByScalar(1e-6).containsPoint(v)).toBe(true);
        n++;
      }
    });
    expect(n).toBeGreaterThan(8);
  });
});

describe("stowed props (Amendment F3-b), on the chick", () => {
  const chickDir = join(repo, "assets", "family", "chick");
  it("starts a clip that shows a prop with no cross-fade, other clips as before; the prop is never culled", async () => {
    const cm = JSON.parse(readFileSync(join(chickDir, "manifest.json"), "utf8")) as FamilyManifest;
    const cc = JSON.parse(readFileSync(join(chickDir, "clips.json"), "utf8")) as ClipManifestEntry[];
    const bytes = readFileSync(join(chickDir, cm.glb));
    const gltf = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
    const chick = new FamilyCharacter(fakeStage(), gltf, cc, cm, {});
    const [propName, prop] = Object.entries(cm.props!)[0]!;
    for (const clip of prop.clips) expect(chick.showsProp(clip)).toBe(true);
    expect(chick.showsProp("celebrate")).toBe(false);
    void chick.play(prop.clips[0]!);
    chick.update(1 / 60);
    expect(chick.actions[prop.clips[0]!]!.getEffectiveWeight()).toBe(1);
    expect(chick.model.getObjectByName(prop.bone)!.scale.x).toBeGreaterThan(prop.shown_scale * 0.5);
    void chick.play("celebrate");
    chick.update(1 / 60);
    expect(chick.actions.celebrate!.getEffectiveWeight()).toBeLessThan(1);
    chick.model.getObjectByName(propName)!.traverse((o) => expect(o.frustumCulled).toBe(false));
  });
});

describe("rectangles", () => {
  it("rectOf bounds points; rectsIntersect ignores touching edges", () => {
    const a = rectOf([{ x: 0, y: 0 }, { x: 10, y: 5 }]);
    expect(a).toEqual({ x: 0, y: 0, w: 10, h: 5 });
    expect(rectsIntersect(a, { x: 10, y: 0, w: 5, h: 5 })).toBe(false);
    expect(rectsIntersect(a, { x: 9, y: 4, w: 5, h: 5 })).toBe(true);
  });
});
