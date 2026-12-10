// @vitest-environment jsdom
// Plan 004, unit S2 (K8): the `sim` and `page` URL parameters, the iframe's URL
// under public/sim/<key>/, and the stated error that starts nothing.
import { afterEach, describe, expect, it, vi } from "vitest";
import { RUNGS, rungQuery } from "./rungs/rungs";
import { bootSim, createSimFrame, resolveFrame, RUNG1_PARAMS, SIM_TITLE, simUrl } from "./sim-frame";
import { DEFAULT_SIM_KEY, simByKey } from "./sims/index";
import { wildfireAdapter } from "./sims/wildfire-model/adapter";

// The iframe URL main.ts built at the baseline (b6df0f4):
// createSimFrame(slot, rungQuery(RUNGS[0])) with simUrl = `/sim/index.html?${params}`.
const BASELINE_SRC = `/sim/index.html?${RUNG1_PARAMS}`;

afterEach(() => {
  document.body.replaceChildren();
});

// Boots as main.ts does, with a `start` that creates only the iframe.
const boot = (search: string) => {
  const root = document.createElement("div");
  document.body.append(root);
  const start = vi.fn((f: Extract<ReturnType<typeof resolveFrame>, { ok: true }>) =>
    createSimFrame(root, f.params, f.key, f.adapter.title),
  );
  const frame = bootSim(root, search, simByKey, start);
  return { root, start, frame };
};

describe("no parameters", () => {
  it("loads wildfire's first rung; the iframe URL is the baseline's apart from the sim/wildfire-model/ segment", () => {
    const { frame, start } = boot("");
    expect(start).toHaveBeenCalledOnce();
    const src = frame!.getAttribute("src")!;
    expect(src).toBe(`/sim/wildfire-model/index.html?${RUNG1_PARAMS}`);
    expect(src.replace("/sim/wildfire-model/", "/sim/")).toBe(BASELINE_SRC);
    expect(frame!.title).toBe(SIM_TITLE);
    expect(frame!.dataset.testid).toBe("sim-frame");
    expect(frame!.allow).toBe("fullscreen 'none'");
    expect(document.querySelectorAll("iframe")).toHaveLength(1);
  });

  it("resolves to the registry's default and the adapter's first page", () => {
    const r = resolveFrame("", simByKey);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.key).toBe(DEFAULT_SIM_KEY);
    expect(r.adapter).toBe(wildfireAdapter);
    expect(r.page).toBe(RUNGS[0]);
    expect(r.params).toBe(RUNG1_PARAMS);
    expect(resolveFrame("?sim=wildfire-model", simByKey)).toEqual(r);
  });

  it("simUrl's default key is the registry's default", () => {
    expect(simUrl("a=b")).toBe(`/sim/${DEFAULT_SIM_KEY}/index.html?a=b`);
  });
});

describe("page=<a wildfire rung id>", () => {
  it("loads that rung's parameters, for every rung", () => {
    for (const rung of RUNGS) {
      const r = resolveFrame(`?page=${rung.id}`, simByKey);
      expect(r.ok).toBe(true);
      if (!r.ok) continue;
      expect(r.page.id).toBe(rung.id);
      expect(r.params).toBe(rungQuery(rung));
    }
  });

  it("puts that rung's query in the iframe URL", () => {
    const rung = RUNGS.find((x) => rungQuery(x) !== rungQuery(RUNGS[0]!))!;
    const { frame } = boot(`?sim=wildfire-model&page=${rung.id}`);
    expect(frame!.getAttribute("src")).toBe(`/sim/wildfire-model/index.html?${rungQuery(rung)}`);
  });
});

describe("unknown values: a stated error, and nothing started", () => {
  const expectStatedError = (search: string, text: string) => {
    const { root, start, frame } = boot(search);
    expect(frame).toBeNull();
    expect(start).not.toHaveBeenCalled();
    expect(document.querySelectorAll("iframe")).toHaveLength(0);
    const err = root.querySelector('[data-testid="start-error"]')!;
    expect(err.getAttribute("role")).toBe("alert");
    expect(err.textContent).toBe(text);
    expect(root.children).toHaveLength(1);
  };

  // Plan 022, unit ER2 (named edit, P11: "sim-frame.test.ts (the message text)"), here and in the test after next: the
  // known simulations name evolution-readiness before lab. Old text: "Known simulations: wildfire-model, flooding-model,
  // connected-bio-spaces, lab." (three expectations).
  it("sim=nope", () => {
    expectStatedError("?sim=nope", 'Unknown simulation "nope". Known simulations: wildfire-model, flooding-model, connected-bio-spaces, evolution-readiness, lab.');
  });

  it("page=nope", () => {
    expectStatedError(
      "?page=nope",
      `Unknown page "nope" for the simulation "wildfire-model". Known pages: ${RUNGS.map((r) => r.id).join(", ")}.`,
    );
  });

  it("sim=nope with a valid page, and an empty sim or page", () => {
    expectStatedError(`?sim=nope&page=${RUNGS[0]!.id}`, 'Unknown simulation "nope". Known simulations: wildfire-model, flooding-model, connected-bio-spaces, evolution-readiness, lab.');
    expectStatedError("?sim=", 'Unknown simulation "". Known simulations: wildfire-model, flooding-model, connected-bio-spaces, evolution-readiness, lab.');
    expect(resolveFrame("?page=", simByKey)).toMatchObject({ ok: false, message: expect.stringContaining('Unknown page ""') });
  });
});
