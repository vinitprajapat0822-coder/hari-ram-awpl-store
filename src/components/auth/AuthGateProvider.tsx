"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import type { User } from "@supabase/supabase-js";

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

// Keep the Supabase client and sign-in dialog out of the initial storefront bundle.
export default function AuthGateProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [reason, setReason] = useState<AuthGateReason>("protected");

  useEffect(() => {
    // Expose only the readiness state needed by document-level layout/scroll
    // restoration. The protected-route gate can replace its placeholder main
    // after the saved Supabase session resolves.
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
    const initializeAuth = () => {
      void import("@/lib/supabase").then(({ getSupabaseBrowserClient }) => {
        if (!active) return;
        const client = getSupabaseBrowserClient();
        const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
          if (!active) return;
          setUser(session?.user ?? null);
          setAuthReady(true);
          if (session?.user) setModalOpen(false);
        });
        unsubscribe = () => listener.subscription.unsubscribe();

        void client.auth.getSession().then(({ data, error }) => {
          if (!active) return;
          if (!error) setUser(data.session?.user ?? null);
          setAuthReady(true);
        }).catch(() => {
          if (active) setAuthReady(true);
        });
      }).catch(() => {
        if (active) setAuthReady(true);
      });
    };

    const scheduler = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    const idleHandle = scheduler.requestIdleCallback?.(initializeAuth, { timeout: 1500 }) ?? null;
    const timerHandle = idleHandle === null ? window.setTimeout(initializeAuth, 250) : null;

    return () => {
      active = false;
      if (idleHandle !== null) scheduler.cancelIdleCallback?.(idleHandle);
      if (timerHandle !== null) window.clearTimeout(timerHandle);
      unsubscribe?.();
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
      await getSupabaseBrowserClient().auth.signOut();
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
