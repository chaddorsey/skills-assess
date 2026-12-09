// The table set-up's timing tables and text layout (plan 021, unit T1 and
// Amendment 1): everything about the routine that can be checked without a
// browser. The motion itself is checked on the stage by e2e/table.spec.ts.
import { describe, expect, it } from "vitest";
import {
  CLOTH_INK,
  CLOTH_TEXT,
  PACK_SECONDS,
  SIDESTEP_SECONDS,
  TABLE_PHASES,
  TABLE_SECONDS,
  TABLE_SETUP_PHASES,
  TABLE_SETUP_SECONDS,
  TABLE_SIGN_CELL,
  TABLE_SIGN_TEXT,
  TABLE_TIMING,
  clothInFlight,
  hemLength,
  phaseAt,
  walkProgress,
} from "./table-routine";
import { DEFAULT_UNIT_PIXELS } from "./family-character";
import { SIGN_TEXT_MIN_PX, layoutSignText, type Measure } from "./sign-text";

describe("the table set-up's timing (the owner's brief: 3.0 + 2.5 + 1.5 s)", () => {
  it("is seven seconds with the walk on, four in place", () => {
    expect(TABLE_TIMING).toEqual({ walk: 3.0, table: 2.5, sign: 1.5 });
    expect(TABLE_SECONDS).toBe(7.0);
    expect(TABLE_SETUP_SECONDS).toBe(4.0);
    expect(PACK_SECONDS).toBe(0.6);
    expect(SIDESTEP_SECONDS).toBe(0.5);
  });

  it("walkOn: the phases begin at 0, 3.0 and 5.5 s; done at 7.0 s", () => {
    const at = (p: string) => TABLE_PHASES.find((x) => x.phase === p)!.t;
    expect(at("walk")).toBe(0);
    expect(at("table")).toBe(3.0);
    expect(at("sign")).toBe(5.5);
    expect(at("done")).toBe(7.0);
    expect(at("perch")).toBeGreaterThan(5.5);
    expect(at("perch")).toBeLessThan(7.0);
    expect([...TABLE_PHASES].sort((a, b) => a.t - b.t)).toEqual([...TABLE_PHASES]);
  });

  it("inPlace: the phases begin at 0 and 2.5 s; done at 4.0 s; there is no walk", () => {
    const at = (p: string) => TABLE_SETUP_PHASES.find((x) => x.phase === p)?.t;
    expect(at("walk")).toBeUndefined();
    expect(at("table")).toBe(0);
    expect(at("sign")).toBe(2.5);
    expect(at("done")).toBe(4.0);
    expect(TABLE_SETUP_PHASES.map((x) => x.phase)).toEqual(["table", "sign", "perch", "done"]);
  });

  it("phaseAt names the phase at a time, for either form", () => {
    expect(phaseAt(0)).toBe("walk");
    expect(phaseAt(2.999)).toBe("walk");
    expect(phaseAt(3.0)).toBe("table");
    expect(phaseAt(5.499)).toBe("table");
    expect(phaseAt(5.5)).toBe("sign");
    expect(phaseAt(6.999)).toBe("perch");
    expect(phaseAt(7.0)).toBe("done");
    expect(phaseAt(99)).toBe("done");
    expect(phaseAt(0, TABLE_SETUP_PHASES)).toBe("table");
    expect(phaseAt(2.499, TABLE_SETUP_PHASES)).toBe("table");
    expect(phaseAt(2.5, TABLE_SETUP_PHASES)).toBe("sign");
    expect(phaseAt(4.0, TABLE_SETUP_PHASES)).toBe("done");
  });

  it("walkProgress runs 0 to 1, never backwards, and brakes into the spot", () => {
    expect(walkProgress(0)).toBe(0);
    expect(walkProgress(1)).toBeCloseTo(1, 12);
    expect(walkProgress(-1)).toBe(0);
    expect(walkProgress(2)).toBeCloseTo(1, 12);
    let last = 0;
    for (let i = 1; i <= 300; i++) {
      const w = walkProgress(i / 300);
      expect(w).toBeGreaterThanOrEqual(last);
      last = w;
    }
    // the last tenth of the time covers less ground than a tenth in the middle
    expect(walkProgress(1) - walkProgress(0.9)).toBeLessThan((walkProgress(0.6) - walkProgress(0.5)) * 0.5);
  });
});

describe("the cloth and the sign", () => {
  it("the cloth says CHANGE MY MIND, in a dull red", () => {
    expect(CLOTH_TEXT).toBe("CHANGE MY MIND");
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(CLOTH_INK.slice(i, i + 2), 16)) as [number, number, number];
    expect(r).toBeGreaterThan(g * 1.6);
    expect(r).toBeGreaterThan(b * 1.6);
    expect(r).toBeLessThan(200); // dull, not signal red
  });

  // A measure a little wider than system-ui at weight 600 (about 0.52 em a character), so a pass here is not luck.
  const wide: Measure = (text, px) => text.length * px * 0.58;
  const TEXT_20 = "Dry fuel burns fast.";
  const TEXT_160 = "Homes built where towns meet wildland, with wooden roofs and dry brush close by, are far more likely to catch when embers fly on ahead of the fire's front edge.";

  it.each([
    ["chick", 0.62],
    ["crocodile", 0.9],
    ["rabbit", 1.0],
  ])("%s: a 20- and a 160-character sign are laid out at >= 14 px without overflow", (_id, scale) => {
    expect(TEXT_20).toHaveLength(20);
    expect(TEXT_160).toHaveLength(160);
    const cellPx = TABLE_SIGN_CELL * DEFAULT_UNIT_PIXELS * scale;
    for (const text of [TEXT_20, TEXT_160]) {
      const layout = layoutSignText(text, wide, { ...TABLE_SIGN_TEXT, cellPx });
      expect(layout.overflow).toBe(false);
      expect(layout.px).toBeGreaterThanOrEqual(SIGN_TEXT_MIN_PX);
      expect(layout.lines.join(" ").replace(/- /g, "")).toBe(text);
      // the board, and so the table, stays well inside a 1280 px page
      expect(layout.cols * cellPx).toBeLessThan(700);
    }
  });
});

describe("the thrown cloth's shape (unit T1b): a pure function of its progress", () => {
  const grid = (k: number) => {
    const out: { u: number; v: number; y: number; z: number }[] = [];
    for (let i = 0; i <= 20; i++)
      for (let j = 0; j <= 10; j++) {
        const [y, z] = clothInFlight(i / 10 - 1, j / 10, k);
        out.push({ u: i / 10 - 1, v: j / 10, y, z });
      }
    return out;
  };

  it("landed (k = 1) it lies flat at its full width", () => {
    for (const p of grid(1)) {
      expect(Math.abs(p.y)).toBeLessThan(1e-9);
      expect(p.z).toBeCloseTo(p.u, 9);
    }
    // and beyond 1 it stays so
    expect(clothInFlight(0.5, 0.5, 1.5)).toEqual(clothInFlight(0.5, 0.5, 1));
  });

  it("thrown (k = 0) it is a bundle at the hands: narrow, a little above the table", () => {
    const g = grid(0);
    expect(Math.max(...g.map((p) => Math.abs(p.z)))).toBeLessThanOrEqual(0.13);
    expect(Math.min(...g.map((p) => p.y))).toBeGreaterThan(0);
    expect(Math.max(...g.map((p) => p.y))).toBeLessThan(0.3);
  });

  it("in the air it rises well above the table, spreads steadily, and is not a flat sheet", () => {
    const peak = (k: number) => Math.max(...grid(k).map((p) => p.y));
    expect(peak(0.35)).toBeGreaterThan(0.5); // GLB units above the table top
    expect(peak(0.35)).toBeGreaterThan(peak(0.1));
    expect(peak(0.35)).toBeGreaterThan(peak(0.8));
    // the leading edge goes up and over: higher than the held edge early, lower late
    expect(clothInFlight(0, 0, 0.35)[0]).toBeGreaterThan(clothInFlight(0, 1, 0.35)[0]);
    expect(clothInFlight(0, 0, 0.9)[0]).toBeLessThan(clothInFlight(0, 1, 0.9)[0]);
    // the width only grows
    let w = 0;
    for (let k = 0; k <= 1.0001; k += 0.05) {
      const now = Math.max(...grid(k).map((p) => Math.abs(p.z)));
      expect(now).toBeGreaterThanOrEqual(w - 0.06); // (the ripple along the edge: 5%)
      w = Math.max(w, now);
    }
    // not flat: across the leading edge mid-flight the height varies by more than 0.1
    const lead = grid(0.4).filter((p) => p.v === 0).map((p) => p.y);
    expect(Math.max(...lead) - Math.min(...lead)).toBeGreaterThan(0.1);
  });

  it("is continuous in time: in one 60 Hz frame of its 0.4 s flight no point moves more than 0.15 up or down, or 0.2 of the half-width sideways", () => {
    const dk = 1 / 60 / 0.4;
    for (let k = 0; k < 1; k += dk) {
      const a = grid(k);
      const b = grid(k + dk);
      for (let i = 0; i < a.length; i++) {
        expect(Math.abs(a[i]!.y - b[i]!.y)).toBeLessThan(0.15);
        expect(Math.abs(a[i]!.z - b[i]!.z)).toBeLessThan(0.2);
      }
    }
  });
});

describe("the cloth's hem (unit T4): a pure function of the place along a drop", () => {
  const W = 4.3; // a drop's width, GLB units
  const FOLDS = 7;
  const at = (u: number, a = 1, b = 1): number => hemLength(u, W, FOLDS, a, b);

  it("hangs between 0.9 and 1.1 of the drop's length everywhere", () => {
    for (let i = 0; i <= 400; i++) {
      const h = at(i / 400 - 0.5);
      expect(h).toBeGreaterThanOrEqual(0.9);
      expect(h).toBeLessThanOrEqual(1.1 + 1e-9);
    }
  });

  it("is scalloped: it rides up in each hollow between two folds, by at least 0.04 of the drop", () => {
    // away from the corners' swags: the fold lines at (i / FOLDS), the hollows half-way between
    for (let i = 2; i < FOLDS - 2; i++) {
      const fold = at(i / FOLDS - 0.5);
      const hollow = at((i + 0.5) / FOLDS - 0.5);
      expect(fold - hollow).toBeGreaterThanOrEqual(0.04);
    }
  });

  it("hangs lowest at a corner that has a swag, and not at one that has none", () => {
    const middle = at(0);
    expect(at(-0.5)).toBeGreaterThan(middle + 0.05);
    expect(at(0.5)).toBeGreaterThan(middle + 0.05);
    expect(at(0.5, 1, 0)).toBeLessThan(at(0.5, 1, 1) - 0.05);
    expect(at(-0.5, 0, 1)).toBeLessThan(at(-0.5, 1, 1) - 0.05);
  });
});
