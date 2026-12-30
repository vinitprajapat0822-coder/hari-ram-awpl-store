export type GoogleOAuthErrorKind = "network" | "cancelled" | "configuration" | "redirect" | "unknown";

export class GoogleOAuthError extends Error {
  readonly kind: GoogleOAuthErrorKind;

  constructor(kind: GoogleOAuthErrorKind, message: string) {
    super(message);
    this.name = "GoogleOAuthError";
    this.kind = kind;
  }
}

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
