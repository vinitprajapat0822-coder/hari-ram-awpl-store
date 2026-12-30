export const APP_BASE_PATH = "/hari-ram-awpl-store";
export const NATIVE_AUTH_CALLBACK_URL = "com.hariram.awplstore://auth/callback";

export type NativeOAuthCallback = {
  code: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  error: string | null;
};

export function getWebAppRedirectUrl(path: string, origin: string): string {
  const normalizedPath = path.startsWith("/") ? path : "/" + path;
  return new URL(APP_BASE_PATH + normalizedPath, origin).toString();
}

export function getGoogleOAuthRedirectUrl(origin: string, isNativePlatform: boolean): string {
  return isNativePlatform
    ? NATIVE_AUTH_CALLBACK_URL
    : getWebAppRedirectUrl("/login/", origin);
}

export function parseNativeOAuthCallback(rawUrl: string): NativeOAuthCallback | null {
  try {
    const callback = new URL(rawUrl);
    if (
      callback.protocol !== "com.hariram.awplstore:"
      || callback.hostname !== "auth"
      || callback.pathname !== "/callback"
    ) {
      return null;
    }

    // PKCE uses the query string. Implicit/token responses may place the
    // access/refresh pair and provider errors in the URL fragment.
    const fragment = new URLSearchParams(callback.hash.startsWith("#") ? callback.hash.slice(1) : callback.hash);
    const readParam = (name: string) => callback.searchParams.get(name) || fragment.get(name) || null;

    return {
      code: readParam("code"),
      accessToken: readParam("access_token"),
      refreshToken: readParam("refresh_token"),
      error: readParam("error_description") || readParam("error"),
    };
  } catch {
    return null;
  }
}
