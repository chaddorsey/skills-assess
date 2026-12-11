// @vitest-environment jsdom
// @vitest-environment-options {"url": "http://localhost/?sim=evolution-readiness&page=a10p5&drafts=1"}
// Plan 028, unit FX, fix 2 (the owner's D-fix-open-page = both, 2026-12-10; docs/completion/028-FX.md): on Evolution
// Readiness's open pages a10p5 and a10p8 with notebook=1, the words box's mount threw "scaffoldWords: no wording row
// W-CQ-bring-here" (features/flood-words.ts → features/scaffold-words.ts), and nothing mounted after it
// (docs/completion/028-BR.md). (a) evo's question words now carry the row, a draft with flood's words; (b) the guard in
// flood-words.ts hides the control when a curriculum has no such row (evo-bring-here-guard.test.ts).
// The page address is set before the curricula load: evo's questions member is present only with drafts=1 in the
// address at load (curricula/evolution-readiness/index.ts ER_QUESTIONS_SHOWN).
import { EVO_QUESTION_WORDS, FLOOD_QUESTION_WORDS } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { planNewClaim } from "../evidence/claims";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { erRunLifecycle } from "../sims/evolution-readiness/run-lifecycle";
import { SIMS } from "../sims/index";
import { createSurface } from "../surface";
import { mountFloodWords } from "./flood-words";

const PAST = "The plant in the brightest box grows the most flowers.";
const on = (page: string) => `?sim=evolution-readiness&page=${page}&drafts=1&question=1&claims=1&facts=1&notebook=1&attach=1`;

let t = 1_796_900_000_000;
const withPast = (page: string): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => ++t, sessionId: "fx-bring", runLifecycle: erRunLifecycle });
  r.setRung("a1p3");
  r.append(planNewClaim(r.entries(), { text: PAST, evidence: [] })!);
  r.setRung(page);
  return r;
};

let app: HTMLElement;
beforeEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const mount = (r: EvidenceRecord, page: string) => mountFloodWords({ sim: SIMS["evolution-readiness"] as never, surface: createSurface(app), debug: {} as any }, r, page, on(page));

describe("plan 028 FX fix 2: Bring here on Evolution Readiness's open pages", () => {
  // Plan 028, unit AP2 (named edit; was "..., a draft", status "draft"): the owner approved it in round 2 (section "Two
  // small words"), so it is flood's row as it is.
  it("evo's question words carry W-CQ-bring-here: flood's words, approved", () => {
    const flood = FLOOD_QUESTION_WORDS.find((x) => x.id === "W-CQ-bring-here")!;
    const evo = EVO_QUESTION_WORDS.find((x) => x.id === "W-CQ-bring-here");
    expect(evo).toEqual({ ...flood, status: "approved" });
    expect(evo!.text).toBe("Bring here");
  });

  // Plan 028, unit SQ (docs/completion/028-SQ.md; was ["a10p5", "a10p8"]): a10p5 carries activity 10's fixed question
  // since SQ, so Bring here (an open page's control) is checked on the two open pages a10p8 and a10p9.
  // Plan 028, unit AP (named edit; was ["a10p8", "a10p9"]): a10p8 carries CQ-E-a10 since AP; the one open page is a10p9.
  for (const page of ["a10p9"]) {
    // Plan 028, unit AP2 (named edit; was "Bring here [draft]"): the row is approved, so the button is unmarked.
    it(`${page} with notebook=1: the mount does not throw; a past claim offers "Bring here" and the press brings it`, () => {
      const r = withPast(page);
      const w = mount(r, page);
      expect(w).not.toBeNull();
      const button = app.querySelector<HTMLButtonElement>('[data-testid="claim-past-card"][data-claim="claim-1"] [data-testid="claim-bring-here"]');
      expect(button).not.toBeNull();
      expect(button!.textContent).toBe("Bring here");
      const n = r.entries().length;
      button!.click();
      expect(r.entries().slice(n)).toEqual([expect.objectContaining({ kind: "thinking", rung: page, claim: "claim-2", form: "think", from: "claim-1", text: PAST, evidence: [] })]);
    });
  }
});
