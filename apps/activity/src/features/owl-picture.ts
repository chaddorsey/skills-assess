// Plan 033, unit O2 (docs/completion/033-O2.md): the picture on the owl's question card. Its own small module (DOM
// only, no stage, no assets) so it can be tested without the owl.
//
// The picture is a button whose only content is the picture: its accessible name is the picture's alt text, so the
// card gains no word. Pressing it shows the picture large over the page; pressing that, or Escape, puts it away and
// returns focus to the card's picture. Styles are the card's (features/owl.ts OWL_CSS).
import type { OwlPicture } from "../actions/dispatcher";

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string>): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

export function buildOwlPicture(picture: OwlPicture): HTMLButtonElement {
  const button = el("button", { class: "owl-picture", type: "button", "data-testid": "owl-picture", "data-picture": picture.id });
  button.append(el("img", { src: picture.src, alt: picture.alt, draggable: "false" }));
  button.addEventListener("click", () => {
    if (document.querySelector(".owl-picture-large")) return;
    const large = el("button", { class: "owl-picture-large", type: "button", "data-testid": "owl-picture-large" });
    large.append(el("img", { src: picture.src, alt: picture.alt }));
    const close = (): void => {
      large.remove();
      document.removeEventListener("keydown", onKey, true);
      button.focus();
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") close();
    };
    large.addEventListener("click", close);
    document.addEventListener("keydown", onKey, true);
    document.body.append(large);
    large.focus();
  });
  return button;
}
