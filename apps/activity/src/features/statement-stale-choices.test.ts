// @vitest-environment jsdom
// Plan 026, unit S3 (docs/plans/2026-12-10-026-feat-evolution-readiness-card-title-film-time-and-picker-plan.md, D6):
// an open statement card redraws its evidence choices after ANY student event of the page's own frame that changed
// them, not only after flood's and wildfire's event names (./statement.ts, the record's subscriber; the old list was
// `CUTS`). The case that was stale (docs/completion/025-RP7.md, "Known and not fixed"): on a curriculum that accepts
// stop points, a card posed while a run is paused offers "Run 1, stopped at …" (a `point:` choice); the student then
// presses Reset, which this simulation logs as `ModelReset`; the choice stayed drawn and picking it cited nothing.
// Setup as curricula/evolution-readiness/stop-point.test.ts (plan 025 RP7).
import { EVO_PROPOSED_STATEMENTS, type StreamEvent } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { erAdapter } from "../sims/evolution-readiness/adapter";
import { erRunLifecycle } from "../sims/evolution-readiness/run-lifecycle";
import { createSurface } from "../surface";
import { mountFloodStatement } from "./flood-statement";

const PAGE = "a1p3";
const ON = `?sim=evolution-readiness&page=${PAGE}&claims=1&statements=1&facts=1&tiers=1&situations=1&drafts=1`;
const A1P1 = EVO_PROPOSED_STATEMENTS.filter((s) => (s.pages as readonly string[]).includes(PAGE)).map((s) => s.id);
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });

let app: HTMLElement;
beforeEach(() => {
  document.body.innerHTML = "";
  app = document.createElement("div");
  document.body.append(app);
});
afterEach(() => {
  document.body.innerHTML = "";
});

function erRecord(): EvidenceRecord {
  let t = 1_796_900_000_000;
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => ++t, sessionId: "s3-test", runLifecycle: erRunLifecycle });
  r.setRung(PAGE);
  return r;
}
const optionValues = (): string[] => [...app.querySelectorAll<HTMLOptionElement>('[data-testid="statement-run"] option')].map((o) => o.value);

describe("plan 026 S3: an open card's choices follow the record after any student event", () => {
  it("a card posed at a stop point drops its `point:` choice when the student resets the model (ModelReset)", () => {
    const r = erRecord();
    const card = mountFloodStatement({ sim: erAdapter as never, surface: createSurface(app), debug: {} as never }, r, PAGE, ON);
    expect(card).not.toBeNull();
    r.appendStreamEvent(ev("ModelLoaded", { model: "five-sunlight-one-plant" }));
    r.appendStreamEvent(ev("OrganismsAdded", { species: "plants", count: 1, tick: 0, phase: "setup" }));
    const started = r.appendStreamEvent(ev("ModelStarted", { tick: 0, phase: "setup" }))!;
    r.appendStreamEvent(ev("ModelStopped", { by: "student", tick: 1200, phase: "running" }));
    expect(card!.pose(A1P1[0]!)).not.toBeNull();
    // Posed while the run is paused: the stop point is offered, and no completed run.
    expect(card!.card.shown()!.points).toEqual([started.seq]);
    expect(card!.card.shown()!.runs).toEqual([]);
    expect(optionValues()).toContain(`point:${started.seq}`);
    expect(app.textContent).toContain("Run 1, stopped at 1:05"); // plan 028 AP: was "… [draft]" (W16-title-stopped approved)

    // An event that changes no choice (an add while paused) redraws nothing away.
    r.appendStreamEvent(ev("OrganismsAdded", { species: "plants", count: 1, tick: 1200, phase: "paused" }));
    expect(optionValues()).toContain(`point:${started.seq}`);

    // The Reset completes the run: no `point:` choice remains, drawn or in the card's view; the run is offered as a
    // completed run instead.
    r.appendStreamEvent(ev("ModelReset", { tick: 1200, phase: "paused" }));
    expect(optionValues().filter((v) => v.startsWith("point:"))).toEqual([]);
    expect(card!.card.shown()!.points ?? []).toEqual([]);
    expect(card!.card.shown()!.runs).toEqual([1]);
    expect(app.textContent).not.toContain("stopped at 1:05");
  });
});
