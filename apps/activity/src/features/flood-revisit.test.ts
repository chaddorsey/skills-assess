// @vitest-environment jsdom
// Plan 018, unit I4 (docs/completion/018-I4.md): bringing a claim back beside a later run on the flood card, behind
// `revisit=1`. Against a real record (unit F2's live record, sims/flooding-model/seen-enough.testkit.ts) and a real
// DOM, as flood-ask.test.ts does: the switch; when a revisit may be posed (the page's posing rules with D8's strict
// reading, and the basis in claims/stances.ts); the W3 lines only through scaffoldWords (TD5), so without
// `drafts=1` the card is exactly a plain posing's; the reply a new stance linked to the earlier one, then "Why?".
import { type EvidenceEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { HEAVY_LONG, HEAVY_MEDIUM, LiveRecord, curveSeries } from "../sims/flooding-model/seen-enough.testkit";
import { createSurface } from "../surface";
import { floodPausedPastPeak, floodPoseProblem, floodRevisitOn, floodRevisitProblem, mountFloodStatement } from "./flood-statement";

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});

const ANSWER = { assistance: "prompted-content", supportSeq: null } as const;
const W42 = "After the rain stops, the water already on the land takes time to drain away, so the flood goes on for a while.";

// a2p1: ST-F-042 posed (3) and agreed "I haven't seen it yet" (4), as the card records it; then run 1, Heavy and
// Medium, to its natural end (start 5, end 6, series 7: ST-F-042's seen-enough moment, condition C).
function setup(withRun = true): LiveRecord {
  const r = new LiveRecord("a2p1", "i4-test");
  const posed = r.record.append({ kind: "statement", statementId: "ST-F-042", presenter: "activity", words: W42, response: null, supportSeq: null } as never).seq;
  r.record.append({ kind: "statement", statementId: "ST-F-042", posedSeq: posed, response: "agree", evidence: [], noEvidence: "not-seen-yet", prediction: null, ...ANSWER } as never);
  if (withRun) r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337));
  return r;
}

function mount(r: LiveRecord, search: string, host: HTMLElement = app) {
  const ctx = { sim: { key: "flooding-model" } as never, surface: createSurface(host), debug: {} as Record<string, unknown> };
  const fs = mountFloodStatement(ctx as never, r.record, "a2p1", `?sim=flooding-model&page=a2p1&statements=1${search}`)!;
  const q = <E extends HTMLElement>(id: string) => host.querySelector<E>(`[data-testid="${id}"]`);
  const click = (id: string) => q<HTMLButtonElement>(id)!.click();
  return { fs, q, click, debug: ctx.debug as Record<string, any> };
}

describe("the switch", () => {
  it("revisit=1 only", () => {
    expect(floodRevisitOn("")).toBe(false);
    expect(floodRevisitOn("?revisit=true")).toBe(false);
    expect(floodRevisitOn("?statements=1&revisit=1")).toBe(true);
  });

  it("without revisit=1 nothing of it exists: no method, no handle key", () => {
    const m = mount(setup(), "&ask=1&drafts=1");
    expect(m.fs.revisit).toBeUndefined();
    expect(m.fs.revisitWhyNot).toBeUndefined();
    expect(Object.keys(m.debug.statement)).toEqual(["pose", "whyNot", "card", "ideas", "runs"]);
  });

  it("with it, the handle gains revisit, revisitWhyNot and revisits", () => {
    const m = mount(setup(), "&revisit=1");
    expect(Object.keys(m.debug.statement)).toEqual(["pose", "whyNot", "card", "ideas", "runs", "revisit", "revisitWhyNot", "revisits"]);
  });
});

describe("when a claim may be brought back", () => {
  const rules = { beforeFirstRun: true };

  it("posed only with an earlier stance, a later moment on this page, and that moment's run named", () => {
    expect(floodRevisitProblem(setup(false).entries(), "ST-F-042", 5, "a2p1", rules)).toBe("no run on a2p1 has met ST-F-042's seen-enough moment since the latest stance on it");
    const e = setup().entries();
    expect(floodRevisitProblem(e, "ST-F-042", 5, "a2p1", rules)).toBeNull();
    expect(floodRevisitProblem(e, "ST-F-042", 3, "a2p1", rules)).toBe("the run that last met ST-F-042's seen-enough moment started at seq 5, not 3");
    // ST-F-005 is a statement of a2p1 with no stance in the record.
    expect(floodRevisitProblem(e, "ST-F-005", 5, "a2p1", rules)).toBe("there is no earlier stance on ST-F-005");
    // The page's own rules come first.
    expect(floodRevisitProblem(e, "ST-F-001", 5, "a2p1", rules)).toBe("ST-F-001 is not a statement of this page (a2p1)");
    expect(floodRevisitProblem(e, "nope", 5, "a2p1", rules)).toBe("nope is not an approved flood statement");
  });

  it("D8, strict: a running run holds it; a pause before the peak holds it; a pause past the peak does not, for a revisit only", () => {
    const running = setup();
    running.restart().start({ storm: 3 });
    expect(floodRevisitProblem(running.entries(), "ST-F-042", 5, "a2p1", rules)).toBe("a run is in progress");

    const early = setup();
    early.restart().start({ storm: 3 }).pause(70, curveSeries(HEAVY_LONG, 337));
    expect(floodPausedPastPeak(early.entries())).toBe(false);
    expect(floodRevisitProblem(early.entries(), "ST-F-042", 5, "a2p1", rules)).toBe("a run is in progress");

    const past = setup();
    past.restart().start({ storm: 3 });
    const openSeq = past.entries().at(-1)!.seq;
    past.pause(110, curveSeries(HEAVY_LONG, 337));
    expect(floodPausedPastPeak(past.entries())).toBe(true);
    // The pause met ST-F-042's moment too, so the newest run is the open one.
    expect(floodRevisitProblem(past.entries(), "ST-F-042", openSeq, "a2p1", rules)).toBeNull();
    // A plain posing keeps the page's old rule (D8's change is not made for it here).
    expect(floodPoseProblem(past.entries(), "ST-F-042", "a2p1", rules)).toBe("a run is in progress");

    // Resumed after that pause: running again, held again.
    past.resume();
    expect(floodPausedPastPeak(past.entries())).toBe(false);
    expect(floodRevisitProblem(past.entries(), "ST-F-042", openSeq, "a2p1", rules)).toBe("a run is in progress");
  });
});

describe("with drafts=1 (the owner's review and tests)", () => {
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the W3 rows are approved (W3-earlier with choice b), so the lines are not marked (was: "(W3, marked)",
  // "Earlier you chose: Agree [draft]", data-wording "draft", "... levees at start 0 [draft]", "What do you think now? [draft]").
  it("the card shows the earlier stance beside the new run (W3, approved, unmarked), then the answer, the evidence request and Why?", () => {
    const r = setup();
    const m = mount(r, "&ask=1&revisit=1&drafts=1");
    const posed = m.fs.revisit!("ST-F-042", 5);
    expect(posed).toEqual({ statementId: "ST-F-042", posedSeq: 8 });
    expect(m.q("statement-revisit-earlier")!.textContent).toBe("You said this earlier: Agree");
    expect(m.q("statement-revisit-earlier")!.dataset.wording).toBeUndefined();
    // The earlier answer cited no run: no "Your evidence then" line.
    expect(m.q("statement-revisit-earlier-run")).toBeNull();
    expect(m.q("statement-revisit-new-run")!.textContent).toBe(
      "A newer run: Run 1: rain heavy, storm 2 days, starting water level medium, time period past, levees at start 0",
    );
    expect(m.q("statement-revisit-question")!.textContent).toBe("What do you think now?");
    // Order on the card: earlier stance, statement, new run, question, buttons.
    const order = [...m.q("statement-card")!.children].map((c) => (c as HTMLElement).dataset.testid ?? c.className);
    expect(order.slice(0, 5)).toEqual(["statement-revisit-earlier", "statement-card-text", "statement-revisit-new-run", "statement-revisit-question", "statement-card-responses"]);

    // The reply: Disagree citing run 1, then a Why? reply.
    m.click("statement-disagree");
    expect(m.q("statement-revisit-question")!.hidden).toBe(true);
    m.q<HTMLSelectElement>("statement-run")!.value = "1";
    m.click("statement-use-run");
    m.q<HTMLTextAreaElement>("statement-why-text")!.value = "invented";
    m.click("statement-why-save");
    const tail = r.entries().slice(-3) as EvidenceEntry[];
    expect(tail.map((e) => [e.seq, e.kind])).toEqual([
      [8, "statement"],
      [9, "statement"],
      [10, "rationale"],
    ]);
    expect(tail[0]).toMatchObject({ statementId: "ST-F-042", presenter: "activity", words: W42, response: null, supportSeq: null });
    expect(tail[1]).toMatchObject({ statementId: "ST-F-042", posedSeq: 8, response: "disagree", evidence: [{ kind: "run", run: 1 }], assistance: "prompted-content", supportSeq: null });
    expect(tail[2]).toMatchObject({ stanceSeq: 9, question: "Why?", text: "invented", assistance: "prompted-neutral", supportSeq: null });
    // The literal linked pair, on the debug handle.
    expect(m.debug.statement.revisits()).toEqual([
      { claim: "ST-F-042", earlierSeq: 4, seq: 9, posedSeq: 8, startedSeq: 5, run: 1, momentSeq: 6, condition: "C", how: "natural end" },
    ]);
    // Nothing is said back about the reply.
    expect(app.textContent).not.toContain("invented");
    // A second revisit now has no basis: the latest stance (9) has no moment after it.
    expect(m.fs.revisit!("ST-F-042", 5)).toBeNull();
    expect(m.fs.revisitWhyNot!("ST-F-042", 5)).toBe("no run on a2p1 has met ST-F-042's seen-enough moment since the latest stance on it");
  });

  it("an earlier answer that cited runs: one W3-earlier-run line per run; a run with no number gets no new-run line", () => {
    const r = new LiveRecord("a2p1", "i4-cited");
    r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337)).restart();
    const posed = r.record.append({ kind: "statement", statementId: "ST-F-042", presenter: "activity", words: W42, response: null, supportSeq: null } as never).seq;
    r.record.append({ kind: "statement", statementId: "ST-F-042", posedSeq: posed, response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null, ...ANSWER } as never);
    r.start({ storm: 3 });
    const openSeq = r.entries().at(-1)!.seq;
    r.pause(110, curveSeries(HEAVY_LONG, 337));
    const m = mount(r, "&revisit=1&drafts=1");
    expect(m.fs.revisit!("ST-F-042", openSeq)).not.toBeNull();
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): approved, unmarked (was "Your evidence then: Run 1 [draft]").
    expect([...app.querySelectorAll('[data-testid="statement-revisit-earlier-run"]')].map((n) => n.textContent)).toEqual(["Your evidence then: Run 1"]);
    expect(m.q("statement-revisit-new-run")).toBeNull();
    expect(m.q("statement-revisit-question")).not.toBeNull();
  });
});

// Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the W3 rows are approved, so the brought-back card shows its W3 lines without
// drafts=1, unmarked; without them it is exactly a plain posing's card (was: "every W3 row still a draft", the whole
// card exactly a plain posing's card).
describe("without drafts=1 (the W3 rows approved)", () => {
  it("the brought-back card is a plain posing's card plus its W3 lines, unmarked; the posing entry is the same; nothing marked", () => {
    const a = setup();
    const ma = mount(a, "&ask=1&revisit=1");
    ma.fs.revisit!("ST-F-042", 5);
    const other = document.createElement("div");
    document.body.append(other);
    const b = setup();
    const mb = mount(b, "&ask=1", other);
    mb.fs.pose("ST-F-042");
    expect(ma.q("statement-revisit-earlier")!.textContent).toBe("You said this earlier: Agree");
    const withoutW3 = ma.q("statement-card")!.cloneNode(true) as HTMLElement;
    for (const n of withoutW3.querySelectorAll('[data-testid^="statement-revisit-"]')) n.remove();
    expect(withoutW3.outerHTML).toBe(mb.q("statement-card")!.outerHTML);
    expect(app.querySelector("[data-wording]")).toBeNull();
    const strip = (e: EvidenceEntry) => ({ ...e, at: 0 });
    expect(a.entries().map(strip)).toEqual(b.entries().map(strip));
  });
});
