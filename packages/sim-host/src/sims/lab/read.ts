// The Lab water model's state reader (plan 016, unit L4; section 6b.3, the facts member's in-frame reader): one read of
// what the model shows, by L0's method (apps/activity/e2e/lab-measure.spec.ts, `READ_SATURATION` for the banks and the
// river, `READ_STATE`'s zones for the farm and the pavement; docs/completion/016-L0.md "Measurements"), as plain data
// (contracts `LabStateRead`, rules in LAB_TIME_COURSE_FORMAT). The spec keeps its own copy: it is a measurement of L0's
// and is not edited.
//
// No patch: the model's own objects are read through two same-origin frames, as the region locator reaches them
// (./regions.ts): our simulation frame (the shell, reached through `ReachIn`) holds `#iframe-model`, whose window is the
// water page with `window.APP`: `anim.ticks`, `template`, `patches` (each with x, y, type) and `rain` (each water agent's
// x, y). Nothing is pressed, set, called (beyond reading properties) or listened to inside the frames.
//
// `readLabWorld` is pure over a plain world (the unit test builds one); `readLabState` gathers that world from the live
// model and calls it. Importable in node: nothing here touches a window when loaded.

import { LAB_TIME_COURSE_FORMAT, type LabStateRead } from "@hazbot/contracts";
import type { ReachIn } from "../../bridge/reach-in";
import { templateOf } from "./regions";

export interface LabWorldPatch {
  readonly x: number;
  readonly y: number;
  readonly type: string;
}

export interface LabWorldAgent {
  readonly x: number;
  readonly y: number;
  // Plan 019 unit G4: the x at which the reader first saw this agent, when that was after its first read of the model
  // (rain that fell since); null for an agent present at that first read. Absent when the world is read without memory.
  readonly firstSeenX?: number | null;
}

// What one read needs: the patch grid (every patch with its type), the water agents, the clock and the template.
export interface LabWorldState {
  readonly ticks: number;
  readonly template: string | null;
  readonly patches: readonly LabWorldPatch[];
  readonly rain: readonly LabWorldAgent[];
  // Plan 019 unit G4: whether the agents carry `firstSeenX` (the live reader's memory of earlier reads). Without it,
  // `bankRainInRiver` is null.
  readonly tracked?: boolean;
}

const F = LAB_TIME_COURSE_FORMAT;

// One read (LAB_TIME_COURSE_FORMAT states the rules). The grid's bounds are the patches' own.
export function readLabWorld(w: LabWorldState): LabStateRead {
  const which = templateOf(w.template);
  const none: LabStateRead = {
    ticks: w.ticks,
    template: w.template,
    bankColumns: null,
    saturatedBankColumns: null,
    standingBankColumns: null,
    riverTopY: null,
    farmStanding: null,
    pavementStanding: null,
    bankRainInRiver: null,
  };
  if (which === null || w.patches.length === 0) return none;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of w.patches) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const W = maxX - minX + 1;
  const H = maxY - minY + 1;
  const surface = new Array<number>(W).fill(-Infinity);
  const surfaceType = new Array<string>(W).fill("sky");
  const type = new Array<string>(W * H).fill("sky");
  for (const p of w.patches) {
    type[(p.y - minY) * W + (p.x - minX)] = p.type;
    if (p.type !== "sky" && p.y > surface[p.x - minX]!) {
      surface[p.x - minX] = p.y;
      surfaceType[p.x - minX] = p.type;
    }
  }
  const occ = new Uint8Array(W * H);
  for (const a of w.rain) {
    const x = Math.round(a.x) - minX;
    const y = Math.round(a.y) - minY;
    if (x >= 0 && x < W && y >= 0 && y < H) occ[y * W + x] = 1;
  }
  // Whether the patch at column index x and world y holds a water agent.
  const at = (x: number, y: number): boolean => y - minY >= 0 && y - minY < H && occ[(y - minY) * W + x] === 1;

  if (which === "water-table") {
    let banks = 0, saturated = 0, standing = 0;
    const river: number[] = [];
    for (let x = 0; x < W; x++) {
      const s = surface[x]!;
      if (s >= F.bankSurfaceAtOrAbove) {
        banks++;
        let full = true;
        for (let d = 0; d < F.saturatedDepth; d++) if (!at(x, s - d)) full = false;
        if (full) {
          saturated++;
          if (at(x, s + 1)) standing++;
        }
      } else if (s <= F.riverSurfaceAtOrBelow) {
        let y = s + 1;
        while (at(x, y)) y++;
        river.push(y - 1);
      }
    }
    river.sort((p, q) => p - q);
    const riverTopY = river.length > 0 ? river[Math.floor(river.length / 2)]! : null;
    // Plan 019 unit G4: bank rain in the river (LAB_TIME_COURSE_FORMAT): first seen in a bank column, now in a sky
    // patch of a valley column at or below the river's top.
    let bankRainInRiver: number | null = null;
    if (w.tracked === true) {
      bankRainInRiver = 0;
      if (riverTopY !== null) {
        for (const a of w.rain) {
          if (a.firstSeenX === null || a.firstSeenX === undefined) continue;
          const fx = Math.round(a.firstSeenX) - minX;
          const x = Math.round(a.x) - minX;
          const y = Math.round(a.y);
          if (fx < 0 || fx >= W || x < 0 || x >= W || y - minY < 0 || y - minY >= H) continue;
          if (surface[fx]! < F.bankSurfaceAtOrAbove || surface[x]! >= F.bankSurfaceAtOrAbove) continue;
          if (type[(y - minY) * W + x] === "sky" && y <= riverTopY) bankRainInRiver++;
        }
      }
    }
    return {
      ...none,
      bankColumns: banks,
      saturatedBankColumns: saturated,
      standingBankColumns: standing,
      riverTopY,
      bankRainInRiver,
    };
  }
  // The permeability template: water agents standing in a sky patch no more than `standingAbove` above the surface.
  const standingOn = (surfaceIs: string): number => {
    let n = 0;
    for (let x = 0; x < W; x++) {
      if (surfaceType[x] !== surfaceIs) continue;
      for (let y = 0; y < H; y++) {
        if (occ[y * W + x] !== 1 || type[y * W + x] !== "sky") continue;
        if (y + minY <= surface[x]! + F.standingAbove) n++;
      }
    }
    return n;
  };
  return { ...none, farmStanding: standingOn(F.farmSurface), pavementStanding: standingOn(F.pavementSurface) };
}

export type LabStateReadResult = { readonly ok: true; readonly read: LabStateRead } | { readonly ok: false; readonly reason: string };

// Plan 019 unit G4: the live reader's memory, per model (the water page's `APP`; a Reset or a template change loads a
// new one): for each water agent, the x at which it was first seen, or null when it was present at the first read of
// that model. Held weakly: nothing is kept for a model or an agent that is gone, and nothing is written into the frame.
const FIRST_SEEN = new WeakMap<object, WeakMap<object, number | null>>();

// The live read: the water page inside the shell, its model's world gathered into plain data, then `readLabWorld`.
export function readLabState(reach: ReachIn): LabStateReadResult {
  const found = reach.find({ by: "css", selector: "#iframe-model" });
  if (!found.ok || !found.value) return { ok: false, reason: "no model frame in the simulation frame" };
  let app: any;
  try {
    app = ((found.value as HTMLIFrameElement).contentWindow as any)?.APP;
  } catch {
    return { ok: false, reason: "the model frame cannot be reached" };
  }
  if (!app || !app.patches || !app.rain || !app.anim) return { ok: false, reason: "the model is not loaded" };
  const ticks = Number(app.anim.ticks);
  if (!Number.isInteger(ticks) || ticks < 0) return { ok: false, reason: "the model's ticks are not a whole number" };
  const patches: LabWorldPatch[] = [];
  for (const p of app.patches) patches.push({ x: Number(p.x), y: Number(p.y), type: String(p.type) });
  let seen = FIRST_SEEN.get(app);
  const first = seen === undefined;
  if (seen === undefined) {
    seen = new WeakMap();
    FIRST_SEEN.set(app, seen);
  }
  const rain: LabWorldAgent[] = [];
  for (const a of app.rain) {
    const x = Number(a.x);
    const keyable = typeof a === "object" && a !== null;
    let firstSeenX: number | null | undefined = keyable ? seen.get(a) : null;
    if (firstSeenX === undefined) {
      firstSeenX = first ? null : x;
      seen.set(a, firstSeenX);
    }
    rain.push({ x, y: Number(a.y), firstSeenX });
  }
  const template = typeof app.template === "string" ? app.template : null;
  return { ok: true, read: readLabWorld({ ticks, template, patches, rain, tracked: true }) };
}
