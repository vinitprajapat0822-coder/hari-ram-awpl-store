"use client";

import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { getGoogleOAuthRedirectUrl } from "@/lib/auth-redirect";

export type GoogleOAuthErrorKind = "network" | "cancelled" | "configuration" | "redirect" | "unknown";

export class GoogleOAuthError extends Error {
  readonly kind: GoogleOAuthErrorKind;

  constructor(kind: GoogleOAuthErrorKind, message: string) {
    super(message);
    this.name = "GoogleOAuthError";
    this.kind = kind;
  }
}

type PendingNativeAttempt = {
  resolve: () => void;
  reject: (error: GoogleOAuthError) => void;
  browserListener: PluginListenerHandle | null;
  cancelTimer: number | null;
  timeoutTimer: number | null;
  callbackInProgress: boolean;
};

let pendingNativeAttempt: PendingNativeAttempt | null = null;

export function getGoogleOAuthErrorKind(error: unknown): GoogleOAuthErrorKind {
  if (error instanceof GoogleOAuthError) return error.kind;
  const candidate = error as { name?: unknown; message?: unknown; code?: unknown; status?: unknown } | null;
  const message = (typeof error === "string" ? error : [
    candidate?.name, candidate?.code, candidate?.message,
  ].filter((value): value is string => typeof value === "string").join(" ")).toLowerCase();

  if (/access_denied|user_cancel|cancelled|canceled|closed by user/.test(message)) return "cancelled";
  if (/redirect|callback|redirect_to|redirect_uri|not allowed url/.test(message)) return "redirect";
  if (/provider.*(disabled|not enabled|invalid)|unsupported provider|client.?id|client.?secret|not configured|missing.*key/.test(message)) return "configuration";
  if (
    candidate?.name === "AuthRetryableFetchError" ||
    (typeof candidate?.status === "number" && (candidate.status >= 500 || candidate.status === 429)) ||
    /network|fetch failed|failed to fetch|timeout|timed out|offline|connection|socket|load failed|err_network/.test(message)
  ) return "network";
  return "unknown";
}

export function getGoogleOAuthErrorTranslationKey(error: unknown):
  | "googleNetworkError"
  | "googleCancelled"
  | "googleConfigurationError"
  | "googleRedirectError"
  | "googleCouldNotStart" {
  const kind = typeof error === "string" &&
    ["network", "cancelled", "configuration", "redirect", "unknown"].includes(error)
    ? error as GoogleOAuthErrorKind
    : getGoogleOAuthErrorKind(error);
  if (kind === "network") return "googleNetworkError";
  if (kind === "cancelled") return "googleCancelled";
  if (kind === "configuration") return "googleConfigurationError";
  if (kind === "redirect") return "googleRedirectError";
  return "googleCouldNotStart";
}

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
