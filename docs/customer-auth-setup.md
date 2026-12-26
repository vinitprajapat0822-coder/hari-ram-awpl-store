# Customer authentication setup

The storefront remains publicly browsable. Customer authentication is available at `/login/` and is not required to view the catalogue.

## 1. Configure Supabase

The production project is `hari-ram-awpl-store` (`arugzsebrhmkbswbrwtj`). In Supabase project settings, configure:

- Project URL: `https://arugzsebrhmkbswbrwtj.supabase.co`
- Publishable key (or the legacy anon key).

Set these in local `.env.local` and GitHub repository Actions Variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).

The browser receives only the publishable/anon key. Never expose a Supabase service-role key in frontend code, GitHub Pages artifacts, or `NEXT_PUBLIC_*` variables.

## 2. Supabase Auth URL Configuration

Set the Site URL to:

```text
https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/
```

Add these exact values to Authentication → URL Configuration → Redirect URLs:

```text
https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/login/
https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/reset-password/
http://localhost:3000/hari-ram-awpl-store/login/
http://localhost:3000/hari-ram-awpl-store/reset-password/
com.hariram.awplstore://auth/callback
```

The web redirect includes the GitHub Pages `/hari-ram-awpl-store/` base path. The Capacitor APK uses PKCE and returns through the custom scheme `com.hariram.awplstore://auth/callback`; Android registers that scheme on a single-task MainActivity and the app exchanges the returned authorization code with the same persisted Supabase PKCE verifier.

## 3. Google Cloud OAuth client

Create an OAuth 2.0 Client ID of type **Web application**. Configure:

**Authorized JavaScript origins**
```text
https://vinitprajapat0822-coder.github.io
http://localhost:3000
```

**Authorized redirect URIs**
```text
https://arugzsebrhmkbswbrwtj.supabase.co/auth/v1/callback
```

Then open Supabase Authentication → Providers → Google, enable Google, and enter that Web client ID and client secret in the Supabase dashboard. The Google Cloud redirect URI is the Supabase Auth callback above; it is not the GitHub Pages URL or the Android custom-scheme URL. Supabase uses the configured `redirectTo` allow-list to send the user back to the web login route or native app callback.

The application requests `prompt=select_account` so the Google account picker is displayed. No Google client secret belongs in this repository, a frontend environment variable, or the APK.

## 4. Email authentication and deployment

Enable the Email provider in Supabase Authentication settings if password registration and reset are also required. Choose whether email confirmation is required; registration handles both confirmation-required and immediately signed-in responses.

The Pages workflow reads `NEXT_PUBLIC_SUPABASE_URL` and the publishable/anon key from GitHub Actions Variables at build time. Add both variables in repository Settings → Secrets and variables → Actions → Variables, then deploy Pages.

## 5. Session behavior and verification

- The browser Supabase client uses PKCE, automatic URL session detection, and a persistent storage adapter. The remember preference moves the existing Supabase session and PKCE verifier without replacing the client or losing auth-state subscriptions.
- Web OAuth returns to the GitHub Pages `/login/` route. Android OAuth opens the provider URL in Capacitor Browser, receives the custom-scheme `appUrlOpen` callback, exchanges its PKCE code, then updates the same AuthGate session used by the account drawer.
- Google OAuth requests the account picker. A Google provider enabled in Supabase and the exact redirects above are required for a real account sign-in.
- Password reset returns to the dedicated `/reset-password/` page.
- The catalogue remains public. Authentication is not treated as proof of order, stock, payment or owner privileges.
