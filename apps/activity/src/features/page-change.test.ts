// @vitest-environment jsdom
// Plan 009, unit M4: the student's "Next page" control. Pure parts (the order,
// Concord's own since plan 009 amendment 10, an open run, what refuses the control, the learner state
// across pages) and the control itself against a real record (memory store), a
// real statement card and a real iframe element in jsdom (which loads nothing;
// the test fires the frame's `load` as a new document would).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WILDFIRE_STATEMENTS, type EvidenceEntry, type SimPage } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { statementSignals } from "../engine/facts/statements";
import { RUNGS, rungQuery } from "../rungs/rungs";
import { simUrl } from "../sim-frame";
import {
  PAGE_CHANGE_WORDS as W,
  WILDFIRE_PAGE_ORDER,
  createPageChange,
  learnerStateAcrossPages,
  nextPage,
  pageChangeBlock,
  recordPage,
  runOpen,
  type PageChange,
} from "./page-change";
import { createStatementCard, type StatementCard } from "./statement";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const FIXTURE = readFileSync(path.join(ROOT, "fixtures/wildfire-model/evidence-statement.jsonl"), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as EvidenceEntry);
const payload = (name: string): unknown => {
  const e = FIXTURE.find((x) => x.kind === "student-event" && x.name === name);
  if (!e || e.kind !== "student-event") throw new Error(`no ${name} in the fixture`);
  return e.data;
};
const STARTED = payload("SimulationStarted");
const ENDED = payload("SimulationEnded");
// An approved A2P3 statement (the first page in amendment 10's order).
const ST = "ST-W-003";
const NODE = WILDFIRE_STATEMENTS.find((r) => r.id === ST)!.nodeId;
const SIM = { key: "wildfire-model", pages: { list: RUNGS as readonly SimPage[], query: (p: SimPage) => rungQuery(p as (typeof RUNGS)[number]) } };

let clock = 1_000;
let region: HTMLElement;
// Where the control goes: its own place, not the thinking region (M5, reading 1).
let host: HTMLElement;
let frame: HTMLIFrameElement;
let record: EvidenceRecord;
let card: StatementCard;
let control: PageChange;
let addresses: string[];

const flush = () => new Promise<void>((r) => queueMicrotask(r));
const q = <T extends HTMLElement>(id: string): T | null => document.querySelector<T>(`[data-testid="${id}"]`);
const button = (): HTMLButtonElement => q<HTMLButtonElement>("page-change-next")!;
const startRun = () => record.appendStreamEvent({ name: "SimulationStarted", data: STARTED, at: clock });
const endRun = () => record.appendStreamEvent({ name: "SimulationEnded", data: ENDED, at: clock });
const loaded = () => frame.dispatchEvent(new Event("load"));

function mount(page: string, showButton?: boolean): void {
  record = createRecord({ store: createMemoryStore(), now: () => (clock += 1000), sessionId: "s-test" });
  record.setRung(page);
  card = createStatementCard(region, record);
  control = createPageChange({ record, card, region, host, frame, sim: SIM, setAddress: (p) => addresses.push(p), ...(showButton === undefined ? {} : { showButton }) });
}

beforeEach(() => {
  document.body.replaceChildren();
  region = document.createElement("div");
  region.append(Object.assign(document.createElement("textarea"), { id: "box" }));
  host = document.createElement("div");
  frame = document.createElement("iframe");
  document.body.append(region, host, frame);
  clock = 1_000;
  addresses = [];
});

describe("pure parts", () => {
  it("the order is Concord's own (amendment 10): A2P3, then A2P4, then A2P5", () => {
    expect(WILDFIRE_PAGE_ORDER).toEqual(["a2p3", "a2p4", "a2p5"]);
    expect(nextPage("wildfire-model", "a2p3")).toBe("a2p4");
    expect(nextPage("wildfire-model", "a2p4")).toBe("a2p5");
    // The last page has none; nor has a page outside the order, no page, or another simulation.
    expect(nextPage("wildfire-model", "a2p5")).toBeNull();
    expect(nextPage("wildfire-model", "a3p2")).toBeNull();
    expect(nextPage("wildfire-model", null)).toBeNull();
    expect(nextPage("flooding-model", "a2p3")).toBeNull();
    expect(nextPage("connected-bio-spaces", "a2p4")).toBeNull();
    // Every page in the order is a real page of the simulation, in Concord's own sequence (rungs.json).
    for (const id of WILDFIRE_PAGE_ORDER) expect(RUNGS.some((r) => r.id === id)).toBe(true);
    const at = WILDFIRE_PAGE_ORDER.map((id) => RUNGS.findIndex((r) => r.id === id));
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("a run is open from SimulationStarted until it ends, restarts or reloads; a pause keeps it open", () => {
    mount("a2p3");
    expect(runOpen(record.entries())).toBe(false);
    startRun();
    expect(runOpen(record.entries())).toBe(true);
    startRun(); // a resume after a pause
    expect(runOpen(record.entries())).toBe(true);
    endRun();
    expect(runOpen(record.entries())).toBe(false);
    startRun();
    record.appendStreamEvent({ name: "SimulationRestarted", data: {}, at: clock });
    expect(runOpen(record.entries())).toBe(false);
    startRun();
    record.appendStreamEvent({ name: "SimulationReloaded", data: {}, at: clock });
    expect(runOpen(record.entries())).toBe(false);
  });

  it("what refuses the control, first first", () => {
    const none = { next: "a2p4", loading: false, runOpen: false, statementOpen: false };
    expect(pageChangeBlock(none)).toBeNull();
    expect(pageChangeBlock({ ...none, next: null, loading: true, runOpen: true })).toBe("no-next-page");
    expect(pageChangeBlock({ ...none, loading: true, runOpen: true, statementOpen: true })).toBe("loading");
    expect(pageChangeBlock({ ...none, runOpen: true, statementOpen: true })).toBe("run-open");
    expect(pageChangeBlock({ ...none, statementOpen: true })).toBe("statement-open");
  });
});

describe("the control", () => {
  it("is shown on A2P3 and A2P4, enabled between runs, with the next page's parameters on press", async () => {
    mount("a2p3");
    expect(button().textContent).toBe(W.next);
    expect(button().disabled).toBe(false);
    // In its own place, outside the thinking region (M5, reading 1): the region holds only what it held.
    expect(host.children).toHaveLength(1);
    expect(host.firstElementChild).toBe(q("page-change"));
    expect(region.querySelector('[data-testid^="page-change"]')).toBeNull();
    expect(control.status()).toMatchObject({ page: "a2p3", next: "a2p4", shown: true, enabled: true, blocked: null, changes: 0 });

    button().click();
    const a2p4 = RUNGS.find((r) => r.id === "a2p4")!;
    expect(frame.getAttribute("src")).toBe(simUrl(rungQuery(a2p4), "wildfire-model"));
    expect(addresses).toEqual(["a2p4"]);
    // Loading until the new document has loaded: refused, and says so.
    expect(button().disabled).toBe(true);
    expect(q("page-change-why")!.textContent).toBe(W.loading);
    expect(control.press()).toBe(false);
    loaded();
    expect(button().disabled).toBe(false);
    expect(q("page-change-why")!.textContent).toBe("");
    expect(control.status()).toMatchObject({ page: "a2p4", next: "a2p5", enabled: true, changes: 1 });
  });

  it("is disabled while a run is open and enabled when it ends", async () => {
    mount("a2p3");
    startRun();
    await flush();
    expect(button().disabled).toBe(true);
    expect(q("page-change-why")!.textContent).toBe(W.runOpen);
    expect(control.press()).toBe(false);
    button().click();
    expect(record.entries().filter((e) => e.kind === "rung")).toHaveLength(1);
    endRun();
    await flush();
    expect(button().disabled).toBe(false);
    expect(control.status().blocked).toBeNull();
  });

  it("is disabled while the statement card waits for an answer (or its frame is open), not once answered", async () => {
    mount("a2p3");
    card.pose(ST);
    await flush();
    expect(button().disabled).toBe(true);
    expect(q("page-change-why")!.textContent).toBe(W.statementOpen);
    // Wonder, saved: answered, so the control comes on.
    q<HTMLButtonElement>("statement-wonder")!.click();
    await flush();
    expect(button().disabled).toBe(true);
    for (const [k, v] of Object.entries({ if: "put the spark low", then: "the fire", will: "climb fast", because: "heat rises" })) {
      q<HTMLInputElement>(`statement-frame-${k}`)!.value = v;
    }
    q<HTMLButtonElement>("statement-save-prediction")!.click();
    await flush();
    expect(button().disabled).toBe(false);
    // A second answer begun (frame open again) refuses it again; Back releases it.
    q<HTMLButtonElement>("statement-wonder")!.click();
    await flush();
    expect(button().disabled).toBe(true);
    q<HTMLButtonElement>("statement-frame-back")!.click();
    await flush();
    expect(button().disabled).toBe(false);
  });

  it("the record carries on: seq continues, one rung entry, no action entry, the card closes, earlier ideas stay", async () => {
    mount("a2p3");
    startRun();
    endRun();
    const posed = card.pose(ST)!;
    q<HTMLButtonElement>("statement-wonder")!.click();
    for (const [k, v] of Object.entries({ if: "put the spark low", then: "the fire", will: "climb fast", because: "heat rises" })) {
      q<HTMLInputElement>(`statement-frame-${k}`)!.value = v;
    }
    q<HTMLButtonElement>("statement-save-prediction")!.click();
    await flush();
    const before = record.entries().slice();
    const answer = before.at(-1)!;
    expect(answer).toMatchObject({ kind: "statement", response: "wonder", posedSeq: posed.posedSeq, rung: "a2p3" });
    const ideasBefore = learnerStateAcrossPages(before).ideas!;
    expect(ideasBefore[NODE]).toEqual({
      status: "observed",
      items: [{ seq: answer.seq, page: "a2p3", assistance: "prompted-content", kind: "response", polarity: "prediction", statementId: ST }],
    });

    expect(control.press()).toBe(true);
    const after = record.entries();
    const added = after.slice(before.length);
    // Exactly one entry: the rung entry for the new page, the next seq.
    expect(added).toEqual([{ seq: answer.seq + 1, at: expect.any(Number), rung: "a2p4", kind: "rung", enteredRung: "a2p4" }]);
    // seq strictly increasing over the whole record, and no action entry for the change.
    for (let i = 1; i < after.length; i++) expect(after[i]!.seq).toBe(after[i - 1]!.seq + 1);
    expect(after.filter((e) => e.kind === "action-dispatched" || e.kind === "action-rejected")).toEqual([]);
    expect(recordPage(after)).toBe("a2p4");
    // The card closed on leaving (recording nothing).
    expect(card.shown()).toBeNull();
    // The new page's entries carry the new page; the record's seq continues.
    loaded();
    const click = record.appendStreamEvent({ name: "SparkButtonClicked", data: {}, at: clock })!;
    expect(click).toMatchObject({ seq: answer.seq + 2, rung: "a2p4" });
    // The learner state across pages still holds the earlier items, unchanged.
    const ideasAfter = learnerStateAcrossPages(record.entries()).ideas!;
    expect(ideasAfter[NODE]).toEqual(ideasBefore[NODE]);
    for (const [node, st] of Object.entries(ideasBefore)) expect(ideasAfter[node]).toEqual(st);
  });

  it("per-visit rules restart on the new page; the session's first completed run does not", () => {
    mount("a2p3");
    startRun();
    endRun();
    card.pose(ST);
    q<HTMLButtonElement>("statement-wonder")!.click();
    for (const [k, v] of Object.entries({ if: "a", then: "b", will: "c", because: "d" })) q<HTMLInputElement>(`statement-frame-${k}`)!.value = v;
    q<HTMLButtonElement>("statement-save-prediction")!.click();
    const firstRun = statementSignals(record.entries(), "a2p3").firstCompletedRunSeq;
    expect(firstRun).not.toBeNull();
    expect(statementSignals(record.entries(), "a2p3").posedThisVisitSeq).not.toBeNull();
    expect(control.press()).toBe(true);
    const rung = record.entries().at(-1)!;
    // A visit to the new page begins at the new rung entry, with nothing posed on it yet.
    const s = statementSignals(record.entries(), "a2p4");
    expect(s.visitSeq).toBe(rung.seq);
    expect(s.posedThisVisitSeq).toBeNull();
    // Amendment 11's first completed run is the session's, and stays.
    expect(s.firstCompletedRunSeq).toBe(firstRun);
    // The statement posed on A2P3 is still posed, for every page.
    expect(s.posed).toEqual([ST]);
  });

  it("goes A2P3 → A2P4 → A2P5 and is gone on A2P5; on A2P5 there is none at all", () => {
    mount("a2p3");
    expect(control.press()).toBe(true);
    loaded();
    expect(control.press()).toBe(true);
    loaded();
    expect(record.entries().filter((e) => e.kind === "rung").map((e) => (e.kind === "rung" ? e.enteredRung : null))).toEqual(["a2p3", "a2p4", "a2p5"]);
    expect(addresses).toEqual(["a2p4", "a2p5"]);
    expect(q("page-change")).toBeNull();
    expect(control.status()).toMatchObject({ page: "a2p5", next: null, shown: false, enabled: false, blocked: "no-next-page", changes: 2 });
    expect(control.press()).toBe(false);

    document.body.replaceChildren();
    region = document.createElement("div");
    host = document.createElement("div");
    document.body.append(region, host, frame);
    mount("a2p5");
    expect(region.children).toHaveLength(0);
    expect(host.children).toHaveLength(0);
    expect(control.status().shown).toBe(false);
  });
});
