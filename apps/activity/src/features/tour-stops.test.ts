// Plan 031, unit T (T2, T3; docs/completion/031-T.md): the page tours as tour=1 plays them, for every family. The
// simulations' own scripts are unchanged; the page shapes them (features/tour-stops.ts): each ends on its family's
// Play/Start control (`playControl`; wildfire has none) and Hazbot moves to each anchor he points at, then the ring comes on.
import { describe, expect, it } from "vitest";
import { EVO_PAGE_TOURS, LAB_PAGE_TOURS } from "@hazbot/contracts";
import { SIMS } from "../sims/index";
import { floodScripts, FLOOD_PAGE_TOURS, floodPageTour } from "../sims/flooding-model/scripts";
import { parseScript } from "../sources/script/language";
import { endOnPlay, lineTarget, playControlOf, shapeTour, shapeTours, tourParts, withMoves } from "./tour-stops";

const tours = (key: string): Record<string, string> => Object.fromEntries(Object.entries(SIMS[key]!.scripts ?? {}).filter(([n]) => n.startsWith("tour-")));
const steps = (text: string): string[] => text.split("\n").map((l) => l.trim()).filter((l) => l !== "" && !l.startsWith("#"));
// The anchors rung, in order.
const rung = (text: string): string[] => steps(text).flatMap((l) => /^pulse (\S+)$/.exec(l)?.[1] ?? []);

describe("each family's Play control (the layout's playControl)", () => {
  it("flood start-stop-button, Evolution Readiness play, the Lab start-pause; wildfire none; each in its vocabulary", () => {
    expect(playControlOf(SIMS["flooding-model"]!.layout)).toBe("start-stop-button");
    expect(playControlOf(SIMS["evolution-readiness"]!.layout)).toBe("play");
    expect(playControlOf(SIMS.lab!.layout)).toBe("start-pause");
    expect(playControlOf(SIMS["wildfire-model"]!.layout)).toBeNull();
    for (const key of ["flooding-model", "evolution-readiness", "lab"]) expect(Object.keys(SIMS[key]!.vocabulary.anchors), key).toContain(playControlOf(SIMS[key]!.layout));
  });
});

describe("T2: every page tour ends on Play (tour=1)", () => {
  it("how each tour got there: flood's five tours gain a Play stop; every Evolution Readiness and Lab tour's Play stop is moved last; wildfire is unchanged", () => {
    const how = (key: string) => shapeTours(tours(key), playControlOf(SIMS[key]!.layout)).endOnPlay;
    expect(how("flooding-model")).toEqual({ "tour-a1p7": "added", "tour-a2p6": "added", "tour-a4p5": "added", "tour-a5p5": "added", "tour-open": "added" });
    expect(new Set(Object.values(how("evolution-readiness")))).toEqual(new Set(["moved"]));
    expect(Object.keys(how("evolution-readiness"))).toHaveLength(21);
    expect(how("lab")).toEqual({ "tour-a2p5": "moved", "tour-a3p2": "moved" });
    expect(how("wildfire-model")).toEqual({ "tour-a2p3": "no-play-control", "tour-a2p4": "no-play-control", "tour-a2p5": "no-play-control" });
  });

  it("the last anchor rung is Play, and the last stop is look, move, point at Play, ring it, wait, clear; then goHome", () => {
    for (const key of ["flooding-model", "evolution-readiness", "lab"]) {
      const play = playControlOf(SIMS[key]!.layout)!;
      for (const [name, text] of Object.entries(shapeTours(tours(key), play).scripts)) {
        expect(rung(text).at(-1), `${key} ${name}`).toBe(play);
        // Plan 031 iteration 2, I2-T2: Play is rung once, at the end, in every shaped tour (no earlier Play stop).
        expect(rung(text).filter((a) => a === play), `${key} ${name}`).toEqual([play]);
        const s = steps(text);
        expect(s.slice(-7, -2), `${key} ${name}`).toEqual([`lookAt anchor:${play}`, `moveTo anchor:${play}`, `pointAt anchor:${play}`, `pulse ${play}`, s.at(-3)!]);
        expect(s.at(-3), `${key} ${name}`).toMatch(/^wait \d/);
        expect(s.slice(-2), `${key} ${name}`).toEqual(["clearPulse", "goHome"]);
        // Each still parses with its simulation's vocabulary (but flood's open-page tour, which names page anchors and
        // parses only with the page's vocabulary, as the simulation's own does: sims/flooding-model/scripts.ts).
        if (name !== "tour-open") expect(parseScript(text, SIMS[key]!.vocabulary).ok, `${key} ${name}`).toBe(true);
      }
    }
  });

  it("flood a1p7 (the owner's case): the approved stops in order, then Start, rung once", () => {
    const text = shapeTour(FLOOD_PAGE_TOURS["tour-a1p7"]!, "start-stop-button").text;
    expect(rung(text)).toEqual(["rain-intensity", "rain-duration", "starting-water-level", "graph-tab", "maps-tab", "time-slider", "start-stop-button"]);
    expect(rung(floodPageTour("a1p7")!)).toEqual(["rain-intensity", "rain-duration", "starting-water-level", "graph-tab", "maps-tab", "time-slider"]);
  });

  it("a moved Play stop keeps its lines; nothing else is reordered; the simulations' own scripts are unchanged", () => {
    const a6p2 = EVO_PAGE_TOURS["tour-a6p2"]!;
    expect(rung(a6p2)).toEqual(["play", "up", "hunger-slider"]);
    const ended = endOnPlay(a6p2, "play");
    expect(ended.how).toBe("moved");
    expect(rung(ended.text)).toEqual(["up", "hunger-slider", "play"]);
    expect(steps(ended.text).slice(-6)).toEqual(["lookAt anchor:play", "pointAt anchor:play", "pulse play", "wait 2s", "clearPulse", "goHome"]);
    expect([...steps(ended.text)].sort()).toEqual([...steps(a6p2)].sort());
    const a3p2 = LAB_PAGE_TOURS["tour-a3p2"]!;
    expect(steps(endOnPlay(a3p2, "start-pause").text).filter((l) => l.startsWith("pointAt"))).toEqual(["pointAt anchor:rain-slider", "pointAt anchor:follow-droplet", "pointAt region:farm:0", "pointAt region:pavement:0", "pointAt anchor:start-pause"]);
    // The simulation's own scripts (script=tour-<page>) are not touched.
    expect(SIMS["flooding-model"]!.scripts).toBe(floodScripts);
    expect(floodScripts["tour-a1p7"]).toBe(floodPageTour("a1p7"));
    expect(SIMS["evolution-readiness"]!.scripts!["tour-a6p2"]).toBe(a6p2);
  });

  it("a tour already ending on Play is unchanged; a stop before the added one that leaves a ring gets a clearPulse", () => {
    const already = "lookAt anchor:a\npulse a\nwait 1s\nclearPulse\nlookAt anchor:p\npointAt anchor:p\npulse p\nwait 1s\nclearPulse\ngoHome\n";
    expect(endOnPlay(already, "p")).toEqual({ text: already, how: "already" });
    const ringOn = "lookAt anchor:a\npulse a\nwait 1s\ngoHome";
    expect(steps(endOnPlay(ringOn, "p").text)).toEqual(["lookAt anchor:a", "pulse a", "wait 1s", "clearPulse", "lookAt anchor:p", "pointAt anchor:p", "pulse p", "wait 3s", "clearPulse", "goHome"]);
    expect(endOnPlay(ringOn, null)).toEqual({ text: ringOn, how: "no-play-control" });
  });
});

describe("T3: Hazbot moves to each anchor he points at, then the ring comes on", () => {
  it("a moveTo is put before each pointAt at an anchor that has none; nothing else moves", () => {
    expect(steps(withMoves("lookAt anchor:x\npointAt anchor:x\npulse x\nwait 2s\nclearPulse\ngoHome"))).toEqual(["lookAt anchor:x", "moveTo anchor:x", "pointAt anchor:x", "pulse x", "wait 2s", "clearPulse", "goHome"]);
    // Already moving: unchanged.
    const moving = "pulse x\nmoveTo anchor:x\npointAt anchor:x\nwait 2s\nclearPulse\ngoHome";
    expect(withMoves(moving)).toBe(moving);
    // Pointed, not rung (wildfire's Setup, the Lab's follow button): the move only.
    expect(steps(withMoves("lookAt anchor:y\npointAt anchor:y\nwait 2s\ngoHome"))).toEqual(["lookAt anchor:y", "moveTo anchor:y", "pointAt anchor:y", "wait 2s", "goHome"]);
    // A region is not moved to; a lookAt-only stop is unchanged.
    const region = "lookAt region:field:0\npointAt region:field:0\nwait 1500ms\nlookAt anchor:s\nwait 3s\nclearPulse\ngoHome";
    expect(withMoves(region)).toBe(region);
  });

  it("every family's shaped tours: each pointAt at an anchor is just after a moveTo to it, and every ring of an anchor he moves to comes after the move", () => {
    for (const key of ["flooding-model", "evolution-readiness", "lab", "wildfire-model"]) {
      for (const [name, text] of Object.entries(shapeTours(tours(key), playControlOf(SIMS[key]!.layout)).scripts)) {
        const s = steps(text);
        s.forEach((l, i) => {
          const m = /^pointAt (anchor:\S+)$/.exec(l);
          if (m) expect(s[i - 1], `${key} ${name} line ${i}`).toBe(`moveTo ${m[1]}`);
          const p = /^pulse (\S+)$/.exec(l);
          if (p && s.includes(`moveTo anchor:${p[1]}`)) expect(s.lastIndexOf(`moveTo anchor:${p[1]}`, i), `${key} ${name} ${l}`).toBeGreaterThan(-1);
        });
        // Only order and moves change: the shaped tour's lines are the simulation's, plus moveTo lines and T2's.
        const extra = s.filter((l) => !steps(tours(key)[name]!).includes(l));
        expect(extra.every((l) => /^moveTo anchor:\S+$/.test(l) || l === "clearPulse" || l === "wait 3s" || /^(lookAt|pointAt) anchor:\S+$/.test(l) || /^pulse \S+$/.test(l)), `${key} ${name}: ${extra.join(" | ")}`).toBe(true);
      }
    }
  });

  it("wildfire a2p3: Hazbot moves to Setup and to the Spark (then rings it); the zones and Start are as before", () => {
    const s = steps(shapeTour(tours("wildfire-model")["tour-a2p3"]!, null).text);
    expect(s).toEqual([
      "lookAt anchor:terrain-button", "moveTo anchor:terrain-button", "pointAt anchor:terrain-button", "wait 1500ms",
      "lookAt region:zone:0", "pointAt region:zone:0", "wait 1s", "lookAt region:zone:1", "pointAt region:zone:1", "wait 1500ms",
      "lookAt anchor:spark-button", "moveTo anchor:spark-button", "pointAt anchor:spark-button", "pulse spark-button", "wait 1500ms",
      "lookAt anchor:start-button", "wait 3s", "clearPulse", "goHome",
    ]);
  });
});

describe("the stop reader", () => {
  it("a line's target; stops split where the target changes; comments go with the next stop; the tail is the last goHome", () => {
    expect(lineTarget("pulse x")).toBe("anchor:x");
    expect(lineTarget("  pointAt region:zone:0 ")).toBe("region:zone:0");
    expect(lineTarget("wait 2s")).toBeNull();
    const p = tourParts("# a\nlookAt anchor:a\nwait 1s\n# b\npulse b\nclearPulse\ngoHome\n");
    expect(p.stops.map((s) => [s.target, s.lines])).toEqual([
      ["anchor:a", ["# a", "lookAt anchor:a", "wait 1s"]],
      ["anchor:b", ["# b", "pulse b", "clearPulse"]],
    ]);
    expect(p.tail).toEqual(["goHome", ""]);
  });
});
