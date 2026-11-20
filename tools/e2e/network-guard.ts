// Every Playwright test installs this (plan K10): any request that is not to
// localhost or Google Fonts is aborted and recorded, and the test fails.
import type { BrowserContext } from "@playwright/test";

const ALLOWED_HOSTS = new Set(["localhost", "127.0.0.1", "fonts.googleapis.com", "fonts.gstatic.com"]);
const LOCAL_SCHEMES = new Set(["data:", "blob:", "about:"]);

export interface NetworkGuard {
  // Every request that was refused, as "METHOD url".
  readonly violations: string[];
}

export async function installNetworkGuard(context: BrowserContext): Promise<NetworkGuard> {
  const violations: string[] = [];
  await context.route("**/*", async (route) => {
    const request = route.request();
    let allowed = false;
    try {
      const url = new URL(request.url());
      allowed = LOCAL_SCHEMES.has(url.protocol) || ALLOWED_HOSTS.has(url.hostname);
    } catch {
      allowed = false;
    }
    if (allowed) {
      await route.continue();
    } else {
      violations.push(`${request.method()} ${request.url()}`);
      await route.abort("blockedbyclient");
    }
  });
  return { violations };
}
