// @vitest-environment jsdom
// @vitest-environment-options {"url": "http://localhost/?sim=evolution-readiness&page=a10p1&drafts=1"}
// Plan 028, unit FX, fix 2 (b) (the owner's D-fix-open-page = both, 2026-12-10; docs/completion/028-FX.md): the guard in
// features/flood-words.ts. A curriculum whose question words have no W-CQ-bring-here row gets no "Bring here" control
// on its open pages, and the words box and claim cards still mount (was: "scaffoldWords: no wording row
// W-CQ-bring-here" thrown, so main.ts mounted nothing after the words box). Evo's own words are replaced here by a copy
// without the row (the state before fix 2 (a)); the row-present case is evo-bring-here.test.ts.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@hazbot/contracts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@hazbot/contracts")>();
  return { ...actual, EVO_QUESTION_WORDS: actual.EVO_QUESTION_WORDS.filter((r) => r.id !== "W-CQ-bring-here") };
});

import { EVO_QUESTION_WORDS } from "@hazbot/contracts";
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
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => ++t, sessionId: "fx-guard", runLifecycle: erRunLifecycle });
  r.setRung("a1p1");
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

describe("plan 028 FX fix 2 (b): a missing W-CQ-bring-here row hides the control", () => {
  it("the mocked table has no such row (the state BR measured)", () => {
    expect(EVO_QUESTION_WORDS.some((r) => r.id === "W-CQ-bring-here")).toBe(false);
  });

  for (const page of ["a10p1", "a10p2"]) {
    it(`${page}: no throw; the box and the past card mount; no Bring here`, () => {
      const r = withPast(page);
      const w = mountFloodWords({ sim: SIMS["evolution-readiness"] as never, surface: createSurface(app), debug: {} as any }, r, page, on(page));
      expect(w).not.toBeNull();
      expect(w!.cards).not.toBeNull();
      expect(app.querySelector('[data-testid="flood-words"]')).not.toBeNull();
      expect(app.querySelector('[data-testid="claim-past-card"][data-claim="claim-1"]')).not.toBeNull();
      expect(app.querySelector('[data-testid="claim-bring-here"]')).toBeNull();
    });
  }
});
