"use client";

import { useEffect, useState } from "react";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { Download, ExternalLink, RefreshCw, X } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { WEB_BUNDLE_VERSION } from "@/lib/app-version";

type AppVersionDocument = {
  latestWebVersion?: string;
  minNativeApkVersion?: string;
  apkDownloadUrl?: string;
};

const BASE_PATH = "/hari-ram-awpl-store";
const LATEST_APK_RELEASE_URL = "https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/releases/latest";
const VERSION_CACHE_KEY = "hariram-app-version-stale-v1";

function readCachedVersion(): AppVersionDocument | null {
  try {
    const raw = window.localStorage.getItem(VERSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppVersionDocument;
    if (typeof parsed.latestWebVersion !== "string") return null;
    return {
      latestWebVersion: parsed.latestWebVersion,
      minNativeApkVersion: typeof parsed.minNativeApkVersion === "string" ? parsed.minNativeApkVersion : "",
      apkDownloadUrl: typeof parsed.apkDownloadUrl === "string" ? parsed.apkDownloadUrl : "",
    };
  } catch {
    return null;
  }
}

function writeCachedVersion(value: AppVersionDocument) {
  try {
    window.localStorage.setItem(VERSION_CACHE_KEY, JSON.stringify({
      latestWebVersion: value.latestWebVersion,
      minNativeApkVersion: value.minNativeApkVersion ?? "",
      apkDownloadUrl: value.apkDownloadUrl ?? "",
      cachedAt: Date.now(),
    }));
  } catch {
    // Storage pressure or private browsing must not affect app startup.
  }
}

function compareVersions(left: string, right: string) {
  const a = left.split(".").map((part) => Number.parseInt(part, 10) || 0);
  const b = right.split(".").map((part) => Number.parseInt(part, 10) || 0);
  const length = Math.max(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

export default function AppUpdateBanner() {
  const { t } = useLanguage();
  const [webUpdate, setWebUpdate] = useState(false);
  const [apkUpdateUrl, setApkUpdateUrl] = useState("");
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let mounted = true;
    let appStateListener: PluginListenerHandle | undefined;

    const applyVersionData = async (versionData: AppVersionDocument) => {
      if (!mounted || typeof versionData.latestWebVersion !== "string") return;
      setWebUpdate(compareVersions(versionData.latestWebVersion, WEB_BUNDLE_VERSION) > 0);

      if (!Capacitor.isNativePlatform()) {
        setApkUpdateUrl("");
        return;
      }

      try {
        const { App } = await import("@capacitor/app");
        const appInfo = await App.getInfo();
        if (!mounted) return;
        const minimumApk = typeof versionData.minNativeApkVersion === "string" ? versionData.minNativeApkVersion : "";
        const downloadUrl = typeof versionData.apkDownloadUrl === "string" ? versionData.apkDownloadUrl : "";
        setApkUpdateUrl(minimumApk && downloadUrl && compareVersions(minimumApk, appInfo.version) > 0 ? downloadUrl : "");
      } catch {
        if (mounted) setApkUpdateUrl("");
      }
    };

    // Cached metadata paints first; the network revalidation never blocks cold start.
    const cachedVersion = readCachedVersion();
    if (cachedVersion) void applyVersionData(cachedVersion);

    const checkForUpdates = async () => {
      try {
        const response = await fetch(
          BASE_PATH + "/app-version.json?t=" + Date.now(),
          { cache: "no-store", headers: { "Cache-Control": "no-cache", Pragma: "no-cache" } },
        );
        if (!response.ok) return;
        const versionData = await response.json() as AppVersionDocument;
        if (!mounted || typeof versionData.latestWebVersion !== "string") return;
        writeCachedVersion(versionData);
        await applyVersionData(versionData);
      } catch {
        // The cached manifest remains available; update discovery never blocks cold start.
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void checkForUpdates();
    };

    void checkForUpdates();
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (Capacitor.isNativePlatform()) {
      void import("@capacitor/app")
        .then(({ App }) => App.addListener("appStateChange", ({ isActive }) => {
          if (isActive) void checkForUpdates();
        }))
        .then((listener) => {
          if (mounted) appStateListener = listener;
          else void listener.remove();
        })
        .catch(() => {
          // Native app-state notifications are optional; visibilitychange remains a fallback.
        });
    }

    return () => {
      mounted = false;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (appStateListener) void appStateListener.remove();
    };
  }, []);

  const refreshWebsite = async () => {
    const refreshTime = Date.now();
    const appScopePath = `${BASE_PATH}/`;

    try {
      if ("serviceWorker" in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        const appRegistrations = registrations.filter((registration) => {
          try {
            const scopePath = new URL(registration.scope).pathname;
            return scopePath === BASE_PATH || scopePath.startsWith(appScopePath);
          } catch {
            return false;
          }
        });
        await Promise.all(appRegistrations.map((registration) =>
          registration.update().catch(() => undefined)
        ));
      }
    } catch {
      // A service-worker update failure must not block the live refresh.
    }

    try {
      if ("caches" in window) {
        const cacheNames = await window.caches.keys();
        const appCacheNames = cacheNames.filter((name) => /hariram|hari-ram-awpl-store/i.test(name));
        await Promise.all(appCacheNames.map((name) => window.caches.delete(name)));
      }
    } catch {
      // A Cache API cleanup failure must not block the live refresh.
    }

    try {
      const response = await fetch(`${BASE_PATH}/app-version.json?refresh=${refreshTime}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
      });
      if (!response.ok) throw new Error("Could not refresh the app version manifest.");
      const refreshedVersion = await response.json() as AppVersionDocument;
      if (typeof refreshedVersion.latestWebVersion !== "string") {
        throw new Error("App version manifest is missing latestWebVersion.");
      }
    } catch {
      // The page reload remains the final source of the latest published bundle.
    }

    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set("_refresh", String(Date.now()));
    window.location.replace(nextUrl.toString());
  };

  if (dismissed || (!webUpdate && !apkUpdateUrl)) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+5.25rem)] z-[64] px-3">
      <section
        data-testid="app-update-banner"
        aria-live="polite"
        className="morphe-glass mx-auto flex max-w-xl items-start gap-3 rounded-2xl border border-white/15 bg-slate-950/80 p-3 text-white shadow-[0_12px_36px_rgba(0,0,0,.35)] backdrop-blur-2xl"
        style={{ pointerEvents: "auto" }}
      >
        <div className="min-w-0 flex-1 space-y-2">
          {webUpdate && (
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="flex min-w-0 flex-1 items-center gap-2"><RefreshCw size={14} className="shrink-0 text-teal-100" aria-hidden="true" />{t("appWebUpdateAvailable")}</span>
              <button type="button" data-testid="app-refresh-now" onClick={() => void refreshWebsite()} className="min-h-9 rounded-xl border border-teal-100/25 bg-teal-100/10 px-3 text-xs font-extrabold text-teal-50 transition-colors hover:bg-teal-100/20">{t("appRefreshNow")}</button>
              <a href={LATEST_APK_RELEASE_URL} target="_blank" rel="noopener noreferrer" data-testid="app-latest-apk-release" className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-white/15 px-3 text-[11px] font-bold text-white/80"><ExternalLink size={13} />{t("appLatestRelease")}</a>
            </div>
          )}
          {apkUpdateUrl && (
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="flex min-w-0 flex-1 items-center gap-2"><Download size={14} className="shrink-0 text-cyan-100" aria-hidden="true" />{t("appApkUpdateAvailable")}</span>
              <a href={apkUpdateUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center rounded-xl border border-cyan-100/25 bg-cyan-100/10 px-3 text-xs font-extrabold text-cyan-50 transition-colors hover:bg-cyan-100/20">{t("appDownloadApk")}</a>
              <a href={LATEST_APK_RELEASE_URL} target="_blank" rel="noopener noreferrer" data-testid="app-latest-apk-release" className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-white/15 px-3 text-[11px] font-bold text-white/80"><ExternalLink size={13} />{t("appLatestRelease")}</a>
            </div>
          )}
        </div>
        <button type="button" aria-label={t("appDismissUpdate")} title={t("appDismissUpdate")} onClick={() => setDismissed(true)} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white/70 transition-colors hover:bg-white/10 hover:text-white">
          <X size={16} aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
