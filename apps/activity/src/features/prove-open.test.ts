// @vitest-environment jsdom
// Plan 021, unit OX4 (gap G9; OX-D7; docs/completion/021-OX4.md): the "Prove me wrong" card on the open page reads the
// record through the open view, so the situations' counterclaim on a view page (`open:past`) is poseable and put up; on
// the host page without the view (PW1 as built) it never is. The past map's ST-F-002 after a completed run.
import { FLOOD_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { SIMS } from "../sims/index";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { floodMapInView, floodOpenViewEntries } from "../sims/flooding-model/open-view";
import { openViewPage } from "../curricula/open-pages";
import { mountProve } from "./prove";
import { createQuestionPoint, QUESTION_ANCHOR, QUESTION_BAND_SELECTOR } from "./question-point";
import { withPageTargets } from "./page-anchors";

const FLOOD = SIMS["flooding-model"]!;
const ON = "?sim=flooding-model&page=open&statements=1&prove=1&open-statements=1";
const view = {
  entries: (raw: readonly EvidenceEntry[]) => floodOpenViewEntries(raw, "open", "present", (m) => openViewPage("open", m)),
  page: (raw: readonly EvidenceEntry[]) => openViewPage("open", floodMapInView(raw, "open", "present") ?? "present"),
};
let t = 9_000;
const newRecord = (): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "ox4", runLifecycle: floodRunLifecycle });
  r.setRung("open");
  return r;
};
const ev = (r: EvidenceRecord, name: string, data: unknown = {}) => r.appendStreamEvent({ name, data, at: 0 })!;
let app: HTMLElement;
beforeEach(() => {
  document.head.querySelectorAll("style").forEach((s) => s.remove());
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const mount = (r: EvidenceRecord, withView: boolean) =>
  mountProve({ sim: FLOOD as never, debug: {} as never }, r, "open", ON, { root: app, setTimer: () => 0, clearTimer: () => {}, ...(withView ? { view } : {}) })!;

describe("G9: Prove me wrong on the open page", () => {
  it("with the open view: the past map's counterclaims are poseable on open:past after a completed run, and the card goes up", () => {
    const r = newRecord();
    ev(r, "TimePeriodChanged", { value: "past" });
    ev(r, "SimulationStarted", { activeTimePeriod: "past" });
    ev(r, "SimulationEnded", { reason: "ByItself" });
    ev(r, "SimulationRestarted");
    const card = mount(r, true);
    expect(card.poseable("open:past", "ST-F-002")).toBe(true);
    expect(card.poseable("open:present", "ST-F-002")).toBe(false);
    expect(card.whyNot("ST-F-002")).toBeNull();
    expect(card.present("ST-F-002", "R-prove:9:ST-F-002")).toBe(true);
    expect(card.shown()?.statementId).toBe("ST-F-002");
    expect(app.textContent).toContain(FLOOD_STATEMENTS.find((s) => s.id === "ST-F-002")!.words);
    // The record keeps the host page as the posing's rung.
    expect(r.entries().filter((e) => e.kind === "statement").map((e) => e.rung)).toEqual(["open"]);
  });
  it("without the view (PW1 as built): nothing is poseable on the open page", () => {
    const r = newRecord();
    ev(r, "SimulationStarted", {});
    ev(r, "SimulationEnded", { reason: "ByItself" });
    const card = mount(r, false);
    expect(card.poseable("open:past", "ST-F-002")).toBe(false);
    expect(card.whyNot("ST-F-002")).toMatch(/not a counterclaim of this page \(open\)/);
  });
});

describe("OX-D2's target: the question band as a page anchor", () => {
  it("one source: features/page-anchors.ts; the anchors join without tour=1 only when the open page asks (also)", () => {
    expect(QUESTION_BAND_SELECTOR).toBe('[data-testid="central-question"]');
    expect(withPageTargets(undefined, FLOOD.vocabulary, "?page=open").targets).toBeUndefined();
    const t = withPageTargets(undefined, FLOOD.vocabulary, "?page=open", document, true).targets!;
    expect(t.vocabulary.anchors[QUESTION_ANCHOR]).toEqual({ by: "css", selector: QUESTION_BAND_SELECTOR });
    expect(t.anchorRect("start-stop-button")).toBeNull();
    expect(t.anchorRect(QUESTION_ANCHOR)).toEqual({ found: false, testId: QUESTION_ANCHOR });
  });
  it("the point: lookAt then pointAt the band, then home after the hold; refused (false) with no band", async () => {
    const sent: unknown[] = [];
    const timers: (() => void)[] = [];
    const p = createQuestionPoint(document, (req) => (sent.push(req), { completed: Promise.resolve({ ok: true }) }), { set: (fn) => timers.push(fn) });
    expect(p.present("R-question:3")).toBe(false);
    const band = document.createElement("section");
    band.dataset.testid = "central-question";
    document.body.append(band);
    expect(p.present("R-question:3")).toBe(true);
    await p.idle();
    timers.forEach((f) => f());
    await p.idle();
    expect(sent).toEqual([
      { source: "rules", action: { type: "lookAt", target: { kind: "anchor", id: QUESTION_ANCHOR } } },
      { source: "rules", action: { type: "pointAt", target: { kind: "anchor", id: QUESTION_ANCHOR } } },
      { source: "rules", action: { type: "goHome" } },
    ]);
  });
});
