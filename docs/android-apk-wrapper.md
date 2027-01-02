# Android APK wrapper

The Android app is a lightweight Capacitor shell around the live GitHub Pages site:

`https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/`

The remote URL is set in `capacitor.config.ts`. Because the installed APK loads that HTTPS URL at runtime, web releases published to GitHub Pages appear in the app without rebuilding or reinstalling the APK. A new APK is needed only when the native wrapper itself changes.

## Build

The `Build Android APK` workflow runs on pushes to `feat/android-apk-wrapper` and can also be started manually from GitHub Actions with **Run workflow**. It installs the pinned Capacitor 6.2.1 packages, generates the Android project with `npx cap add android`, applies the Morphe dark system-bar styling and location declarations, then runs:

```sh
cd android
./gradlew assembleDebug
```

The downloadable artifact is named `hari-ram-awpl-store-apk` and contains `app-debug.apk`.

The generated Gradle project and Android manifest are intentionally created inside the workflow instead of checking in the large, version-generated Android scaffold. `scripts/configure-capacitor-android.cjs` adds `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`, and the optional `android.hardware.location.gps` feature to the generated `android/app/src/main/AndroidManifest.xml`. The workflow checks all three declarations before Gradle runs.

## Location permissions

The storefront uses the standard browser `navigator.geolocation` API. Capacitor Android 6.2.1 enables WebView geolocation and installs its `BridgeWebChromeClient`; its `onGeolocationPermissionsShowPrompt` handler requests Android's coarse and fine runtime permissions and grants the requesting WebView origin only after permission is approved. On Android 12 and later, the Capacitor handler also accepts coarse-only access when the user chooses approximate location. No separate Capacitor Geolocation plugin is needed for this browser-API path.

The location picker retains manual City, six-digit PIN and address entry when GPS is unavailable or permission is denied. The Sikar pilot continues to accept manual Sikar addresses and 332-prefixed PIN codes. In English and Hindi, the denial message tells the customer to tap **Use my current location** again to retry or open Android **Settings > Apps > Hari Ram AWPL Store > Permissions > Location** if the prompt no longer appears.

A successful build verifies the generated manifest declarations and APK assembly. Dealer-rollout acceptance still requires a physical-device check: grant Precise Location, tap **Use my current location**, confirm coordinates save, then deny/revoke permission and verify the manual Sikar/332xxx fallback.

## Theme

The Android status bar, navigation bar, splash background, and native window background use the Morphe dark surface `#07111D`; system icons remain light for contrast. The accent color is `#64E6D3`.

## Privacy and runtime behavior

- The wrapper loads only the HTTPS GitHub Pages URL; cleartext HTTP is disabled.
- The APK does not contain a copy of the website bundle. It requires an internet connection to load the live storefront.
- Do not put seller phone numbers, seller-authorised WhatsApp destinations, sourcing-store identifiers, outlet addresses/coordinates, or private credentials in this wrapper configuration or build logs.
- The seller-authorised WhatsApp destination is supplied through deployment configuration only. Keep its setting name and value out of source files, public documentation, logs, visible UI text, and compiled public assets; do not expose it in wrapper configuration or generated client bundles.
- Demo store coordinates are illustrative mock data, not sourcing-store locations. The actual Sikar outlet address and coordinates remain unpublished pending owner confirmation.
