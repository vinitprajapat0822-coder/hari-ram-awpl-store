"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuthGate } from "@/components/auth/AuthGateProvider";

const BASE_PATH = "/hari-ram-awpl-store";
const LIVE_URL = "https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/";
const OFFLINE_CATALOG_URL = BASE_PATH + "/android-offline/offline.html";

type NetworkReason = "offline" | "network" | null;

function OfflineCatalogBanner({ reason, onRetry }: { reason: Exclude<NetworkReason, null>; onRetry: () => void }) {
  const offline = reason === "offline";
  return (
    <aside data-testid="offline-catalog-banner"
      className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+4.5rem)] z-[95] mx-auto flex max-w-2xl flex-wrap items-center gap-3 rounded-2xl border border-[#C69B3C]/35 bg-[#0D4C3C]/95 p-3 text-[#FAF8F5] shadow-[0_18px_48px_rgba(0,0,0,.36)] backdrop-blur-xl"
      role="status" aria-live="polite">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#C69B3C]/35 bg-white/10 text-[#C69B3C]" aria-hidden="true">!</span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-extrabold">{offline ? "Connection unavailable" : "The store could not complete a network request"}</p>
        <p className="mt-0.5 text-[11px] text-[#FAF8F5]/70">Browse the saved 147-SKU catalogue or retry the live store.</p>
      </div>
      <a href={OFFLINE_CATALOG_URL} className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#C69B3C]/45 bg-white/10 px-3 text-[11px] font-extrabold text-[#FAF8F5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C69B3C]">Offline catalogue</a>
      <button type="button" onClick={onRetry} className="min-h-10 rounded-xl bg-[#FAF8F5] px-3 text-[11px] font-black text-[#1A2E22] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C69B3C]">Retry now</button>
    </aside>
  );
}

function AuthRecoverySheet({ onClose, onRetry }: { onClose: () => void; onRetry: () => void }) {
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = () => Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])',
    ) ?? []).filter((element) => element.getClientRects().length > 0);
    focusable()[0]?.focus();

    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (!items.length) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialogRef.current)) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", keydown);
    return () => {
      window.removeEventListener("keydown", keydown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[310] grid place-items-center bg-black/75 p-4 backdrop-blur-md"
      data-testid="auth-recovery-backdrop"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="auth-recovery-title" tabIndex={-1} className="w-full max-w-md rounded-3xl border border-[#C69B3C]/35 bg-[#0D4C3C] p-5 text-[#FAF8F5] shadow-2xl">
        <p className="text-[10px] font-black tracking-[.18em] text-[#C69B3C]">SIGN-IN RECOVERY</p>
        <h2 id="auth-recovery-title" className="mt-2 text-lg font-black">Google sign-in did not finish</h2>
        <p className="mt-2 text-sm leading-6 text-[#FAF8F5]/75">The sign-in handoff was interrupted or the connection was lost. Your saved catalogue and cart remain on this device.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={onRetry} className="min-h-11 flex-1 rounded-xl bg-[#FAF8F5] px-4 text-xs font-black text-[#1A2E22]">Try sign-in again</button>
          <button type="button" onClick={onClose} className="min-h-11 rounded-xl border border-white/20 px-4 text-xs font-bold text-white">Close</button>
        </div>
      </section>
    </div>
  );
}

export default function NetworkRecoveryCenter() {
  const [reason, setReason] = useState<NetworkReason>(null);
  const [authRecoveryOpen, setAuthRecoveryOpen] = useState(false);
  const { openAuthGate } = useAuthGate();

  useEffect(() => {
    // Invalidate transport failures that were already in flight when connectivity changed.
    let networkEpoch = 0;
    const onOffline = () => {
      networkEpoch += 1;
      setReason("offline");
    };
    const onOnline = () => {
      networkEpoch += 1;
      setReason(null);
    };
    const onOAuthError = () => setAuthRecoveryOpen(true);
    const markNetworkFailure = (requestEpoch: number) => {
      if (requestEpoch !== networkEpoch) return;
      setReason((current) => current === "offline" ? current : "network");
    };
    const onResourceError = (event: Event) => {
      const target = event.target;
      const resourceUrl = target instanceof HTMLImageElement ? target.currentSrc || target.src
        : target instanceof HTMLScriptElement ? target.src
        : target instanceof HTMLLinkElement ? target.href : "";
      if (!resourceUrl) return;
      try {
        if (new URL(resourceUrl, window.location.href).origin === window.location.origin) markNetworkFailure(networkEpoch);
      } catch {
        // Ignore non-URL resources without exposing request details.
      }
    };
    const originalFetch = window.fetch;

    const wrappedFetch: typeof window.fetch = async (input, init) => {
      const requestEpoch = networkEpoch;
      let requestUrl = "";
      try {
        requestUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      } catch {
        // Ignore malformed request metadata; never log request URLs.
      }
      try {
        const response = await originalFetch.call(window, input, init);
        const sameOrigin = !requestUrl || (() => {
          try { return new URL(requestUrl, window.location.href).origin === window.location.origin; }
          catch { return false; }
        })();
        if (sameOrigin && response.status >= 500) markNetworkFailure(requestEpoch);
        else if (sameOrigin && response.ok && requestEpoch === networkEpoch) {
          setReason((current) => current === "network" ? null : current);
        }
        return response;
      } catch (error) {
        if (error instanceof TypeError && /fetch|network|load/i.test(error.message)) {
          markNetworkFailure(requestEpoch);
        }
        throw error;
      }
    };

    if (!navigator.onLine) onOffline();
    window.fetch = wrappedFetch;
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    window.addEventListener("hariram-google-oauth-error", onOAuthError);
    window.addEventListener("error", onResourceError, true);
    document.documentElement.dataset.networkRecoveryReady = "true";
    return () => {
      if (window.fetch === wrappedFetch) window.fetch = originalFetch;
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("hariram-google-oauth-error", onOAuthError);
      window.removeEventListener("error", onResourceError, true);
      delete document.documentElement.dataset.networkRecoveryReady;
    };
  }, []);

  const retryLiveStore = useCallback(() => {
    window.location.replace(LIVE_URL + "?network_retry=" + Date.now());
  }, []);
  const closeAuthRecovery = useCallback(() => setAuthRecoveryOpen(false), []);
  const retrySignIn = useCallback(() => {
    setAuthRecoveryOpen(false);
    openAuthGate("protected");
  }, [openAuthGate]);

  return (
    <>
      {reason && <OfflineCatalogBanner reason={reason} onRetry={retryLiveStore} />}
      {authRecoveryOpen && <AuthRecoverySheet onClose={closeAuthRecovery} onRetry={retrySignIn} />}
    </>
  );
}
