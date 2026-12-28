import { expect, test } from "@playwright/test";

const APP = "/hari-ram-awpl-store/";

test("Refresh Now cleans app-owned caches, re-fetches app-version.json and reloads with cache busting", async ({ page }) => {
  const manifestRequests: string[] = [];
  await page.addInitScript(() => {
    const key = "__hariramRefreshAudit";
    const read = () => JSON.parse(window.sessionStorage.getItem(key) || '{"updated":0,"outOfScopeUpdated":0,"unregistered":0,"refreshCacheMode":"","deleted":[]}');
    const write = (patch: Record<string, unknown>) => window.sessionStorage.setItem(key, JSON.stringify({ ...read(), ...patch }));
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        getRegistrations: async () => [
          {
            scope: window.location.origin + "/hari-ram-awpl-store/",
            update: async () => { const audit = read(); write({ updated: Number(audit.updated) + 1 }); },
            unregister: async () => { const audit = read(); write({ unregistered: Number(audit.unregistered) + 1 }); return true; },
          },
          {
            scope: window.location.origin + "/another-site/",
            update: async () => { const audit = read(); write({ outOfScopeUpdated: Number(audit.outOfScopeUpdated) + 1 }); },
            unregister: async () => { const audit = read(); write({ outOfScopeUnregistered: Number(audit.outOfScopeUnregistered) + 1 }); return true; },
          },
        ],
      },
    });
    Object.defineProperty(window, "caches", {
      configurable: true,
      value: {
        keys: async () => ["hari-ram-awpl-store-precache-v1", "unrelated-site-cache"],
        delete: async (name: string) => {
          const audit = read();
          write({ deleted: [...audit.deleted, name] });
          return true;
        },
      },
    });
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const requestUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (requestUrl.includes("app-version.json?refresh=")) {
        const headers = new Headers(init?.headers);
        write({
          refreshCacheMode: init?.cache ?? (input instanceof Request ? input.cache : "default"),
          refreshCacheControl: headers.get("Cache-Control"),
          refreshPragma: headers.get("Pragma"),
        });
      }
      return originalFetch(input, init);
    };
  });

  await page.route("**/app-version.json**", async (route) => {
    manifestRequests.push(route.request().url());
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "cache-control": "no-store" },
      body: JSON.stringify({
        latestWebVersion: "1.13.0",
        minNativeApkVersion: "1.0.0",
        apkDownloadUrl: "https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/releases/latest/download/hari-ram-awpl-store.apk",
      }),
    });
  });

  await page.goto(APP);
  const banner = page.getByTestId("app-update-banner");
  await expect(banner).toBeVisible();
  await expect(banner).toContainText("New update available");
  await expect.poll(() => manifestRequests.some((url) => /app-version\.json\?t=\d+$/.test(url))).toBe(true);
  await expect(banner.getByRole("button", { name: "Refresh Now" })).toBeVisible();
  await expect(banner.getByTestId("app-latest-apk-release")).toHaveAttribute("href", "https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/releases/latest");
  await expect(banner.getByTestId("app-latest-apk-release")).toContainText("Download Latest APK");

  const refreshed = page.waitForURL(/_refresh=\d+/);
  await banner.getByTestId("app-refresh-now").click();
  await refreshed;

  await expect.poll(() => manifestRequests.some((url) => /app-version\.json\?refresh=\d+$/.test(url))).toBe(true);
  await expect.poll(() => page.evaluate(() => JSON.parse(sessionStorage.getItem("__hariramRefreshAudit") || "{}"))).toMatchObject({
    updated: 1,
    outOfScopeUpdated: 0,
    unregistered: 0,
    refreshCacheMode: "no-store",
    refreshCacheControl: "no-cache",
    refreshPragma: "no-cache",
    deleted: ["hari-ram-awpl-store-precache-v1"],
  });
  await expect(page.getByTestId("header-cart-link")).toBeVisible();
});

test("AppUpdateBanner can be dismissed without blocking the page", async ({ page }) => {
  let requests = 0;
  await page.route("**/app-version.json**", async (route) => {
    requests += 1;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        latestWebVersion: "1.13.0",
        minNativeApkVersion: "1.0.0",
        apkDownloadUrl: "https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/releases/latest/download/hari-ram-awpl-store.apk",
      }),
    });
  });

  await page.goto(APP);
  const banner = page.getByTestId("app-update-banner");
  await expect(banner).toBeVisible();
  await expect(banner).not.toContainText("New APK available");
  await banner.getByRole("button", { name: "Dismiss update notice" }).click();
  await expect(banner).toHaveCount(0);
  await expect(page.getByTestId("header-cart-link")).toBeVisible();
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect.poll(() => requests).toBeGreaterThanOrEqual(2);
  await expect(banner).toHaveCount(0);
});

test("cached app version is rendered immediately when the manifest cannot be fetched", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("hariram-app-version-stale-v1", JSON.stringify({
      latestWebVersion: "999.0.0",
      minNativeApkVersion: "",
      apkDownloadUrl: "",
      cachedAt: 1,
    }));
  });
  await page.route("**/app-version.json**", (route) => route.abort("failed"));
  await page.goto(APP);
  await expect(page.getByTestId("app-update-banner")).toContainText("New update available");
  await expect(page.getByTestId("header-cart-link")).toBeVisible();
});
