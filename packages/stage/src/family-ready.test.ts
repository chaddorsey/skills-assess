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
import { FamilyCharacter, type FamilyManifest } from "./family-character";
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
