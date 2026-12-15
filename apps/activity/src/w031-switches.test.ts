// Plan 031, unit W3 and W5 (docs/completion/031-W.md; the owner, 2026-12-14: "Turn on wildfire tour by default." and
// "Put storyboards and replay on for evo by default."): the switches read as on from the merged parameters; the address
// still wins.
import { describe, expect, it } from "vitest";
import { mergeDefaults } from "./defaults";
import { tourOn } from "./features/tour";
import { storyboardOn } from "./storyboard/switch";
import { SIMS } from "./sims/index";

const ON = { on: true, source: "url" } as const;

describe("plan 031 W3: wildfire's page tours on by default", () => {
  it("tour=1 from the profile on every wildfire page; tour=0 in the address turns it off; the profile off leaves the address alone", () => {
    for (const p of ["a2p3", "a2p4", "a2p5"]) expect([p, tourOn(mergeDefaults(`?sim=wildfire-model&page=${p}`, "wildfire-model", ON).search)]).toEqual([p, true]);
    expect(tourOn(mergeDefaults("?sim=wildfire-model&page=a2p3&tour=0", "wildfire-model", ON).search)).toBe(false);
    expect(mergeDefaults("?sim=wildfire-model&page=a2p3", "wildfire-model", { on: false, source: "build" }).search).toBe("?sim=wildfire-model&page=a2p3");
  });
  it("each wildfire page has a page tour to play (the simulation's tour-<page> script)", () => {
    const scripts = (SIMS["wildfire-model"] as { scripts?: Record<string, unknown> }).scripts ?? {};
    for (const p of ["a2p3", "a2p4", "a2p5"]) expect([p, `tour-${p}` in scripts]).toEqual([p, true]);
  });
  // Plan 031, unit K (K1; named edit; was "the Lab's profile still has no tour", false): the owner's "1) Yes" puts
  // tour=1 in the Lab's profile; tour=0 in the address still turns it off.
  it("the Lab's profile has the tour too (plan 031 K1); tour=0 turns it off", () => {
    expect(tourOn(mergeDefaults("?sim=lab&page=a2p5", "lab", ON).search)).toBe(true);
    expect(tourOn(mergeDefaults("?sim=lab&page=a2p5&tour=0", "lab", ON).search)).toBe(false);
  });
});

describe("plan 031 W5: Evolution Readiness's storyboard on by default", () => {
  it("storyboard=1 from the profile; storyboard=0 in the address turns it off", () => {
    expect(storyboardOn(mergeDefaults("?sim=evolution-readiness&page=a1p3", "evolution-readiness", ON).search)).toBe(true);
    expect(storyboardOn(mergeDefaults("?sim=evolution-readiness&page=a1p3&storyboard=0", "evolution-readiness", ON).search)).toBe(false);
  });
});
