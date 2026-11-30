// The pictogram card on a family character's visor (plan Unit F2; the plan's
// "What this plan overrules": "A `screen_card` plane just in front of the
// glass, on its own bone, scale 0 at rest; the runtime textures it and scales
// the eye, brow and mouth bones to 0 while it shows").
//
// The GLB carries the card (F1, decision 3): node `screen_card`, rest scale 0,
// its own material `screen_card` and the only UVs in the file (u 0..1 = the
// viewer's left..right, v 0..1 = top..bottom, so a canvas texture is used with
// `flipY = false`). The nodes to hide are listed in the sidecar
// (`manifest.json` face.hide_nodes: eye_L, eye_R, brow_L, brow_R, mouth).
//
// `blink` keys eye scale and would un-hide the eyes (Amendment F1-c): the
// character suspends blinking while the card shows (FamilyCharacter.play) and
// calls `enforce()` after its mixers every frame, so no clip can bring a face
// part back while the card is up.
import * as THREE from "three";

/** What a face of a sign or the card shows: text, a canvas, or a drawing function. */
export type CardContent =
  | string
  | HTMLCanvasElement
  | THREE.Texture
  | ((ctx: CanvasRenderingContext2D, width: number, height: number) => void);

export interface ScreenCardSpec {
  /** Node names scaled to 0 while the card shows (manifest face.hide_nodes). */
  readonly hideNodes: readonly string[];
  /** The card node (manifest face.card.node). */
  readonly node: string;
  /** The card's material name (manifest face.card.material). */
  readonly material: string;
  /** width / height of the card in the model (manifest face.card.width / height). */
  readonly aspect: number;
  /** Node names kept at scale 0 always, card or not (FR-13: `mouth` when manifest face.screen_mouth is false). */
  readonly alwaysHidden?: readonly string[];
}

const CARD_TEXTURE_HEIGHT = 192;

/**
 * Draw `content` into a fresh canvas texture of the given pixel size (sRGB).
 * `flipY` false suits the card's glTF UVs (v 0 = top); three.js's own
 * geometries (the sign's board) want true.
 */
export function contentTexture(
  content: CardContent,
  width: number,
  height: number,
  style: { background: string; ink: string; border?: number; flipY?: boolean },
): THREE.Texture {
  if (content instanceof THREE.Texture) return content;
  let canvas: HTMLCanvasElement;
  if (typeof HTMLCanvasElement !== "undefined" && content instanceof HTMLCanvasElement) {
    canvas = content;
  } else {
    canvas = document.createElement("canvas");
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = style.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (style.border) {
      const b = style.border;
      ctx.strokeStyle = style.ink;
      ctx.lineWidth = b;
      ctx.strokeRect(b / 2, b / 2, canvas.width - b, canvas.height - b);
    }
    if (typeof content === "function") {
      content(ctx, canvas.width, canvas.height);
    } else {
      const text = content as string;
      ctx.fillStyle = style.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      let size = canvas.height * 0.62;
      ctx.font = `700 ${size}px system-ui, sans-serif`;
      const room = canvas.width * 0.84;
      const w = ctx.measureText(text).width;
      if (w > room) {
        size *= room / w;
        ctx.font = `700 ${size}px system-ui, sans-serif`;
      }
      ctx.fillText(text, canvas.width / 2, canvas.height / 2 + size * 0.04);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = style.flipY ?? false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export class ScreenCard {
  readonly node: THREE.Object3D;
  readonly hidden: readonly THREE.Object3D[];
  /** Nodes kept at scale 0 always (spec.alwaysHidden). */
  readonly always: readonly THREE.Object3D[];
  readonly material: THREE.MeshStandardMaterial;
  private readonly restScales = new Map<THREE.Object3D, THREE.Vector3>();
  private readonly spec: ScreenCardSpec;
  private texture: THREE.Texture | null = null;
  private ownsTexture = false;
  private shown = false;

  constructor(model: THREE.Object3D, spec: ScreenCardSpec) {
    this.spec = spec;
    const node = model.getObjectByName(spec.node);
    if (!node) throw new Error(`screen card: no node "${spec.node}"`);
    this.node = node;
    this.hidden = spec.hideNodes.map((n) => {
      const o = model.getObjectByName(n);
      if (!o) throw new Error(`screen card: no node "${n}" to hide`);
      return o;
    });
    this.always = (spec.alwaysHidden ?? []).map((n) => {
      const o = model.getObjectByName(n);
      if (!o) throw new Error(`screen card: no node "${n}" to keep hidden`);
      return o;
    });
    // rest scales: the face parts' (1) and the card's (0 in the GLB)
    for (const o of [node, ...this.hidden]) this.restScales.set(o, o.scale.clone());
    let material: THREE.MeshStandardMaterial | null = null;
    model.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (m.name === spec.material) material = m as THREE.MeshStandardMaterial;
      }
    });
    if (!material) throw new Error(`screen card: no material "${spec.material}"`);
    this.material = material;
  }

  get showing(): boolean {
    return this.shown;
  }

  /** Put `content` on the card, scale the card to 1 and the face parts to 0. */
  show(content: CardContent): void {
    this.releaseTexture();
    const h = CARD_TEXTURE_HEIGHT;
    this.texture = contentTexture(content, Math.round(h * this.spec.aspect), h, { background: "#ffffff", ink: "#1d2433" });
    this.ownsTexture = !(content instanceof THREE.Texture);
    this.material.map = this.texture;
    // a screen gives off its own light: the pictogram reads under any key light
    this.material.emissive = new THREE.Color(0xffffff);
    this.material.emissiveMap = this.texture;
    this.material.emissiveIntensity = 0.55;
    this.material.needsUpdate = true;
    this.shown = true;
    this.enforce();
  }

  /** Scale the card back to its rest scale (0) and restore every face part. */
  hide(): void {
    if (!this.shown) return;
    this.shown = false;
    for (const [o, s] of this.restScales) o.scale.copy(s);
    for (const o of this.always) o.scale.setScalar(0);
    this.material.map = null;
    this.material.emissiveMap = null;
    this.material.emissive = new THREE.Color(0x000000);
    this.material.needsUpdate = true;
    this.releaseTexture();
  }

  /** Re-apply the shown state's scales; the character calls this after its mixers each frame. */
  enforce(): void {
    for (const o of this.always) o.scale.setScalar(0);
    if (!this.shown) return;
    this.node.scale.setScalar(1);
    for (const o of this.hidden) o.scale.setScalar(0);
  }

  dispose(): void {
    this.hide();
  }

  private releaseTexture(): void {
    if (this.texture && this.ownsTexture) this.texture.dispose();
    this.texture = null;
    this.ownsTexture = false;
  }
}
