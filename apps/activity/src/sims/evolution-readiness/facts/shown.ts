// Plan 028, unit CR: whether a student's own Evolution Readiness runs have SHOWN each claim that reads the field's
// population or trait mix (the 14 claims of EVO_CLAIM_MAP whose reveal reads the outcome `population` or `trait-mix`:
// ST-E-010, 012, 018, 020, 022, 023, 024, 030, 031, 035, 039, 040, 046, 049). Pure: entries in, plain data out; no
// page global, no clock, no sim-host code.
//
// Why a separate reader. The claims machinery's `produced` heading (claims/reveal.ts) never reads what a run showed:
// for these within-run claims every closed run on a page of the claim's `availableOn` is a piece, whatever happened in
// it. Flood keeps "what the run showed" apart, in its seen-enough moments (claims/seen-enough-moments.ts) and its
// experience readers (claims/experiences.ts FLOOD_READERS: one reader per id, pieces with the seqs they rest on, and
// limits). This module is the same shape for these claims: one rule per claim id, read over the facts fold's per-run
// state readings (./fold.ts `ErRunFacts.states` and `atEnd`; live since plan 028 FS), each piece naming the run and
// the record seqs of the readings it rests on. It changes no shared claims code: `produced`, reach, the menus and the
// card are exactly as before.
//
// What a run's readings are. The shell puts the model's state (plan 022 K10) in the data of `ModelStarted`,
// `ModelStopped` and `ModelReset` (plan 025 RP8; ./state-read.ts). So a run has a reading when it starts, at each pause
// and resume, and at the act that closed it (`atEnd`), and NONE in between. Every rule below compares the run's FIRST
// reading (the opening start's) with later ones; what happened between two readings is not seen. A run with fewer
// than the readings a rule needs shows nothing (no piece). Only closed runs are read (paused or completed: the fold's
// rule, best guess EC7-2), as claims/runs.ts `erPage` reads them.
//
// What a state counts: per species name, the total and the count of each value of the traits that pick an image
// (`size`, `roots`, `root size`, `color`, `has flowers`) and the health bands (`health band`: high/low for the varied
// plants, wilted at health <= 0.99; `survival band` for the fast plants). It holds NO place: nothing in a state says
// where in the field an organism is, so "field-top", "dam-below" and the like are never read. It holds no birth and no
// death: a rise in a count is read as young appearing, a fall as organisms gone.
//
// Each rule says how honest it is (`status`): "computable" (what the claim says is what the readings show),
// "approximate" (the readings show a stated stand-in), or "not-computable" (with why). The words of each rule are in
// docs/completion/028-CR.md, with the table.
import type { EvidenceEntry } from "@hazbot/contracts";
import { EVO_CLAIM_MAP } from "@hazbot/contracts";
import { deriveErFacts, type ErFacts, type ErRunFacts, type ErStateAt } from "./fold";
import { kindOf, type ErKind } from "./settings";
import type { ErStateRead } from "./state-read";

export type ErShownStatus = "computable" | "approximate" | "not-computable";

// One run that showed a claim.
export interface ErShownPiece {
  readonly claim: string;
  readonly page: string;
  readonly run: number;
  // The seqs of the readings (and verdicts or acts) the piece rests on, ascending.
  readonly seqs: readonly number[];
  // What was read, in words a reader of the record can check ("rabbits 30 -> 22").
  readonly detail: readonly string[];
}

export interface ErShownRule {
  readonly claim: string;
  readonly status: ErShownStatus;
  // For "approximate": the stand-in, in one sentence. For "not-computable": why. Null for "computable".
  readonly note: string | null;
  // Whether one run shows it, and on what (null: not shown by this run).
  readonly read: (run: ErRunFacts, page: ErFacts) => { readonly seqs: readonly number[]; readonly detail: readonly string[] } | null;
}

// ---- helpers over readings -------------------------------------------------------------------------------------------

type Counts = { readonly [value: string]: number };

const readingsOf = (run: ErRunFacts): readonly ErStateAt[] => {
  if (!run.closed || run.atEnd === null) return [];
  // The opening start's reading first (it shares the run's startedSeq), then the others in record order.
  return [...run.states].sort((a, b) => a.seq - b.seq);
};
const endAt = (run: ErRunFacts): ErStateAt | null => {
  const rs = readingsOf(run);
  if (rs.length === 0) return null;
  return rs.find((s) => s.seq === run.endedSeq) ?? rs.at(-1)!;
};
// The run's first and closing readings, when they are two different readings.
function firstAndEnd(run: ErRunFacts): { readonly first: ErStateAt; readonly end: ErStateAt } | null {
  const rs = readingsOf(run);
  const end = endAt(run);
  if (rs.length < 2 || end === null || rs[0]!.seq === end.seq) return null;
  return { first: rs[0]!, end };
}

// The total of every species of a kind ("plants": the varied and the fast plants).
const kindTotal = (s: ErStateRead, kind: ErKind): number =>
  Object.entries(s.counts).reduce((n, [species, c]) => n + (kindOf(species) === kind ? c.total : 0), 0);
const traitCounts = (s: ErStateRead, species: string, trait: string): Counts => s.counts[species]?.by[trait] ?? {};
const present = (c: Counts): string[] => Object.keys(c).filter((v) => (c[v] ?? 0) > 0).sort();
const sum = (c: Counts): number => Object.values(c).reduce((n, x) => n + x, 0);
// The commonest value (values, on a tie, joined with "/"), or null when none is counted.
const commonest = (c: Counts): string | null => {
  const vs = present(c);
  if (vs.length === 0) return null;
  const top = Math.max(...vs.map((v) => c[v]!));
  return vs.filter((v) => c[v] === top).join("/");
};
const show = (c: Counts): string => `{${present(c).map((v) => `${v}: ${c[v]}`).join(", ")}}`;
// The species whose trait a page's question is about (./state-read.ts ER_STATE_FOCUS, carried on each reading).
const focusOf = (s: ErStateRead): { readonly species: string; readonly trait: string } | null => (s.focus === null ? null : { species: s.focus.species, trait: s.focus.trait });
// The plant species counted on a reading (the varied or the fast plants), the first that is.
const plantSpecies = (s: ErStateRead): string | null => Object.keys(s.counts).find((sp) => kindOf(sp) === "plants") ?? null;
// The mountains' height at a reading, from the page's own radios (`mountains1` … `mountains5`, the one checked), or null.
export const mountainAt = (s: ErStateRead): number | null => {
  for (let h = 1; h <= 5; h++) if (s.settings[`mountains${h}`] === true) return h;
  return null;
};
// The last dam act on the page at or before `seq` ("built" or "removed"), or null.
const damAt = (page: ErFacts, seq: number): "built" | "removed" | null => {
  let d: "built" | "removed" | null = null;
  for (const c of page.settings.controls) {
    if (c.seq > seq) break;
    if (c.id === "build-button") d = "built";
    else if (c.id === "remove-button") d = "removed";
  }
  return d;
};
const seqsOf = (...xs: readonly (number | null | undefined)[]): number[] => [...new Set(xs.filter((x): x is number => typeof x === "number"))].sort((a, b) => a - b);

// A focus trait's values that appear at a later reading and at no earlier reading of the run; the first such reading.
function newValues(run: ErRunFacts, species: string, trait: string, keep: (earlier: ErStateAt, later: ErStateAt) => boolean = () => true): { readonly before: ErStateAt; readonly after: ErStateAt; readonly values: readonly string[] } | null {
  const rs = readingsOf(run);
  for (let j = 1; j < rs.length; j++) {
    const seen = new Set(rs.slice(0, j).flatMap((r) => present(traitCounts(r.state, species, trait))));
    const fresh = present(traitCounts(rs[j]!.state, species, trait)).filter((v) => !seen.has(v));
    if (fresh.length > 0 && keep(rs[0]!, rs[j]!)) return { before: rs[0]!, after: rs[j]!, values: fresh };
  }
  return null;
}

// ---- the rules ------------------------------------------------------------------------------------------------------

const rules: ErShownRule[] = [
  {
    // "Almost all the plants die in winter. Their kind lives on through the seeds they drop." (a2p2, a4p2, a3p5, a5p4)
    claim: "ST-E-010",
    status: "approximate",
    note:
      "Read as: the run passed a winter (the model's own \"Winter has come…\" message, or a reading in season winter) and a later reading of the same run counts plants again. That the plants that came back grew from the dropped seeds is the model's rule, not read; how many died in winter is read only when the student paused in winter.",
    read(run) {
      const rs = readingsOf(run);
      if (rs.length === 0) return null;
      const winters = [
        ...run.verdicts.filter((v) => v.verdict === "winter-died").map((v) => v.seq),
        ...rs.filter((r) => r.state.season === "winter").map((r) => r.seq),
      ].sort((a, b) => a - b);
      const w = winters[0];
      if (w === undefined) return null;
      const after = rs.find((r) => r.seq > w && r.state.season !== "winter" && kindTotal(r.state, "plants") > 0);
      if (after === undefined) return null;
      return { seqs: seqsOf(w, after.seq), detail: [`winter at #${w}`, `${kindTotal(after.state, "plants")} plants in ${after.state.season ?? "no season"} at #${after.seq}`] };
    },
  },
  {
    // "Most young plants have the same leaf size as their parent." (a2p2, a2p7, a4p2, a3p5)
    claim: "ST-E-012",
    status: "approximate",
    note:
      "Young are read as the rise in each leaf size's count between the run's first and closing readings, and parents as the leaf sizes counted at the first reading; shown when the size that rose most is a parent's size. Which young came from which parent is not in the state.",
    read(run) {
      const fe = firstAndEnd(run);
      if (fe === null) return null;
      const f = focusOf(fe.first.state);
      if (f === null || f.trait !== "size") return null;
      const a = traitCounts(fe.first.state, f.species, f.trait);
      const b = traitCounts(fe.end.state, f.species, f.trait);
      const rise: Record<string, number> = {};
      for (const v of present(b)) if ((b[v] ?? 0) > (a[v] ?? 0)) rise[v] = b[v]! - (a[v] ?? 0);
      const top = commonest(rise);
      if (top === null) return null;
      const parents = present(a);
      if (!top.split("/").every((v) => parents.includes(v))) return null;
      return { seqs: seqsOf(fe.first.seq, fe.end.seq), detail: [`leaf sizes ${show(a)} -> ${show(b)}`, `most young: size ${top}, a parent's size`] };
    },
  },
  {
    // MISCONCEPTION "Young plants get the leaf size they need for the spot where they grow." (a2p7, a3p5)
    claim: "ST-E-018",
    status: "approximate",
    note:
      "Read as evidence against it: young appeared (the plant count rose between the first and closing readings) and plants were wilted at the close (the varied plants' health band `low`). Whether the wilted plants are the young, and where they stand, is not in the state.",
    read(run) {
      const fe = firstAndEnd(run);
      if (fe === null) return null;
      const sp = plantSpecies(fe.end.state);
      if (sp === null) return null;
      const before = fe.first.state.counts[sp]?.total ?? 0;
      const after = fe.end.state.counts[sp]?.total ?? 0;
      const wilted = traitCounts(fe.end.state, sp, "health band").low ?? 0;
      if (!(after > before && wilted > 0)) return null;
      return { seqs: seqsOf(fe.first.seq, fe.end.seq), detail: [`plants ${before} -> ${after}`, `${wilted} wilted at #${fe.end.seq}`] };
    },
  },
  {
    // "Over many years, plants from one seed pack can spread to parts of a field where the first ones wilted." (a3p5, a5p4)
    claim: "ST-E-020",
    status: "approximate",
    note:
      "Read as: leaf sizes (root sizes on a5p4) that no earlier reading of the run counted appear at a later one, and the plant count rose. Where in the field the new plants grow (the claim's field-top and field-bottom) is not in the state, so the spread itself is not read.",
    read(run) {
      const fe = firstAndEnd(run);
      if (fe === null) return null;
      const f = focusOf(fe.first.state);
      if (f === null) return null;
      const n = newValues(run, f.species, f.trait, (a, b) => (b.state.counts[f.species]?.total ?? 0) > (a.state.counts[f.species]?.total ?? 0));
      if (n === null) return null;
      return { seqs: seqsOf(n.before.seq, n.after.seq), detail: [`new ${f.trait} ${n.values.join(", ")} at #${n.after.seq}`, `plants ${n.before.state.counts[f.species]?.total ?? 0} -> ${n.after.state.counts[f.species]?.total ?? 0}`] };
    },
  },
  {
    // MISCONCEPTION "Young plants with new leaf sizes show up because the light has changed and the plants need them." (a4p3)
    claim: "ST-E-022",
    status: "computable",
    note: null,
    read: (run) => newSizeWithMountainsLow(run),
  },
  {
    // "A few young plants have a new leaf size even when the light stays the same." (a4p3)
    claim: "ST-E-023",
    status: "computable",
    note: null,
    read: (run) => newSizeWithMountainsLow(run),
  },
  {
    // "One plant or animal does not change its leaf size, roots or fur color. The group is what changes over many years." (a4p3, a8p4, a9p5)
    claim: "ST-E-024",
    status: "approximate",
    note:
      "Read as the group's half: the commonest value of the page's trait (leaf size, rabbit size, fur color) differs between the run's first and closing readings. That no single organism changed is the model's rule (a trait is set at birth) and is not read.",
    read(run) {
      const fe = firstAndEnd(run);
      if (fe === null) return null;
      const f = focusOf(fe.first.state);
      if (f === null) return null;
      const a = traitCounts(fe.first.state, f.species, f.trait);
      const b = traitCounts(fe.end.state, f.species, f.trait);
      const ca = commonest(a);
      const cb = commonest(b);
      if (ca === null || cb === null || ca === cb) return null;
      return { seqs: seqsOf(fe.first.seq, fe.end.seq), detail: [`${f.species} ${f.trait} ${show(a)} -> ${show(b)}`, `commonest ${ca} -> ${cb}`] };
    },
  },
  {
    // "Grass that a rabbit eats is gone from the field." (a6p2, a6p4)
    claim: "ST-E-030",
    status: "approximate",
    note:
      "Read as: with a rabbit in the field (and on a6p2 steered by the student), the grass count at the closing reading is below the first reading's. The count is the field's: grass that grows back hides some that was eaten, and no single plant is followed.",
    read(run, page) {
      const fe = firstAndEnd(run);
      if (fe === null) return null;
      if (page.model === "rabbit-controllable" && (run.settings.values.steering ?? 0) === 0) return null;
      const rabbits = kindTotal(fe.first.state, "rabbits");
      const a = kindTotal(fe.first.state, "plants");
      const b = kindTotal(fe.end.state, "plants");
      if (!(rabbits > 0 && b < a)) return null;
      return { seqs: seqsOf(fe.first.seq, fe.end.seq), detail: [`grass ${a} -> ${b}`, `${rabbits} rabbit${rabbits === 1 ? "" : "s"} at the start`] };
    },
  },
  {
    // "When more rabbits come to a field, there is less grass for each one." (a6p4)
    claim: "ST-E-031",
    status: "computable",
    note: null,
    read(run) {
      const fe = firstAndEnd(run);
      if (fe === null) return null;
      const ra = kindTotal(fe.first.state, "rabbits");
      const rb = kindTotal(fe.end.state, "rabbits");
      const ga = kindTotal(fe.first.state, "plants");
      const gb = kindTotal(fe.end.state, "plants");
      if (!(ra > 0 && rb > ra && gb / rb < ga / ra)) return null;
      const each = (g: number, r: number) => (Math.round((g / r) * 10) / 10).toString();
      return { seqs: seqsOf(fe.first.seq, fe.end.seq), detail: [`rabbits ${ra} -> ${rb}`, `grass for each rabbit ${each(ga, ra)} -> ${each(gb, rb)}`] };
    },
  },
  {
    // "Grass plants are not all alike. Some are small and some are big." (a7p3, a7p5)
    claim: "ST-E-035",
    status: "computable",
    note: null,
    read(run) {
      const r = readingsOf(run).find((s) => present(traitCounts(s.state, "fast plants", "roots")).length >= 2);
      if (r === undefined) return null;
      return { seqs: [r.seq], detail: [`grass roots ${show(traitCounts(r.state, "fast plants", "roots"))} at #${r.seq}`] };
    },
  },
  {
    // "Less water changes the grass first. Then the new mix of grass changes the rabbits." (a8p4; hold: dam built)
    claim: "ST-E-039",
    status: "approximate",
    note:
      "Read as: with the dam built (the page's Build Dam press at or before the run's close), the commonest grass root size changes at a reading no later than the first reading at which the commonest rabbit size changes, and both change within the run. The counts are the whole field's, not above and below the dam, and \"first\" is seen only as finely as the student's pauses.",
    read(run, page) {
      const rs = readingsOf(run);
      if (rs.length < 2 || run.endedSeq === null || damAt(page, run.endedSeq) !== "built") return null;
      const firstChange = (species: string, trait: string): ErStateAt | null => {
        const c0 = commonest(traitCounts(rs[0]!.state, species, trait));
        return rs.slice(1).find((r) => commonest(traitCounts(r.state, species, trait)) !== c0) ?? null;
      };
      const grass = firstChange("fast plants", "roots");
      const rabbits = firstChange("rabbits", "size");
      if (grass === null || rabbits === null || grass.seq > rabbits.seq) return null;
      return {
        seqs: seqsOf(rs[0]!.seq, grass.seq, rabbits.seq),
        detail: [`grass roots changed by #${grass.seq}`, `rabbit sizes changed by #${rabbits.seq}`, grass.seq === rabbits.seq ? "both between the same two readings" : "grass first"],
      };
    },
  },
  {
    // "When the water comes back, grass with small roots grows below the dam again." (a8p6; hold: dam removed)
    claim: "ST-E-040",
    status: "approximate",
    note:
      "Read as: with the dam removed (the page's Remove Dam press at or before the run's close), the count of grass with small roots (roots 1) is higher at the closing reading than at the first. The count is the whole field's, not below the dam.",
    read(run, page) {
      const fe = firstAndEnd(run);
      if (fe === null || run.endedSeq === null || damAt(page, run.endedSeq) !== "removed") return null;
      const a = traitCounts(fe.first.state, "fast plants", "roots")["1"] ?? 0;
      const b = traitCounts(fe.end.state, "fast plants", "roots")["1"] ?? 0;
      if (!(b > a)) return null;
      return { seqs: seqsOf(fe.first.seq, fe.end.seq), detail: [`small-root grass ${a} -> ${b}`] };
    },
  },
  {
    // "As the snow melts, more brown rabbits are left, because hawks catch more of the white ones." (a9p5)
    claim: "ST-E-046",
    status: "approximate",
    note:
      "Read as: the brown share of the rabbits is higher at the closing reading than at the first. The cause (the hawks) is not read, and the model also adds brown rabbits itself once the snow is more than half gone (plan 023 BG9), so part of the change is not the hawks'.",
    read(run) {
      const fe = firstAndEnd(run);
      if (fe === null) return null;
      const a = traitCounts(fe.first.state, "rabbits", "color");
      const b = traitCounts(fe.end.state, "rabbits", "color");
      if (sum(a) === 0 || sum(b) === 0) return null;
      const sa = (a.brown ?? 0) / sum(a);
      const sb = (b.brown ?? 0) / sum(b);
      if (!(sb > sa)) return null;
      return { seqs: seqsOf(fe.first.seq, fe.end.seq), detail: [`rabbit colors ${show(a)} -> ${show(b)}`] };
    },
  },
  {
    // "Taking away one kind of living thing changes how many there are of the others." (a10p5, a10p8; hold: removed)
    claim: "ST-E-049",
    status: "approximate",
    note:
      "Read as: in a run in which the student removed a kind (the reveal's hold), that kind counts 0 at the closing reading and another kind's count differs from the first reading's. That the removal CAUSED the change needs a run without the removal to compare, which this rule does not read.",
    read(run) {
      const fe = firstAndEnd(run);
      if (fe === null) return null;
      const gone = [...new Set(run.settings.removed.map((r) => r.kind).filter((k): k is ErKind => k !== null))];
      const removed = gone.filter((k) => kindTotal(fe.end.state, k) === 0);
      if (removed.length === 0) return null;
      const others = (["plants", "rabbits", "hawks", "foxes"] as const).filter((k) => !gone.includes(k) && kindTotal(fe.first.state, k) + kindTotal(fe.end.state, k) > 0);
      const changed = others.filter((k) => kindTotal(fe.first.state, k) !== kindTotal(fe.end.state, k));
      if (changed.length === 0) return null;
      return {
        seqs: seqsOf(fe.first.seq, fe.end.seq, ...run.settings.removed.map((r) => r.seq)),
        detail: [`removed ${removed.join(", ")}`, ...changed.map((k) => `${k} ${kindTotal(fe.first.state, k)} -> ${kindTotal(fe.end.state, k)}`)],
      };
    },
  },
];

// ST-E-022 and ST-E-023: a leaf size no earlier reading of the run counted appears at a later reading, with the
// mountains low (height 1, the light the same everywhere) at both readings. For ST-E-023 that is what it says; for the
// misconception ST-E-022 it is the evidence against it (new sizes appear with no change in the light).
function newSizeWithMountainsLow(run: ErRunFacts): { seqs: number[]; detail: string[] } | null {
  const rs = readingsOf(run);
  if (rs.length < 2) return null;
  const f = focusOf(rs[0]!.state);
  if (f === null) return null;
  const n = newValues(run, f.species, f.trait, (a, b) => mountainAt(a.state) === 1 && mountainAt(b.state) === 1);
  if (n === null) return null;
  return { seqs: seqsOf(n.before.seq, n.after.seq), detail: [`new leaf size ${n.values.join(", ")} at #${n.after.seq}`, "mountains low at both readings"] };
}

// Plan 028, unit AP: ST-E-051 ("The plants in this field live through the winter and make flowers again the next
// year.", a2p2), the owner's PROP-E-R1 entered as a statement (DEC-prop-e-r1 yes). It denies ST-E-010 and its reveal
// reads the same population over a winter (reveal-evo.json), so it is read by ST-E-010's rule, as evidence against it:
// the run passed a winter and the plants were counted again after it (the plants of spring are new, by the model's
// rule). Appended after ST-E-049, the claims map's order.
const st010 = rules.find((r) => r.claim === "ST-E-010")!;
rules.push({
  claim: "ST-E-051",
  status: "approximate",
  note:
    "Read as evidence against it, by ST-E-010's reading: the run passed a winter (the model's own \"Winter has come…\" message, or a reading in season winter) and a later reading counts plants again; that those plants are new, grown from dropped seeds, is the model's rule, not read.",
  read: (run, page) => st010.read(run, page),
});

export const ER_SHOWN_RULES: readonly ErShownRule[] = rules;
export const ER_SHOWN_CLAIMS: readonly string[] = rules.map((r) => r.claim);

// The pages a claim is read on: its reveal's `availableOn` (the claims reading "er-fold" is page-scoped).
export function shownPagesOf(claim: string): readonly string[] {
  const c = EVO_CLAIM_MAP.claims.find((x) => x.id === claim);
  return c && c.reveal.kind === "conditions" ? c.reveal.availableOn.map((a) => a.page) : [];
}

// Every piece one page's facts show, for the claims read on that page, in order of the run's close.
export function erShownOnPage(page: ErFacts): ErShownPiece[] {
  const out: ErShownPiece[] = [];
  for (const rule of ER_SHOWN_RULES) {
    if (rule.status === "not-computable" || !shownPagesOf(rule.claim).includes(page.page)) continue;
    for (const run of page.runs) {
      if (!run.closed) continue;
      const r = rule.read(run, page);
      if (r !== null) out.push({ claim: rule.claim, page: page.page, run: run.run, seqs: r.seqs, detail: r.detail });
    }
  }
  return out;
}

export interface ErShownFact {
  readonly claim: string;
  readonly status: ErShownStatus;
  readonly note: string | null;
  readonly pieces: readonly ErShownPiece[];
}

// For each of the 14 claims, over every page of the record: its rule's status and every run that showed it.
export function deriveErShown(entries: readonly EvidenceEntry[]): ErShownFact[] {
  const pages: string[] = [];
  for (const e of entries) if (e.kind === "student-event" && e.rung !== null && !pages.includes(e.rung)) pages.push(e.rung);
  const pieces = pages.flatMap((p) => erShownOnPage(deriveErFacts(entries, p)));
  return ER_SHOWN_RULES.map((r) => ({ claim: r.claim, status: r.status, note: r.note, pieces: pieces.filter((x) => x.claim === r.claim) }));
}
