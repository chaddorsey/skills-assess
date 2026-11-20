// The pure projection against hand-computed cases, the flat-grid mapping of
// corner cells, and the pure framing pose. No DOM.
import { describe, expect, it } from "vitest";
import type { CameraSnapshot, GridInfo, Mat4, Rect } from "@hazbot/contracts";
import { framePoseForBox } from "./camera";
import { cellToWorld, projectWorld } from "./projection";

const IDENTITY: Mat4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

// three.js `makePerspective` for a camera looking down -Z with a 90° vertical
// field of view (f = 1), aspect 2, near 1, far 3, column-major:
//   x' = x * f/aspect = 0.5x      y' = y * f = y
//   z' = z*(far+near)/(near-far) + 2*far*near/(near-far) = -2z - 3
//   w' = -z
const PERSPECTIVE: Mat4 = [0.5, 0, 0, 0, 0, 1, 0, 0, 0, 0, -2, -1, 0, 0, -3, 0];

const cam = (projectionMatrix: Mat4, matrixWorldInverse: Mat4) => ({ projectionMatrix, matrixWorldInverse });

describe("projectWorld", () => {
  const canvas: Rect = { x: 0, y: 0, width: 200, height: 100 };

  it("maps NDC to the canvas with an identity-like camera, y flipped", () => {
    // Identity matrices: clip = world, w = 1, so NDC = world.
    expect(projectWorld([0, 0, 0], cam(IDENTITY, IDENTITY), canvas)).toEqual({ x: 100, y: 50, visible: true });
    // NDC (0.5, 0.5): x = (1.5/2)*200 = 150, y = (0.5/2)*100 = 25.
    expect(projectWorld([0.5, 0.5, 0], cam(IDENTITY, IDENTITY), canvas)).toEqual({ x: 150, y: 25, visible: true });
    // The canvas corners are the NDC corners.
    expect(projectWorld([-1, 1, 0], cam(IDENTITY, IDENTITY), canvas)).toEqual({ x: 0, y: 0, visible: true });
    expect(projectWorld([1, -1, 0], cam(IDENTITY, IDENTITY), canvas)).toEqual({ x: 200, y: 100, visible: true });
  });

  it("reports a point outside the canvas as not visible, with its true pixel", () => {
    // NDC x = 2: x = (3/2)*200 = 300, off the right edge.
    expect(projectWorld([2, 0, 0], cam(IDENTITY, IDENTITY), canvas)).toEqual({ x: 300, y: 50, visible: false });
    expect(projectWorld([0, -1.5, 0], cam(IDENTITY, IDENTITY), canvas)).toEqual({ x: 100, y: 125, visible: false });
  });

  it("projects through a known perspective matrix and applies the canvas offset", () => {
    const offset: Rect = { x: 10, y: 20, width: 200, height: 100 };
    // (1,1,-2): clip = (0.5, 1, 1, 2) -> NDC (0.25, 0.5, 0.5)
    // x = 10 + (1.25/2)*200 = 135, y = 20 + (0.5/2)*100 = 45.
    const p = projectWorld([1, 1, -2], cam(PERSPECTIVE, IDENTITY), offset);
    expect(p.x).toBeCloseTo(135, 10);
    expect(p.y).toBeCloseTo(45, 10);
    expect(p.visible).toBe(true);
    // The same point with no offset lands exactly (10, 20) to the upper left.
    const q = projectWorld([1, 1, -2], cam(PERSPECTIVE, IDENTITY), canvas);
    expect(p.x - q.x).toBeCloseTo(10, 10);
    expect(p.y - q.y).toBeCloseTo(20, 10);
  });

  it("applies the view matrix before the projection", () => {
    // A camera at x = 1: the view matrix translates by -1 in x (element 12).
    const view: Mat4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 1];
    // (1,0,-2) is straight ahead of that camera: the canvas centre.
    expect(projectWorld([1, 0, -2], cam(PERSPECTIVE, view), canvas)).toEqual({ x: 100, y: 50, visible: true });
  });

  it("reports a point behind the camera as not visible", () => {
    // (1,1,2): w = -z = -2 < 0.
    expect(projectWorld([1, 1, 2], cam(PERSPECTIVE, IDENTITY), canvas).visible).toBe(false);
    // On the camera plane (w = 0): canvas centre, not visible, no NaN.
    expect(projectWorld([3, 4, 0], cam(PERSPECTIVE, IDENTITY), canvas)).toEqual({ x: 100, y: 50, visible: false });
  });

  it("reports a point beyond the far plane or nearer than the near plane as not visible", () => {
    // z = -4: NDC z = (8-3)/4 = 1.25 > 1.  z = -0.5: NDC z = (1-3)/0.5 = -4 < -1.
    expect(projectWorld([0, 0, -4], cam(PERSPECTIVE, IDENTITY), canvas).visible).toBe(false);
    expect(projectWorld([0, 0, -0.5], cam(PERSPECTIVE, IDENTITY), canvas).visible).toBe(false);
    expect(projectWorld([0, 0, -2], cam(PERSPECTIVE, IDENTITY), canvas).visible).toBe(true);
  });
});

describe("cellToWorld", () => {
  // Rung 1's grid: 240 x 160 cells over a 120000 x 80000 ft model.
  const grid: GridInfo = { gridWidth: 240, gridHeight: 160, planeWidth: 1, planeHeight: 80000 / 120000, ftToViewUnit: 1 / 120000 };

  it("maps the corner cells of a flat grid to the corners of the plane", () => {
    expect(cellToWorld({ x: 0, y: 0 }, 0, grid)).toEqual([0, 0, 0]);
    expect(cellToWorld({ x: 239, y: 0 }, 0, grid)).toEqual([1, 0, 0]);
    expect(cellToWorld({ x: 0, y: 159 }, 0, grid)).toEqual([0, 80000 / 120000, 0]);
    expect(cellToWorld({ x: 239, y: 159 }, 0, grid)).toEqual([1, 80000 / 120000, 0]);
  });

  it("puts elevation on +Z in view units", () => {
    const w = cellToWorld({ x: 60, y: 40 }, 1200, grid);
    expect(w[0]).toBeCloseTo(60 / 239, 12);
    expect(w[1]).toBeCloseTo((40 / 159) * (2 / 3), 12);
    expect(w[2]).toBeCloseTo(0.01, 12);
  });
});

describe("framePoseForBox", () => {
  // A camera 2 above the origin looking straight down -Z, screen-up +Y,
  // with tan(half angle) = 1 both ways (projection elements 0 and 5 are 1).
  const camera: CameraSnapshot = {
    position: [0, 0, 2],
    target: [0, 0, 0],
    up: [0, 1, 0],
    projectionMatrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -2, -1, 0, 0, -3, 0],
    matrixWorldInverse: IDENTITY,
  };

  it("keeps the look direction, targets the box centre, and backs off until the box fits", () => {
    // Half-extent 2 at tan = 1 needs distance 2; with the margin 1.25 -> 2.5.
    const pose = framePoseForBox({ min: [1, -2, 0], max: [5, 2, 0] }, camera);
    expect(pose.target).toEqual([3, 0, 0]);
    expect(pose.position[0]).toBeCloseTo(3, 12);
    expect(pose.position[1]).toBeCloseTo(0, 12);
    expect(pose.position[2]).toBeCloseTo(2.5, 12);
    expect(pose.up).toEqual([0, 1, 0]);
  });

  it("uses the narrower axis of the view", () => {
    // Horizontal tan(half) = 1/2 (element 0 is 2): half-extent 1 needs 2, x1.25 = 2.5.
    const narrow = { ...camera, projectionMatrix: [2, 0, 0, 0, 0, 1, 0, 0, 0, 0, -2, -1, 0, 0, -3, 0] };
    const pose = framePoseForBox({ min: [-1, -1, 0], max: [1, 1, 0] }, narrow);
    expect(pose.position[2]).toBeCloseTo(2.5, 12);
  });

  it("accounts for the part of the box nearer the camera", () => {
    // Top face at z = 1 is 0.5 nearer than the centre (z = 0.5): 0.5 + 1*1 = 1.5 with margin 1.
    const pose = framePoseForBox({ min: [-1, -1, 0], max: [1, 1, 1] }, camera, { margin: 1 });
    expect(pose.target).toEqual([0, 0, 0.5]);
    expect(pose.position[2] - pose.target[2]).toBeCloseTo(1.5, 12);
  });

  it("clamps the distance to upstream's limits", () => {
    const tiny = framePoseForBox({ min: [0, 0, 0], max: [0.01, 0.01, 0] }, camera);
    expect(tiny.position[2] - tiny.target[2]).toBeCloseTo(0.8, 12);
    const huge = framePoseForBox({ min: [-50, -50, 0], max: [50, 50, 0] }, camera);
    expect(huge.position[2] - huge.target[2]).toBeCloseTo(5, 12);
    const custom = framePoseForBox({ min: [-50, -50, 0], max: [50, 50, 0] }, camera, { maxDistance: 3 });
    expect(custom.position[2] - custom.target[2]).toBeCloseTo(3, 12);
  });
});
