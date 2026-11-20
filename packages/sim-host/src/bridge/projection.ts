// Grid cell -> world -> host-page pixel, by the mapping under the plan's
// "Verified upstream facts" (proved at runtime by the walking skeleton, probe 3):
//
//   world = ( x / (gridWidth-1) * planeWidth,
//             y / (gridHeight-1) * planeHeight,
//             elevation * ftToViewUnit )           up is +Z
//   clip  = projectionMatrix * matrixWorldInverse * world
//   pixel = canvas rectangle from NDC, y flipped
//
// The projection matrix is READ OFF THE CAMERA, never rebuilt from `fov`:
// upstream's `TopDownFraming` can set a zoom and a view offset.
import type { CameraSnapshot, CellRef, GridInfo, Mat4, Projected, Rect, Vec3 } from "@hazbot/contracts";
import type { ReachIn } from "./reach-in";
import { snapshotCamera } from "./camera";

// Cells are the terrain's vertices; cell (0,0) is the world origin and cell
// (gridWidth-1, gridHeight-1) is (planeWidth, planeHeight). `elevation` is in
// feet, as `cell.elevation` gives it.
export function cellToWorld(cell: CellRef, elevation: number, grid: GridInfo): Vec3 {
  return [
    (cell.x / (grid.gridWidth - 1)) * grid.planeWidth,
    (cell.y / (grid.gridHeight - 1)) * grid.planeHeight,
    elevation * grid.ftToViewUnit,
  ];
}

// Column-major 4x4 times a column vector.
const multiply = (m: Mat4, v: readonly number[]): [number, number, number, number] => [
  m[0]! * v[0]! + m[4]! * v[1]! + m[8]! * v[2]! + m[12]! * v[3]!,
  m[1]! * v[0]! + m[5]! * v[1]! + m[9]! * v[2]! + m[13]! * v[3]!,
  m[2]! * v[0]! + m[6]! * v[1]! + m[10]! * v[2]! + m[14]! * v[3]!,
  m[3]! * v[0]! + m[7]! * v[1]! + m[11]! * v[2]! + m[15]! * v[3]!,
];

// A world point to pixels in the coordinate system `canvasRect` is given in.
// `visible` is false when the point is behind the camera, outside the near/far
// range, or outside the canvas. A point exactly on the camera plane (w = 0) is
// reported at the canvas centre, not visible.
export function projectWorld(
  world: Vec3,
  camera: Pick<CameraSnapshot, "projectionMatrix" | "matrixWorldInverse">,
  canvasRect: Rect,
): Projected {
  const view = multiply(camera.matrixWorldInverse, [world[0], world[1], world[2], 1]);
  const clip = multiply(camera.projectionMatrix, view);
  const w = clip[3];
  if (!Number.isFinite(w) || Math.abs(w) < 1e-12) {
    return { x: canvasRect.x + canvasRect.width / 2, y: canvasRect.y + canvasRect.height / 2, visible: false };
  }
  const ndcX = clip[0] / w;
  const ndcY = clip[1] / w;
  const ndcZ = clip[2] / w;
  const visible = w > 0 && ndcX >= -1 && ndcX <= 1 && ndcY >= -1 && ndcY <= 1 && ndcZ >= -1 && ndcZ <= 1;
  return {
    x: canvasRect.x + ((ndcX + 1) / 2) * canvasRect.width,
    y: canvasRect.y + ((1 - ndcY) / 2) * canvasRect.height,
    visible,
  };
}

// Cells to host-page viewport pixels, reading the camera, the canvas rectangle
// and the cells' elevations once. Null when the simulation is not ready.
export function projectCells(reach: ReachIn, cells: readonly CellRef[]): Projected[] | null {
  const read = reach.readElevations(cells);
  const camera = snapshotCamera(reach);
  const canvas = reach.canvasRect();
  if (!read.ok || !camera || !canvas.ok) return null;
  const frame = reach.frameRect();
  const rect: Rect = { x: frame.x + canvas.value.x, y: frame.y + canvas.value.y, width: canvas.value.width, height: canvas.value.height };
  return cells.map((cell, i) => projectWorld(cellToWorld(cell, read.value.elevations[i]!, read.value.grid), camera, rect));
}

export function projectCell(reach: ReachIn, cell: CellRef): Projected | null {
  return projectCells(reach, [cell])?.[0] ?? null;
}
