// @vitest-environment jsdom
// Plan 016, unit L5 (section 6b.3): the Lab face's claims content (K2 to K4), all PROPOSED (OL13).
//  - K2: flood's approved rows for the claims the Lab reveals, their words, node and responses byte-equal to flood's
//    (the same strings), pages remapped to the Lab pages the Lab reveal entry offers in full; flood's sign wordings by
//    reference.
//  - K4: every Lab read names an anchor or a region of packages/contracts/src/sims/lab.ts (done-when). The "lab-fold"
//    reading over a Lab record is ../claims/lab-fold.test.ts (node: the a2p5 capture is read from a file path).
//  - drafts: the three members are marked proposed, and the statement card, the triad poser, the chooser and an
//    affordance tour on a Lab page are refused without drafts=1 (nothing PROPOSED shown without it).
//    Plan 016, unit L5m (the owner's approval of 2026-12-07): statements and claims are approved and leave `drafts`
//    (the statement card mounts without drafts=1); triads (open flood page only), the claims fields affordances,
//    claimAffordances and ruleMoves, and the ladder and situations members stay proposed.
import {
  LAB_AFFORDANCES,
  LAB_CLAIM_AFFORDANCES,
  FLOOD_SIGN_WORDINGS,
  FLOOD_STATEMENTS,
  FLOOD_TRIADS,
  LAB_ANCHORS,
  LAB_CLAIM_MAP,
  LAB_CLAIM_PATHS,
  LAB_REGION_NAMES,
  LAB_TRIADS,
  type StreamEvent,
} from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";
import { labAdapter } from "../sims/lab/adapter";
import { createSurface } from "../surface";
import { readingFlags } from "../claims/curriculum";
import { mountFloodStatement } from "../features/flood-statement";
import { draftMembersRefusal } from "../features/scaffold-words";
import { labFace, LAB_STATEMENTS } from "./geo-flood-678/lab";
import { curriculumOfClaimsSim } from "./registry";

const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
function labRecord(page: string): EvidenceRecord {
  let t = 1796700000000;
  const r = createRecord({ store: createMemoryStore([], "lab"), now: () => ++t, sessionId: "lab-face-test", runLifecycle: labRunLifecycle });
  r.setRung(page);
  return r;
}

describe("the Lab face's claims content (plan 016, unit L5)", () => {
  it("K2: ST-F-010, ST-F-034, ST-F-035 in flood's order, flood's words byte-equal, pages remapped to the Lab's", () => {
    // Unit G4 (owner, 2026-12-08, P1 (a) and P3 (b); docs/completion/019-G4.md; was ["ST-F-010", "ST-F-034", "ST-F-035"]): + ST-F-044 on a2p5.
    // Unit G4 (owner, 2026-12-08, P2 (a); docs/completion/019-G4.md; was ["ST-F-010", "ST-F-034", "ST-F-035", "ST-F-044"]): + ST-F-043 on a2p5, in flood's order.
    expect(labFace.statements!.ids).toEqual(["ST-F-010", "ST-F-034", "ST-F-035", "ST-F-043", "ST-F-044"]);
    expect(labFace.statements!.table).toBe(LAB_STATEMENTS);
    for (const s of LAB_STATEMENTS) {
      const f = FLOOD_STATEMENTS.find((x) => x.id === s.id)!;
      expect(s.words).toBe(f.words);
      expect(Buffer.from(s.words, "utf8").equals(Buffer.from(f.words, "utf8"))).toBe(true);
      expect({ ...s, pages: f.pages }).toEqual(f);
    }
    // Unit G4 (owner, 2026-12-08, P1 (a) and P3 (b); docs/completion/019-G4.md; was without ST-F-044).
    expect(Object.fromEntries(LAB_STATEMENTS.map((s) => [s.id, s.pages]))).toEqual({ "ST-F-010": ["a2p5"], "ST-F-034": ["a2p5"], "ST-F-035": ["a3p2"], "ST-F-043": ["a2p5"], "ST-F-044": ["a2p5"] }); // Unit G4 (owner, 2026-12-08, P2 (a); docs/completion/019-G4.md; was without ST-F-043).
    expect(labFace.statements!.signWordings).toBe(FLOOD_SIGN_WORDINGS);
  });

  it("K3, K4: the generated Lab tables, the lab-fold set, and the member marked proposed", () => {
    expect(labFace.triads).toBe(LAB_TRIADS);
    expect(LAB_TRIADS.map((t) => t.id)).toEqual(["TR-F-L1", "TR-F-L2"]);
    for (const t of LAB_TRIADS) expect(FLOOD_TRIADS.some((f) => f.id === t.id)).toBe(false);
    expect(labFace.claims!.map).toBe(LAB_CLAIM_MAP);
    expect(labFace.claims!.paths).toBe(LAB_CLAIM_PATHS);
    expect(labFace.claims!.reading).toBe("lab-fold");
    // Plan 016, unit L7 (named by the orchestrator after L7's bail-out, 2026-12-07): L7 fills the lists L5 left empty
    // (was: toEqual([[], []])).
    expect(labFace.claims!.affordances).toBe(LAB_AFFORDANCES);
    expect(labFace.claims!.claimAffordances).toBe(LAB_CLAIM_AFFORDANCES);
    // Plan 016, unit L5m (owner approval 2026-12-07; was ["statements", "triads", "claims"]).
    // Unit M2 (owner's G2 marks, 2026-12-07; was ["triads", "claims.affordances", "claims.claimAffordances",
    // "claims.ruleMoves", "ladder", "situations"]): 4=A, the Lab tours approved, so the affordances leave `drafts`.
    // Unit G4 (owner, 2026-12-08, "Rows yes"; docs/completion/019-G4.md; was ["triads", "claims.ruleMoves", "ladder", "situations"],
    // and the test name "…the three members marked proposed"): the Lab rows and ladder approved; triads stay (ruling 9A).
    expect(labFace.drafts).toEqual(["triads"]);
    expect(curriculumOfClaimsSim("lab")).toBe(labFace);
    expect(readingFlags("lab")).toEqual({ zones: false, fixedPerPage: [], facts: null, pageScoped: true });
    expect(LAB_CLAIM_PATHS.edges.every((e) => e.gates === false)).toBe(true);
  });

  it("every Lab read names an anchor or a region of contracts/sims/lab.ts", () => {
    const reads = LAB_CLAIM_MAP.claims.flatMap((c) => (c.reveal.kind === "conditions" ? c.reveal.read : []));
    // Unit G4 (owner, 2026-12-08, P1 (a) and P3 (b); docs/completion/019-G4.md; was 5): + ST-F-044's two reads.
    // Unit G4 (owner, 2026-12-08, P2 (a); docs/completion/019-G4.md; was 7): + ST-F-043's two reads.
    expect(reads.length).toBe(9);
    for (const r of reads) {
      expect(Object.keys(LAB_ANCHORS)).toContain(r.display);
      for (const a of r.at) expect(LAB_REGION_NAMES as readonly string[]).toContain(a);
    }
  });

});

describe("nothing PROPOSED is shown without drafts=1 (plan 016, unit L5)", () => {
  let app: HTMLElement;
  beforeEach(() => {
    document.body.innerHTML = "";
    app = document.createElement("div");
    document.body.append(app);
  });
  const ctx = () => ({ sim: labAdapter as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never });

  it("draftMembersRefusal: refused without drafts=1, null with it, null for a member not proposed", () => {
    // Plan 016, unit L5m (owner approval 2026-12-07; was: the member "statements", refused without drafts=1). The
    // statements member is approved, so a still-proposed member ("triads") stands in for the refusal.
    expect(draftMembersRefusal(labFace, ["statements"], "?statements=1", "statements=1")).toBeNull();
    expect(draftMembersRefusal(labFace, ["triads"], "?triads=1", "triads=1")).toMatch(/^triads=1 is refused: .*proposed, not approved/);
    expect(draftMembersRefusal(labFace, ["triads"], "?triads=1&drafts=1", "triads=1")).toBeNull();
    expect(draftMembersRefusal(labFace, ["wording"], "?statements=1", "x")).toBeNull();
    expect(draftMembersRefusal({ id: "x" }, ["statements"], "", "x")).toBeNull();
  });

  // Plan 016, unit L5m (owner approval 2026-12-07; was: "statements=1 on a2p5 without drafts=1: refused, nothing
  // created", mountFloodStatement null, statementsRefused /proposed, not approved \(shown only with drafts=1\)$/, the page
  // unchanged): the statements member is approved, so the card mounts without drafts=1.
  it("statements=1 on a2p5 without drafts=1: the card mounts (approved, unit L5m); with drafts=1: the card mounts with the Lab's rows", () => {
    const c = ctx();
    expect(mountFloodStatement(c, labRecord("a2p5"), "a2p5", "?sim=lab&page=a2p5&statements=1")).not.toBeNull();
    expect((c.debug as Record<string, unknown>).statementsRefused).toBeUndefined();
    const d = ctx();
    const r = labRecord("a2p5");
    const card = mountFloodStatement(d, r, "a2p5", "?sim=lab&page=a2p5&statements=1&drafts=1");
    expect(card).not.toBeNull();
    // No completed span yet: amendment 11, through the Lab's members.
    expect(card!.whyNot("ST-F-034")).toBe("no run has been completed yet (plan 007 amendment 11)");
    expect(card!.whyNot("ST-F-035")).toBe("ST-F-035 is not a statement of this page (a2p5)");
    expect(card!.whyNot("ST-F-011")).toBe("ST-F-011 is not an approved statement of this page's curriculum");
    r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: "state/low-res/water-table-low.json" }));
    expect(card!.whyNot("ST-F-034")).toBe("a run is in progress");
    r.appendStreamEvent(ev("ReloadedModel", { rainProbability: 0.5, template: "state/low-res/water-table-high.json" }));
    expect(card!.whyNot("ST-F-034")).toBeNull();
  });

  // Plan 016, unit L5m (owner approval 2026-12-07; was: "(the card itself needs drafts=1 too)", out null and
  // statementsRefused /has its statements proposed, not approved/): the card mounts; the triad poser is still refused,
  // since the owner approved TR-F-L1 and TR-F-L2 for the open flood page only (sheet rows 7 and 8 (a)).
  it("triads=1 with a family on a2p5 without drafts=1: the triad poser is refused (the card mounts: its statements are approved)", () => {
    const c = ctx();
    const fam = { siblings: ["chick"] as never, dispatch: (() => Promise.resolve({ ok: true })) as never };
    const out = mountFloodStatement(c, labRecord("a2p5"), "a2p5", "?sim=lab&page=a2p5&statements=1&triads=1&family=chick", fam);
    expect(out).not.toBeNull();
    expect((c.debug as Record<string, unknown>).statementsRefused).toBeUndefined();
    expect((c.debug as Record<string, unknown>).triadsRefused).toMatch(/has its triads proposed, not approved/);
    expect(draftMembersRefusal(labFace, ["triads"], "?triads=1", "triads=1")).toMatch(/triads proposed/);
  });
});
