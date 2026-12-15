// @vitest-environment jsdom
// Plan 031 iteration 3, I3-N9 (docs/completion/031-N.md "Iteration 3"): the first-time flow's anchors (unit F rings them)
// are registered with intro=1 and resolve, through the real mounts, to the controls they name.
import { FLOOD_STATEMENTS, type SavedEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord } from "../evidence/record";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { createMemoryStore } from "../evidence/store";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { SIMS } from "../sims/index";
import { createSurface } from "../surface";
import { mountFloodWords } from "./flood-words";
import { FLOW_ANCHOR_NAMES, FLOW_PAGE_ANCHORS, isPageAnchor, onOurPage, withPageTargets } from "./page-anchors";

const ON = "?sim=flooding-model&page=a2p1&facts=1&notebook=1&question=1";
const at = (name: string): Element | null => document.querySelector((FLOW_PAGE_ANCHORS[name] as { selector: string }).selector);

describe("I3-N9: the flow's anchors", () => {
  it("the eight names, page anchors on our page, in the vocabulary with intro=1 only", () => {
    expect([...FLOW_ANCHOR_NAMES]).toEqual(["claim:attach-open", "claim:runs-box", "claim:run-choose", "claim:attach", "claim:post", "claim:posted-pill", "runs:save", "storyboard:open"]);
    for (const n of FLOW_ANCHOR_NAMES) expect([isPageAnchor(n), onOurPage(n)], n).toEqual([true, true]);
    const vocab = SIMS["flooding-model"]!.vocabulary;
    const withIntro = withPageTargets(undefined, vocab as never, "?intro=1", document, false, true).targets!;
    for (const n of FLOW_ANCHOR_NAMES) expect(Object.hasOwn(withIntro.vocabulary.anchors, n), n).toBe(true);
    expect(withPageTargets(undefined, vocab, "", document).targets).toBeUndefined();
  });
  it("on a pinned claim: Attach saved runs, the runs list, the checked run's choose… pulldown, Attach, Post My Claim; the posted pill", () => {
    const app = document.createElement("div");
    document.body.append(app);
    let t = 50_000;
    const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "anch", runLifecycle: floodRunLifecycle });
    r.setRung("a2p1");
    const start = r.appendStreamEvent({ name: "SimulationStarted", data: {}, at: 0 })!;
    r.appendStreamEvent({ name: "SimulationEnded", data: { reason: "ByItself" }, at: 0 });
    r.appendStreamEvent({ name: "SimulationRestarted", data: {}, at: 0 });
    const id = itemOf(r.entries(), start.seq, null)!;
    const saved = r.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY } as never) as SavedEntry;
    const words = mountFloodWords({ sim: SIMS["flooding-model"] as never, surface: createSurface(app), debug: {} as never }, r, "a2p1", ON)!;
    const band = document.createElement("section");
    const slot = document.createElement("div");
    slot.dataset.testid = "cq-attached";
    band.append(slot);
    document.body.append(band);
    words.cards!.bindQuestion(band);
    (document.querySelector('[data-testid="flood-words-text"]') as HTMLTextAreaElement).value = "Rain floods.";
    (document.querySelector('[data-testid="flood-words-save"]') as HTMLButtonElement).click();
    expect(at("claim:attach-open")).toBe(document.querySelector('[data-testid="claim-1-attach-open"]'));
    (at("claim:attach-open") as HTMLButtonElement).click();
    // Plan 031 unit H (H2, named edit): the runs box is the chooser's run pulldown (was: the picker's list of runs).
    expect(at("claim:runs-box")).toBe(document.querySelector('[data-testid="claim-1-picker-run"]'));
    expect(at("claim:run-choose")).toBeNull();
    const box = document.querySelector<HTMLSelectElement>(`[data-testid="claim-1-picker-run"]`)!;
    // Plan 031 unit H (H2, named edit): the run pulldown of the pulldown-add chooser (was: the run's checkbox).
    box.value = saved.item;
    box.dispatchEvent(new Event("change"));
    expect(at("claim:run-choose")).toBe(document.querySelector(`[data-testid="claim-1-picker-stance"]`));
    expect(at("claim:attach")).toBe(document.querySelector('[data-testid="claim-1-picker-attach"]'));
    const stance = at("claim:run-choose") as HTMLSelectElement;
    stance.value = "supports";
    stance.dispatchEvent(new Event("change"));
    (at("claim:attach") as HTMLButtonElement).click();
    expect(at("claim:post")).toBe(document.querySelector('[data-testid="claim-make"]'));
    (at("claim:post") as HTMLButtonElement).click();
    expect(at("claim:posted-pill")).toBe(slot.querySelector('[data-testid="cq-claim"]'));
    void FLOOD_STATEMENTS;
  });
});
