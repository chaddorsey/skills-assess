import { describe, expect, it } from "vitest";
import { EVIDENCE_EVERY, SEGMENT_MAX, SEGMENT_MIN, clampSeconds, planSquabble, seeded } from "./squabble";

const seeds = Array.from({ length: 200 }, (_, i) => i + 1);

describe("FR-16 squabble plan", () => {
  it("clamps the length to 3-5 s, 4 s by default", () => {
    expect(clampSeconds(undefined)).toBe(4);
    expect(clampSeconds(1)).toBe(3);
    expect(clampSeconds(9)).toBe(5);
    expect(clampSeconds(Number.NaN)).toBe(4);
  });

  it("is the same plan for the same seed", () => {
    expect(planSquabble(3, 4, seeded(7))).toEqual(planSquabble(3, 4, seeded(7)));
  });

  for (const n of [2, 3, 5])
    for (const secs of [3, 4, 5])
      it(`${n} siblings, ${secs} s: segments tile the squabble, 0.6-1.3 s each (last may be up to 1.9 s)`, () => {
        for (const s of seeds) {
          const p = planSquabble(n, secs, seeded(s));
          expect(p.seconds).toBe(secs);
          expect(p.segments[0]!.start).toBe(0);
          expect(p.segments[p.segments.length - 1]!.end).toBeCloseTo(secs, 9);
          p.segments.forEach((g, i) => {
            if (i > 0) expect(g.start).toBeCloseTo(p.segments[i - 1]!.end, 9);
            const len = g.end - g.start;
            expect(len).toBeGreaterThanOrEqual(SEGMENT_MIN - 1e-9);
            expect(len).toBeLessThanOrEqual(SEGMENT_MAX + SEGMENT_MIN + 1e-9);
            for (const x of g.talk) {
              expect(x.who).not.toBe(x.at); // nobody argues with itself
              expect(x.at).toBeGreaterThanOrEqual(0);
              expect(x.at).toBeLessThan(n);
            }
            if (i > 0) expect(g.talk[0]!.who).not.toBe(p.segments[i - 1]!.talk[0]!.who); // the floor changes hands
          });
          expect(new Set(p.segments.flatMap((g) => g.talk.map((x) => x.who))).size).toBeGreaterThanOrEqual(2);
        }
      });

  it("sometimes two talk at once (with three siblings)", () => {
    const overlaps = seeds.filter((s) => planSquabble(3, 4, seeded(s)).segments.some((g) => g.talk.length === 2)).length;
    expect(overlaps).toBeGreaterThan(seeds.length / 2);
  });

  it("evidence: at least one gesture, about one per 1.6 s, by a talker, done before the last 0.6 s", () => {
    for (const s of seeds) {
      const p = planSquabble(3, 5, seeded(s));
      const ev = p.moments.filter((m) => m.kind === "evidence");
      expect(ev.length).toBe(Math.max(1, Math.round(5 / EVIDENCE_EVERY)));
      for (const e of ev) {
        expect(e.t).toBeGreaterThanOrEqual(0.3);
        expect(e.t).toBeLessThanOrEqual(5 - 0.6);
        const seg = p.segments.find((g) => e.t >= g.start && e.t < g.end)!;
        expect(seg.talk.map((x) => x.who)).toContain(e.who);
        expect(["point", "indicate"]).toContain(e.gesture);
        expect(e.target).toBe("sim"); // no thinking box on screen
      }
    }
  });

  it("evidence: with the thinking box on screen, the first gesture goes to it", () => {
    for (const s of seeds) {
      const ev = planSquabble(3, 3, seeded(s), { thinking: true }).moments.filter((m) => m.kind === "evidence");
      expect(ev[0]!.target).toBe("thinking");
    }
  });

  it("interjections come from listeners, inside their segment", () => {
    let seen = 0;
    for (const s of seeds) {
      const p = planSquabble(3, 4, seeded(s));
      for (const m of p.moments.filter((x) => x.kind === "interject")) {
        seen++;
        const seg = p.segments.find((g) => m.t >= g.start && m.t < g.end)!;
        expect(seg.talk.map((x) => x.who)).not.toContain(m.who);
        expect(m.at).toBe(seg.talk[0]!.who);
      }
    }
    expect(seen).toBeGreaterThan(100);
  });

  it("one sibling alone still gets a plan (it argues with itself only in gestures)", () => {
    const p = planSquabble(1, 3, seeded(1));
    expect(p.segments.length).toBeGreaterThan(0);
    expect(p.moments.some((m) => m.kind === "evidence")).toBe(true);
  });
});
