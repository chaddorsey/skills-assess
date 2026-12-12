// @vitest-environment jsdom
// Plan 030 LB2 (docs/completion/030-LB2.md; the orchestrator's brief: "Check the Lab as a companion tab on flood's open
// page (not run in LB): prove in a test that the arc does nothing wrong there"). The Lab water model is also a COMPANION
// tab on the open flood page (flood's profile: companion=lab:a2p5,lab:a3p2; features/companion.ts). There the page's
// simulation is flood, so:
//  - the merged switches are flood's profile, not the Lab's (defaults.ts mergeDefaults by the page's own simulation key);
//    flood's profile has intro=1 (plan 030 EA), so the arc is ASKED for, and refused on the open page with a stated
//    reason (features/engine.ts mountArcPresenter: "the open page is in no curriculum's page order");
//  - the chooser mounted is flood's (the situations table), not the Lab's rows path: the Lab's arc reader and its run
//    closes (engine/external/lab-situations-reader.ts `introCloses`, which reads only entries with no `frame`) are not
//    mounted at all.
// Walked here on the page's REAL mounts (the open view, the flood card with the Lab companions, flood's chooser), with
// flood's profile merged exactly as main.ts merges it: two Lab spans in the companion frame that each show the hosted
// statement ST-F-044's condition (water standing on a bank at High), the hosted ST-F-044 answered between them citing
// the first Lab span: NO R-adapt, NO R-author, no point at "Test this" or the words box, no `__hazbot.arc` handle; and the
// same walk with intro=0 in the address gives the chooser the same decisions (the arc changes nothing there).
// SYNTHETIC records; every value invented.
import { LAB_TEMPLATE_HIGH, type ActionRequest, type LabStateRead, type StreamEvent } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mergeDefaults } from "../defaults";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { labTimeCourseDraft } from "../evidence/time-course";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import openPageJson from "../sims/flooding-model/open-page.json";
import { labAdapter } from "../sims/lab/adapter";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { mountFloodChooser } from "./engine";
import { mountFloodStatement, type CompanionSim } from "./flood-statement";
import { mountOpenView } from "./open-statements";

const PRESET = openPageJson.params.preset;
const ev = (name: string, data: unknown = { rainProbability: 0.5, template: LAB_TEMPLATE_HIGH }): StreamEvent => ({ name, data, at: 0 });
const wt = (ticks: number, standing: number): LabStateRead => ({ ticks, template: LAB_TEMPLATE_HIGH, bankColumns: 253, saturatedBankColumns: standing + 3, standingBankColumns: standing, riverTopY: -21, farmStanding: null, pavementStanding: null, bankRainInRiver: 0 });
const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};
// The open flood page's address as a student opens it, with flood's profile merged (profile on), and optionally intro=0.
const openSearch = (introOff: boolean) => mergeDefaults(`?sim=flooding-model&page=open${introOff ? "&intro=0" : ""}`, "flooding-model", { on: true, source: "build" }).search;

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.setSystemTime(1_796_700_000_000);
});
afterEach(() => vi.useRealTimers());

function openPage(introOff: boolean) {
  const search = openSearch(introOff);
  const r: EvidenceRecord = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => Date.now(), sessionId: "lb2-companion", runLifecycle: floodRunLifecycle });
  r.addFrame("lab", labRunLifecycle);
  r.setRung("open");
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = r.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  const actions = { record: r, dispatcher: { dispatch } } as unknown as Pick<Actions, "record" | "dispatcher">;
  const debug: Record<string, any> = {};
  const ctx = { sim: floodAdapter as never, surface: createSurface(app), debug: debug as never };
  const companions: CompanionSim[] = [{ sim: "lab", adapter: labAdapter as never, pages: ["a2p5", "a3p2"] }];
  const view = mountOpenView(ctx, r, "open", PRESET, search);
  const card = mountFloodStatement(ctx, r, "open", search, undefined, companions, view)!;
  const chooser = mountFloodChooser(ctx, actions, "open", search, card, null, view);
  const quiet = async (ms: number) => {
    for (let k = 0; k < ms / 1000; k++) {
      vi.advanceTimersByTime(1000);
      await flush();
    }
  };
  // One Lab span in the companion frame (High; a read with water standing on a bank, ST-F-044's condition), Reset.
  const labSpan = () => {
    vi.advanceTimersByTime(1000);
    const start = r.appendStreamEvent(ev("StartedModel"), "lab")!;
    r.append(labTimeCourseDraft(start.seq, wt(1040, 2), "moment"));
    vi.advanceTimersByTime(1000);
    const stop = r.appendStreamEvent(ev("StoppedModel"), "lab")!;
    r.append(labTimeCourseDraft(stop.seq, wt(1100, 4), "pause"));
    vi.advanceTimersByTime(1000);
    r.appendStreamEvent(ev("ReloadedModel"), "lab");
  };
  const decisions = (): string[] => ((debug.floodChooser?.decisions() ?? []) as { row: string; claim: string | null; outcome: string; why: string | null }[]).map((d) => `${d.row} ${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  return { search, r, card, debug, requests, chooser, quiet, labSpan, decisions };
}

async function walk(p: ReturnType<typeof openPage>) {
  p.labSpan();
  await p.quiet(30_000);
  // The hosted statement (plan 019 G4) answered citing the Lab span; posed by the card's own rule-checked pose.
  expect(p.card.whyNot("ST-F-044")).toBeNull();
  const posed = p.card.pose("ST-F-044")!;
  expect(posed).toMatchObject({ statementId: "ST-F-044" });
  p.r.append({ kind: "statement", statementId: "ST-F-044", posedSeq: posed.posedSeq, response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "unaided", supportSeq: null } as never);
  await p.quiet(30_000);
  p.labSpan();
  await p.quiet(60_000);
}

describe("plan 030 LB2: the Lab as a companion tab on the open flood page, with the arc on in flood's profile", () => {
  it("the page's switches are flood's profile (intro=1 and the two Lab tabs), merged by the page's own simulation key", () => {
    const q = new URLSearchParams(openSearch(false));
    expect(q.get("sim")).toBe("flooding-model");
    expect(q.get("intro")).toBe("1");
    expect(q.get("companion")).toBe("lab:a2p5,lab:a3p2");
    expect(new URLSearchParams(openSearch(true)).get("intro")).toBe("0");
  });

  it("the arc is refused on the open page with its stated reason; no arc handle; the chooser is flood's", () => {
    const p = openPage(false);
    expect(p.debug.arcRefused).toBe("the arc (intro=1) is refused: the open page is in no curriculum's page order");
    expect(p.debug.arc).toBeUndefined();
    expect(p.debug.floodChooser).toBeDefined();
    expect(p.debug.floodChooser.reader).toBeUndefined();
    p.chooser?.dispose();
  });

  it("two Lab spans that show ST-F-044, the hosted ST-F-044 answered between them: no R-adapt, no R-author, no point at Test this or the words box", async () => {
    const p = openPage(false);
    await walk(p);
    const d = p.decisions();
    expect(d.filter((x) => x.startsWith("R-adapt") || x.startsWith("R-author"))).toEqual([]);
    const targets = p.requests.map((q) => (q.action as { target?: { id?: string }; anchor?: string }).target?.id ?? (q.action as { anchor?: string }).anchor ?? null);
    expect(targets.filter((t) => t === "page:test-this" || t === "page:words")).toEqual([]);
    // The Lab spans were recorded in the companion's frame (the walk is not vacuous).
    expect(p.r.entries().filter((e) => e.kind === "student-event" && (e as { frame?: string }).frame === "lab" && e.name === "ReloadedModel")).toHaveLength(2);
    expect(p.r.entries().filter((e) => e.kind === "statement" && e.response !== null).map((e) => (e as { statementId: string }).statementId)).toEqual(["ST-F-044"]);
    p.chooser?.dispose();
  });

  it("the same walk with intro=0 in the address: the same decisions and the same dispatched actions (the arc changes nothing on the open page)", async () => {
    const on = openPage(false);
    await walk(on);
    const a = { d: on.decisions(), q: on.requests.map((q) => q.action.type) };
    on.chooser?.dispose();
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
    vi.setSystemTime(1_796_700_000_000);
    const off = openPage(true);
    expect(off.debug.arcRefused).toBeUndefined();
    await walk(off);
    expect({ d: off.decisions(), q: off.requests.map((q) => q.action.type) }).toEqual(a);
    off.chooser?.dispose();
  });
});
