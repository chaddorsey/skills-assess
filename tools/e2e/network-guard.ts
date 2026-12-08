// Every Playwright test installs this (plan K10): any request that is not to
// localhost or Google Fonts is aborted and recorded, and the test fails.
//
// Google Fonts are served from a local copy (added 2026-12-06). The pages ask for Lato and Roboto
// Condensed from fonts.googleapis.com / fonts.gstatic.com. On a slow network (airplane wifi,
// 2026-12-06) a run-notes spec sat for 20 minutes; font requests were the only requests leaving
// the machine. Now: the first successful fetch of each font URL is saved under FONT_CACHE and
// every later request is answered from it, so the pages draw the same text with or without a
// network. With no copy and no network the request is aborted after FONT_FETCH_MS (not a
// violation) and the page falls back to a system font. The copy is outside the repository and is
// shared by every worktree; HAZBOT_FONT_CACHE moves it.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { BrowserContext, Route } from "@playwright/test";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);
const FONT_HOSTS = new Set(["fonts.googleapis.com", "fonts.gstatic.com"]);
const LOCAL_SCHEMES = new Set(["data:", "blob:", "about:"]);
const FONT_CACHE = process.env.HAZBOT_FONT_CACHE ?? join(homedir(), "Library", "Caches", "hazbot-e2e-fonts");
const FONT_FETCH_MS = 5_000;

export interface NetworkGuard {
  // Every request that was refused, as "METHOD url".
  readonly violations: string[];
}

function saveAtomically(path: string, data: string | Buffer): void {
  const tmp = `${path}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, data);
  renameSync(tmp, path);
}

async function serveFont(route: Route): Promise<void> {
  const key = createHash("sha1").update(route.request().url()).digest("hex");
  const bodyPath = join(FONT_CACHE, `${key}.body`);
  const metaPath = join(FONT_CACHE, `${key}.json`);
  let copy: { status: number; contentType: string; body: Buffer } | undefined;
  try {
    const meta = JSON.parse(readFileSync(metaPath, "utf8")) as { status: number; contentType: string };
    copy = { ...meta, body: readFileSync(bodyPath) };
  } catch {
    copy = undefined;
  }
  if (copy) {
    await route.fulfill({ status: copy.status, contentType: copy.contentType, body: copy.body, headers: { "access-control-allow-origin": "*" } });
    return;
  }
  try {
    const response = await route.fetch({ timeout: FONT_FETCH_MS });
    const body = await response.body();
    if (response.ok()) {
      mkdirSync(FONT_CACHE, { recursive: true });
      saveAtomically(bodyPath, body);
      saveAtomically(metaPath, JSON.stringify({ status: response.status(), contentType: response.headers()["content-type"] ?? "" }));
    }
    await route.fulfill({ response, body });
  } catch {
    await route.abort("internetdisconnected").catch(() => {});
  }
}

export async function installNetworkGuard(context: BrowserContext): Promise<NetworkGuard> {
  const violations: string[] = [];
  await context.route("**/*", async (route) => {
    const request = route.request();
    let url: URL | undefined;
    try {
      url = new URL(request.url());
    } catch {
      url = undefined;
    }
    if (url && FONT_HOSTS.has(url.hostname)) {
      await serveFont(route);
    } else if (url && (LOCAL_SCHEMES.has(url.protocol) || LOCAL_HOSTS.has(url.hostname))) {
      await route.continue();
    } else {
      violations.push(`${request.method()} ${request.url()}`);
      await route.abort("blockedbyclient");
    }
  });
  return { violations };
}
