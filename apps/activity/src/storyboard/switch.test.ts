// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { loadStoryboard, storyboardOn } from "./switch";

describe("storyboard switch", () => {
  it("is on only for storyboard=1", () => {
    expect(storyboardOn("?storyboard=1")).toBe(true);
    expect(storyboardOn("?sim=flooding-model&storyboard=1&drafts=1")).toBe(true);
    for (const s of ["", "?storyboard=0", "?storyboard=true", "?storyboards=1"]) expect(storyboardOn(s)).toBe(false);
  });
  it("without the switch the loader is never called and the DOM is byte-identical", () => {
    document.body.innerHTML = `<div id="app"><p>page</p></div>`;
    const before = document.documentElement.outerHTML;
    const load = vi.fn(() => Promise.resolve(null));
    expect(loadStoryboard("?sim=flooding-model&page=a2p1", load)).toBeNull();
    expect(load).not.toHaveBeenCalled();
    expect(document.documentElement.outerHTML).toBe(before);
  });
  it("with the switch the loader is called once", () => {
    const load = vi.fn(() => Promise.resolve(1));
    expect(loadStoryboard("?storyboard=1", load)).not.toBeNull();
    expect(load).toHaveBeenCalledTimes(1);
  });
});
