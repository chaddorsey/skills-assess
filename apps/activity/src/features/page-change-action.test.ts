// @vitest-environment jsdom
// Plan 009, unit M5 (the owner's ruling 13): the page change as the action
// `nextPage`, and the switch that hides the student's button. The action goes
// through the REAL dispatcher (validate, permission, realiser, record) to the
// SAME change the button makes (features/page-change.ts, `change`), against a
// real record (memory store), a real statement card and a jsdom iframe (which
// loads nothing; the test fires the frame's `load` as a new document would).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ACTION_SPECS, DEFAULT_PERMISSIONS, WILDFIRE_STATEMENTS, type EvidenceEntry, type SimPage, type StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createDispatcher, type Dispatcher } from "../actions/dispatcher";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { RUNGS, rungQuery } from "../rungs/rungs";
import { simUrl } from "../sim-frame";
import { parseScript } from "../sources/script/language";
import { runScript } from "../sources/script/runner";
import {
  NEXT_BUTTON_PARAM,
  PAGE_CHANGE_REFUSALS,
  createPageChange,
  learnerStateAcrossPages,
  nextButtonShown,
  pageChangePort,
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
// An approved A2P3 statement (A2P3 is the first page in amendment 10's order).
const ST = "ST-W-003";
const NODE = WILDFIRE_STATEMENTS.find((r) => r.id === ST)!.nodeId;
const SIM = { key: "wildfire-model", pages: { list: RUNGS as readonly SimPage[], query: (p: SimPage) => rungQuery(p as (typeof RUNGS)[number]) } };
const SCRIPT = readFileSync(path.join(ROOT, "apps/activity/src/scripts/next-page.hazbot"), "utf8");
const NEXT = { type: "nextPage" } as const;

let clock = 1_000;
let region: HTMLElement;
let host: HTMLElement;
let frame: HTMLIFrameElement;
let record: EvidenceRecord;
let card: StatementCard;
let control: PageChange;
let dispatcher: Dispatcher;
let addresses: string[];
let listeners: Set<(e: StreamEvent) => void>;

const flush = () => new Promise<void>((r) => setTimeout(r, 0));
const q = <T extends HTMLElement>(id: string): T | null => document.querySelector<T>(`[data-testid="${id}"]`);
// As main.ts wires it: the record hears an event before the dispatcher and a script do.
const emit = (name: string, data: unknown) => {
  const e: StreamEvent = { name, data, at: clock };
  record.appendStreamEvent(e);
  for (const l of [...listeners]) l(e);
};
const startRun = () => emit("SimulationStarted", STARTED);
const endRun = () => emit("SimulationEnded", ENDED);
const loaded = () => frame.dispatchEvent(new Event("load"));
const urlOf = (id: string) => simUrl(rungQuery(RUNGS.find((r) => r.id === id)!), "wildfire-model");
const stream = { subscribe: (l: (e: StreamEvent) => void) => (listeners.add(l), () => void listeners.delete(l)) };

// The page as main.ts builds it with `engine=causal`: the control (button
// shown unless `showButton` is false) and a dispatcher whose page-change port
// is the control's own change.
function mount(page: string, showButton?: boolean, wired = true): void {
  record = createRecord({ store: createMemoryStore(), now: () => (clock += 1000), sessionId: "s-test" });
  record.setRung(page);
  card = createStatementCard(region, record);
  control = createPageChange({ record, card, region, host, frame, sim: SIM, setAddress: (p) => addresses.push(p), ...(showButton === undefined ? {} : { showButton }) });
  dispatcher = createDispatcher({ record, stream, context: wired ? { pageChange: pageChangePort(control) } : {} });
}

const dispatch = async (source: string, action: unknown = NEXT) => (await dispatcher.dispatch({ source, action }).accepted);
const since = (seq: number) => record.entries().filter((e) => e.seq > seq);
const lastSeq = () => record.entries().at(-1)!.seq;

// One completed run, then ST posed and answered Wonder (an `ideas` item on A2P3).
async function answerWonder(): Promise<EvidenceEntry> {
  card.pose(ST);
  q<HTMLButtonElement>("statement-wonder")!.click();
  for (const [k, v] of Object.entries({ if: "put the spark low", then: "the fire", will: "climb fast", because: "heat rises" })) {
    q<HTMLInputElement>(`statement-frame-${k}`)!.value = v;
  }
  q<HTMLButtonElement>("statement-save-prediction")!.click();
  await flush();
  return record.entries().at(-1)!;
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
  listeners = new Set();
});

describe("the vocabulary: nextPage", () => {
  it("is tier edit (not operate), has no parameter and no words; the default permissions are unchanged", () => {
    expect(ACTION_SPECS.nextPage).toEqual({ tier: "edit", words: false, params: {} });
    // edit: on for script and rules, off for model (DEFAULT_PERMISSIONS as it was).
    expect([DEFAULT_PERMISSIONS.script.edit, DEFAULT_PERMISSIONS.rules.edit, DEFAULT_PERMISSIONS.model.edit]).toEqual([true, true, false]);
    for (const s of ["script", "rules", "model"] as const) expect(DEFAULT_PERMISSIONS[s].operate).toBe(false);
  });

  it("cannot name a page: any parameter is rejected by the validator, with one action-rejected and no change", async () => {
    mount("a2p3");
    for (const bad of [{ type: "nextPage", page: "a2p5" }, { type: "nextPage", to: "a3p2" }]) {
      const before = lastSeq();
      const out = await dispatch("script", bad);
      expect(out.ok).toBe(false);
      expect(since(before)).toEqual([expect.objectContaining({ kind: "action-rejected", source: "script" })]);
    }
    expect(control.status()).toMatchObject({ page: "a2p3", changes: 0 });
  });
});

describe("the switch: nextbutton=0 hides the student's button", () => {
  it("reads the page's URL", () => {
    expect(NEXT_BUTTON_PARAM).toBe("nextbutton");
    expect(nextButtonShown("")).toBe(true);
    expect(nextButtonShown("?engine=causal")).toBe(true);
    expect(nextButtonShown("?engine=causal&nextbutton=1")).toBe(true);
    expect(nextButtonShown("?engine=causal&nextbutton=0")).toBe(false);
  });

  it("with the switch set the button is not in the page, and the change is still there", async () => {
    mount("a2p3", false);
    expect(document.querySelector('[data-testid^="page-change"]')).toBeNull();
    expect(host.children).toHaveLength(0);
    expect(control.status()).toMatchObject({ page: "a2p3", next: "a2p4", shown: false, enabled: true, blocked: null });
    startRun();
    await flush();
    endRun();
    await flush();
    expect(document.querySelector('[data-testid^="page-change"]')).toBeNull();
    expect((await dispatch("script")).ok).toBe(true);
    loaded();
    expect(document.querySelector('[data-testid^="page-change"]')).toBeNull();
    expect(control.status()).toMatchObject({ page: "a2p4", next: "a2p5", shown: false, changes: 1 });
  });
});

describe("nextPage through the dispatcher", () => {
  it("between runs, as source script: one action-dispatched, then one rung entry; the same change as the button; earlier ideas stay", async () => {
    mount("a2p3", false);
    startRun();
    endRun();
    const answer = await answerWonder();
    expect(answer).toMatchObject({ kind: "statement", response: "wonder", statementId: ST, rung: "a2p3" });
    const ideasBefore = learnerStateAcrossPages(record.entries()).ideas!;
    expect(ideasBefore[NODE]).toEqual({
      status: "observed",
      items: [{ seq: answer.seq, page: "a2p3", assistance: "prompted-content", kind: "response", polarity: "prediction", statementId: ST }],
    });

    const out = await dispatch("script");
    expect(out).toEqual({ ok: true, seq: answer.seq + 1 });
    expect(since(answer.seq)).toEqual([
      { seq: answer.seq + 1, at: expect.any(Number), rung: "a2p3", kind: "action-dispatched", source: "script", action: { type: "nextPage" } },
      { seq: answer.seq + 2, at: expect.any(Number), rung: "a2p4", kind: "rung", enteredRung: "a2p4" },
    ]);
    // The button's change: the frame gets A2P4's parameters, the address follows, the card is closed.
    expect(frame.getAttribute("src")).toBe(urlOf("a2p4"));
    expect(addresses).toEqual(["a2p4"]);
    expect(card.shown()).toBeNull();
    loaded();
    const click = record.appendStreamEvent({ name: "SparkButtonClicked", data: {}, at: clock })!;
    expect(click).toMatchObject({ seq: answer.seq + 3, rung: "a2p4" });
    const all = record.entries();
    for (let i = 1; i < all.length; i++) expect(all[i]!.seq).toBe(all[i - 1]!.seq + 1);
    const ideasAfter = learnerStateAcrossPages(all).ideas!;
    for (const [node, st] of Object.entries(ideasBefore)) expect(ideasAfter[node]).toEqual(st);
  });

  it("the button's press and the action make the same change (the same frame URL, address and rung entry)", async () => {
    mount("a2p3");
    q<HTMLButtonElement>("page-change-next")!.click();
    const byButton = { src: frame.getAttribute("src"), addresses: [...addresses], rung: record.entries().at(-1) };
    document.body.replaceChildren();
    region = document.createElement("div");
    host = document.createElement("div");
    frame = document.createElement("iframe");
    document.body.append(region, host, frame);
    addresses = [];
    mount("a2p3");
    await dispatch("rules");
    expect({ src: frame.getAttribute("src"), addresses, rung: record.entries().at(-1) }).toEqual({
      ...byButton,
      rung: { ...byButton.rung, seq: byButton.rung!.seq + 1, at: expect.any(Number) },
    });
  });

  it("as source rules, between runs: dispatched (rules may edit by default)", async () => {
    mount("a2p3");
    const before = lastSeq();
    expect((await dispatch("rules")).ok).toBe(true);
    expect(since(before).map((e) => e.kind)).toEqual(["action-dispatched", "rung"]);
    expect(since(before)[0]).toMatchObject({ source: "rules", action: { type: "nextPage" } });
  });

  it("is rejected with one action-rejected while a run is open (a pause keeps it open)", async () => {
    mount("a2p3");
    startRun();
    for (const step of ["open", "paused"]) {
      if (step === "paused") startRun();
      const before = lastSeq();
      const out = await dispatch("script");
      expect(out).toMatchObject({ ok: false, code: "refused", reason: PAGE_CHANGE_REFUSALS["run-open"] });
      expect(since(before)).toEqual([
        { seq: before + 1, at: expect.any(Number), rung: "a2p3", kind: "action-rejected", source: "script", action: { type: "nextPage" }, code: "refused", reason: PAGE_CHANGE_REFUSALS["run-open"] },
      ]);
    }
    endRun();
    expect((await dispatch("script")).ok).toBe(true);
  });

  // Plan 005, V8 (assessment A9; amendment 75): no `rung` entry inside a replay interval.
  it("is rejected with one action-rejected while the replay viewer is open (by the record's own replay entries); the button is disabled too", async () => {
    mount("a2p3");
    startRun();
    endRun();
    record.append({ kind: "replay", item: "run:x:1", op: "opened", tick: 0 });
    await flush();
    const before = lastSeq();
    expect(await dispatch("script")).toMatchObject({ ok: false, code: "refused", reason: PAGE_CHANGE_REFUSALS["replay-open"] });
    expect(since(before).map((e) => e.kind)).toEqual(["action-rejected"]);
    expect(q<HTMLButtonElement>("page-change-next")!.disabled).toBe(true);
    expect(control.status()).toMatchObject({ blocked: "replay-open", enabled: false });
    record.append({ kind: "replay", item: "run:x:1", op: "closed", tick: 0 });
    await flush();
    expect(q<HTMLButtonElement>("page-change-next")!.disabled).toBe(false);
    expect((await dispatch("script")).ok).toBe(true);
  });

  it("is rejected with one action-rejected while a statement card is unanswered, and while its picker (Wonder's frame) is open", async () => {
    mount("a2p3");
    startRun();
    endRun();
    card.pose(ST);
    await flush();
    let before = lastSeq();
    expect(await dispatch("script")).toMatchObject({ ok: false, code: "refused", reason: PAGE_CHANGE_REFUSALS["statement-open"] });
    expect(since(before).map((e) => e.kind)).toEqual(["action-rejected"]);
    // The picker open (Wonder chosen, its frame not saved): still refused.
    q<HTMLButtonElement>("statement-wonder")!.click();
    await flush();
    before = lastSeq();
    expect(await dispatch("script")).toMatchObject({ ok: false, reason: PAGE_CHANGE_REFUSALS["statement-open"] });
    expect(since(before).map((e) => e.kind)).toEqual(["action-rejected"]);
    // Answered: allowed.
    for (const [k, v] of Object.entries({ if: "a", then: "b", will: "c", because: "d" })) q<HTMLInputElement>(`statement-frame-${k}`)!.value = v;
    q<HTMLButtonElement>("statement-save-prediction")!.click();
    await flush();
    // A second answer begun (frame open again) refuses it again; Back releases it.
    q<HTMLButtonElement>("statement-wonder")!.click();
    await flush();
    before = lastSeq();
    expect(await dispatch("script")).toMatchObject({ ok: false, reason: PAGE_CHANGE_REFUSALS["statement-open"] });
    expect(since(before).map((e) => e.kind)).toEqual(["action-rejected"]);
    q<HTMLButtonElement>("statement-frame-back")!.click();
    await flush();
    before = lastSeq();
    expect((await dispatch("script")).ok).toBe(true);
    expect(since(before).map((e) => e.kind)).toEqual(["action-dispatched", "rung"]);
  });

  it("moves only to the next page in the order, A2P3 → A2P4 → A2P5, and is rejected on A2P5 (no next page)", async () => {
    mount("a2p3");
    expect((await dispatch("script")).ok).toBe(true);
    // While the next page loads: refused.
    const loading = lastSeq();
    expect(await dispatch("script")).toMatchObject({ ok: false, reason: PAGE_CHANGE_REFUSALS.loading });
    expect(since(loading).map((e) => e.kind)).toEqual(["action-rejected"]);
    loaded();
    expect((await dispatch("script")).ok).toBe(true);
    loaded();
    expect(frame.getAttribute("src")).toBe(urlOf("a2p5"));
    const before = lastSeq();
    expect(await dispatch("script")).toMatchObject({ ok: false, code: "refused", reason: PAGE_CHANGE_REFUSALS["no-next-page"] });
    expect(since(before)).toEqual([expect.objectContaining({ kind: "action-rejected", source: "script", action: { type: "nextPage" }, code: "refused" })]);
    expect(record.entries().filter((e) => e.kind === "rung").map((e) => (e.kind === "rung" ? e.enteredRung : null))).toEqual(["a2p3", "a2p4", "a2p5"]);
    expect(addresses).toEqual(["a2p4", "a2p5"]);
  });

  it("from source model (a recorded proposal's source) it is rejected not-permitted under the defaults: one action-rejected, no change", async () => {
    mount("a2p3");
    const before = lastSeq();
    expect(await dispatch("model")).toMatchObject({ ok: false, code: "not-permitted" });
    expect(since(before)).toEqual([
      expect.objectContaining({ kind: "action-rejected", source: "model", action: { type: "nextPage" }, code: "not-permitted", reason: "nextPage is in the edit tier, which is off for the model source" }),
    ]);
    expect(control.status()).toMatchObject({ page: "a2p3", changes: 0 });
    expect(frame.getAttribute("src")).toBeNull();
  });

  it("without the page change wired (no engine=causal), it is refused with a reason naming the port", async () => {
    mount("a2p3", true, false);
    const before = lastSeq();
    expect(await dispatch("script")).toMatchObject({ ok: false, code: "refused", reason: "the page change is not available (page change port not wired)" });
    expect(since(before).map((e) => e.kind)).toEqual(["action-rejected"]);
    expect(control.status().changes).toBe(0);
  });
});

describe("the recorded script next-page.hazbot (a recorded source; source script)", () => {
  const parsed = parseScript(SCRIPT);
  const run = () => {
    if (!parsed.ok) throw new Error("next-page.hazbot did not parse");
    return runScript(parsed.script, { dispatch: (r) => dispatcher.dispatch(r), stream, cancelOwner: (o) => dispatcher.cancelOwner(o) });
  };

  it("parses: wait for a run to end, then nextPage", () => {
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.script.steps.map((s) => (s.kind === "action" ? s.action : s.kind === "waitFor" ? { waitFor: s.predicate } : s.kind))).toEqual([{ waitFor: "sim.runEnded" }, { type: "nextPage" }]);
  });

  it("fires the change when a run ends, with the button suppressed: action-dispatched (source script), then the rung entry", async () => {
    mount("a2p3", false);
    const r = run();
    startRun();
    await flush();
    expect(control.status().changes).toBe(0);
    const ended = lastSeq() + 1;
    endRun();
    const result = await r.done;
    expect(result).toMatchObject({ completed: true, steps: 2 });
    expect(since(ended).map((e) => [e.kind, e.rung])).toEqual([
      ["action-dispatched", "a2p3"],
      ["rung", "a2p4"],
    ]);
    expect(since(ended)[0]).toMatchObject({ source: "script", action: { type: "nextPage" } });
    expect(document.querySelector('[data-testid^="page-change"]')).toBeNull();
  });

  it("is refused (one action-rejected) when the run ends with a statement card unanswered; the script still finishes", async () => {
    mount("a2p3", false);
    startRun();
    endRun();
    card.pose(ST);
    const r = run();
    startRun();
    const before = lastSeq();
    endRun();
    await r.done;
    expect(since(before).map((e) => e.kind)).toEqual(["student-event", "action-rejected"]);
    expect(since(before)[1]).toMatchObject({ source: "script", reason: PAGE_CHANGE_REFUSALS["statement-open"] });
    expect(control.status()).toMatchObject({ page: "a2p3", changes: 0 });
  });
});
