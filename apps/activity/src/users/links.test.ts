// @vitest-environment jsdom
// Plan 029, unit DU4 (DU-D13): the three pages' addresses for one user, the links each page offers, the note for a
// user with no record of a simulation, and the user control's links (panel, report strip, view bar).
import { afterEach, describe, expect, it } from "vitest";
import { LINKS_FROM, noRecordNote, userLinks, userPageHref, userSuffix } from "./links";
import { mountUserControl } from "./control";
import type { UsersSession } from "./boot";
import type { UserId } from "./id";
import { USER_WORDS } from "./words";

const ID = "quiet-otter-lamp-42" as UserId;

describe("addresses", () => {
  it("each page, for one user and simulation; the activity's names no page (DU-D7)", () => {
    expect(userPageHref("summary", "flooding-model", ID)).toBe("./summary.html?sim=flooding-model&user=quiet-otter-lamp-42");
    expect(userPageHref("dashboard", "wildfire-model", ID)).toBe("./dashboard.html?sim=wildfire-model&user=quiet-otter-lamp-42");
    expect(userPageHref("activity", "lab", ID)).toBe("./?sim=lab&user=quiet-otter-lamp-42");
  });
  it("users=local is kept (a local user stays local); users=1 and other parameters are not carried", () => {
    expect(userSuffix(ID, "?sim=lab&users=local&page=a2p5")).toBe("&user=quiet-otter-lamp-42&users=local");
    expect(userSuffix(ID, "?users=1&defaults=on")).toBe("&user=quiet-otter-lamp-42");
  });
});

describe("userLinks", () => {
  // Plan 029, "Owner's answers (2026-12-11)", unit NB3 (named edit; was "... in a new tab, with the draft words"): the
  // words are approved as drafted.
  it("each page links to the two it is not, in a new tab, with the approved words", () => {
    expect(LINKS_FROM).toEqual({ activity: ["summary", "dashboard"], summary: ["dashboard", "activity"], dashboard: ["summary", "activity"] });
    const box = userLinks(document, "activity", "flooding-model", ID);
    const as = [...box.querySelectorAll("a")];
    expect(as.map((a) => [a.textContent, a.getAttribute("href"), a.target, a.rel, a.dataset.users])).toEqual([
      ["Summary", "./summary.html?sim=flooding-model&user=quiet-otter-lamp-42", "_blank", "noopener", "to-summary"],
      ["Researcher dashboard", "./dashboard.html?sim=flooding-model&user=quiet-otter-lamp-42", "_blank", "noopener", "to-dashboard"],
    ]);
    expect([...userLinks(document, "dashboard", "wildfire-model", ID).querySelectorAll("a")].map((a) => a.textContent)).toEqual(["Summary", "Activity"]);
    expect([...userLinks(document, "summary", "wildfire-model", ID).querySelectorAll("a")].map((a) => a.textContent)).toEqual(["Researcher dashboard", "Activity"]);
  });
});

describe("noRecordNote", () => {
  it("names the user and the simulation, and offers the simulations it has work in", () => {
    const p = noRecordNote(document, "dashboard", ID, "Wildfire", [{ sim: "flooding-model", label: "Flood" }], "?sim=wildfire-model&user=x");
    expect(p.textContent).toBe("quiet-otter-lamp-42 has no record of Wildfire yet. It has work in: Flood");
    const a = p.querySelector("a")!;
    expect([a.getAttribute("href"), a.dataset.sim]).toEqual(["./dashboard.html?sim=flooding-model&user=quiet-otter-lamp-42", "flooding-model"]);
  });
  it("with no other simulation, only the plain sentence", () => {
    const p = noRecordNote(document, "summary", ID, "Flood", []);
    expect(p.textContent).toBe("quiet-otter-lamp-42 has no record of Flood yet.");
    expect(p.querySelectorAll("a").length).toBe(0);
  });
});

// A session as users/boot.ts makes it, with only what the control reads.
function session(page: "activity" | "summary" | "dashboard", sim: string, view: boolean): UsersSession {
  return {
    user: { id: ID, record: () => null as never, content: () => null as never, marks: () => null, tabMarks: () => null, recordStorage: () => null, ...(view ? { view: { loaded: true, changed: () => false } } : {}) },
    store: { backing: view ? "shared" : "local", known: async () => [] } as never,
    debug: { status: () => ({ page, sim, refused: null }) } as never,
    linkFor: () => "",
    shareLink: () => "",
    adopt: () => {},
  };
}

describe("the user control's links (plan 029 DU4)", () => {
  afterEach(() => document.body.replaceChildren());
  const hrefs = (root: Element, sel: string): string[] => [...root.querySelectorAll(`${sel} a`)].map((a) => a.getAttribute("href")!);

  it("activity, live: the panel links to this user's summary and researcher dashboard", () => {
    const c = mountUserControl(session("activity", "flooding-model", false));
    expect(hrefs(c.root, '[data-users="panel"] [data-users="links"]')).toEqual(["./summary.html?sim=flooding-model&user=quiet-otter-lamp-42", "./dashboard.html?sim=flooding-model&user=quiet-otter-lamp-42"]);
    // Nothing else on the activity's bottom row in live mode.
    expect(c.root.querySelectorAll(':scope > [data-users="links"]').length).toBe(0);
  });

  it("activity, view: the bar links to both dashboards; its short words are there for narrow screens", () => {
    const c = mountUserControl(session("activity", "flooding-model", true));
    expect(hrefs(c.root, '[data-users="view-bar"] [data-users="links"]')).toEqual(["./summary.html?sim=flooding-model&user=quiet-otter-lamp-42", "./dashboard.html?sim=flooding-model&user=quiet-otter-lamp-42"]);
    expect(c.root.querySelector('[data-users="view-text"]')!.textContent).toBe(USER_WORDS["W-DU3-view"].replace("{id}", ID));
    expect(c.root.querySelector('[data-users="view-text-short"]')!.textContent).toBe(USER_WORDS["W-DU3-view-short"].replace("{id}", ID));
  });

  it("a dashboard, live: the other dashboard and the activity, beside the pill and in the panel", () => {
    const c = mountUserControl(session("dashboard", "wildfire-model", false), document.body, "report");
    const want = ["./summary.html?sim=wildfire-model&user=quiet-otter-lamp-42", "./?sim=wildfire-model&user=quiet-otter-lamp-42"];
    expect(hrefs(c.root, ':scope > [data-users="links"]')).toEqual(want);
    expect(hrefs(c.root, '[data-users="panel"] [data-users="links"]')).toEqual(want);
  });

  it("the summary, view: the researcher dashboard and the activity, in the compact bar", () => {
    const c = mountUserControl(session("summary", "flooding-model", true), document.body, "report");
    expect(hrefs(c.root, '[data-users="view-bar"] [data-users="links"]')).toEqual(["./dashboard.html?sim=flooding-model&user=quiet-otter-lamp-42", "./?sim=flooding-model&user=quiet-otter-lamp-42"]);
    expect(c.root.querySelectorAll('[data-users="view-text-short"]').length).toBe(0);
    expect(c.root.querySelectorAll(':scope > [data-users="links"]').length).toBe(0);
  });
});
