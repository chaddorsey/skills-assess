// Plan 033, unit D1 (docs/completion/033-D1.md): the server code stays on the server. Nothing the page loads imports
// the guidance server folder or the API router, and no name of a secret appears in the page's source outside them.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SERVER_DIRS = ["guidance/server", "server", "users/server"].map((d) => path.join(SRC, d) + path.sep);
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? files(p) : /\.ts$/.test(n) ? [p] : [];
  });
}
const pageFiles = files(SRC).filter((f) => !SERVER_DIRS.some((d) => f.startsWith(d)) && !/\.test\.ts$/.test(f));

describe("the guidance server's boundary", () => {
  it("no page module imports guidance/server or the API router", () => {
    const offenders = pageFiles.filter((f) => /from\s+"[^"]*(guidance\/server|\/server\/route|\.\/server\/)[^"]*"/.test(readFileSync(f, "utf8")) || /import\("[^"]*(guidance\/server|server\/route)[^"]*"\)/.test(readFileSync(f, "utf8")));
    expect(offenders.map((f) => path.relative(SRC, f))).toEqual([]);
  });

  it("no page module names a server secret or the provider's address", () => {
    // (Unit C1, a named edit: the stand-in's key and origin joined the list.)
    const names = /FL_API_KEY|GUIDANCE_REVIEW_CODE|developers-api\.foreverlearning|OPENAI_API_KEY|api\.openai\.com/;
    expect(pageFiles.filter((f) => names.test(readFileSync(f, "utf8"))).map((f) => path.relative(SRC, f))).toEqual([]);
  });

  it("the check can see: the server folder itself does name them", () => {
    expect(files(path.join(SRC, "guidance/server")).some((f) => /FL_API_KEY/.test(readFileSync(f, "utf8")))).toBe(true);
    expect(pageFiles.length).toBeGreaterThan(300);
  });
});
