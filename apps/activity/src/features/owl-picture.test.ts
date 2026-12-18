// @vitest-environment jsdom
// Plan 033, unit O2: the picture on the owl's card. It adds no word (its name is the alt text), shows large on a
// press, and is put away by a press or Escape.
import { afterEach, describe, expect, it } from "vitest";
import { buildOwlPicture } from "./owl-picture";

const PICTURE = { id: "wildfire-two-forests", src: "/resource-media/wildfire/2typesofforest.jpg", alt: "Two photos of forests." };
afterEach(() => {
  document.body.innerHTML = "";
});

describe("the owl card's picture", () => {
  it("is a button holding only the picture, named by its alt text", () => {
    const b = buildOwlPicture(PICTURE);
    expect(b.tagName).toBe("BUTTON");
    expect(b.dataset.picture).toBe(PICTURE.id);
    expect(b.textContent).toBe("");
    const img = b.querySelector("img")!;
    expect(img.getAttribute("src")).toBe(PICTURE.src);
    expect(img.getAttribute("alt")).toBe(PICTURE.alt);
  });

  it("shows large on a press, once; a press on the large picture puts it away", () => {
    const b = buildOwlPicture(PICTURE);
    document.body.append(b);
    b.click();
    b.click();
    const large = document.querySelectorAll<HTMLElement>('[data-testid="owl-picture-large"]');
    expect(large).toHaveLength(1);
    expect(large[0]!.querySelector("img")!.getAttribute("alt")).toBe(PICTURE.alt);
    expect(large[0]!.textContent).toBe("");
    large[0]!.click();
    expect(document.querySelector('[data-testid="owl-picture-large"]')).toBeNull();
  });

  it("Escape puts the large picture away, and only then stops listening", () => {
    const b = buildOwlPicture(PICTURE);
    document.body.append(b);
    b.click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    expect(document.querySelector('[data-testid="owl-picture-large"]')).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.querySelector('[data-testid="owl-picture-large"]')).toBeNull();
    expect(document.activeElement).toBe(b);
  });
});
