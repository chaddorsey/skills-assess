// Screen-mouth comparison page (owner question 2026-11-30; decided as FR-13,
// plan "Family-ready pass"): the siblings as first built (Hazbot's screen
// smile above a jaw, beak or teeth) in the top row, and as built since FR-13
// (no screen mouth) in the bottom row. Hazbot, whose face never changes,
// stands at the left of both rows for reference. `?clip=<name>` holds every
// character in that clip at `?t=` (0..1, default 0.5) instead of idle.
// Dev page only; nothing here changes a character.
import { Character, Stage } from "../src/index";
import { FamilyCharacter } from "../src/family-character";

const params = new URLSearchParams(location.search);
const clip = params.get("clip");
const t = Number(params.get("t") ?? "0.5");
const ROWS = [470, 960];
const COLS = { hazbot: 170, chick: 510, crocodile: 850, rabbit: 1190 } as const;
const ANIMALS = ["chick", "crocodile", "rabbit"] as const;
const status = document.getElementById("status")!;
const stage = new Stage();
stage.start();

function label(text: string, x: number, y: number): void {
  const d = document.createElement("div");
  d.className = "label col";
  d.textContent = text;
  d.style.left = `${x - 150}px`;
  d.style.top = `${y + 8}px`;
  document.body.append(d);
}

function pose(c: Character): void {
  if (!clip || !c.actions[clip]) {
    c.setBase("idle", 0);
    return;
  }
  // hold the clip at time t: play it, then pause at t
  void c.play(clip, { fade: 0, hold: true });
  const a = c.actions[clip]!;
  a.time = t * a.getClip().duration;
  a.paused = true;
}

const ready = (async () => {
  const hazbots: Character[] = [];
  for (const y of ROWS) {
    const h = await Character.load(stage, { url: "/assets/hazbot/hazbot.glb", clipsUrl: "/assets/hazbot/clips.json", pixelHeight: 300, home: { x: COLS.hazbot, y } });
    hazbots.push(h);
    pose(h);
    label("Hazbot", COLS.hazbot, y);
  }
  const all: FamilyCharacter[] = [];
  for (const [row, y] of ROWS.entries()) {
    for (const id of ANIMALS) {
      const c = await FamilyCharacter.load(stage, { base: `/assets/family/${id}/`, home: { x: COLS[id], y } });
      c.sizeLike(hazbots[0]!);
      c.setPosition(COLS[id], y);
      pose(c);
      label(id, COLS[id], y);
      if (row === 0) {
        // since FR-13 the siblings are built without a screen mouth; the top
        // row shows it back, as built before, for the comparison: the card's
        // per-frame enforce runs last in FamilyCharacter.update, so the mouth
        // is restored to scale 1 after it
        const mouth = c.model.getObjectByName("mouth")!;
        const enforce = c.card.enforce.bind(c.card);
        c.card.enforce = () => {
          enforce();
          mouth.scale.setScalar(1);
        };
      }
      all.push(c);
    }
  }
  status.textContent = clip ? `held in ${clip} at t = ${t}` : "idle";
  return { all, hazbots };
})();
ready.catch((e: unknown) => (status.textContent = `failed: ${String(e)}`));
Object.assign(window, { __mouth: { ready: ready.then(() => true) } });
