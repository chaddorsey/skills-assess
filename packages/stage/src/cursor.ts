// Ported from Dot's web/src/demo/cursor.js. Behaviour unchanged; the colours
// are now options (defaults are Dot's pink) so a non-axolotl character can
// keep its own.
//
// DemoCursor — the glowing print that marks where the character is
// "touching" the real UI during a demonstration. Deliberately NOT a mouse
// arrow: the student's own cursor is an arrow, and the two must never be
// confused. One pad + four toes, with a soft halo so it reads over white and
// over coloured title bars alike. It is driven from the SAME timeline sample
// as the body — one clock, zero drift.
import * as THREE from "three";
import type { Stage, ScreenPoint } from "./stage";

const PINK = 0xff6fa5;
const HALO = 0xffd6e6;

type DiscMesh = THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;

export interface DemoCursorOptions {
  scale?: number;
  color?: number;
  haloColor?: number;
}

export class DemoCursor {
  readonly stage: Stage;
  readonly group = new THREE.Group();
  readonly halo: DiscMesh;
  readonly ghostMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  visible = false;
  pos: ScreenPoint | null = null;

  constructor(stage: Stage, { scale = 1, color = PINK, haloColor = HALO }: DemoCursorOptions = {}) {
    this.stage = stage;
    this.group.rotation.y = Math.PI / 2; // face the ortho camera
    const u = (px: number) => px / stage.pixelsPerUnit;

    const disc = (r: number, c: number, opacity: number): DiscMesh =>
      new THREE.Mesh(
        new THREE.CircleGeometry(u(r) * scale, 24),
        new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity, depthTest: false }),
      );

    this.halo = disc(15, haloColor, 0.45);
    this.halo.position.set(-0.01, 0, 0);
    this.group.add(this.halo);

    const pad = disc(6.5, color, 0.95);
    this.group.add(pad);
    // four toes above the pad, splayed
    for (const [dx, dy] of [
      [-7.5, 7],
      [-2.6, 9.5],
      [2.6, 9.5],
      [7.5, 7],
    ] as const) {
      const toe = disc(2.9, color, 0.95);
      // screen right is world -z, screen up is world +y (see stage.ts)
      toe.position.set(0, u(dy) * scale, -u(dx) * scale);
      this.group.add(toe);
    }
    // The carried "ghost" card: a little file card carried to a drop point.
    // It stands in for a real file drag, which no page can synthesise.
    this.ghostMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(u(34) * scale, u(42) * scale),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.94, depthTest: false }),
    );
    this.ghostMesh.rotation.y = Math.PI / 2;
    this.ghostMesh.position.set(0.02, u(26) * scale, 0);
    this.ghostMesh.visible = false;
    for (const dy of [12, 4, -4, -12]) {
      const rule = new THREE.Mesh(
        new THREE.PlaneGeometry(u(22) * scale, u(3) * scale),
        new THREE.MeshBasicMaterial({ color: 0x7fb3d5, transparent: true, opacity: 0.9, depthTest: false }),
      );
      rule.position.set(0.01, u(dy) * scale, 0);
      this.ghostMesh.add(rule);
    }
    this.group.add(this.ghostMesh);

    // in front of the character so the print is never swallowed by its body
    this.group.renderOrder = 10;
    this.group.visible = false;
    stage.scene.add(this.group);
  }

  moveTo(px: number, py: number): void {
    const w = this.stage.worldFromScreen(px, py);
    this.group.position.set(w.x + 3.0, w.y, w.z);
    this.pos = { x: px, y: py };
  }

  show(px?: number, py?: number): void {
    if (px != null && py != null) this.moveTo(px, py);
    this.visible = true;
    this.group.visible = true;
  }

  hide(): void {
    this.visible = false;
    this.group.visible = false;
    this.setGhost(false);
  }

  /** Carry (or drop) the ghost card. */
  setGhost(on: boolean): void {
    this.ghostMesh.visible = !!on;
  }

  get ghost(): boolean {
    return this.ghostMesh.visible;
  }

  set ghost(v: boolean) {
    this.setGhost(v);
  }

  /** Press feedback: the print squashes at the instant of a tap. */
  press(k: number): void {
    const s = 1 - 0.28 * k;
    this.group.scale.set(1, s, s);
    this.halo.material.opacity = 0.45 + 0.4 * k;
  }

  dispose(): void {
    this.group.parent?.remove(this.group);
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
      }
    });
  }
}
