// What crosses from the simulation's iframe to the host (K2): plain data only —
// numbers, strings, booleans, arrays and plain objects of those. Never a live
// object from the iframe, never a three.js object. Every shape here must
// survive `structuredClone` unchanged, which is what keeps a later
// message-based (cross-origin) bridge possible.

import type { RegionName } from "./actions";

// A rectangle in host-page viewport pixels.
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

// A grid cell, in the simulation's own cell coordinates.
export interface CellRef {
  readonly x: number;
  readonly y: number;
}

// A missing anchor is reported as not-found, never as a zero rectangle.
export type AnchorLookup =
  | { readonly found: true; readonly testId: string; readonly rect: Rect }
  | { readonly found: false; readonly testId: string };

export type Vec3 = readonly [number, number, number];
// Column-major, as three.js stores `Matrix4.elements`.
export type Mat4 = readonly number[];

export interface CameraPose {
  readonly position: Vec3;
  readonly target: Vec3;
  readonly up: Vec3;
}

export interface CameraSnapshot extends CameraPose {
  readonly projectionMatrix: Mat4;
  readonly matrixWorldInverse: Mat4;
}

export interface GridInfo {
  readonly gridWidth: number;
  readonly gridHeight: number;
  // The terrain plane's extent in view units.
  readonly planeWidth: number;
  readonly planeHeight: number;
  // Multiplies a cell's elevation (feet) into view units along +Z.
  readonly ftToViewUnit: number;
}

// The fire state of every cell, row-major (index = y * gridWidth + x), using
// the simulation's own numeric FireState values.
export interface CellStateSnapshot {
  readonly grid: GridInfo;
  readonly cellsStateFlag: number;
  readonly fireState: readonly number[];
  readonly zoneIndex: readonly number[];
  readonly elevation: readonly number[];
  readonly sparks: readonly CellRef[];
  readonly towns: readonly { readonly name: string; readonly x: number; readonly y: number }[];
}

export interface CellBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

export interface Region {
  readonly name: RegionName;
  // Position among regions of the same name: components largest first; zones,
  // sparks and towns in the simulation's own order.
  readonly index: number;
  readonly cellCount: number;
  readonly bounds: CellBounds;
  readonly centroid: CellRef;
  readonly cells: readonly CellRef[];
  // The region's cells that touch a cell outside it (4-neighbour) or the grid edge.
  readonly boundary: readonly CellRef[];
}

// A point projected to host-page viewport pixels.
export interface Projected {
  readonly x: number;
  readonly y: number;
  // False when behind the camera or outside the simulation's canvas.
  readonly visible: boolean;
}

// Linear RGBA in 0..1, as the patch-0002 hook takes it.
export type HighlightColor = readonly [number, number, number, number];

export interface HighlightRequest {
  readonly cells: readonly CellRef[];
  readonly color: HighlightColor;
}
