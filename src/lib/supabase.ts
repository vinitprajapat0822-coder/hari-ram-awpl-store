"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type StorageMode = "local" | "session";

let browserClient: SupabaseClient | null = null;

function getStorageMode(): StorageMode {
  return window.localStorage.getItem("hr-auth-remember") === "false"
    ? "session"
    : "local";
}

function getActiveStorage(): Storage {
  return getStorageMode() === "local" ? window.localStorage : window.sessionStorage;
}

const authStorage = {
  getItem(key: string) {
    return getActiveStorage().getItem(key);
  },
  setItem(key: string, value: string) {
    getActiveStorage().setItem(key, value);
  },
  removeItem(key: string) {
    getActiveStorage().removeItem(key);
  },
};

/**
 * Move the current Supabase session and PKCE verifier when the user changes
 * the remember preference. The storage adapter stays attached to the same
 * client so global auth listeners (including the account drawer) remain live.
 */
export function setAuthRememberPreference(rememberMe: boolean) {
  if (typeof window === "undefined") return;

  const previousMode = getStorageMode();
  const nextMode: StorageMode = rememberMe ? "local" : "session";
  if (previousMode !== nextMode) {
    const source = previousMode === "local" ? window.localStorage : window.sessionStorage;
    const destination = nextMode === "local" ? window.localStorage : window.sessionStorage;
    const keys: string[] = [];
    for (let index = 0; index < source.length; index += 1) {
      const key = source.key(index);
      if (key?.startsWith("sb-")) keys.push(key);
    }
    for (const key of keys) {
      const value = source.getItem(key);
      if (value !== null) destination.setItem(key, value);
      source.removeItem(key);
    }
  }

  window.localStorage.setItem("hr-auth-remember", rememberMe ? "true" : "false");
}

export function getSupabaseBrowserClient(): SupabaseClient {
  if (typeof window === "undefined") {
    throw new Error("Authentication is available only in the browser.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Customer sign-in is not configured yet. The store owner must connect the Supabase project."
    );
  }

  if (!browserClient) {
    browserClient = createClient(url, anonKey, {
      auth: {
        flowType: "pkce",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: authStorage,
      },
    });
  }

  return browserClient;
}
