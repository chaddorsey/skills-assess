// Plan 030 EA (the owner's round-5 R5-covered = fix): the intro family's slots between two fractions of the
// simulation's width (features/family.ts slotsBetween), on slotsOver's ground line; and Evolution Readiness's layout
// places them right of the model frame's lower-left toolbar.
import { describe, expect, it } from "vitest";
import { slotsBetween, slotsOver } from "./family";
import { erLayout } from "../sims/evolution-readiness/layout";

const SIM = { x: 300, y: 73, width: 945, height: 745 };

describe("plan 030 EA: slotsBetween", () => {
  it("three slots from left to right at the given fractions, on slotsOver's ground", () => {
    const s = slotsBetween(SIM, 3, 0.58, 0.96);
    expect(s.map((p) => Math.round(p.x))).toEqual([848, 1028, 1207]);
    expect(s.every((p) => p.y === slotsOver(SIM, 3)[0]!.y)).toBe(true);
  });
  it("one slot: the middle", () => {
    expect(slotsBetween(SIM, 1, 0.5, 0.7)[0]!.x).toBeCloseTo(300 + 945 * 0.6);
  });
  it("evo's layout names the fractions; every slot is at or right of the panel's middle", () => {
    // Measured in the browser (EA, it030ea2): at 0.58 the croc's and the rabbit's signs overlapped on a1p4; 0.5 spreads them.
    // Plan 030 ER2 (named edit; was { left: 0.5, right: 0.96 }): every sign in the right hand (screen left of the body).
    expect(erLayout.introFamilySlots).toEqual({ left: 0.5, right: 0.96, hand: "R" });
    for (const p of slotsBetween(SIM, 3, erLayout.introFamilySlots.left, erLayout.introFamilySlots.right)) expect(p.x).toBeGreaterThanOrEqual(SIM.x + SIM.width / 2);
  });
});
