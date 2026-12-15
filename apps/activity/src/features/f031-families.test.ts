// @vitest-environment jsdom
// Plan 031 iteration 3, unit F (docs/completion/031-F.md): where the first-time flow is mounted, through the page's REAL
// mounts with each family's defaults profile merged (as a student's page): Evolution Readiness's rows path (a1p3: the
// save point after the first run, the flow's debug handle, F7's pending) and the Lab face (no intro presenter, so none of
// the flow; row F-lab). Wildfire's engine page is covered in features/engine-intro-wildfire.test.ts; flood in
// features/f031-first-flow.test.ts.
import { ER_PAGE_TABLE, type ActionRequest } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mergeDefaults } from "../defaults";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { erAdapter } from "../sims/evolution-readiness/adapter";
import { erRunLifecycle } from "../sims/evolution-readiness/run-lifecycle";
import { labAdapter } from "../sims/lab/adapter";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { introFlowPending, mountFloodChooser } from "./engine";
import { mountFloodStatement } from "./flood-statement";
import { mountFloodWords } from "./flood-words";
import type { StatementFamily } from "./statement";

function gate(record: EvidenceRecord) {
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  return { requests, dispatch, actions: { record, dispatcher: { dispatch } } as unknown as Pick<Actions, "record" | "dispatcher"> };
}
const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};
const quiet = async (ms: number) => {
  for (let k = 0; k < ms / 1000; k++) {
    vi.advanceTimersByTime(1000);
    await flush();
  }
};

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
  app = document.createElement("div");
  document.body.append(app);
  const save = document.createElement("button");
  save.dataset.testid = "saved-runs-save-run";
  save.dataset.anchor = "runs:save";
  document.body.append(save);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.setSystemTime(1_796_800_000_000);
});
afterEach(() => vi.useRealTimers());

describe("plan 031 unit F on Evolution Readiness (rows path, defaults profile)", () => {
  it("a1p3: the flow is mounted with the intro presenter; after the first run closes, Save this run flashes (no point at Play); F7 pending", async () => {
    const search = mergeDefaults("?sim=evolution-readiness&page=a1p3&opening=0&context=0", "evolution-readiness", { on: true, source: "build" }).search;
    expect(new URLSearchParams(search).get("intro")).toBe("1");
    const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => Date.now(), sessionId: "f031-er", runLifecycle: erRunLifecycle });
    r.setRung("a1p3");
    const g = gate(r);
    const debug: Record<string, any> = {};
    const ctx = { sim: erAdapter as never, surface: createSurface(app), debug: debug as never };
    const card = mountFloodStatement(ctx as never, r, "a1p3", search, { siblings: ["chick", "crocodile", "rabbit"], dispatch: g.dispatch } as StatementFamily);
    mountFloodWords(ctx as never, r, "a1p3", search);
    mountFloodChooser(ctx as never, g.actions, "a1p3", search, card);
    expect(debug.introRefused).toBeUndefined();
    expect(debug.intro.flow.status()).toMatchObject({ need: "done", storyboardOpened: false });
    expect(introFlowPending(debug)).toBe(false);
    const model = ER_PAGE_TABLE.find((x) => x.id === "a1p3")!.incarnation;
    const state = (running: boolean) => ({ model, date: Date.now(), season: null, running, counts: { "varied plants": { total: 2, by: {} } }, settings: {}, places: { by: "sunlight", kind: "size", cells: [{ place: 10, kind: "1", total: 1, flowers: 0, mature: 0, healthy: 1 }] } });
    r.appendStreamEvent({ name: "ModelStarted", data: { tick: 0, phase: "setup", state: state(true) }, at: Date.now() });
    await quiet(2_000);
    r.appendStreamEvent({ name: "ModelStopped", data: { by: "student", tick: 80, phase: "running", state: state(false) }, at: Date.now() });
    expect(introFlowPending(debug)).toBe(true);
    await quiet(60_000);
    const acts = g.requests.map((q) => `${q.action.type} ${(q.action as { anchor?: string; target?: { id?: string } }).anchor ?? (q.action as { target?: { id?: string } }).target?.id ?? ""}`.trim());
    expect(acts).toContain("pulse runs:save");
    expect(acts.some((a) => a.endsWith(" play"))).toBe(false);
  });
});

describe("plan 031 unit F on the Lab face (defaults profile)", () => {
  it("no intro presenter, so none of the first-time flow (row F-lab): no flow handle, nothing pending", () => {
    const search = mergeDefaults("?sim=lab&page=a3p2", "lab", { on: true, source: "build" }).search;
    const r = createRecord({ store: createMemoryStore([], "lab"), now: () => Date.now(), sessionId: "f031-lab", runLifecycle: labRunLifecycle });
    r.setRung("a3p2");
    const g = gate(r);
    const debug: Record<string, any> = {};
    const ctx = { sim: labAdapter as never, surface: createSurface(app), debug: debug as never, frame: null, host: null };
    mountFloodWords(ctx as never, r, "a3p2", search);
    const card = mountFloodStatement(ctx as never, r, "a3p2", search)!;
    mountFloodChooser(ctx as never, g.actions, "a3p2", search, card);
    expect(debug.intro?.flow).toBeUndefined();
    expect(introFlowPending(debug)).toBe(false);
  });
});
