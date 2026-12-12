// @vitest-environment jsdom
// Plan 030 BR (docs/completion/030-BR.md): after the merge of main, Evolution Readiness runs on its real curriculum with
// a defaults profile. It has no intro rows (K18 absent), so `intro=1` on an evo page must be refused with a stated
// reason (`__hazbot.introRefused`), not ignored in silence. The same holds for wildfire and the Lab face. Flood, which has
// intro rows, is not refused by this check (its own refusals are features/engine.ts mountIntroPresenter's, tested in
// intro-sequence-walk.test.ts). With intro off nothing is set.
import { beforeEach, describe, expect, it } from "vitest";
import { curriculumFor } from "../curricula";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { erAdapter } from "../sims/evolution-readiness/adapter";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { labAdapter } from "../sims/lab/adapter";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { introCurriculumRefusal, mountSituations } from "./engine";

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const actions = () => ({ record: createRecord({ store: createMemoryStore(), now: () => 1, sessionId: "br" }), dispatcher: { dispatch: () => ({}) } }) as unknown as Pick<Actions, "record" | "dispatcher">;
const EVO_REFUSAL = 'intro=1 is refused: the curriculum "evolution-readiness-000" has no intro triads (K18); nothing of the intro sequence or the arc is mounted';

// Plan 030 EP (named edits; the owner's round-4 BR4-E-mechanism = port): Evolution Readiness now has intro rows (IE-1 to
// IE-3), so it is no longer refused for having none; wildfire and the Lab face still are.
describe("intro=1 on a curriculum with no intro rows is refused, stated", () => {
  it("introCurriculumRefusal: the Lab face refused by name; flood, (EP) evo and (WP) wildfire not; intro off: null", () => {
    expect(introCurriculumRefusal(curriculumFor(erAdapter), "?intro=1")).toBeNull();
    expect(EVO_REFUSAL).toMatch(/has no intro triads/);
    // Plan 030 WP (named edit; was refused "has no intro triads (K18)"): wildfire holds IW-6.
    expect(introCurriculumRefusal(curriculumFor(wildfireAdapter), "?intro=1")).toBeNull();
    expect(introCurriculumRefusal(curriculumFor(labAdapter), "?intro=1")).toMatch(/^intro=1 is refused: the curriculum "[^"]+" has no intro triads \(K18\)/);
    expect(introCurriculumRefusal(curriculumFor(floodAdapter), "?intro=1")).toBeNull();
    expect(introCurriculumRefusal(curriculumFor(erAdapter), "?page=a1p3")).toBeNull();
    expect(introCurriculumRefusal(curriculumFor(erAdapter), "?intro=0")).toBeNull();
  });

  it("on an evo page with evo's switches and intro=1, no \"no intro triads\" refusal (EP); without intro=1, nothing about intro", () => {
    const search = "?sim=evolution-readiness&page=a1p3&claims=1&statements=1&situations=1&triads=1&family=1&notebook=1";
    const on = { sim: erAdapter as never, surface: createSurface(app), debug: {} as Record<string, unknown> };
    mountSituations(on as never, actions(), "a1p3", `${search}&intro=1`, null);
    expect(on.debug.introRefused).not.toBe(EVO_REFUSAL);
    expect(on.debug.intro).toBeUndefined();
    expect(on.debug.arc).toBeUndefined();
    const off = { sim: erAdapter as never, surface: createSurface(app), debug: {} as Record<string, unknown> };
    mountSituations(off as never, actions(), "a1p3", search, null);
    expect(off.debug.introRefused).toBeUndefined();
  });
});
