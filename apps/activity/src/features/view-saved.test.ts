// @vitest-environment jsdom
// Plan 029, "Owner's answers (2026-12-11, verbatim)": "You can give those messages the same treatment, yes." Unit NB3
// (docs/completion/029-NB3.md, part 2): DU4's VIEW-saved (docs/completion/029-DU4.md) for three more places. While a
// demo user is only viewed, main.ts passes `savedWord` ("Not saved: you are viewing", users/words.ts
// W-DU4-view-not-saved); without it each place is exactly as before. The shelf's case is in saved-runs.test.ts.
//  - the statement card's note after an answer: "Not saved: you are viewing. You can answer again." (from two approved
//    pieces) in place of "Saved. You can answer again."; after a "Why?" reply, "Not saved: you are viewing" in place
//    of "Saved.";
//  - Prove me wrong's message after Save: "Not saved: you are viewing" in place of "Saved.".
import { type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { createMemoryStore } from "../evidence/store";
import { SIMS } from "../sims";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { USER_WORDS } from "../users/words";
import { mountFloodStatement } from "./flood-statement";
import { mountProve } from "./prove";
import { ANSWER_AGAIN, viewingNote } from "./statement";
import { STATEMENT_CARD_WORDS } from "./statement-words";

const VIEWING = USER_WORDS["W-DU4-view-not-saved"];
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = (): StreamEvent =>
  ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });

let t = 1_000;
let app: HTMLElement;
beforeEach(() => {
  document.head.querySelectorAll("style").forEach((s) => s.remove());
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const newRecord = (): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "nb3-test", runLifecycle: floodRunLifecycle });
  r.setRung("a2p1");
  for (const e of [started(), ended, ev("SimulationRestarted")]) r.appendStreamEvent(e);
  return r;
};
const q = <E extends HTMLElement>(id: string) => app.querySelector<E>(`[data-testid="${id}"]`);
const click = (id: string) => q<HTMLButtonElement>(id)!.click();

function statementCard(search: string, viewing?: { savedWord: string }) {
  const r = newRecord();
  const ctx = { sim: { key: "flooding-model" } as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never };
  const fs = mountFloodStatement(ctx, r, "a2p1", `?sim=flooding-model&page=a2p1&statements=1&opening=beside${search}`, undefined, undefined, undefined, viewing)!;
  fs.pose("ST-F-008");
  click("statement-agree");
  q<HTMLSelectElement>("statement-run")!.value = "1";
  click("statement-use-run");
  return { r, status: () => q("statement-status")!.textContent };
}

describe("the words", () => {
  it("the note while viewing is built from two approved pieces", () => {
    expect(STATEMENT_CARD_WORDS.saved).toBe("Saved. You can answer again.");
    expect(ANSWER_AGAIN).toBe("You can answer again.");
    expect(VIEWING).toBe("Not saved: you are viewing");
    expect(viewingNote(VIEWING)).toBe("Not saved: you are viewing. You can answer again.");
  });
});

describe("the statement card's note", () => {
  it("after an answer: as before without the option; the viewing note with it", () => {
    expect(statementCard("").status()).toBe("Saved. You can answer again.");
    document.body.replaceChildren((app = document.createElement("div")));
    expect(statementCard("", { savedWord: VIEWING }).status()).toBe("Not saved: you are viewing. You can answer again.");
  });

  it("after a Why? reply (ask=1): \"Saved.\" without the option; the viewing word with it", () => {
    const live = statementCard("&ask=1");
    expect(live.status()).toBe("Saved. You can answer again.");
    q<HTMLTextAreaElement>("statement-why-text")!.value = "invented";
    click("statement-why-save");
    expect(live.status()).toBe("Saved.");

    document.body.replaceChildren((app = document.createElement("div")));
    const view = statementCard("&ask=1", { savedWord: VIEWING });
    expect(view.status()).toBe("Not saved: you are viewing. You can answer again.");
    q<HTMLTextAreaElement>("statement-why-text")!.value = "invented";
    click("statement-why-save");
    expect(view.status()).toBe("Not saved: you are viewing");
  });

  it("the option changes the note's words only: the rest of the card's DOM is identical", () => {
    statementCard("&ask=1");
    const live = app.innerHTML;
    document.body.replaceChildren((app = document.createElement("div")));
    statementCard("&ask=1", { savedWord: VIEWING });
    expect(app.innerHTML.replace("Not saved: you are viewing. You can answer again.", "Saved. You can answer again.")).toBe(live);
  });
});

describe("Prove me wrong's message", () => {
  const ON = "?sim=flooding-model&page=a2p1&statements=1&prove=1";
  function saveOnce(savedWord?: string): string {
    const r = newRecord();
    const start = r.entries().find((e) => e.kind === "student-event" && (e as { name?: string }).name === "SimulationStarted") as EvidenceEntry;
    const id = itemOf(r.entries(), start.seq, null)!;
    r.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY });
    const card = mountProve({ sim: SIMS["flooding-model"] as never, debug: {} as never }, r, "a2p1", ON, {
      root: app,
      setTimer: () => 0,
      clearTimer: () => {},
      ...(savedWord !== undefined ? { savedWord } : {}),
    })!;
    card.present("ST-F-005", "R-prove:20:ST-F-005");
    click("prove-attach-open");
    q<HTMLInputElement>("prove-picker-check")!.click();
    click("prove-picker-attach");
    q<HTMLTextAreaElement>("prove-reason")!.value = "a reason";
    click("prove-save");
    return q("prove-saved")!.textContent!;
  }
  it("\"Saved.\" without the option; the viewing word with it", () => {
    expect(saveOnce()).toBe("Saved.");
    document.body.replaceChildren((app = document.createElement("div")));
    expect(saveOnce(VIEWING)).toBe("Not saved: you are viewing");
  });
});
