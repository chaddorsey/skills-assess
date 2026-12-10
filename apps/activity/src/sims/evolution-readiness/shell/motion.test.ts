// Plan 022, unit ER6: the shell's animation hook (motion.js), against stand-ins for the library's
// AgentView, Agent and PIXI.AnimatedSprite (the real ones are in vendor.js; er-shell runs them).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const SRC = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "motion.js"), "utf8");

function load() {
  const root: any = {};
  new Function("window", "globalThis", SRC)(undefined, root);
  return root.ErMotion;
}

function fakes() {
  class Sprite { __erImage: unknown; }
  class AnimatedSprite extends Sprite {
    currentSequence: string; playing = false; advanced: number[] = []; played: string[] = [];
    constructor(public sequences: Record<string, { loop?: boolean }>) { super(); this.currentSequence = Object.keys(sequences)[0]!; }
    gotoAndPlay(s: string) { this.currentSequence = s; this.playing = true; this.played.push(s); }
    advanceTime(dt: number) { this.advanced.push(dt); if (!this.sequences[this.currentSequence]!.loop) this.playing = false; }
  }
  const PIXI = { AnimatedSprite };
  const calls: string[] = [];
  class Agent {}
  class AgentView {
    _rendered = false; _sprites: Record<string, any> | null = null; removed: any[] = [];
    _container = { removeChild: (s: any) => this.removed.push(s) };
    constructor(public agent: any) {}
    rerender(_stage: unknown, context = "environment") {
      calls.push("rerender");
      const images = this.agent.getImages({ context });
      this._sprites ??= {};
      for (const layer of images) {
        this._sprites[layer.name] ??= layer.selectedImage.animations
          ? new AnimatedSprite(Object.fromEntries(layer.selectedImage.animations.map((a: any) => [a.movement, { loop: a.loop }])))
          : new Sprite();
      }
      this._rendered = true;
      if (typeof this.agent.getMovement !== "function") throw new TypeError("getMovement is not a function");
      return "done";
    }
  }
  return { PIXI, Agent, AgentView, calls, Sprite, AnimatedSprite };
}

const WALKER = { animations: [{ movement: "stop" }, { movement: "walk", loop: true }] };
const species = (images: unknown[]) => ({ imageRules: [{ name: "body", rules: images.map((image) => ({ image })) }] });

describe("motion.js", () => {
  it("isAnimated is true only for a species with an animated image", () => {
    const m = load();
    expect(m.isAnimated(species([WALKER]))).toBe(true);
    expect(m.isAnimated(species([{ path: "images/agents/seed.png" }]))).toBe(false);
    expect(m.isAnimated({})).toBe(false);
    expect(m.isAnimated(null)).toBe(false);
  });

  it("gives every agent a getMovement that answers null, once, and wraps once", () => {
    const m = load();
    const f = fakes();
    expect(m.wrap(f.AgentView, f.Agent, f.PIXI, () => 0)).toBe(true);
    expect((new f.Agent() as any).getMovement()).toBeNull();
    expect(m.wrap(f.AgentView, f.Agent, f.PIXI, () => 0)).toBe(false);
  });

  it("leaves an agent of a species with no animated image to the library alone", () => {
    const m = load();
    const f = fakes();
    m.wrap(f.AgentView, f.Agent, f.PIXI, () => 0);
    const image = { path: "images/agents/seed.png" };
    let asked = 0;
    const agent = Object.assign(new f.Agent(), { species: species([image]), _x: 0, _y: 0, getImages: () => { asked += 1; return [{ name: "body", selectedImage: image }]; } });
    const view = new f.AgentView(agent);
    expect(view.rerender(null)).toBe("done");
    expect(asked).toBe(1); // the library's own call only
    expect(view._sprites!.body.__erImage).toBeUndefined();
  });

  it("plays walk while the agent moves and stop after three still redraws, advancing by real time", () => {
    const m = load();
    const f = fakes();
    let t = 1000;
    m.wrap(f.AgentView, f.Agent, f.PIXI, () => t);
    const agent: any = Object.assign(new f.Agent(), { species: species([WALKER]), _x: 0, _y: 0, getImages: () => [{ name: "body", selectedImage: WALKER }] });
    const view = new f.AgentView(agent);
    view.rerender(null);
    const sprite = view._sprites!.body;
    expect(sprite.currentSequence).toBe("stop");
    expect(sprite.played).toEqual([]);
    expect(sprite.advanced).toEqual([0]);
    t += 50; agent._x = 5; view.rerender(null);
    expect(sprite.currentSequence).toBe("walk");
    expect(sprite.advanced.at(-1)).toBeCloseTo(0.05);
    t += 5000; agent._x = 9; view.rerender(null);
    expect(sprite.advanced.at(-1)).toBe(0.1); // capped
    for (let i = 0; i < 2; i++) { t += 50; view.rerender(null); expect(sprite.currentSequence).toBe("walk"); }
    t += 50; view.rerender(null);
    expect(sprite.currentSequence).toBe("stop");
  });

  it("drops a layer's sprite when its chosen image changes and either is animated", () => {
    const m = load();
    const f = fakes();
    m.wrap(f.AgentView, f.Agent, f.PIXI, () => 0);
    const eating = { animations: [{ movement: "stop" }, { movement: "walk" }] };
    let chosen: unknown = WALKER;
    const agent: any = Object.assign(new f.Agent(), { species: species([eating, WALKER]), _x: 0, _y: 0, getImages: () => [{ name: "body", selectedImage: chosen }] });
    const view = new f.AgentView(agent);
    view.rerender(null);
    const first = view._sprites!.body;
    view.rerender(null);
    expect(view._sprites!.body).toBe(first);
    chosen = eating;
    view.rerender(null);
    expect(view.removed).toEqual([first]);
    expect(view._sprites!.body).not.toBe(first);
    expect(view._sprites!.body.__erImage).toBe(eating);
  });
});
