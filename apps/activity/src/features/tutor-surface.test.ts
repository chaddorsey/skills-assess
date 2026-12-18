// @vitest-environment jsdom
// Plan 033, unit T1 (docs/completion/033-T1.md): the tutor surface. It exists only with a tutor route; it says whose
// words it shows; provider text is shown as text, never interpreted; a picture comes only from the page's allowlist;
// it folds and closes, and a new message opens it again.
import { afterEach, describe, expect, it } from "vitest";
import { TUTOR_HEADING, TUTOR_MAX_MESSAGES, TUTOR_TEXT_MAX_CHARS, mountTutorSurface, tutorRouteOf } from "./tutor-surface";

const ANCHOR = () => ({ x: 300, y: 16, width: 600, height: 700 });
const q = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(`[data-testid="${sel}"]`);
afterEach(() => {
  document.body.innerHTML = "";
  document.head.innerHTML = "";
});

describe("which sessions have a tutor surface", () => {
  it("a recorded partner transport, or a live Learn route the session may use; otherwise none", () => {
    expect(tutorRouteOf({ transport: "recorded", delivery: false }, false)).toBe("recorded");
    expect(tutorRouteOf({ transport: "none", delivery: true }, true)).toBe("live");
    expect(tutorRouteOf({ transport: "recorded", delivery: true }, true)).toBe("live");
    expect(tutorRouteOf({ transport: "none", delivery: false }, true)).toBeNull();
    expect(tutorRouteOf({ transport: "none", delivery: true }, false)).toBeNull();
    expect(tutorRouteOf({ transport: "none", delivery: false }, false)).toBeNull();
  });
});

describe("the tutor surface", () => {
  it("is hidden until its first message, then shows it under a heading that names the ForeverLearning tutor and its source", () => {
    const s = mountTutorSurface({ anchor: ANCHOR });
    expect(q("tutor-surface")!.hidden).toBe(true);
    expect(s.status()).toMatchObject({ messages: 0, box: null });
    s.show({ text: "What else changed between your two runs?", source: "recorded" });
    expect(q("tutor-surface")!.hidden).toBe(false);
    expect(q("tutor-title")!.textContent).toBe(TUTOR_HEADING);
    expect(TUTOR_HEADING).toMatch(/ForeverLearning/);
    expect(q("tutor-text")!.textContent).toBe("What else changed between your two runs?");
    expect(q("tutor-source")!.textContent).toBe("recorded, not live");
    s.show({ text: "A live reply.", source: "live" });
    expect([...document.querySelectorAll('[data-testid="tutor-source"]')].map((e) => e.textContent)).toEqual(["recorded, not live", "live"]);
    expect(q("tutor-surface")!.style.left).toBe("308px");
    expect(q("tutor-surface")!.style.top).toBe("24px");
  });

  it("shows provider text as text: markup, links, scripts and styles are characters, not elements", () => {
    const s = mountTutorSurface({ anchor: ANCHOR });
    const hostile = '<img src=x onerror="window.__pwned=1"><script>window.__pwned=2</script><a href="https://evil.test">click</a> **bold** <style>*{display:none}</style>';
    s.show({ text: hostile, source: "live" });
    const text = q("tutor-text")!;
    expect(text.textContent).toBe(hostile);
    expect(text.children).toHaveLength(0);
    const body = q("tutor-body")!;
    expect(body.querySelectorAll("img, script, a, style, iframe")).toHaveLength(0);
    expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
  });

  it("a picture is shown only by an allowlist ID, with its alt text; an address or an unknown ID shows nothing", () => {
    const s = mountTutorSurface({ anchor: ANCHOR });
    s.show({ text: "Look at these two photos.", source: "recorded", picture: "wildfire-two-forests" });
    const img = q<HTMLImageElement>("tutor-picture")!;
    expect(img.getAttribute("src")).toBe("/resource-media/wildfire/2typesofforest.jpg");
    expect(img.getAttribute("alt")).toMatch(/Two photos of forests/);
    s.show({ text: "No picture.", source: "live", picture: "https://evil.test/x.png" });
    s.show({ text: "No picture either.", source: "live", picture: "no-such-picture" });
    expect(document.querySelectorAll('[data-testid="tutor-picture"]')).toHaveLength(1);
  });

  it("folds to its heading and back; closes; a new message opens it again", () => {
    const s = mountTutorSurface({ anchor: ANCHOR });
    s.show({ text: "One.", source: "recorded" });
    const fold = q<HTMLButtonElement>("tutor-fold")!;
    fold.click();
    expect(s.status().folded).toBe(true);
    expect(fold.getAttribute("aria-expanded")).toBe("false");
    expect(q("tutor-surface")!.hasAttribute("data-folded")).toBe(true);
    fold.click();
    expect(s.status().folded).toBe(false);
    q<HTMLButtonElement>("tutor-close")!.click();
    expect(q("tutor-surface")!.hidden).toBe(true);
    expect(s.status()).toMatchObject({ closed: true, box: null });
    s.show({ text: "Two.", source: "recorded" });
    expect(q("tutor-surface")!.hidden).toBe(false);
    expect(s.status()).toMatchObject({ closed: false, messages: 2 });
  });

  it("ignores an empty message, cuts a very long one, keeps only the latest few, and is gone when disposed", () => {
    const s = mountTutorSurface({ anchor: ANCHOR });
    s.show({ text: "   ", source: "live" });
    expect(q("tutor-surface")!.hidden).toBe(true);
    s.show({ text: "x".repeat(TUTOR_TEXT_MAX_CHARS + 500), source: "live" });
    expect(q("tutor-text")!.textContent).toHaveLength(TUTOR_TEXT_MAX_CHARS);
    for (let i = 0; i < TUTOR_MAX_MESSAGES + 3; i++) s.show({ text: `m${i}`, source: "live" });
    expect(document.querySelectorAll('[data-testid="tutor-message"]')).toHaveLength(TUTOR_MAX_MESSAGES);
    s.dispose();
    expect(q("tutor-surface")).toBeNull();
    expect(document.getElementById("hazbot-tutor-style")).toBeNull();
  });
});
