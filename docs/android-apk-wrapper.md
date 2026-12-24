# Android APK wrapper

The Android app is a lightweight Capacitor shell around the live GitHub Pages site:

`https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/`

The remote URL is set in `capacitor.config.ts`. Because the installed APK loads that HTTPS URL at runtime, web releases published to GitHub Pages appear in the app without rebuilding or reinstalling the APK. A new APK is needed only when the native wrapper itself changes.

## Build

The `Build Android APK` workflow runs on pushes to `feat/android-apk-wrapper` and can also be started manually from GitHub Actions with **Run workflow**. It installs the pinned Capacitor 6.2.1 packages, generates the Android project with `npx cap add android`, applies the Morphe dark system-bar styling, and runs:

```sh
cd android
./gradlew assembleDebug
```

The downloadable artifact is named `hari-ram-awpl-store-apk` and contains `app-debug.apk`.

The generated Gradle project is intentionally created inside the workflow instead of checking in the large, version-generated Android scaffold. Capacitor packages are pinned together at 6.2.1 so the build uses the requested Java 17 toolchain (Capacitor 7+ requires Java 21).

## Theme

The Android status bar, navigation bar, splash background, and native window background use the Morphe dark surface `#07111D`; system icons remain light for contrast. The accent color is `#64E6D3`.

## Important behavior

- The wrapper loads only the HTTPS GitHub Pages URL; cleartext HTTP is disabled.
- The APK does not contain a copy of the website bundle. It requires an internet connection to load the live storefront.
- Do not put seller phone numbers, sourcing-store identifiers, or private credentials in this wrapper configuration.
