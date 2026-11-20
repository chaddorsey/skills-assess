// `view` (plan Unit 10, R29): move the simulation's camera to frame a region.
// Never while the student is dragging (a pointer down on the simulation).
// Before the first move the student's pose is captured; a "back to my view"
// button on OUR surface (outside the terrain) restores it. A second `view`
// before restoring keeps the ORIGINAL captured pose. `restoreView`
// (restore-view.ts) is the same restoration as an action.
import type { ActionOf, CameraPose, Vec3 } from "@hazbot/contracts";
import { describeRegion } from "./highlight";
import type { RealiserContext, RealiserResult } from "./types";

const copyPose = (p: CameraPose): CameraPose => ({
  position: [...p.position] as unknown as Vec3,
  target: [...p.target] as unknown as Vec3,
  up: [...p.up] as unknown as Vec3,
});

export interface ViewDirector {
  view(action: ActionOf<"view">): RealiserResult;
  // Restores the captured pose; refuses when there is nothing to restore.
  restore(): RealiserResult;
  // The captured pose, or null (plain data).
  captured(): CameraPose | null;
}

export function createViewDirector(context: RealiserContext): ViewDirector {
  let captured: CameraPose | null = null;

  const forget = (): void => {
    captured = null;
    context.restoreButton?.hide();
  };

  const restore = (): RealiserResult => {
    const camera = context.simCamera;
    if (!camera) return { ok: false, reason: "the simulation's camera is not available (simCamera port not wired)" };
    if (!captured) return { ok: false, reason: "there is no view to restore: the view has not been moved" };
    if (!camera.writePose(captured)) return { ok: false, reason: "the simulation's camera is not ready" };
    forget();
    context.announce?.("The view is back where you left it.");
    return { ok: true };
  };

  // A reload resets the simulation's camera; the captured pose means nothing now.
  context.simEvents?.onReload(forget);

  return {
    captured: () => (captured ? copyPose(captured) : null),
    restore,
    view(action) {
      const camera = context.simCamera;
      if (!camera) return { ok: false, reason: "the simulation's camera is not available (simCamera port not wired)" };
      if (!context.findRegion) return { ok: false, reason: "regions cannot be looked up (findRegion port not wired)" };
      if (!context.restoreButton) {
        return { ok: false, reason: "the view cannot be given back (restoreButton port not wired)" };
      }
      if (!context.simPointer) {
        return { ok: false, reason: "whether the student is using the simulation cannot be read (simPointer port not wired)" };
      }
      if (context.simPointer.isDown()) {
        return { ok: false, reason: "a pointer is down on the simulation: the view is not moved while the student is using it" };
      }
      const region = context.findRegion(action.region);
      if (!region) {
        const r = action.region;
        return { ok: false, reason: `region ${r.name}${r.index === undefined ? "" : `[${r.index}]`} does not currently exist` };
      }
      const pose = camera.framePose(region.bounds);
      if (!pose) return { ok: false, reason: "the simulation's camera is not ready" };
      const before = captured ?? camera.readPose();
      if (!before) return { ok: false, reason: "the simulation's camera is not ready" };
      if (!camera.writePose(pose)) return { ok: false, reason: "the simulation's camera is not ready" };
      // Keep the ORIGINAL pose across a second `view`.
      if (!captured) captured = copyPose(before);
      context.restoreButton.show(() => {
        restore();
      });
      context.announce?.(`The view moved to show the ${describeRegion(action.region)}. "Back to my view" returns it.`);
      return { ok: true };
    },
  };
}
