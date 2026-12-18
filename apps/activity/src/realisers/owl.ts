// The owl's realisers (docs/completion/034-OWL.md). Imported only by ./index.ts.
//
// The owl is the page's capability, as the family is: it exists only when the URL carries `owl=1`. Each realiser
// decides synchronously, from the port:
//  - no port: refused, "this page has no owl";
//  - the owl could not be loaded: refused, naming why;
//  - `owlAsk` whose text is blank, or longer than OWL_QUESTION_MAX_CHARS: refused, naming the limit (the validator's
//    own limit for any text is TEXT_MAX_LENGTH; the card is smaller than that).
// Otherwise accepted, also while the owl is still loading (it then acts once it is there).
//
// What `done` means: owlAsk, the owl perched and the question card showing (or the ask cancelled or replaced);
// owlLeave, the owl gone. Neither waits for the student: the response is a record entry (`owl-response`) and the page
// predicate `owl.answered`.
import { OWL_QUESTION_MAX_CHARS, type ActionOf } from "@hazbot/contracts";
import { pictureById, pictureUrl } from "../pictures/allowlist";
import type { OwlHandle, OwlPicture, RealiserContext, RealiserResult, SignOrigin } from "./types";

export const NO_OWL = "this page has no owl";

const refuse = (reason: string): RealiserResult => ({ ok: false, reason });

function ask(name: "owlAsk" | "owlAskPicture", raw: string, picture: OwlPicture | undefined, context: RealiserContext): RealiserResult {
  const port = context.owl;
  if (!port) return refuse(NO_OWL);
  const why = port.blocked();
  if (why !== null) return refuse(why);
  const text = raw.trim();
  if (text === "") return refuse(`${name} is refused: the question is blank`);
  if (text.length > OWL_QUESTION_MAX_CHARS) return refuse(`${name} is refused: the question is longer than ${OWL_QUESTION_MAX_CHARS} characters`);
  const origin: SignOrigin = { seq: null };
  // The owl acts only once the dispatch is recorded, so the question never shows before its entry exists and the
  // card always knows the seq a response must name.
  let handle: OwlHandle | null = null;
  let cancelled = false;
  let started: (h: OwlHandle | null) => void = () => {};
  const done = new Promise<OwlHandle | null>((resolve) => (started = resolve)).then((h) => (h ? h.done : false));
  return {
    ok: true,
    done,
    recorded: (seq: number) => {
      origin.seq = seq;
      if (cancelled) return started(null);
      handle = port.ask(text, origin, picture);
      started(handle);
    },
    cancel: () => {
      cancelled = true;
      handle?.cancel();
    },
  };
}

export function createOwlRealisers() {
  return {
    owlAsk(action: ActionOf<"owlAsk">, context: RealiserContext): RealiserResult {
      return ask("owlAsk", action.text, undefined, context);
    },

    // Plan 033, unit O2: the same question with a picture of the allowlist above it. An ID the allowlist does not hold
    // is refused here, before anything is recorded, so no card shows a picture that is not there.
    owlAskPicture(action: ActionOf<"owlAskPicture">, context: RealiserContext): RealiserResult {
      if (!context.owl) return refuse(NO_OWL);
      const entry = pictureById(action.picture);
      if (entry === null) return refuse(`owlAskPicture is refused: no picture "${action.picture}" in the allowlist`);
      return ask("owlAskPicture", action.text, { id: entry.id, src: pictureUrl(entry), alt: entry.alt }, context);
    },

    owlLeave(_action: ActionOf<"owlLeave">, context: RealiserContext): RealiserResult {
      const port = context.owl;
      if (!port) return refuse(NO_OWL);
      const why = port.blocked();
      if (why !== null) return refuse(why);
      return { ok: true, done: port.leave() };
    },
  };
}
