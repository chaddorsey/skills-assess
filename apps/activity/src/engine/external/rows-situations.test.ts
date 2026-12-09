// @vitest-environment jsdom
// Plan 019, unit G2d (docs/completion/019-G2d.md, task 2): the Lab face's situations rows (plan 016 L8, PROPOSED) on the
// common source (./rows-situations.ts) with the Lab's reader (./lab-situations-reader.ts), on a live record with a fake
// clock and timer; and the page's mount (features/engine.ts mountSituations) with and without drafts=1. Synthetic Lab
// entries: every value invented; reads shaped as contracts LabTimeCourseEntry, meeting LAB_SEEN_ENOUGH_RULES as
// claims/lab-situations.test.ts's do.
import type { ActionRequest, EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { LAB_SITUATION_ROWS } from "../../curricula/geo-flood-678/situations";
import { FLOOD_SCAFFOLD_DEFAULTS } from "./flood-situations";
import { labFace } from "../../curricula/geo-flood-678/lab";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { labRunLifecycle } from "../../sims/lab/run-lifecycle";
import { labAdapter } from "../../sims/lab/adapter";
import { createSurface } from "../../surface";
import { mountFloodStatement } from "../../features/flood-statement";
import { mountSituations } from "../../features/engine";
import { createLabSituationsReader, createLabTriggerReader, tourSteps } from "./lab-situations-reader";
import { createRowsSituationsSource } from "./rows-situations";
import { situationsReaderFor } from "./situation-readers";

const LOW = "state/low-res/water-table-low.json";
const PERM = "state/low-res/permeability.json";
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const perm = (endedSeq: number, readAt: string, farm: number, pavement: number) =>
  ({ kind: "time-course", sim: "lab", actor: "activity", endedSeq, readAt, ticks: 300, template: PERM, bankColumns: null, saturatedBankColumns: null, standingBankColumns: null, riverTopY: null, farmStanding: farm, pavementStanding: pavement }) as never;
const wt = (endedSeq: number, readAt: string, standing: number) =>
  ({ kind: "time-course", sim: "lab", actor: "activity", endedSeq, readAt, ticks: 1000, template: LOW, bankColumns: 253, saturatedBankColumns: standing + 3, standingBankColumns: standing, riverTopY: -21, farmStanding: null, pavementStanding: null }) as never;

// A record and a fake clock: `tick(ms)` advances the clock and runs every timer then due, in order.
function world(page: string) {
  let t = 1796700000000;
  const timers: { at: number; fn: () => void; live: boolean }[] = [];
  const r = createRecord({ store: createMemoryStore([], "lab"), now: () => t, sessionId: "rows-situations-test", runLifecycle: labRunLifecycle });
  r.setRung(page);
  const sent: ActionRequest[] = [];
  return {
    r,
    sent,
    now: () => t,
    schedule: (fn: () => void, ms: number) => {
      const x = { at: t + ms, fn, live: true };
      timers.push(x);
      return () => {
        x.live = false;
      };
    },
    tick(ms: number) {
      const end = t + ms;
      for (;;) {
        const due = timers.filter((x) => x.live && x.at <= end).sort((a, b) => a.at - b.at)[0];
        if (!due) break;
        due.live = false;
        t = Math.max(t, due.at);
        due.fn();
      }
      t = end;
    },
    step(ms = 1000) {
      t += ms;
    },
  };
}

describe("the Lab's reader (plan 019, unit G2d)", () => {
  it("is the reader the Lab face's rows name; flood's rows and any other value name none", () => {
    expect(situationsReaderFor(labFace.situations!.rows)?.name).toBe("lab");
    expect(situationsReaderFor(LAB_SITUATION_ROWS)?.rows.map((r) => [r.id, r.priority, r.card])).toEqual([
      ["R-lab-card", 2, true],
      ["R-lab-tour", 4, false],
    ]);
    expect(situationsReaderFor([])).toBeNull();
    expect(situationsReaderFor(undefined)).toBeNull();
  });

  it("the Lab's triggers: page entered, a span started, completed at Reset, cut at a page load; a stance", () => {
    const rd = createLabTriggerReader();
    const e = (seq: number, x: Record<string, unknown>) => ({ seq, at: seq, rung: "a2p5", ...x }) as unknown as EvidenceEntry;
    expect(rd.readAll(e(1, { kind: "rung", enteredRung: "a2p5" })).map((f) => f.trigger)).toEqual(["page-entered"]);
    expect(rd.readAll(e(2, { kind: "student-event", name: "StartedModel", data: null, actor: "student" })).map((f) => f.trigger)).toEqual(["run-started"]);
    expect(rd.readAll(e(3, { kind: "student-event", name: "StoppedModel", data: null, actor: "student" }))).toEqual([]);
    expect(rd.readAll(e(4, { kind: "student-event", name: "ReloadedModel", data: null, actor: "student" })).map((f) => f.trigger)).toEqual(["run-ended"]);
    rd.readAll(e(5, { kind: "student-event", name: "StartedModel", data: null, actor: "student" }));
    expect(rd.readAll(e(6, { kind: "session", sessionId: "x", persisted: false })).map((f) => f.trigger)).toEqual(["run-cut"]);
    expect(rd.readAll(e(7, { kind: "statement", statementId: "ST-F-034", posedSeq: 2, response: "agree" })).map((f) => f.trigger)).toEqual(["stance-given"]);
  });

  it("a tour's script as timed steps: the actions before `wait 3s`, then the rest 3 s later", () => {
    const script = "lookAt anchor:a\npointAt anchor:a\npulse a\nwait 3s\nclearPulse\ngoHome\n";
    const acts = [{ type: "lookAt" }, { type: "pointAt" }, { type: "pulse" }, { type: "clearPulse" }, { type: "goHome" }] as never[];
    expect(tourSteps(script, acts).map((s) => [s.waitMs, s.actions.map((a: { type: string }) => a.type)])).toEqual([
      [0, ["lookAt", "pointAt", "pulse"]],
      [3000, ["clearPulse", "goHome"]],
    ]);
  });
});

describe("the common source with the Lab's rows (plan 019, unit G2d)", () => {
  let app: HTMLElement;
  beforeEach(() => {
    document.body.innerHTML = "";
    app = document.createElement("div");
    document.body.append(app);
  });

  it("a3p2: R-lab-card at the moment read waits for the span's close, then the quiet interval, then poses ST-F-035 through the card with a rules support; its uptake is taken at the answer", () => {
    const w = world("a3p2");
    const card = mountFloodStatement({ sim: labAdapter as never, surface: createSurface(app), debug: {} as never }, w.r, "a3p2", "?sim=lab&page=a3p2&statements=1")!;
    const src = createRowsSituationsSource({ record: w.r, reader: createLabSituationsReader(LAB_SITUATION_ROWS), defaults: FLOOD_SCAFFOLD_DEFAULTS, poser: { whyNot: (id) => card.whyNot(id), pose: (id, s) => card.pose(id, s) }, dispatch: (q) => w.sent.push(q), schedule: w.schedule, now: w.now });
    w.step();
    const start = w.r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: PERM }))!;
    w.step();
    w.r.append(perm(start.seq, "moment", 3, 10));
    expect(src.status()).toEqual({ delivered: 0, refused: 0, suppressed: 0, pending: 1 });
    // The span is open: the card waits however long.
    w.tick(60_000);
    expect(src.status().delivered).toBe(0);
    w.r.appendStreamEvent(ev("ReloadedModel", { rainProbability: 0.5, template: PERM }));
    w.tick(19_000);
    expect(src.status().delivered).toBe(0);
    w.tick(2_000);
    expect(src.status()).toEqual({ delivered: 1, refused: 0, suppressed: 0, pending: 0 });
    const d = src.decisions()[0]!;
    expect([d.row, d.claim, d.move, d.outcome, d.result?.ok]).toEqual(["R-lab-card", "ST-F-035", "pose:flood-card", "delivered", true]);
    const support = w.r.entries().find((e) => e.kind === "support") as Extract<EvidenceEntry, { kind: "support" }>;
    expect([support.intent, support.target, support.source, support.presenter, (support as { decisionKey?: string }).decisionKey]).toEqual(["compare", "ST-F-035", "rules", "activity", d.decisionKey]);
    expect(card.card.shown()?.statementId).toBe("ST-F-035");
    const posing = w.r.entries().find((e) => e.kind === "statement")!;
    expect((posing as { supportSeq: number | null }).supportSeq).toBe(support.seq);
    w.r.append({ kind: "statement", statementId: "ST-F-035", posedSeq: posing.seq, response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: support.seq } as never);
    expect(w.r.entries().filter((e) => e.kind === "uptake").map((e) => [(e as { supportSeq: number }).supportSeq, (e as { outcome: string }).outcome])).toEqual([[support.seq, "taken"]]);
    expect(w.sent).toEqual([]);
    src.dispose();
  });

  it("a2p5: R-lab-tour at the span's close plays the Starting Water Level tour through the single gate as rules, in two steps 3 s apart; no support", () => {
    const w = world("a2p5");
    const src = createRowsSituationsSource({ record: w.r, reader: createLabSituationsReader(LAB_SITUATION_ROWS), defaults: FLOOD_SCAFFOLD_DEFAULTS, dispatch: (q) => w.sent.push(q), schedule: w.schedule, now: w.now });
    w.step();
    w.r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: LOW }));
    w.step();
    const stop = w.r.appendStreamEvent(ev("StoppedModel", { rainProbability: 0.5, template: LOW }))!;
    w.r.append(wt(stop.seq, "pause", 0));
    w.step();
    w.r.appendStreamEvent(ev("ReloadedModel", { rainProbability: 0.5, template: LOW }));
    w.tick(20_000);
    expect(w.sent.map((q) => [q.source, q.action.type])).toEqual([
      ["rules", "lookAt"],
      ["rules", "pointAt"],
      ["rules", "pulse"],
    ]);
    w.tick(3_000);
    expect(w.sent.map((q) => q.action.type)).toEqual(["lookAt", "pointAt", "pulse", "clearPulse", "goHome"]);
    expect((w.sent[0]!.action as { target: unknown }).target).toEqual({ kind: "anchor", id: "template-pulldown" });
    const d = src.decisions()[0]!;
    expect([d.row, d.claim, d.points, d.outcome, d.result]).toEqual(["R-lab-tour", "ST-F-010", ["starting-water-level"], "delivered", { ok: true, form: "actions", supportSeq: null }]);
    expect(w.r.entries().some((e) => e.kind === "support")).toBe(false);
    src.dispose();
  });

  it("a2p5: the student opens the Starting Water Level menu before the tour falls due: refused (stale), one action-rejected, nothing dispatched", () => {
    const w = world("a2p5");
    const src = createRowsSituationsSource({ record: w.r, reader: createLabSituationsReader(LAB_SITUATION_ROWS), defaults: FLOOD_SCAFFOLD_DEFAULTS, dispatch: (q) => w.sent.push(q), schedule: w.schedule, now: w.now });
    w.step();
    w.r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: LOW }));
    w.step();
    w.r.appendStreamEvent(ev("ReloadedModel", { rainProbability: 0.5, template: LOW }));
    w.step(5_000);
    w.r.appendStreamEvent(ev("PulldownChanged", { id: "templatePulldown", selected: "High", value: "state/low-res/water-table-high.json" }));
    w.tick(30_000);
    expect(w.sent).toEqual([]);
    const rejected = w.r.entries().filter((e) => e.kind === "action-rejected");
    expect(rejected.map((e) => [(e as { source: string }).source, (e as { reason: string }).reason])).toEqual([["rules", "pick-not-available: the student used starting-water-level on a2p5 after the tour was raised"]]);
    expect(src.status()).toEqual({ delivered: 0, refused: 1, suppressed: 0, pending: 0 });
    src.dispose();
  });

  it("a reload replays the record: nothing is carried out again", () => {
    const w = world("a2p5");
    const a = createRowsSituationsSource({ record: w.r, reader: createLabSituationsReader(LAB_SITUATION_ROWS), defaults: FLOOD_SCAFFOLD_DEFAULTS, dispatch: (q) => w.sent.push(q), schedule: w.schedule, now: w.now });
    w.step();
    w.r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: LOW }));
    w.step();
    w.r.appendStreamEvent(ev("ReloadedModel", { rainProbability: 0.5, template: LOW }));
    w.tick(30_000);
    a.dispose();
    const n = w.sent.length;
    w.r.append({ kind: "thinking", text: "" } as never);
    const b = createRowsSituationsSource({ record: w.r, reader: createLabSituationsReader(LAB_SITUATION_ROWS), defaults: FLOOD_SCAFFOLD_DEFAULTS, dispatch: (q) => w.sent.push(q), schedule: w.schedule, now: w.now });
    w.tick(30_000);
    expect(w.sent.length).toBe(n);
    expect(b.decisions().map((d) => d.outcome)).toEqual(["replayed"]);
    b.dispose();
  });
});

describe("the page's mount of the Lab's rows (features/engine.ts mountSituations; plan 019, unit G2d)", () => {
  let app: HTMLElement;
  let record: EvidenceRecord;
  beforeEach(() => {
    document.body.innerHTML = "";
    app = document.createElement("div");
    document.body.append(app);
    record = createRecord({ store: createMemoryStore([], "lab"), now: () => 1796700000000, sessionId: "mount", runLifecycle: labRunLifecycle });
    record.setRung("a2p5");
  });
  const mount = (search: string) => {
    const ctx = { sim: labAdapter, surface: createSurface(app), debug: {} as Record<string, unknown> };
    const actions = { record, dispatcher: { dispatch: () => null } } as never;
    const out = mountSituations(ctx as never, actions, "a2p5", search, { pose: () => null, whyNot: () => null } as never);
    return { out, debug: ctx.debug };
  };
  const ALL = "?sim=lab&page=a2p5&claims=1&statements=1&facts=1&tiers=1&situations=1";

  // Unit G4 (owner, 2026-12-08, "Rows yes"; docs/completion/019-G4.md): the Lab's rows are approved, so an approved-only boot mounts them.
  // Was: "without drafts=1 (an approved-only boot): nothing mounted, no *Refused key; the reason on situationsDraftsOnly",
  // with out null, debug.situationsDraftsOnly 'situations=1 does nothing here: the curriculum "geo-flood-678" has its
  // situations proposed, not approved (shown only with drafts=1)' and debug.floodChooser undefined.
  it("without drafts=1 (an approved-only boot): the Lab's reader, not marked drafts; no *Refused key, no situationsDraftsOnly", () => {
    const { out, debug } = mount(ALL);
    expect(out?.name).toBe("situations");
    expect(Object.keys(debug).filter((k) => k.endsWith("Refused"))).toEqual([]);
    expect(debug.situationsDraftsOnly).toBeUndefined();
    expect([(debug.floodChooser as { reader: string }).reader, (debug.floodChooser as { drafts: boolean }).drafts]).toEqual(["lab", false]);
    out!.dispose();
  });

  // Unit G4 (owner, 2026-12-08, "Rows yes"; docs/completion/019-G4.md; was: "with drafts=1: the Lab's reader, marked drafts; …" and ["lab", true]): the rows are no longer
  // drafts, so drafts=1 does not mark them.
  it("with drafts=1: the Lab's reader, not marked drafts (the rows are approved); a missing switch or model= is refused as flood's are", () => {
    const { out, debug } = mount(`${ALL}&drafts=1`);
    expect(out?.name).toBe("situations");
    expect([(debug.floodChooser as { reader: string }).reader, (debug.floodChooser as { drafts: boolean }).drafts]).toEqual(["lab", false]);
    out!.dispose();
    // Plan 020, unit PA2 (named edit; was the same URL without "&tiers=0", refused for want of tiers=1): situations=1
    // now implies tiers=1 unless the URL names it, so the missing switch is named off.
    expect(mount(`${ALL.replace("&tiers=1", "&tiers=0")}&drafts=1`).debug.floodChooserRefused).toBe("situations=1 is refused: it needs tiers=1 as well");
    expect(mount(`${ALL.replace("&tiers=1", "")}&drafts=1`).debug.floodChooserRefused).toBeUndefined();
    expect(mount(`${ALL}&drafts=1&model=recorded:x`).debug.floodChooserRefused).toBe("situations=1 is refused with model=: the page takes one source, the situations table or a recorded file");
  });
});
