// Plan 031, unit W6 (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, last section;
// docs/completion/031-W.md). The owner, 2026-12-14, verbatim: "From a Lab page, there should be a Back to the Activity
// page -- Next Page happens from there."
//
// What it is. On a page of a curriculum FACE that has no page order of its own (the Lab water model's a2p5 and a3p2:
// curricula/geo-flood-678/lab.ts; so no "Next page"), a control "Back to the Activity" in the place where "Next page"
// stands on the other pages (index.html `.page-change`: the gutter's bottom cell). Its press opens the flood page the
// Lab page belongs to (the face's `arcStages.places`, LAB_ACTIVITY_PAGES: a2p5 -> a2p6, a3p2 -> a3p4), on the
// simulation whose curriculum is the same curriculum WITH a page order (flood's; found in the registry, never by a page
// id), keeping every other parameter of the page's own address (not the merged defaults: the flood page merges its
// own). Next page then happens from that flood page.
//
// How a student reaches a Lab page today (read from the code): (1) by the Lab's own address, `?sim=lab&page=a2p5|a3p2`
// (sims/index.ts); no flood page links there (flood's page order skips the Lab pages, features/page-change.ts); (2) as a
// companion tab on flood's OPEN page (`companion=lab:a2p5,lab:a3p2`, features/companion.ts), where the page is flood's
// own and this control is not shown (the flood page's adapter has a page order). So the control is on (1) only.
//
// Words: "Back to the Activity" is the owner's own wording, approved as written (plan 031 W6). Nothing else is shown.
// It writes nothing into the Lab's record (the flood page has a record of its own and records its own arrival).
//
// The switch: `back=1`, in the Lab's defaults profile (defaults.ts); without it nothing here is created.
import type { Curriculum } from "@hazbot/contracts";
import { SIMS } from "../sims/index";

export const LAB_BACK_PARAM = "back";
export const labBackOn = (search: string): boolean => new URLSearchParams(search).get(LAB_BACK_PARAM) === "1";

// The owner's words (plan 031 W6), approved as written.
export const LAB_BACK_WORD = "Back to the Activity";

export interface LabBackTarget {
  // The simulation key whose curriculum has the page order (flood's).
  readonly sim: string;
  readonly page: string;
}

// Where "Back to the Activity" goes from `page` of a simulation whose curriculum is `curriculum`, or null: when the
// curriculum has its own page order (its pages have Next page), names no place for the page, or no registered simulation
// has the same curriculum with a page order holding that place. Pure but for the registry.
export function labBackTarget(curriculum: Pick<Curriculum, "id" | "pageOrder" | "arcStages"> | null | undefined, page: string, sims: Readonly<Record<string, { readonly curriculum?: Pick<Curriculum, "id" | "pageOrder"> | undefined }>> = SIMS): LabBackTarget | null {
  if (!curriculum || curriculum.pageOrder !== undefined) return null;
  const place = curriculum.arcStages?.places?.[page];
  if (place === undefined) return null;
  for (const [key, adapter] of Object.entries(sims)) {
    const c = adapter.curriculum;
    if (c !== undefined && c !== curriculum && c.id === curriculum.id && c.pageOrder?.includes(place) === true) return { sim: key, page: place };
  }
  return null;
}

// The address of the target: the page's own address with `sim` and `page` replaced, every other parameter kept in place.
export function labBackHref(address: string, target: LabBackTarget): string {
  const url = new URL(address);
  url.searchParams.set("sim", target.sim);
  url.searchParams.set("page", target.page);
  return url.toString();
}

export interface LabBackView {
  readonly el: HTMLElement;
  readonly target: LabBackTarget;
  readonly href: string;
  press(): void;
}

export function mountLabBack(o: {
  readonly search: string;
  readonly curriculum: Pick<Curriculum, "id" | "pageOrder" | "arcStages"> | null | undefined;
  readonly page: string;
  readonly host: HTMLElement;
  readonly debug: Record<string, unknown>;
  // The page's own address (default: window.location.href) and how to go there (default: location.assign).
  readonly address?: string;
  readonly go?: (href: string) => void;
}): LabBackView | null {
  if (!labBackOn(o.search)) return null;
  const target = labBackTarget(o.curriculum, o.page);
  if (target === null) {
    o.debug.labBackRefused = `back=1 is refused: page ${o.page} has a page order of its own or no activity page to return to`;
    return null;
  }
  const href = labBackHref(o.address ?? window.location.href, target);
  const go = o.go ?? ((h: string) => window.location.assign(h));
  const root = document.createElement("div");
  root.className = "page-change lab-back";
  root.dataset.testid = "lab-back";
  // Plan 031, unit W6 (smoke run 1, docs/completion/031-W-shots/lab-01-band-back.png: the owner's four words wrapped onto
  // two lines in `.page-change`'s 140 px): one line; the gutter cell is wide enough (about 170 px at 1280x800).
  root.style.maxWidth = "none";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "page-change-next";
  button.dataset.testid = "lab-back-button";
  button.dataset.target = `${target.sim}:${target.page}`;
  button.textContent = LAB_BACK_WORD;
  button.style.whiteSpace = "nowrap";
  root.append(button);
  o.host.append(root);
  const view: LabBackView = { el: root, target, href, press: () => go(href) };
  button.addEventListener("click", () => view.press());
  o.debug.labBack = { target, href };
  return view;
}
