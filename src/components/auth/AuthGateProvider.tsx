"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import type { PluginListenerHandle } from "@capacitor/core";
import type { User } from "@supabase/supabase-js";
import { parseNativeOAuthCallback } from "@/lib/auth-redirect";
import { beginNativeGoogleOAuthCallback, rejectNativeGoogleOAuth, resolveNativeGoogleOAuth } from "@/lib/google-oauth";

const AuthGateModal = dynamic(() => import("@/components/auth/AuthGateModal"), { ssr: false });

export type AuthGateReason = "checkout" | "enquiry" | "tracking" | "protected";

type AuthGateContextValue = {
  user: User | null;
  authReady: boolean;
  modalOpen: boolean;
  reason: AuthGateReason;
  openAuthGate: (reason?: AuthGateReason) => void;
  closeAuthGate: () => void;
  signOut: () => Promise<void>;
};

const AuthGateContext = createContext<AuthGateContextValue | null>(null);

export function useAuthGate() {
  const value = useContext(AuthGateContext);
  if (!value) throw new Error("useAuthGate must be used inside AuthGateProvider");
  return value;
}

export default function AuthGateProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState<AuthGateReason>("protected");

  useEffect(() => {
    document.documentElement.dataset.authReady = authReady ? "true" : "false";
    return () => {
      delete document.documentElement.dataset.authReady;
    };
  }, [authReady]);

  useEffect(() => {
    const configured = Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL
      && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    );
    if (!configured) {
      queueMicrotask(() => setAuthReady(true));
      return;
    }

    let active = true;
    let unsubscribe: (() => void) | null = null;
    let appUrlListener: PluginListenerHandle | null = null;
    let idleHandle: number | null = null;
    let timerHandle: number | null = null;

    const initializeAuth = async (isNativePlatform: boolean) => {
      try {
        const { getSupabaseBrowserClient } = await import("@/lib/supabase");
        if (!active) return;
        const client = getSupabaseBrowserClient();
        const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
          if (!active) return;
          setUser(session?.user ?? null);
          setAuthReady(true);
          if (session?.user) setModalOpen(false);
        });
        unsubscribe = () => listener.subscription.unsubscribe();

        // Install the native URL listener before waiting on initial session
        // hydration. A fast tap on the login screen must not race the callback.
        if (isNativePlatform) {
          const { App } = await import("@capacitor/app");
          const handledOAuthCallbacks = new Set<string>();
          const completeOAuthReturn = async (rawUrl: string) => {
            const callback = parseNativeOAuthCallback(rawUrl);
            if (!callback) return;
            const callbackIdentity = callback.code ?? callback.accessToken ?? callback.error;
            if (callbackIdentity && handledOAuthCallbacks.has(callbackIdentity)) return;
            if (callbackIdentity) handledOAuthCallbacks.add(callbackIdentity);
            beginNativeGoogleOAuthCallback();

            try {
              if (callback.error) throw new Error(callback.error);

              if (callback.code) {
                const { error: exchangeError } = await client.auth.exchangeCodeForSession(callback.code);
                if (exchangeError) throw exchangeError;
              } else if (callback.accessToken && callback.refreshToken) {
                const { error: sessionError } = await client.auth.setSession({
                  access_token: callback.accessToken,
                  refresh_token: callback.refreshToken,
                });
                if (sessionError) throw sessionError;
              } else {
                throw new Error("Google sign-in callback is missing a PKCE code or access/refresh token pair.");
              }

              resolveNativeGoogleOAuth();
              const { Browser } = await import("@capacitor/browser");
              await Browser.close().catch(() => undefined);
            } catch (cause) {
              rejectNativeGoogleOAuth(cause);
              const { Browser } = await import("@capacitor/browser");
              await Browser.close().catch(() => undefined);
            }
          };

          appUrlListener = await App.addListener("appUrlOpen", ({ url }) => {
            void completeOAuthReturn(url);
          });
          const launch = await App.getLaunchUrl();
          if (launch?.url) void completeOAuthReturn(launch.url);
        }

        const { data, error } = await client.auth.getSession();
        if (active) {
          if (!error) setUser(data.session?.user ?? null);
          setAuthReady(true);
        }
      } catch {
        if (active) setAuthReady(true);
      }
    };

    const startAuth = async () => {
      try {
        const { Capacitor } = await import("@capacitor/core");
        if (!active) return;
        if (Capacitor.isNativePlatform()) {
          // Register the deep-link listener before a user can launch the browser.
          void initializeAuth(true);
          return;
        }
      } catch {
        // Continue with the browser auth bootstrap if native detection is unavailable.
      }

      const scheduler = window as Window & {
        requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
        cancelIdleCallback?: (handle: number) => void;
      };
      idleHandle = scheduler.requestIdleCallback?.(() => { void initializeAuth(false); }, { timeout: 1500 }) ?? null;
      timerHandle = idleHandle === null ? window.setTimeout(() => { void initializeAuth(false); }, 250) : null;
    };

    void startAuth();

    return () => {
      active = false;
      const scheduler = window as Window & { cancelIdleCallback?: (handle: number) => void };
      if (idleHandle !== null) scheduler.cancelIdleCallback?.(idleHandle);
      if (timerHandle !== null) window.clearTimeout(timerHandle);
      unsubscribe?.();
      if (appUrlListener) void appUrlListener.remove();
    };
  }, []);

  const openAuthGate = useCallback((nextReason: AuthGateReason = "protected") => {
    setReason(nextReason);
    setModalOpen(true);
  }, []);
  const closeAuthGate = useCallback(() => setModalOpen(false), []);
  const signOut = useCallback(async () => {
    try {
      const { getSupabaseBrowserClient } = await import("@/lib/supabase");
      const { error } = await getSupabaseBrowserClient().auth.signOut();
      if (error) throw error;
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthGateContextValue>(() => ({
    user, authReady, modalOpen, reason, openAuthGate, closeAuthGate, signOut,
  }), [user, authReady, modalOpen, reason, openAuthGate, closeAuthGate, signOut]);

  return (
    <AuthGateContext.Provider value={value}>
      {children}
      {modalOpen ? <AuthGateModal /> : null}
    </AuthGateContext.Provider>
  );
}
