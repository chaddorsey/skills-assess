// Unit tests for the family-ready pass (plan "Family-ready pass", owner
// decisions FR-1, FR-2 and task A4), in Node on the real characters: GLBs
// parsed with three.js and driven frame by frame on a stand-in Stage, as in
// family-character.test.ts. On-screen checks are in e2e/family-ready.spec.ts.
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Stage } from "./stage";
import type { ClipManifestEntry } from "./rig-contract";
import { FamilyCharacter, LEAVE_FADE_SECONDS, type FamilyManifest } from "./family-character";
import { SignProp } from "./sign-prop";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const PPU = 40;
function fakeStage(): Stage {
  return {
    scene: new THREE.Scene(),
    width: 1280,
    height: 800,
    pixelsPerUnit: PPU,
    worldFromScreen: (px: number, py: number) => new THREE.Vector3(0, -py / PPU, -px / PPU),
    screenFromWorld: (v: THREE.Vector3) => ({ x: -v.z * PPU, y: -v.y * PPU }),
    add() {},
    remove() {},
  } as unknown as Stage;
}
async function load(id: string): Promise<FamilyCharacter> {
  const dir = join(repo, "assets", "family", id);
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")) as FamilyManifest;
  const clips = JSON.parse(readFileSync(join(dir, "clips.json"), "utf8")) as ClipManifestEntry[];
  const glb = readFileSync(join(dir, manifest.glb));
  const gltf: GLTF = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), "");
  const c = new FamilyCharacter(fakeStage(), gltf, clips, manifest, { home: { x: 900, y: 600 } });
  c.setBase("eager-idle", 0);
  return c;
}
async function run<T>(c: FamilyCharacter, p: Promise<T>, max = 1200): Promise<{ settled: boolean; value?: T; frames: number }> {
  let settled = false;
  let value: T | undefined;
  void p.then((v) => {
    settled = true;
    value = v;
  });
  let frames = 0;
  for (; frames < max && !settled; frames++) {
    c.update(1 / 60);
    await Promise.resolve();
    await Promise.resolve();
  }
  c.model.updateMatrixWorld(true);
  return { settled, value, frames };
}
const tick = (c: FamilyCharacter, n: number) => {
  for (let i = 0; i < n; i++) c.update(1 / 60);
  c.model.updateMatrixWorld(true);
};
const lowestFootY = (c: FamilyCharacter) => {
  c.model.updateMatrixWorld(true);
  return Math.min(...["foot_L", "foot_R"].map((n) => c.model.getObjectByName(n)!.getWorldPosition(new THREE.Vector3()).y));
};
const ANIMALS = ["chick", "crocodile", "rabbit"] as const;

describe("FR-2: the ambient bob moves the upper body only", () => {
  for (const id of [...ANIMALS, "mannequin"]) {
    it(`${id}: feet stay put over 4 s of eager-idle with the bob on; the head still bobs`, async () => {
      const c = await load(id);
      tick(c, 120); // let the bob amplitude ease in
      const feet: number[] = [];
      const head: number[] = [];
      const modelY: number[] = [];
      // the eager-idle clip itself may shift weight between feet; compare against the same clip without the bob
      const r = await load(id);
      r.setReducedMotion(true);
      tick(r, 120);
      for (let i = 0; i < 240; i++) {
        tick(c, 1);
        tick(r, 1);
        feet.push(lowestFootY(c) - lowestFootY(r));
        head.push(c.model.getObjectByName("head")!.getWorldPosition(new THREE.Vector3()).y - r.model.getObjectByName("head")!.getWorldPosition(new THREE.Vector3()).y);
        modelY.push(c.model.position.y);
      }
      const span = (a: number[]) => Math.max(...a) - Math.min(...a);
      expect(Math.max(...feet.map(Math.abs)) * PPU).toBeLessThan(0.01); // px on the stand-in stage
      expect(Math.max(...modelY.map(Math.abs))).toBe(0);
      expect(span(head) * PPU).toBeGreaterThan(0.3); // the bob is still there, above the hips
    });
  }
});

describe("FR-1: the board stays level while the pole leans", () => {
  for (const id of ANIMALS) {
    it(`${id}: in sign-hold the pole leans by tilt_deg and the board's top edge is level within 0.5 deg, either hand`, async () => {
      const c = await load(id);
      const tilt = c.signClear?.tilt_deg ?? 0;
      expect(tilt).toBeGreaterThan(0);
      const s = new SignProp(c, { cols: 3, rows: 1, front: new THREE.Texture(), back: new THREE.Texture() });
      for (const hand of ["R", "L"] as const) {
        if (hand === "L") expect((await run(c, s.swapHands())).value).toBe(true);
        else expect((await run(c, s.produce("R"))).value).toBe(true);
        let worstBoard = 0;
        let leastPole = 90;
        for (let i = 0; i < 90; i++) {
          tick(c, 1);
          const k = s.boardCorners();
          // corners 0..7: sx-major; top-left-front = (-,+,+) index 3, top-right-front = (+,+,+) index 7
          const a = k[3]!, b = k[7]!;
          const rollDeg = THREE.MathUtils.radToDeg(Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)));
          worstBoard = Math.max(worstBoard, Math.abs(rollDeg));
          s.pole.updateWorldMatrix(true, false);
          const axis = new THREE.Vector3(0, 1, 0).transformDirection(s.pole.matrixWorld);
          leastPole = Math.min(leastPole, THREE.MathUtils.radToDeg(Math.acos(Math.min(1, axis.y))));
        }
        expect(worstBoard).toBeLessThan(0.5);
        expect(leastPole).toBeGreaterThan(tilt * 0.5); // the pole still leans
      }
    });
  }
});

describe("A4: entrances carry the character (sidecar travel)", () => {
  const cases = [
    { id: "rabbit", clip: "enter-hop", then: null },
    { id: "crocodile", clip: "enter-slide", then: "prone-to-stand" },
    { id: "chick", clip: "enter-drop", then: "hatch" },
  ] as const;
  for (const k of cases) {
    it(`${k.id}: enter() plays ${k.clip} from off-stage, lands exactly on the mark, then ${k.then ?? "the base clip"}`, async () => {
      const c = await load(k.id);
      expect(c.entranceClip()).toBe(k.clip);
      expect(c.followUpOf(k.clip)).toBe(k.then);
      const seen = new Set<string>();
      const xs: number[] = [];
      const ys: number[] = [];
      const p = c.enter(900, 600);
      const start = c.footPoint();
      const r = await (async () => {
        let settled = false;
        let value: boolean | undefined;
        void p.then((v) => ((settled = true), (value = v)));
        for (let i = 0; i < 2400 && !settled; i++) {
          c.update(1 / 60);
          for (const [n, a] of Object.entries(c.actions)) if (a.enabled && a.isRunning() && a.getEffectiveWeight() > 0.5) seen.add(n);
          const f = c.footPoint();
          xs.push(f.x);
          ys.push(f.y);
          await Promise.resolve();
          await Promise.resolve();
        }
        return { settled, value };
      })();
      expect(r).toEqual({ settled: true, value: true });
      const end = c.footPoint();
      expect(Math.abs(end.x - 900)).toBeLessThan(1e-6);
      expect(Math.abs(end.y - 600)).toBeLessThan(1e-6);
      if (k.id === "chick") {
        expect(start.y).toBeLessThan(0); // above the top edge
        expect(Math.abs(start.x - 900)).toBeLessThan(1e-6);
      } else {
        expect(start.x).toBeGreaterThan(1280); // off the right edge
        // monotonic leftward travel, and a hop moves only in its window (some frames stand still)
        for (let i = 1; i < xs.length; i++) expect(xs[i]!).toBeLessThanOrEqual(xs[i - 1]! + 1e-9);
      }
      expect(seen.has(k.clip)).toBe(true);
      if (k.then) expect(seen.has(k.then)).toBe(true);
      if (k.id === "rabbit") {
        const still = xs.slice(1).filter((x, i) => Math.abs(x - xs[i]!) < 1e-9).length;
        expect(still).toBeGreaterThan(5); // the crouch and landing do not skate
      }
    });
  }

  // docs/completion/FAMILY-LANDING-FIX.md: the rabbit's entrance has no
  // follow-up, so after landing enter-hop fades out over 0.2 s under the base
  // clip. That fade is not a hop: the root must stay on the mark through it,
  // at any frame rate (apps/activity/e2e/family.spec.ts allows 1 px).
  for (const hz of [240, 120, 60, 30, 10]) {
    it(`rabbit: stays on its mark after enter() resolves, while enter-hop fades out (${hz} frames a second)`, async () => {
      const c = await load("rabbit");
      const p = c.enter(900, 600);
      let settled = false;
      let value: boolean | undefined;
      void p.then((v) => ((settled = true), (value = v)));
      for (let i = 0; i < 4800 && !settled; i++) {
        c.update(1 / hz);
        await Promise.resolve();
        await Promise.resolve();
      }
      expect({ settled, value }).toEqual({ settled: true, value: true });
      const at = c.footPoint();
      expect(Math.hypot(at.x - 900, at.y - 600)).toBeLessThan(1e-6);
      let worst = 0;
      for (let i = 0; i < hz; i++) {
        c.update(1 / hz); // one second: the 0.2 s fade and well past it
        const f = c.footPoint();
        worst = Math.max(worst, Math.hypot(f.x - 900, f.y - 600));
      }
      if (process.env.FAMILY_LANDING_PRINT) console.log(`[family-landing] ${hz} Hz: worst drift ${worst.toFixed(3)} px, final x ${c.footPoint().x.toFixed(3)}`);
      expect(worst).toBeLessThan(1);
      // the fade is over: the entrance clip no longer plays, the base clip does
      expect(c.actions["enter-hop"]!.getEffectiveWeight()).toBe(0);
    });
  }

  it("rabbit: play('hop-back') carries it back half a body width (0.6167 GLB units), and back means away from its facing", async () => {
    const c = await load("rabbit");
    c.faceToward(0); // face left (toward smaller x)
    tick(c, 120);
    const before = c.footPoint().x;
    const unit = c.model.getWorldScale(new THREE.Vector3()).x;
    await run(c, c.play("hop-back"));
    tick(c, 30);
    const moved = c.footPoint().x - before;
    expect(moved).toBeGreaterThan(0); // backwards = to the right when facing left
    expect(Math.abs(moved - 0.6167 * unit * PPU)).toBeLessThan(0.02 * 0.6167 * unit * PPU);
  });

  it("reduced motion: enter() places the character at once", async () => {
    const c = await load("crocodile");
    c.setReducedMotion(true);
    expect(await c.enter(700, 500)).toBe(true);
    expect(c.footPoint()).toEqual({ x: 700, y: 500 });
  });

  it("stop() during an entrance resolves it false", async () => {
    const c = await load("crocodile");
    const p = c.enter(700, 500);
    tick(c, 10);
    c.stop();
    expect((await run(c, p, 5)).value).toBe(false);
  });
});

describe("A2: gaze (main's e294127, eyes slide and head follows) on every family character", () => {
  // Hazbot's caps in art units (docs/completion/gaze.md), over its eye spacing of 14.9
  const SPACING_AU = 14.9;
  const AU = 1 / 33; // GLB units per art unit (manifest units: 1 au = 0.0303 GLB units)
  const EYE_R = 3.37 * AU;
  const CAPS = { side: 1.8 / SPACING_AU, up: 0.7 / SPACING_AU, down: 1.2 / SPACING_AU };
  const local = (c: FamilyCharacter, v: THREE.Vector3) => c.model.getObjectByName("head")!.worldToLocal(v.clone());
  const eyeWorld = (c: FamilyCharacter, side: "L" | "R") => c.model.getObjectByName(`eye_${side}`)!.getWorldPosition(new THREE.Vector3());
  for (const id of [...ANIMALS, "mannequin"]) {
    it(`${id}: full gaze slides both eyes by the same vector, to the caps as fractions of the eye spacing, inside the screen glass; card shown keeps the face hidden`, async () => {
      const c = await load(id);
      tick(c, 30);
      const restL = local(c, eyeWorld(c, "L"));
      const restR = local(c, eyeWorld(c, "R"));
      const spacing = restL.distanceTo(restR);
      expect(Math.abs(spacing / AU - SPACING_AU)).toBeLessThan(0.2); // the family face is Hazbot's face
      const { posedVertices } = await import("./family-character");
      const head = c.model.getObjectByName("head")!;
      const glass = posedVertices(c.model, ["screen"]).map((v) => head.worldToLocal(v.clone()));
      // the head bone's frame: x sideways, y up, z toward the viewer
      const xs = glass.map((v) => v.x), ys = glass.map((v) => v.y);
      const box = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
      const hp = c.headPoint();
      const results: Record<string, { side: number; up: number; parallel: number; inside: boolean }> = {};
      for (const [name, dx, dy] of [["left", -2000, 0], ["right", 2000, 0], ["up", 0, -2000], ["down", 0, 2000]] as const) {
        c.lookAt(hp.x + dx, hp.y + dy);
        tick(c, 90);
        const L = local(c, eyeWorld(c, "L")), R = local(c, eyeWorld(c, "R"));
        const dL = L.clone().sub(restL), dR = R.clone().sub(restR);
        const inside = [L, R].every((e) => e.x - EYE_R >= box.x0 && e.x + EYE_R <= box.x1 && e.y - EYE_R >= box.y0 && e.y + EYE_R <= box.y1);
        results[name] = { side: Math.abs(dL.x) / spacing, up: dL.y / spacing, parallel: dL.distanceTo(dR), inside };
        c.clearGaze();
        tick(c, 90);
      }
      for (const r of Object.values(results)) {
        expect(r.parallel).toBeLessThan(1e-6);
        expect(r.inside).toBe(true);
      }
      expect(Math.abs(results.left!.side - CAPS.side)).toBeLessThan(0.02 * CAPS.side);
      expect(Math.abs(results.right!.side - CAPS.side)).toBeLessThan(0.02 * CAPS.side);
      expect(Math.abs(results.up!.up - CAPS.up)).toBeLessThan(0.02 * CAPS.up);
      expect(Math.abs(-results.down!.up - CAPS.down)).toBeLessThan(0.02 * CAPS.down);
      // card shown: a gaze keeps the face hidden (eyes, brows, mouth at scale 0); hiding it brings the slid eyes back
      c.showCard(new THREE.Texture());
      c.lookAt(hp.x - 2000, hp.y);
      tick(c, 90);
      for (const n of ["eye_L", "eye_R", "brow_L", "brow_R", "mouth"]) expect(c.model.getObjectByName(n)!.scale.length()).toBe(0);
      c.hideCard();
      tick(c, 2);
      expect(c.model.getObjectByName("eye_L")!.scale.length()).toBeGreaterThan(0.5);
      expect(Math.abs(restL.x - local(c, eyeWorld(c, "L")).x) / spacing).toBeGreaterThan(CAPS.side * 0.9);
    });
  }
});

describe("A3: stowing a sign while a held body pose plays (F2.md: inferred, never seen)", () => {
  const ARM = ["arm_upper_L", "arm_lower_L", "hand_L", "arm_upper_R", "arm_lower_R", "hand_R"];
  for (const hand of ["L", "R"] as const) {
    it(`sign in ${hand}: after stow() during a held 'point', every arm bone matches the same held point with no sign`, async () => {
      const c = await load("rabbit");
      const ref = await load("rabbit");
      const s = new SignProp(c, { front: new THREE.Texture(), back: new THREE.Texture() });
      expect((await run(c, s.produce(hand))).value).toBe(true);
      tick(c, 30);
      void c.play("point", { hold: true });
      void ref.play("point", { hold: true });
      tick(c, 60);
      tick(ref, 60);
      s.stow();
      tick(c, 30);
      tick(ref, 30);
      let worst = 0;
      for (const n of ARM) {
        const a = c.model.getObjectByName(n)!.quaternion, b = ref.model.getObjectByName(n)!.quaternion;
        worst = Math.max(worst, 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))));
      }
      expect(THREE.MathUtils.radToDeg(worst)).toBeLessThan(0.5);
    });
  }
});

describe("FR-4: right-hand forms of the left-only clips, mirrored at load", () => {
  const M = new THREE.Matrix4().makeScale(1, 1, -1);
  const modelPos = (c: FamilyCharacter, n: string) => {
    c.model.updateMatrixWorld(true);
    const inv = c.model.matrixWorld.clone().invert();
    return new THREE.Vector3().setFromMatrixPosition(inv.multiply(c.model.getObjectByName(n)!.matrixWorld));
  };
  // pose a character at one time of one clip, nothing else playing
  const poseAt = (c: FamilyCharacter, clip: string, t: number) => {
    c.mixer.stopAllAction();
    const a = c.actions[clip]!;
    a.reset().play();
    a.time = t;
    a.paused = true;
    c.mixer.update(0);
    c.model.updateMatrixWorld(true);
  };
  for (const id of [...ANIMALS, "mannequin"]) {
    it(`${id}: point-mirror, indicate-region-mirror, look-at-neighbour-mirror put every bone at the mirror image of its opposite`, async () => {
      const c = await load(id);
      const names: string[] = [];
      c.model.traverse((o) => {
        if ((o as THREE.Bone).isBone) names.push(o.name);
      });
      const swap = (n: string) => n.replace(/_([LR])(?=_|$)/, (_m, s: string) => (s === "L" ? "_R" : "_L"));
      let worst = 0;
      for (const clip of ["point", "indicate-region", "look-at-neighbour"]) {
        expect(c.actions[`${clip}-mirror`], clip).toBeTruthy();
        const d = c.actions[clip]!.getClip().duration;
        for (const t of [0, d * 0.3, d * 0.6, d]) {
          poseAt(c, clip, t);
          const src = new Map(names.map((n) => [n, modelPos(c, n).applyMatrix4(M)]));
          poseAt(c, `${clip}-mirror`, t);
          for (const n of names) {
            const e = modelPos(c, n).distanceTo(src.get(swap(n))!);
            if (e > 1e-3 && process.env.MIRROR_DEBUG) console.log(id, clip, t.toFixed(2), n, e.toFixed(4));
            worst = Math.max(worst, e);
          }
        }
      }
      expect(worst).toBeLessThan(1e-4); // GLB units
      // and the mirrored point really uses the right arm: the right hand moves away from rest
      poseAt(c, "point", c.actions.point!.getClip().duration);
      const leftUp = modelPos(c, "hand_L").y;
      poseAt(c, "point-mirror", c.actions.point!.getClip().duration);
      expect(Math.abs(modelPos(c, "hand_R").y - leftUp)).toBeLessThan(1e-4);
    });
  }

  it("gestureSide: the arm on the target's side, but never the arm holding a sign", async () => {
    const c = await load("rabbit");
    const x = c.footPoint().x;
    expect(c.gestureSide(x + 300)).toBe("L"); // the character's left is screen right
    expect(c.gestureSide(x - 300)).toBe("R");
    const s = new SignProp(c, { front: new THREE.Texture(), back: new THREE.Texture() });
    await run(c, s.produce("L"));
    expect(c.gestureSide(x + 300)).toBe("R");
    expect(c.gestureSide(x - 300)).toBe("R");
    void c.pointAt(x - 300, 300);
    tick(c, 60);
    expect(c.actions["point-mirror"]!.enabled && c.actions["point-mirror"]!.getEffectiveWeight()).toBeGreaterThan(0.9);
  });
});

describe("Sign companions: the rabbit's ears sweep clear of a held sign (FR-E-rabbit.md, 'For the orchestrator')", () => {
  const EARS = ["ear_L_1", "ear_L_2", "ear_R_1", "ear_R_2"];
  const earQ = (c: FamilyCharacter) => EARS.map((n) => c.model.getObjectByName(n)!.quaternion.clone().normalize());
  const angle = (a: THREE.Quaternion[], b: THREE.Quaternion[]) => Math.max(...a.map((q, i) => 2 * Math.acos(Math.min(1, Math.abs(q.dot(b[i]!))))));
  const endPose = (c: FamilyCharacter, clip: string) => {
    const tr = c.actions[clip]!.getClip().tracks;
    const d = c.actions[clip]!.getClip().duration;
    return EARS.map((n) => {
      const t = tr.find((x) => x.name === `${n}.quaternion`);
      if (!t) return null;
      const v = (t as unknown as { createInterpolant(): THREE.Interpolant }).createInterpolant().evaluate(d) as ArrayLike<number>;
      return new THREE.Quaternion(v[0]!, v[1]!, v[2]!, v[3]!).normalize();
    });
  };

  it("produce (right hand) -> ears-sweep held over eager-idle; swap -> ears-sweep-left; stow -> ears back to eager-idle exactly", async () => {
    const c = await load("rabbit");
    const ref = await load("rabbit"); // same clock, never holds a sign
    expect(c.companionFor("R")).toBe("ears-sweep");
    expect(c.companionFor("L")).toBe("ears-sweep-left");
    const s = new SignProp(c, { front: new THREE.Texture(), back: new THREE.Texture() });
    const p = s.produce("R");
    for (let i = 0; i < 60; i++) {
      c.update(1 / 60);
      ref.update(1 / 60);
      await Promise.resolve();
    }
    await p;
    c.model.updateMatrixWorld(true);
    expect(c.companionLayers.map((l) => [l.name, l.weight])).toEqual([["ears-sweep", 1]]);
    const want = endPose(c, "ears-sweep");
    const got = earQ(c);
    let worst = 0;
    want.forEach((q, i) => {
      if (q) worst = Math.max(worst, 2 * Math.acos(Math.min(1, Math.abs(q.dot(got[i]!)))));
    });
    expect(THREE.MathUtils.radToDeg(worst)).toBeLessThan(0.01); // eager-idle's ear ticks do not show through
    // swap hands: at the contact point the other sweep takes over
    const sw = s.swapHands();
    for (let i = 0; i < 120; i++) {
      c.update(1 / 60);
      ref.update(1 / 60);
      await Promise.resolve();
    }
    await sw;
    expect(s.hand).toBe("L");
    expect(c.companionLayers.map((l) => [l.name, l.weight])).toEqual([["ears-sweep-left", 1]]);
    // stow: the layer fades out (0.3 s) and the ears are the body clip's again
    s.stow();
    for (let i = 0; i < 40; i++) {
      c.update(1 / 60);
      ref.update(1 / 60);
    }
    c.model.updateMatrixWorld(true);
    ref.model.updateMatrixWorld(true);
    expect(c.companionLayers).toEqual([]);
    expect(THREE.MathUtils.radToDeg(angle(earQ(c), earQ(ref)))).toBeLessThan(0.01);
  });

  it("reduced motion: the end pose at once, removed at once", async () => {
    const c = await load("rabbit");
    c.setReducedMotion(true);
    const s = new SignProp(c, { front: new THREE.Texture(), back: new THREE.Texture() });
    void s.produce("R");
    tick(c, 1);
    expect(c.companionLayers).toEqual([{ name: "ears-sweep", weight: 1, time: c.actions["ears-sweep"]!.getClip().duration }]);
    s.stow();
    tick(c, 1);
    expect(c.companionLayers).toEqual([]);
  });

  it("characters without companion clips are untouched", async () => {
    const c = await load("crocodile");
    expect(c.companionFor("R")).toBeNull();
    const s = new SignProp(c, { front: new THREE.Texture(), back: new THREE.Texture() });
    await run(c, s.produce("R"));
    expect(c.companionLayers).toEqual([]);
  });
});

describe("FR-10f: exits reuse the entrance where it travels forward, else fade", () => {
  for (const k of [
    { id: "rabbit", clip: "enter-hop", down: null },
    { id: "crocodile", clip: "enter-slide", down: "prone-to-stand" },
  ] as const) {
    it(`${k.id}: leave() ${k.down ? `plays ${k.down} backwards, then ` : ""}${k.clip}s off the nearer edge and hides`, async () => {
      const c = await load(k.id);
      c.setPosition(900, 600);
      tick(c, 30);
      void c.produceSign({ front: new THREE.Texture(), back: new THREE.Texture() }).done;
      tick(c, 30);
      const seen = new Set<string>();
      const reversed = new Set<string>();
      const xs: number[] = [];
      const p = c.leave();
      expect(c.sign).toBeNull(); // the sign is put away first
      let settled = false;
      let value: boolean | undefined;
      void p.then((v) => ((settled = true), (value = v)));
      for (let i = 0; i < 2400 && !settled; i++) {
        c.update(1 / 60);
        await Promise.resolve();
        for (const [n, a] of Object.entries(c.actions))
          if (a.enabled && a.isRunning() && a.getEffectiveWeight() > 0.5) {
            seen.add(n);
            if (a.timeScale < 0) reversed.add(n);
          }
        xs.push(c.footPoint().x);
      }
      expect(settled).toBe(true);
      expect(value).toBe(true);
      expect(seen).toContain(k.clip);
      if (k.down) expect(reversed).toContain(k.down);
      // 900 > 640: the nearer edge is the right; it ends past it, never stepping back
      expect(c.footPoint().x).toBeGreaterThan(1280);
      for (let i = 1; i < xs.length; i++) expect(xs[i]!).toBeGreaterThanOrEqual(xs[i - 1]! - 1e-6);
      expect(Math.abs(c.footPoint().y - 600)).toBeLessThan(1e-6);
      expect(c.offstage).toBe(true);
      if (k.down) expect(c.actions[k.down]!.timeScale).toBe(1);
      // enter() brings it back, visible, on its mark
      const back = await run(c, c.enter(700, 600), 2400);
      expect(back.value).toBe(true);
      expect(c.offstage).toBe(false);
      expect(Math.hypot(c.footPoint().x - 700, c.footPoint().y - 600)).toBeLessThan(1e-3);
    }, 60_000);
  }

  it("rabbit: leave({ to: 'left' }) goes off the left edge", async () => {
    const c = await load("rabbit");
    c.setPosition(900, 600);
    const r = await run(c, c.leave({ to: "left" }), 2400);
    expect(r.value).toBe(true);
    expect(c.footPoint().x).toBeLessThan(0);
    expect(c.offstage).toBe(true);
  }, 60_000);

  it("chick (entrance is a fall): leave() fades out in place in LEAVE_FADE_SECONDS", async () => {
    const c = await load("chick");
    c.setPosition(500, 600);
    tick(c, 10);
    const r = await run(c, c.leave(), 600);
    expect(r.value).toBe(true);
    expect(r.frames).toBeGreaterThanOrEqual(Math.floor(LEAVE_FADE_SECONDS * 60) - 1);
    expect(r.frames).toBeLessThanOrEqual(Math.ceil(LEAVE_FADE_SECONDS * 60) + 2);
    expect(Math.abs(c.footPoint().x - 500)).toBeLessThan(1e-6);
    expect(c.offstage).toBe(true);
  });

  it("reduced motion: gone at once; stop() during a fade brings it back", async () => {
    const c = await load("rabbit");
    c.setPosition(900, 600);
    c.setReducedMotion(true);
    expect(await c.leave()).toBe(true);
    expect(c.offstage).toBe(true);
    const k = await load("chick");
    const p = k.leave();
    tick(k, 5);
    k.stop();
    expect(await p).toBe(false);
    expect(k.offstage).toBe(false);
  });
});

describe("FR-13: no screen mouth on a sibling whose costume has a mouth", () => {
  for (const id of ANIMALS) {
    it(`${id}: manifest face.screen_mouth is false; the mouth node stays at scale 0 through clips and the card`, async () => {
      const c = await load(id);
      expect(c.manifest.face.screen_mouth).toBe(false);
      const mouth = c.model.getObjectByName("mouth")!;
      expect(mouth.scale.length()).toBe(0); // from construction
      let worst = 0;
      for (const clip of ["speak", "react-surprise", "react-positive", "blink"]) {
        if (!c.actions[clip]) continue;
        void c.play(clip, { fade: 0 });
        for (let i = 0; i < 90; i++) {
          c.update(1 / 60);
          worst = Math.max(worst, mouth.scale.length());
        }
      }
      expect(worst).toBe(0);
      c.showCard(new THREE.Texture());
      tick(c, 5);
      c.hideCard();
      tick(c, 1);
      expect(mouth.scale.length()).toBe(0);
      // the rest of the face comes back with the card hidden
      for (const n of ["eye_L", "eye_R", "brow_L", "brow_R"]) expect(c.model.getObjectByName(n)!.scale.length()).toBeGreaterThan(0.5);
    });
  }
  it("mannequin (no costume mouth): screen_mouth true, the mouth shows", async () => {
    const c = await load("mannequin");
    expect(c.manifest.face.screen_mouth).toBe(true);
    tick(c, 10);
    expect(c.model.getObjectByName("mouth")!.scale.length()).toBeGreaterThan(0.5);
  });
});

describe("C4 emphasis, hold still, accents (owner, 2026-11-30)", () => {
  const corners = (s: SignProp) => s.boardCorners().map((v) => v.clone());
  const maxMove = (a: THREE.Vector3[], b: THREE.Vector3[]) => Math.max(...a.map((v, i) => v.distanceTo(b[i]!)));

  it("setLook: lift slides the board along the pole, the fist does not move; opacity and brightness reach their targets", async () => {
    const c = await load("rabbit");
    const s = new SignProp(c, { front: new THREE.Texture(), back: new THREE.Texture() });
    await run(c, s.produce("R"), 600);
    c.holdStill(true); // so only the look moves
    tick(c, 2);
    const before = corners(s);
    const grip = c.grip("R").getWorldPosition(new THREE.Vector3());
    s.setLook({ lift: -0.3, opacity: 0.55, bright: 0.9 });
    tick(c, 60);
    const l = s.getLook().now;
    expect(l.lift).toBeCloseTo(-0.3, 3);
    expect(l.opacity).toBeCloseTo(0.55, 3);
    const after = corners(s);
    // every corner moved down the pole by the same amount; the grip did not move
    const d = after.map((v, i) => v.clone().sub(before[i]!));
    for (const v of d) expect(v.distanceTo(d[0]!)).toBeLessThan(1e-6);
    expect(d[0]!.y).toBeLessThan(0);
    expect(c.grip("R").getWorldPosition(new THREE.Vector3()).distanceTo(grip)).toBeLessThan(1e-9);
    expect((s.board.material[4] as THREE.MeshBasicMaterial).opacity).toBeCloseTo(0.55, 3);
    expect((s.board.material[4] as THREE.MeshBasicMaterial).transparent).toBe(true);
    s.setLook();
    tick(c, 90);
    expect(maxMove(corners(s), before)).toBeLessThan(1e-3);
    expect((s.board.material[4] as THREE.MeshBasicMaterial).transparent).toBe(false);
  });

  it("holdStill: the board does not move while held; it moves again after", async () => {
    const c = await load("crocodile");
    const s = new SignProp(c, { front: new THREE.Texture(), back: new THREE.Texture() });
    await run(c, s.produce("R"), 600);
    c.holdStill(true);
    const a = corners(s);
    tick(c, 120);
    // float noise only (the sign's own easing settles): < 1e-6 GLB units is far below a pixel
    expect(maxMove(corners(s), a)).toBeLessThan(1e-6);
    c.holdStill(false);
    const b = corners(s);
    tick(c, 60);
    expect(maxMove(corners(s), b)).toBeGreaterThan(1e-4);
  });

  it("accents: the rabbit's nose-twitch plays over the body and hands the muzzle back; idle twitches come on their own", async () => {
    const c = await load("rabbit");
    // every clip on the "addon" channel can be layered: the two muzzle accents, and the ear clips too
    expect(c.accentClips).toEqual(expect.arrayContaining(["nose-twitch", "teeth-chatter"]));
    const twin = await load("rabbit");
    const muzzle = c.model.getObjectByName("muzzle")!;
    const twinMuzzle = twin.model.getObjectByName("muzzle")!;
    // align the twin's idle-accent timer far away so it never twitches
    (twin as unknown as { accentIn: number }).accentIn = 1e9;
    (c as unknown as { accentIn: number }).accentIn = 1e9;
    let differed = 0;
    const p = c.accent("nose-twitch");
    let done = false;
    void p.then(() => (done = true));
    for (let i = 0; i < 60 && !done; i++) {
      c.update(1 / 60);
      twin.update(1 / 60);
      await Promise.resolve();
      differed = Math.max(differed, muzzle.quaternion.angleTo(twinMuzzle.quaternion), muzzle.position.distanceTo(twinMuzzle.position));
    }
    expect(done).toBe(true);
    expect(differed).toBeGreaterThan(1e-3);
    c.update(1 / 60);
    twin.update(1 / 60);
    expect(muzzle.quaternion.angleTo(twinMuzzle.quaternion)).toBeLessThan(1e-5);
    expect(muzzle.position.distanceTo(twinMuzzle.position)).toBeLessThan(1e-6);
    // on its own: within 9 s of idling, a nose-twitch starts
    const k = await load("rabbit");
    let seen = false;
    for (let i = 0; i < 9 * 60 && !seen; i++) {
      k.update(1 / 60);
      seen = k.accentPlaying === "nose-twitch";
    }
    expect(seen).toBe(true);
    // not on a character without accents
    expect((await load("chick")).accentClips).toEqual([]);
  });
});
