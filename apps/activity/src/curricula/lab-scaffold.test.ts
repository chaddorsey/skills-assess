// @vitest-environment jsdom
// Plan 016, unit L8 (section 6b.3 L8): the Lab face's K9 (`ladder`) and K10 (`situations`) members, the moves of
// contracts claim-moves.ts (plan 016 L8 section), the draft words of ask:link, and the page's refusal: no page mounts the
// Lab's situations yet, so situations=1 on a Lab page is refused with a stated reason (features/engine.ts) and the flood
// scaffold never reads a Lab record.
import { existsSync, readFileSync } from "node:fs";
import {
  ACTION_TYPES,
  ASK_LINK_MOVE,
  COMPANION_MOVES,
  FLOOD_LADDER_MOVES,
  FLOOD_RULE_MOVES,
  LAB_CARD_MOVE,
  LAB_CLAIM_MAP,
  LAB_CLAIM_PATHS,
  LAB_LADDER_MOVES,
  LAB_LADDER_TARGET_IDS,
  LAB_LINK_WORDS,
  LAB_PICK_MOVES,
  LAB_TOUR_MOVE,
  MODEL_TAB_TOUR_MOVE,
  MOVES,
  type EvidenceEntry,
} from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createValidator } from "../actions/validate";
import { buildClaimsPart } from "../claims/snapshot-part";
import { LAB_LADDER_CEILING, LAB_LADDER_TARGET_TABLE } from "../engine/ladder/lab-targets";
import { mountSituations } from "../features/engine";
import { labAdapter } from "../sims/lab/adapter";
import { createSurface } from "../surface";
import { capabilitiesOf } from "./capabilities";
import { labFace } from "./geo-flood-678/lab";
import path from "node:path";

// The repository root (the tests run from apps/activity; a jsdom environment gives import.meta.url no file path).
const REPO = path.resolve(process.cwd(), "../..");

const L8_MOVES = [LAB_CARD_MOVE, LAB_TOUR_MOVE, ...LAB_LADDER_MOVES, MODEL_TAB_TOUR_MOVE, ASK_LINK_MOVE];

describe("the Lab's ladder member (K9)", () => {
  it("names the two Lab ladder targets (starting-water-level, rain; model-view is not observable), ceiling 3", () => {
    expect(labFace.ladder).toEqual({ targets: LAB_LADDER_TARGET_TABLE, ceiling: LAB_LADDER_CEILING });
    expect(LAB_LADDER_TARGET_TABLE.ids).toEqual(["lab-starting-water-level", "lab-rain"]);
    expect(LAB_LADDER_TARGET_IDS).toEqual(LAB_LADDER_TARGET_TABLE.ids);
    expect(LAB_LADDER_CEILING).toBe(3);
  });

  it("rungs 1 to 3 are wordless look, point and ring, an encouraging gesture then point and ring; each validates against the Lab's vocabulary; no rung above 3", () => {
    const v = createValidator(labAdapter.vocabulary);
    const t = LAB_LADDER_TARGET_TABLE.targets["lab-starting-water-level"];
    const a = (r: 1 | 2 | 3) => t.wordless(r, {} as never)!.map((x) => x.type);
    expect([a(1), a(2), a(3)]).toEqual([["lookAt"], ["pointAt", "pulse"], ["emote", "pointAt", "pulse"]]);
    for (const id of LAB_LADDER_TARGET_TABLE.ids) {
      for (const r of [1, 2, 3] as const) for (const x of LAB_LADDER_TARGET_TABLE.targets[id].wordless(r, {} as never)!) expect(v.validateAction(x), `${id} ${r}`).toEqual({ ok: true, value: x });
      expect(LAB_LADDER_TARGET_TABLE.targets[id].wordless(4, {} as never)).toBeNull();
    }
  });

  it("uptake is the affordance's own event (PulldownChanged; SliderChanged), not another", () => {
    const ev = (name: string) => ({ kind: "student-event", name, data: {} }) as never;
    expect(LAB_LADDER_TARGET_TABLE.targets["lab-starting-water-level"].shows(ev("PulldownChanged"))).toBe(true);
    expect(LAB_LADDER_TARGET_TABLE.targets["lab-starting-water-level"].shows(ev("SliderChanged"))).toBe(false);
    expect(LAB_LADDER_TARGET_TABLE.targets["lab-rain"].shows(ev("SliderChanged"))).toBe(true);
  });
});

describe("the L8 moves (contracts claim-moves.ts, plan 016 L8)", () => {
  it("are kept out of MOVES, FLOOD_RULE_MOVES and FLOOD_LADDER_MOVES; every code reference exists; every action is in the vocabulary", () => {
    for (const m of L8_MOVES) {
      expect([...MOVES, ...FLOOD_RULE_MOVES, ...FLOOD_LADDER_MOVES].includes(m), m.id).toBe(false);
      for (const a of m.actions) expect(ACTION_TYPES as readonly string[]).toContain(a);
      for (const ref of m.code) {
        const url = path.join(REPO, ref.file);
        expect(existsSync(url), ref.file).toBe(true);
        const text = readFileSync(url, "utf8");
        expect(new RegExp(`\\b(?:const|function|class|interface|type|let)\\s+${ref.symbol}\\b`).test(text), `${ref.file}: ${ref.symbol}`).toBe(true);
      }
      // Unit G4 (owner, 2026-12-08, "Rows yes"; docs/completion/019-G4.md; was startsWith("PROPOSED (plan 016 L8)")).
      expect(m.limits.some((l) => l.startsWith("APPROVED (plan 016 L8")), m.id).toBe(true);
    }
    expect(L8_MOVES.map((m) => m.id)).toEqual(["pose:flood-card", "tour:affordance", "ladder:lab-starting-water-level", "ladder:lab-rain", "tour:model-tab", "ask:link"]);
    expect(LAB_PICK_MOVES).toEqual([LAB_CARD_MOVE, LAB_TOUR_MOVE, ...LAB_LADDER_MOVES]);
    expect(COMPANION_MOVES).toEqual([MODEL_TAB_TOUR_MOVE, ASK_LINK_MOVE]);
  });

  it("the companion's two are on no menu (machinery until plan 019 F5); ask:link's words are the draft row W-LK-ask-link", () => {
    expect([MODEL_TAB_TOUR_MOVE.menu.offered, ASK_LINK_MOVE.menu.offered]).toEqual([false, false]);
    expect(ASK_LINK_MOVE.words).toBe("draft-rows");
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: status "draft"): approved.
    expect(LAB_LINK_WORDS.map((r) => [r.id, r.status, r.text])).toEqual([["W-LK-ask-link", "approved", "Which of your saved runs shows why?"]]);
  });

  it("a Lab menu on a2p5 built with the Lab's moves and the rule channel offers the card and the tour for ST-F-034, each with `rule`", () => {
    const entries = [
      { seq: 1, at: 1, rung: null, kind: "session", sessionId: "m", persisted: false, sim: "lab" },
      { seq: 2, at: 2, rung: "a2p5", kind: "rung", enteredRung: "a2p5" },
    ] as unknown as EvidenceEntry[];
    const part = buildClaimsPart(entries, "a2p5", { map: LAB_CLAIM_MAP, paths: LAB_CLAIM_PATHS, moves: LAB_PICK_MOVES, floodRules: true, menusFor: ["ST-F-034"] });
    const menu = part.menus.find((m) => m.claim === "ST-F-034")!;
    const card = menu.items.find((i) => i.move === "pose:flood-card")!;
    const tour = menu.items.find((i) => i.move === "tour:affordance")!;
    expect([card.channels.includes("rule"), card.notNow]).toEqual([true, []]);
    expect([tour.channels.includes("rule"), tour.about]).toEqual([true, ["starting-water-level", "model-view"]]);
  });
});

describe("the page: no mount reads the Lab's situations yet", () => {
  it("capability rows situations and wordless-ladder are on-capable for the Lab (the members are there)", () => {
    const c = capabilitiesOf(labAdapter);
    expect([c.situations.status, c["wordless-ladder"].status]).toEqual(["on-capable", "on-capable"]);
  });

  // Unit G2d (owner's best-guess instruction 2026-12-07; was: out null, and floodChooserRefused "situations=1 is refused:
  // this simulation's situations rows (plan 016 L8, proposed) have no page mount yet"): the Lab's rows now mount
  // through the common source (engine/external/rows-situations.ts) with drafts=1; still never flood's scaffold.
  it("situations=1 on a Lab page with drafts=1 mounts the Lab's own rows (unit G2d), not the flood scaffold", () => {
    const app = document.createElement("div");
    document.body.append(app);
    const ctx = { sim: labAdapter, surface: createSurface(app), debug: {} as Record<string, unknown> };
    const actions = { record: { entries: () => [], subscribe: () => () => {}, append: () => null }, dispatcher: { dispatch: () => null } } as never;
    const out = mountSituations(ctx as never, actions, "a2p5", "?sim=lab&page=a2p5&claims=1&statements=1&facts=1&tiers=1&situations=1&drafts=1", { pose: () => null, whyNot: () => null } as never);
    expect(out).not.toBeNull();
    expect(ctx.debug.floodChooserRefused).toBeUndefined();
    expect((ctx.debug.floodChooser as { reader: string }).reader).toBe("lab");
    out!.dispose();
  });
});
