// Hazbot on the surface: the stage (a viewport-fixed canvas that takes no
// pointer events), the 3D character at its resting place, and its speech
// bubble. The stage draws only the character; nothing is drawn over the
// terrain (plan K12).
import { Character, SpeechBubble, Stage, type DegradedReason } from "@hazbot/stage";
import type { Point } from "@hazbot/contracts";
import type { Surface } from "../surface";
import { rehome, watchHome } from "./home-watch";
import glbUrl from "../../../../assets/hazbot/hazbot.glb?url";
import clipsUrl from "../../../../assets/hazbot/clips.json?url";
import fontUrl from "../../../../packages/stage/public/font.json?url";

// Offset of the hand tip from the hand bone, in the bone's frame
// (docs/HAZBOT-CHARACTER.md).
const HAND_TIP = [0, 0.1697, 0] as const;
const PIXEL_HEIGHT = 150;

export interface Hazbot {
  readonly stage: Stage;
  readonly character: Character;
  readonly speech: SpeechBubble;
  // Where Hazbot rests: its foot point, in viewport pixels, measured now.
  homePoint(): Point;
  degraded(): { degraded: boolean; reason: DegradedReason | null };
  // Stops following the home (the resize listener and the home's observer).
  dispose(): void;
}

// Lower-left of the simulation frame, off the terrain (plan "Interaction defaults").
function homeOf(surface: Surface): Point {
  const r = surface.rectOf("home");
  return { x: r.x + r.width / 2, y: r.y + r.height - 28 };
}

export async function mountHazbot(surface: Surface): Promise<Hazbot> {
  const stage = new Stage({ zIndex: 20 });
  stage.start();
  // For tests (Unit E11): the stage canvas draws only Hazbot, so a test can
  // measure Hazbot's on-screen box by hiding it and comparing screenshots.
  stage.canvas.dataset.testid = "hazbot-stage";
  const home = homeOf(surface);
  const character = await Character.load(stage, {
    url: glbUrl,
    clipsUrl,
    fontUrl,
    pixelHeight: PIXEL_HEIGHT,
    home,
    handTip: HAND_TIP,
  });
  character.setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const speech = new SpeechBubble({
    anchor: () => character.headPoint(),
    zIndex: 21,
    onSpeak: () => void character.play("speak"),
  });
  stage.add(speech);

  // The resting place moves with the layout: on a window resize, and whenever
  // the home's own box changes (Layout A: engine=causal narrows the home after
  // Hazbot has mounted). A Hazbot resting at home goes with it (home-watch.ts).
  const follow = (): void => rehome(character, homeOf(surface));
  window.addEventListener("resize", follow);
  const unwatch = watchHome(surface.home, follow);

  return {
    stage,
    character,
    speech,
    homePoint: () => homeOf(surface),
    degraded: () => ({ degraded: stage.degraded, reason: stage.degradedReason }),
    dispose() {
      window.removeEventListener("resize", follow);
      unwatch();
    },
  };
}
