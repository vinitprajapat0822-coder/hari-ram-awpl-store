export const APP_BASE_PATH = "/hari-ram-awpl-store";
export const NATIVE_AUTH_CALLBACK_URL = "com.hariram.awplstore://auth/callback";

export function getWebAppRedirectUrl(path: string, origin: string): string {
  const normalizedPath = path.startsWith("/") ? path : "/" + path;
  return new URL(APP_BASE_PATH + normalizedPath, origin).toString();
}

export function getGoogleOAuthRedirectUrl(origin: string, isNativePlatform: boolean): string {
  return isNativePlatform
    ? NATIVE_AUTH_CALLBACK_URL
    : getWebAppRedirectUrl("/login/", origin);
}

export function parseNativeOAuthCallback(rawUrl: string): { code: string | null; error: string | null } | null {
  try {
    const callback = new URL(rawUrl);
    if (
      callback.protocol !== "com.hariram.awplstore:"
      || callback.hostname !== "auth"
      || callback.pathname !== "/callback"
    ) {
      return null;
    }
    return {
      code: callback.searchParams.get("code"),
      error: callback.searchParams.get("error_description") || callback.searchParams.get("error"),
    };
  } catch {
    return null;
  }
}
