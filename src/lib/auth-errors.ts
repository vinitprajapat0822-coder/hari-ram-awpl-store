type AuthErrorLike = {
  status?: unknown;
  statusCode?: unknown;
  code?: unknown;
  message?: unknown;
  error?: unknown;
};

/** Detect Supabase Auth rate limits across HTTP and GoTrue error formats. */
export function isAuthRateLimitError(error: unknown): boolean {
  if (typeof error === "string") {
    return /over_email_send_rate_limit|rate[\s_-]*limit\s+exceeded|too many requests/i.test(error);
  }
  if (!error || typeof error !== "object") return false;

  const value = error as AuthErrorLike;
  const status = Number(value.status ?? value.statusCode);
  const code = String(value.code ?? value.error ?? "").toLowerCase();
  const message = String(value.message ?? "").toLowerCase();

  return status === 429
    || code.includes("over_email_send_rate_limit")
    || message.includes("over_email_send_rate_limit")
    || /rate[\s_-]*limit\s+exceeded/.test(message)
    || /too many (?:requests|emails)/.test(message);
}
