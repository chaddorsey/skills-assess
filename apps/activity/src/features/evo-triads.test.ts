// @vitest-environment jsdom
// Plan 028, unit FX, fix 1 (the owner's D-fix-triads = yes, 2026-12-10; docs/completion/028-FX.md): on Evolution
// Readiness with `triads=1` and a family, the statement card and the triad poser read the curriculum's own
// `statements.triadTable` (EVO_PROPOSED_STATEMENTS). Before: features/flood-statement.ts hard-coded flood's
// FLOOD_TRIAD_STATEMENTS, so every evo triad was refused ("proposal-sign: ST-E-001 is in no statement table of this
// page") and the card refused ST-E-001 too (docs/completion/028-BR.md, Triads). Flood and the Lab face name no
// triadTable and keep FLOOD_TRIAD_STATEMENTS (pinned below; their own triad tests run unedited).
import { EVO_PROPOSED_STATEMENTS, type ActionRequest, type StreamEvent } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { curriculumOf } from "../curricula";
import { labFace } from "../curricula/geo-flood-678/lab";
import { erCurriculum } from "../curricula/evolution-readiness";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { recordSignPick } from "../evidence/sign-pick";
import { createMemoryStore } from "../evidence/store";
import { erAdapter } from "../sims/evolution-readiness/adapter";
import { erRunLifecycle } from "../sims/evolution-readiness/run-lifecycle";
import { createSurface } from "../surface";
import { mountFloodStatement } from "./flood-statement";
import type { StatementFamily } from "./statement";
import type { TriadPoseResult } from "./statement-family";

const PAGE = "a1p3";
const ON = `?sim=evolution-readiness&page=${PAGE}&claims=1&statements=1&facts=1&tiers=1&situations=1&drafts=1&family=1&triads=1`;
const row = (id: string) => EVO_PROPOSED_STATEMENTS.find((s) => s.id === id)!;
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
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => ++t, sessionId: "fx-triads", runLifecycle: erRunLifecycle });
  r.setRung(PAGE);
  return r;
}
function gate(record: EvidenceRecord) {
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  return { requests, dispatch };
}
// One run on a1p3, paused by the student (evo's facts member counts it closed: sims/evolution-readiness/facts/runs.ts).
function oneRun(r: EvidenceRecord): void {
  r.appendStreamEvent(ev("ModelLoaded", { model: "five-sunlight-one-plant" }));
  r.appendStreamEvent(ev("OrganismsAdded", { species: "plants", count: 1, tick: 0, phase: "setup" }));
  r.appendStreamEvent(ev("ModelStarted", { tick: 0, phase: "setup" }));
  r.appendStreamEvent(ev("ModelStopped", { by: "student", tick: 1200, phase: "running" }));
}

describe("plan 028 FX fix 1: triads on Evolution Readiness read the curriculum's triad table", () => {
  it("the curricula: evo names EVO_PROPOSED_STATEMENTS; flood and the Lab face name none (FLOOD_TRIAD_STATEMENTS, as before)", () => {
    expect(erCurriculum.statements!.triadTable).toBe(EVO_PROPOSED_STATEMENTS);
    expect(curriculumOf("flooding-model")!.statements!.triadTable).toBeUndefined();
    expect(labFace.statements!.triadTable).toBeUndefined();
  });

  it("TR-E-01 on a1p3 after a paused run: three signs from evo's table; a pick poses the rival and the card opens with its words", async () => {
    const ctx = { sim: erAdapter as never, surface: createSurface(app), debug: {} as Record<string, any> };
    const r = erRecord();
    const g = gate(r);
    const fam = { siblings: ["chick", "crocodile", "rabbit"], dispatch: g.dispatch } as unknown as StatementFamily;
    const mounted = mountFloodStatement(ctx as never, r, PAGE, ON, fam);
    expect(mounted).not.toBeNull();
    expect(mounted!.triads).toBeDefined();
    oneRun(r);
    expect(ctx.debug.triads.whyNot("TR-E-01")).toBeNull();
    const res = (await ctx.debug.triads.pose("TR-E-01")) as TriadPoseResult;
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const show = g.requests.find((q) => q.action.type === "showSigns")!.action as unknown as { signs: { idea: string; text: string }[] };
    expect(show.signs.map((s) => s.idea)).toEqual(["ST-E-001", "ST-E-004", "ST-E-002"]);
    recordSignPick(r, { sibling: "crocodile", slot: 1, idea: "ST-E-004", text: show.signs[1]!.text, shownSeq: res.showing.shownSeq });
    const posing = r.entries().find((e) => e.kind === "statement")!;
    expect(posing).toMatchObject({ statementId: "ST-E-004", presenter: "sibling", words: row("ST-E-004").words });
    const card = ctx.surface.thinking.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    expect(card.querySelector('[data-testid="statement-card-text"]')!.textContent).toBe(row("ST-E-004").words);
  });

  it("with triads=1 the page's card still poses a statement of a1p3 (was: refused, the card's table was flood's)", () => {
    const ctx = { sim: erAdapter as never, surface: createSurface(app), debug: {} as Record<string, any> };
    const r = erRecord();
    const g = gate(r);
    const fam = { siblings: ["chick", "crocodile", "rabbit"], dispatch: g.dispatch } as unknown as StatementFamily;
    const mounted = mountFloodStatement(ctx as never, r, PAGE, ON, fam)!;
    oneRun(r);
    expect(mounted.whyNot("ST-E-001")).toBeNull();
    expect(mounted.pose("ST-E-001")).not.toBeNull();
    expect(ctx.surface.thinking.querySelector('[data-testid="statement-card-text"]')!.textContent).toBe(row("ST-E-001").words);
  });

  // Plan 028, unit AP (named edit; was "known limit kept: TR-E-07 is refused until its rival PROP-E-R1 is entered",
  // expecting code "proposal-sign"): PROP-E-R1 is entered as ST-E-051 (the owner's DEC-prop-e-r1 yes), so TR-E-07's
  // three signs are statements of the table and no sign is a proposal. On a1p3 it is still refused, for its page (its
  // statements are on a2p2), never for a proposal sign.
  it("TR-E-07's rival is the statement ST-E-051: no sign is a proposal; off its page it is refused for the page only", () => {
    const ctx = { sim: erAdapter as never, surface: createSurface(app), debug: {} as Record<string, any> };
    const r = erRecord();
    const g = gate(r);
    const fam = { siblings: ["chick", "crocodile", "rabbit"], dispatch: g.dispatch } as unknown as StatementFamily;
    mountFloodStatement(ctx as never, r, PAGE, ON, fam);
    const t7 = erCurriculum.triads!.find((t) => t.id === "TR-E-07")!;
    expect(t7.signs.map((x) => [x.ref, x.proposed])).toEqual([["ST-E-010", false], ["ST-E-051", false], ["ST-E-011", false]]);
    expect(row("ST-E-051").words).toBe("The plants in this field live through the winter and make flowers again the next year.");
    expect(ctx.debug.triads.whyNot("TR-E-07")).not.toMatchObject({ code: "proposal-sign" });
  });
});
