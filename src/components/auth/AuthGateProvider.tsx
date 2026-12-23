"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import AuthGateModal from "@/components/auth/AuthGateModal";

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
    const configured = Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL
      && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    );
    if (!configured) {
      queueMicrotask(() => setAuthReady(true));
      return;
    }

    let active = true;
    let client: ReturnType<typeof getSupabaseBrowserClient>;
    try {
      client = getSupabaseBrowserClient();
    } catch {
      queueMicrotask(() => setAuthReady(true));
      return;
    }

    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setAuthReady(true);
      if (session?.user) setModalOpen(false);
    });

    void client.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (!error) setUser(data.session?.user ?? null);
      setAuthReady(true);
    }).catch(() => {
      if (active) setAuthReady(true);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const openAuthGate = useCallback((nextReason: AuthGateReason = "protected") => {
    setReason(nextReason);
    setModalOpen(true);
  }, []);
  const closeAuthGate = useCallback(() => setModalOpen(false), []);
  const signOut = useCallback(async () => {
    try {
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
      <AuthGateModal />
    </AuthGateContext.Provider>
  );
}
