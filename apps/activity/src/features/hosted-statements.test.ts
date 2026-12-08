// @vitest-environment jsdom
// Plan 019, unit G4 (docs/completion/019-G4.md; the owner's P3 (b), 2026-12-08, "P3 - b"): ST-F-043 and ST-F-044,
// which the Lab reveals on a2p5 and which flood's table places on no page, may be posed on the open flood page with the
// Lab tab (companion=lab:a2p5), under the companion's runs (features/flood-statement.ts `hostedStatementSims`,
// `companionRunState`). Without the tab, with only the a3p2 tab, or on any other page, nothing changes.
// SYNTHETIC records only; the real flood card, the real Lab face table.
import { beforeEach, describe, expect, it } from "vitest";
import { FLOOD_STATEMENTS, type StreamEvent } from "@hazbot/contracts";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { labAdapter } from "../sims/lab/adapter";
import { curriculumOf } from "../curricula/index";
import { createSurface } from "../surface";
import { hostedStatementSims, mountFloodStatement, type CompanionSim } from "./flood-statement";

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const ev = (name: string, data: unknown = { rainProbability: 0.5 }): StreamEvent => ({ name, data, at: 0 });
const lab = (pages: string[]): CompanionSim => ({ sim: "lab", adapter: labAdapter as never, pages });

function openPage(companions: CompanionSim[] | undefined) {
  let t = 0;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "s", runLifecycle: floodRunLifecycle });
  r.setRung("open");
  const ctx = { sim: floodAdapter as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never };
  const card = mountFloodStatement(ctx, r, "open", "?sim=flooding-model&page=open&open=1&statements=1", undefined, companions)!;
  return { r, card };
}

describe("hosted statements (plan 019, unit G4)", () => {
  it("the rule: the companion's statements on the shown Lab pages that flood places on no page", () => {
    expect([...hostedStatementSims(FLOOD_STATEMENTS, [lab(["a2p5"])], curriculumOf).keys()]).toEqual(["ST-F-043", "ST-F-044"]);
    expect([...hostedStatementSims(FLOOD_STATEMENTS, [lab(["a2p5", "a3p2"])], curriculumOf).values()].map((h) => h.pages)).toEqual([["a2p5"], ["a2p5"]]);
    // ST-F-035 is a flood statement of a3p4: its placement on the open page stays flood's (open-statements=1).
    expect([...hostedStatementSims(FLOOD_STATEMENTS, [lab(["a3p2"])], curriculumOf).keys()]).toEqual([]);
    expect(hostedStatementSims(FLOOD_STATEMENTS, undefined, curriculumOf).size).toBe(0);
    expect(hostedStatementSims(FLOOD_STATEMENTS, [], curriculumOf).size).toBe(0);
  });

  it("with the a2p5 tab: refused before a Lab span completes and while one is open; posed after a Reset closes one", () => {
    const { r, card } = openPage([lab(["a2p5"])]);
    expect(card.whyNot("ST-F-044")).toBe("no run has been completed yet (plan 007 amendment 11)");
    r.appendStreamEvent(ev("StartedModel"), "lab");
    expect(card.whyNot("ST-F-043")).toBe("a run is in progress");
    r.appendStreamEvent(ev("StoppedModel"), "lab");
    expect(card.whyNot("ST-F-043")).toBe("a run is in progress");
    r.appendStreamEvent(ev("ReloadedModel"), "lab");
    expect(card.whyNot("ST-F-043")).toBeNull();
    expect(card.whyNot("ST-F-044")).toBeNull();
    // Flood's own statements are unchanged: ST-F-034 is a statement of a2p6, not of page open.
    expect(card.whyNot("ST-F-034")).toBe("ST-F-034 is not a statement of this page (open)");
    expect(card.pose("ST-F-044")).toMatchObject({ statementId: "ST-F-044" });
    expect(app.querySelector('[data-testid="statement-card"]')?.getAttribute("data-statement")).toBe("ST-F-044");
  });

  it("without the tab, or with only the a3p2 tab: not a statement of the page, as before", () => {
    for (const companions of [undefined, [lab(["a3p2"])]]) {
      const { r, card } = openPage(companions);
      r.appendStreamEvent(ev("StartedModel"), "lab");
      r.appendStreamEvent(ev("ReloadedModel"), "lab");
      expect(card.whyNot("ST-F-043")).toBe("ST-F-043 is not a statement of this page (open)");
      expect(card.whyNot("ST-F-044")).toBe("ST-F-044 is not a statement of this page (open)");
    }
  });
});
