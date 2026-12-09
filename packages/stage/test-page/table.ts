// The table set-up's test page (plan 021, unit T1): Hazbot (for scale) and one
// family character, which sets the table up. `?character=<chick|crocodile|rabbit>`,
// `?text=<the sign's words>`. Buttons: set up, pack, cancel, leave, reduced
// motion, play / freeze, and a slider that scrubs the routine to any time
// (0 - 7 s the set-up, 7 - 7.6 s the pack-up; the walk-on form). Scrubbing replays the routine
// from its start in fixed 1/60 s steps with the frame loop stopped, so a given
// t always shows the same picture. Exposes `window.__tableTest` for
// e2e/table.spec.ts.
import * as THREE from "three";
import { Character, Stage } from "../src/index";
import { FamilyCharacter, posedVertices, rectOf, VISOR_MATERIALS } from "../src/family-character";
import { TABLE_SIGN_CELL, TABLE_SIGN_TEXT, PACK_SECONDS, paintCloth, setUpTable, type TableEntrance, type TableSetup } from "../src/table-routine";
import { canvasMeasure, layoutSignText } from "../src/sign-text";

const params = new URLSearchParams(location.search);
const id = params.get("character") ?? "rabbit";
if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error(`bad character id "${id}"`);
const defaultText = params.get("text") ?? "Dry fuel burns faster";

/** The ground line, and where the set-up is centred (viewport px). */
const GROUND_Y = 640;
const CENTRE_X = 700;
const STEP = 1 / 60;

const stage = new Stage();
stage.start();
const status = document.getElementById("status")!;
const clock = document.getElementById("clock")!;
const scrub = document.getElementById("scrub") as HTMLInputElement;

let setup: TableSetup | null = null;
let frozen = false;

const ready = (async () => {
  const hazbot = await Character.load(stage, { url: "/assets/hazbot/hazbot.glb", clipsUrl: "/assets/hazbot/clips.json", pixelHeight: 160, home: { x: 110, y: GROUND_Y } });
  const character = await FamilyCharacter.load(stage, { base: `/assets/family/${id}/`, home: { x: 900, y: GROUND_Y } });
  character.sizeLike(hazbot);
  await character.leave({ instant: true }); // off the stage until it walks on
  status.textContent = `${id} loaded: scale ${character.scale}, ${character.screenUnitPixels.toFixed(2)} px per GLB unit`;
  return { hazbot, character };
})();
ready.catch((e: unknown) => {
  status.textContent = `failed: ${String(e)}`;
});

/** Every material name on the character except the visor's glass: its body. */
function bodyMaterials(c: FamilyCharacter): string[] {
  const names = new Set<string>();
  c.model.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!m || !o.visible) return;
    for (const x of Array.isArray(m) ? m : [m]) names.add(x.name);
  });
  return [...names];
}

/** Where the character stands before an `inPlace` set-up (viewport x), unless told otherwise. */
const STAND_X = 520;

/** Put the character on the stage at (x, ground), at once, facing the front in `eager-idle`. */
async function stand(x = STAND_X): Promise<void> {
  const { character } = await ready;
  setup?.cancel();
  const reduced = character.reducedMotion;
  character.setReducedMotion(true);
  await character.enter(x, GROUND_Y);
  character.setReducedMotion(reduced);
  character.setBase("eager-idle", 0);
}

/** Start the set-up. `walkOn`: centred on `centre`. `inPlace`: where the character stands (it is stood at STAND_X if it is off the stage). */
async function start(text = defaultText, entrance: TableEntrance = "walkOn", centre = { x: CENTRE_X, y: GROUND_Y }): Promise<TableSetup> {
  const { character } = await ready;
  if (entrance === "inPlace" && character.offstage) await stand();
  setup = setUpTable(character, { text, centre, entrance });
  return setup;
}

function freeze(on: boolean): void {
  frozen = on;
  if (on) stage.stop();
  else stage.start();
}

/** Step the stage n fixed frames, then draw. */
function tick(n: number): void {
  for (let i = 0; i < n; i++) stage.tick(STEP);
  stage.render();
}

/**
 * Show the routine at time t (0..seconds the set-up; beyond, the rest is time
 * into the pack-up): the frame loop is stopped, any set-up is cancelled, the
 * character is put back (off the stage, or for `inPlace` standing at `standX`),
 * a new set-up is started and stepped at 1/60 s to t.
 */
async function at(t: number, text = defaultText, entrance: TableEntrance = "walkOn", standX = STAND_X): Promise<TableSetup> {
  const { character } = await ready;
  freeze(true);
  setup?.cancel();
  await character.leave({ instant: true });
  if (entrance === "inPlace") {
    await stand(standX);
    for (let i = 0; i < 30; i++) stage.tick(STEP); // half a second of standing first
  }
  const s = await start(text, entrance);
  const n = Math.round(Math.min(t, s.seconds) / STEP);
  for (let i = 0; i < n; i++) stage.tick(STEP);
  if (t > s.seconds) {
    void s.pack();
    const m = Math.round(Math.min(t - s.seconds, PACK_SECONDS + 0.5) / STEP);
    for (let i = 0; i < m; i++) stage.tick(STEP);
  }
  stage.render();
  return s;
}

/** Step until a promise settles (at most `max` frames); returns its value and the stage clock then. */
async function run<T>(p: Promise<T>, max = 900): Promise<{ settled: boolean; value: T | undefined; clock: number; frames: number }> {
  let settled = false;
  let value: T | undefined;
  void p.then((v) => {
    settled = true;
    value = v;
  });
  let frames = 0;
  await Promise.resolve();
  for (; frames < max && !settled; frames++) {
    stage.tick(STEP);
    await Promise.resolve();
    await Promise.resolve();
  }
  stage.render();
  return { settled, value, clock: stage.clock, frames };
}

/** The character's body as drawn now (every mesh but nothing of the props), viewport px. */
async function bodyRect(): Promise<{ x: number; y: number; w: number; h: number }> {
  const { character } = await ready;
  character.model.updateMatrixWorld(true);
  return rectOf(posedVertices(character.model, bodyMaterials(character)).map((v) => stage.screenFromWorld(v)));
}

/** The lowest point of the two foot bones' meshes is not known to the rig; the foot point is the root. */
async function feet(): Promise<{ x: number; y: number }> {
  const { character } = await ready;
  return character.footPoint();
}

/** Lay `text` out as the table sign would be for this character. */
async function layoutFor(text: string) {
  const { character } = await ready;
  const measure = canvasMeasure(document.createElement("canvas").getContext("2d")!);
  return layoutSignText(text, measure, { ...TABLE_SIGN_TEXT, cellPx: TABLE_SIGN_CELL * character.screenUnitPixels });
}

/** The cloth's painted texture: its size, and how many of its pixels are red-dominant and near-white. */
function clothPixels(): { w: number; h: number; red: number; white: number; other: number } | null {
  const mesh = setup?.group.getObjectByName("table_cloth_front") as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | undefined;
  const canvas = mesh?.material.map?.image as HTMLCanvasElement | undefined;
  if (!canvas) return null;
  const d = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
  let red = 0;
  let white = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i]!, g = d[i + 1]!, b = d[i + 2]!;
    if (r > 110 && r > g * 1.6 && r > b * 1.6) red++;
    else if (r > 225 && g > 225 && b > 215) white++;
  }
  const n = d.length / 4;
  return { w: canvas.width, h: canvas.height, red, white, other: n - red - white };
}

/** How many objects the stage's scene holds, and whether the set-up's group is among them. */
function sceneCount(): { children: number; objects: number; hasSetup: boolean } {
  let objects = 0;
  let hasSetup = false;
  stage.scene.traverse((o) => {
    objects++;
    if (setup && o === setup.group) hasSetup = true;
  });
  return { children: stage.scene.children.length, objects, hasSetup };
}

/**
 * A contact sheet: the routine at each time, each cropped to `crop` (viewport
 * px) and scaled by `k`, as a PNG data URL. For looking at many moments at once.
 */
async function sheet(times: number[], crop = { x: 0, y: 0, w: innerWidth, h: innerHeight }, k = 0.5, cols = 4, text = defaultText, entrance: TableEntrance = "walkOn", standX = STAND_X): Promise<string> {
  const out = document.createElement("canvas");
  const cw = Math.round(crop.w * k);
  const ch = Math.round(crop.h * k);
  const rows = Math.ceil(times.length / cols);
  out.width = cols * cw;
  out.height = rows * ch;
  const ctx = out.getContext("2d")!;
  const dpr = stage.canvas.width / innerWidth;
  for (const [i, t] of times.entries()) {
    await at(t, text, entrance, standX);
    stage.render();
    const x = (i % cols) * cw;
    const y = Math.floor(i / cols) * ch;
    ctx.fillStyle = "#eef2f5";
    ctx.fillRect(x, y, cw, ch);
    ctx.fillStyle = "#c3ccd6";
    ctx.fillRect(x, y + (GROUND_Y - crop.y) * k, cw, 1);
    ctx.drawImage(stage.canvas, crop.x * dpr, crop.y * dpr, crop.w * dpr, crop.h * dpr, x, y, cw, ch);
    ctx.strokeStyle = "#9aa3ad";
    ctx.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
    ctx.fillStyle = "#1d2433";
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.fillText(`t ${t.toFixed(2)}`, x + 6, y + 16);
  }
  return out.toDataURL("image/png");
}

/** Look from the side (the character's right), from above, or from the front (the stage's own view). For checking depth. */
function view(which: "front" | "side" | "top"): void {
  const cam = stage.camera;
  if (which === "front") {
    cam.position.set(20, 0, 0);
    cam.up.set(0, 1, 0);
    cam.lookAt(0, 0, 0);
  } else if (which === "side") {
    // camera right = world +X; the set-up's x = 0 plane lands at viewport x 640
    cam.position.set(-stage.width / 2 / stage.pixelsPerUnit, 0, 20);
    cam.up.set(0, 1, 0);
    cam.rotation.set(0, 0, 0);
  } else {
    // camera right = world -Z, camera up = world +X: x = 0 lands at viewport y 400
    cam.position.set(stage.height / 2 / stage.pixelsPerUnit, 30, 0);
    cam.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  }
  cam.updateMatrixWorld(true);
  stage.render();
}

document.querySelector(".controls")!.addEventListener("click", (e) => {
  const op = (e.target as HTMLElement).dataset.op;
  void ready.then(({ character }): unknown => {
    switch (op) {
      case "setup": freeze(false); return start();
      case "inplace": freeze(false); return start(defaultText, "inPlace");
      case "stand": freeze(false); return stand();
      case "pack": return setup?.pack();
      case "cancel": return setup?.cancel();
      case "leave": return character.leave();
      case "reduced": return character.setReducedMotion(!character.reducedMotion);
      case "play": return freeze(!frozen);
    }
    return undefined;
  });
});
scrub.addEventListener("input", () => void at(Number(scrub.value)));
stage.add({
  update: () => {
    clock.textContent = setup ? `${setup.phase} t ${setup.t.toFixed(2)} s` : "";
  },
});

Object.assign(window, {
  __tableTest: {
    id, stage, ready, THREE, GROUND_Y, CENTRE_X, STEP, VISOR_MATERIALS, posedVertices, rectOf,
    get setup() { return setup; },
    start, stand, at, tick, run, freeze, bodyRect, bodyMaterials, feet, layoutFor, clothPixels, sceneCount, sheet, view, paintCloth,
  },
});
