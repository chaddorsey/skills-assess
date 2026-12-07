// @vitest-environment jsdom
// Plan 019, unit F4: the situations table on wildfire, at the page's mount (features/engine.ts `mountSituations`,
// `engineSituationsRefusal`). The guard F2b put on `mountSituations` (curricula/parts.ts `engineFreeFacts`) is changed
// for situations only: on a curriculum whose engine poses its statements, situations=1 mounts the table with that
// engine; without situations=1 nothing exists and the debug handle is untouched; the other five flood-switch features
// still refuse on wildfire. (The table's behaviour on the real engine: engine/external/wildfire-situations.test.ts.)
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { ENGINE_POSES, engineFreeFacts } from "../curricula/parts";
import { capabilitiesOf } from "../curricula/capabilities";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { engineSituationsRefusal, mountSituations } from "./engine";
import { statementCurriculum } from "./statement-mount";

let t = 1_000;
const newRecord = (): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore(), now: () => ++t, sessionId: "f4-test" });
  r.setRung("a2p5");
  return r;
};
const actionsOf = (record: EvidenceRecord) => ({ record, dispatcher: { dispatch: () => ({}) } }) as unknown as Pick<Actions, "record" | "dispatcher">;
let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const ctxFor = (sim: typeof floodAdapter | typeof wildfireAdapter) => ({ sim, surface: createSurface(app), debug: {} as Record<string, unknown> as never });

const ON = "?page=a2p5&engine=causal&claims=1&situations=1";

describe("engineSituationsRefusal: what situations=1 needs on wildfire", () => {
  it("mountable with engine=causal and claims=1; each missing switch, and model=, named", () => {
    expect(engineSituationsRefusal(wildfireAdapter, ON)).toBeNull();
    expect(engineSituationsRefusal(wildfireAdapter, "?page=a2p5&engine=causal&claims=1")).toBe("situations=1 is off");
    expect(engineSituationsRefusal(wildfireAdapter, "?page=a2p5&situations=1")).toBe("situations=1 is refused: it needs engine=causal, claims=1 as well");
    expect(engineSituationsRefusal(wildfireAdapter, "?page=a2p5&engine=causal&situations=1")).toBe("situations=1 is refused: it needs claims=1 as well");
    // Asked by mountEngine itself, engine=causal is on by construction.
    expect(engineSituationsRefusal(wildfireAdapter, "?page=a2p5&claims=1&situations=1", true)).toBeNull();
    expect(engineSituationsRefusal(wildfireAdapter, `${ON}&model=recorded:claims-demo`)).toBe("situations=1 is refused with model=: the page takes one source, the situations table or a recorded file");
  });

  it("not for a curriculum no engine poses (flood's table is mounted by flood's path, unchanged)", () => {
    expect(engineSituationsRefusal(floodAdapter, "?claims=1&situations=1")).toBe("situations=1 is refused: no engine poses this simulation's statements");
  });
});

describe("mountSituations on wildfire", () => {
  it("without situations=1: null and nothing on the debug handle (as before F4)", () => {
    for (const search of ["?page=a2p5", "?page=a2p5&engine=causal&claims=1", "?page=a2p5&engine=causal&claims=1&model=recorded:claims-demo"]) {
      const ctx = ctxFor(wildfireAdapter);
      expect(mountSituations(ctx, actionsOf(newRecord()), "a2p5", search, null)).toBeNull();
      expect(Object.keys(ctx.debug), search).toEqual([]);
    }
  });

  it("with situations=1 but a switch missing: null, the reason on situationsRefused", () => {
    const ctx = ctxFor(wildfireAdapter);
    expect(mountSituations(ctx, actionsOf(newRecord()), "a2p5", "?page=a2p5&engine=causal&situations=1", null)).toBeNull();
    expect(ctx.debug).toEqual({ situationsRefused: "situations=1 is refused: it needs claims=1 as well" });
  });

  it("with situations=1 and its switches but no engine mounted on the page: null, stated", () => {
    const ctx = ctxFor(wildfireAdapter);
    expect(mountSituations(ctx, actionsOf(newRecord()), "a2p5", ON, null)).toBeNull();
    expect(ctx.debug).toEqual({ situationsRefused: "situations=1 is refused: the engine is not mounted on this page" });
  });
});

describe("the other five flood-switch features still refuse on wildfire, with situations=1 as well", () => {
  it("the facts member is still read only where no engine poses, and the capability rows stay no", () => {
    expect(engineFreeFacts(wildfireAdapter)).toMatchObject({ facts: null, missing: ENGINE_POSES });
    expect(statementCurriculum(wildfireAdapter)).toBeNull();
    const caps = capabilitiesOf(wildfireAdapter);
    for (const f of ["statement-card", "facts-tiers", "words-box"] as const) expect(caps[f], f).toEqual({ status: "no", missing: [ENGINE_POSES] });
    expect(caps["wordless-ladder"]).toEqual({ status: "no", missing: ["curriculum.ladder", ENGINE_POSES] });
    expect(caps.situations).toEqual({ status: "on-capable", missing: [] });
  });
});
