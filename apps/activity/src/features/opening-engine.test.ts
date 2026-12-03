// Plan 010, unit C11: the engine and the opening (features/opening.ts), on the
// engine's own test world (no DOM). While the opening is up the engine poses
// nothing and starts nothing, even after a completed run (form B leaves the
// simulation usable); once it is dismissed the existing rule governs.
import { describe, expect, it } from "vitest";
import { WILDFIRE_OPENING } from "@hazbot/contracts";
import { RESULTS, SPARK_A, SPARK_B, endPayload, guardNetwork, load, startPayload } from "../engine/external/world.testkit";
import { MOUNTAIN_ZONE } from "../../../../fixtures/wildfire-model/engine/generate";
import { busyOf, createOpeningState } from "./opening";

guardNetwork();

describe("the engine waits for the opening", () => {
  it("while the opening is up the engine poses nothing, even after a completed run; once dismissed the existing rule poses", async () => {
    let opening: ReturnType<typeof createOpeningState> | null = null;
    const w = load({ page: "a2p5", statements: true, extra: { busy: busyOf({ busy: () => opening?.busy() ?? false }) } });
    opening = createOpeningState(w.record, WILDFIRE_OPENING, "beside");
    opening.show();
    opening.save("know", "Wind pushes fire uphill.");
    const posings = () => w.record.entries().filter((e) => e.kind === "statement" && e.response === null);
    for (const s of [SPARK_A, SPARK_B]) {
      w.ev("SparkButtonClicked");
      w.ev("SparkPlaced", { x: s.x, y: s.y, elevation: 600 });
    }
    w.ev("SimulationStarted", startPayload({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [SPARK_A, SPARK_B] }));
    await w.clock.advance(60_000);
    w.ev("SimulationEnded", endPayload([RESULTS.FLAT_1, RESULTS.FLAT_2]));
    await w.clock.advance(10 * 60_000);
    expect(posings()).toEqual([]);
    expect(w.supports()).toEqual([]);
    expect(w.engine.startStatement("ST-W-011", "compare", { source: "model" })).toMatchObject({ ok: false, reason: "episode-open" });
    opening.dismiss();
    const dismissedSeq = w.record.entries().at(-1)!.seq;
    w.engine.evaluate();
    for (let t = 0; t < 600 && posings().length === 0; t++) await w.clock.advance(1_000);
    expect(posings()).toHaveLength(1);
    expect(posings()[0]!.seq).toBeGreaterThan(dismissedSeq);
  });
});
