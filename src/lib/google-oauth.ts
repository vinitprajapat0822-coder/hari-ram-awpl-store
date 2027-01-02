"use client";

import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { getGoogleOAuthRedirectUrl } from "@/lib/auth-redirect";

import { GoogleOAuthError, getGoogleOAuthErrorKind } from "@/lib/google-oauth-errors";
export { GoogleOAuthError, getGoogleOAuthErrorKind, getGoogleOAuthErrorTranslationKey } from "@/lib/google-oauth-errors";
export type { GoogleOAuthErrorKind } from "@/lib/google-oauth-errors";

type PendingNativeAttempt = {
  resolve: () => void;
  reject: (error: GoogleOAuthError) => void;
  browserListener: PluginListenerHandle | null;
  cancelTimer: number | null;
  timeoutTimer: number | null;
  callbackInProgress: boolean;
};

let pendingNativeAttempt: PendingNativeAttempt | null = null;

function makeGoogleOAuthError(error: unknown): GoogleOAuthError {
  return new GoogleOAuthError(
    getGoogleOAuthErrorKind(error),
    error instanceof Error ? error.message : String(error ?? "Google OAuth failed"),
  );
}

function settleNativeAttempt(error?: GoogleOAuthError) {
  const attempt = pendingNativeAttempt;
  if (!attempt) {
    if (error && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("hariram-google-oauth-error", { detail: { kind: error.kind } }));
    }
    return;
  }
  pendingNativeAttempt = null;
  if (attempt.cancelTimer !== null) window.clearTimeout(attempt.cancelTimer);
  if (attempt.timeoutTimer !== null) window.clearTimeout(attempt.timeoutTimer);
  if (attempt.browserListener) void attempt.browserListener.remove().catch(() => undefined);
  if (error) {
    attempt.reject(error);
    window.dispatchEvent(new CustomEvent("hariram-google-oauth-error", { detail: { kind: error.kind } }));
  } else {
    attempt.resolve();
  }
}

/** Prevent a browserFinished cancellation event racing an active deep-link exchange. */
export function beginNativeGoogleOAuthCallback() {
  const attempt = pendingNativeAttempt;
  if (!attempt) return;
  attempt.callbackInProgress = true;
  if (attempt.cancelTimer !== null) window.clearTimeout(attempt.cancelTimer);
  attempt.cancelTimer = null;
}

/** Called only after appUrlOpen has exchanged the native PKCE code successfully. */
export function resolveNativeGoogleOAuth() {
  settleNativeAttempt();
}

/** Called for callback failures and for the external browser closing without a callback. */
export function rejectNativeGoogleOAuth(error: unknown) {
  settleNativeAttempt(makeGoogleOAuthError(error));
}

export async function startGoogleOAuth(): Promise<void> {
  const isNativePlatform = Capacitor.isNativePlatform();
  if (isNativePlatform && pendingNativeAttempt) {
    throw new GoogleOAuthError("unknown", "A Google sign-in attempt is already active.");
  }

  try {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    ) {
      throw new GoogleOAuthError("configuration", "Supabase client configuration is missing.");
    }

    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getGoogleOAuthRedirectUrl(window.location.origin, isNativePlatform),
        queryParams: { prompt: "select_account" },
        skipBrowserRedirect: isNativePlatform,
      },
    });

    if (error) throw makeGoogleOAuthError(error);
    if (!isNativePlatform) return;
    if (!data.url) {
      throw new GoogleOAuthError("redirect", "Supabase did not return a Google authorization URL.");
    }

    const { Browser } = await import("@capacitor/browser");
    const completion = new Promise<void>((resolve, reject) => {
      pendingNativeAttempt = {
        resolve,
        reject,
        browserListener: null,
        cancelTimer: null,
        callbackInProgress: false,
        timeoutTimer: window.setTimeout(() => {
          settleNativeAttempt(new GoogleOAuthError("network", "Google sign-in timed out before the app callback."));
        }, 5 * 60 * 1000),
      };
    });
    const attempt = pendingNativeAttempt;
    if (!attempt) throw new GoogleOAuthError("unknown", "Could not initialize the Android sign-in session.");

    try {
      attempt.browserListener = await Browser.addListener("browserFinished", () => {
        // Android may close Custom Tabs just before dispatching appUrlOpen.
        // Allow the deep-link callback to win that short hand-off race.
        if (pendingNativeAttempt !== attempt || attempt.callbackInProgress) return;
        attempt.cancelTimer = window.setTimeout(() => {
          settleNativeAttempt(new GoogleOAuthError("cancelled", "The external sign-in window was closed."));
        }, 1200);
      });
      await Browser.open({ url: data.url });
    } catch (browserError) {
      settleNativeAttempt(makeGoogleOAuthError(browserError));
    }

    // Keep the caller's loading lock until appUrlOpen completes or the user cancels.
    return await completion;
  } catch (error) {
    if (error instanceof GoogleOAuthError) throw error;
    throw makeGoogleOAuthError(error);
  }
}
