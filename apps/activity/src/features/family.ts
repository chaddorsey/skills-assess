// The family on the surface (task D1, plan
// docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md, "Family-ready
// pass"). Loaded on demand, only when the URL carries `family=` (see main.ts);
// without the switch none of this exists and the surface is unchanged.
//
// Owner decisions this follows:
// - FR-9: the family may take centre stage over the simulation, more than
//   three at a time. Slots are spread across the middle of the simulation's
//   frame, not beside it (at 1280 x 800 there is no room beside it, D4).
// - FR-9a: the simulation stays live and keeps running. The family is drawn on
//   Hazbot's stage canvas, which takes no pointer events, so nothing blocks
//   the simulation's controls; collisions are logged (docs/completion/FR-D4.md).
// - FR-11: only chick, crocodile and rabbit are built. A layout with more
//   slots repeats ids as stand-ins, e.g. `family=chick,crocodile,rabbit,chick,rabbit`.
//
// `family=1` means the three built characters.
import { FamilyCharacter, type FamilyAssetUrls } from "@hazbot/stage";
import type { Point } from "@hazbot/contracts";
import type { FeatureContext } from "../main";
import type { Hazbot } from "./hazbot";
import type { Surface } from "../surface";
import skeleton from "../../../../assets/family/skeleton.json?url";
import chickManifest from "../../../../assets/family/chick/manifest.json?url";
import chickGlb from "../../../../assets/family/chick/chick.glb?url";
import chickClips from "../../../../assets/family/chick/clips.json?url";
import crocodileManifest from "../../../../assets/family/crocodile/manifest.json?url";
import crocodileGlb from "../../../../assets/family/crocodile/crocodile.glb?url";
import crocodileClips from "../../../../assets/family/crocodile/clips.json?url";
import rabbitManifest from "../../../../assets/family/rabbit/manifest.json?url";
import rabbitGlb from "../../../../assets/family/rabbit/rabbit.glb?url";
import rabbitClips from "../../../../assets/family/rabbit/clips.json?url";

export const SIBLINGS = ["chick", "crocodile", "rabbit"] as const;
export type SiblingId = (typeof SIBLINGS)[number];

const ASSETS: Record<SiblingId, FamilyAssetUrls> = {
  chick: { manifest: chickManifest, glb: chickGlb, clips: chickClips, skeleton },
  crocodile: { manifest: crocodileManifest, glb: crocodileGlb, clips: crocodileClips, skeleton },
  rabbit: { manifest: rabbitManifest, glb: rabbitGlb, clips: rabbitClips, skeleton },
};

/** The siblings a `family=` value asks for, in slot order; unknown ids are dropped. */
export function parseFamily(value: string): SiblingId[] {
  if (value === "1" || value === "true") return [...SIBLINGS];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is SiblingId => (SIBLINGS as readonly string[]).includes(s));
}

/**
 * Foot points of `n` slots, centre stage over the simulation frame (FR-9):
 * spread evenly across its middle, at most `maxGap` px apart, feet on one
 * ground line `ground` of the way down the frame.
 */
export function slotsOver(sim: { x: number; y: number; width: number; height: number }, n: number, { span = 0.8, maxGap = 240, ground = 0.82 } = {}): Point[] {
  const gap = n > 1 ? Math.min(maxGap, (sim.width * span) / (n - 1)) : 0;
  const cx = sim.x + sim.width / 2;
  const y = sim.y + sim.height * ground;
  return Array.from({ length: n }, (_, i) => ({ x: cx + (i - (n - 1) / 2) * gap, y }));
}

export interface Family {
  readonly ids: readonly SiblingId[];
  readonly members: readonly FamilyCharacter[];
  slots(): Point[];
}

type Rect = { x: number; y: number; w: number; h: number };

export async function mountFamily(ctx: FeatureContext, hazbotReady: Promise<Hazbot>, value: string): Promise<Family> {
  const ids = parseFamily(value);
  const hazbot = await hazbotReady;
  const surface: Surface = ctx.surface;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const members = await Promise.all(
    ids.map(async (id) => {
      const c = await FamilyCharacter.load(hazbot.stage, { urls: ASSETS[id], home: { x: -1000, y: -1000 } });
      c.sizeLike(hazbot.character);
      c.setReducedMotion(reduced);
      c.setBase("eager-idle", 0);
      return c;
    }),
  );
  const slots = () => slotsOver(surface.rectOf("sim"), members.length);
  // Off-stage until entered: placed at their slots but hidden.
  slots().forEach((p, i) => {
    const c = members[i]!;
    c.setPosition(p.x, p.y);
    void c.leave({ instant: true });
  });

  const project = (pts: { x: number; y: number; z: number }[]): Rect => {
    const s = pts.map((v) => hazbot.stage.screenFromWorld(v as never));
    const xs = s.map((p) => p.x);
    const ys = s.map((p) => p.y);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  };

  // Debug handle (window.__hazbot.family), for tests and for looking: every
  // call returns plain data.
  ctx.debug.family = {
    ids: () => [...ids],
    slots: () => slots(),
    feet: () => members.map((c) => c.footPoint()),
    offstage: () => members.map((c) => c.offstage),
    visors: () => members.map((c) => c.visorRect()),
    boards: () => members.map((c) => (c.sign && c.sign.state !== "stowed" ? project(c.sign.boardCorners()) : null)),
    signText: () => members.map((c) => (c.sign ? c.sign.state : null)),
    /** Every sibling enters onto its slot, 250 ms apart; resolves with each result. */
    enter: async (): Promise<boolean[]> =>
      Promise.all(
        slots().map(async (p, i) => {
          await new Promise((r) => setTimeout(r, reduced ? 0 : i * 250));
          return members[i]!.enter(p.x, p.y);
        }),
      ),
    leave: async (): Promise<boolean[]> => Promise.all(members.map((c) => c.leave())),
    /** Each sibling produces a sign with its text (task C1 layout); null for none. */
    showSigns: async (texts: (string | null)[]): Promise<{ cols: number; rows: number; px: number; overflow: boolean }[]> => {
      const out = members.map((c, i) => {
        const t = texts[i];
        if (t == null) return null;
        const r = c.produceSign({ text: t });
        return { done: r.done, layout: r.layout! };
      });
      await Promise.all(out.map((o) => o?.done));
      return out.filter((o) => o !== null).map((o) => ({ cols: o!.layout.cols, rows: o!.layout.rows, px: o!.layout.px, overflow: o!.layout.overflow }));
    },
  };

  // Slots follow the layout.
  window.addEventListener("resize", () => {
    slots().forEach((p, i) => {
      const c = members[i]!;
      if (!c.offstage) c.setPosition(p.x, p.y);
    });
  });

  return { ids, members, slots };
}
