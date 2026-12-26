"use client";

import { Capacitor } from "@capacitor/core";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { getGoogleOAuthRedirectUrl } from "@/lib/auth-redirect";

export async function startGoogleOAuth(): Promise<void> {
  const isNativePlatform = Capacitor.isNativePlatform();
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: getGoogleOAuthRedirectUrl(window.location.origin, isNativePlatform),
      queryParams: { prompt: "select_account" },
      skipBrowserRedirect: isNativePlatform,
    },
  });

  if (error) throw error;
  if (isNativePlatform) {
    if (!data.url) throw new Error("Supabase did not return a Google authorization URL.");
    const { Browser } = await import("@capacitor/browser");
    await Browser.open({ url: data.url });
  }
}
