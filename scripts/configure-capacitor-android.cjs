const fs = require("node:fs");
const path = require("node:path");

const androidDir = path.join(__dirname, "..", "android", "app", "src", "main");
const manifestPath = path.join(androidDir, "AndroidManifest.xml");
const valuesDir = path.join(androidDir, "res", "values");
const stylesPath = path.join(valuesDir, "styles.xml");
const colorsPath = path.join(valuesDir, "colors.xml");
const iconBackgroundPath = path.join(valuesDir, "ic_launcher_background.xml");
const projectRoot = path.join(__dirname, "..");
const bundledOfflinePath = path.join(projectRoot, "www", "offline.html");
const bundledStorePath = path.join(projectRoot, "www", "hari-ram-awpl-store", "index.html");
const capacitorConfigPath = path.join(androidDir, "assets", "capacitor.config.json");

for (const requiredPath of [bundledOfflinePath, bundledStorePath, capacitorConfigPath]) {
  if (!fs.existsSync(requiredPath)) {
    throw new Error("Android offline bundle is incomplete. Missing: " + path.relative(projectRoot, requiredPath));
  }
}
const capacitorConfig = JSON.parse(fs.readFileSync(capacitorConfigPath, "utf8"));
if (capacitorConfig.appId !== "com.hariram.awplstore") {
  throw new Error("Unexpected Capacitor application identifier.");
}
if (
  capacitorConfig.server?.url !== "https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/" ||
  capacitorConfig.server?.errorPath !== "offline.html" ||
  capacitorConfig.server?.hostname !== "localhost" ||
  capacitorConfig.server?.androidScheme !== "https"
) {
  throw new Error("Capacitor is missing the verified live URL or local Android WebView error fallback configuration.");
}


if (!fs.existsSync(manifestPath)) {
  throw new Error("Capacitor Android AndroidManifest.xml was not generated. Run 'npx cap add android' first.");
}
if (!fs.existsSync(stylesPath)) {
  throw new Error("Capacitor Android styles.xml was not generated. Run 'npx cap add android' first.");
}

// Capacitor 6's BridgeWebChromeClient handles navigator.geolocation by
// requesting these runtime permissions and granting the WebView origin only
// after Android reports location access. Keep GPS optional so devices without
// dedicated GPS hardware can still install and use manual location entry.
function escapeXmlName(value) {
  return value.replace(/\./g, "\\.");
}

let manifest = fs.readFileSync(manifestPath, "utf8");

function ensureManifestElement(tag, name, element) {
  const pattern = new RegExp(
    "<" + tag + "\\b[^>]*\\bandroid:name=\"" + escapeXmlName(name) + "\"[^>]*/?>",
  );
  const existing = manifest.match(pattern);
  if (existing) {
    manifest = manifest.replace(existing[0], element);
    return;
  }

  const applicationIndex = manifest.search(/^\s*<application\b/m);
  if (applicationIndex < 0) {
    throw new Error("AndroidManifest.xml has no application element; cannot add location permissions.");
  }
  manifest =
    manifest.slice(0, applicationIndex) +
    "    " + element + "\n" +
    manifest.slice(applicationIndex);
}

ensureManifestElement(
  "uses-permission",
  "android.permission.ACCESS_COARSE_LOCATION",
  '<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />',
);
ensureManifestElement(
  "uses-permission",
  "android.permission.ACCESS_FINE_LOCATION",
  '<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />',
);
ensureManifestElement(
  "uses-feature",
  "android.hardware.location.gps",
  '<uses-feature android:name="android.hardware.location.gps" android:required="false" />',
);

for (const required of [
  'android:name="android.permission.ACCESS_COARSE_LOCATION"',
  'android:name="android.permission.ACCESS_FINE_LOCATION"',
  'android:name="android.hardware.location.gps" android:required="false"',
]) {
  if (!manifest.includes(required)) {
    throw new Error("AndroidManifest.xml is missing required location declaration: " + required);
  }
}
const mainActivityName = 'android:name=".MainActivity"';
const mainActivityNameIndex = manifest.indexOf(mainActivityName);
if (mainActivityNameIndex < 0) {
  throw new Error("AndroidManifest.xml has no MainActivity element for OAuth deep linking.");
}
const activityStart = manifest.lastIndexOf("<activity", mainActivityNameIndex);
const activityOpenEnd = manifest.indexOf(">", mainActivityNameIndex);
const activityCloseStart = manifest.indexOf("</activity>", activityOpenEnd);
if (activityStart < 0 || activityOpenEnd < 0 || activityCloseStart < 0) {
  throw new Error("Could not isolate the Android MainActivity element for OAuth deep linking.");
}
let activityOpen = manifest.slice(activityStart, activityOpenEnd + 1);
const launchModeKey = 'android:launchMode="';
const launchModeStart = activityOpen.indexOf(launchModeKey);
if (launchModeStart >= 0) {
  const launchModeEnd = activityOpen.indexOf('"', launchModeStart + launchModeKey.length);
  activityOpen = activityOpen.slice(0, launchModeStart)
    + 'android:launchMode="singleTask"'
    + activityOpen.slice(launchModeEnd + 1);
} else {
  activityOpen = activityOpen.slice(0, -1) + ' android:launchMode="singleTask">';
}
let activityBody = manifest.slice(activityOpenEnd + 1, activityCloseStart);
const nativeOAuthScheme = 'android:scheme="com.hariram.awplstore"';
const hasNativeOAuthCallbackFilter = /<intent-filter\\b[^>]*>[\\s\\S]*?<action android:name="android.intent.action.VIEW"\\s*\\/>[\\s\\S]*?<category android:name="android.intent.category.DEFAULT"\\s*\\/>[\\s\\S]*?<category android:name="android.intent.category.BROWSABLE"\\s*\\/>[\\s\\S]*?<data android:scheme="com\\.hariram\\.awplstore" android:host="auth" android:path="\\/callback"\\s*\\/>[\\s\\S]*?<\\/intent-filter>/.test(activityBody);
if (!hasNativeOAuthCallbackFilter) {
  const oauthIntentFilter = [
    '    <intent-filter android:autoVerify="false">',
    '      <action android:name="android.intent.action.VIEW" />',
    '      <category android:name="android.intent.category.DEFAULT" />',
    '      <category android:name="android.intent.category.BROWSABLE" />',
    '      <data android:scheme="com.hariram.awplstore" android:host="auth" android:path="/callback" />',
    '    </intent-filter>',
  ].join("\n");
  activityBody += "\n" + oauthIntentFilter + "\n  ";
}
const activityEnd = manifest.indexOf("</activity>", activityCloseStart) + "</activity>".length;
const activityBlock = activityOpen + activityBody + "</activity>";
manifest = manifest.slice(0, activityStart) + activityBlock + manifest.slice(activityEnd);
for (const required of [
  'android:launchMode="singleTask"',
  nativeOAuthScheme,
  'android:host="auth"',
  'android:path="/callback"',
]) {
  if (!manifest.includes(required)) {
    throw new Error("AndroidManifest.xml is missing Google OAuth deep-link declaration: " + required);
  }
}
const completeNativeOAuthFilter = /<intent-filter\\b[^>]*>[\\s\\S]*?<action android:name="android.intent.action.VIEW"\\s*\\/>[\\s\\S]*?<category android:name="android.intent.category.DEFAULT"\\s*\\/>[\\s\\S]*?<category android:name="android.intent.category.BROWSABLE"\\s*\\/>[\\s\\S]*?<data android:scheme="com\\.hariram\\.awplstore" android:host="auth" android:path="\\/callback"\\s*\\/>[\\s\\S]*?<\\/intent-filter>/;
if (!completeNativeOAuthFilter.test(manifest)) {
  throw new Error("AndroidManifest.xml is missing the complete com.hariram.awplstore://auth/callback VIEW/DEFAULT/BROWSABLE intent filter.");
}


fs.writeFileSync(manifestPath, manifest);

function escapeStyleName(value) {
  return value.replace(/\./g, "\\.");
}

function upsertItem(styleBlock, name, value) {
  const item = new RegExp('<item\\s+name="' + name + '">[\\s\\S]*?<\\/item>');
  const replacement = '        <item name="' + name + '">' + value + '</item>';
  return item.test(styleBlock)
    ? styleBlock.replace(item, replacement)
    : styleBlock.replace(/<\/style>/, replacement + "\n    </style>");
}

let styles = fs.readFileSync(stylesPath, "utf8");
const themeItems = [
  ["android:statusBarColor", "@color/morphe_background"],
  ["android:navigationBarColor", "@color/morphe_background"],
  ["android:windowLightStatusBar", "false"],
  ["android:windowLightNavigationBar", "false"],
  ["android:windowBackground", "@color/morphe_background"],
  ["colorAccent", "@color/morphe_accent"],
];
const styleNames = ["AppTheme", "AppTheme.NoActionBar", "AppTheme.NoActionBarLaunch"];

for (const styleName of styleNames) {
  const stylePattern = new RegExp(
    '<style\\s+name="' + escapeStyleName(styleName) + '"(?=\\s|>)[^>]*>[\\s\\S]*?<\\/style>',
  );
  const match = styles.match(stylePattern);
  if (!match) throw new Error('Expected Capacitor theme "' + styleName + '" was not found.');

  let styleBlock = match[0];
  for (const [name, value] of themeItems) {
    styleBlock = upsertItem(styleBlock, name, value);
  }
  if (styleName === "AppTheme.NoActionBarLaunch") {
    styleBlock = upsertItem(styleBlock, "android:background", "@color/morphe_background");
    styleBlock = upsertItem(styleBlock, "android:windowSplashScreenBackground", "@color/morphe_background");
  }
  styles = styles.replace(match[0], styleBlock);
}
fs.writeFileSync(stylesPath, styles);

const colors = new Map([
  ["colorPrimary", "#1A2E22"],
  ["colorPrimaryDark", "#1A2E22"],
  ["colorAccent", "#C69B3C"],
  ["morphe_background", "#1A2E22"],
  ["morphe_accent", "#C69B3C"],
]);
let colorXml = fs.existsSync(colorsPath)
  ? fs.readFileSync(colorsPath, "utf8")
  : '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n</resources>\n';

for (const [name, value] of colors) {
  const pattern = new RegExp('<color\\s+name="' + name + '">[\\s\\S]*?<\\/color>');
  const replacement = '    <color name="' + name + '">' + value + '</color>';
  colorXml = pattern.test(colorXml)
    ? colorXml.replace(pattern, replacement)
    : colorXml.replace(/<\/resources>/, replacement + "\n</resources>");
}
fs.writeFileSync(colorsPath, colorXml);

if (fs.existsSync(iconBackgroundPath)) {
  let iconBackground = fs.readFileSync(iconBackgroundPath, "utf8");
  iconBackground = iconBackground.replace(
    /<color\s+name="ic_launcher_background">[\s\S]*?<\/color>/,
    '    <color name="ic_launcher_background">#1A2E22</color>',
  );
  fs.writeFileSync(iconBackgroundPath, iconBackground);
}

const { generateAndroidIcons } = require("./generate-brand-icons.cjs");
generateAndroidIcons(androidDir);
console.log("Configured HariRam AWPL Hub launcher icons, Morphe theme and native WebView location permissions.");
