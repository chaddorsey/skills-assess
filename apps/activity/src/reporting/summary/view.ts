// The summary view's DOM. Renders a SummaryView (./model.ts); computes nothing. Text is always set as text (the
// inspector's `h`), never as HTML: the record holds the student's own words.
import { append, h, type Child } from "../../features/inspector/dom";
import type { Graph } from "../../features/run-record";
import { graphSvg as fixedGraph } from "../../features/run-cards";
import { LEVELS } from "../dashboard/glance";
import { DASHBOARD_SIMS, type DashboardSim } from "../dashboard/pipeline";
// Plan 029, unit DU4: links to another simulation and to the researcher dashboard keep the demo user (nothing is
// added without one).
import { userLinkSuffix } from "../dashboard/read";
import { dayOf, justNowOf, type JustNow, type JustNowItem, type ComponentSummary, type EvidenceCard, type Example, type RunCard, type SkillSummary, type SummaryView, type TimelinePoint } from "./model";
import { AUDIENCE, DRAFT_BANNER, LEVEL_PLAIN, SAMPLE_BANNER, WORDS, pageLabel } from "./words";

export const SIM_LABEL: { readonly [S in DashboardSim]: string } = { "wildfire-model": "Wildfire", "flooding-model": "Flood", "evolution-readiness": "Evolution Readiness" };

export interface RenderOptions {
  // The time the page is drawn at and the evidence ids already viewed: what "Just now" is worked out from
  // (./model.ts justNowOf). Absent: there is no "Just now" section.
  readonly now?: number;
  readonly seen?: ReadonlySet<string>;
  // Called with each highlighted "just now" block in a skill's section, so the page can tell when it was viewed.
  readonly onFresh?: (el: HTMLElement, id: string) => void;
  readonly sample: boolean;
  // A saved item's picture (a data: URL), or null when there is none. Absent: no pictures are looked for.
  readonly pictureOf?: (item: string) => Promise<string | null>;
  // The query string kept on links between this page's simulations ("&demo=1" or "").
  readonly keep: string;
}

const SVG = "http://www.w3.org/2000/svg";
function svg(tag: string, attrs: Record<string, string | number>, ...children: (Element | string)[]): SVGElement {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  for (const c of children) n.append(c);
  return n;
}

// ---- Level ladder: four segments, filled up to the level ------------------------------------------------------

function ladder(levelIndex: number, label: string): HTMLElement {
  const out = h("span", { class: "sum-ladder", role: "img", "aria-label": label });
  LEVELS.forEach((l, i) => out.append(h("span", { class: `seg${i <= levelIndex ? ` on l${i + 1}` : ""}`, title: `${l}: ${LEVEL_PLAIN[l]?.short ?? ""}` })));
  return out;
}

// The rating, set apart from the competency's title in its own box: the ladder, the plain phrase (large), and the
// rubric's level name with its place on the scale.
function levelLine(levelIndex: number, level: string | null, plain: string, testid: string): HTMLElement {
  return h(
    "div",
    { class: `sum-rating${levelIndex >= 0 ? "" : " none"}`, "data-testid": testid, "data-level": level ?? "" },
    ladder(levelIndex, level ? `Level ${levelIndex + 1} of 4: ${level}` : plain),
    h("div", { class: "sum-rating-words" }, h("span", { class: "plain" }, plain), level ? h("span", { class: "rubric-level" }, `Rubric level: ${level} · ${levelIndex + 1} of 4`) : ""),
  );
}

// ---- Icons: plain line drawings, drawn in the text colour ------------------------------------------------------

const ICONS: { readonly [name: string]: readonly string[] } = {
  activities: ["M4 5h11a3 3 0 0 1 3 3v11H7a3 3 0 0 1-3-3z", "M8 9h6", "M8 13h6"],
  runs: ["M12 3a9 9 0 1 0 9 9", "M10 8.5v7l6-3.5z"],
  evidence: ["M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13z", "M15.5 15.5L20 20"],
  claims: ["M4 5h16v11H10l-4 4v-4H4z", "M8 9h8", "M8 12.5h5"],
  attached: ["M8 12.5l5.5-5.5a3 3 0 0 1 4.2 4.2l-7 7a4.6 4.6 0 0 1-6.5-6.5l6.3-6.3"],
  // Plan 025, unit RD1: the storyboard figure (two pages side by side).
  storyboard: ["M3 6h8v12H3z", "M13 6h8v12h-8z", "M5 10h4", "M15 10h4"],
  strongest: ["M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"],
  growing: ["M4 17l5-5 4 3 7-8", "M15 7h5v5"],
  steady: ["M4 12h16", "M16 8l4 4-4 4"],
  uneven: ["M4 14l4-5 4 6 4-7 4 4"],
  "too-early": ["M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16z", "M12 8v4.5l3 2"],
};
function icon(name: string): SVGElement {
  const root = svg("svg", { class: `sum-icon i-${name}`, viewBox: "0 0 24 24", width: 24, height: 24, "aria-hidden": "true", focusable: "false" });
  for (const d of ICONS[name] ?? []) root.append(svg("path", { d }));
  return root;
}
const node = (e: SVGElement): Node => e as unknown as Node;

// ---- The time strip: one dot per activity page, height = level ------------------------------------------------

const STRIP = { step: 40, pad: 16, h: 50, top: 8, row: 11 } as const;
function pointTitle(p: TimelinePoint): string {
  const when = p.at === null ? "" : ` (${dayOf(p.at)})`;
  const what =
    p.state === "level"
      ? `${p.level} — ${LEVEL_PLAIN[p.level!]?.short ?? ""}`
      : p.state === "not-seen"
        ? "a chance to show it; not seen"
        : p.state === "no-chance"
          ? "this page did not ask for it"
          : "this page is not rated";
  return `${p.label}${when}: ${what}${p.count > 0 ? ` · ${p.count} piece${p.count === 1 ? "" : "s"} of evidence` : ""}`;
}

function strip(points: readonly TimelinePoint[], label: string): SVGElement {
  const w = STRIP.pad * 2 + Math.max(0, points.length - 1) * STRIP.step;
  const y = (li: number): number => STRIP.top + (3 - li) * STRIP.row;
  const base = STRIP.top + 4 * STRIP.row - 2;
  const root = svg("svg", { class: "sum-strip", viewBox: `0 0 ${w} ${STRIP.h + 12}`, width: w, height: STRIP.h + 12, role: "img", "aria-label": `${label}: ${points.map(pointTitle).join("; ")}` });
  root.append(svg("line", { x1: 4, x2: w - 4, y1: base, y2: base, class: "base" }));
  // The line joins consecutive pages that both reached a level.
  let prev: { x: number; y: number } | null = null;
  points.forEach((p, i) => {
    const x = STRIP.pad + i * STRIP.step;
    if (p.state === "level") {
      const here = { x, y: y(p.levelIndex) };
      if (prev) root.append(svg("line", { x1: prev.x, y1: prev.y, x2: here.x, y2: here.y, class: "join" }));
      prev = here;
    } else if (p.state === "not-seen") prev = null;
  });
  points.forEach((p, i) => {
    const x = STRIP.pad + i * STRIP.step;
    const g = svg("g", { class: `pt ${p.state}`, "data-page": p.page, "data-state": p.state, "data-level": p.level ?? "" });
    g.append(svg("title", {}, pointTitle(p)));
    // A wide, invisible hit area so the tooltip is easy to reach.
    g.append(svg("rect", { x: x - STRIP.step / 2, y: 0, width: STRIP.step, height: STRIP.h + 12, class: "hit" }));
    if (p.state === "level") g.append(svg("circle", { cx: x, cy: y(p.levelIndex), r: 6, class: `dot l${p.levelIndex + 1}` }));
    else if (p.state === "not-seen") g.append(svg("circle", { cx: x, cy: base - 6, r: 4.5, class: "hollow" }));
    else g.append(svg("line", { x1: x - 4, x2: x + 4, y1: base - 6, y2: base - 6, class: "dash" }));
    const t = svg("text", { x, y: STRIP.h + 9, class: "tick", "text-anchor": "middle" }, p.short);
    g.append(t);
    root.append(g);
  });
  return root;
}

// ---- Evidence cards -------------------------------------------------------------------------------------------

function graphSvg(g: Graph): SVGElement {
  const maxX = Math.max(1, g.endHour);
  const maxY = Math.max(1e-9, ...g.zones.flatMap((z) => z.map((p) => p[1])));
  const root = svg("svg", { class: "sum-graph", viewBox: "0 0 100 34", preserveAspectRatio: "none", role: "img", "aria-label": "How the outcome changed over the run" });
  root.append(svg("line", { x1: 0, x2: 100, y1: 33, y2: 33, class: "base" }));
  for (const z of g.zones) {
    root.append(svg("polyline", { points: z.map(([x, y]) => `${((x / maxX) * 100).toFixed(2)},${(32 - (y / maxY) * 30).toFixed(2)}`).join(" "), class: "line", "vector-effect": "non-scaling-stroke" }));
  }
  return root;
}

function runCard(r: RunCard, o: RenderOptions): HTMLElement {
  const pic = h("div", { class: "sum-run-pic", hidden: true });
  if (r.item !== null && o.pictureOf) {
    void o.pictureOf(r.item).then(
      (url) => {
        if (url === null) return;
        const img = h("img", { alt: `Picture of ${r.title} as the student saved it`, loading: "lazy" });
        img.src = url;
        pic.append(img);
        pic.hidden = false;
      },
      () => undefined,
    );
  }
  return h(
    "li",
    { class: "sum-run", "data-testid": "sum-run", "data-started-seq": r.startedSeq, "data-stance": r.stance ?? "" },
    pic,
    h(
      "div",
      { class: "sum-run-head" },
      h("strong", {}, r.title),
      r.stance ? h("span", { class: `chip stance ${r.stance}` }, r.stance === "supports" ? "attached in support" : "attached against") : r.item ? h("span", { class: "chip" }, "saved by the student") : "",
    ),
    r.setup.length ? h("ul", { class: "sum-run-setup" }, ...r.setup.map((s) => h("li", {}, s))) : "",
    r.fixedGraph ? h("figure", { class: "sum-fixed" }, fixedGraph(document, r.fixedGraph) as unknown as Node, h("figcaption", { class: "muted" }, `${r.fixedGraph.label} over the run (${r.fixedGraph.unit}); same scale on every card`)) : r.graph ? graphSvg(r.graph) : "",
    r.outcome ? h("p", { class: "sum-run-out" }, r.outcome) : "",
  );
}

function evidenceCard(card: EvidenceCard, o: RenderOptions): HTMLElement | null {
  const parts: Child[] = [];
  if (card.statement) parts.push(h("blockquote", { class: "sum-quote statement" }, h("span", { class: "k" }, WORDS.statement), `“${card.statement.words}”`, card.statement.response ? h("span", { class: "resp" }, `The student ${card.statement.response}.`) : ""));
  if (card.claim)
    parts.push(
      h(
        "blockquote",
        { class: "sum-quote claim", "data-testid": "sum-claim" },
        h("span", { class: "k" }, `${card.claim.form === "claim" ? WORDS.claim : WORDS.idea} · ${WORDS.asWritten.toLowerCase()}`),
        `“${card.claim.text}”`,
        card.claim.because ? h("span", { class: "resp" }, `Because: “${card.claim.because}”`) : "",
      ),
    );
  if (card.question !== null) parts.push(h("blockquote", { class: "sum-quote" }, h("span", { class: "k" }, `The student's question · ${WORDS.asWritten.toLowerCase()}`), `“${card.question}”`));
  if (card.quote !== null && !card.claim) parts.push(h("blockquote", { class: "sum-quote" }, h("span", { class: "k" }, WORDS.asWritten), `“${card.quote}”`));
  if (card.runs.length > 0) {
    const attached = card.runs.some((r) => r.stance !== null);
    parts.push(h("p", { class: "k" }, attached ? WORDS.evidenceAttached : WORDS.runsInvolved));
    parts.push(h("ul", { class: "sum-runs" }, ...card.runs.map((r) => runCard(r, o))));
    if (card.differ.length > 0 && card.runs.length >= 2) parts.push(h("p", { class: "sum-differ" }, h("span", { class: "k" }, `${card.differ.length === 1 ? WORDS.differOnlyIn : WORDS.differIn}: `), card.differ.join("; ")));
  }
  if (card.facets.length > 0 && parts.length > 0) parts.push(h("p", { class: "sum-facets muted" }, h("span", { class: "k" }, "Noted on the record: "), card.facets.join("; ")));
  if (parts.length === 0) return null;
  return h("div", { class: "sum-card", "data-testid": "sum-evidence-card" }, ...parts);
}

const timeOf = (at: number): string => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

function exampleBlock(e: Example, v: SummaryView, o: RenderOptions, lead: boolean, fresh = false): HTMLElement {
  const card = evidenceCard(e.card, o);
  return h(
    lead ? "div" : "li",
    { class: `sum-example${lead ? " lead" : ""}${fresh ? " fresh" : ""}`, "data-testid": fresh ? "sum-fresh-example" : lead ? "sum-lead-example" : "sum-other-example", "data-item-id": e.id, "data-descriptor": e.descriptor },
    h("p", { class: "sum-example-title" }, h("span", { class: "tag" }, fresh ? `${WORDS.justNow} · ${timeOf(e.at)}` : WORDS.example), e.title),
    h("p", { class: "sum-example-text" }, lead || e.ofKind > 1 ? e.countLine : `${e.what}.`),
    h("p", { class: "sum-example-text" }, e.narration),
    card ?? "",
    h(
      "p",
      { class: "sum-example-foot muted" },
      `${e.pageLabel} · ${dayOf(e.at)} · ${e.unaided ? WORDS.unaided : WORDS.aided}${e.inBasis ? " · the level rests on this" : ""} · `,
      h("a", { href: `./dashboard.html?sim=${v.sim}${userLinkSuffix()}`, title: `Record entries ${e.seqs.map((s) => `#${s}`).join(", ")}` }, `${WORDS.openInDashboard} (entries ${e.seqs.map((s) => `#${s}`).join(", ")})`),
    ),
  );
}

// ---- Skills and components ------------------------------------------------------------------------------------

// A labelled paragraph: the label on its own line, then the words.
function labelled(label: string, text: Child, cls = ""): HTMLElement {
  return h("div", { class: `sum-labelled ${cls}` }, h("p", { class: "label" }, label), h("p", { class: "body" }, text));
}

function skillBlock(s: SkillSummary, v: SummaryView, o: RenderOptions, fresh: Example | null = null): HTMLElement {
  const out = h("section", { id: `skill-${s.id}`, class: `sum-skill state-${s.state}`, "data-testid": "sum-skill", "data-skill": s.id, "data-state": s.state, "data-level": s.level ?? "", "data-trend": s.trend });
  out.append(h("header", { class: "sum-skill-head" }, h("span", { class: "num" }, s.id), h("div", {}, h("h4", {}, s.title), h("p", { class: "rubric" }, `Rubric: ${s.rubricName}`))));
  out.append(levelLine(s.levelIndex, s.level, s.levelPlain, "sum-skill-level"));
  out.append(h("p", { class: "sum-meaning" }, s.meaning));
  if (s.cue) out.append(labelled("What that looks like here:", s.cue));
  if (s.next && s.state !== "no-opportunity") out.append(labelled(`What the next level (${s.next.level}) looks like:`, s.next.cue, "next"));
  if (s.highlights.length) out.append(h("ul", { class: "sum-chips" }, ...s.highlights.map((x) => h("li", {}, x))));
  if (s.points.length > 0)
    out.append(
      h(
        "div",
        { class: "sum-time" },
        h("p", { class: "label" }, WORDS.overTime),
        h("div", { class: "row" }, node(strip(s.points, `${s.title} over time`)), h("p", {}, h("strong", { class: `trend ${s.trend}`, "data-testid": "sum-trend" }, node(icon(s.trend)), s.trendWords), h("span", { class: "trend-line" }, s.trendLine))),
      ),
    );
  if (fresh) {
    // The newest evidence for this skill, set apart; the page fades it once it has been looked at.
    const block = h("div", { class: "sum-fresh", id: `fresh-${s.id}`, "data-testid": "sum-fresh", "data-fresh-id": fresh.id }, exampleBlock(fresh, v, o, true, true));
    out.append(block);
    o.onFresh?.(block, fresh.id);
  }
  if (s.lead) {
    // The lead example is not said twice while it is itself the evidence set apart above.
    if (fresh?.id !== s.lead.id) out.append(exampleBlock(s.lead, v, o, true));
    if (s.then && s.now && s.trend === "growing" && s.then.id !== s.now.id) {
      out.append(
        h(
          "div",
          { class: "sum-then-now", "data-testid": "sum-then-now" },
          h("p", { class: "label" }, WORDS.thenNow),
          h("div", { class: "pair" }, h("div", {}, h("p", { class: "k" }, `${WORDS.earliest} · ${s.then.pageLabel} · ${dayOf(s.then.at)}`), h("p", {}, h("strong", {}, `${s.then.title}. `), s.then.narration)), h("div", {}, h("p", { class: "k" }, `${WORDS.latest} · ${s.now.pageLabel} · ${dayOf(s.now.at)}`), h("p", {}, h("strong", {}, `${s.now.title}. `), s.now.narration))),
        ),
      );
    }
    if (s.others.length > 0) {
      const list = h("ul", { class: "sum-others" });
      // Built when first opened: a record can hold many examples, and each card may fetch a picture.
      const d = h("details", { class: "sum-more", "data-testid": "sum-more", "data-key": `more:${s.id}` }, h("summary", {}, WORDS.seeOthers(s.others.length)), list);
      let built = false;
      const build = (): void => {
        if (built) return;
        built = true;
        for (const e of s.others) list.append(exampleBlock(e, v, o, false));
      };
      d.addEventListener("toggle", () => d.open && build());
      (d as HTMLDetailsElement & { build?: () => void }).build = build;
      out.append(d);
    }
  } else if (s.state !== "no-opportunity") out.append(h("p", { class: "muted" }, WORDS.noExamples));
  if (s.wordsNeeded) out.append(h("p", { class: "sum-note muted" }, WORDS.notShown));
  return out;
}

function componentBlock(c: ComponentSummary, v: SummaryView, o: RenderOptions, jn: JustNow | null = null): HTMLElement {
  return h(
    "section",
    { class: "sum-component", "data-testid": "sum-component", "data-component": c.id, "data-level": c.level ?? "" },
    h("header", { class: "sum-component-bar" }, h("span", { class: "num" }, String(c.id)), h("div", {}, h("h3", {}, c.title), h("p", { class: "gist" }, `${c.rubricName}: ${c.gist}.`))),
    h(
      "div",
      { class: "sum-component-roll" },
      h("div", {}, h("p", { class: "label" }, "Overall for this part"), levelLine(c.levelIndex, c.level, c.levelPlain, "sum-component-level"), h("p", { class: "sum-sentence" }, c.sentence)),
      c.points.length > 0 ? h("div", { class: "sum-comp-time" }, h("p", { class: "label" }, WORDS.overTime), node(strip(c.points, `${c.title} over time`)), h("p", { class: `trend ${c.trend}` }, node(icon(c.trend)), c.trendWords)) : "",
    ),
    h("div", { class: "sum-skills" }, ...c.skills.map((s) => skillBlock(s, v, o, jn?.bySkill.get(s.id) ?? null))),
  );
}

// ---- The page -------------------------------------------------------------------------------------------------

function topBar(sim: DashboardSim | null, o: RenderOptions): HTMLElement {
  return h(
    "div",
    { class: "top" },
    h("h1", {}, WORDS.title),
    h("span", { class: "only" }, AUDIENCE),
    h("nav", { class: "sims" }, "Simulation:", ...DASHBOARD_SIMS.map((s) => h("a", { href: `?sim=${s}${o.keep}${userLinkSuffix()}`, "aria-current": s === sim ? "page" : undefined }, SIM_LABEL[s]))),
    sim ? h("a", { class: "researcher", href: `./dashboard.html?sim=${sim}${userLinkSuffix()}` }, WORDS.researcherLink) : "",
  );
}

// "Just now": the newest evidence, below the opening's cards. Each row jumps to its skill's section, where the same
// evidence is set apart.
function justNowRow(i: JustNowItem, first: boolean): HTMLElement {
  return h(
    "a",
    { class: `row${first ? " first" : ""}`, href: `#fresh-${i.skillId}`, "data-fresh-id": i.example.id, "data-testid": "sum-just-now-row" },
    h("span", { class: "what" }, i.example.title),
    h("span", { class: "where" }, `${i.skillId} ${i.skillTitle} · ${timeOf(i.example.at)}`),
    h("span", { class: "go" }, WORDS.justNowGo),
  );
}
function justNowBlock(jn: JustNow): HTMLElement {
  const [first, ...rest] = jn.items;
  return h(
    "section",
    { class: "sum-just-now", "data-testid": "sum-just-now", "aria-live": "polite" },
    h("p", { class: "label" }, h("span", { class: "live-dot" }), WORDS.justNow, h("span", { class: "lead" }, WORDS.justNowLead)),
    justNowRow(first!, true),
    rest.length > 0 ? h("details", { class: "more", "data-key": "just-now-more" }, h("summary", {}, WORDS.justNowMore(rest.length)), ...rest.map((i) => justNowRow(i, false))) : "",
  );
}

// A simulation with no summary yet (nothing interprets its record): what its record is gaining, as it happens.
export interface LiveRow {
  readonly id: string;
  readonly at: number;
  readonly page: string;
  readonly what: string;
}
export function renderLiveOnly(root: HTMLElement, name: string, recent: readonly LiveRow[], total: number, o: RenderOptions): void {
  root.replaceChildren(
    topBar(null, o),
    h("h2", {}, name),
    h("p", { class: "banner draft" }, WORDS.liveOnlyNote),
    h(
      "section",
      { class: "sum-just-now", "data-testid": "sum-just-now" },
      h("p", { class: "label" }, h("span", { class: "live-dot" }), WORDS.justNow, h("span", { class: "lead" }, WORDS.justNowLead)),
      ...(recent.length === 0
        ? [h("p", { class: "muted" }, WORDS.liveOnlyNone)]
        : recent.map((r, i) => h("div", { class: `row${i === 0 ? " first" : ""}`, "data-testid": "sum-just-now-row" }, h("span", { class: "what" }, r.what), h("span", { class: "where" }, `${r.page === "" ? "" : `${pageLabel(r.page)} · `}${timeOf(r.at)}`)))),
    ),
    h("p", { class: "muted" }, WORDS.liveOnlyTotal(total)),
  );
}

export function renderChooser(root: HTMLElement, asked: string | null, o: RenderOptions): void {
  root.replaceChildren(topBar(null, o), h("p", {}, asked === null ? "Choose a simulation above." : `There is no summary for “${asked}”. Choose a simulation above.`));
}

export function renderSummary(root: HTMLElement, v: SummaryView, o: RenderOptions): void {
  // Keep open accordions open across a live refresh.
  const open = new Set([...root.querySelectorAll<HTMLDetailsElement>("details[open][data-key]")].map((d) => d.dataset.key!));
  const kids: Child[] = [topBar(v.sim, o)];
  if (o.sample) kids.push(h("p", { class: "banner sample", "data-testid": "sum-sample" }, SAMPLE_BANNER));
  kids.push(h("p", { class: "banner draft", "data-testid": "sum-draft" }, DRAFT_BANNER));
  if (v.problems.length) kids.push(h("div", { class: "problems" }, ...v.problems.map((p) => h("p", {}, p))));
  const hd = v.headline;
  const big = (n: number | string): HTMLElement => h("b", { class: "big" }, String(n));
  if (hd.note !== null) kids.push(h("p", { class: "sum-headline", "data-testid": "sum-headline" }, hd.note));
  else {
    const head = h("div", { class: "sum-headline", "data-testid": "sum-headline" });
    head.append(h("p", { class: "lede" }, "Across ", big(hd.activities), hd.activities === 1 ? " activity, " : " activities, ", big(hd.placed), " of ", big(hd.total), " skills have been seen clearly enough to place on a level."));
    if (hd.strongest)
      head.append(
        h(
          "div",
          { class: "sum-callout" },
          node(icon("strongest")),
          h("div", {}, h("p", { class: "label" }, "The strongest so far"), ...hd.strongest.titles.map((t) => h("p", { class: "strong-skill" }, t)), h("p", { class: "strong-level" }, `${hd.strongest.plain} · rubric level: ${hd.strongest.level}`)),
        ),
      );
    if (hd.growing.length > 0)
      head.append(
        h(
          "div",
          { class: "sum-callout" },
          node(icon("growing")),
          h("div", {}, h("p", { class: "lede small" }, big(hd.growing.length), hd.growing.length === 1 ? " skill is growing over time:" : " skills are growing over time:"), h("ul", { class: "growing" }, ...hd.growing.map((t) => h("li", {}, t)))),
        ),
      );
    kids.push(head);
  }
  const jn = o.now === undefined || v.empty ? null : justNowOf(v, o.now, o.seen);
  if (jn && jn.items.length > 0) kids.push(justNowBlock(jn));
  if (!v.empty) {
    kids.push(h("div", { class: "sum-figures" }, ...v.highlights.map((x) => h("div", { class: "fig", "data-icon": x.icon }, node(icon(x.icon)), h("span", { class: "v" }, x.figure), h("span", { class: "k" }, x.label)))));
    kids.push(
      h(
        "p",
        { class: "muted sum-when" },
        `${v.header.firstAt !== null && v.header.lastAt !== null ? `${dayOf(v.header.firstAt)} to ${dayOf(v.header.lastAt)}` : ""} · `,
        v.header.pages.map((p) => `${p.label}${p.at === null ? "" : ` (${dayOf(p.at)})`}`).join(" → "),
      ),
    );
    kids.push(h("details", { class: "sum-how", "data-key": "how" }, h("summary", {}, WORDS.howToRead), ...WORDS.howToReadBody.map((p) => h("p", {}, p)), h("p", {}, h("strong", {}, `${WORDS.overTime}: `), WORDS.overTimeNote), h("p", { class: "muted" }, `Rules in use: ${v.header.rules}.`)));
    kids.push(h("h2", {}, WORDS.componentsHeading));
    for (const c of v.components) kids.push(componentBlock(c, v, o, jn));
  }
  root.replaceChildren();
  append(root, ...kids);
  for (const d of root.querySelectorAll<HTMLDetailsElement & { build?: () => void }>("details[data-key]")) {
    if (!open.has(d.dataset.key!)) continue;
    d.build?.();
    d.open = true;
  }
}
